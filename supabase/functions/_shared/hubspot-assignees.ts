// Receptor/executive owner fields sent to HubSpot for Chilean inspections.
// Shared by the outbound update function and the intake, so both write the same fields.
const HUBSPOT_API_BASE = 'https://api.hubapi.com';

/**
 * Owner properties so HubSpot shows who receives and who executes operations.
 * Only resolved HubSpot owner IDs are sent.
 */
export function resolveAssigneeProperties(
  inspectionType: string,
  market: string,
  owners: { receptor?: string | null; executive?: string | null },
): Record<string, string> {
  if (market !== 'CL') return {};
  // Captaciones CL live on Publicaciones deals, whose owner fields differ from lease contracts.
  const fields = inspectionType === 'captacion'
    ? { receptor: 'receptor_operaciones', executive: 'ejecutivo_de_operacion' }
    : inspectionType === 'check_out'
      ? { receptor: 'receptor', executive: 'ejecutivo_de_operaciones' }
      : null;
  if (!fields) return {};
  const out: Record<string, string> = {};
  if (owners.receptor) out[fields.receptor] = owners.receptor;
  if (owners.executive) out[fields.executive] = owners.executive;
  return out;
}

/** Returns null only when HubSpot has no user with that email; lookup failures throw so callers can log a retryable error. */
export async function resolveOwnerIdByEmail(token: string | undefined, email: string | null): Promise<string | null> {
  if (!email || !token) return null;
  let res: Response;
  try {
    res = await fetch(`${HUBSPOT_API_BASE}/crm/v3/owners?email=${encodeURIComponent(email)}&limit=1`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (err) {
    throw new Error(`request_failed: owners_lookup (${(err as Error).message})`);
  }
  if (!res.ok) {
    await res.text().catch(() => '');
    throw new Error(`request_failed: owners_lookup_${res.status}`);
  }
  const body = await res.json();
  return body?.results?.[0]?.id ? String(body.results[0].id) : null;
}

/** Resolves HI receptor/executive emails to HubSpot owner IDs and maps them to the right fields. */
export async function loadAssigneeProperties(
  admin: any,
  token: string | undefined,
  inspection: { inspection_type: string; market: string; inspector_id: string | null; executive_id: string | null },
): Promise<Record<string, string>> {
  if (Object.keys(resolveAssigneeProperties(inspection.inspection_type, inspection.market, { receptor: 'x', executive: 'x' })).length === 0) return {};
  const ids = [inspection.inspector_id, inspection.executive_id].filter(Boolean) as string[];
  if (ids.length === 0) return {};
  const { data: profiles } = await admin.from('profiles').select('id,email').in('id', ids);
  const emailOf = (id: string | null) => (profiles ?? []).find((p: any) => p.id === id)?.email ?? null;
  const [receptor, executive] = await Promise.all([
    resolveOwnerIdByEmail(token, emailOf(inspection.inspector_id)),
    resolveOwnerIdByEmail(token, emailOf(inspection.executive_id)),
  ]);
  return resolveAssigneeProperties(inspection.inspection_type, inspection.market, { receptor, executive });
}
