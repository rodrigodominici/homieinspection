/**
 * «¿Dónde quedan las llaves?» — reglas compartidas por recepción, cierre de
 * orden de trabajo y corrección del administrador (solo Chile).
 * El servidor repite estas validaciones en `key_movement_error`.
 */
export const KEY_LOCATIONS = ['candado', 'conserjeria', 'oficina_homie', 'persona', 'otro'] as const;
export type KeyLocation = (typeof KEY_LOCATIONS)[number];
export const KEY_HOLDER_ROLES = ['receptor', 'contratista', 'propietario', 'administracion'] as const;
export type KeyHolderRole = (typeof KEY_HOLDER_ROLES)[number];
export const KEY_ACCESSES = ['llave_depto', 'control_porton', 'tarjeta', 'tag'] as const;
export type KeyAccess = (typeof KEY_ACCESSES)[number];
export type KeyOrigin = 'recepcion' | 'orden_trabajo' | 'administrador';

/** «Otro» es transitorio: deja de ofrecerse desde esta fecha (hora de Santiago). */
export const OTRO_CUTOFF = '2027-02-01';

export const KEY_LOCATION_LABELS: Record<KeyLocation, string> = {
  candado: 'Candado',
  conserjeria: 'Conserjería',
  oficina_homie: 'Oficina Homie',
  persona: 'En manos de una persona',
  otro: 'Otro',
};
export const KEY_HOLDER_LABELS: Record<KeyHolderRole, string> = {
  receptor: 'Receptor',
  contratista: 'Contratista',
  propietario: 'Propietario',
  administracion: 'Administración del edificio',
};
export const KEY_ACCESS_LABELS: Record<KeyAccess, string> = {
  llave_depto: 'Llave del depto',
  control_porton: 'Control del portón',
  tarjeta: 'Tarjeta',
  tag: 'Tag',
};
export const KEY_ORIGIN_LABELS: Record<KeyOrigin, string> = {
  recepcion: 'Recepción',
  orden_trabajo: 'Cierre de orden de trabajo',
  administrador: 'Corrección del administrador',
};

/** Fecha de hoy en Santiago, en formato YYYY-MM-DD. */
export function santiagoToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function keyLocationOptions(today: string = santiagoToday()): { value: KeyLocation; label: string }[] {
  return KEY_LOCATIONS.filter((v) => v !== 'otro' || today < OTRO_CUTOFF).map((value) => ({ value, label: KEY_LOCATION_LABELS[value] }));
}

export interface KeyMovementForm {
  ubicacion: KeyLocation | '';
  codigo: string;
  lugar: string;
  personaRol: KeyHolderRole | '';
  personaNombre: string;
  devuelveEl: string;
  detalle: string;
  accesos: KeyAccess[];
  juegos: string;
}

export const EMPTY_KEY_MOVEMENT_FORM: KeyMovementForm = {
  ubicacion: '', codigo: '', lugar: '', personaRol: '', personaNombre: '', devuelveEl: '', detalle: '', accesos: [], juegos: '',
};

export type KeyMovementField = 'ubicacion' | 'codigo' | 'personaRol' | 'personaNombre' | 'devuelveEl' | 'detalle' | 'juegos';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
function validDate(v: string): boolean {
  if (!ISO_DATE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Devuelve un mensaje por cada campo que impide guardar; vacío si se puede guardar. */
export function keyMovementErrors(form: KeyMovementForm, today: string = santiagoToday()): Partial<Record<KeyMovementField, string>> {
  const e: Partial<Record<KeyMovementField, string>> = {};
  if (!form.ubicacion || !KEY_LOCATIONS.includes(form.ubicacion)) {
    e.ubicacion = 'Elegí dónde quedan las llaves.';
    return e;
  }
  if (form.ubicacion === 'otro' && today >= OTRO_CUTOFF) e.ubicacion = '«Otro» ya no está disponible.';
  if (form.ubicacion === 'candado' && !form.codigo.trim()) e.codigo = 'Indicá el código del candado.';
  if (form.ubicacion === 'persona') {
    if (!form.personaRol) e.personaRol = 'Indicá quién las tiene.';
    if (!form.personaNombre.trim()) e.personaNombre = 'Indicá el nombre.';
    if (form.personaRol !== 'propietario' && !form.devuelveEl) e.devuelveEl = 'Indicá cuándo las devuelve.';
    else if (form.devuelveEl && !validDate(form.devuelveEl)) e.devuelveEl = 'La fecha no es válida.';
  }
  if (form.ubicacion === 'otro' && !form.detalle.trim()) e.detalle = 'Contá dónde quedan.';
  if (form.juegos.trim() !== '') {
    const n = Number(form.juegos);
    if (!Number.isInteger(n) || n < 1) e.juegos = 'Tiene que ser un número entero, 1 o más.';
  }
  return e;
}

export const isKeyMovementValid = (form: KeyMovementForm, today?: string) => Object.keys(keyMovementErrors(form, today)).length === 0;

/** Cuerpo que se guarda: los mismos nombres que usa Rent Manager en `data`. */
export interface KeyMovementPayload {
  ubicacion: KeyLocation;
  candado?: { codigo: string; lugar?: string };
  persona?: { rol: KeyHolderRole; nombre: string; devuelve_el?: string };
  detalle?: string;
  accesos?: KeyAccess[];
  juegos?: number;
  foto_path?: string;
}

export function buildKeyMovementPayload(form: KeyMovementForm, today: string = santiagoToday()): KeyMovementPayload {
  if (!isKeyMovementValid(form, today)) throw new Error('key_movement_invalid');
  const p: KeyMovementPayload = { ubicacion: form.ubicacion as KeyLocation };
  if (p.ubicacion === 'candado') {
    p.candado = { codigo: form.codigo.trim() };
    if (form.lugar.trim()) p.candado.lugar = form.lugar.trim();
  }
  if (p.ubicacion === 'persona') {
    p.persona = { rol: form.personaRol as KeyHolderRole, nombre: form.personaNombre.trim() };
    if (form.devuelveEl) p.persona.devuelve_el = form.devuelveEl;
  }
  if (form.detalle.trim()) p.detalle = form.detalle.trim();
  const accesos = KEY_ACCESSES.filter((a) => form.accesos.includes(a));
  if (accesos.length) p.accesos = accesos;
  if (form.juegos.trim() !== '') p.juegos = Number(form.juegos);
  return p;
}

export interface KeyMovementActor { email: string; nombre: string; rol: string }

/**
 * `data` del aviso `inspection.keys_updated`. El servidor arma el mismo cuerpo
 * en `key_movement_insert`; esta copia documenta y prueba el formato acordado.
 */
export function toRentManagerKeysData(payload: KeyMovementPayload, ctx: { origen: KeyOrigin; cargadoPor?: KeyMovementActor; fotoUrl?: string }) {
  const { foto_path: _omit, ...rest } = payload;
  return {
    ...rest,
    ...(ctx.fotoUrl ? { foto_url: ctx.fotoUrl } : {}),
    origen: ctx.origen,
    ...(ctx.cargadoPor ? { cargado_por: ctx.cargadoPor } : {}),
  };
}

export function keyLocationLabel(v: string | null | undefined): string {
  return (v && KEY_LOCATION_LABELS[v as KeyLocation]) || v || 'Sin registrar';
}
