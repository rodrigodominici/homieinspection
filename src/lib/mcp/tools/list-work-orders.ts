import { defineTool } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { supabaseForUser } from '../supabase';

export default defineTool({
  name: 'list_work_orders',
  title: 'Listar órdenes de trabajo y garantías',
  description:
    'Lista órdenes de trabajo (OT) de contratistas, su estado, contratista asignado y resultados de revisión final (cumple / no cumple y garantías).',
  inputSchema: {
    status: z
      .enum(['open', 'in_progress', 'in_review', 'approved', 'rejected', 'contractor_rejected'])
      .optional()
      .describe('Filtrar por estado de la orden de trabajo.'),
    inspection_id: z.string().uuid().optional().describe('Filtrar por una inspección específica.'),
    only_non_compliant: z.boolean().optional().describe('Si es true, devuelve solo OTs que tienen alguna partida en «No cumple» (garantía).'),
    limit: z.number().int().min(1).max(50).optional().describe('Cantidad máxima de resultados (1 a 50, por defecto 20).'),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, inspection_id, only_non_compliant, limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: 'text', text: 'No autenticado.' }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let req = supabase
      .from('inspection_work_orders')
      .select('id,inspection_id,contractor_id,status,assigned_at,accepted_at,submitted_at,reviewed_at,review_note,final_inspector_id')
      .order('assigned_at', { ascending: false })
      .limit(limit ?? 20);

    if (status) req = req.eq('status', status);
    if (inspection_id) req = req.eq('inspection_id', inspection_id);

    const { data: orders, error } = await req;
    if (error) return { content: [{ type: 'text', text: `Error consultando órdenes de trabajo: ${error.message}` }], isError: true };

    const rows = orders ?? [];
    const woIds = rows.map((w) => w.id);
    const contractorIds = [...new Set(rows.map((w) => w.contractor_id).filter(Boolean))];
    const inspIds = [...new Set(rows.map((w) => w.inspection_id).filter(Boolean))];

    const [contractorsRes, inspRes, checksRes] = await Promise.all([
      contractorIds.length > 0
        ? supabase.from('contractors').select('id,name').in('id', contractorIds)
        : Promise.resolve({ data: [] }),
      inspIds.length > 0
        ? supabase.from('inspections').select('id,property_id,address,market').in('id', inspIds)
        : Promise.resolve({ data: [] }),
      woIds.length > 0
        ? supabase
            .from('work_order_final_checks')
            .select('work_order_id,work_order_item_id,result,comment,created_at')
            .in('work_order_id', woIds)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    const contractorMap = new Map((contractorsRes.data ?? []).map((c) => [c.id, c.name]));
    const inspMap = new Map((inspRes.data ?? []).map((i) => [i.id, i]));

    const mapped = rows
      .map((w) => {
        const insp = inspMap.get(w.inspection_id);
        const checks = (checksRes.data ?? []).filter((c) => c.work_order_id === w.id);
        const latestByItem = new Map<string, { result: string; comment: string | null; created_at: string }>();
        for (const c of checks) {
          if (!latestByItem.has(c.work_order_item_id)) {
            latestByItem.set(c.work_order_item_id, { result: c.result, comment: c.comment, created_at: c.created_at });
          }
        }
        const nonCompliant = [...latestByItem.values()].filter((c) => c.result === 'not_complies');
        return {
          id: w.id,
          inspection_id: w.inspection_id,
          property_id: insp?.property_id ?? null,
          address: insp?.address ?? null,
          market: insp?.market ?? null,
          contractor: contractorMap.get(w.contractor_id) ?? w.contractor_id,
          status: w.status,
          assigned_at: w.assigned_at,
          submitted_at: w.submitted_at,
          review_note: w.review_note,
          non_compliant_items_count: nonCompliant.length,
          non_compliant_comments: nonCompliant.map((c) => c.comment).filter((v): v is string => !!v),
        };
      })
      .filter((w) => !only_non_compliant || w.non_compliant_items_count > 0);

    return {
      content: [{ type: 'text', text: JSON.stringify({ count: mapped.length, work_orders: mapped }) }],
      structuredContent: { count: mapped.length, work_orders: mapped },
    };
  },
});