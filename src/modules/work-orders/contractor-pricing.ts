// What the contractor is paid per work-order line. Always the contractor cost,
// never the owner-facing price.

export type ContractorPriceSource = {
  quantity?: number | string | null;
  contractor_unit_price?: number | string | null;
  is_pending_quote?: boolean | null;
} | null | undefined;

export type ContractorLinePrice =
  | { kind: 'priced'; quantity: number; unitPrice: number; subtotal: number }
  | { kind: 'pending_quote' }
  | { kind: 'no_price' };

export function contractorLinePrice(repair: ContractorPriceSource): ContractorLinePrice {
  if (!repair) return { kind: 'no_price' };
  if (repair.is_pending_quote) return { kind: 'pending_quote' };
  const unitPrice = Number(repair.contractor_unit_price ?? 0);
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) return { kind: 'no_price' };
  const quantity = Number(repair.quantity ?? 0);
  return { kind: 'priced', quantity, unitPrice, subtotal: unitPrice * quantity };
}

/** Mexican contractor amounts keep their cents; Chilean pesos have none. */
export function contractorMoneyDecimals(market: string | null | undefined): number {
  return market === 'MX' ? 2 : 0;
}

/** Lines pending quotation or without a contractor cost never add to the total. */
export function contractorOrderTotal(repairs: ContractorPriceSource[]): number {
  return repairs.reduce((sum, r) => {
    const p = contractorLinePrice(r);
    return p.kind === 'priced' ? sum + p.subtotal : sum;
  }, 0);
}
