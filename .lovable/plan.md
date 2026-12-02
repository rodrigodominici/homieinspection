# Cotización adicional con contratista externo

Elección por defecto (sin respuesta del equipo): una cotización adicional es una cotización nueva e independiente sobre la misma propiedad, con sus propias partidas, su propio envío y su propia aprobación del propietario. No reemplaza ni modifica la cotización original ni sus versiones. Cada cotización puede asignarse a un contratista de HI o a uno externo sin cuenta.

## Qué va a ver el ejecutivo
1. En una propiedad ya cotizada (enviada o aprobada), un botón «Nueva cotización adicional».
2. Una lista de cotizaciones de la propiedad: «Cotización 1 (original)», «Cotización 2», etc., cada una con su estado (borrador, enviada, aprobada).
3. Dentro de la cotización adicional: agregar partidas del catálogo o libres, precios y quién paga, igual que hoy.
4. Al asignar la orden de trabajo: elegir un contratista de HI o «Contratista externo» (nombre, empresa, teléfono, correo).
5. Para el externo: la orden se gestiona desde HI por el ejecutivo (sube las fotos del después y marca avance), y se puede descargar un PDF de la orden para enviárselo.

## Qué va a ver el propietario
- Recibe el enlace de la cotización adicional por separado y la aprueba o rechaza sin afectar la original.
- El informe muestra cada cotización por separado.

## Fuera de alcance
- Darle acceso a la app al contratista externo (sin cuenta, sin enlace propio).
- Unir varias cotizaciones en una sola.

## Detalles técnicos
- Tabla nueva `quotations` (id, inspection_id, sequence, label, status, created_by); la cotización actual pasa a ser la secuencia 1 mediante migración de datos sin tocar los registros existentes.
- Partidas, versiones publicadas (`inspection_report_versions`) y decisiones del propietario agregan `quotation_id`; `publish_quotation_version` recibe la cotización y numera versiones por cotización.
- Tabla `external_contractors` (nombre, empresa, contacto, mercado); `work_orders` agrega `external_contractor_id` con un check: contratista de HI o externo, nunca ambos.
- RLS: ejecutivos y admin gestionan cotizaciones y externos; las órdenes externas las opera el ejecutivo.
- Totales, impuestos, partidas pendientes y elegibilidad para OT se calculan por cotización.
- Tests: crear la adicional no altera la original; la aprobación de una no afecta la otra; una OT no puede tener ambos tipos de contratista.
