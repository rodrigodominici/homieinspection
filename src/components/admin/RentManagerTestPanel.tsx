import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

type Outbox = { event_type: string; status: string; response_status: number | null; response_body: unknown; last_error: string | null; created_at: string };
type Person = { id: string; full_name: string; role: string };

const STEPS: { key: string; label: string; events: string[]; date?: boolean; photos?: 'marketing' | 'after' }[] = [
  { key: 'assign', label: 'a. Asignar receptor y ejecutivo', events: ['inspection.created', 'inspection.status_changed'] },
  { key: 'visit', label: 'b. Agendar visita', events: [], date: true },
  { key: 'reschedule', label: 'b. Reprogramar visita (crea una inspección nueva)', events: ['inspection.rescheduled'], date: true },
  { key: 'keys_schedule', label: 'c. Coordinar llaves', events: ['inspection.keys_collection_scheduled'], date: true },
  { key: 'keys_status', label: 'c. Actualizar estado de llaves', events: ['inspection.keys_updated'] },
  { key: 'availability', label: 'd. Fecha «disponible desde»', events: ['inspection.availability_updated'], date: true },
  { key: 'commercial', label: 'e. Fotos comerciales (10 de muestra)', events: ['inspection.commercial_photos_ready'], photos: 'marketing' },
  { key: 'submit', label: 'f. Inspección enviada', events: ['inspection.submitted'] },
  { key: 'publish', label: 'f. Reporte publicado', events: ['inspection.report_published'] },
  { key: 'owner_feedback', label: 'g. Respuesta del propietario (acepta)', events: ['inspection.owner_feedback'] },
  { key: 'work_order', label: 'h. Orden de trabajo (1º crea, 2º termina)', events: ['inspection.work_order_updated'] },
  { key: 'final_photos', label: 'h. Fotos finales (10 de muestra)', events: ['inspection.final_photos_ready'], photos: 'after' },
  { key: 'finalize', label: 'h. Cierre', events: ['inspection.finalized'] },
];

async function sampleJpeg(n: number, label: string): Promise<Blob> {
  const c = document.createElement('canvas'); c.width = 800; c.height = 600;
  const g = c.getContext('2d')!;
  g.fillStyle = `hsl(${(n * 37) % 360} 45% 55%)`; g.fillRect(0, 0, 800, 600);
  g.fillStyle = '#fff'; g.font = 'bold 48px Inter, sans-serif'; g.fillText(`${label} ${n}`, 60, 300);
  return new Promise(r => c.toBlob(b => r(b!), 'image/jpeg', 0.8));
}

export function RentManagerTestPanel({ inspectionId }: { inspectionId: string }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<Outbox[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [contractors, setContractors] = useState<{ id: string; name: string }[]>([]);
  const [inspector, setInspector] = useState(''); const [executive, setExecutive] = useState(''); const [contractor, setContractor] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('rent_manager_outbox').select('event_type,status,response_status,response_body,last_error,created_at').eq('inspection_id', inspectionId).order('created_at', { ascending: false });
    setRows((data ?? []) as Outbox[]);
  }, [inspectionId]);
  useEffect(() => {
    load();
    supabase.from('profiles').select('id,full_name,role').eq('is_active', true).eq('approval_status', 'approved').order('full_name').then(({ data }) => setPeople((data ?? []) as Person[]));
    supabase.from('contractors').select('id,name').eq('is_active', true).eq('country', 'CL').order('name').then(({ data }) => setContractors(data ?? []));
  }, [load]);

  async function seedPhotos(stage: 'marketing' | 'after', count: number) {
    const { data: auth } = await supabase.auth.getUser();
    const { data: secs } = await supabase.from('inspection_sections').select('id,section_key').eq('inspection_id', inspectionId).order('sort_order');
    const sec = stage === 'marketing' ? secs?.find(s => s.section_key === 'marketing_photos') : secs?.[0];
    if (!sec) throw new Error('No hay sección para las fotos');
    const wo = stage === 'after' ? (await supabase.from('inspection_work_orders').select('id').eq('inspection_id', inspectionId).limit(1)).data?.[0] : null;
    const item = wo ? (await supabase.from('inspection_work_order_items').select('id').eq('work_order_id', wo.id).limit(1)).data?.[0] : null;
    for (let n = 1; n <= count; n++) {
      const path = `inspections/${inspectionId}/rm-test/${stage}-${crypto.randomUUID()}.jpg`;
      const up = await supabase.storage.from('inspection-photos').upload(path, await sampleJpeg(n, stage === 'marketing' ? 'Comercial' : 'Final'), { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      const { error } = await supabase.from('inspection_photos').insert({ inspection_id: inspectionId, inspection_section_id: sec.id, field_key: stage === 'marketing' ? 'marketing_photos' : 'after_photo', group_key: 'photo', storage_bucket: 'inspection-photos', storage_path: path, uploaded_by: auth.user?.id, sort_order: 1000 + n, photo_stage: stage === 'after' ? 'after' : null, work_order_item_id: item?.id ?? null, visible_to_owner: false });
      if (error) throw error;
    }
  }

  async function seedFinalPhotos(count: number) {
    const paths: string[] = [];
    for (let n = 1; n <= count; n++) {
      const path = `inspections/${inspectionId}/rm-test/after-${crypto.randomUUID()}.jpg`;
      const up = await supabase.storage.from('inspection-photos').upload(path, await sampleJpeg(n, 'Final'), { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      paths.push(path);
    }
    // Replaces the whole final gallery and emits a single final_photos_ready event.
    const { error } = await supabase.rpc('rm_test_replace_final_photos' as any, { p_inspection_id: inspectionId, p_paths: paths });
    if (error) throw error;
  }

  async function run(step: typeof STEPS[number]) {
    setBusy(step.key);
    try {
      if (step.photos === 'marketing') await seedPhotos('marketing', 10);
      if (step.photos === 'after') await seedFinalPhotos(10);
      if (step.key !== 'final_photos') {
        const { data, error } = await supabase.rpc('rm_test_advance', { p_id: inspectionId, p_step: step.key, p_date: step.date ? date : null, p_inspector: inspector || null, p_executive: executive || null, p_contractor: contractor || null });
        if (error) throw error;
        const nid = (data as any)?.new_inspection_id;
        if (nid) toast({ title: 'Visita reprogramada', description: `Nueva inspección de prueba: ${nid}` });
      }
      await supabase.functions.invoke('rent-manager-dispatch', { body: {} });
      toast({ title: 'Paso ejecutado', description: step.label });
    } catch (e) {
      toast({ title: 'No se pudo ejecutar el paso', description: (e as Error).message, variant: 'destructive' });
    } finally { setBusy(null); load(); }
  }

  const last = (events: string[]) => rows.filter(r => events.includes(r.event_type));
  return (
    <Card className="border-amber-300">
      <CardHeader><CardTitle className="text-base">Simular avance (prueba)</CardTitle>
        <p className="text-sm text-muted-foreground">Solo inspecciones de prueba. Los avisos van al Rent Manager de staging; no se notifica a clientes.</p></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <Select value={inspector} onValueChange={setInspector}><SelectTrigger aria-label="Receptor"><SelectValue placeholder="Receptor" /></SelectTrigger>
            <SelectContent>{people.filter(p => ['inspector', 'property_advisor'].includes(p.role)).map(p => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}</SelectContent></Select>
          <Select value={executive} onValueChange={setExecutive}><SelectTrigger aria-label="Ejecutivo"><SelectValue placeholder="Ejecutivo" /></SelectTrigger>
            <SelectContent>{people.filter(p => ['executive', 'admin'].includes(p.role)).map(p => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}</SelectContent></Select>
          <Select value={contractor} onValueChange={setContractor}><SelectTrigger aria-label="Contratista"><SelectValue placeholder="Contratista" /></SelectTrigger>
            <SelectContent>{contractors.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
          <Input type="date" aria-label="Fecha" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="divide-y rounded-md border">
          {STEPS.map(step => {
            const ev = last(step.events);
            return (
              <div key={step.key} className="flex flex-col gap-2 p-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-medium">{step.label}</div>
                  {ev.length === 0 ? <div className="text-xs text-muted-foreground">{step.events.length ? 'Sin eventos todavía' : 'No genera aviso (habilita fotos comerciales)'}</div> : ev.slice(0, 2).map((r, i) => (
                    <div key={i} className="text-xs space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2"><Badge variant={r.status === 'sent' ? 'default' : r.status === 'error' ? 'destructive' : 'secondary'}>{r.status === 'sent' ? 'Enviado' : r.status === 'error' ? 'Error' : 'Pendiente'}</Badge><span>{r.event_type}</span>{r.response_status != null && <span>HTTP {r.response_status}</span>}{r.last_error && <span className="text-destructive">{r.last_error}</span>}</div>
                      {r.response_body != null && <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded bg-muted p-1">{JSON.stringify(r.response_body).slice(0, 400)}</pre>}
                    </div>))}
                </div>
                <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => run(step)}>{busy === step.key ? 'Ejecutando…' : 'Ejecutar'}</Button>
              </div>);
          })}
        </div>
        <Button size="sm" variant="ghost" onClick={() => supabase.functions.invoke('rent-manager-dispatch', { body: {} }).then(load)}>Reintentar envíos y actualizar</Button>
      </CardContent>
    </Card>
  );
}
