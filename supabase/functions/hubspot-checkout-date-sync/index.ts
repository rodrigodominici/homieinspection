// Inbound HubSpot → Homie Inspection sync for contract end date changes.
// Called by a dedicated HubSpot workflow that triggers on
// `fecha_de_termino_de_` property changes on Contrato de Locación objects.
//
// Finds the active checkout inspection for the property and updates
// `fecha_de_termino_real_de_contrato` inside property_snapshot_json (and the
// override copy, so the UI reflects it). Skips gracefully when no inspection
// exists (e.g. the date changed before the creation workflow ran).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { UPDATABLE_STATUSES, contractReferenceCandidates, isUpdatableStatus, parseSyncBody } from '../_shared/checkout-ftr.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const INTAKE_SECRET = Deno.env.get('HUBSPOT_INTAKE_SECRET') ?? '';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  // ── Auth ──
  const provided = req.headers.get('x-webhook-secret') ?? '';
  if (!INTAKE_SECRET || !timingSafeEqual(provided, INTAKE_SECRET)) {
    console.warn('[checkout-date-sync] rejected: invalid secret');
    return json({ error: 'unauthorized' }, 401);
  }

  // ── Parse ──
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  const parsed = parseSyncBody(body);
  if (!parsed.ok) {
    return json(parsed.received === undefined ? { error: parsed.error } : { error: parsed.error, received: parsed.received }, 400);
  }
  const { property_id, external_object_id } = parsed;

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

  // ── HubSpot cleared the date: archive (not started) or flag (started/finished) ──
  if (parsed.kind === 'clear_date') {
    const base = { event_type: 'checkout_date_cleared', external_object_id, property_id, payload: body };
    if (parsed.market && parsed.market !== 'CL') {
      await logEvent(supabase, { ...base, status: 'completed', error_message: `clear_date ignored for market ${parsed.market}`, normalized: { skipped: true, reason: 'market_not_supported' } });
      return json({ status: 'skipped', reason: 'market_not_supported' }, 200);
    }
    const found = await findContractCheckout(supabase, external_object_id);
    if (found.error) {
      await logEvent(supabase, { ...base, status: 'failed', failure_reason: 'unknown', error_message: found.error });
      return json({ error: 'lookup_failed', detail: found.error }, 500);
    }
    if (!found.inspection) {
      await logEvent(supabase, { ...base, status: 'completed', error_message: `No Chilean check-out linked to ${external_object_id}`, normalized: { skipped: true, reason: 'no_checkout_for_contract' } });
      return json({ status: 'skipped', reason: 'no_checkout_for_contract' }, 200);
    }
    const insp = found.inspection;
    const { data: outcome, error: rpcErr } = await supabase.rpc('ftr_archive_checkout', { p_inspection_id: insp.id });
    if (rpcErr) {
      await logEvent(supabase, { ...base, status: 'failed', failure_reason: 'unknown', error_message: rpcErr.message, inspection_id: insp.id });
      return json({ error: 'archive_failed', detail: rpcErr.message }, 500);
    }
    if (outcome === 'archived' || outcome === 'flagged') {
      await logEvent(supabase, { ...base, status: 'completed', inspection_id: insp.id, normalized: { inspection_id: insp.id, result: outcome, previous_status: insp.status } });
      return json({ status: outcome, inspection_id: insp.id, previous_status: insp.status }, 200);
    }
    await logEvent(supabase, { ...base, status: 'completed', inspection_id: insp.id, error_message: `clear_date without changes: ${outcome}`, normalized: { skipped: true, reason: outcome, inspection_id: insp.id } });
    return json({ status: 'skipped', reason: outcome, inspection_id: insp.id }, 200);
  }

  const contractEndDate = parsed.contractEndDate;
  let flagClosed = false;
  let contractInspection: CheckoutRow | null = null;

  // ── A date for a known contract: reactivate what the clear notice archived, or close its admin flag ──
  if (external_object_id) {
    const found = await findContractCheckout(supabase, external_object_id);
    if (found.error) {
      await logEvent(supabase, { event_type: 'checkout_date_updated', external_object_id, property_id, payload: body, status: 'failed', failure_reason: 'unknown', error_message: found.error });
      return json({ error: 'lookup_failed', detail: found.error }, 500);
    }
    if (found.inspection) {
      contractInspection = found.inspection;
      const { data: outcome, error: rpcErr } = await supabase.rpc('ftr_restore_checkout', { p_inspection_id: contractInspection.id, p_date: contractEndDate });
      if (rpcErr) {
        await logEvent(supabase, { event_type: 'checkout_date_updated', external_object_id, property_id, payload: body, status: 'failed', failure_reason: 'unknown', error_message: rpcErr.message, inspection_id: contractInspection.id });
        return json({ error: 'restore_failed', detail: rpcErr.message }, 500);
      }
      if (outcome === 'reactivated') {
        await logEvent(supabase, {
          event_type: 'checkout_reactivated', external_object_id, property_id, payload: body, status: 'completed', inspection_id: contractInspection.id,
          normalized: { inspection_id: contractInspection.id, result: 'reactivated', new_contract_end_date: contractEndDate, visit_reset: true },
        });
        return json({ status: 'reactivated', inspection_id: contractInspection.id, new_contract_end_date: contractEndDate }, 200);
      }
      if (outcome === 'archived_other_reason') {
        // Never fall through to the property lookup: it could change another contract's check-out.
        await logEvent(supabase, {
          event_type: 'checkout_date_updated', external_object_id, property_id, payload: body, status: 'completed', inspection_id: contractInspection.id,
          error_message: 'Check-out archived for another reason; not reactivated', normalized: { skipped: true, reason: 'archived_other_reason', inspection_id: contractInspection.id },
        });
        return json({ status: 'skipped', reason: 'archived_other_reason', inspection_id: contractInspection.id }, 200);
      }
      flagClosed = outcome === 'flag_closed';
      if (!isUpdatableStatus(contractInspection.status)) {
        // Started-and-sent or finished check-outs keep their date; only the admin notice closes.
        const reason = flagClosed ? 'flag_closed_date_not_changed' : 'contract_checkout_not_updatable';
        await logEvent(supabase, {
          event_type: 'checkout_date_updated', external_object_id, property_id, payload: body, status: 'completed', inspection_id: contractInspection.id,
          error_message: `Check-out in status ${contractInspection.status}: date not changed`, normalized: { skipped: !flagClosed, reason, flag_closed: flagClosed, inspection_id: contractInspection.id },
        });
        return json(flagClosed
          ? { status: 'flag_closed', inspection_id: contractInspection.id, date_changed: false }
          : { status: 'skipped', reason, inspection_id: contractInspection.id }, 200);
      }
    }
  }

  // ── Find the check-out to update: the contract's own, else the active one for this property ──
  let inspection: CheckoutRow | null = contractInspection;
  if (!inspection) {
    const { data, error: findErr } = await supabase
      .from('inspections')
      .select('id, status, inspection_type, property_snapshot_json, property_overrides_json')
      .eq('property_id', property_id)
      .eq('inspection_type', 'check_out')
      .in('status', [...UPDATABLE_STATUSES])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (findErr) {
      console.error('[checkout-date-sync] lookup failed', findErr);
      await logEvent(supabase, {
        event_type: 'checkout_date_updated',
        external_object_id: external_object_id ?? null,
        property_id,
        payload: body,
        status: 'failed',
        failure_reason: 'unknown',
        error_message: findErr.message,
      });
      return json({ error: 'lookup_failed', detail: findErr.message }, 500);
    }
    inspection = data as CheckoutRow | null;
  }

  if (!inspection) {
    console.info(`[checkout-date-sync] no active checkout inspection for property_id=${property_id}`);
    await logEvent(supabase, {
      event_type: 'checkout_date_updated',
      external_object_id: external_object_id ?? null,
      property_id,
      payload: body,
      status: 'completed',
      error_message: `No active checkout inspection found for property_id=${property_id}`,
      normalized: { skipped: true, reason: 'no_active_inspection' },
    });
    return json({ status: 'skipped', reason: 'no_active_inspection' }, 200);
  }

  const snapshot = (inspection.property_snapshot_json ?? {}) as Record<string, unknown>;
  const overrides = (inspection.property_overrides_json ?? null) as Record<string, unknown> | null;

  const rawCurrent =
    (overrides?.fecha_de_termino_real_de_contrato as string | undefined) ??
    (snapshot.fecha_de_termino_real_de_contrato as string | undefined) ??
    null;
  const currentDate = rawCurrent ? String(rawCurrent).slice(0, 10) : null;

  // Skip if the date is already the same (idempotent guard).
  if (currentDate === contractEndDate) {
    await logEvent(supabase, {
      event_type: 'checkout_date_updated',
      external_object_id: external_object_id ?? null,
      property_id,
      payload: body,
      status: 'completed',
      error_message: `fecha_de_termino_real_de_contrato already equals new_date (${contractEndDate})`,
      inspection_id: inspection.id,
      normalized: { skipped: true, reason: 'date_unchanged', flag_closed: flagClosed },
    });
    return json({ status: 'skipped', reason: 'date_unchanged', inspection_id: inspection.id, flag_closed: flagClosed }, 200);
  }

  // ── Update the contract end date (snapshot + override copy if present) ──
  const updatePayload: Record<string, unknown> = {
    property_snapshot_json: { ...snapshot, fecha_de_termino_real_de_contrato: contractEndDate },
  };
  if (overrides && 'fecha_de_termino_real_de_contrato' in overrides) {
    updatePayload.property_overrides_json = {
      ...overrides,
      fecha_de_termino_real_de_contrato: contractEndDate,
    };
  }

  const { error: updateErr } = await supabase
    .from('inspections')
    .update(updatePayload)
    .eq('id', inspection.id);

  if (updateErr) {
    console.error('[checkout-date-sync] update failed', updateErr);
    await logEvent(supabase, {
      event_type: 'checkout_date_updated',
      external_object_id: external_object_id ?? null,
      property_id,
      payload: body,
      status: 'failed',
      failure_reason: 'unknown',
      error_message: updateErr.message,
      inspection_id: inspection.id,
    });
    return json({ error: 'update_failed', detail: updateErr.message }, 500);
  }

  console.info(
    `[checkout-date-sync] updated inspection ${inspection.id}: ${currentDate} → ${contractEndDate}`,
  );

  await logEvent(supabase, {
    event_type: 'checkout_date_updated',
    external_object_id: external_object_id ?? null,
    property_id,
    payload: body,
    status: 'completed',
    inspection_id: inspection.id,
    normalized: {
      inspection_id: inspection.id,
      field: 'fecha_de_termino_real_de_contrato',
      old_contract_end_date: currentDate,
      new_contract_end_date: contractEndDate,
      flag_closed: flagClosed,
    },
  });

  return json({
    status: 'updated',
    inspection_id: inspection.id,
    old_contract_end_date: currentDate,
    new_contract_end_date: contractEndDate,
    flag_closed: flagClosed,
  }, 200);
});

type CheckoutRow = { id: string; status: string; inspection_type: string; property_snapshot_json: unknown; property_overrides_json: unknown };

/** The Chilean check-out linked to a HubSpot lease contract (never matched by property alone). */
async function findContractCheckout(supabase: any, externalObjectId: string): Promise<{ inspection: CheckoutRow | null; error?: string }> {
  const candidates = contractReferenceCandidates(externalObjectId);
  if (candidates.length === 0) return { inspection: null };
  const { data: refs, error: refErr } = await supabase
    .from('inspection_external_references')
    .select('inspection_id')
    .eq('provider', 'hubspot').eq('external_object_type', 'lease_contract').eq('is_active', true)
    .in('external_object_id', candidates);
  if (refErr) return { inspection: null, error: refErr.message };
  const ids = [...new Set((refs ?? []).map((r: any) => r.inspection_id))];
  if (ids.length === 0) return { inspection: null };
  const { data, error } = await supabase
    .from('inspections')
    .select('id, status, inspection_type, property_snapshot_json, property_overrides_json')
    .in('id', ids).eq('inspection_type', 'check_out').eq('market', 'CL')
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) return { inspection: null, error: error.message };
  return { inspection: (data as CheckoutRow | null) ?? null };
}

async function logEvent(
  supabase: any,
  opts: {
    event_type: string;
    external_object_id: string | null;
    property_id: string;
    payload: unknown;
    status: 'completed' | 'failed';
    failure_reason?: 'payload_validation' | 'normalization' | 'inspection_creation' | 'assignment_resolution' | 'unknown';
    error_message?: string;
    inspection_id?: string;
    normalized?: unknown;
  },
) {
  const { error } = await supabase.from('inspection_source_events').insert({
    source: 'hubspot',
    event_type: opts.event_type,
    payload_version: '1.0',
    external_object_id: opts.external_object_id,
    hubspot_property_id: opts.external_object_id,
    payload_json: opts.payload,
    normalized_payload_json: opts.normalized ?? null,
    processing_status: opts.status,
    failure_reason: opts.failure_reason ?? null,
    error_message: opts.error_message ?? null,
    processed_at: new Date().toISOString(),
    inspection_id: opts.inspection_id ?? null,
  });
  if (error) console.error('[checkout-date-sync] log insert failed', error);
}
