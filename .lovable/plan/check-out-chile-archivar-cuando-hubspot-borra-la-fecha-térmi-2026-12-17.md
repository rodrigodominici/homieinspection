# Check-out Chile: archivar cuando HubSpot borra la Fecha Término Real

## Respuestas a lo que pediste confirmar

**¿"archived" ya existe como estado?** No. Los estados válidos hoy son diez: pending, pending_assignment, assigned, in_progress, submitted, in_review, needs_changes, approved, published y sent. La base rechaza cualquier otro. "archived" solo aparece mencionado en el filtro de la agenda, sin uso real. Tampoco existe hoy una forma de archivar a mano. Hay que crearlo.

**Estados "sin empezar".** "scheduled" tampoco existe como estado en HI. Los check-outs de Chile sin empezar hoy están en pending_assignment (5) y assigned (14). Voy a tratar como sin empezar: pending, pending_assignment y assigned.

**Notificaciones y visitas ya agendadas.**
- HI no tiene recordatorios ni avisos programados de visitas: no hay nada automático que cancelar. Los avisos de Slack salen solo cuando el receptor envía el informe o el propietario responde.
- La coordinación con el arrendatario se hace por WhatsApp desde el teléfono del receptor, fuera de HI: eso hay que avisarlo a mano.
- Al archivar, la fecha de visita y la fecha de llaves quedan guardadas como registro, pero el check-out sale de la agenda del administrador, del ejecutivo y del receptor.
- Al reactivar, se borran la fecha de visita y la fecha/hora de llaves para que vuelva a aparecer en "Por coordinar". Receptor y ejecutivo asignados se mantienen.
- La fecha de recolección de llaves que HI ya había escrito en el contrato de HubSpot no se toca (ver "Para decidir").

## Qué cambia

1. **Aviso explícito de fecha borrada.** La función acepta `{ "action": "clear_date", "external_object_id": "hs_contrato_<id>", "property_id": "...", "market": "CL" }`. Sin esa acción, una fecha vacía sigue devolviendo el error actual. `clear_date` exige `external_object_id` y solo se procesa para Chile; con otro país responde omitido sin tocar nada.

2. **Búsqueda por contrato.** En `clear_date` el check-out se busca por la referencia al contrato guardada en HI, nunca solo por inmueble. Si el contrato no tiene check-out en HI, se registra como omitido.

3. **Sin empezar → archivado.** Pasa a estado "Archivado" guardando estado anterior, fecha y hora, motivo "Arrendatario desistió: FTR eliminada en HubSpot" y origen HubSpot. No se elimina nada. Sale de agenda, pendientes de asignación, listados activos, cola del ejecutivo y pantallas del receptor. El administrador lo consulta con un filtro "Archivadas".

4. **Empezado o terminado → aviso.** No se archiva. Queda una marca en el check-out con la fecha en que HubSpot borró la FTR. El administrador ve un cartel en el detalle y una etiqueta en el listado, con botón "Marcar como revisado".

5. **Fecha nueva → reactivación.** Si llega una fecha para ese contrato y su check-out está archivado por este motivo, vuelve al estado anterior con la fecha nueva, sin crear otro. Se limpian visita y llaves, y queda anotado que la coordinación anterior quedó sin efecto.

6. **No reactivar otros archivados.** Solo se reactiva si el origen del archivado es este aviso de HubSpot. Cualquier otro archivado se deja como está y se registra como omitido.

7. **Registro e idempotencia.** Cada caso queda en `inspection_source_events` con su resultado: archivado, aviso al administrador, reactivado, sin cambios u omitido. Repetir `clear_date` sobre un check-out ya archivado, o ya marcado con aviso, no cambia nada.

8. **Receptor con el check-out abierto.** Si el receptor lo tenía abierto o guardado sin conexión, HI no deja que un archivado pase solo a "en curso" ni acepta su envío.

9. **Centro de ayuda y Claude.** Artículo de HubSpot → HI actualizado, y las consultas de Claude muestran "Archivado" con su motivo.

## Ajustes acordados
- **Pendientes de asignación:** hoy la actualización normal de fecha ignora los check-outs en "pendiente de asignación". Se corrige: también reciben el cambio de fecha.
- **Reactivación con la misma fecha:** un archivado por este motivo se reactiva aunque la fecha nueva sea igual a la anterior; la comprobación de "fecha sin cambios" va después.
- **Cerrar el aviso:** cuando llega una fecha nueva, el aviso se cierra buscando por contrato y en cualquier estado. En enviados, en revisión, con cambios pedidos, aprobados, publicados y finalizados solo se cierra el aviso; la fecha del check-out no cambia. En los estados donde hoy se permite, además se actualiza la fecha.
- **Reabrir el aviso:** solo si entre los dos borrados llegó una fecha. Si HubSpot repite el borrado sin fecha en el medio, no cambia nada, aunque el administrador ya lo haya marcado como revisado.
- **Ciclo repetible:** archivar → reactivar → archivar de nuevo funciona las veces que haga falta, y cada vuelta queda registrada.
- **Archivado que no corresponde reactivar:** si el contrato tiene un check-out archivado por otro motivo, se registra como omitido y termina ahí. No se sigue buscando por inmueble.

## Decisiones
- El flujo de HubSpot lo configuran ustedes: al terminar entrego dirección, cuerpo exacto y respuestas posibles.
- La fecha de llaves en HubSpot no se borra.
- El ejecutivo no ve los archivados; solo el administrador.

## Fuera de alcance
- Captación, check-in y México: sin cambios.
- No se agrega archivado manual.
- No se procesa ningún contrato real.

## Pruebas
Con check-outs ficticios de Chile marcados como prueba, llamando a la función real:
1. Fecha vacía sin acción → sigue dando error.
2. `clear_date` sobre uno asignado → archivado, con estado anterior, fecha y motivo; no aparece en agenda ni listados activos; sí en "Archivadas".
3. Mismo aviso repetido → sin cambios, registrado como repetido.
4. Dos check-outs del mismo inmueble con contratos distintos → solo se archiva el del contrato indicado.
5. `clear_date` sobre uno en curso y otro publicado → no se archivan; cartel visible para el administrador.
6. Fecha nueva sobre el archivado → mismo check-out reactivado, fecha nueva, visita y llaves vacías, sin duplicado.
7. Fecha nueva sobre uno archivado con otro origen → no se reactiva.
8. `clear_date` para México, captación y check-in → omitido, sin cambios.
9. Receptor con el check-out archivado → no lo ve y no puede escribir ni enviarlo.
10. Check-out en pendiente de asignación → recibe el cambio de fecha normal.
11. Archivado + fecha nueva igual a la anterior → se reactiva igual.
12. Publicado con aviso + fecha nueva → aviso cerrado (encontrado por contrato), fecha del check-out sin cambios. En curso con aviso + fecha nueva → aviso cerrado y fecha actualizada.
12b. Aviso marcado como revisado + borrado repetido sin fecha en el medio → sin cambios, sigue revisado. Con una fecha en el medio → el aviso aparece de nuevo.
13. Archivar → reactivar → archivar de nuevo → funciona y queda registrado cada paso.
14. Contrato con archivado de otro origen + otro check-out activo del mismo inmueble → omitido, el otro no cambia.
15. Los ficticios van marcados como prueba: compruebo que no haya ningún envío a HubSpot ni aviso de Slack asociado, y borro solo lo que creé.
16. Pruebas automáticas de las reglas (qué estados se archivan, cuándo se reactiva) y verificación en pantalla como administrador, ejecutivo y receptor.

Al terminar entrego el resultado de cada prueba, las funciones desplegadas, y la dirección, el cuerpo exacto y las respuestas posibles para configurar HubSpot.

## Detalles técnicos
- Migración: agregar `archived` al CHECK de `inspections.status`; columnas `archived_at`, `archived_reason`, `archived_source` (`hubspot_ftr_cleared`), `archived_previous_status`, `ftr_cleared_at`, `ftr_cleared_reviewed_at`, `ftr_cleared_reviewed_by`.
- Dos funciones de base transaccionales con bloqueo de fila, solo para service_role: `archive_checkout_ftr_cleared(p_inspection_id)` y `reactivate_checkout_ftr(p_inspection_id, p_date)`. Devuelven el resultado (`archived`, `flagged`, `already_archived`, `already_flagged`, `reactivated`, `not_eligible`). RPC `ack_ftr_cleared(p_id)` solo admin.
- `hubspot-checkout-date-sync/index.ts`: validar con Zod; rama `clear_date`; resolver inspección por `inspection_external_references` (provider hubspot, tipo lease_contract, id con y sin prefijo `hs_contrato_`, porque hay 13 referencias antiguas sin prefijo) restringida a `check_out` + `CL`; en la rama de fecha, si viene `external_object_id` y hay un archivado con `archived_source = 'hubspot_ftr_cleared'`, reactivar antes de la búsqueda actual por `property_id`. `UPDATABLE_STATUSES` suma `pending_assignment`. Orden de la rama de fecha: (1) archivado por HubSpot → reactivar sin mirar `date_unchanged`; (2) archivado de otro origen → omitido y fin; (3) búsqueda actual; antes de (3), si hay `external_object_id`, limpiar `ftr_cleared_at` y `ftr_cleared_reviewed_*` en el check-out de ese contrato en cualquier estado, sin tocar su fecha fuera de `UPDATABLE_STATUSES`. `clear_date` con `ftr_cleared_at` ya fijado no cambia nada; solo con `ftr_cleared_at` nulo lo fija y borra `ftr_cleared_reviewed_*`. Eventos nuevos: `checkout_date_cleared` y `checkout_reactivated`.
- Reglas puras en `_shared/checkout-ftr.ts` (estados sin empezar, decisión archivar/avisar/reactivar) con test en `src/test`.
- Front: `status-registry.ts` (etiqueta y color), `inspection-buckets.ts`, `inspection-combined-status.ts`, `inspector-operational.ts`, `inspection-status-guard.ts` (nunca auto-transicionar desde `archived`), `inspection-stalled.ts`, `AdminInspections.tsx` (excluir por defecto + filtro), `AdminInspectionDetail.tsx` (cartel de archivado y cartel de FTR borrada), `ExecutiveReviewQueue.tsx`, pantallas del receptor, agendas (ya excluyen `archived`), métricas del panel.
- Políticas: receptor y ejecutivo no leen ni actualizan inspecciones `archived`; la cola sin conexión descarta escrituras rechazadas con mensaje claro.
- `src/lib/mcp/tools/*` y `src/content/help/articles.ts`: estado y motivo.
- `AGENTS.md`: una regla sobre el archivado por FTR borrada.
