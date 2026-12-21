import { beforeEach, describe, expect, it } from 'vitest';

/**
 * Reglas de llaves contra la base local aislada (se omite sin ella).
 * Usa la inspección ficticia de las pruebas de Rent Manager.
 */
const id = 'c0000000-0000-4000-8000-000000000001';
const contractor = 'c0000000-0000-4000-8000-000000000003';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const local = Boolean(key) && ['127.0.0.1', 'localhost'].includes(process.env.PGHOST ?? '');
async function api(path: string, method = 'GET', body?: unknown) {
  const response = await fetch(`http://127.0.0.1:8001/rest/v1/${path}`, { method, headers: { apikey: key ?? '', Authorization: `Bearer ${key ?? ''}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  if (!response.ok) throw new Error(text || `Local test request failed: ${response.status}`);
  return text ? JSON.parse(text) : null;
}
const insert = (data: unknown, origin = 'recepcion', workOrder: string | null = null) =>
  api('rpc/key_movement_insert', 'POST', { p_inspection_id: id, p_origin: origin, p_data: data, p_work_order_id: workOrder, p_client_id: null });
const movements = () => api(`inspection_key_movements?inspection_id=eq.${id}&order=created_at.asc,id.asc`);
const events = () => api(`rent_manager_outbox?inspection_id=eq.${id}&order=created_at.asc,id.asc`);

describe.skipIf(!local)('Registro de llaves en la base aislada', () => {
  beforeEach(async () => {
    await api(`inspections?id=eq.${id}`, 'PATCH', { market: 'CL', status: 'in_progress' });
    await api(`inspection_external_references?inspection_id=eq.${id}`, 'PATCH', { is_active: true });
    await api(`inspection_work_orders?inspection_id=eq.${id}`, 'DELETE');
    await api(`rent_manager_outbox?inspection_id=eq.${id}`, 'DELETE');
  });

  it('cada opción encola el data acordado', async () => {
    await insert({ ubicacion: 'candado', candado: { codigo: '4821', lugar: 'Reja del estacionamiento' }, accesos: ['llave_depto', 'control_porton'], juegos: 2 });
    await insert({ ubicacion: 'persona', persona: { rol: 'contratista', nombre: 'Contratista de ejemplo', devuelve_el: '2027-01-14' }, accesos: ['llave_depto', 'control_porton'], juegos: 2 }, 'orden_trabajo');
    await insert({ ubicacion: 'conserjeria' });
    const data = (await events()).filter((e: any) => e.event_type === 'inspection.keys_updated').map((e: any) => e.payload.data);
    expect(data).toEqual([
      { ubicacion: 'candado', candado: { codigo: '4821', lugar: 'Reja del estacionamiento' }, accesos: ['llave_depto', 'control_porton'], juegos: 2, origen: 'recepcion' },
      { ubicacion: 'persona', persona: { rol: 'contratista', nombre: 'Contratista de ejemplo', devuelve_el: '2027-01-14' }, accesos: ['llave_depto', 'control_porton'], juegos: 2, origen: 'orden_trabajo' },
      { ubicacion: 'conserjeria', origen: 'recepcion' },
    ]);
  });

  for (const [name, data, error] of [
    ['candado sin código', { ubicacion: 'candado', candado: { lugar: 'Reja' } }, 'candado_sin_codigo'],
    ['persona sin nombre', { ubicacion: 'persona', persona: { rol: 'receptor', devuelve_el: '2027-01-10' } }, 'persona_sin_nombre'],
    ['persona sin fecha', { ubicacion: 'persona', persona: { rol: 'contratista', nombre: 'X' } }, 'persona_sin_fecha'],
    ['«Otro» sin detalle', { ubicacion: 'otro' }, 'otro_sin_detalle'],
    ['sin ubicación', {}, 'ubicacion_invalida'],
  ] as const) it(`${name} no se guarda`, async () => {
    const before = (await movements()).length;
    await expect(insert(data)).rejects.toThrow(error);
    expect(await movements()).toHaveLength(before);
  });

  it('«Otro» se rechaza desde el 01-02-2027', async () => {
    expect(await api('rpc/key_movement_error', 'POST', { p: { ubicacion: 'otro', detalle: 'x' }, p_today: '2027-01-31' })).toBeNull();
    expect(await api('rpc/key_movement_error', 'POST', { p: { ubicacion: 'otro', detalle: 'x' }, p_today: '2027-02-01' })).toBe('otro_no_disponible');
  });

  it('una corrección crea un movimiento nuevo y el anterior no se puede modificar', async () => {
    const first = await insert({ ubicacion: 'candado', candado: { codigo: '4821' } });
    const before = (await movements()).find((m: any) => m.id === first);
    await insert({ ubicacion: 'oficina_homie' }, 'administrador');
    await expect(api(`inspection_key_movements?id=eq.${first}`, 'PATCH', { lock_code: '0000' })).rejects.toThrow('key_movement_immutable');
    await expect(api(`inspection_key_movements?id=eq.${first}`, 'DELETE')).rejects.toThrow('key_movement_immutable');
    const after = await movements();
    expect(after.find((m: any) => m.id === first)).toEqual(before);
    expect(after[after.length - 1]).toMatchObject({ origin: 'administrador', location: 'oficina_homie' });
  });

  it('cerrar una orden de trabajo encola work_order_updated y keys_updated', async () => {
    const [order] = await api('inspection_work_orders', 'POST', { inspection_id: id, contractor_id: contractor, status: 'in_progress', accepted_at: new Date().toISOString() });
    await api(`rent_manager_outbox?inspection_id=eq.${id}`, 'DELETE');
    await api('rpc/submit_work_order_with_keys', 'POST', { p_work_order_id: order.id, p_signer_name: 'Contratista de ejemplo', p_signature_data: null, p_keys: { ubicacion: 'conserjeria' } });
    const sent = await events();
    expect(sent.map((e: any) => e.event_type)).toEqual(['inspection.work_order_updated', 'inspection.keys_updated']);
    expect(Object.keys(sent[0].payload.data).sort()).toEqual(['contratista', 'estado']);
    expect(sent[1].payload.data).toMatchObject({ ubicacion: 'conserjeria', origen: 'orden_trabajo' });
  });

  it('una inspección de HubSpot sin referencia al RM no encola nada', async () => {
    await api(`inspection_external_references?inspection_id=eq.${id}`, 'PATCH', { is_active: false });
    await insert({ ubicacion: 'conserjeria' });
    expect(await events()).toHaveLength(0);
    expect((await movements()).some((m: any) => m.location === 'conserjeria')).toBe(true);
  });
});
