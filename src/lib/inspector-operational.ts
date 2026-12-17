import type { Inspection } from '@/lib/types';
import { getEffectiveSnapshot } from '@/lib/inspection-utils';

type InspectorDisplayTone = 'neutral' | 'primary' | 'warning' | 'good';

export interface InspectorDisplayState {
  key:
    | 'assigned'
    | 'in_progress'
    | 'ready_to_submit'
    | 'to_coordinate'
    | 'submitted'
    | 'in_review'
    | 'approved'
    | 'published'
    | 'sent'
    | 'unknown';
  label: string;
  tone: InspectorDisplayTone;
}

const COMPLETED_SIGNAL_STATUSES = new Set(['submitted', 'in_review', 'approved', 'published', 'sent']);
const PRE_WORK_STATUSES = new Set(['assigned', 'pending_assignment', 'pending']);

/**
 * Primary operational date: fecha_recoleccion_llaves ONLY.
 * No scheduled_at fallback — that field is not the operational source of truth.
 */
export function getScheduleDatetime(inspection: Inspection): Date | null {
  const snapshot = getEffectiveSnapshot(inspection);
  const fecha = snapshot?.fecha_recoleccion_llaves as string | undefined;
  const hora = snapshot?.hora_recoleccion_llaves as string | undefined;

  if (!fecha) return null;

  const dt = new Date(`${fecha}T${hora || '00:00'}`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/**
 * Contextual coordination reference: fecha_de_termino_real_de_contrato.
 * Used to help the inspector know WHEN to coordinate, not as a scheduling date.
 */
export function getContractEndDate(inspection: Inspection): Date | null {
  const snapshot = getEffectiveSnapshot(inspection);
  const fecha = snapshot?.fecha_de_termino_real_de_contrato as string | undefined;
  if (!fecha) return null;
  const dt = new Date(`${fecha}T00:00:00`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/**
 * "Por coordinar": has contract-end date but no key collection date,
 * AND is in a pre-work status with no started_at.
 */
export function isToCoordinate(inspection: Inspection): boolean {
  if (!PRE_WORK_STATUSES.has(inspection.status)) return false;
  if (inspection.started_at) return false;

  const snapshot = getEffectiveSnapshot(inspection);
  const hasContractEnd = Boolean(snapshot?.fecha_de_termino_real_de_contrato);
  const hasKeyDate = Boolean(snapshot?.fecha_recoleccion_llaves);

  return hasContractEnd && !hasKeyDate;
}

export function getInspectorDisplayState(
  inspection: Pick<Inspection, 'status' | 'started_at'>,
  completedSections: number,
  totalSections: number,
  /** Pass full inspection for to_coordinate check; optional for backward compat */
  fullInspection?: Inspection
): InspectorDisplayState {
  const progressPercent = totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;



  const isCheckIn = (inspection as { inspection_type?: string | null }).inspection_type === 'check_in';
  if (inspection.status === 'submitted') return { key: 'submitted', label: isCheckIn ? 'En espera de revisión' : 'En gestión de cotización', tone: 'good' };
  if (inspection.status === 'in_review') return { key: 'in_review', label: isCheckIn ? 'En espera de revisión' : 'En gestión de cotización', tone: 'primary' };
  if (inspection.status === 'approved') return { key: 'approved', label: 'En gestión de aprobación', tone: 'good' };
  if (inspection.status === 'published') return { key: 'published', label: 'En gestión de aprobación', tone: 'good' };
  if (inspection.status === 'sent') return { key: 'sent', label: 'Finalizado', tone: 'good' };

  if (progressPercent === 100 && totalSections > 0) {
    return { key: 'ready_to_submit', label: 'Lista para enviar', tone: 'good' };
  }

  if (progressPercent > 0 || inspection.started_at) {
    return { key: 'in_progress', label: 'En espera de Hallazgos', tone: 'primary' };
  }

  // to_coordinate: only when full inspection is available for snapshot check
  if (fullInspection && isToCoordinate(fullInspection)) {
    return { key: 'to_coordinate', label: 'Por coordinar', tone: 'warning' };
  }

  if (['assigned', 'pending_assignment', 'pending'].includes(inspection.status)) {
    return { key: 'assigned', label: 'Coordinada', tone: 'neutral' };
  }


  return { key: 'unknown', label: inspection.status, tone: 'neutral' };
}

export function matchesInspectorStateFilter(
  stateFilter: string | null,
  inspection: Pick<Inspection, 'status' | 'started_at'>,
  completedSections: number,
  totalSections: number,
  fullInspection?: Inspection
): boolean {
  if (!stateFilter) return true;

  const display = getInspectorDisplayState(inspection, completedSections, totalSections, fullInspection);

  if (stateFilter === 'in_progress') return display.key === 'in_progress';
  if (stateFilter === 'assigned') return display.key === 'assigned';
  if (stateFilter === 'to_coordinate') return display.key === 'to_coordinate';
  if (stateFilter === 'ready_to_send') return display.key === 'ready_to_submit';

  return true;
}

function toChileDateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function isCompletedToday(inspection: Inspection, now = new Date()): boolean {
  if (!COMPLETED_SIGNAL_STATUSES.has(inspection.status)) return false;
  const completionSignal = inspection.inspection_completed_at ?? inspection.completed_at;
  if (!completionSignal) return false;
  const date = new Date(completionSignal);
  if (Number.isNaN(date.getTime())) return false;
  return toChileDateKey(date) === toChileDateKey(now);
}

/* ─────────────────────────────────────────────────────────────────────────────
 * SHARED ADMIN OPERATIONAL PRIORITY
 *
 * Single source of truth used by AdminInspections (list ordering, chips) AND
 * AdminDashboard (KPI tiles, queues). Keep them aligned — never duplicate.
 *
 * Bucket precedence (lower = higher operational priority):
 *   0  Sin asignar         — missing inspector OR executive OR status pending_assignment.
 *                            ALWAYS outranks date-based urgency.
 *   1  Por coordinar       — assigned but no fecha_recoleccion_llaves.
 *   2  Programada          — assigned + coordinated, not yet started.
 *   3  En progreso         — in_progress / submitted / in_review.
 *   4  Feedback propietario — published/sent with owner_feedback_status = pending_executive_review.
 *                            Requires the executive to revisit the report.
 *   5  Completada          — approved / published / sent / accepted by owner.
 * ─────────────────────────────────────────────────────────────────────────── */

export type PriorityBucket = 0 | 1 | 2 | 3 | 4 | 5;

interface AdminInspectionLike {
  inspector_id: string | null;
  executive_id: string | null;
  inspection_type?: string | null;
  status: string;
  owner_feedback_status?: string | null;
}

export function priorityBucket(
  insp: AdminInspectionLike & { scheduleDatetime?: Date | null },
  fullInspection?: Inspection,
): PriorityBucket {
  // IDs son la fuente de verdad. Un status legacy 'pending_assignment'
  // con ambos IDs asignados NO es "Sin asignar".
  // Check-in no lleva ejecutivo: basta el Property Advisor.
  // Archivadas: fuera de la operación, nunca «Sin asignar».
  if (insp.status === 'archived') return 5;
  const needsExecutive = insp.inspection_type !== 'check_in';
  const missingAssign = !insp.inspector_id || (needsExecutive && !insp.executive_id);
  if (missingAssign) return 0;

  const ownerFb = insp.owner_feedback_status ?? fullInspection?.owner_feedback_status ?? null;

  // Owner sent feedback → executive must revisit, even if technically "terminal".
  if ((insp.status === 'published' || insp.status === 'sent') && ownerFb === 'pending_executive_review') {
    return 4;
  }

  const terminal = ['published', 'sent', 'approved', 'archived'].includes(insp.status);
  if (terminal) return 5;

  if (
    insp.status === 'in_progress' ||
    insp.status === 'submitted' ||
    insp.status === 'in_review'
  ) {
    return 3;
  }

  // assigned/pending → distinguish coordinated vs not
  const schedule =
    insp.scheduleDatetime !== undefined
      ? insp.scheduleDatetime
      : fullInspection
        ? getScheduleDatetime(fullInspection)
        : null;
  if (!schedule) return 1;
  return 2;
}

export function priorityBucketLabel(b: PriorityBucket): { label: string; className: string } {
  switch (b) {
    case 0:
      return { label: 'Sin asignar', className: 'bg-status-bad-bg text-status-bad' };
    case 1:
      return { label: 'Por coordinar', className: 'bg-status-regular-bg text-status-regular' };
    case 2:
      return { label: 'Programada', className: 'bg-status-regular-bg text-status-regular' };
    case 3:
      return { label: 'En progreso', className: 'bg-primary/10 text-primary' };
    case 4:
      return {
        label: 'Feedback propietario',
        className: 'bg-[hsl(var(--status-needs-changes-bg))] text-[hsl(var(--status-needs-changes-fg))]',
      };
    default:
      return { label: 'Completada', className: 'bg-status-good-bg text-status-good' };
  }
}

export function missingAssignmentLabel(insp: AdminInspectionLike): string | null {
  const noI = !insp.inspector_id;
  const noE = insp.inspection_type !== 'check_in' && !insp.executive_id;
  if (noI && noE) return 'Faltan ambos';
  if (noI) return 'Falta inspector';
  if (noE) return 'Falta ejecutivo';
  return null;
}
