# Check-outs de México desde tickets de HubSpot (paso 2)

## Qué cambia para el equipo
- Los check-outs de México que llegan desde el pipeline «Finalizaciones» quedan vinculados al ticket de HubSpot, no a un negocio ni a un contrato.
- Cuando se coordina la visita, HI escribe en el ticket «fecha_de_devolucion_de_llaves». Cuando el receptor envía el informe, escribe «fecha_de_recepcion_del_checkout».
- La inspección muestra el propietario (nombre y WhatsApp, si llegan) como contacto secundario y un botón «Ver ticket en HubSpot», tanto para el admin como para el receptor.
- Los check-outs MX sin ticket (los cargados a mano o el que llegó como contrato) no dan error: el envío queda «omitido — sin ticket vinculado».
- Chile (captación, check-in, check-out) y las captaciones MX no cambian.

## Pasos
1. Entrada: si es check-out + MX, la referencia se guarda como ticket (tipo `ticket`, id de tipo `0-5`, id `hs_ticket_<id>`). Se guardan owner_name, owner_whatsapp y hubspot_ticket_url junto a los demás datos del inmueble.
2. Envío a HubSpot: el check-out MX busca la referencia del ticket, quita el prefijo `hs_ticket_` y hace el PATCH sobre el ticket. Sin ticket, queda omitido con el motivo `sin_ticket_vinculado`.
3. Mapeo de campos para check-out MX: el de llaves sigue igual; el de recepción pasa de `fecha_de_recepcion_del_checkout_cl` a `fecha_de_recepcion_del_checkout`.
4. Pantallas: el bloque de propietario y el botón del ticket en el detalle del admin y en la vista del receptor. Solo aparecen cuando hay datos.
5. Admin → Integraciones → HubSpot: se agrega la fila de check-out MX con el ticket y los dos campos. El Centro de ayuda también se actualiza.
6. Tests: el check-out MX usa ticket en la entrada y en el envío, los dos campos nuevos, el caso omitido sin ticket, y que Chile y las captaciones MX siguen igual. Corren también los tests que ya existen.
7. Desplegar `hubspot-inspection-intake` y `hubspot-update-inspection` y avisar para activar el flujo y probar con un ticket real.

## Detalles técnicos
- `_shared/intake-source.ts` `buildReferenceSpec`: una rama nueva antes de la de negocio, `isMxCheckout` → `{external_object_type:'ticket', external_object_type_id:'0-5'}`. Hoy esa rama lo manda a `deal`/`0-3`.
- `hubspot-update-inspection/property-map.ts`: `usesDealObject` deja afuera check_out+MX. Se agrega `resolveObjectKind(type, market)` → `'ticket' | 'deal' | 'lease_contract'`.
- `index.ts`: la búsqueda de la referencia por tipo usa `resolveObjectKind`, `deriveNumericId` acepta `hs_ticket_` y el PATCH va a `/crm/v3/objects/tickets/{id}`, igual que el resto de la función hoy.
- No hay columnas nuevas: los datos quedan en `property_snapshot_json`, que ya guarda todo el payload.
- La referencia por contrato que ya existe (Painal 67) no se toca: queda omitida y no se reescribe.
