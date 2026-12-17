import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Camera, Loader2, Save, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import ContractorLayout from './ContractorLayout';
import ContractorLinePrice from './ContractorLinePrice';
import SignedPhotoImg from '@/components/SignedPhotoImg';
import { photoUploadErrorLabel, uploadInspectionPhotos } from '@/shared/lib/inspection-photos';
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchWorkOrderDetail,
  acceptWorkOrder,
  updateWorkOrderItem,
  type WorkOrderItemDetail,
} from '@/modules/work-orders/api/work-orders.service';
import { isWorkOrderEditable, isWorkOrderPendingAcceptance, type WorkOrderItemStatus } from '@/lib/work-order-status';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: { value: WorkOrderItemStatus; label: string }[] = [
  { value: 'in_progress', label: 'En curso' },
  { value: 'done', label: 'Terminada' },
  { value: 'not_done', label: 'Por ejecutar' },
];

export default function ContractorItemDetail() {
  const { id, itemId } = useParams<{ id: string; itemId: string }>();
  const { profile } = useAuth();
  const [item, setItem] = useState<WorkOrderItemDetail | null>(null);
  const [inspectionId, setInspectionId] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [market, setMarket] = useState<string>('CL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [uploadingStage, setUploadingStage] = useState<'before' | 'after' | 'warranty' | null>(null);

  const [status, setStatus] = useState<WorkOrderItemStatus>('pending');
  const [comment, setComment] = useState('');
  const [notDoneReason, setNotDoneReason] = useState('');

  const beforeInput = useRef<HTMLInputElement>(null);
  const afterInput = useRef<HTMLInputElement>(null);
  const warrantyInput = useRef<HTMLInputElement>(null);

  /**
   * `resetForm` en false conserva lo que el contratista está editando (estado,
   * comentario, motivo) — necesario al refrescar luego de subir fotos, para no
   * descartar una selección todavía sin guardar.
   */
  const load = useCallback(async (resetForm = true) => {
    if (!id || !itemId) return;
    try {
      const detail = await fetchWorkOrderDetail(id);
      const found = detail.items.find((i) => i.id === itemId) ?? null;
      setItem(found);
      setInspectionId(detail.order.inspection_id);
      setOrderStatus(detail.order.status);
      setMarket(detail.inspection?.market ?? 'CL');
      if (found && resetForm) {
        setStatus(found.status);
        setComment(found.comment ?? '');
        setNotDoneReason(found.not_done_reason ?? '');
      }
    } catch {
      toast.error('No pudimos abrir esta reparación');
    } finally {
      setLoading(false);
    }
  }, [id, itemId]);

  useEffect(() => { void load(); }, [load]);

  const editable = !!item && isWorkOrderEditable(orderStatus) && !item.quotation_paused && !item.is_archived;
  const canUpload = editable && !!item?.repair;
  const pendingAcceptance = isWorkOrderPendingAcceptance(orderStatus) && !!item && !item.is_archived;
  const before = useMemo(() => (item?.photos ?? []).filter((p) => p.photo_stage === 'before'), [item]);
  const after = useMemo(() => (item?.photos ?? []).filter((p) => p.photo_stage === 'after' || p.photo_stage == null), [item]);
  const warranty = useMemo(() => (item?.photos ?? []).filter((p) => p.photo_stage === 'warranty'), [item]);
  const latestCheck = item?.latest_final_check ?? null;
  const showWarrantyBlock = latestCheck?.result === 'not_complies' || warranty.length > 0 || (item?.final_checks?.some((c) => c.result === 'not_complies') ?? false);

  const handleAccept = async () => {
    if (!id || accepting || !pendingAcceptance) return;
    setAccepting(true);
    try {
      await acceptWorkOrder(id);
      toast.success('Orden aceptada. Ya podés registrar las reparaciones.');
      await load(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No pudimos aceptar la orden');
    } finally {
      setAccepting(false);
    }
  };

  const handleSave = async () => {
    if (!itemId) return;
    if (status === 'not_done' && !notDoneReason.trim()) {
      toast.error('Contanos por qué no se realizó');
      return;
    }
    setSaving(true);
    try {
      await updateWorkOrderItem(itemId, {
        ...(item?.status === 'done' ? {} : { status }),
        comment: comment.trim() || null,
        not_done_reason: status === 'not_done' ? notDoneReason.trim() : null,
      });
      toast.success('Registro guardado');
      await load();
    } catch {
      toast.error('No pudimos guardar el registro');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (files: FileList | null, stage: 'before' | 'after' | 'warranty') => {
    if (!files || files.length === 0) return;
    if (!inspectionId || !item?.repair || !itemId || !canUpload) {
      toast.error('No se pudo cargar la reparación. Volvé a abrirla antes de subir fotos.');
      return;
    }
    setUploadingStage(stage);
    try {
      await uploadInspectionPhotos({
        inspectionId,
        sectionId: item.repair.inspection_section_id,
        sectionKey: `obra-${stage}`,
        files: Array.from(files),
        uploadedBy: profile?.id,
        startingSortOrder: (item.photos.length ?? 0),
        workOrderItemId: itemId,
        photoStage: stage,
      });
      toast.success(stage === 'warranty' ? 'Fotos de garantía subidas' : 'Fotos subidas');
    } catch (error) {
      const message = photoUploadErrorLabel(error);
      toast.error(message.title, { description: message.description });
    } finally {
      await load(false);
      setUploadingStage(null);
    }
  };

  if (loading) {
    return (
      <ContractorLayout title="Reparación" backTo={`/contratista/orden/${id}`}>
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </ContractorLayout>
    );
  }

  const stageLabel = (stage: 'before' | 'after' | 'warranty') =>
    stage === 'before' ? 'Antes' : stage === 'after' ? 'Después' : 'Fotos de garantía';

  const stageInput = (stage: 'before' | 'after' | 'warranty') =>
    stage === 'before' ? beforeInput : stage === 'after' ? afterInput : warrantyInput;

  const renderGallery = (photos: typeof before, stage: 'before' | 'after' | 'warranty') => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">{stageLabel(stage)}</p>
        {canUpload && (
          <Button
            variant="outline"
            size="sm"
            disabled={uploadingStage !== null}
            onClick={() => stageInput(stage).current?.click()}
          >
            {uploadingStage === stage ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Camera className="h-3.5 w-3.5 mr-1" />}
            Agregar
          </Button>
        )}
      </div>
      {photos.length === 0 ? (
        <p className="text-xs text-muted-foreground">Sin fotos.</p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p) => (
            <SignedPhotoImg
              key={p.id}
              url=""
              storagePath={p.storage_path}
              alt={`${stageLabel(stage)} de la reparación`}
              loading="lazy"
              className="aspect-square w-full rounded-lg object-cover bg-muted"
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <ContractorLayout
      title={item?.repair?.title_snapshot ?? 'Reparación'}
      subtitle={item?.repair?.category_snapshot ?? undefined}
      backTo={`/contratista/orden/${id}`}
    >
      <Card>
        <CardContent className="p-4 space-y-2 text-sm">
          {!item?.repair && (
            <div className="space-y-2">
              <p className="text-muted-foreground">No pudimos cargar los datos de esta reparación.</p>
              <Button variant="outline" size="sm" onClick={() => void load(false)}>Volver a cargar</Button>
            </div>
          )}
          {item?.quotation_paused && <p className="text-sm font-medium text-muted-foreground">Partida pausada: cambios de cotización pendientes de aprobación.</p>}
          {item?.repair?.description_snapshot && (
            <p className="text-muted-foreground">{item.repair.description_snapshot}</p>
          )}
          {item?.repair && (
            <div className="rounded-lg border p-3 space-y-1">
              <p className="text-xs text-muted-foreground">Cantidad y monto (sin IVA)</p>
              <ContractorLinePrice repair={item.repair} unit={item.repair.unit} market={market} />
            </div>
          )}
          {item?.repair?.notes && <p className="text-xs text-muted-foreground">Nota: {item.repair.notes}</p>}
        </CardContent>
      </Card>

      {showWarrantyBlock && (
        <Card className={latestCheck?.result === 'not_complies' ? 'border-[hsl(var(--status-needs-changes-fg))]/40' : undefined}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">Revisión final · Garantía</p>
              {latestCheck && (
                <span
                  className={cn(
                    'whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold',
                    latestCheck.result === 'not_complies'
                      ? 'bg-[hsl(var(--status-needs-changes-bg))] text-[hsl(var(--status-needs-changes-fg))]'
                      : 'bg-primary/10 text-primary',
                  )}
                >
                  {latestCheck.result === 'not_complies' ? 'No cumple' : 'Cumple'}
                </span>
              )}
            </div>
            {latestCheck?.comment && (
              <p className="text-xs text-foreground whitespace-pre-line">
                <span className="font-medium">Observación del receptor: </span>
                {latestCheck.comment}
              </p>
            )}
            {latestCheck?.photo_path && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Foto de la observación</p>
                <SignedPhotoImg
                  url=""
                  storagePath={latestCheck.photo_path}
                  alt="Foto de observación del receptor"
                  loading="lazy"
                  className="h-32 w-32 rounded-lg object-cover bg-muted"
                />
              </div>
            )}
            {renderGallery(warranty, 'warranty')}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="space-y-2">
            <Label className="text-sm">Estado del trabajo</Label>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  disabled={!editable || item?.status === 'done'}
                  onClick={() => setStatus(opt.value)}
                  className={cn(
                    'rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
                    status === opt.value ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground',
                    !editable && 'opacity-60',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {status === 'not_done' && (
            <div className="space-y-1.5">
              <Label htmlFor="reason" className="text-sm">Motivo</Label>
              <Textarea id="reason" value={notDoneReason} disabled={!editable} onChange={(e) => setNotDoneReason(e.target.value)} rows={3} />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="comment" className="text-sm">Comentario del trabajo</Label>
            <Textarea id="comment" value={comment} disabled={!editable} onChange={(e) => setComment(e.target.value)} rows={3} />
          </div>

          {editable && (
            <Button className="w-full h-11" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Guardar registro
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          {pendingAcceptance && (
            <div className="space-y-3">
              <p className="text-sm font-medium">Aceptá la orden para subir fotos</p>
              <Button className="w-full min-h-11" onClick={handleAccept} disabled={accepting}>
                {accepting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ThumbsUp className="h-4 w-4 mr-2" />}
                Aceptar orden
              </Button>
            </div>
          )}
          {renderGallery(before, 'before')}
          {renderGallery(after, 'after')}
        </CardContent>
      </Card>

      <input ref={beforeInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void handleUpload(e.target.files, 'before'); e.target.value = ''; }} />
      <input ref={afterInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void handleUpload(e.target.files, 'after'); e.target.value = ''; }} />
      <input ref={warrantyInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void handleUpload(e.target.files, 'warranty'); e.target.value = ''; }} />
    </ContractorLayout>
  );
}
