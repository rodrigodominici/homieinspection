import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Loader2, CloudOff, History, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sensitive } from '@/components/Sensitive';
import { getSignedPhotoUrl } from '@/lib/photo-urls';
import { useOfflineQueue } from '@/shared/hooks/useOfflineQueue';
import { saveOrQueueKeyMovement } from '@/shared/lib/offline-queue';
import {
  EMPTY_KEY_MOVEMENT_FORM, KEY_ACCESS_LABELS, KEY_HOLDER_LABELS, KEY_ORIGIN_LABELS, buildKeyMovementPayload, isKeyMovementValid, keyLocationLabel,
  type KeyAccess, type KeyHolderRole, type KeyMovementForm, type KeyOrigin,
} from '@/shared/lib/key-movement';
import { keyMovementErrorMessage, listKeyMovements, prepareKeyPhoto, recordKeyMovement, type KeyMovement } from '@/modules/keys/api';
import { KeyLocationForm } from './KeyLocationForm';

const fmtDate = (v: string) => new Date(`${v}T12:00:00`).toLocaleDateString('es-CL');
const fmtDateTime = (v: string) => new Date(v).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });

export function KeyMovementDetails({ m }: { m: Pick<KeyMovement, 'location' | 'lock_code' | 'lock_place' | 'holder_role' | 'holder_name' | 'return_date' | 'detail' | 'accesses' | 'key_sets'> }) {
  return (
    <div className="space-y-1 text-sm">
      <p className="font-medium">{keyLocationLabel(m.location)}</p>
      {m.location === 'candado' && (
        <p>
          Código: <Sensitive className="font-mono font-semibold tracking-wider">{m.lock_code}</Sensitive>
          {m.lock_place ? ` · ${m.lock_place}` : ''}
        </p>
      )}
      {m.location === 'persona' && (
        <p>
          {KEY_HOLDER_LABELS[m.holder_role as KeyHolderRole] ?? m.holder_role}: <Sensitive>{m.holder_name}</Sensitive>
          {m.return_date ? ` · las devuelve el ${fmtDate(m.return_date)}` : ''}
        </p>
      )}
      {m.detail && <p className="text-muted-foreground whitespace-pre-wrap">{m.detail}</p>}
      {(m.accesses?.length > 0 || m.key_sets) && (
        <p className="text-muted-foreground">
          {[m.accesses?.map((a) => KEY_ACCESS_LABELS[a as KeyAccess] ?? a).join(', '), m.key_sets ? `${m.key_sets} ${m.key_sets === 1 ? 'juego' : 'juegos'}` : '']
            .filter(Boolean).join(' · ')}
        </p>
      )}
    </div>
  );
}

function MovementMeta({ m }: { m: KeyMovement }) {
  const openPhoto = async () => {
    const url = await getSignedPhotoUrl(m.photo_path);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
    else toast.error('No pudimos abrir la foto');
  };
  return (
    <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>{KEY_ORIGIN_LABELS[m.origin as KeyOrigin] ?? m.origin}</span>
      <span>· {m.created_by_name ?? 'Sin nombre'} · {fmtDateTime(m.created_at)}</span>
      {m.photo_path && (
        <button type="button" onClick={() => void openPhoto()} className="inline-flex items-center gap-1 text-primary hover:underline">
          <ImageIcon className="h-3 w-3" /> Ver foto
        </button>
      )}
    </p>
  );
}

interface Props {
  inspectionId: string;
  /** Quién puede cargar desde esta tarjeta; sin valor es solo lectura. */
  action?: 'recepcion' | 'administrador';
  /** Avisa si la recepción ya tiene las llaves registradas (guardadas o en espera de señal). */
  onReceptionRecorded?: (recorded: boolean) => void;
  className?: string;
}

/** Último movimiento de llaves e historial de una inspección de Chile. */
export function KeyMovementsCard({ inspectionId, action, onReceptionRecorded, className }: Props) {
  const queryClient = useQueryClient();
  const offline = useOfflineQueue();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['key-movements', inspectionId],
    queryFn: () => listKeyMovements(inspectionId),
    retry: false,
  });
  const [open, setOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [form, setForm] = useState<KeyMovementForm>(EMPTY_KEY_MOVEMENT_FORM);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const movements = data ?? [];
  const queued = offline.ops.filter((o) => o.kind === 'key_movement' && o.inspectionId === inspectionId);
  const receptionRecorded = queued.length > 0 || movements.some((m) => m.origin === 'recepcion');

  useEffect(() => { onReceptionRecorded?.(receptionRecorded); }, [receptionRecorded, onReceptionRecorded]);
  // Cuando la cola sin conexión termina de enviar, traemos el movimiento guardado.
  useEffect(() => { if (queued.length === 0) void queryClient.invalidateQueries({ queryKey: ['key-movements', inspectionId] }); }, [queued.length, inspectionId, queryClient]);

  if (!action && (isLoading || isError || movements.length === 0)) return null;

  const latest = movements[0];
  const save = async () => {
    if (!action) return;
    setBusy(true);
    try {
      const payload = buildKeyMovementPayload(form);
      const blob = await prepareKeyPhoto(photo);
      if (action === 'recepcion') {
        const result = await saveOrQueueKeyMovement(inspectionId, payload, blob);
        toast.success(result === 'saved' ? 'Llaves registradas' : 'Guardado en el teléfono. Se envía cuando vuelva la señal.');
      } else {
        await recordKeyMovement({ inspectionId, origin: 'administrador', payload, photo: blob });
        toast.success('Corrección registrada');
      }
      setOpen(false); setForm(EMPTY_KEY_MOVEMENT_FORM); setPhoto(null);
      await queryClient.invalidateQueries({ queryKey: ['key-movements', inspectionId] });
    } catch (e) {
      toast.error(keyMovementErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const actionLabel = action === 'administrador' ? 'Corregir llaves' : latest || queued.length ? 'Registrar un cambio' : 'Registrar llaves';

  return (
    <Card className={className}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-semibold flex items-center gap-2"><KeyRound className="h-4 w-4" /> ¿Dónde quedan las llaves?</p>
          {action && <Button size="sm" variant={latest || queued.length ? 'outline' : 'default'} onClick={() => setOpen(true)}>{actionLabel}</Button>}
        </div>

        {queued.length > 0 && (
          <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2 flex items-center gap-2">
            <CloudOff className="h-3.5 w-3.5" /> Guardado en el teléfono: {keyLocationLabel((queued[queued.length - 1] as { payload: { ubicacion: string } }).payload.ubicacion)}. Se envía cuando vuelva la señal.
          </p>
        )}

        {latest ? (
          <div className="space-y-1.5">
            <KeyMovementDetails m={latest} />
            <MovementMeta m={latest} />
          </div>
        ) : queued.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {isLoading ? 'Cargando…' : action === 'recepcion' ? 'Todavía no registraste dónde quedan las llaves.' : 'Sin movimientos registrados.'}
          </p>
        ) : null}

        {movements.length > 1 && (
          <div>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setShowHistory((v) => !v)}>
              <History className="mr-1 h-3.5 w-3.5" /> {showHistory ? 'Ocultar historial' : `Ver historial (${movements.length - 1} anteriores)`}
            </Button>
            {showHistory && (
              <ol className="mt-2 space-y-3 border-l pl-3">
                {movements.slice(1).map((m) => (
                  <li key={m.id} className="space-y-1">
                    <KeyMovementDetails m={m} />
                    <MovementMeta m={m} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </CardContent>

      {action && (
        <Dialog open={open} onOpenChange={(o) => { if (!busy) setOpen(o); }}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{action === 'administrador' ? 'Corregir dónde quedan las llaves' : '¿Dónde quedan las llaves?'}</DialogTitle>
              <DialogDescription>
                {action === 'administrador'
                  ? 'La corrección se guarda como un movimiento nuevo; los anteriores quedan en el historial.'
                  : 'Cada cambio queda guardado en el historial de la inspección.'}
              </DialogDescription>
            </DialogHeader>
            <KeyLocationForm value={form} onChange={setForm} photo={photo} onPhotoChange={setPhoto} idPrefix={`keys-${action}`} disabled={busy} />
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button>
              <Button disabled={busy || !isKeyMovementValid(form)} onClick={() => void save()}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Guardar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}

export default KeyMovementsCard;
