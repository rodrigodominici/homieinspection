# Especificación para Agus: Rent Manager → check-in Chile

Los cambios de cotización adicional y contratistas quedan en pausa. Este plan solo genera un documento para Agus. No cambia la app.

## Entregable
Un documento Word (`especificacion-rent-manager-checkin-cl.docx`) en Archivos, en español, con estas secciones:

1. **Contexto.** Rent Manager ya tiene una integración con HI para captaciones en Chile. Usa la misma entrada y la misma clave que HubSpot, pero con su propia clave. El check-in va a seguir el mismo camino.
2. **Cómo enviar hoy (captación, ya en uso).** Endpoint de entrada de HI, `POST` con encabezado `x-webhook-secret` (clave propia de Rent Manager) y un sobre JSON:
   - `source: "rent_manager"`, `event_type`, `payload_version`, `external_object_id` (id de Rent Manager), `external_event_id` (opcional, para no duplicar).
   - `data`: `property_id`, `market: "CL"`, `inspection_type`, dirección, `unit_number`, `fecha_tentativa_recepcion` (AAAA-MM-DD, pasa a ser la fecha agendada), `inspector_email` / `executive_email`, `rm_inspection_id`.
3. **Qué cambia para el check-in.** Se usa el mismo sobre con `inspection_type: "check_in"` y `market: "CL"`. En check-in no hay ejecutivo y el receptor es el property advisor del correo enviado. Ejemplo JSON completo.
4. **Pruebas.** Cuando la inspección es de prueba, Rent Manager manda `es_prueba: true` (dentro de `data` o en la raíz). HI la marca como prueba: no avisa por Slack, no manda correos ni actualiza HubSpot, la deja fuera de métricas y listas, y un admin la puede borrar por completo. Si no se envía el campo, la inspección es real.
5. **Respuestas de HI.** Muestra qué devuelve HI cuando sale bien, cuando el payload no es válido (400 con el campo que falta), cuando la clave es incorrecta (401) y cuando el envío está duplicado. También explica que Rent Manager puede reintentar con el mismo `external_event_id`.
6. **Pendiente de definir (lado HI).** Hoy HI guarda la referencia de Rent Manager siempre como captación, y los avisos de vuelta a Rent Manager (fotos y disponibilidad) son solo de captación. Para el check-in hay que definir qué devuelve HI a Rent Manager, por ejemplo informe publicado o fecha de entrega, y lo ajustamos en HI.
7. **Preguntas para Agus.** ¿Qué id va en `external_object_id` para un check-in? ¿Se manda el correo del property advisor? ¿Se pueden reagendar o cancelar check-ins desde Rent Manager?

## Detalles técnicos
- Fuente verificada: `supabase/functions/hubspot-inspection-intake/index.ts` (validación del sobre y del secreto) y `_shared/intake-source.ts` (`fecha_tentativa_recepcion`, la referencia fija `captacion`, la asignación del receptor de check-in al property advisor). La función `readTestFlag` está en `_shared/test-inspection.ts`.
- La URL del endpoint se pone como la URL pública de la función, sin ids internos.
- El documento se genera con python-docx y se revisa antes de entregarlo.
