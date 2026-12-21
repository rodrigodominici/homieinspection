import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EMPTY_KEY_MOVEMENT_FORM, OTRO_CUTOFF, buildKeyMovementPayload, isKeyMovementValid, keyLocationOptions, keyMovementErrors, santiagoToday,
  toRentManagerKeysData, type KeyMovementForm,
} from '@/shared/lib/key-movement';
import { preparePhotoPayload } from '../../supabase/functions/_shared/rent-manager-photos';
import { deliveryResult } from '../../supabase/functions/_shared/rent-manager-delivery';

const TODAY = '2026-12-21';
const form = (patch: Partial<KeyMovementForm>): KeyMovementForm => ({ ...EMPTY_KEY_MOVEMENT_FORM, ...patch });

describe('¿Dónde quedan las llaves? · cuerpo del aviso a Rent Manager', () => {
  it('ejemplo 1 del documento: candado en la recepción', () => {
    const payload = buildKeyMovementPayload(form({ ubicacion: 'candado', codigo: ' 4821 ', lugar: 'Reja del estacionamiento', accesos: ['control_porton', 'llave_depto'], juegos: '2' }), TODAY);
    const fotoUrl = 'https://example.supabase.co/storage/v1/object/sign/inspection-photos/ejemplo/candado.jpg?token=ejemplo';
    expect(toRentManagerKeysData({ ...payload, foto_path: 'inspections/x/keys/y.jpg' }, {
      origen: 'recepcion', fotoUrl, cargadoPor: { email: 'receptor@example.com', nombre: 'Receptor de ejemplo', rol: 'receptor' },
    })).toEqual({
      ubicacion: 'candado',
      candado: { codigo: '4821', lugar: 'Reja del estacionamiento' },
      accesos: ['llave_depto', 'control_porton'],
      juegos: 2,
      foto_url: fotoUrl,
      origen: 'recepcion',
      cargado_por: { email: 'receptor@example.com', nombre: 'Receptor de ejemplo', rol: 'receptor' },
    });
  });

  it('ejemplo 2 del documento: en manos del contratista al cerrar la orden', () => {
    const payload = buildKeyMovementPayload(form({ ubicacion: 'persona', personaRol: 'contratista', personaNombre: 'Contratista de ejemplo', devuelveEl: '2027-01-14', accesos: ['llave_depto', 'control_porton'], juegos: '2' }), TODAY);
    expect(toRentManagerKeysData(payload, { origen: 'orden_trabajo', cargadoPor: { email: 'contratista@example.com', nombre: 'Contratista de ejemplo', rol: 'contratista' } })).toEqual({
      ubicacion: 'persona',
      persona: { rol: 'contratista', nombre: 'Contratista de ejemplo', devuelve_el: '2027-01-14' },
      accesos: ['llave_depto', 'control_porton'],
      juegos: 2,
      origen: 'orden_trabajo',
      cargado_por: { email: 'contratista@example.com', nombre: 'Contratista de ejemplo', rol: 'contratista' },
    });
  });

  it('conserjería y oficina Homie solo llevan la ubicación y la nota opcional', () => {
    expect(buildKeyMovementPayload(form({ ubicacion: 'conserjeria' }), TODAY)).toEqual({ ubicacion: 'conserjeria' });
    expect(buildKeyMovementPayload(form({ ubicacion: 'oficina_homie', detalle: 'Cajón 3' }), TODAY)).toEqual({ ubicacion: 'oficina_homie', detalle: 'Cajón 3' });
  });

  it('propietario no necesita fecha de devolución', () => {
    expect(buildKeyMovementPayload(form({ ubicacion: 'persona', personaRol: 'propietario', personaNombre: 'Ana Pérez' }), TODAY))
      .toEqual({ ubicacion: 'persona', persona: { rol: 'propietario', nombre: 'Ana Pérez' } });
  });

  it('«Otro» lleva el detalle obligatorio', () => {
    expect(buildKeyMovementPayload(form({ ubicacion: 'otro', detalle: 'Buzón del edificio' }), TODAY)).toEqual({ ubicacion: 'otro', detalle: 'Buzón del edificio' });
  });

  it('no arrastra datos de otra opción al cambiar la ubicación', () => {
    expect(buildKeyMovementPayload(form({ ubicacion: 'conserjeria', codigo: '4821', lugar: 'Reja', personaRol: 'receptor', personaNombre: 'X', devuelveEl: '2027-01-01' }), TODAY))
      .toEqual({ ubicacion: 'conserjeria' });
  });
});

describe('¿Dónde quedan las llaves? · obligatorios', () => {
  it('sin ubicación no se puede guardar', () => {
    expect(isKeyMovementValid(form({}), TODAY)).toBe(false);
    expect(() => buildKeyMovementPayload(form({}), TODAY)).toThrow('key_movement_invalid');
  });
  it('candado sin código da error', () => {
    expect(keyMovementErrors(form({ ubicacion: 'candado', codigo: '  ' }), TODAY)).toHaveProperty('codigo');
    expect(isKeyMovementValid(form({ ubicacion: 'candado', codigo: '4821' }), TODAY)).toBe(true);
  });
  it('persona sin nombre da error', () => {
    expect(keyMovementErrors(form({ ubicacion: 'persona', personaRol: 'receptor', devuelveEl: '2027-01-10' }), TODAY)).toHaveProperty('personaNombre');
  });
  it('persona sin fecha da error, salvo propietario', () => {
    for (const rol of ['receptor', 'contratista', 'administracion'] as const) {
      expect(keyMovementErrors(form({ ubicacion: 'persona', personaRol: rol, personaNombre: 'X' }), TODAY)).toHaveProperty('devuelveEl');
    }
    expect(keyMovementErrors(form({ ubicacion: 'persona', personaRol: 'propietario', personaNombre: 'X' }), TODAY)).toEqual({});
  });
  it('persona sin rol da error', () => {
    expect(keyMovementErrors(form({ ubicacion: 'persona', personaNombre: 'X', devuelveEl: '2027-01-10' }), TODAY)).toHaveProperty('personaRol');
  });
  it('«Otro» sin detalle da error', () => {
    expect(keyMovementErrors(form({ ubicacion: 'otro' }), TODAY)).toHaveProperty('detalle');
  });
  it('juegos tiene que ser un entero, 1 o más', () => {
    for (const juegos of ['0', '-1', '1.5', 'dos']) expect(keyMovementErrors(form({ ubicacion: 'conserjeria', juegos }), TODAY)).toHaveProperty('juegos');
    expect(keyMovementErrors(form({ ubicacion: 'conserjeria', juegos: '1' }), TODAY)).toEqual({});
  });
  it('el Property Advisor nunca es opción', () => {
    const source = readFileSync('src/shared/lib/key-movement.ts', 'utf8');
    expect(source).not.toMatch(/property_advisor|Property Advisor/);
  });
});

describe('«Otro» es transitorio', () => {
  it(`aparece hasta el día anterior al ${OTRO_CUTOFF}`, () => {
    expect(keyLocationOptions('2027-01-31').map((o) => o.value)).toContain('otro');
  });
  it('no aparece desde el 01-02-2027', () => {
    expect(keyLocationOptions('2027-02-01').map((o) => o.value)).toEqual(['candado', 'conserjeria', 'oficina_homie', 'persona']);
    expect(keyLocationOptions('2027-06-15').map((o) => o.value)).not.toContain('otro');
  });
  it('desde esa fecha tampoco se puede guardar', () => {
    expect(isKeyMovementValid(form({ ubicacion: 'otro', detalle: 'Buzón' }), '2027-01-31')).toBe(true);
    expect(isKeyMovementValid(form({ ubicacion: 'otro', detalle: 'Buzón' }), '2027-02-01')).toBe(false);
  });
  it('el corte usa la fecha de Santiago, no la UTC', () => {
    expect(santiagoToday(new Date('2027-02-01T02:00:00Z'))).toBe('2027-01-31');
    expect(santiagoToday(new Date('2027-02-01T04:00:00Z'))).toBe('2027-02-01');
  });
});

describe('Aviso keys_updated · envío', () => {
  const row = (photos: { bucket: string; path: string }[]) => ({
    event_type: 'inspection.keys_updated', inspection_id: 'test', photo_objects: photos,
    payload: { data: { ubicacion: 'candado', candado: { codigo: '4821' }, origen: 'recepcion' } },
  });
  it('la foto viaja como foto_url firmada, no como galería', async () => {
    const out = await preparePhotoPayload(row([{ bucket: 'inspection-photos', path: 'inspections/a/keys/b.jpg' }]), async () => [], async (p) => `https://signed.example/${p.path}`);
    expect(out.data.foto_url).toBe('https://signed.example/inspections/a/keys/b.jpg');
    expect(out.data).not.toHaveProperty('fotos');
  });
  it('sin foto no agrega foto_url', async () => {
    const out = await preparePhotoPayload(row([]), async () => [], async () => 'x');
    expect(out.data).toEqual({ ubicacion: 'candado', candado: { codigo: '4821' }, origen: 'recepcion' });
  });
  it('la firma de fotos dura al menos 7 días', () => {
    expect(readFileSync('supabase/functions/rent-manager-dispatch/index.ts', 'utf8')).toContain('createSignedUrl(photo.path, 7 * 24 * 60 * 60)');
  });
  it('si Rent Manager responde 400 no se reintenta y queda como error', () => {
    expect(deliveryResult(400, 1)).toEqual({ status: 'error', next_attempt_at: null });
  });
});

describe('Reglas guardadas en la base', () => {
  const sql = readFileSync('drizzle/migrations/0062_key_movements_cl.sql', 'utf8');
  it('el aviso de orden de trabajo lleva solo estado y contratista', () => {
    const fn = sql.slice(sql.indexOf('FUNCTION public.rm_work_order_changed'), sql.indexOf('FUNCTION public.rm_inspection_changed'));
    expect(fn).toContain("'estado'");
    expect(fn).toContain("'contratista'");
    expect(fn).not.toMatch(/keys_location|lockbox_number|keys_status|keys_lock/);
  });
  it('deja de enviarse el formato viejo (tenencia / detalle suelto)', () => {
    expect(sql).not.toContain('tenencia');
  });
  it('enviar la orden a revisión registra el movimiento con origen orden_trabajo', () => {
    const fn = sql.slice(sql.indexOf('FUNCTION public.submit_work_order_with_keys'), sql.indexOf('CREATE OR REPLACE FUNCTION public.rm_work_order_changed'));
    expect(fn).toContain("key_movement_insert(v_wo.inspection_id, 'orden_trabajo'");
    expect(fn).toContain("status = 'in_review'");
  });
  it('los movimientos no se editan ni se borran', () => {
    expect(sql).toContain('BEFORE UPDATE OR DELETE ON public.inspection_key_movements');
    expect(sql).toContain("RAISE EXCEPTION 'key_movement_immutable'");
    expect(sql).toMatch(/GRANT SELECT ON public\.inspection_key_movements TO authenticated;/);
    expect(sql).not.toMatch(/GRANT[^;]*(INSERT|UPDATE|DELETE)[^;]*inspection_key_movements TO authenticated/);
  });
  it('solo Chile', () => {
    expect(sql).toContain("IF i.market IS DISTINCT FROM 'CL' THEN RAISE EXCEPTION 'keys_market_not_enabled'");
  });
});

describe('El código del candado es sensible', () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
  // Correos, notificaciones, PDFs, informe al propietario y consultas de Claude.
  const forbidden = [
    'supabase/functions/send-checkin-report-email', 'supabase/functions/notify-executive-slack', 'supabase/functions/notify-marketing-photos',
    'supabase/functions/auth-email-hook', 'supabase/functions/preview-transactional-email', 'supabase/functions/_shared/email-templates',
    'supabase/functions/_shared/transactional-email-templates', 'supabase/functions/_shared/marketing-photo-message.ts',
    'supabase/functions/sign-public-photo', 'supabase/functions/marketing-photo-access', 'supabase/functions/hubspot-update-inspection',
    'supabase/functions/mcp', 'src/lib/mcp', 'src/pages/public', 'src/modules/review/api/checkin-report.service.ts',
    'src/lib/quotation-history-download.ts', 'src/components/work-orders/ExecutionReportVersions.tsx',
  ];
  const files = forbidden.flatMap((p) => (statSync(p).isDirectory() ? walk(p) : [p])).filter((f) => /\.(ts|tsx|html|md)$/.test(f));
  it('revisa archivos reales', () => expect(files.length).toBeGreaterThan(20));
  it('ningún correo, notificación, PDF, informe público ni consulta de Claude lee los movimientos de llaves', () => {
    const leaks = files.filter((f) => /inspection_key_movements|lock_code\b(?!.*keys_lock_code)|candado\.codigo|listKeyMovements|KeyMovementsCard/.test(readFileSync(f, 'utf8')));
    expect(leaks).toEqual([]);
  });
  it('el informe al propietario no incluye movimientos de llaves', () => {
    const migrations = readdirSync('drizzle/migrations').filter((f) => f.endsWith('.sql')).map((f) => readFileSync(join('drizzle/migrations', f), 'utf8'));
    const reportFns = migrations.flatMap((m) => m.split(/CREATE (?:OR REPLACE )?FUNCTION /).filter((part) => /^public\.(get_published_report|aq_public|contractor_published_findings_report|get_quotation_revision_public)\b/.test(part)));
    expect(reportFns.length).toBeGreaterThan(0);
    for (const fn of reportFns) expect(fn.split('$$')[1] ?? fn).not.toMatch(/inspection_key_movements|lock_code/);
  });
});
