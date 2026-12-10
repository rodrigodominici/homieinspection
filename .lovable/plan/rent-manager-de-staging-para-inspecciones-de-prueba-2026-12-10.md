# Rent Manager de staging para inspecciones de prueba

## Lo que ya existe (verificado)
- Todos los eventos pedidos ya se generan hoy en `rent_manager_outbox`: status_changed, rescheduled, keys_collection_scheduled, keys_updated, availability_updated, commercial_photos_ready, submitted, report_published, owner_feedback, work_order_updated, final_photos_ready, finalized.
- La inspección 40b70dab (Irarrázaval 3400 D 501, Ñuñoa) es de prueba, captación CL, en "pendiente de asignación", con referencia activa a Rent Manager (inm-5, insp-130) y sin eventos todavía.
- El modo simulado actual nunca sale de HI; no se toca.

## 1. Envío separado para inspecciones de prueba
- Se piden dos claves nuevas con el formulario seguro: `RENT_MANAGER_TEST_WEBHOOK_URL` y `RENT_MANAGER_TEST_WEBHOOK_SECRET` (las cargás vos).
- Al enviar cada evento, el despachador mira `is_test` de la inspección:
  - prueba → URL y clave de staging;
  - real → URL y clave actuales, sin cambios.
- Si falta la configuración del destino que corresponde, el evento queda pendiente con error claro; nunca cae al otro destino.
- Se mantiene el formato actual: `inspection_id` = rm_inspection_id, `external_object_id` = property_id (inm-5), `event_id` único. Fotos y links siguen saliendo del storage y del dominio de HI.

## 2. Panel "Simular avance (prueba)"
Solo admins, solo visible en inspecciones con `is_test = true`. Cada botón hace el cambio real usando las mismas funciones que la app, dispara el envío y muestra al lado: enviado / error, código HTTP y respuesta de Rent Manager (último evento de ese tipo).
- a. Asignar receptor y ejecutivo (elegidos de listas).
- b. Agendar / reprogramar visita con fecha.
- c. Coordinar llaves (fecha) y luego actualizar estado de llaves.
- d. Fecha "disponible desde".
- e. Fotos comerciales de muestra: sube 10 imágenes de muestra (mismo mínimo que las reales; tu pedido decía 4, pero se mantiene la regla de 10) a la sección de comercialización y la marca completa.
- f. Enviar inspección y publicar reporte.
- g. Respuesta del propietario (acepta todo).
- h. Orden de trabajo, fotos finales de muestra y cierre.
- Si un paso necesita uno anterior, el botón queda deshabilitado con el motivo.

## 3. Avisos
Las inspecciones de prueba ya no mandan Slack, correo ni HubSpot. Se revisa que WhatsApp y correo al propietario/arrendatario también queden bloqueados en los pasos del panel.

## Fuera de alcance
Ningún cambio en inspecciones reales ni borrado de datos.

## Detalles técnicos
- `rent-manager-dispatch`: resolver destino por fila (join a `inspections.is_test`), tests de que prueba→staging y real→producción, sin fallback cruzado.
- Panel nuevo en la vista admin de la inspección; acciones vía RPC existentes (`rm_save_visit_availability`, `rm_reschedule_inspection`, `publish_quotation_version`, `submit_owner_feedback`, `assign_work_order`, `finalize_inspection`, etc.) y una RPC admin-only `rm_test_seed_photos` restringida a `is_test`.
- AGENTS.md: regla de destino por `is_test`.
