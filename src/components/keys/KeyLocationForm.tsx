import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  KEY_ACCESSES, KEY_ACCESS_LABELS, KEY_HOLDER_LABELS, KEY_HOLDER_ROLES, keyLocationOptions, keyMovementErrors, santiagoToday,
  type KeyAccess, type KeyHolderRole, type KeyLocation, type KeyMovementForm,
} from '@/shared/lib/key-movement';

interface Props {
  value: KeyMovementForm;
  onChange: (next: KeyMovementForm) => void;
  photo?: File | null;
  onPhotoChange?: (file: File | null) => void;
  /** Prefijo para los ids de los campos cuando hay más de un formulario en pantalla. */
  idPrefix?: string;
  today?: string;
  disabled?: boolean;
}

/** Formulario único «¿Dónde quedan las llaves?» (recepción, cierre de OT y corrección). */
export function KeyLocationForm({ value, onChange, photo, onPhotoChange, idPrefix = 'keys', today = santiagoToday(), disabled }: Props) {
  const set = (patch: Partial<KeyMovementForm>) => onChange({ ...value, ...patch });
  const errors = keyMovementErrors(value, today);
  const id = (name: string) => `${idPrefix}-${name}`;
  const hint = (field: keyof typeof errors) =>
    value.ubicacion && errors[field] ? <p className="text-xs text-destructive">{errors[field]}</p> : null;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={id('ubicacion')}>¿Dónde quedan las llaves?</Label>
        <Select value={value.ubicacion} onValueChange={(v) => set({ ubicacion: v as KeyLocation })} disabled={disabled}>
          <SelectTrigger id={id('ubicacion')}><SelectValue placeholder="Elegí una opción" /></SelectTrigger>
          <SelectContent>
            {keyLocationOptions(today).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {value.ubicacion === 'candado' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={id('codigo')}>Código del candado</Label>
            <Input id={id('codigo')} value={value.codigo} onChange={(e) => set({ codigo: e.target.value })} placeholder="Ej. 4821" autoComplete="off" disabled={disabled} />
            {hint('codigo')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={id('lugar')}>Dónde está el candado (opcional)</Label>
            <Input id={id('lugar')} value={value.lugar} onChange={(e) => set({ lugar: e.target.value })} placeholder="Ej. Reja del estacionamiento" disabled={disabled} />
          </div>
        </div>
      )}

      {value.ubicacion === 'persona' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={id('rol')}>Quién las tiene</Label>
            <Select value={value.personaRol} onValueChange={(v) => set({ personaRol: v as KeyHolderRole })} disabled={disabled}>
              <SelectTrigger id={id('rol')}><SelectValue placeholder="Elegí una opción" /></SelectTrigger>
              <SelectContent>
                {KEY_HOLDER_ROLES.map((r) => <SelectItem key={r} value={r}>{KEY_HOLDER_LABELS[r]}</SelectItem>)}
              </SelectContent>
            </Select>
            {hint('personaRol')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={id('nombre')}>Nombre</Label>
            <Input id={id('nombre')} value={value.personaNombre} onChange={(e) => set({ personaNombre: e.target.value })} disabled={disabled} />
            {hint('personaNombre')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={id('devuelve')}>Las devuelve el{value.personaRol === 'propietario' ? ' (opcional)' : ''}</Label>
            <Input id={id('devuelve')} type="date" value={value.devuelveEl} onChange={(e) => set({ devuelveEl: e.target.value })} disabled={disabled} />
            {hint('devuelveEl')}
          </div>
        </div>
      )}

      {value.ubicacion && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor={id('detalle')}>{value.ubicacion === 'otro' ? 'Detalle' : 'Nota (opcional)'}</Label>
            <Textarea id={id('detalle')} rows={2} value={value.detalle} onChange={(e) => set({ detalle: e.target.value })} disabled={disabled} />
            {hint('detalle')}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Qué hay (opcional)</legend>
            <div className="grid grid-cols-2 gap-2">
              {KEY_ACCESSES.map((a) => (
                <label key={a} htmlFor={id(a)} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    id={id(a)}
                    checked={value.accesos.includes(a)}
                    disabled={disabled}
                    onCheckedChange={(c) => set({ accesos: c ? [...value.accesos, a] : value.accesos.filter((x: KeyAccess) => x !== a) })}
                  />
                  {KEY_ACCESS_LABELS[a]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={id('juegos')}>Juegos (opcional)</Label>
              <Input id={id('juegos')} type="number" inputMode="numeric" min={1} step={1} value={value.juegos} onChange={(e) => set({ juegos: e.target.value })} disabled={disabled} />
              {hint('juegos')}
            </div>
            {onPhotoChange && (
              <div className="space-y-1.5">
                <Label htmlFor={id('foto')}>Foto (opcional)</Label>
                <Input id={id('foto')} type="file" accept="image/*" disabled={disabled} onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)} />
                {photo && <p className="text-xs text-muted-foreground truncate">{photo.name}</p>}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default KeyLocationForm;
