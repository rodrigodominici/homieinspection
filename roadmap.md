# Tasks
- [x] Fix executive review repair panel staying attached to the previous section and hiding Otros Generales' add action; reproduced missing button, verified authenticated creation/readback in correct section, restored test data; 5 tests passed, build OK. Not published.
- [x] Fix stale HTML navigation precedence, bounded chunk recovery, targeted shell cleanup and automatic translation opt-out; 7 tests passed, authenticated property/comparison and previously failing inspection opened without errors or forced refresh. Not published; Yaniree/Claude reproduction remains to confirm on their devices.
- [x] Removed inspection-progress simulator panel/client helper/three tests and rm_simulate_step through migration 0030; absence verified in hosted DB and source, visit/availability RPCs retained, 27 regression tests passed. No publication or dispatcher deployment.
- [x] Final-photo delivery now refreshes the complete current gallery in stable order and preserves data.fotos links; 27 tests passed, including three persisted photos and three notifications in a rolled-back transaction without external delivery. Await user confirmation before publication/deployment.
- [x] Confirmed all_test purge selects only is_test inspections and removes their referenced inspection-photos and inspection-reports files after atomic row deletion; no destructive test or unrelated change performed.
- [x] Activate production Rent Manager enqueue dispatch and bounded minute retries: 37 tests passed; CL RM origin accepted, HubSpot/MX/check-out excluded; empty destination kept attempts=0. Production enqueue callback and minute callback at 2026-11-11 01:21 UTC returned 200. Disposable test removed and queue drained; full intake URL supplied.
- [x] Verify production activation state and fix RM internal/owner URLs: 22 unit tests pass; real simulated published report has distinct canonical-domain URLs and unchanged real delivery. rm_sync_dispatch_schedule is absent from draft database and migration journal; wake endpoint config empty. Hosted scheduler activation remains blocked below; no production writes.
- [x] Rent Manager Part 2: server-triggered CL captacion outbox, ordered claims/dispatcher, explicit simulated receiver, admin event viewer and retry tests. URL empty; 31 tests passed and authenticated simulated event readback verified. Availability/rescheduling screens not included.
- [x] Verify original Rent Manager intake: 202 accepted, pending_assignment, 2026-11-10, provider rent_manager, external_object_id rm-inm-ejemplo and rm_inspection_id rm-insp-ejemplo; second request 200 duplicate. Local credentials reconciled without production changes.
- [x] Verify RM retry lifecycle with separate draft simulation ledger: exact 1m/5m/15m/1h/6h backoff, 400/401/404 reasons without automatic retry, 5-minute sending recovery, stable IDs and ordered delivery; 39 tests passed and authenticated UI response readback verified.
- [x] Activate bounded one-minute RM scheduler and configure wake-on-enqueue — completed on hosted production using a SQL-only scheduled wake with single-use callback credentials, armed on enqueue/retry and unscheduled on drain.
- [x] Automatic dispatch activation after draft acceptance — superseded by the user's explicit production activation request; hosted activation verified with outbound destination unset.
- [x] Produce exact simulated receiver payloads for created, commercial_photos_ready, report_published, work_order_updated and finalized using draft example data; all applied, 10 signed seven-day photo URLs with successful download. Recorded output delivered to user.
- [x] Implement Rent Manager Part 3: inspector visit availability/offline replay, executive date/history, transactional no-condition rescheduling with preserved photos and stable replacement identity, key-date event without changes to HubSpot. 51 tests pass and authenticated inspector/executive desktop/mobile flows read back successfully.
- [x] Add seven-day, property-scoped marketing photo links without signup; Slack notice updated. Signed-out real 44-photo gallery, individual and ZIP downloads verified on desktop/mobile; invalid links blocked and exact seven-day expiry/tamper protection tested. Functions deployed; public page requires publication before new production Slack links work. Existing Slack messages are unchanged.
- [x] Add Hunter read-only marketing galleries for all Chile/Mexico captaciones, protected user_roles assignment and role-aware Slack access link. Authenticated temporary Hunter opened real 44-photo gallery, loaded all images and downloaded ZIP containing 44 files; CL and MX reads passed, self-escalation blocked, deactivation revoked access. Repeatable verification script saved, test accounts deactivated. Not published; assign real Hunter accounts through admin Users.
- [x] Complete live Slack delivery verification: authenticated notification for a real completed 44-photo captacion sent to #captaciones-hi, read back through Slack history and receipt persisted as sent. Dedicated channel configured without changing other alerts. PA gallery/download verification remains separate below; PA access without assigned check-in remains blocked by chosen assignment rule.
- [x] Superseded PA marketing validation: user clarified Hunter, not PA, needs publishing photos. Existing assigned-checkin PA restrictions retained without expansion; Hunter flow verified separately above. Rent Manager upload remains manual.
- [x] Validate quotation revisions with separate authenticated executive and contractor accounts: executive assigned a real test OT; pending-price item excluded; contractor accepted, paused item blocked by UI and server, unchanged item saved and read back; investor approval resumed the same OT and retained unchanged work. Contractor could not read revision price snapshots. Pending-item PDF downloaded and checked (total CLP 0). 25 quotation tests passed; no browser errors; temporary inspections removed. Not published.
- [ ] Operations acceptance and physical PDF printing — require the team's real-device review and printer; automated download/content checks are complete.
- [ ] Publish quotation improvements — requires an explicit request to publish.
- [ ] External-provider access and independent additional quotations — separate stages, not implemented; scope and access rules still need definition.
- [x] Implement quotation revisions with existing OT: separate drafts, investor decisions, affected-item pause, completed-work protection, approved changes in same OT, archived removals, historical decisions and PDF. Verified authenticated admin/public mixed approvals and replacements, retained work/costs, mobile layout, PDF contents and 25 passing tests. Separate executive/contractor walkthrough verified above. Test inspections removed. Not published.
- [x] Allow explicit owner/tenant selection when adding pending quotation items in admin and executive forms. Verified tenant persistence and quotation readback with authenticated UI, cleaned up temporary item, 10 tests passed and build OK. Not published; existing payer assignments unchanged.
- [x] Add immutable sent quotation history, adjacent-version comparison, per-version owner decisions and PDF download. Verified authenticated publication/readback, price/payer changes, rejected work, original PDF contents, desktop/mobile layout, 13 passing tests and cleanup of the test inspection. Not published; historical edits never recorded cannot be reconstructed. OT modifications and additional quotations remain separate stages.
- [x] Implement first quotation stage: explicit pending-price items, totals, public decisions, downloads and OT exclusion. Verified authenticated creation/readback/pricing, real public mixed report, actual executive OT assignment excluding pending items, PDF download/content and 7 pricing tests; physical PDF printing requires Operations.
- [x] Verified Rent Manager includes location.unit (707, 217, 213); fixed and deployed lookup mapping, verified live results and 11 passing tests.
- [x] Fix missing apartment numbers in Chilean HubSpot captación intake; deployed recovery from numero_de_departamento, corrected today's three units (707, 217, 213), verified real HubSpot lookup and authenticated HI display.
- [x] Identify what sent key collection and checkout receipt dates for HubSpot contract 61527264411: historical check-in sends on September 12; current server lacks inspection-type restrictions for these actions.
- [x] Explain the least-privilege HubSpot key permissions for inspection integration and read-only investigation.- [x] Test inspections (es_prueba from Rent Manager): Slack/email/HubSpot skipped, excluded from admin metrics/list, admin-only full deletion and "Borrar todas las de prueba" with count confirmation. Verified end-to-end in draft. Not published.

## Mejoras MX (16/11/2026)
- [x] Error al finalizar captación MX (renta continua sin OT)
- [x] Sin aprobación del propietario en MX
- [x] Link solo Informe de hallazgos
- [x] Fecha de creación → HubSpot
- [x] Filtro por fecha
- [x] Terminología Receptor

## Check-out México (18/11/2026)
- [x] Check-outs MX enlazados al negocio (Renta Continua); 8 existentes corregidos; coordinación → fecha_de_devolucion_de_llaves (probado OK).
- [ ] Fecha de recepción del checkout MX — no existe campo en negocios; esperando nombre del campo.
- [ ] Creación desde Finalizaciones + Asesor de Mantenimiento — lo dispara el workflow de HubSpot; esperando confirmación.

## Pendientes Chile (19/11/2026)
- [x] Etapa 1: varias OT/proveedores por inspección y OT adicional con partidas sin asignar.
- [x] Etapa 2: propuestas del contratista (foto, comentario, costo).
- [x] Etapa 3: informe de ejecución descargable por versiones.
- [x] Etapa 4: inspección final cumple/no cumple + tipos de vacancia (tipos: aprobados inicial, aprobados por nuevo interesado, aseo post reparaciones).
- [x] Etapa 4b: revisión final en el celular del receptor, foto opcional y receptor final a HubSpot (inspector_operaciones_trabajos_finales_cl).
- MX captación: decidir si se quita la regla checkout_received → fecha_de_recepcion_de_form (pisa la fecha del intake; 6 negocios afectados). Espera respuesta de Rodrigo.
