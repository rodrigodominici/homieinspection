import { defineTool } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { supabaseForUser } from '../supabase';

export default defineTool({
  name: 'get_inspection_detail',
  title: 'Detalle de inspección',
  description:
    'Obtiene el detalle completo de una inspección (secciones, reparaciones y montos, referencias externas HubSpot/Rent Manager, órdenes de trabajo y revisiones finales) por inspection_id o property_id.',
  inputSchema: {
    inspection_id: z.string().uuid().optional().describe('UUID de la inspección en Homie Inspection.'),
    property_id: z.string().trim().min(1).max(100).optional().describe('Código property_id del inmueble (si no tenés inspection_id, trae la más reciente).'),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ inspection_id, property_id }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: 'text', text: 'No autenticado.' }], isError: true };
    }
    if (!inspection_id && !property_id) {
      return { content: [{ type: 'text', text: 'Indicá inspection_id o property_id.' }], isError: true };
    }

    const supabase = supabaseForUser(ctx);
    let inspQuery = supabase
      .from('inspections')
      .select('id,property_id,property_name,address,market,inspection_type,status,scheduled_date,key_collection_date,created_at,updated_at,inspector_id,executive_id,owner_feedback_status,work_status,quien_repara,is_test,source')
      .order('created_at', { ascending: false })
      .limit(1);
    inspQuery = inspection_id ? inspQuery.eq('id', inspection_id) : inspQuery.eq('property_id', property_id!);

    const { data: inspRows, error: inspErr } = await inspQuery;
    if (inspErr) return { content: [{ type: 'text', text: `Error consultando inspección: ${inspErr.message}` }], isError: true };
    const insp = inspRows?.[0];
    if (!insp) {
      return { content: [{ type: 'text', text: 'No se encontró la inspección o tu usuario no tiene permiso para verla.' }], isError: true };
    }

    const [refsRes, sectionsRes, repairsRes, woRes, versionsRes, addQuotRes] = await Promise.all([
      supabase.from('inspection_external_references').select('source_system,external_id,external_type,external_url,created_at').eq('inspection_id', insp.id),
      supabase.from('inspection_sections').select('section_key,section_title,status,is_visible').eq('inspection_id', insp.id).order('sort_order'),
      supabase.from('inspection_repair_items').select('id,title_snapshot,category_snapshot,quantity,unit,unit_price,subtotal,contractor_unit_price,payer_role,is_pending_quote,is_archived').eq('inspection_id', insp.id).eq('is_archived', false).order('sort_order'),
      supabase.from('inspection_work_orders').select('id,status,contractor_id,assigned_at,accepted_at,submitted_at,reviewed_at,review_note,final_inspector_id').eq('inspection_id', insp.id).order('assigned_at', { ascending: true }),
      supabase.from('inspection_report_versions').select('version_number,status,audience,is_latest,created_at').eq('inspection_id', insp.id).order('version_number', { ascending: false }).limit(5),
      supabase.from('inspection_additional_quotations').select('id,sequence_number,title,status,created_at').eq('inspection_id', insp.id).order('sequence_number', { ascending: true }),
    ]);

    const repairs = (repairsRes.data ?? []).map((r) => ({
      id: r.id,
      title: r.title_snapshot,
      category: r.category_snapshot,
      quantity: r.quantity,
      unit: r.unit,
      unit_price: r.unit_price,
      subtotal: r.subtotal,
      contractor_unit_price: r.contractor_unit_price,
      payer_role: r.payer_role,
      is_pending_quote: r.is_pending_quote,
    }));

    const result = {
      inspection: {
        id: insp.id,
        property_id: insp.property_id,
        property_name: insp.property_name,
        address: insp.address,
        market: insp.market,
        inspection_type: insp.inspection_type,
        status: insp.status,
        source: insp.source,
        scheduled_date: insp.scheduled_date,
        key_collection_date: insp.key_collection_date,
        created_at: insp.created_at,
        owner_feedback_status: insp.owner_feedback_status,
        work_status: insp.work_status,
        quien_repara: insp.quien_repara,
        is_test: insp.is_test,
      },
      external_references: (refsRes.data ?? []).map((r) => ({
        source_system: r.source_system,
        external_id: r.external_id,
        external_type: r.external_type,
        external_url: r.external_url,
      })),
      sections_summary: {
        total: (sectionsRes.data ?? []).length,
        completed: (sectionsRes.data ?? []).filter((s) => s.status === 'completed').length,
        pending: (sectionsRes.data ?? []).filter((s) => s.status !== 'completed').map((s) => s.section_title),
      },
      repairs_count: repairs.length,
      repairs,
      report_versions: (versionsRes.data ?? []).map((v) => ({
        version_number: v.version_number,
        status: v.status,
        audience: v.audience,
        is_latest: v.is_latest,
        created_at: v.created_at,
      })),
      work_orders: (woRes.data ?? []).map((w) => ({
        id: w.id,
        status: w.status,
        assigned_at: w.assigned_at,
        accepted_at: w.accepted_at,
        submitted_at: w.submitted_at,
        reviewed_at: w.reviewed_at,
        review_note: w.review_note,
      })),
      additional_quotations: (addQuotRes.data ?? []).map((a) => ({
        id: a.id,
        sequence_number: a.sequence_number,
        title: a.title,
        status: a.status,
        created_at: a.created_at,
      })),
    };

    return {
      content: [{ type: 'text', text: JSON.stringify(result) }],
      structuredContent: result,
    };
  },
});