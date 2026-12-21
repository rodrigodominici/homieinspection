import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { KeyLocationForm } from '@/components/keys/KeyLocationForm';
import { KeyMovementsCard } from '@/components/keys/KeyMovementsCard';
import { EMPTY_KEY_MOVEMENT_FORM, isKeyMovementValid, type KeyMovementForm } from '@/shared/lib/key-movement';

const state = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], rpc: vi.fn(), update: vi.fn(), remove: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  rpc: state.rpc,
  from: () => ({
    select: () => ({ eq: () => ({ order: () => ({ order: async () => ({ data: [...state.rows].reverse(), error: null }) }) }) }),
    update: state.update,
    delete: state.remove,
  }),
  storage: { from: () => ({ upload: async () => ({ error: null }), createSignedUrl: async () => ({ data: { signedUrl: '' }, error: null }) }) },
} }));
vi.mock('@/shared/hooks/useOfflineQueue', () => ({ useOfflineQueue: () => ({ ops: [], online: true, syncing: false, photos: 0, changes: 0, total: 0 }) }));
// El selector de Radix no funciona en jsdom: se reemplaza por uno nativo solo en esta prueba.
vi.mock('@/components/ui/select', async () => {
  const React = await import('react');
  const collect = (children: React.ReactNode, out: { id?: string; items: { value: string; label: React.ReactNode }[] }) => {
    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child)) return;
      const props = child.props as { id?: string; value?: string; children?: React.ReactNode; 'data-item'?: boolean };
      if ((child.type as { displayName?: string }).displayName === 'Trigger') out.id = props.id;
      else if ((child.type as { displayName?: string }).displayName === 'Item') out.items.push({ value: props.value!, label: props.children });
      else collect(props.children, out);
    });
    return out;
  };
  const Select = ({ value, onValueChange, children, disabled }: { value: string; onValueChange: (v: string) => void; children: React.ReactNode; disabled?: boolean }) => {
    const { id, items } = collect(children, { items: [] });
    return <select id={id} value={value} disabled={disabled} onChange={(e) => onValueChange(e.target.value)}><option value="" />{items.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}</select>;
  };
  const Trigger = () => null; Trigger.displayName = 'Trigger';
  const Item = () => null; Item.displayName = 'Item';
  const Pass = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return { Select, SelectTrigger: Trigger, SelectItem: Item, SelectContent: Pass, SelectValue: () => null };
});
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const movement = (patch: Record<string, unknown>) => ({
  id: crypto.randomUUID(), inspection_id: 'insp-1', work_order_id: null, origin: 'recepcion', location: 'candado', lock_code: '4821', lock_place: null,
  holder_role: null, holder_name: null, return_date: null, detail: null, accesses: [], key_sets: null, photo_path: null, created_by: 'u1',
  created_by_email: 'receptor@example.com', created_by_name: 'Receptor de ejemplo', created_by_role: 'receptor', client_id: null,
  created_at: new Date(Date.now() + state.rows.length * 1000).toISOString(), ...patch,
});

function Harness({ initial, today }: { initial: KeyMovementForm; today?: string }) {
  const [form, setForm] = useState(initial);
  return <><KeyLocationForm value={form} onChange={setForm} today={today} /><button disabled={!isKeyMovementValid(form, today)}>Guardar</button></>;
}
const renderCard = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <KeyMovementsCard inspectionId="insp-1" action="administrador" />
  </QueryClientProvider>,
);

afterEach(cleanup);
beforeEach(() => {
  state.rows = [];
  state.update.mockReset(); state.remove.mockReset();
  state.rpc.mockReset().mockImplementation(async (name: string, args: { p_data: { ubicacion: string; detalle?: string }; p_origin: string }) => {
    if (name === 'record_key_movement') {
      state.rows.push(movement({ origin: args.p_origin, location: args.p_data.ubicacion, lock_code: null, detail: args.p_data.detalle ?? null, created_by_name: 'Admin de ejemplo' }));
      return { data: 'new-id', error: null };
    }
    return { data: null, error: null };
  });
});

describe('Formulario «¿Dónde quedan las llaves?»', () => {
  it('el botón no se habilita hasta completar los obligatorios del candado', () => {
    render(<Harness initial={{ ...EMPTY_KEY_MOVEMENT_FORM, ubicacion: 'candado' }} />);
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Código del candado'), { target: { value: '4821' } });
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled();
  });
  it('persona pide rol, nombre y fecha antes de habilitar', () => {
    render(<Harness initial={{ ...EMPTY_KEY_MOVEMENT_FORM, ubicacion: 'persona', personaRol: 'contratista' }} />);
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Contratista de ejemplo' } });
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Las devuelve el'), { target: { value: '2027-01-14' } });
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled();
  });
  it('«Otro» pide el detalle', () => {
    render(<Harness initial={{ ...EMPTY_KEY_MOVEMENT_FORM, ubicacion: 'otro' }} today="2026-12-21" />);
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Detalle'), { target: { value: 'Buzón del edificio' } });
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled();
  });
});

describe('Corrección del administrador', () => {
  it('crea un movimiento nuevo y no modifica el anterior', async () => {
    const original = movement({});
    state.rows = [original];
    const snapshot = JSON.stringify(original);
    renderCard();
    expect(await screen.findByText('4821')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Corregir llaves' }));
    const dialog = await screen.findByRole('dialog');
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('¿Dónde quedan las llaves?'), { target: { value: 'conserjeria' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('record_key_movement', expect.objectContaining({
      p_inspection_id: 'insp-1', p_origin: 'administrador', p_data: { ubicacion: 'conserjeria' },
    })));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(state.rows).toHaveLength(2);
    expect(JSON.stringify(state.rows[0])).toBe(snapshot);
    expect(state.update).not.toHaveBeenCalled();
    expect(state.remove).not.toHaveBeenCalled();
    expect(await screen.findByText('Conserjería')).toBeInTheDocument();
    expect(screen.getByText(/Ver historial \(1 anteriores\)/)).toBeInTheDocument();
  });
});
