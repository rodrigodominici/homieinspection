# Chile — Captación: Ejecutivo de Operación y Receptor a HubSpot

## Qué encontré
- En el negocio (pipeline Publicaciones Chile) existen los dos campos, y ambos son de tipo "propietario de HubSpot":
  - «Ejecutivo de Operación [CL]» → `ejecutivo_de_operacion`
  - «Receptor Operaciones [CL]» → `receptor_operaciones`
- Hoy HI ya manda receptor y ejecutivo, pero solo en check-outs de Chile (al contrato). En captaciones no manda nada.

## Qué cambia
- Cada vez que HI actualiza una captación de Chile en HubSpot (al guardar la fecha de recolección de llaves o al enviar el receptor), también completa en el negocio:
  - Receptor Operaciones [CL] = receptor asignado en HI
  - Ejecutivo de Operación [CL] = ejecutivo asignado en HI
- La persona se busca en HubSpot por el correo de su usuario en HI. Si no tiene usuario en HubSpot con ese correo, ese campo no se toca, para no borrar ni poner a alguien equivocado.
- Si cambian el receptor o el ejecutivo en HI, la próxima actualización deja en HubSpot a la persona nueva.
- Check-outs, check-ins y México siguen igual.

## Captaciones ya existentes
- Completar una sola vez las captaciones de Chile que ya tienen referencia al negocio, con su receptor y ejecutivo actuales en HI.

## Detalles técnicos
- `property-map.ts`: `resolveAssigneeProperties` devuelve `receptor_operaciones` / `ejecutivo_de_operacion` para `captacion` + `CL`; check-out CL mantiene `receptor` / `ejecutivo_de_operaciones`.
- `index.ts`: `loadAssigneeProperties` deja de limitarse a check-out CL y delega la elección en el resolver.
- Tests en `src/test/hubspot-key-date.test.ts` para las dos reglas (captación CL y check-out CL sin cambios).
- Backfill: invocar `hubspot-update-inspection` con `key_collection_date` para las captaciones CL que tienen fecha de llaves.
