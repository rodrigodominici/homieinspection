# OT del contratista: misma vista que el ejecutivo, con su costo

## Qué pasa hoy (confirmado)

- En la OT del contratista cada partida muestra solo el título, el estado y la cantidad de fotos. No hay precio por partida.
- El único monto es un total general, «Monto aprobado (sin IVA)», calculado con el costo de contratista.
- La cantidad (el metraje) aparece recién al abrir cada reparación, en letra chica y gris.
- El ejecutivo ve la OT en tres bloques: 1. Informe de hallazgos, 2. Cotización aprobada (cantidad, unidad y monto por partida), 3. Informe final de ejecución.
- Las OT existentes tienen costo de contratista cargado en casi todas las partidas: 13 de 13 en Chile y 269 de 271 en México.

## Qué va a cambiar

La pantalla de la OT del contratista pasa a tener la misma estructura que la del ejecutivo, con los mismos tres bloques y en el mismo orden:

```text
[ Encabezado: dirección, estado, avance, mensaje de Homie, llaves ]
[ Aceptar / Rechazar el trabajo ]            (solo si está pendiente)

1. Informe de hallazgos
   Áreas con observación y fotos, como lo ve el ejecutivo

2. Cotización aprobada
   Partida                  Cantidad      Precio unit.     Subtotal
   Pintura muro living      24 m²         $ 4.500          $ 108.000
   Cambio de enchufe        2 un          $ 8.000          $ 16.000
                                          Total sin IVA    $ 124.000

3. Ejecución
   Cada partida con estado, cantidad, monto, fotos y garantía
   (se toca para registrar el avance, igual que hoy)

[ Trabajos adicionales propuestos ]
[ Enviar trabajo a revisión ]
```

Detalle de cada punto:

1. **Precio por partida.** En «Cotización aprobada» y en cada partida de «Ejecución» se muestra cantidad, unidad, precio unitario y subtotal. El precio es siempre el costo de contratista. El contratista no ve en ningún lado lo que se le cobra al propietario.
2. **Metraje legible.** La cantidad y la unidad pasan a tamaño normal y color principal, en la lista y al abrir la partida. Al abrir una partida se agregan también su precio unitario y su subtotal.
3. **Total.** Se mantiene «Total sin IVA» al pie de la cotización, con la misma cuenta de hoy.
4. **Partidas sin precio.** Si una partida está pendiente de cotización o no tiene costo cargado, dice «Por cotizar» o «Sin precio informado» en vez de mostrar cero, y no suma al total.
5. **Informe de hallazgos.** Queda dentro de la misma pantalla como primer bloque. Sigue mostrando la versión compartida con el propietario, sin precios ni datos de contacto.
6. **Lo que no cambia.** Aceptar o rechazar, registrar avance, fotos del antes y del después, garantías, proponer trabajos adicionales, llaves, firma y envío a revisión funcionan igual que hoy. El contratista sigue sin ver los botones propios del ejecutivo (aprobar, devolver, reasignar, liquidación).
7. **Celular.** El contratista trabaja desde el teléfono: los tres bloques se muestran uno debajo del otro y la tabla de cotización se acomoda en dos líneas por partida para que no quede apretada.

## Pruebas

- Prueba automática del cálculo: subtotal por partida y total con el costo de contratista; las partidas por cotizar o sin costo no suman.
- Prueba en pantalla con una OT ficticia marcada como prueba, entrando como contratista, en tamaño de celular y de escritorio: se ven los tres bloques, cantidad y precio por partida, y el total.
- Comprobación de que el precio al propietario no aparece en ninguna parte de la pantalla del contratista.
- Borrado de los datos ficticios al terminar.

## Detalles técnicos

- `src/pages/contractor/ContractorWorkOrderDetail.tsx`: reorganizar en los tres bloques (acordeón como en `WorkOrderPanel.tsx`), con «Ejecución» abierto por defecto, o «Cotización aprobada» mientras la OT está pendiente de aceptación.
- Nuevo componente compartido para la fila de cotización (título, cantidad + unidad, precio unitario, subtotal) usando `MoneyDisplay`; lo usa la pantalla del contratista con `contractor_unit_price`. La vista del ejecutivo no se modifica.
- Función pura para subtotal y total del contratista (por ejemplo en `src/modules/work-orders/`), con su test en `src/test/`.
- `ContractorItemDetail.tsx`: cantidad en tamaño normal más precio unitario y subtotal.
- `ContractorFindingsReport.tsx`: extraer el contenido a un componente reutilizable para mostrarlo dentro del bloque 1; la ruta actual `/contratista/orden/:id/informe` sigue funcionando.
- `fetchContractorWorkOrder` ya trae `quantity`, `unit`, `contractor_unit_price` e `is_pending_quote`; no hace falta migración.

## Ideas opcionales (no incluidas)

- Hoy el permiso de lectura del contratista sobre las partidas es por fila, no por columna: la pantalla solo pide su costo, pero el precio al propietario no está bloqueado a nivel de base para un contratista con conocimientos técnicos. Se puede cerrar con una lectura dedicada que no devuelva ese dato.
- Mostrar el total con IVA además del total sin IVA.
