# Centro de ayuda interno de HI

Una página de soporte dentro de HI, con buscador, que explica cómo funciona todo: qué llega desde HubSpot, qué devuelve HI, por qué estados pasa cada inspección y cómo se asignan.

## Qué van a ver los equipos

- Nueva sección **«Ayuda»** en el menú, visible para todos los usuarios internos (admin, ejecutivo, receptor/PA, comercial, contratista, hunter).
- Arriba, un **buscador**: escribiendo «fecha de llaves», «Rent Manager» o «cierre forzado» aparecen los artículos que lo mencionan, con la palabra resaltada.
- Filtros rápidos por **país (CL / MX)** y por **tipo (check-in, check-out, captación)**.
- Artículos agrupados por tema, cada uno con un enlace propio para compartir por Slack.

## Temas que cubre

1. **Qué crea una inspección en HI (HubSpot → HI)**
   - Lo que HI recibe y guarda hoy por país y tipo (negocio o contrato, datos de propiedad, receptor, ejecutivo, asesor de mantenimiento, fechas).
   - Las condiciones de los flujos de HubSpot: intento leerlas yo desde HubSpot; si no tengo acceso, queda el artículo con lo que hace HI y un espacio «Condición en HubSpot: pendiente» hasta que me pases los flujos.
2. **Qué devuelve HI a HubSpot (HI → HubSpot)**: una tabla por país y tipo con el momento (agendar, coordinar llaves, enviar informe, publicar, cerrar), el campo de HubSpot y el valor. Incluye lo que hoy queda omitido a propósito (ej. captación MX sin campo definido).
3. **Estados de cada inspección**: diagrama de las 4 etapas (inspección → revisión → presupuesto → compartir), los estados de la orden de trabajo y de la respuesta del propietario, y qué los mueve.
4. **Asignación**: cómo se elige receptor, ejecutivo, contratista y Customer Success; qué pasa si HubSpot no manda el PA; quién puede reasignar.
5. **Roles y permisos**: una ficha por rol (admin, ejecutivo, receptor/PA, comercial, contratista, hunter) con qué ve, qué puede hacer y qué no, en qué países, cómo se le asignan inspecciones u órdenes, y cómo se da de alta (registro, aprobación del admin, asignación de rol y país).
6. **Diferencias Chile / México**: aprobación por Homie en MX, cierre forzado, captaciones y fotos de comercialización.
7. **Rent Manager**: qué avisos salen y cuándo, inspecciones de prueba.
8. **Avisos y notificaciones**: Slack, correo, WhatsApp; qué no se envía en pruebas.
9. **Glosario**: términos de HI (OT, captación, partida, pendiente de cotizar, informe publicado, etc.).
10. **Preguntas frecuentes de soporte**: «no veo mi check-in», «la fecha no llegó a HubSpot», «una captación quedó como check-out», con qué revisar primero.

- Una tabla resumen «quién hace qué» (roles × acciones) para buscar rápido.

## Cómo se arma el contenido

El contenido sale del funcionamiento real de HI (lo reviso en el código y las reglas actuales) y no de memoria. Lo que no pueda confirmar queda marcado como «a confirmar».

## Detalles técnicos

- Ruta `/ayuda` y `/ayuda/:slug` protegidas para todos los roles internos; ítem en cada layout/navbar.
- Contenido en un archivo de datos tipado (`src/content/help/*.ts`: slug, título, tags, país, tipo, cuerpo en markdown simple). Sin tablas nuevas: es documentación versionada con el código.
- Búsqueda en el navegador (normalizando acentos), sin servicios externos.
- Tablas de campos HubSpot generadas a partir de `property-map.ts` cuando sea posible, para que no se desactualicen.
- Lectura de flujos de HubSpot vía la conexión existente (API de automatización); si falla por permisos, se deja pendiente.
- Test pequeño del buscador (acentos y coincidencias).
