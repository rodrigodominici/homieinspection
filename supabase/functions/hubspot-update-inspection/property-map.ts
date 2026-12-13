export type HubSpotAction = 'key_collection_date' | 'checkout_received' | 'checkin_completed' | 'final_inspector';

const defaultProperties = {
  key_collection_date: 'fecha_de_recoleccion_de_llaves',
  checkout_received: 'fecha_de_recepcion_del_checkout',
  checkin_completed: 'checkin_hi_completo',
  final_inspector: 'inspector_operaciones_trabajos_finales_cl',
} as const;

/** Captaciones live on deals; MX check-outs on Finalizaciones tickets; the rest on lease contracts. */
export function usesDealObject(inspectionType: string, market: string): boolean {
  return inspectionType === 'captacion';
}

export type HubSpotObjectKind = 'ticket' | 'deal' | 'lease_contract';
export function resolveObjectKind(inspectionType: string, market: string): HubSpotObjectKind {
  if (inspectionType === 'check_out' && market === 'MX') return 'ticket';
  return usesDealObject(inspectionType, market) ? 'deal' : 'lease_contract';
}

/** Returns null when the market has no HubSpot field defined for the action yet. */
export function resolveHubSpotProperty(action: HubSpotAction, inspectionType: string, market: string): string | null {
  if (action === 'final_inspector' && !(inspectionType === 'check_out' && market === 'CL')) return null;
  if (inspectionType === 'check_out' && market === 'MX') {
    if (action === 'key_collection_date') return 'fecha_de_devolucion_de_llaves';
    if (action === 'checkout_received') return 'fecha_de_recepcion_del_checkout';
  }
  // MX captación: on hold until the team defines the field; the intake owns fecha_de_recepcion_de_form.
  if (action === 'checkout_received' && inspectionType === 'captacion' && market === 'MX') return null;
  if (action === 'checkout_received' && inspectionType === 'captacion' && market === 'CL') {
    return 'fecha_de_recepcion_del_checkout_cl';
  }
  if (action === 'key_collection_date' && inspectionType === 'captacion') {
    if (market === 'CL') return 'fecha_recoleccion_llaves';
    if (market === 'MX') return 'fecha_de_visita_tecnica';
  }
  return defaultProperties[action];
}
/**
 * Owner properties sent alongside Chilean check-out updates so HubSpot shows who
 * received and who executes operations. Only resolved HubSpot owner IDs are sent.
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
