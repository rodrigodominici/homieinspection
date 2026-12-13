import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Download, Send, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { snapshotRepairs, snapshotTotals, type QuotationSnapshot, type HistoricalDecision } from '@/lib/quotation-history';
import { downloadQuotationHistory } from '@/lib/quotation-history-download';
import { aqRpc } from './service';
import { additionalError } from './model';
import { money, OptionSelect } from './QuotationEditor';
interface PublicDoc { id:string; version_number:number; created_at:string; audience:string; snapshot:QuotationSnapshot & {title:string;reason:string;number:number}; decisions:HistoricalDecision[]|null; submitter_name:string|null; locked:boolean; status:string }
export default function PublicAdditionalQuotation() {
 const {propertyId,token}=useParams();const [doc,setDoc]=useState<PublicDoc|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [name,setName]=useState('');const [decisions,setDecisions]=useState<Record<string,{decision:string;comment:string}>>({});const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{if(!propertyId||!token)return;setLoading(true);try{setDoc(await aqRpc<PublicDoc|null>('aq_public',{p_property_id:propertyId,p_token:token}));setError('');}catch(e){setError(additionalError(e));}finally{setLoading(false);}},[propertyId,token]);
 useEffect(()=>{void load();},[load]);
 const rows=doc?snapshotRepairs(doc.snapshot):[];const actionable=rows.filter(r=>!r.is_pending_quote);const totals=doc?snapshotTotals(doc.snapshot):null;
 const send=async()=>{if(!propertyId||!token||!doc)return;setBusy(true);try{await aqRpc('aq_decide',{p_property_id:propertyId,p_token:token,p_name:name,p_decisions:actionable.map(r=>({repair_item_id:r.id,decision:r.id?decisions[r.id]?.decision:'',comment:r.id?decisions[r.id]?.comment:''}))});await load();}catch(e){setError(additionalError(e));}finally{setBusy(false);}};
 return <main className="min-h-screen bg-background text-foreground"><header className="border-b bg-card"><div className="max-w-4xl mx-auto px-5 py-5"><span className="font-semibold text-xl text-primary">Homie</span><p className="text-sm text-muted-foreground">Cotización adicional</p></div></header><div className="max-w-4xl mx-auto px-5 py-8 space-y-6">
 {loading?<p>Cargando cotización…</p>:!doc?<><h1 className="text-xl font-semibold">Cotización no disponible</h1><p role="alert">{error||'El enlace no corresponde a una cotización disponible.'}</p><Button variant="outline" onClick={()=>void load()}><RefreshCw className="mr-2 h-4 w-4" />Reintentar</Button></>:<>
 <div className="space-y-2"><Badge variant="outline">Adicional {doc.snapshot.number} · v{doc.version_number}</Badge><h1 className="text-2xl font-semibold break-words">{doc.snapshot.title}</h1><p className="text-muted-foreground break-words">{doc.snapshot.property?.address}</p><p className="break-words">{doc.snapshot.reason}</p><p className="text-sm text-muted-foreground">{new Date(doc.created_at).toLocaleString('es-CL')}</p><Button variant="outline" onClick={()=>void downloadQuotationHistory({version_number:doc.version_number,created_at:doc.created_at,published_by_name:null,normalized_payload:doc.snapshot,decisions:doc.decisions??[],document_title:`Cotización adicional ${doc.snapshot.number} · ${doc.snapshot.title}`}).catch(e=>setError(additionalError(e)))}><Download className="mr-2 h-4 w-4" />Descargar cotización</Button></div>
 {doc.status==='cancelled'&&<p className="text-destructive font-medium">Cotización cancelada</p>}
 {doc.locked&&doc.status!=='cancelled'&&<p className="text-sm text-muted-foreground">{doc.decisions?'Respuesta registrada.':'Esta versión no admite nuevas respuestas.'}</p>}
 <div className="divide-y">{rows.map(r=><section key={r.key} className="py-5 space-y-3"><div className="flex flex-wrap justify-between gap-2"><div className="min-w-0"><h2 className="font-semibold break-words">{r.name}</h2><p className="text-sm text-muted-foreground">{r.section} · {r.payer_role==='tenant'?'Inquilino':'Propietario'}</p><p className="text-sm break-words">{r.description}</p><p className="text-sm">{r.quantity} {r.unit} · {r.is_pending_quote?'Por cotizar':money(Number(r.unit_price??0))}</p></div><strong>{r.is_pending_quote?'Por cotizar':money(Number(r.quantity??0)*Number(r.unit_price??0))}</strong></div>
 {doc.audience==='owner'&&!doc.locked&&!r.is_pending_quote&&r.id&&<><OptionSelect label={`Decisión · ${r.name}`} value={decisions[r.id]?.decision??''} options={[{value:'accepted',label:'Aprobar'},{value:'rejected',label:'Rechazar'},{value:'observed',label:'Con observaciones'}]} onChange={v=>{const id=r.id;if(id)setDecisions(p=>({...p,[id]:{decision:v,comment:p[id]?.comment??''}}));}} /><Label htmlFor={`comment-${r.id}`}>Comentario (opcional)</Label><Textarea id={`comment-${r.id}`} maxLength={2000} value={decisions[r.id]?.comment??''} onChange={e=>{const id=r.id;if(id)setDecisions(p=>({...p,[id]:{decision:p[id]?.decision??'',comment:e.target.value}}));}} /></>}
 {doc.decisions?.filter(d=>d.repair_item_id===r.id).map(d=><p key={d.repair_item_id} className="text-sm">{d.decision==='accepted'?'Aprobada':d.decision==='rejected'?'Rechazada':'Con observaciones'}{d.comment?` · ${d.comment}`:''}</p>)}
 </section>)}</div>
 {totals&&<dl className="border-t pt-4 space-y-2">{[['Subtotal',totals.subtotal],['Descuento',totals.discount],['Impuestos',totals.tax],['Total',totals.total]].map(([label,n])=><div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd className="font-semibold">{money(Number(n))}</dd></div>)}</dl>}
 {error&&<p role="alert" className="text-destructive">{error}</p>}
 {doc.audience==='owner'&&!doc.locked&&<section className="border-t pt-4 space-y-3"><Label htmlFor="aq-respondent">Tu nombre</Label><Input id="aq-respondent" maxLength={200} value={name} onChange={e=>setName(e.target.value)} /><Button disabled={busy||name.trim().length<2||actionable.some(r=>!r.id||!decisions[r.id]?.decision)} onClick={()=>void send()}><Send className="mr-2 h-4 w-4" />{busy?'Enviando…':'Enviar respuesta'}</Button></section>}
 </>}
 </div></main>;
}
