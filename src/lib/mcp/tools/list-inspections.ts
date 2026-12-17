import { defineTool } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { supabaseForUser } from '../supabase';

export default defineTool({
  name: 'list_inspections',
  title: 'Listar inspecciones',
  description:
    'Busca y filtra inspecciones de Homie Inspection (check-in, check-out, captación) por dirección, property_id, país (CL/MX), tipo o estado, respetando los permisos del usuario.',
  inputSchema: {
    query: z.string().trim().max(120).optional().describe('Texto a buscar en property_id, dirección o nombre del inmueble.'),
    market: z.enum(['CL', 'MX']).optional().describe('País / mercado: CL o MX.'),
    inspection_type: z.enum(['check_in', 'check_out', 'captacion']).optional().describe('Tipo de inspección.'),
    status: z.string().trim().max(60).optional().describe('Estado de la inspección (ej. assigned, in_progress, pending_review, sent).'),
    include_test: z.boolean().optional().describe('Incluir inspecciones de prueba (is_test=true). Por defecto false.'),
    limit: z.number().int().min(1).max(50).optional().describe('Cantidad máxima de resultados (1 a 50, por defecto 20).'),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, market, inspection_type, status, include_test, limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: 'text', text: 'No autenticado.' }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let req = supabase
      .from('inspections')
      .select('id,property_id,property_name,address,market,inspection_type,status,scheduled_date,key_collection_date,created_at,updated_at,inspector_id,executive_id,owner_feedback_status,work_status,is_test')
      .order('created_at', { ascending: false })
      .limit(limit ?? 20);

    if (!include_test) req = req.eq('is_test', false);
    if (market) req = req.eq('market', market);
    if (inspection_type) req = req.eq('inspection_type', inspection_type);
    // Archived inspections only come back when asked for explicitly.
    req = status ? req.eq('status', status) : req.neq('status', 'archived');
    if (query) {
      const safe = query.replace(/[,%()]/g, ' ').trim();
      if (safe) {
        req = req.or(`property_id.ilike.%${safe}%,address.ilike.%${safe}%,property_name.ilike.%${safe}%`);
      }
    }

    const { data, error } = await req;
    if (error) return { content: [{ type: 'text', text: `Error consultando inspecciones: ${error.message}` }], isError: true };

    const rows = data ?? [];
    const userIds = [...new Set(rows.flatMap((r) => [r.inspector_id, r.executive_id]).filter((v): v is string => !!v))];
    const names = new Map<string, string>();
    if (userIds.length > 0) {
      const { data: profs } = await supabase.from('profiles').select('id,full_name,email').in('id', userIds);
      for (const p of profs ?? []) {
        names.set(p.id, p.full_name || p.email || p.id);
      }
    }

    const mapped = rows.map((r) => ({
      id: r.id,
      property_id: r.property_id,
      property_name: r.property_name,
      address: r.address,
      market: r.market,
      inspection_type: r.inspection_type,
      status: r.status,
      scheduled_date: r.scheduled_date,
      key_collection_date: r.key_collection_date,
      created_at: r.created_at,
      inspector: r.inspector_id ? (names.get(r.inspector_id) ?? r.inspector_id) : null,
      executive: r.executive_id ? (names.get(r.executive_id) ?? r.executive_id) : null,
      owner_feedback_status: r.owner_feedback_status,
      work_status: r.work_status,
      is_test: r.is_test,
    }));

    return {
      content: [{ type: 'text', text: JSON.stringify({ count: mapped.length, inspections: mapped }) }],
      structuredContent: { count: mapped.length, inspections: mapped },
    };
  },
});