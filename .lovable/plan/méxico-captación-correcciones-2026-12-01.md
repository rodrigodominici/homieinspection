# México — Captación: correcciones

## Estado revisado

| Punto | Qué encontré | Acción |
|---|---|---|
| Fecha de recepción de form al enviar | Hoy HI escribe la fecha de creación (solo si está vacía). Al enviar, intenta escribir `fecha_de_recepcion_del_checkout`, que no existe en negocios MX, y falla (28 envíos con error). | Corregir (ver 1) |
| Llaves → fecha_de_visita_tecnica | Funciona, envíos exitosos. | Solo validación de Mtto |
| Negocio 68191320390 | Sí llegó a HI el 20/11 y se creó la captación (hoy publicada). No sale en los filtros porque en HubSpot no tiene fecha de término real: es un dato faltante en HubSpot, no un error de HI. | Ver 3 |
| Ejecutivo no puede forzar cierre | El cierre forzado solo está habilitado para Administración, en la pantalla y en la validación. | Corregir (ver 2) |
| Admin: dos pasos para forzar | El botón primero intenta cerrar normal, muestra el error y recién ahí pide la nota. | Corregir (ver 2) |

## 1. Fecha de recepción de form (captación MX)
- Al enviar el receptor, HI escribe la fecha de envío en «Fecha de recepción de form» del negocio, en lugar del campo inexistente.
- Al crearse la captación, se mantiene la fecha de creación solo si el campo está vacío; el envío del receptor la reemplaza. (Si preferís que nunca se reemplace, decímelo antes de aprobar.)
- Reenviar las 28 captaciones MX que fallaron.

## 2. Cierre forzado en México
- Ejecutivo y Administración pueden forzar el cierre de inspecciones MX con OT abierta; el ejecutivo solo en las suyas o sin ejecutivo asignado (misma regla que hoy para finalizar).
- La ventana «Finalizar inspección» detecta antes de abrir si la OT está pendiente: muestra el aviso, el campo «Motivo del cierre forzado (obligatorio)» y el botón «Forzar cierre» desde el principio. Se escribe la nota y se cierra en un solo paso.
- Queda registrado en el historial quién forzó y el motivo.

## 3. Captaciones sin fecha de término real
- No requiere cambio en HI. Recomendación: que el workflow de HubSpot exija esa fecha antes de disparar, o completarla en el negocio 68191320390.

## Detalles técnicos
- `hubspot-update-inspection/property-map.ts`: `checkout_received` para captación MX → `fecha_de_recepcion_de_form`; actualizar `src/test/hubspot-key-date.test.ts` y la referencia en `AdminIntegrationHubSpot.tsx`.
- Migración: `finalize_inspection` permite `p_force` a `executive` con la misma verificación de `executive_id`; sigue exigiendo `force_note_required` y mercado MX.
- `FinalizeInspectionButton.tsx`: al abrir, consultar OT abiertas (estado ≠ approved) y activar `forceMode` si es MX y rol admin/executive; eliminar el reintento tras `work_not_done`.
- Test de la regla de propiedad MX.
