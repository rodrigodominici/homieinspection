# Asignar a Gricel Garcia los check-ins de Bustamante 708 y Carvajal 1106

## Qué encontramos
Los dos check-ins existen en HI (Chile, creados el 09/12, agendados para el 12/12), pero ninguno está asignado a Gricel, por eso no le aparecen:
- Avenida General Bustamante 136, D 708, Providencia: asignado a Yasna Gonzalez.
- Carvajal 0330, D 1106, La Cisterna: sin receptor asignado (pendiente de asignación).

Gricel tiene su cuenta activa y aprobada como Property Advisor en Chile.

## Qué se hace
1. Asignar a Gricel Garcia como receptora de los dos check-ins.
2. Dejar registrado el cambio en el historial de cada inspección.
3. Confirmar que ahora aparecen en la agenda de Gricel.

No se cambia la app, solo la asignación de estas dos inspecciones.

## Detalles técnicos
- inspections 16e7a1b4-ea6f-4bcd-a131-a3cce6d471ae (status assigned) y 717e3afb-4531-41c6-b35e-2c05a2b1070f (status pending_assignment → assigned): inspector_id = a294839b-b315-46c3-8f3d-3c5156cdc91b.
- Insertar fila en inspection_audit_log por cada una.
