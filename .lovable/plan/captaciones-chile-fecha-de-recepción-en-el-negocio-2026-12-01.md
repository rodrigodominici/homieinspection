# Captaciones Chile: fecha de recepción en el negocio

## Cambio
- `resolveHubSpotProperty`: `checkout_received` + `captacion` + `CL` → `fecha_de_recepcion_del_checkout_cl`. Los demás casos no cambian.
- Test nuevo en `src/test/hubspot-key-date.test.ts` para ese caso.
- Admin → Integraciones → HubSpot: la fila de la fecha de recepción de captaciones muestra `fecha_de_recepcion_del_checkout_cl` (CL) · `fecha_de_recepcion_de_form` (MX).
- Desplegar `hubspot-update-inspection`.

## Reintentos (después del despliegue)
1. Reenviar las 9 captaciones con `hubspot_patch_failed_400`.
2. Omitidos: son 53 registros de 51 captaciones. Hoy 50 ya tienen su negocio vinculado; se reenvían solo esas 50. Se informa la que sigue sin negocio (inspección, dirección y fecha).
3. Informar cuántas quedaron correctas en total, contando el resultado del registro.
