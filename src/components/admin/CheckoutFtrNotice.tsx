import { useState } from 'react';
import { Archive, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ftrNoticeActive, ftrNoticeOpen } from '@/lib/checkout-ftr-notice';
import { getInspectionStatus } from '@/shared/ui/status-registry';
import type { Inspection } from '@/lib/types';

const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/** Admin-only banners: archived check-out, or contract end date cleared in HubSpot after the check-out started. */
export function CheckoutFtrNotice({ inspection, onChanged }: { inspection: Inspection; onChanged: () => void | Promise<void> }) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  if (inspection.status === 'archived') {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-border bg-muted p-4" role="status">
        <Archive className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold">Check-out archivado</p>
          <p>{inspection.archived_reason ?? 'Sin motivo registrado'}</p>
          <p className="text-muted-foreground">
            Archivado el {formatDate(inspection.archived_at)} · Estado anterior: {inspection.archived_previous_status ? getInspectionStatus(inspection.archived_previous_status).label : '—'}
          </p>
          <p className="text-muted-foreground">
            No aparece en la agenda ni en los listados activos. Si HubSpot vuelve a informar una Fecha Término Real para este contrato, se reactiva solo y hay que coordinar la visita de nuevo.
          </p>
        </div>
      </div>
    );
  }

  if (!ftrNoticeActive(inspection)) return null;
  const open = ftrNoticeOpen(inspection);

  const markReviewed = async () => {
    setSaving(true);
    const { error } = await supabase.rpc('ack_ftr_cleared', { p_id: inspection.id });
    setSaving(false);
    if (error) {
      toast({ title: 'No se pudo marcar como revisado', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Aviso marcado como revisado' });
    await onChanged();
  };

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 ${open ? 'border-destructive bg-destructive/5' : 'border-border bg-muted'}`} role="alert">
      <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${open ? 'text-destructive' : 'text-muted-foreground'}`} />
      <div className="flex-1 space-y-1 text-sm">
        <p className="font-semibold">Fecha Término Real eliminada en HubSpot</p>
        <p>
          El {formatDate(inspection.ftr_cleared_at)} HubSpot informó que se borró la fecha de término de este contrato (el arrendatario habría desistido). El check-out ya estaba iniciado o terminado, por eso no se archivó.
        </p>
        <p className="text-muted-foreground">
          {open ? 'Revisá con el equipo qué corresponde hacer con este check-out.' : `Revisado el ${formatDate(inspection.ftr_cleared_reviewed_at)}. El aviso se cierra solo si HubSpot vuelve a informar una fecha.`}
        </p>
      </div>
      {open && (
        <Button size="sm" variant="outline" onClick={markReviewed} disabled={saving}>
          Marcar como revisado
        </Button>
      )}
    </div>
  );
}
