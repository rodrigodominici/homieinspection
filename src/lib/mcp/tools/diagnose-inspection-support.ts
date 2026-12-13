import { defineTool } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { supabaseForUser } from '../supabase';

export default defineTool({
  name: 'diagnose_inspection_support',
  title: 'Diagnóstico de soporte de inspección',
  description:
    'Diagnostica problemas operativos o preguntas de soporte («¿por qué no llegó esta inspección?», «¿se sincronizó con HubSpot o Rent Manager?», «¿a quién está asignada?») revisando inspecciones, eventos de entrada, logs de HubSpot, cola de Rent Manager y auditoría.',
  inputSchema: {
    query: z
      .string()
      .trim()
      .min(2)
      .max(150)
      .describe('property_id, dirección, ID de negocio/contrato/ticket de HubSpot, referencia de Rent Manager o UUID de inspección.'),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: 'text', text: 'No autenticado.' }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const safe = query.replace(/[,%()]/g, ' ').trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safe);

    const [inspRes, refRes, eventsRes] = await Promise.all([
      isUuid
        ? supabase
            .from('inspections')
            .select('id,property_id,property_name,address,market,inspection_type,status,source,inspector_id,executive_id,scheduled_date,key_collection_date,created_at,is_test')
            .eq('id', safe)
            .limit(10)
        : supabase
            .from('inspections')
            .select('id,property_id,property_name,address,market,inspection_type,status,source,inspector_id,executive_id,scheduled_date,key_collection_date,created_at,is_test')
            .or(`property_id.ilike.%${safe}%,address.ilike.%${safe}%,property_name.ilike.%${safe}%`)
            .order('created_at', { ascending: false })
            .limit(10),
      supabase
        .from('inspection_external_references')
        .select('inspection_id,source_system,external_id,external_type,external_url,created_at')
        .ilike('external_id', `%${safe}%`)
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('inspection_source_events')
        .select('id,source_system,event_type,external_id,processing_status,error_message,inspection_id,created_at')
        .or(`external_id.ilike.%${safe}%,idempotency_key.ilike.%${safe}%`)
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    const matchedIds = new Set<string>();
    for (const i of inspRes.data ?? []) matchedIds.add(i.id);
    for (const r of refRes.data ?? []) if (r.inspection_id) matchedIds.add(r.inspection_id);
    for (const e of eventsRes.data ?? []) if (e.inspection_id) matchedIds.add(e.inspection_id);

    const inspectionIds = [...matchedIds].slice(0, 10);

    let extraInspections = inspRes.data ?? [];
    const missingIds = inspectionIds.filter((id) => !extraInspections.some((i) => i.id === id));
    if (missingIds.length > 0) {
      const { data: more } = await supabase
        .from('inspections')
        .select('id,property_id,property_name,address,market,inspection_type,status,source,inspector_id,executive_id,scheduled_date,key_collection_date,created_at,is_test')
        .in('id', missingIds);
      extraInspections = [...extraInspections, ...(more ?? [])];
    }

    const [hubspotLogsRes, rmOutboxRes, auditRes] = inspectionIds.length > 0
      ? await Promise.all([
          supabase
            .from('hubspot_sync_log')
            .select('inspection_id,action,status,response_status,error_message,created_at')
            .in('inspection_id', inspectionIds)
            .order('created_at', { ascending: false })
            .limit(25),
          supabase
            .from('rent_manager_outbox')
            .select('inspection_id,event_type,status,last_http_status,last_error,attempts,created_at,sent_at')
            .in('inspection_id', inspectionIds)
            .order('created_at', { ascending: false })
            .limit(20),
          supabase
            .from('inspection_audit_log')
            .select('inspection_id,action,note,created_at')
            .in('inspection_id', inspectionIds)
            .order('created_at', { ascending: false })
            .limit(20),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

    const userIds = [...new Set(extraInspections.flatMap((i) => [i.inspector_id, i.executive_id]).filter((v): v is string => !!v))];
    const userNames = new Map<string, string>();
    if (userIds.length > 0) {
      const { data: profs } = await supabase.from('profiles').select('id,full_name,email,is_active').in('id', userIds);
      for (const p of profs ?? []) {
        userNames.set(p.id, `${p.full_name || p.email || p.id}${p.is_active ? '' : ' (inactivo)'}`);
      }
    }

    const diagnosis = {
      query: safe,
      inspections_found: extraInspections.map((i) => ({
        id: i.id,
        property_id: i.property_id,
        address: i.address,
        market: i.market,
        inspection_type: i.inspection_type,
        status: i.status,
        source: i.source,
        inspector: i.inspector_id ? (userNames.get(i.inspector_id) ?? i.inspector_id) : 'Sin receptor asignado',
        executive: i.executive_id ? (userNames.get(i.executive_id) ?? i.executive_id) : 'Sin ejecutivo asignado',
        scheduled_date: i.scheduled_date,
        key_collection_date: i.key_collection_date,
        created_at: i.created_at,
        is_test: i.is_test,
      })),
      external_references: (refRes.data ?? []).map((r) => ({
        inspection_id: r.inspection_id,
        source_system: r.source_system,
        external_id: r.external_id,
        external_type: r.external_type,
      })),
      incoming_source_events: (eventsRes.data ?? []).map((e) => ({
        source_system: e.source_system,
        event_type: e.event_type,
        external_id: e.external_id,
        processing_status: e.processing_status,
        error_message: e.error_message,
        inspection_id: e.inspection_id,
        created_at: e.created_at,
      })),
      hubspot_outbound_logs: (hubspotLogsRes.data ?? []).map((l) => ({
        inspection_id: l.inspection_id,
        action: l.action,
        status: l.status,
        response_status: l.response_status,
        error_message: l.error_message,
        created_at: l.created_at,
      })),
      rent_manager_outbox: (rmOutboxRes.data ?? []).map((o) => ({
        inspection_id: o.inspection_id,
        event_type: o.event_type,
        status: o.status,
        last_http_status: o.last_http_status,
        last_error: o.last_error,
        attempts: o.attempts,
        sent_at: o.sent_at,
      })),
      recent_audit: (auditRes.data ?? []).map((a) => ({
        inspection_id: a.inspection_id,
        action: a.action,
        note: a.note,
        created_at: a.created_at,
      })),
      hint:
        extraInspections.length === 0 && (eventsRes.data ?? []).length === 0
          ? 'No existe inspección ni evento de entrada registrado en HI para esa búsqueda (es probable que el flujo de HubSpot/origen no se haya disparado o el usuario no tenga acceso a eventos de entrada).'
          : null,
    };

    return {
      content: [{ type: 'text', text: JSON.stringify(diagnosis) }],
      structuredContent: diagnosis,
    };
  },
});