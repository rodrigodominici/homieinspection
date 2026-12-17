import { MoneyDisplay } from '@/shared/ui/MoneyDisplay';
import { contractorLinePrice, contractorMoneyDecimals, type ContractorPriceSource } from '@/modules/work-orders/contractor-pricing';

/** Quantity, contractor unit cost and subtotal of one work-order line, sized to be read on a phone. */
export default function ContractorLinePrice({ repair, unit, market }: { repair: ContractorPriceSource; unit?: string | null; market: string }) {
  const price = contractorLinePrice(repair);
  const quantity = repair?.quantity ?? '—';
  const decimals = contractorMoneyDecimals(market);
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm text-foreground min-w-0">
        <span className="font-semibold">{quantity} {unit ?? ''}</span>
        {price.kind === 'priced' && (
          <span> × <MoneyDisplay value={price.unitPrice} market={market} maxFractionDigits={decimals} /></span>
        )}
      </p>
      {price.kind === 'priced' ? (
        <MoneyDisplay value={price.subtotal} market={market} maxFractionDigits={decimals} className="shrink-0 text-base font-semibold whitespace-nowrap" />
      ) : (
        <span className="shrink-0 whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {price.kind === 'pending_quote' ? 'Por cotizar' : 'Sin precio informado'}
        </span>
      )}
    </div>
  );
}
