import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Send, Download, Copy, Ban, RefreshCw, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { downloadQuotationHistory } from '@/lib/quotation-history-download';
import { aqRpc, loadAdditionals } from './service';
import { additionalError, eligibleAdditionalLines, publicAdditionalUrl, quotationState, type AdditionalQuotation } from './model';
import { QuotationEditor, OptionSelect, money } from './QuotationEditor';
import { AdditionalWorkOrder } from './AdditionalWorkOrder';
type Bundle = Awaited<ReturnType<typeof loadAdditionals>>;
export default function AdditionalQuotations({ inspectionId }: { inspectionId: string }) {
 const [bundle,setBundle]=useState<Bundle|null>(null);const [eligible,setEligible]=useState(false);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 const [editing,setEditing]=useState<AdditionalQuotation|null|undefined>(undefined);const [cancel,setCancel]=useState<AdditionalQuotation|null>(null);const [reason,setReason]=useState('');
 const [assign,setAssign]=useState<AdditionalQuotation|null>(null);const [picked,setPicked]=useState<string[]>([]);const [kind,setKind]=useState('registered');const [contractor,setContractor]=useState('');const [external,setExternal]=useState({name:'',email:'',phone:''});
 const [contractors,setContractors]=useState<{id:string;name:string}[]>([]);const [property,setProperty]=useState({property_id:'',quien_repara:''});
 const fail=useCallback((e:unknown)=>toast.error(additionalError(e)),[]);
 const load=useCallback(async()=>{try{
 const {data:i,error:ie}=await supabase.from('inspections').select('market,inspection_type,property_id,quien_repara').eq('id',inspectionId).single();if(ie)throw ie;
 if(i.market!=='CL'||!['check_out','captacion'].includes(i.inspection_type)){setEligible(false);setBundle(null);return;}
 const {count,error:ve}=await supabase.from('inspection_report_versions').select('id',{count:'exact',head:true}).eq('inspection_id',inspectionId).eq('status','published');if(ve)throw ve;
 setEligible((count??0)>0);setProperty({property_id:i.property_id,quien_repara:i.quien_repara??''});setBundle(await loadAdditionals(inspectionId));setError('');
 const {data:c,error:ce}=await supabase.from('contractors').select('id,name').eq('country','CL').eq('is_active',true).order('name');if(ce)throw ce;setContractors(c??[]);
 }catch(e){setError(additionalError(e));}},[inspectionId]);
 useEffect(()=>{void load();},[load]);
 const mutate=async(fn:()=>Promise<unknown>)=>{setBusy(true);try{await fn();await load();toast.success('Cambios guardados');}catch(e){fail(e);}finally{setBusy(false);}};
 if(error)return <section className="border-t pt-4"><p role="alert" className="text-destructive">{error}</p><Button variant="outline" onClick={()=>void load()}><RefreshCw className="mr-2 h-4 w-4" />Reintentar</Button></section>;
 if(!bundle)return null;
 const openAssign=(q:AdditionalQuotation)=>{setAssign(q);setPicked([]);setKind(q.provider_kind??'registered');setContractor(q.contractor_id??'');setExternal({name:q.external_provider?.name??'',email:q.external_provider?.email??'',phone:q.external_provider?.phone??''});};
 const assignVersion=assign?bundle.versions.find(v=>v.quotation_id===assign.id):null;
 const free=assign?eligibleAdditionalLines(assign.lines,assignVersion?.decisions??null,bundle.items.filter(i=>i.quotation_id===assign.id).map(i=>i.line_id)):[];
 return <section aria-label="Cotizaciones adicionales" className="border-t pt-5 space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Cotizaciones adicionales</h2><div className="flex gap-2"><Button variant="ghost" size="icon" aria-label="Actualizar adicionales" title="Actualizar adicionales" onClick={()=>void load()}><RefreshCw className="h-4 w-4" /></Button><Button disabled={!eligible||busy} onClick={()=>setEditing(null)}><Plus className="mr-2 h-4 w-4" />Nueva cotización adicional</Button></div></div>
 {!eligible&&<p className="text-sm text-muted-foreground">Disponible después de publicar la cotización original.</p>}
 {eligible&&bundle.quotes.length===0&&<p className="text-sm text-muted-foreground">Sin cotizaciones adicionales.</p>}
 {bundle.quotes.map(q=>{const versions=bundle.versions.filter(v=>v.quotation_id===q.id);const latest=versions[0];const orders=bundle.orders.filter(w=>w.quotation_id===q.id);const available=eligibleAdditionalLines(q.lines,latest?.decisions??null,bundle.items.filter(i=>i.quotation_id===q.id).map(i=>i.line_id));const accepted=latest?.decisions?.filter(d=>d.decision==='accepted').length??0;
 return <article key={q.id} className="border border-border rounded-md p-4 space-y-3">
 <div className="flex flex-wrap justify-between gap-2"><div className="min-w-0"><h3 className="font-semibold break-words">Adicional {q.number} · {q.title}</h3><p className="text-sm text-muted-foreground break-words">{q.reason}</p></div><Badge variant="outline">{quotationState[q.status]}</Badge></div>
 <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm"><span>{q.provider_kind==='external'?q.external_provider?.name:q.contractor_id?contractors.find(c=>c.id===q.contractor_id)?.name:'Sin proveedor'}</span>{latest&&<span className="font-semibold">{money(latest.snapshot.quotation_totals?.total??0)} · v{latest.version_number}</span>}{q.status==='responded'&&<span>{accepted} partidas aprobadas · {latest?.submitter_name}</span>}{orders.length>0&&<span>{orders.every(w=>w.status==='approved')?'Trabajos aprobados':'Trabajos pendientes'}</span>}</div>
 <div className="flex flex-wrap gap-2">
 {q.status!=='cancelled'&&orders.length===0&&<Button variant="outline" size="sm" disabled={busy} onClick={()=>setEditing(q)}><Pencil className="mr-1 h-4 w-4" />{q.status==='draft'?'Editar borrador':'Preparar nueva versión'}</Button>}
 {q.status==='draft'&&<Button size="sm" disabled={busy} onClick={()=>void mutate(()=>aqRpc('aq_publish',{p_id:q.id}))}><Send className="mr-1 h-4 w-4" />Publicar adicional</Button>}
 {latest&&q.status!=='cancelled'&&(['owner','tenant'] as const).map(a=><Button key={a} size="sm" variant="outline" onClick={()=>void navigator.clipboard.writeText(publicAdditionalUrl(property.property_id,a==='owner'?latest.owner_token:latest.tenant_token)).then(()=>toast.success('Enlace copiado')).catch(fail)}><Copy className="mr-1 h-4 w-4" />Enlace {a==='owner'?'propietario':'inquilino'}</Button>)}
 {q.status==='responded'&&available.length>0&&<Button size="sm" disabled={busy||property.quien_repara!=='homie'} onClick={()=>openAssign(q)}><Wrench className="mr-1 h-4 w-4" />Asignar trabajos aprobados</Button>}
 {q.status!=='cancelled'&&orders.length===0&&<Button variant="ghost" size="sm" disabled={busy} onClick={()=>{setCancel(q);setReason('');}}><Ban className="mr-1 h-4 w-4" />{q.status==='draft'?'Descartar':'Cancelar'}</Button>}
 </div>
 {q.status==='responded'&&property.quien_repara!=='homie'&&available.length>0&&<p className="text-sm text-muted-foreground">Para generar la OT debe estar definido que repara Homie.</p>}
 {latest?.decisions&&<ul className="space-y-1 text-sm">{latest.decisions.map(d=><li key={d.repair_item_id}>{q.lines.find(l=>l.id===d.repair_item_id)?.name} · {d.decision==='accepted'?'Aprobada':d.decision==='rejected'?'Rechazada':'Con observaciones'}{d.comment?` · ${d.comment}`:''}</li>)}</ul>}
 {versions.map(v=><div key={v.id} className="flex flex-wrap items-center gap-2 text-sm border-t pt-2"><span>v{v.version_number} · {new Date(v.created_at).toLocaleString('es-CL')} · {money(v.snapshot.quotation_totals?.total??0)}{v.decisions?' · Respondida':''}</span><Button variant="ghost" size="sm" onClick={()=>void downloadQuotationHistory({version_number:v.version_number,created_at:v.created_at,published_by_name:null,normalized_payload:v.snapshot,decisions:v.decisions??[],document_title:`Adicional ${q.number} · ${v.snapshot.title} · v${v.version_number}`}).catch(fail)}><Download className="mr-1 h-4 w-4" />Descargar</Button></div>)}
 {orders.map(w=><AdditionalWorkOrder key={w.id} order={w} items={bundle.items.filter(i=>i.order_id===w.id&&!i.is_archived)} documents={bundle.documents.filter(d=>d.order_id===w.id)} staff onChanged={()=>void load()} onError={fail} />)}
 </article>;})}
 {editing!==undefined&&<QuotationEditor inspectionId={inspectionId} quote={editing} onClose={()=>setEditing(undefined)} onSaved={()=>{setEditing(undefined);void load();toast.success('Borrador guardado');}} onError={fail} />}
 <Dialog open={!!cancel} onOpenChange={o=>{if(!o&&!busy)setCancel(null);}}><DialogContent><DialogHeader><DialogTitle>Cancelar adicional {cancel?.number}</DialogTitle><DialogDescription>Se conserva su historial.</DialogDescription></DialogHeader><Label htmlFor="cancel-aq">Motivo</Label><Input id="cancel-aq" value={reason} onChange={e=>setReason(e.target.value)} /><Button disabled={busy||reason.trim().length<3} onClick={()=>void mutate(async()=>{if(cancel)await aqRpc('aq_cancel',{p_id:cancel.id,p_reason:reason});setCancel(null);})}>Confirmar cancelación</Button></DialogContent></Dialog>
 <Dialog open={!!assign} onOpenChange={o=>{if(!o&&!busy)setAssign(null);}}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Asignar trabajos del adicional {assign?.number}</DialogTitle></DialogHeader><div className="space-y-2">{free.map(l=><label key={l.id} className="flex items-center gap-2 text-sm"><Checkbox checked={picked.includes(l.id)} onCheckedChange={v=>setPicked(p=>v===true?[...p,l.id]:p.filter(id=>id!==l.id))} />{l.name}</label>)}</div><OptionSelect label="Tipo de proveedor de la OT" value={kind} onChange={setKind} options={[{value:'registered',label:'Contratista registrado'},{value:'external',label:'Proveedor externo'}]} />{kind==='registered'?<OptionSelect label="Contratista de la OT" value={contractor} onChange={setContractor} options={contractors.map(c=>({value:c.id,label:c.name}))}/>:<div className="space-y-2">{(['name','email','phone'] as const).map((k,n)=><div key={k}><Label htmlFor={`assign-${k}`}>{['Nombre o empresa','Correo (opcional)','Teléfono (opcional)'][n]}</Label><Input id={`assign-${k}`} value={external[k]} onChange={e=>setExternal(p=>({...p,[k]:e.target.value}))} /></div>)}</div>}<Button disabled={busy||picked.length===0||(kind==='registered'?!contractor:!external.name.trim())} onClick={()=>void mutate(async()=>{if(assign)await aqRpc('aq_assign',{p_id:assign.id,p_lines:picked,p_contractor_id:kind==='registered'?contractor:null,p_external:kind==='external'?external:null});setAssign(null);})}>Crear orden de trabajo</Button></DialogContent></Dialog>
 </section>;
}
