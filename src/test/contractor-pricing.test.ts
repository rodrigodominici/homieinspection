import { describe, it, expect } from 'vitest';
import { contractorLinePrice, contractorMoneyDecimals, contractorOrderTotal } from '@/modules/work-orders/contractor-pricing';

describe('contractor work-order pricing', () => {
  it('line subtotal is quantity times the contractor cost', () => {
    expect(contractorLinePrice({ quantity: 24, contractor_unit_price: 4500 })).toEqual({ kind: 'priced', quantity: 24, unitPrice: 4500, subtotal: 108000 });
  });

  it('a line pending quotation shows no amount even if a cost is loaded', () => {
    expect(contractorLinePrice({ quantity: 2, contractor_unit_price: 9000, is_pending_quote: true })).toEqual({ kind: 'pending_quote' });
  });

  it('a line without contractor cost shows no amount instead of zero', () => {
    expect(contractorLinePrice({ quantity: 3, contractor_unit_price: null }).kind).toBe('no_price');
    expect(contractorLinePrice({ quantity: 3, contractor_unit_price: 0 }).kind).toBe('no_price');
  });

  it('total adds only priced lines', () => {
    expect(contractorOrderTotal([
      { quantity: 24, contractor_unit_price: 4500 },
      { quantity: 1, contractor_unit_price: 22000 },
      { quantity: 3, contractor_unit_price: 6000 },
      { quantity: 2, contractor_unit_price: 9000, is_pending_quote: true },
      { quantity: 5, contractor_unit_price: null },
    ])).toBe(148000);
  });

  it('Mexican amounts keep cents, Chilean ones do not', () => {
    expect(contractorMoneyDecimals('MX')).toBe(2);
    expect(contractorMoneyDecimals('CL')).toBe(0);
    expect(contractorLinePrice({ quantity: 3, contractor_unit_price: 45.5 })).toMatchObject({ subtotal: 136.5 });
  });

  it('the owner price is never used', () => {
    const repair = { quantity: 2, contractor_unit_price: 1000, unit_price: 5000 } as any;
    expect(contractorLinePrice(repair)).toMatchObject({ unitPrice: 1000, subtotal: 2000 });
  });
});
