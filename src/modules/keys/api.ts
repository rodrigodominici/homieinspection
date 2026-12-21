import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { compressImage } from '@/shared/lib/inspection-photos';
import type { KeyMovementPayload } from '@/shared/lib/key-movement';

export type KeyMovement = Tables<'inspection_key_movements'>;

export const keyPhotoPath = (inspectionId: string, id: string) => `inspections/${inspectionId}/keys/${id}.jpg`;

export async function listKeyMovements(inspectionId: string): Promise<KeyMovement[]> {
  const { data, error } = await supabase
    .from('inspection_key_movements')
    .select('*')
    .eq('inspection_id', inspectionId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Comprime la foto de evidencia; devuelve null si no hay foto. */
export async function prepareKeyPhoto(file: File | null): Promise<Blob | null> {
  if (!file) return null;
  const blob = await compressImage(file);
  if (!blob) throw new Error('No se pudo procesar la foto.');
  return blob;
}

export async function uploadKeyPhoto(inspectionId: string, id: string, blob: Blob): Promise<string> {
  const path = keyPhotoPath(inspectionId, id);
  const { error } = await supabase.storage.from('inspection-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  return path;
}

const ERROR_MESSAGES: Record<string, string> = {
  not_authorized: 'No tenés permiso para registrar las llaves de esta inspección.',
  keys_market_not_enabled: 'El registro de llaves está disponible solo en Chile.',
  otro_no_disponible: '«Otro» ya no está disponible. Elegí otra opción.',
  candado_sin_codigo: 'Falta el código del candado.',
  persona_sin_nombre: 'Falta el nombre de quien tiene las llaves.',
  persona_sin_fecha: 'Falta la fecha en que devuelve las llaves.',
  persona_rol_invalido: 'Indicá quién tiene las llaves.',
  otro_sin_detalle: 'Falta el detalle de dónde quedan las llaves.',
  fecha_invalida: 'La fecha de devolución no es válida.',
  foto_invalida: 'No pudimos guardar la foto. Volvé a cargarla.',
  ubicacion_invalida: 'Elegí dónde quedan las llaves.',
  key_movement_immutable: 'Los movimientos de llaves no se pueden editar.',
};

export function keyMovementErrorMessage(e: unknown): string {
  const raw = String((e as { message?: string })?.message ?? e ?? '');
  const code = Object.keys(ERROR_MESSAGES).find((k) => raw.includes(k));
  return code ? ERROR_MESSAGES[code] : 'No pudimos guardar dónde quedan las llaves.';
}

export async function recordKeyMovement(opts: {
  inspectionId: string;
  origin: 'recepcion' | 'administrador';
  payload: KeyMovementPayload;
  photo?: Blob | null;
  clientId?: string;
}): Promise<string> {
  const clientId = opts.clientId ?? crypto.randomUUID();
  const payload = { ...opts.payload };
  if (opts.photo) payload.foto_path = await uploadKeyPhoto(opts.inspectionId, clientId, opts.photo);
  const { data, error } = await supabase.rpc('record_key_movement', {
    p_inspection_id: opts.inspectionId,
    p_origin: opts.origin,
    p_data: payload as never,
    p_client_id: clientId,
  });
  if (error) throw error;
  return data as string;
}
