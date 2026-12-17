// Pure rules for the HubSpot "Fecha Término Real" sync on Chilean check-outs.
// The archive/reactivate transitions themselves live in the database
// (ftr_archive_checkout / ftr_restore_checkout); this file holds what the
// edge function decides before and after calling them.

/** Statuses where a contract end date change still updates the check-out. */
export const UPDATABLE_STATUSES = ['pending', 'pending_assignment', 'scheduled', 'in_progress', 'assigned'] as const;

/** Check-outs that have not started: a cleared date archives them instead of flagging. */
export const NOT_STARTED_STATUSES = ['pending', 'pending_assignment', 'assigned'] as const;

export const FTR_ARCHIVE_SOURCE = 'hubspot_ftr_cleared';
export const FTR_ARCHIVE_REASON = 'Arrendatario desistió: FTR eliminada en HubSpot';

export function isUpdatableStatus(status: string | null | undefined): boolean {
  return !!status && (UPDATABLE_STATUSES as readonly string[]).includes(status);
}

/** Stored references use "hs_contrato_<id>"; a few legacy rows hold the bare id. */
export function contractReferenceCandidates(externalObjectId: string | null | undefined): string[] {
  const raw = (externalObjectId ?? '').trim();
  if (!raw) return [];
  const bare = raw.replace(/^hs_contrato_/i, '');
  if (!/^\d+$/.test(bare)) return [raw];
  return [`hs_contrato_${bare}`, bare];
}

export type ParsedSyncBody =
  | { ok: true; kind: 'clear_date'; property_id: string; external_object_id: string; market: string | null }
  | { ok: true; kind: 'set_date'; property_id: string; external_object_id: string | null; market: string | null; contractEndDate: string }
  | { ok: false; error: string; received?: unknown };

/** An empty date is only accepted with the explicit clear_date action. */
export function parseSyncBody(body: any): ParsedSyncBody {
  if (!body || typeof body !== 'object') return { ok: false, error: 'invalid_json' };
  const { property_id, new_date, external_object_id, market, action } = body;
  if (action !== undefined && action !== null && action !== 'clear_date') return { ok: false, error: 'invalid_action', received: action };
  if (!property_id || typeof property_id !== 'string') return { ok: false, error: 'missing_property_id' };
  const ext = typeof external_object_id === 'string' && external_object_id.trim() ? external_object_id.trim() : null;
  const mkt = typeof market === 'string' && market.trim() ? market.trim().toUpperCase() : null;
  if (action === 'clear_date') {
    if (!ext) return { ok: false, error: 'missing_external_object_id' };
    return { ok: true, kind: 'clear_date', property_id, external_object_id: ext, market: mkt };
  }
  if (!new_date || typeof new_date !== 'string') return { ok: false, error: 'missing_new_date' };
  // HubSpot sends dates as "YYYY-MM-DD" or millisecond timestamps.
  const parsed = isNaN(Number(new_date)) ? new Date(new_date) : new Date(Number(new_date));
  if (isNaN(parsed.getTime())) return { ok: false, error: 'invalid_date', received: new_date };
  return { ok: true, kind: 'set_date', property_id, external_object_id: ext, market: mkt, contractEndDate: parsed.toISOString().slice(0, 10) };
}
