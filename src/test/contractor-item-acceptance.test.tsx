import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ContractorItemDetail from '@/pages/contractor/ContractorItemDetail';

const mocks = vi.hoisted(() => ({
  fetch: vi.fn(), accept: vi.fn(), update: vi.fn(), upload: vi.fn(), error: vi.fn(),
}));
vi.mock('@/modules/work-orders/api/work-orders.service', () => ({
  fetchWorkOrderDetail: mocks.fetch, acceptWorkOrder: mocks.accept, updateWorkOrderItem: mocks.update,
}));
vi.mock('@/shared/lib/inspection-photos', () => ({ uploadInspectionPhotos: mocks.upload }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ profile: { id: 'contractor-user' } }) }));
vi.mock('@/pages/contractor/ContractorLayout', () => ({ default: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
vi.mock('@/components/SignedPhotoImg', () => ({ default: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: mocks.error } }));

function detail(status: string, paused = false) {
  return {
    order: { id: 'order-1', inspection_id: 'inspection-1', status },
    items: [{ id: 'item-1', status: 'pending', quotation_paused: paused, photos: [],
      repair: { inspection_section_id: 'section-1', title_snapshot: 'Reparación', quantity: 1, unit: 'unidad' } }],
  };
}
function openItem() {
  render(<MemoryRouter initialEntries={['/contratista/orden/order-1/reparacion/item-1']}>
    <Routes><Route path="/contratista/orden/:id/reparacion/:itemId" element={<ContractorItemDetail />} /></Routes>
  </MemoryRouter>);
}
beforeEach(() => { vi.resetAllMocks(); });
afterEach(cleanup);

describe('acceptance from a contractor item', () => {
  it('accepts the entire order and reloads its state before enabling a real photo upload', async () => {
    mocks.fetch.mockResolvedValueOnce(detail('open')).mockResolvedValue(detail('in_progress'));
    mocks.accept.mockResolvedValue(undefined);
    mocks.upload.mockResolvedValue(undefined);
    openItem();
    const accept = await screen.findByRole('button', { name: 'Aceptar orden' });
    expect(document.querySelector('#comment')).toBeDisabled();
    fireEvent.click(accept);
    await waitFor(() => expect(document.querySelector('#comment')).toBeEnabled());
    expect(mocks.accept).toHaveBeenCalledExactlyOnceWith('order-1');
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1], { target: { files: [new File(['photo'], 'despues.jpg', { type: 'image/jpeg' })] } });
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledWith(expect.objectContaining({
      inspectionId: 'inspection-1', sectionId: 'section-1', workOrderItemId: 'item-1', photoStage: 'after',
    })));
  });

  it('keeps recording disabled if acceptance fails', async () => {
    mocks.fetch.mockResolvedValue(detail('open'));
    mocks.accept.mockRejectedValue(new Error('No se pudo aceptar'));
    openItem();
    fireEvent.click(await screen.findByRole('button', { name: 'Aceptar orden' }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('No se pudo aceptar'));
    expect(document.querySelector('#comment')).toBeDisabled();
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('does not unpause a quotation item when accepting the order', async () => {
    mocks.fetch.mockResolvedValueOnce(detail('open', true)).mockResolvedValue(detail('in_progress', true));
    mocks.accept.mockResolvedValue(undefined);
    openItem();
    fireEvent.click(await screen.findByRole('button', { name: 'Aceptar orden' }));
    await waitFor(() => expect(mocks.fetch).toHaveBeenCalledTimes(2));
    expect(document.querySelector('#comment')).toBeDisabled();
    expect(mocks.update).not.toHaveBeenCalled();
  });
});