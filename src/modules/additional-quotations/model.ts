import type { QuotationSnapshot, HistoricalDecision } from '@/lib/quotation-history';
export interface AdditionalLine {
 id: string; name: string; description?: string; section_id: string; catalog_id?: string;
 quantity: number; unit: string; unit_price: number; contractor_unit_price: number;
 payer_role: 'owner' | 'tenant'; payment_nature: 'required' | 'optional'; is_pending_quote: boolean;
}
export interface Provider { name: string; email?: string; phone?: string }
export interface AdditionalQuotation {
 id: string; inspection_id: string; number: number; title: string; reason: string; status: 'draft' | 'sent' | 'responded' | 'cancelled';
 lines: AdditionalLine[]; discount_type: 'fixed' | 'percentage'; discount_value: number; discount_reason: string | null;
 provider_kind: 'registered' | 'external' | null; contractor_id: string | null; external_provider: Provider | null; created_at: string;
}
export interface AdditionalVersion {
 id: string; quotation_id: string; version_number: number; snapshot: QuotationSnapshot & { title?: string; reason?: string; number?: number };
 owner_token: string; tenant_token: string; decisions: HistoricalDecision[] | null; submitter_name: string | null; created_at: string;
}
export interface AdditionalOrder {
 id: string; quotation_id: string; version_id: string; contractor_id: string | null; external_provider: Provider | null; provider_name: string;
 property_summary: { property_id: string; address: string; market: string }; status: string; keys_status: string | null; keys_note: string | null;
 review_note: string | null; assigned_at: string;
 effective_snapshot?: QuotationSnapshot;
}
export interface AdditionalWorkItem {
 id: string; order_id: string; quotation_id: string; line_id: string; snapshot: Omit<AdditionalLine, 'unit_price' | 'payer_role'>;
 status: 'pending' | 'done' | 'not_done'; comment: string | null; actual_cost: number | null; evidence: string[];
 is_archived?: boolean;
}
export interface AdditionalDocument { id: string; order_id: string; kind: string; snapshot: QuotationSnapshot; created_at: string }
export const quotationState = { draft: 'Borrador', sent: 'Esperando respuesta', responded: 'Respondida', cancelled: 'Cancelada' };
export function additionalTotals(lines: AdditionalLine[], discountType: string, discountValue: number, vat: number) {
 const amount = (r: AdditionalLine) => r.is_pending_quote ? 0 : r.quantity * r.unit_price;
 const owner = lines.filter(r => r.payer_role === 'owner').reduce((s, r) => s + amount(r), 0);
 const tenant = lines.filter(r => r.payer_role === 'tenant').reduce((s, r) => s + amount(r), 0);
 const subtotal = owner + tenant;
 const discount = Math.min(subtotal, Math.max(0, discountType === 'percentage' ? subtotal * discountValue / 100 : discountValue));
 const tax = Math.round((subtotal - discount) * vat / 100);
 const cost = lines.filter(r => !r.is_pending_quote).reduce((s, r) => s + r.quantity * r.contractor_unit_price, 0);
 return { owner, tenant, subtotal, discount, tax, total: subtotal - discount + tax, cost, margin: subtotal - discount - cost };
}
export function eligibleAdditionalLines(lines: AdditionalLine[], decisions: HistoricalDecision[] | null, taken: string[]) {
 return lines.filter(l => !l.is_pending_quote && !taken.includes(l.id) && decisions?.some(d => d.repair_item_id === l.id && d.decision === 'accepted'));
}
export function publicAdditionalUrl(propertyId: string, token: string) {
 return `${window.location.origin}/cotizaciones-adicionales/${encodeURIComponent(propertyId)}/${encodeURIComponent(token)}`;
}
export function additionalError(error: unknown) {
 const s = error && typeof error === 'object' && 'message' in error ? String(error.message) : String(error);
 const messages: Record<string, string> = {
 not_authorized: 'No tenés permisos para este adicional.', original_quotation_required: 'Primero debe existir una cotización original publicada.',
 quotation_not_editable: 'Esta cotización no puede editarse; puede haber trabajos asignados.', invalid_quotation: 'Completá título, motivo y partidas válidas.',
 invalid_line: 'Revisá descripción, sección, pagador, cantidad y precios de cada partida.', invalid_discount: 'Revisá el descuento.',
 priced_items_required: 'Definí el precio de al menos una partida.', expired_version: 'Esta versión ya no admite respuestas.', already_answered: 'La respuesta ya quedó registrada.',
 provider_name_required: 'Ingresá el nombre del proveedor externo.', invalid_contractor: 'Elegí un contratista activo de Chile.',
 accepted_items_required: 'Seleccioná partidas aprobadas.', item_not_approved: 'Solo podés asignar partidas aprobadas.',
 quien_repara_must_be_homie: 'Para crear una OT debe estar definido que repara Homie.', evidence_required: 'Adjuntá evidencia antes de terminar la partida.',
 completed_work_immutable: 'Los trabajos terminados no se pueden modificar.', items_pending: 'Todavía hay partidas pendientes.', keys_required: 'Indicá dónde quedaron las llaves.',
 revision_pending: 'Esta partida espera aprobación de un cambio. Los demás trabajos pueden continuar.', invalid_revision: 'Revisá los nuevos valores y el motivo del cambio.', invalid_reassignment: 'Seleccioná trabajos pendientes y explicá el motivo de la reasignación.',
 invalid_review: 'Revisá el estado de la orden y el motivo.', cannot_cancel: 'Ingresá un motivo; no se puede cancelar con trabajos asignados.',
 };
 return Object.entries(messages).find(([k]) => s.includes(k))?.[1] ?? 'No se pudo completar la operación. Revisá los datos e intentá nuevamente.';
}
