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

## Por qué pasó
No vinieron de HubSpot. Las 8 las cargó a mano un administrador (Hector Policarpo) con la carga manual de HI, entre el 06/10 y el 05/11, y en todas eligió el tipo «check-out». Seguramente fue porque en esas fechas las captaciones de México todavía no llegaban solas desde HubSpot. Hoy sí llegan solas y con el tipo correcto.

## Mensaje para Sofi (se entrega al terminar)
Sofi, encontramos 8 inspecciones de México que en HI figuraban como check-out pero eran captaciones. No vinieron de HubSpot: un administrador las cargó a mano entre el 06/10 y el 05/11 y en todas eligió el tipo «check-out». Ya las pasamos a captación sin tocar fotos, respuestas ni informes, y el cambio quedó anotado en el historial de cada una.
Les pido que tengan cuidado con estos casos: si alguna vez hay que crear una inspección a mano, revisen bien el tipo antes de guardarla. Una captación cargada como check-out haría que, con el check-out de México activo, HI mande fechas a los campos de check-out en HubSpot. Ahora que las captaciones llegan solas desde HubSpot, la carga manual debería ser la excepción.
