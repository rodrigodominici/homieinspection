# Cotizaciones adicionales independientes y contratistas externos

## Objetivo y alcance
Crear cotizaciones adicionales sobre inspecciones ya cotizadas —enviadas o aprobadas— sin reemplazar original, decisiones ni OT. Elegir otro contratista registrado o un externo sin cuenta en HI.

**Primera entrega:** captaciones y check-outs Chile, para ejecutivo/admin. México y check-in sin cambios.

**Decisiones propuestas:**
- Varias cotizaciones por inspección: «Adicional 1», «Adicional 2», con motivo, autor y fechas.
- Cada adicional contiene trabajos nuevos. Cambiar trabajos originales sigue usando la revisión de cotización existente.
- Requiere original publicada, no OT previa.
- Se pueden crear adicionales sobre una inspección finalizada, sin reabrirla automáticamente ni borrar fechas. El avance del adicional se muestra por separado.
- El externo no necesita usuario ni alta en el catálogo de contratistas. Homie registra y supervisa su ejecución. Un portal para que el externo opere directamente queda fuera de esta entrega.
- Si no repara Homie, cotizar/aprobar sin crear OT Homie.

## 1. Base existente y separación necesaria
**Se reutiliza:** historial publicado, precios al cliente y costos internos, decisiones por partidas, varias OT, evidencia, revisiones de trabajos existentes e informes/finiquitos versionados.

**Se agrega:** identidad propia del adicional, con versiones, partidas, descuentos, decisiones y OT vinculadas.

La publicación actual depende de la última versión de la inspección. Aislar adicionales para no desplazar la original, reiniciar decisiones ni mezclar partidas. Una nueva versión no equivale a otra cotización.

## 2. Pantallas del ejecutivo y administrador
Agregar **Cotizaciones adicionales** junto a la cotización y las OT actuales:
1. «Nueva cotización adicional», disponible con una original publicada.
2. Ingresar título y motivo; elegir proveedor registrado o externo. Se puede guardar sin proveedor y seleccionarlo antes de crear la OT.
3. Agregar partidas desde catálogo o manualmente: sección, detalle, cantidad, unidad, precio cliente, costo interno y pagador explícito —propietario o inquilino—.
4. Admitir «Por cotizar» con las reglas actuales: no suma, no se decide y no entra a una OT. No enviar un documento compuesto únicamente por partidas sin precio.
5. Mostrar subtotal, descuento propio, impuestos, total y margen interno de **ese adicional**. No heredar descuentos ni modificar la original.
6. Revisar, publicar, descargar el documento y copiar su enlace.
7. Consultar decisiones y asignar solo los trabajos aprobados de ese adicional.
8. Consultar proveedor, avance, evidencia y cierre de sus OT.

La lista muestra número, proveedor, importe, aprobación y ejecución. Conservar enviados; editar/descartar borradores. Reintentar sin perder datos ni duplicar.

## 3. Estados, publicación y aprobación
| Estado | Comportamiento |
|---|---|
| Borrador | Editable, sin enlace público activo ni OT |
| Enviada | Versión inmutable, pendiente de respuesta |
| Respondida | Aprobada, parcialmente aprobada, rechazada o con observaciones según sus partidas |
| Cancelada | Conserva documento y motivo; sin nuevas decisiones ni asignaciones |

Ejecución y aprobación separadas. Cancelar no elude trabajos asignados.

### Enlaces y decisiones
- Enlace propio por adicional y audiencia, sin reutilizar el token original.
- El propietario responde según el criterio vigente; el inquilino consulta únicamente su grupo e importes. No agregar un circuito nuevo de aprobación del inquilino.
- El documento público no muestra costos internos, margen ni datos privados del proveedor.
- Cada respuesta se vincula a **cotización + versión + partida**, con nombre, fecha y comentario.
- Solo partidas aprobadas, cotizadas y sin otra asignación activa entran a una OT.
- Respuestas repetidas no duplican decisiones. Un enlace anterior no responde una versión nueva.
- Antes de asignar trabajos, corregir un adicional enviado requiere publicar una nueva versión de ese adicional. Se conserva la anterior y no se trasladan decisiones automáticamente.
- Con OT creada, usar revisión ligada a esa cotización y esa OT. No modificar evidencia ni trabajos terminados.
- Aprobaciones excepcionales: permisos, motivo y auditoría vigentes; afectan solo al adicional.

## 4. Proveedores registrados y externos
### Registrado
Seleccionar una empresa activa del país de la inspección. Su cuenta ve únicamente sus OT con los límites actuales. Cambiar proveedor puede aplicar precios del catálogo al adicional nuevo, nunca recalcular trabajos originales.

### Externo
Ficha interna vinculada al adicional: nombre/empresa obligatorio, correo y teléfono opcionales. No crear perfiles, invitaciones ni permisos de acceso.

Capturar identidad al asignar. OT descargable para compartir fuera de HI, sin margen ni contactos privados de propietario/inquilino.

Homie registra avance y evidencia respetando validaciones de trabajos y llaves. Se distingue «registrado por Homie» de una firma/aceptación del proveedor; no fabricar una firma externa. Cierre con revisión de Homie, actor, fecha y evidencia.

Reasignar solo pendientes mediante el mecanismo controlado; preservar responsables y evidencia de terminados.

## 5. OT y cierre
- Cada OT queda asociada al adicional de origen; no incorpora partidas originales ni de otro adicional.
- Una sola asignación activa por partida. Si se reparte entre proveedores registrados, cada selección genera su propia OT.
- El proveedor elegido es la opción inicial; la contratación definitiva se captura en cada OT.
- Preservar estados, costos, firmas, fechas y evidencia de OT anteriores.
- Adaptar revisiones y consultas que toman «la primera OT» para seleccionar cotización y OT correctas.
- Cierre de inspecciones abiertas: contemplar trabajos Homie y aprobaciones pendientes. Borradores/rechazados/cancelados no bloquean.
- En inspecciones finalizadas, mostrar adicionales pendientes sin reabrir la inspección; cada adicional se cierra independientemente.
- Informes de ejecución, revisión final y finiquitos quedan vinculados a su OT, sin mezclar importes.

## 6. Permisos y auditoría
| Persona | Alcance |
|---|---|
| Ejecutivo asignado | Crear, publicar y gestionar adicionales de sus inspecciones y países habilitados |
| Administrador | Mismas operaciones dentro de su alcance vigente; intervenir con auditoría |
| Contratista registrado | Solo sus OT, sin información privada ni trabajos de otros proveedores |
| Proveedor externo | Sin acceso a HI en esta entrega |
| Propietario | Consultar/responder solo mediante el enlace autorizado del adicional |
| Inquilino | Consultar únicamente su documento y grupo de partidas |
| Otros roles internos | Sin nuevas facultades; mantener consulta y alcance vigentes |

Auditar creación, edición, publicación, respuesta, cancelación, asignación, proveedor y cierre con actor/fecha. Sin acceso adicional a otra propiedad o país.

## 7. Detalles técnicos
- Crear entidades para adicionales y fichas de externos; vincular partidas, versiones, descuentos, decisiones y OT mediante referencia opcional. Nulo conserva la original.
- Resolver versión vigente y token por adicional/audiencia; preservar snapshots existentes. Representar proveedor registrado o externo de forma excluyente en cada OT y capturar su identidad.
- Usar funciones transaccionales para guardar, publicar, responder, cancelar y asignar. Validar permisos, integridad, totales y concurrencia en el servidor.
- Nuevas tablas con GRANT explícitos y RLS; sin lectura anónima directa. Acceso público por funciones limitadas a token, propiedad, audiencia y versión. Firmar objetos privados tras autorizar el documento.
- Separar original/adicional en historial, PDF, elegibilidad, revisiones, resúmenes de contratistas, métricas y cierre; evitar dobles conteos.
- No cambiar contratos de HubSpot/Rent Manager ni reenviar hitos originales. Revisar sus disparadores de informes/OT para aislar adicionales. Sin avisos externos nuevos; el ejecutivo comparte el enlace/documento.

## 8. Implementación por etapas
1. **Base:** confirmar restricciones/funciones en Cloud; agregar entidades, vínculos, permisos e índices sin alterar documentos existentes.
2. **Operaciones:** borrador, publicación, versiones, respuesta, cancelación y asignación; pruebas transaccionales.
3. **Pantallas:** lista y edición para ejecutivo/admin, proveedores, importes y estados separados.
4. **Documento:** enlaces por adicional, aprobación, historial y PDF con precios capturados.
5. **OT:** gestión por Homie del externo, revisión, evidencia, informes/finiquito y cierre independiente.
6. **Regresiones:** original, México, HubSpot/Rent Manager y consultas que asumen una cotización.
7. **Entrega:** prueba con cuentas autorizadas, lectura al recargar y escritorio/móvil; actualizar Centro de ayuda y arquitectura. Desplegar Cloud y dejar la app lista para publicar.

## 9. Criterios de aceptación y pruebas
- Original de 100.000 y adicional de 20.000 conservan sus importes; no convertir la original en 120.000.
- Dos adicionales independientes: responder uno no modifica el otro ni la original.
- Probar original enviada sin OT, aprobada con OT y finalizada sin cambiar su cierre.
- Otro registrado o externo sin cuenta; original conserva proveedor, enlaces, respuestas, snapshots y evidencia.
- «Por cotizar»: total cero, sin decisión/OT; un precio cero cotizado sigue siendo elegible.
- Rechazadas/observadas no entran a OT; concurrencia/reintentos no duplican partidas, publicaciones ni decisiones.
- Aislamiento por rol/país/propiedad/proveedor/audiencia; documentos sin costos internos. Enlaces antiguos no responden versiones nuevas.
- Revisiones preservan trabajos terminados; original, México y eventos HubSpot/Rent Manager sin cambios.
- Flujo real con cuentas autorizadas: crear/publicar → responder → asignar → ejecutar (registrado o Homie por externo) → revisar/cerrar → releer historial y documentos.
