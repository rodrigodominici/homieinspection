import { useEffect, useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { fetchActiveCatalog, lookupContractorPrice } from '@/modules/review/api/repairs.service';
import type { RepairCatalogItem } from '@/lib/types';
import { aqRpc } from './service';
import { additionalTotals, type AdditionalLine, type AdditionalQuotation, type Provider } from './model';
export const money = (n: number) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(n);
export function OptionSelect({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (s: string) => void }) {
 return <div className="space-y-1 min-w-0"><Label>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label}><SelectValue placeholder="Seleccionar" /></SelectTrigger><SelectContent>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
export function QuotationEditor({ inspectionId, quote, onClose, onSaved, onError }: { inspectionId: string; quote: AdditionalQuotation | null; onClose: () => void; onSaved: () => void; onError: (e: unknown) => void }) {
 const [requestId] = useState(() => crypto.randomUUID());
 const [title, setTitle] = useState(quote?.title ?? ''); const [reason, setReason] = useState(quote?.reason ?? '');
 const [lines, setLines] = useState<AdditionalLine[]>(quote?.lines ?? []);
 const [kind, setKind] = useState(quote?.provider_kind ?? 'none'); const [contractor, setContractor] = useState(quote?.contractor_id ?? '');
 const [external, setExternal] = useState<Provider>(quote?.external_provider ?? { name: '', email: '', phone: '' });
 const [discountType, setDiscountType] = useState(quote?.discount_type ?? 'fixed'); const [discount, setDiscount] = useState(quote?.discount_value ?? 0); const [discountReason, setDiscountReason] = useState(quote?.discount_reason ?? '');
 const [sections, setSections] = useState<{ id: string; section_title: string }[]>([]); const [contractors, setContractors] = useState<{ id: string; name: string }[]>([]);
 const [catalog, setCatalog] = useState<RepairCatalogItem[]>([]); const [vat, setVat] = useState(0); const [busy, setBusy] = useState(false);
 useEffect(() => { let live = true; void Promise.all([
 supabase.from('inspection_sections').select('id,section_title,section_type').eq('inspection_id', inspectionId).order('sort_order'),
 supabase.from('contractors').select('id,name').eq('country','CL').eq('is_active',true).order('name'),
 fetchActiveCatalog('CL'), supabase.from('market_tax_settings').select('vat_enabled,vat_percentage').eq('market','CL').single(),
 ]).then(([s,c,cat,t]) => { if (!live) return; if(s.error || c.error || t.error) throw s.error ?? c.error ?? t.error; setSections((s.data ?? []).filter(x => !['handover_meta','reception_meta'].includes(x.section_type))); setContractors(c.data ?? []); setCatalog(cat); setVat(t.data?.vat_enabled ? Number(t.data.vat_percentage) : 0); }).catch(onError); return () => { live=false; }; }, [inspectionId]);
 const patch = (id: string, data: Partial<AdditionalLine>) => setLines(p => p.map(l => l.id===id ? { ...l, ...data } : l));
 const add = () => setLines(p => [...p, { id: crypto.randomUUID(), name: '', section_id: sections[0]?.id ?? '', quantity: 1, unit: 'serv', unit_price: 0, contractor_unit_price: 0, payer_role: '' as 'owner', payment_nature: 'required', is_pending_quote: false }]);
 const totals = additionalTotals(lines, discountType, discount, vat);
 const save = async () => { setBusy(true); try { await aqRpc('aq_save_once',{ p_inspection_id: inspectionId, p_id: quote?.id ?? null, p_request_id: requestId, p_data: { title, reason, lines, discount_type: discountType, discount_value: discount, discount_reason: discountReason, provider_kind: kind==='none' ? null : kind, contractor_id: kind==='registered' ? contractor || null : null, external_provider: kind==='external' ? external : null } }); onSaved(); } catch(e) { onError(e); } finally { setBusy(false); } };
 return <Dialog open onOpenChange={o => { if(!o && !busy) onClose(); }}><DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{quote ? `Editar adicional ${quote.number}` : 'Nueva cotización adicional'}</DialogTitle><DialogDescription>{quote && quote.status!=='draft' ? 'Al guardar se prepara una nueva versión; se conserva lo enviado.' : 'Cotización adicional · Chile'}</DialogDescription></DialogHeader>
 <div className="space-y-4">
 <div className="grid sm:grid-cols-2 gap-3"><div><Label htmlFor="aq-title">Título</Label><Input id="aq-title" value={title} onChange={e => setTitle(e.target.value)} /></div><div><Label htmlFor="aq-reason">Motivo</Label><Textarea id="aq-reason" value={reason} onChange={e => setReason(e.target.value)} /></div></div>
 <OptionSelect label="Tipo de proveedor" value={kind} onChange={setKind} options={[{value:'none',label:'Elegir más adelante'},{value:'registered',label:'Contratista registrado'},{value:'external',label:'Proveedor externo'}]} />
 {kind==='registered' && <OptionSelect label="Empresa contratista" value={contractor} onChange={setContractor} options={contractors.map(c => ({value:c.id,label:c.name}))} />}
 {kind==='external' && <div className="grid sm:grid-cols-3 gap-3">{(['name','email','phone'] as const).map((k,i) => <div key={k}><Label htmlFor={`aq-ext-${k}`}>{['Nombre o empresa','Correo (opcional)','Teléfono (opcional)'][i]}</Label><Input id={`aq-ext-${k}`} type={k==='email' ? 'email' : 'text'} value={external[k] ?? ''} onChange={e => setExternal(p => ({...p,[k]:e.target.value}))} /></div>)}</div>}
 <div className="flex items-center justify-between"><h3 className="font-semibold">Partidas</h3><Button variant="outline" onClick={add}><Plus className="mr-2 h-4 w-4" />Agregar partida</Button></div>
 {lines.map((l,index) => <section key={l.id} className="border-t py-4 space-y-3">
 <div className="flex items-center justify-between"><h4 className="text-sm font-medium">Partida {index+1}</h4><Button size="icon" variant="ghost" aria-label={`Quitar partida ${index+1}`} title="Quitar partida" onClick={() => setLines(p=>p.filter(x=>x.id!==l.id))}><Trash2 className="h-4 w-4" /></Button></div>
 <OptionSelect label={`Catálogo · partida ${index+1}`} value={l.catalog_id ?? 'manual'} options={[{value:'manual',label:'Ingreso manual'},...catalog.map(c=>({value:c.id,label:c.name}))]} onChange={async id=>{const c=catalog.find(x=>x.id===id); if(!c){patch(l.id,{catalog_id:undefined});return;} try{ const cost=contractor && kind==='registered' ? await lookupContractorPrice(c.id,contractor) : 0; patch(l.id,{catalog_id:id,name:c.owner_friendly_name ?? c.name,description:c.description ?? '',unit:c.unit,unit_price:Number(c.base_price),contractor_unit_price:cost}); }catch(e){onError(e);} }} />
 <div className="grid sm:grid-cols-2 gap-3"><div><Label htmlFor={`name-${l.id}`}>Trabajo</Label><Input id={`name-${l.id}`} value={l.name} onChange={e=>patch(l.id,{name:e.target.value})} /></div><OptionSelect label={`Sección · partida ${index+1}`} value={l.section_id} onChange={v=>patch(l.id,{section_id:v})} options={sections.map(s=>({value:s.id,label:s.section_title}))} /></div>
 <div><Label htmlFor={`description-${l.id}`}>Detalle</Label><Textarea id={`description-${l.id}`} value={l.description ?? ''} onChange={e=>patch(l.id,{description:e.target.value})} /></div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{(['quantity','unit_price','contractor_unit_price'] as const).map((k,i)=><div key={k}><Label htmlFor={`${k}-${l.id}`}>{['Cantidad','Precio cliente','Costo contratista'][i]}</Label><Input id={`${k}-${l.id}`} type="number" min={k==='quantity' ? '0.01':'0'} step="any" value={l[k]} onChange={e=>patch(l.id,{[k]:Number(e.target.value)})} /></div>)}<div><Label htmlFor={`unit-${l.id}`}>Unidad</Label><Input id={`unit-${l.id}`} value={l.unit} onChange={e=>patch(l.id,{unit:e.target.value})} /></div></div>
 <div className="grid sm:grid-cols-2 gap-3"><OptionSelect label={`A cargo de · partida ${index+1}`} value={l.payer_role} onChange={v=>patch(l.id,{payer_role:v as AdditionalLine['payer_role']})} options={[{value:'owner',label:'Propietario'},{value:'tenant',label:'Inquilino'}]} /><OptionSelect label={`Tipo · partida ${index+1}`} value={l.payment_nature} onChange={v=>patch(l.id,{payment_nature:v as AdditionalLine['payment_nature']})} options={[{value:'required',label:'Recomendada'},{value:'optional',label:'Opcional'}]} /></div>
 <label className="flex items-center gap-2 text-sm"><Checkbox checked={l.is_pending_quote} onCheckedChange={v=>patch(l.id,{is_pending_quote:v===true})} />Por cotizar</label>
 </section>)}
 <div className="border-t pt-4 grid sm:grid-cols-3 gap-3"><OptionSelect label="Descuento" value={discountType} onChange={v=>setDiscountType(v as 'fixed'|'percentage')} options={[{value:'fixed',label:'Monto fijo'},{value:'percentage',label:'Porcentaje'}]} /><div><Label htmlFor="aq-discount">Valor</Label><Input id="aq-discount" type="number" min="0" max={discountType==='percentage'?100:undefined} value={discount} onChange={e=>setDiscount(Number(e.target.value))} /></div><div><Label htmlFor="aq-discount-reason">Motivo del descuento</Label><Input id="aq-discount-reason" value={discountReason} onChange={e=>setDiscountReason(e.target.value)} /></div></div>
 <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted p-3 rounded-md text-sm">{[['Subtotal',totals.subtotal],['Descuento',totals.discount],['Impuestos',totals.tax],['Total',totals.total],['Costo interno',totals.cost],['Margen interno',totals.margin]].map(([label,n])=><div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="font-semibold">{money(Number(n))}</dd></div>)}</dl>
 <div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button><Button disabled={busy || !title.trim() || reason.trim().length<3 || lines.some(l=>!l.payer_role)} onClick={()=>void save()}><Save className="mr-2 h-4 w-4" />{busy?'Guardando…':'Guardar borrador'}</Button></div>
 </div></DialogContent></Dialog>;
}
