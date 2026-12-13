/**
 * "Finalizar inspección" action, available to Executive and Admin.
 *
 * Terminal transition: `approved`/`accepted` → `sent` ("Finalizado").
 * Requires `quien_repara` to be defined (the dialog lets the user set it
 * inline when missing). Backed by the `finalize_inspection` RPC, which
 * validates the role and writes to `inspection_audit_log`.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { QUIEN_REPARA_LABELS, QUIEN_REPARA_VALUES, type QuienRepara } from '@/lib/quien-repara';
import { toast } from '@/hooks/use-toast';
import { triggerCheckinCompletedSync } from '@/lib/hubspot-sync';
import { describeCheckinEmailResult, ensurePdfAndEmailTenant } from '@/modules/review/api/checkin-report.service';

interface Props {
  inspectionId: string;
  status: string | null | undefined;
  /** Owner lifecycle flag — a published report already accepted by the owner is finalizable. */
  ownerFeedbackStatus?: string | null;
  quienRepara: QuienRepara | null | undefined;
  /** Tipo de inspección — `check_in` no exige definir quién repara. */
  inspectionType?: string | null;
  onFinalized?: () => void;
  market?: string | null;
  workStatus?: string | null;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
}

const FINALIZABLE = new Set(['approved', 'accepted']);
const CHECKIN_FINALIZABLE = new Set(['submitted', 'in_review', 'approved', 'accepted', 'published']);

export function FinalizeInspectionButton({
  inspectionId, status, ownerFeedbackStatus, quienRepara, inspectionType,
  onFinalized, market, workStatus, variant = 'default', size = 'default',
}: Props) {
  const needsQuienRepara = inspectionType !== 'check_in';
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [flag, setFlag] = useState<QuienRepara | null>(quienRepara ?? null);
  const [submitting, setSubmitting] = useState(false);
  const { role } = useAuth();
  const [forceMode, setForceMode] = useState(false);
  const isMx = String(market ?? '').toUpperCase().startsWith('MX');
  const isMxCaptacion = isMx && inspectionType === 'captacion';
  const canForce = isMx && (role === 'admin' || role === 'executive');
  const workOpen = needsQuienRepara && flag === 'homie' && !!workStatus && workStatus !== 'done'
    && !(isMxCaptacion && workStatus === 'not_applicable');
  // Cierre forzado MX: se muestra desde el inicio para escribir la nota y cerrar en un paso.
  useEffect(() => { setForceMode(canForce && workOpen); }, [canForce, workOpen, open]);

  // Check-in: se finaliza directo tras la inspección, sin revisión ni cotización.
  const finalizable = !!status && (
    inspectionType === 'check_in'
      ? CHECKIN_FINALIZABLE.has(status)
      : FINALIZABLE.has(status) ||
        (status === 'published' && ownerFeedbackStatus === 'accepted')
  );
  if (!finalizable) return null;

  const canSubmit = !submitting && (!needsQuienRepara || !!flag) && (!forceMode || !!note.trim());

  const handleSubmit = async () => {
    if (needsQuienRepara && !flag) return;
    setSubmitting(true);
    try {
      if (needsQuienRepara && flag && flag !== quienRepara) {
        const { error } = await supabase
          .from('inspections')
          .update({ quien_repara: flag })
          .eq('id', inspectionId);
        if (error) throw error;
      }
      const { data, error } = await supabase.rpc('finalize_inspection' as any, {
        p_inspection_id: inspectionId,
        p_note: note.trim() || null,
        p_force: forceMode,
      });
      if (error) throw error;
      const result = (data as any)?.status;
      if (inspectionType === 'check_in' && result !== 'noop') {
        void triggerCheckinCompletedSync(inspectionId);
        // Envío automático del informe al inquilino (solo Chile; no bloquea el cierre).
        void ensurePdfAndEmailTenant(inspectionId)
          .then((r) => {
            const d = describeCheckinEmailResult(r);
            if (d.message) toast({ title: d.ok ? 'Correo enviado' : 'Correo no enviado', description: d.message, variant: d.ok ? undefined : 'destructive' });
          })
          .catch((e) => toast({ variant: 'destructive', title: 'Correo no enviado', description: e?.message ?? 'No se pudo preparar el informe.' }));
      }
      toast({
        title: result === 'noop' ? 'Sin cambios' : 'Inspección finalizada',
        description: result === 'noop'
          ? 'La inspección ya estaba finalizada.'
          : 'El caso quedó en estado Finalizado.',
      });
      setOpen(false);
      setNote('');
      setForceMode(false);
      onFinalized?.();
    } catch (e: any) {
      const msg = String(e?.message ?? '');
      if (msg.includes('work_not_done') && canForce && !forceMode) {
        setForceMode(true);
        toast({ variant: 'destructive', title: 'Orden de trabajo abierta', description: 'Escribí el motivo del cierre forzado y confirmá.' });
        return;
      }
      toast({
        variant: 'destructive',
        title: 'No se pudo finalizar',
        description: msg.includes('not_authorized')
          ? 'No tienes permisos para finalizar esta inspección.'
          : msg.includes('additional_work_pending')
            ? 'Hay cotizaciones adicionales esperando respuesta o trabajos adicionales pendientes de aprobación.'
          : msg.includes('work_not_done')
            ? 'La orden de trabajo todavía no está terminada y aprobada.'
          : msg.includes('force_note_required')
            ? 'Escribí el motivo del cierre forzado.'
          : msg.includes('quien_repara_required')
            ? 'Indica quién repara antes de finalizar.'
          : msg.includes('invalid_status')
            ? 'La inspección debe estar aprobada para finalizarse.'
            : msg || 'Error inesperado.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant={variant} size={size} className="gap-2" onClick={() => setOpen(true)}>
        <CheckCircle2 className="h-4 w-4" /> Finalizar inspección
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Finalizar inspección</DialogTitle>
            <DialogDescription>
              El caso pasará a estado <strong>Finalizado</strong>. Esta acción queda registrada en el historial.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {needsQuienRepara && (
            <div className="space-y-2">
              <Label>¿Quién repara?</Label>
              <RadioGroup
                value={flag ?? ''}
                onValueChange={(v) => setFlag(v as QuienRepara)}
                className="space-y-1.5"
              >
                {QUIEN_REPARA_VALUES.map((value) => (
                  <div key={value} className="flex items-center gap-2">
                    <RadioGroupItem value={value} id={`finalize-qr-${value}`} />
                    <Label htmlFor={`finalize-qr-${value}`} className="font-normal cursor-pointer">
                      {QUIEN_REPARA_LABELS[value]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
            )}

            <div className="space-y-2">
              {forceMode && (
                <p className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
                  Cierre forzado: la orden de trabajo sigue abierta. Solo se permite en México y queda registrado en el historial.
                </p>
              )}
              <Label htmlFor="finalize-note">{forceMode ? 'Motivo del cierre forzado (obligatorio)' : 'Nota (opcional)'}</Label>
              <Textarea
                id="finalize-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contexto del cierre operativo"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={!canSubmit}>
              {submitting ? 'Finalizando...' : forceMode ? 'Forzar cierre' : 'Confirmar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default FinalizeInspectionButton;
