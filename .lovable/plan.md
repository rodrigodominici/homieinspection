# Pasar a captación los check-outs de México mal tipificados

## Qué encontré
En HI hay 8 inspecciones de México con tipo «check-out». Todas fueron creadas desde HubSpot entre el 06/10 y el 05/11, están enviadas y vinculadas a un negocio de HubSpot:

| Dirección | Negocio HS | Creada |
|---|---|---|
| Av. Oaxaca 33, 601-B | 65265188144 | 06/10 |
| Av. Oaxaca 33, 602-A | 65265190215 | 06/10 |
| Av. Oaxaca 33, 601-A | 64247962919 | 06/10 |
| Circuito de los Parques 38, Int 1 | 65351452241 | 09/10 |
| Insurgente Pedro Moreno 216, T4 D 406 | 65106666374 | 09/10 |
| Periférico Sur 5550 T B, Int 90 | 65210859417 | 13/10 |
| Lago Cuitzeo 248, D 405 | 65097995267 | 30/10 |
| Torres del Toreo, Santiago 402 | 65839851779 | 05/11 |

## Qué haría
1. Cambiar el tipo de esas 8 inspecciones de «check-out» a «captación», sin tocar fotos, respuestas, cotizaciones ni informes.
2. Dejar anotado el cambio en el historial de cada inspección.
3. No reenviar nada a HubSpot.
4. Verificar que las 8 aparezcan como captación en las listas.

## Por qué antes de prender check-out MX
Con check-out MX activo, HI trataría estas 8 como check-outs reales: mandaría sus fechas a campos de check-out en HubSpot. Pasarlas a captación lo evita.

## Detalle técnico
- UPDATE `inspections.inspection_type = 'captacion'` para los 8 ids, más un registro por cada uno en `inspection_audit_log`.
- Las secciones ya generadas no cambian, así que la estructura del formulario queda como estaba (no se agrega la sección de fotos de comercialización).
