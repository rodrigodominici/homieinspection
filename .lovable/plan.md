# Enviar Ejecutivo y Receptor de captaciones Chile a HubSpot al asignarlos

## Qué encontré
- Los campos "Ejecutivo de Operación [CL]" y "Receptor Operaciones [CL]" sí viajan al negocio de Publicaciones (Chile), y HubSpot los acepta. Ejemplo del 14/12: Ventura Blanco Viel 1400 D 1012 quedó con ejecutivo y receptor cargados.
- El problema es el momento: hoy HI solo los manda acompañando otros dos avisos, la fecha de recolección de llaves y el envío del informe por el receptor. Asignar o cambiar al receptor o al ejecutivo, por sí solo, no manda nada.
- Por eso la captación creada el 14/12 (Briones Luco 0355 D 710) tiene receptor y ejecutivo asignados en HI y cero envíos a HubSpot: todavía no se cargó la fecha de llaves ni se envió el informe.
- El caso indicado, 1cf7dd19-2932-473a-8f39-1997f832fafe, no existe en HI como inspección ni tiene envíos registrados. Hay que confirmar de dónde sale ese identificador.

## Qué cambia
1. Nuevo aviso a HubSpot "asignación", solo para captaciones de Chile, que escribe únicamente los dos campos de responsable (los que se puedan resolver por correo).
2. Se dispara cuando:
   - se asigna o cambia receptor o ejecutivo desde la lista de inspecciones del administrador;
   - se asigna o cambia desde el detalle de la inspección;
   - la captación llega desde HubSpot ya con receptor o ejecutivo resueltos.
3. Los avisos actuales (fecha de llaves e informe enviado) siguen mandando ambos campos como hoy.
4. Si la persona no existe como usuario de HubSpot con ese correo, el envío queda registrado como omitido con el motivo, visible en el registro de envíos a HubSpot y reintentable.
5. Reenvío puntual para Briones Luco 0355 D 710 una vez publicado, sin esperar una captación nueva.
6. Actualizar el artículo del Centro de ayuda sobre qué se manda a HubSpot.

## Fuera de alcance
- Check-outs de Chile y México: sin cambios.
- Inspecciones de prueba: siguen sin enviar a HubSpot.

## Detalles técnicos
- `supabase/functions/hubspot-update-inspection/property-map.ts`: agregar acción `assignees`; `resolveHubSpotProperty` devuelve null para ella y el payload se arma solo con `resolveAssigneeProperties` (captación + CL; cualquier otro caso se omite con `property_not_defined`).
- `supabase/functions/hubspot-update-inspection/index.ts`: aceptar `assignees`, sin fecha; omitir con `assignee_owner_not_found` si no se resuelve ningún owner; mismo registro en `hubspot_sync_log`.
- `supabase/functions/retry-hubspot-sync`: permitir reintentar la acción nueva.
- `src/lib/hubspot-sync.ts`: `triggerAssigneesSync(inspectionId)`; llamarlo tras el update en `AdminInspections.tsx` (~línea 377) y `AdminInspectionDetail.tsx` (~línea 353) solo si cambió receptor o ejecutivo.
- `supabase/functions/hubspot-inspection-intake`: tras crear una captación CL con responsables, hacer el mismo PATCH del lado servidor (lógica compartida en `_shared/`).
- Tests: ampliar el test de `property-map` (captación CL → `receptor_operaciones` / `ejecutivo_de_operacion`; check-out y MX → nada para `assignees`).
- Verificación: llamar la función para Briones Luco y confirmar en `hubspot_sync_log` respuesta 200 con ambos campos.
