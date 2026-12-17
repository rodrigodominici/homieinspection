import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CheckoutFtrNotice } from '@/components/admin/CheckoutFtrNotice';
import type { Inspection } from '@/lib/types';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: vi.fn() } }));

const base = { id: 'i1', inspection_type: 'check_out', market: 'CL' } as unknown as Inspection;

describe('admin notice for a contract end date cleared in HubSpot', () => {
  it('shows the reason and previous status of an archived check-out, with nothing to review', () => {
    render(<CheckoutFtrNotice onChanged={() => {}} inspection={{ ...base, status: 'archived', archived_at: '2026-12-17T11:00:00Z', archived_reason: 'Arrendatario desistió: FTR eliminada en HubSpot', archived_source: 'hubspot_ftr_cleared', archived_previous_status: 'assigned' } as Inspection} />);
    expect(screen.getByText('Check-out archivado')).toBeInTheDocument();
    expect(screen.getByText('Arrendatario desistió: FTR eliminada en HubSpot')).toBeInTheDocument();
    expect(screen.getByText(/Estado anterior: Coordinada/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Marcar como revisado' })).toBeNull();
  });
  it('asks the admin to review a started check-out', () => {
    render(<CheckoutFtrNotice onChanged={() => {}} inspection={{ ...base, status: 'published', ftr_cleared_at: '2026-12-17T11:00:00Z', ftr_cleared_reviewed_at: null } as Inspection} />);
    expect(screen.getByText('Fecha Término Real eliminada en HubSpot')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar como revisado' })).toBeInTheDocument();
  });
  it('keeps the notice without the button once reviewed, and shows nothing when there is no notice', () => {
    const { unmount } = render(<CheckoutFtrNotice onChanged={() => {}} inspection={{ ...base, status: 'published', ftr_cleared_at: '2026-12-17T11:00:00Z', ftr_cleared_reviewed_at: '2026-12-17T12:00:00Z' } as Inspection} />);
    expect(screen.getByText('Fecha Término Real eliminada en HubSpot')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Marcar como revisado' })).toBeNull();
    unmount();
    const { container } = render(<CheckoutFtrNotice onChanged={() => {}} inspection={{ ...base, status: 'published', ftr_cleared_at: null } as Inspection} />);
    expect(container).toBeEmptyDOMElement();
  });
});
