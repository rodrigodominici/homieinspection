import type { KeyMovementPayload } from '@/shared/lib/key-movement';
import { supabase } from '@/integrations/supabase/client';
import type {
  InspectionPhoto,
  InspectionWorkOrder,
  InspectionWorkOrderItem,
  WorkOrderFinalCheck,
} from '@/lib/types';
import type { WorkOrderItemStatus } from '@/lib/work-order-status';

/** Orden de trabajo con los datos mínimos del inmueble para el listado móvil. */
export interface WorkOrderListRow extends InspectionWorkOrder {
  inspection: {
    id: string;
    property_id: string;
    property_name: string | null;
    address: string | null;
    market: string;
    inspection_type: string;
  } | null;
  total_items: number;
  done_items: number;
}

const ORDER_COLUMNS =
  'id,inspection_id,contractor_id,status,assigned_at,accepted_at,accepted_by,rejected_at,contractor_rejection_reason,keys_status,keys_lock_number,keys_lock_code,submitted_at,reviewed_at,review_note,contractor_signature_name,contractor_signature_data,contractor_signed_at,created_at,updated_at,contractor_message';

type InspectionSummary = NonNullable<WorkOrderListRow['inspection']>;

/** Datos mínimos del inmueble vía RPC protegida: el contratista no lee la inspección completa (inquilino, contactos). */
async function fetchInspectionSummaries(ids: string[]): Promise<Map<string, InspectionSummary>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const { data, error } = await supabase.rpc('contractor_inspection_summaries', { p_ids: unique });
  if (error) throw error;
  return new Map(((data ?? []) as InspectionSummary[]).map((r) => [r.id, r]));
}

export async function fetchMyWorkOrders(): Promise<WorkOrderListRow[]> {
  const { data, error } = await supabase
    .from('inspection_work_orders')
    .select(
      `${ORDER_COLUMNS}, items:inspection_work_order_items(id,status,is_archived)`,
    )
    .order('assigned_at', { ascending: false });
  if (error) throw error;
  const summaries = await fetchInspectionSummaries((data ?? []).map((r) => (r as { inspection_id: string }).inspection_id));

  return (data ?? []).map((row) => {
    const items = ((row as { items?: { status: string; is_archived?: boolean }[] }).items ?? []).filter(item => !item.is_archived);
    return {
      ...(row as unknown as InspectionWorkOrder),
      inspection: summaries.get((row as { inspection_id: string }).inspection_id) ?? null,
      total_items: items.length,
      done_items: items.filter((i) => i.status === 'done' || i.status === 'not_done').length,
    } as WorkOrderListRow;
  });
}

export interface WorkOrderItemDetail extends InspectionWorkOrderItem {
  is_archived?: boolean;
  quotation_paused?: boolean;
  repair: {
    id: string;
    inspection_section_id: string;
    contractor_unit_price?: number | null;
    payment_nature?: string | null;
    is_pending_quote?: boolean | null;
    section?: { section_title: string; sort_order: number } | null;
    title_snapshot: string;
    owner_friendly_name_snapshot: string | null;
    description_snapshot: string | null;
    category_snapshot: string | null;
    unit: string;
    quantity: number;
    notes: string | null;
  } | null;
  photos: InspectionPhoto[];
  final_checks: WorkOrderFinalCheck[];
  latest_final_check: WorkOrderFinalCheck | null;
}

/** Devuelve true si la partida quedó en «No cumple» y todavía no tiene foto de garantía posterior. */
export function itemNeedsWarrantyPhotos(item: Pick<WorkOrderItemDetail, 'latest_final_check' | 'photos'>): boolean {
  const check = item.latest_final_check;
  if (!check || check.result !== 'not_complies') return false;
  return !item.photos.some(
    (p) => p.photo_stage === 'warranty' && p.created_at >= check.created_at,
  );
}

export interface WorkOrderDetail {
  order: InspectionWorkOrder;
  inspection: {
    id: string;
    property_id: string;
    property_name: string | null;
    address: string | null;
    market: string;
    inspection_type: string;
  } | null;
  items: WorkOrderItemDetail[];
}

export async function fetchWorkOrderDetail(workOrderId: string): Promise<WorkOrderDetail> {
  const { data, error } = await supabase
    .from('inspection_work_orders')
    .select(
      `${ORDER_COLUMNS},
       items:inspection_work_order_items(
         id,work_order_id,repair_item_id,status,not_done_reason,comment,actual_cost,completed_at,created_at,updated_at,is_archived,quotation_paused,
         repair:inspection_repair_items(id,inspection_section_id,title_snapshot,owner_friendly_name_snapshot,description_snapshot,category_snapshot,unit,quantity,notes,contractor_unit_price,payment_nature,is_pending_quote,section:inspection_sections(section_title,sort_order))
       )`,
    )
    .eq('id', workOrderId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('work_order_not_found');

  const rawItems = ((data as { items?: unknown[] }).items ?? []) as WorkOrderItemDetail[];
  const itemIds = rawItems.map((i) => i.id);

  let photos: InspectionPhoto[] = [];
  let finalChecks: WorkOrderFinalCheck[] = [];
  if (itemIds.length > 0) {
    const [photoRes, checkRes] = await Promise.all([
      supabase
        .from('inspection_photos')
        .select('*')
        .in('work_order_item_id', itemIds)
        .order('created_at', { ascending: true }),
      supabase
        .from('work_order_final_checks')
        .select('id,work_order_id,work_order_item_id,result,comment,photo_path,created_at')
        .eq('work_order_id', workOrderId)
        .order('created_at', { ascending: false }),
    ]);
    if (photoRes.error) throw photoRes.error;
    photos = (photoRes.data ?? []) as unknown as InspectionPhoto[];
    if (!checkRes.error) {
      finalChecks = (checkRes.data ?? []) as unknown as WorkOrderFinalCheck[];
    }
  }

  const items = rawItems
    .filter(item => !item.is_archived)
    .map((item) => {
      const itemChecks = finalChecks.filter((c) => c.work_order_item_id === item.id);
      return {
        ...item,
        photos: photos.filter((p) => p.work_order_item_id === item.id),
        final_checks: itemChecks,
        latest_final_check: itemChecks[0] ?? null,
      };
    })
    .sort((a, b) =>
      (a.repair?.section?.sort_order ?? 9999) - (b.repair?.section?.sort_order ?? 9999) ||
      (a.repair?.title_snapshot ?? '').localeCompare(b.repair?.title_snapshot ?? ''));

  return {
    order: data as unknown as InspectionWorkOrder,
    inspection: (await fetchInspectionSummaries([(data as { inspection_id: string }).inspection_id])).get((data as { inspection_id: string }).inspection_id) ?? null,
    items,
  };
}

export async function fetchWorkOrderByInspection(inspectionId: string): Promise<WorkOrderDetail | null> {
  const { data, error } = await supabase
    .from('inspection_work_orders')
    .select('id')
    .eq('inspection_id', inspectionId)
    .order('assigned_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return fetchWorkOrderDetail((data as { id: string }).id);
}

/** Todas las OT de la inspección (una por proveedor), de la más antigua a la más nueva. */
export async function fetchWorkOrderIdsByInspection(inspectionId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('inspection_work_orders')
    .select('id')
    .eq('inspection_id', inspectionId)
    .order('assigned_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => (r as { id: string }).id);
}

/** Crea otra OT para otro proveedor con partidas aprobadas que todavía no están en ninguna OT. */
export async function assignAdditionalWorkOrder(inspectionId: string, contractorId: string, repairItemIds: string[]): Promise<string> {
  const { data, error } = await supabase.rpc('assign_additional_work_order', {
    p_inspection_id: inspectionId,
    p_contractor_id: contractorId,
    p_repair_item_ids: repairItemIds,
  });
  if (error) throw error;
  return data as unknown as string;
}

export async function updateWorkOrderItem(
  itemId: string,
  patch: {
    status?: WorkOrderItemStatus;
    not_done_reason?: string | null;
    comment?: string | null;
    actual_cost?: number | null;
  },
): Promise<void> {
  const completedAt = patch.status
    ? (patch.status === 'done' || patch.status === 'not_done' ? new Date().toISOString() : null)
    : undefined;
  const { error } = await supabase
    .from('inspection_work_order_items')
    .update({ ...patch, ...(completedAt !== undefined ? { completed_at: completedAt } : {}) })
    .eq('id', itemId);
  if (error) throw error;
}

/** El contratista acepta la orden completa antes de poder registrar trabajo. */
export async function acceptWorkOrder(workOrderId: string): Promise<void> {
  const { error } = await supabase.rpc('accept_work_order', { p_work_order_id: workOrderId });
  if (error) throw error;
}

/** El contratista rechaza la orden completa con motivo obligatorio. */
export async function rejectWorkOrderByContractor(workOrderId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('contractor_reject_work_order', {
    p_work_order_id: workOrderId,
    p_reason: reason,
  });
  if (error) throw error;
}

/** Admin/Ejecutivo reasigna la orden a otra empresa contratista. */
export async function reassignWorkOrder(workOrderId: string, contractorId: string): Promise<void> {
  const { error } = await supabase.rpc('reassign_work_order', {
    p_work_order_id: workOrderId,
    p_contractor_id: contractorId,
  });
  if (error) throw error;
}

export async function assignWorkOrder(inspectionId: string, contractorId: string): Promise<string> {
  const { data, error } = await supabase.rpc('assign_work_order', {
    p_inspection_id: inspectionId,
    p_contractor_id: contractorId,
  });
  if (error) throw error;
  return data as unknown as string;
}

export interface KeysHandover {
  keys_status: string;
  keys_lock_number?: string | null;
  keys_lock_code?: string | null;
}

export async function submitWorkOrder(
  workOrderId: string,
  signerName: string,
  signatureData: string | null,
  keys: KeysHandover,
): Promise<void> {
  const { error } = await supabase.rpc('submit_work_order', {
    p_work_order_id: workOrderId,
    p_signer_name: signerName,
    p_signature_data: signatureData,
    p_keys_status: keys.keys_status,
    p_keys_lock_number: keys.keys_lock_number ?? null,
    p_keys_lock_code: keys.keys_lock_code ?? null,
  });
  if (error) throw error;
}

/** Envío a revisión en Chile: las llaves se guardan como un movimiento del historial. */
export async function submitWorkOrderWithKeys(
  workOrderId: string,
  signerName: string,
  signatureData: string | null,
  keys: KeyMovementPayload,
): Promise<void> {
  const { error } = await supabase.rpc('submit_work_order_with_keys', {
    p_work_order_id: workOrderId,
    p_signer_name: signerName,
    p_signature_data: signatureData,
    p_keys: keys as never,
  });
  if (error) throw error;
}

/** Informe de hallazgos de la inspección, en solo lectura y sin precios al cliente. */
export interface FindingsSection {
  id: string;
  section_title: string;
  sort_order: number;
  final_observation: string | null;
  fields: { id: string; field_label: string; value: string }[];
  photos: { id: string; storage_path: string; caption: string | null }[];
}

export interface FindingsReport {
  source: 'published' | 'live';
  version_number?: number | null;
  published_at?: string | null;
  sections: FindingsSection[];
  repairs: {
    id: string;
    title_snapshot: string;
    description_snapshot: string | null;
    category_snapshot: string | null;
    quantity: number;
    unit: string;
    notes: string | null;
  }[];
}

function readableValue(text: string | null, json: unknown): string {
  if (text && text.trim()) return text;
  if (json == null) return '';
  if (Array.isArray(json)) return json.map((v) => String(v)).join(', ');
  if (typeof json === 'object') {
    return Object.entries(json as Record<string, unknown>)
      .filter(([, v]) => v != null && v !== '')
      .map(([k, v]) => `${k}: ${String(v)}`)
      .join(' · ');
  }
  return String(json);
}

export async function fetchFindingsReport(inspectionId: string): Promise<FindingsReport> {
  const [sectionsRes, valuesRes, photosRes, repairsRes] = await Promise.all([
    supabase
      .from('inspection_sections')
      .select('id,section_title,sort_order,final_observation,is_visible')
      .eq('inspection_id', inspectionId)
      .order('sort_order'),
    supabase
      .from('inspection_field_values')
      .select('id,inspection_section_id,field_label,value_text,value_json,sort_order,is_visible')
      .eq('inspection_id', inspectionId)
      .order('sort_order'),
    supabase
      .from('inspection_photos')
      .select('id,inspection_section_id,storage_path,caption,work_order_item_id,sort_order')
      .eq('inspection_id', inspectionId)
      .is('work_order_item_id', null)
      .order('sort_order'),
    supabase
      .from('inspection_repair_items')
      .select('id,title_snapshot,description_snapshot,category_snapshot,quantity,unit,notes,sort_order')
      .eq('inspection_id', inspectionId)
      .eq('is_archived', false)
      .order('sort_order'),
  ]);
  if (sectionsRes.error) throw sectionsRes.error;

  type Row = Record<string, unknown>;
  const values = (valuesRes.data ?? []) as Row[];
  const photos = (photosRes.data ?? []) as Row[];

  const sections: FindingsSection[] = ((sectionsRes.data ?? []) as Row[])
    .filter((s) => s.is_visible !== false)
    .map((s) => ({
      id: s.id as string,
      section_title: s.section_title as string,
      sort_order: (s.sort_order as number) ?? 0,
      final_observation: (s.final_observation as string) ?? null,
      fields: values
        .filter((v) => v.inspection_section_id === s.id && v.is_visible !== false)
        .map((v) => ({
          id: v.id as string,
          field_label: v.field_label as string,
          value: readableValue((v.value_text as string) ?? null, v.value_json),
        }))
        .filter((f) => f.value !== ''),
      photos: photos
        .filter((p) => p.inspection_section_id === s.id)
        .map((p) => ({
          id: p.id as string,
          storage_path: p.storage_path as string,
          caption: (p.caption as string) ?? null,
        })),
    }))
    .filter((s) => s.fields.length > 0 || s.photos.length > 0 || !!s.final_observation);

  return {
    source: 'live',
    version_number: null,
    published_at: null,
    sections,
    repairs: (repairsRes.data ?? []) as unknown as FindingsReport['repairs'],
  };
}

interface PublishedContractorFindingsPayload {
  version_number: number | null;
  published_at: string | null;
  sections: {
    id: string;
    title: string;
    final_observation: string | null;
    photos: { id: string; storage_path: string; caption: string | null }[];
    repairs: {
      id: string;
      name: string;
      description: string | null;
      category: string | null;
      quantity: number | null;
      unit: string | null;
    }[];
  }[];
}

/** Informe de hallazgos del contratista: prioriza la versión publicada compartida al propietario (sin precios ni contactos). */
export async function fetchContractorFindingsReport(
  workOrderId: string,
  inspectionId: string,
): Promise<FindingsReport> {
  const { data, error } = await supabase.rpc('contractor_published_findings_report', {
    p_work_order_id: workOrderId,
  });
  if (error) throw error;
  if (!data) return fetchFindingsReport(inspectionId);

  const payload = data as unknown as PublishedContractorFindingsPayload;
  const rawSections = Array.isArray(payload.sections) ? payload.sections : [];
  const sections: FindingsSection[] = rawSections
    .map((s, idx) => ({
      id: s.id,
      section_title: s.title,
      sort_order: idx,
      final_observation: s.final_observation ?? null,
      fields: [],
      photos: (s.photos ?? []).filter((p) => !!p.storage_path),
    }))
    .filter((s) => s.photos.length > 0 || !!s.final_observation);

  const repairs: FindingsReport['repairs'] = rawSections.flatMap((s) =>
    (s.repairs ?? []).map((r) => ({
      id: r.id,
      title_snapshot: r.name,
      description_snapshot: r.description ?? null,
      category_snapshot: r.category ?? null,
      quantity: Number(r.quantity ?? 1),
      unit: r.unit ?? 'u',
      notes: null,
    })),
  );

  return {
    source: 'published',
    version_number: payload.version_number ?? null,
    published_at: payload.published_at ?? null,
    sections,
    repairs,
  };
}

export async function reviewWorkOrder(
  workOrderId: string,
  approve: boolean,
  note?: string | null,
): Promise<void> {
  const { error } = await supabase.rpc('review_work_order', {
    p_work_order_id: workOrderId,
    p_approve: approve,
    p_note: note ?? null,
  });
  if (error) throw error;
}

/** Mensaje que la ejecutiva deja al contratista (p. ej. contacto del inquilino solo cuando hace falta). */
export async function setWorkOrderMessage(workOrderId: string, message: string): Promise<void> {
  const { error } = await supabase.rpc('set_work_order_message', { p_work_order_id: workOrderId, p_message: message });
  if (error) throw error;
}
