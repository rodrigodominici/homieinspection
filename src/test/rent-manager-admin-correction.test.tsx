import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RentManagerVisitControls } from '@/components/inspection/RentManagerVisitControls';

const state = vi.hoisted(() => ({ admin: false, date: '2026-12-16', rpc: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'test-user' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  rpc: state.rpc,
  from: (table: string) => ({ select: () => ({ eq: () => ({
    maybeSingle: async () => ({ data: { market: 'CL', inspection_type: 'captacion', rm_available_from: state.date, rm_rescheduled_to: null } }),
    order: async () => ({ data: table === 'rent_manager_availability_history' ? [] : null }),
  }) }) }),
} }));

afterEach(cleanup);
beforeEach(() => {
  state.admin = false;
  state.date = '2026-12-16';
  state.rpc.mockReset().mockImplementation(async (name: string, args: { p_date?: string }) => {
    if (name === 'has_role') return { data: state.admin, error: null };
    if (name === 'rm_visit_enabled') return { data: true, error: null };
    if (name === 'rm_move_availability') state.date = args.p_date ?? state.date;
    return { data: null, error: null };
  });
});
function open() { render(<MemoryRouter><RentManagerVisitControls inspectionId="inspection-1" mode="executive" /></MemoryRouter>); }

describe('Administrator availability correction', () => {
  it('sends the corrected date and mandatory reason, then reads back the saved date', async () => {
    state.admin = true;
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Corregir disponibilidad' }));
    fireEvent.change(screen.getByLabelText('Disponible desde'), { target: { value: '2026-12-20' } });
    expect(screen.getByRole('button', { name: 'Guardar corrección' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Motivo'), { target: { value: 'Corrección acordada con el propietario' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar corrección' }));
    await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('rm_move_availability', { p_id: 'inspection-1', p_date: '2026-12-20', p_reason: 'Corrección acordada con el propietario' }));
    expect(await screen.findByText('2026-12-20')).toBeInTheDocument();
    expect(state.rpc).not.toHaveBeenCalledWith('rm_reschedule_inspection', expect.anything());
  });
  it('does not allow an executive to invoke the correction', async () => {
    open();
    await screen.findByText('2026-12-16');
    await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('has_role', { _user_id: 'test-user', _role: 'admin' }));
    expect(screen.queryByRole('button', { name: 'Corregir disponibilidad' })).not.toBeInTheDocument();
    expect(state.rpc).not.toHaveBeenCalledWith('rm_move_availability', expect.anything());
  });
});