import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import ContractorLayout from '@/pages/contractor/ContractorLayout';
import { loadAdditionalOrder } from './service';
import { additionalError, type AdditionalOrder } from './model';
import { AdditionalWorkOrder } from './AdditionalWorkOrder';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
export function ContractorAdditionalOrders({ view }: { view:string }) {
 const [orders,setOrders]=useState<AdditionalOrder[]>([]);const [error,setError]=useState('');
 useEffect(()=>{supabase.from('additional_quotation_work_orders').select('*').order('assigned_at',{ascending:false}).then(({data,error})=>{if(error)setError('No se pudieron cargar las órdenes adicionales.');else setOrders((data??[]) as unknown as AdditionalOrder[]);});},[]);
 const visible=orders.filter(w=>view==='done'?w.status==='approved':w.status!=='approved');
 if(error)return <p role="alert" className="text-destructive">{error}</p>;
 if(!visible.length)return null;
 return <section className="space-y-3 mt-5"><h2 className="font-semibold">Trabajos de cotizaciones adicionales</h2>{visible.map(w=><div key={w.id} className="border rounded-md p-4 flex flex-wrap justify-between gap-2"><div><p className="font-semibold">{w.property_summary.address}</p><p className="text-sm text-muted-foreground">OT adicional · {w.provider_name}</p></div><Button variant="outline" asChild><Link to={`/contratista/adicional/${w.id}`}>Abrir<ArrowRight className="ml-2 h-4 w-4" /></Link></Button></div>)}</section>;
}
export default function ContractorAdditionalOrderDetail() {
 const {id}=useParams();const [detail,setDetail]=useState<Awaited<ReturnType<typeof loadAdditionalOrder>>|null>(null);const [error,setError]=useState('');
 const load=async()=>{if(!id)return;try{setDetail(await loadAdditionalOrder(id));setError('');}catch(e){setError(additionalError(e));}};
 useEffect(()=>{void load();},[id]);
 return <ContractorLayout title="Orden adicional"><Button variant="outline" asChild><Link to="/contratista">Volver a mis trabajos</Link></Button>{error?<p role="alert">{error}</p>:detail?<><h1 className="text-lg font-semibold mt-4">{detail.order.property_summary.address}</h1><AdditionalWorkOrder order={detail.order} items={detail.items} staff={false} onChanged={()=>void load()} onError={e=>toast.error(additionalError(e))}/></>:<p>Cargando orden…</p>}</ContractorLayout>;
}
