import { supabase } from '@/integrations/supabase/client';
import type { AdditionalQuotation, AdditionalVersion, AdditionalOrder, AdditionalWorkItem, AdditionalDocument } from './model';
export async function aqRpc<T>(name: string, args: object): Promise<T> {
 const call = supabase.rpc.bind(supabase) as unknown as (name: string, args: object) => Promise<{ data: unknown; error: unknown }>;
 const { data, error } = await call(name, args); if (error) throw error; return data as T;
}
export async function loadAdditionals(inspectionId: string) {
 const { data, error } = await supabase.from('inspection_additional_quotations').select('*').eq('inspection_id', inspectionId).order('number');
 if (error) throw error;
 const quotes = (data ?? []) as unknown as AdditionalQuotation[];
 if (!quotes.length) return { quotes, versions: [] as AdditionalVersion[], orders: [] as AdditionalOrder[], items: [] as AdditionalWorkItem[], documents: [] as AdditionalDocument[] };
 const ids = quotes.map(q => q.id);
 const [v, o, it] = await Promise.all([
 supabase.from('additional_quotation_versions').select('*').in('quotation_id', ids).order('version_number', { ascending: false }),
 supabase.from('additional_quotation_work_orders').select('*').in('quotation_id', ids).order('assigned_at'),
 supabase.from('additional_quotation_work_items').select('*').in('quotation_id', ids),
 ]);
 if (v.error || o.error || it.error) throw v.error ?? o.error ?? it.error;
 const orders = (o.data ?? []) as unknown as AdditionalOrder[];
 const docs = orders.length ? await supabase.from('additional_quotation_documents').select('*').in('order_id', orders.map(w => w.id)).order('created_at', { ascending: false }) : { data: [], error: null };
 if (docs.error) throw docs.error;
 return { quotes, versions: (v.data ?? []) as unknown as AdditionalVersion[], orders, items: (it.data ?? []) as unknown as AdditionalWorkItem[], documents: (docs.data ?? []) as unknown as AdditionalDocument[] };
}
export async function loadAdditionalOrder(id: string) {
 const [w, items] = await Promise.all([supabase.from('additional_quotation_work_orders').select('*').eq('id', id).single(), supabase.from('additional_quotation_work_items').select('*').eq('order_id', id)]);
 if (w.error || items.error) throw w.error ?? items.error;
 return { order: w.data as unknown as AdditionalOrder, items: ((items.data ?? []) as unknown as AdditionalWorkItem[]).filter(i=>!i.is_archived) };
}
