export type HelpMarket = 'CL' | 'MX';
export type HelpType = 'check_in' | 'check_out' | 'captacion';

export type HelpBlock =
  | { kind: 'p'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'note'; text: string };

export interface HelpArticle {
  slug: string;
  topic: string;
  title: string;
  summary: string;
  tags: string[];
  markets?: HelpMarket[];
  types?: HelpType[];
  blocks: HelpBlock[];
}

/** Lo que HI escribe en HubSpot por acción, tipo y país. Se valida contra property-map.ts en los tests. */
export const HUBSPOT_OUTBOUND: { action: string; when: string; type: HelpType; market: HelpMarket; field: string | null }[] = [
  { action: 'key_collection_date', when: 'Se coordina la fecha de llaves', type: 'check_out', market: 'CL', field: 'fecha_de_recoleccion_de_llaves' },
  { action: 'key_collection_date', when: 'Se coordina la fecha de llaves', type: 'check_out', market: 'MX', field: 'fecha_de_devolucion_de_llaves' },
  { action: 'key_collection_date', when: 'Se coordina la fecha de llaves', type: 'captacion', market: 'CL', field: 'fecha_recoleccion_llaves' },
  { action: 'key_collection_date', when: 'Se coordina la fecha de llaves', type: 'captacion', market: 'MX', field: 'fecha_de_visita_tecnica' },
  { action: 'checkout_received', when: 'El receptor envía el informe', type: 'check_out', market: 'CL', field: 'fecha_de_recepcion_del_checkout' },
  { action: 'checkout_received', when: 'El receptor envía el informe', type: 'check_out', market: 'MX', field: 'fecha_de_recepcion_del_checkout' },
  { action: 'checkout_received', when: 'El receptor envía el informe', type: 'captacion', market: 'CL', field: 'fecha_de_recepcion_del_checkout_cl' },
  { action: 'checkout_received', when: 'El receptor envía el informe', type: 'captacion', market: 'MX', field: null },
  { action: 'checkin_completed', when: 'Se completa el check-in', type: 'check_in', market: 'CL', field: 'checkin_hi_completo' },
  { action: 'final_inspector', when: 'Se asigna quien revisa los trabajos finales', type: 'check_out', market: 'CL', field: 'inspector_operaciones_trabajos_finales_cl' },
  { action: 'final_inspector', when: 'Se asigna quien revisa los trabajos finales', type: 'captacion', market: 'CL', field: null },
];

const typeLabel: Record<HelpType, string> = { check_in: 'Check-in', check_out: 'Check-out', captacion: 'Captación' };

export const ROLE_MATRIX: { action: string; roles: Record<string, string> }[] = [
  { action: 'Ver inspecciones', roles: { Admin: 'Todas', Ejecutivo: 'Las suyas', 'Receptor / PA': 'Las suyas', Comercial: 'Check-outs publicados', Contratista: 'Sus órdenes', Hunter: 'Solo fotos' } },
  { action: 'Completar la inspección en terreno', roles: { Admin: 'Puede corregir', Ejecutivo: '—', 'Receptor / PA': 'Sí', Comercial: '—', Contratista: '—', Hunter: '—' } },
  { action: 'Revisar y cotizar', roles: { Admin: 'Sí', Ejecutivo: 'Sí', 'Receptor / PA': '—', Comercial: '—', Contratista: '—', Hunter: '—' } },
  { action: 'Publicar informe al propietario', roles: { Admin: 'Sí', Ejecutivo: 'Sí', 'Receptor / PA': '—', Comercial: '—', Contratista: '—', Hunter: '—' } },
  { action: 'Asignar contratista / orden de trabajo', roles: { Admin: 'Sí', Ejecutivo: 'Sí', 'Receptor / PA': '—', Comercial: '—', Contratista: 'Acepta o rechaza', Hunter: '—' } },
  { action: 'Finalizar / cierre forzado', roles: { Admin: 'Sí', Ejecutivo: 'Sí (MX: forzado en las suyas o sin ejecutivo)', 'Receptor / PA': '—', Comercial: '—', Contratista: '—', Hunter: '—' } },
  { action: 'Reasignar receptor o ejecutivo', roles: { Admin: 'Sí', Ejecutivo: '—', 'Receptor / PA': '—', Comercial: '—', Contratista: '—', Hunter: '—' } },
  { action: 'Descargar fotos de comercialización', roles: { Admin: 'Sí', Ejecutivo: 'Sí', 'Receptor / PA': 'PA: sus inmuebles', Comercial: '—', Contratista: '—', Hunter: 'CL y MX' } },
  { action: 'Aprobar usuarios y asignar roles', roles: { Admin: 'Sí', Ejecutivo: '—', 'Receptor / PA': '—', Comercial: '—', Contratista: '—', Hunter: '—' } },
  { action: 'Catálogo de reparaciones y precios', roles: { Admin: 'Edita', Ejecutivo: 'Consulta', 'Receptor / PA': '—', Comercial: '—', Contratista: '—', Hunter: '—' } },
];

export const HELP_ARTICLES: HelpArticle[] = [
  {
    slug: 'cotizaciones-adicionales', topic: 'Cotizaciones', title: 'Cotizaciones adicionales y proveedores externos',
    summary: 'Adicionales de Chile separados de la cotización original, con aprobación y trabajos propios.',
    tags: ['adicional', 'cotización', 'proveedor externo', 'contratista', 'orden de trabajo', 'aprobación'],
    markets: ['CL'], types: ['check_out', 'captacion'],
    blocks: [
      { kind: 'p', text: 'Después de publicar la cotización original, el ejecutivo asignado o un administrador puede crear adicionales desde Cotización. Cada adicional conserva su propio importe, versiones, enlace de aprobación y órdenes de trabajo. La original no se reemplaza.' },
      { kind: 'list', items: ['Se pueden crear varios adicionales, incluso sobre una inspección finalizada, sin reabrirla.', 'Cada partida exige indicar propietario o inquilino. Las partidas Por cotizar no suman ni pueden aprobarse o asignarse.', 'El propietario responde mediante el enlace del adicional; el inquilino consulta únicamente su grupo.', 'Solo se asignan trabajos aprobados y sin otra OT. Para crear una OT debe estar definido que repara Homie.', 'Se puede seleccionar otro contratista registrado o un externo. El externo no necesita cuenta ni alta en el catálogo: Homie registra avance y evidencia y revisa el cierre.', 'Si todavía no tiene OT, preparar una nueva versión conserva lo anterior y exige una nueva respuesta. Con trabajos asignados, no se editan partidas terminadas.', 'Los adicionales pendientes se consideran antes de cerrar una inspección abierta. Borradores, rechazados y cancelados no bloquean.', 'No se reenvían hitos originales a HubSpot o Rent Manager al publicar un adicional.'] },
    ],
  },
  {
    slug: 'que-crea-una-inspeccion', topic: 'HubSpot → HI', title: 'Qué crea una inspección en HI',
    summary: 'HI crea la inspección cuando un flujo de HubSpot le manda el negocio o contrato.',
    tags: ['trigger', 'flujo', 'workflow', 'entrada', 'intake', 'creación', 'no aparece'],
    blocks: [
      { kind: 'p', text: 'HI no decide cuándo se crea una inspección: la crea apenas recibe el aviso de un flujo de HubSpot. Si un negocio no aparece en HI, lo primero es revisar si el flujo de HubSpot se disparó.' },
      { kind: 'note', text: 'Condiciones de cada flujo en HubSpot: pendiente de documentar. Se completan con la configuración de los flujos (HI no tiene permiso para leerlos).' },
      { kind: 'p', text: 'Lo que HI recibe y guarda en cada aviso:' },
      { kind: 'list', items: [
        'Identificador del inmueble, país (CL/MX) y tipo de inspección (check-in, check-out o captación).',
        'Dirección y número de departamento. En captaciones CL, si falta el departamento, HI lo busca en el campo numero_de_departamento del negocio.',
        'Correo del receptor y del ejecutivo, para asignarlos (ver «Cómo se asigna una inspección»).',
        'Datos del inmueble, propietario y arrendatario, y fechas del negocio.',
        'Si el aviso trae es_prueba, la inspección queda marcada como prueba.',
      ] },
      { kind: 'table', head: ['Tipo', 'País', 'Registro de HubSpot'], rows: [
        ['Captación', 'CL y MX', 'Negocio'], ['Check-out', 'MX', 'Ticket (pipeline Finalizaciones)'], ['Check-out', 'CL', 'Contrato de arriendo'], ['Check-in', 'CL', 'Según el aviso'],
      ] },
      { kind: 'p', text: 'En captaciones de México, al crearse la inspección HI completa «Fecha de recepción de form» del negocio con la fecha de creación (hora de Ciudad de México), solo si estaba vacía.' },
      { kind: 'p', text: 'Si llega dos veces el mismo aviso, HI lo registra como duplicado y no crea otra inspección.' },
      { kind: 'p', text: 'Check-out de Chile cuando el arrendatario desiste: si en HubSpot se borra la Fecha Término Real del contrato, HI recibe un aviso de fecha borrada y actúa según el avance del check-out:' },
      { kind: 'list', items: [
        'Sin empezar (sin asignar, por coordinar o coordinada): queda Archivado con el motivo «Arrendatario desistió: FTR eliminada en HubSpot». No se elimina; sale de la agenda y de los listados activos, y solo el administrador lo ve con el filtro de estado «Archivadas».',
        'Ya empezado o terminado: no se archiva. El administrador ve el aviso «Fecha Término Real eliminada en HubSpot» en el detalle y una etiqueta en el listado, y puede marcarlo como revisado.',
        'Si después llega una fecha nueva para ese contrato, el check-out archivado se reactiva con esa fecha (no se crea otro) y hay que coordinar la visita de nuevo; en los ya empezados el aviso se cierra solo.',
        'Repetir el mismo aviso no cambia nada. Cada caso queda en Integraciones → HubSpot → Registro de entrada.',
      ] },
    ],
  },
  {
    slug: 'que-devuelve-hi-a-hubspot', topic: 'HI → HubSpot', title: 'Qué devuelve HI a HubSpot',
    summary: 'Campos que HI completa en HubSpot según el momento, el tipo y el país.',
    tags: ['salida', 'campo', 'property', 'fecha', 'llaves', 'recepción', 'checkout', 'sincronización'],
    blocks: [
      { kind: 'table', head: ['Momento', 'Tipo', 'País', 'Campo de HubSpot'], rows: HUBSPOT_OUTBOUND.map((r) => [r.when, typeLabel[r.type], r.market, r.field ?? 'No se envía (sin campo definido)']) },
      { kind: 'p', text: 'En Chile, junto con los check-outs y captaciones, HI también envía quién es el receptor y el ejecutivo (buscándolos por correo en HubSpot):' },
      { kind: 'table', head: ['Tipo (CL)', 'Receptor', 'Ejecutivo'], rows: [
        ['Check-out', 'receptor', 'ejecutivo_de_operaciones'], ['Captación', 'receptor_operaciones', 'ejecutivo_de_operacion'],
      ] },
      { kind: 'list', items: [
        'En captaciones de Chile, receptor y ejecutivo también se envían apenas se asignan o se cambian (y al crearse la captación si ya llega con ellos), sin esperar la fecha de llaves ni el envío del informe.',
        'Si una persona no existe como usuario en HubSpot, ese campo no se envía.',

        'Las inspecciones de prueba no envían nada a HubSpot.',
        'Cada envío queda registrado en Integraciones → HubSpot → Registro de salida, con la respuesta de HubSpot y opción de reintentar.',
        'Customer Success se sincroniza desde HubSpot hacia HI (vista comercial).',
      ] },
    ],
  },
  {
    slug: 'estados-de-la-inspeccion', topic: 'Estados', title: 'Estados de una inspección',
    summary: 'Las 4 etapas y qué hace avanzar cada estado.',
    tags: ['estado', 'etapa', 'flujo', 'sin asignar', 'coordinada', 'finalizado', 'cotización', 'aprobación'],
    blocks: [
      { kind: 'p', text: 'Toda inspección avanza en orden por 4 etapas: Inspección → Revisión → Presupuesto → Compartir. No hay vuelta atrás una vez enviada.' },
      { kind: 'table', head: ['Estado que ves', 'Qué significa', 'Qué lo hace avanzar'], rows: [
        ['Sin asignar', 'Llegó sin receptor', 'Un admin asigna receptor'],
        ['Por coordinar', 'Tiene receptor, falta fecha', 'El receptor agenda la visita'],
        ['Coordinada', 'Visita agendada', 'El receptor empieza a completar secciones'],
        ['En espera de Hallazgos', 'En terreno', 'El receptor envía la inspección'],
        ['En gestión de cotización', 'Enviada, el ejecutivo revisa y cotiza', 'El ejecutivo aprueba'],
        ['En gestión de aprobación', 'Informe aprobado o publicado al propietario', 'El propietario responde, o el ejecutivo cierra su respuesta'],
        ['Aprobado', 'El propietario aceptó', 'Se hacen los trabajos y se finaliza'],
        ['Finalizado', 'Cerrada', '—'],
      ] },
      { kind: 'p', text: 'Secciones: Pendiente → En progreso → Completada → Revisada. El progreso cuenta solo las secciones operativas.' },
      { kind: 'p', text: 'Orden de trabajo: se asigna a un contratista, que la acepta o rechaza, ejecuta las partidas con fotos y la envía; el ejecutivo la revisa y, si corresponde, un receptor hace el control final.' },
      { kind: 'p', text: 'Para finalizar hace falta la respuesta del propietario aceptada y definir «quién repara» (Homie, dueño o ninguno).' },
    ],
  },
  {
    slug: 'asignacion', topic: 'Asignación', title: 'Cómo se asigna una inspección',
    summary: 'Receptor, ejecutivo, contratista y Customer Success: de dónde sale cada uno.',
    tags: ['asignación', 'receptor', 'ejecutivo', 'pa', 'property advisor', 'contratista', 'reasignar', 'customer success'],
    blocks: [
      { kind: 'list', items: [
        'Receptor: HI toma el correo que viene de HubSpot y lo busca entre los usuarios activos con ese rol. En check-in el receptor es un Property Advisor (PA); en el resto, un receptor.',
        'Ejecutivo: igual, por correo, entre los ejecutivos activos.',
        'Si el correo no viene o no coincide con un usuario de HI, la inspección queda «Sin asignar» (o sin ejecutivo).',
        'Contratista: lo elige el ejecutivo o el admin al armar la orden de trabajo; los precios internos se toman de la lista de ese contratista.',
        'Customer Success: se completa desde HubSpot y puede elegirse en la vista comercial.',
        'Reasignar: lo hace un admin desde el detalle de la inspección. Queda registrado en el historial.',
      ] },
      { kind: 'note', text: 'Si una inspección quedó con la persona equivocada, casi siempre es porque HubSpot tenía cargada otra persona. Corregir el dato en HubSpot evita que se repita.' },
    ],
  },
  {
    slug: 'roles-y-permisos', topic: 'Roles', title: 'Roles y qué puede hacer cada uno',
    summary: 'Ficha por rol y tabla de quién hace qué.',
    tags: ['rol', 'permiso', 'admin', 'ejecutivo', 'receptor', 'pa', 'comercial', 'contratista', 'hunter', 'acceso'],
    blocks: [
      { kind: 'table', head: ['Acción', 'Admin', 'Ejecutivo', 'Receptor / PA', 'Comercial', 'Contratista', 'Hunter'], rows: ROLE_MATRIX.map((r) => [r.action, r.roles.Admin, r.roles.Ejecutivo, r.roles['Receptor / PA'], r.roles.Comercial, r.roles.Contratista, r.roles.Hunter]) },
      { kind: 'list', items: [
        'Admin: ve todo, crea inspecciones a mano, asigna y reasigna, aprueba usuarios, edita catálogo y precios, ve integraciones y monitoreo, finaliza y borra inspecciones.',
        'Ejecutivo: revisa las inspecciones que tiene asignadas, cotiza, publica el informe, arma órdenes de trabajo y finaliza.',
        'Receptor: hace las visitas en terreno desde el celular (funciona sin señal) y envía la inspección.',
        'Property Advisor (PA): hace los check-in y consulta las fotos de comercialización de sus inmuebles.',
        'Comercial: consulta y descarga check-outs publicados; solo lectura.',
        'Contratista: ve sus órdenes de trabajo, las acepta o rechaza, sube fotos y las envía.',
        'Hunter: consulta y comparte fotos de comercialización de captaciones CL y MX.',
      ] },
      { kind: 'p', text: 'Cada usuario ve solo los países que tiene asignados en su perfil.' },
    ],
  },
  {
    slug: 'alta-de-usuarios', topic: 'Roles', title: 'Alta de usuarios',
    summary: 'Cómo entra alguien nuevo a HI.',
    tags: ['usuario', 'registro', 'alta', 'aprobación', 'cuenta', 'acceso'],
    blocks: [
      { kind: 'list', items: [
        'La persona se registra con su correo.',
        'Queda pendiente hasta que un admin la aprueba en Usuarios.',
        'El admin le asigna rol y país (o países). Para contratistas, también la empresa.',
        'Un admin puede desactivar a un usuario; deja de recibir asignaciones.',
        'Para que HubSpot asigne inspecciones a alguien, su correo en HI debe ser el mismo que en HubSpot.',
      ] },
    ],
  },
  {
    slug: 'chile-vs-mexico', topic: 'Países', title: 'Diferencias entre Chile y México',
    summary: 'Reglas que cambian según el país.',
    tags: ['chile', 'méxico', 'mx', 'cl', 'aprobado por homie', 'cierre forzado', 'diferencias'],
    blocks: [
      { kind: 'table', head: ['Tema', 'Chile', 'México'], rows: [
        ['Aprobación del presupuesto', 'La da el propietario en el informe', 'Captaciones: «Aprobado por Homie», el propietario solo ve hallazgos'],
        ['Cierre con orden abierta', 'Solo admin', 'Admin y ejecutivos (sus inspecciones o sin ejecutivo), con motivo'],
        ['Check-outs', 'Sobre contrato de arriendo', 'Sobre negocio'],
        ['Receptor/ejecutivo a HubSpot', 'Sí', 'No'],
        ['Rent Manager', 'Captaciones (en pruebas)', 'No'],
      ] },
      { kind: 'p', text: 'IVA y moneda se configuran por país en Configuración.' },
    ],
  },
  {
    slug: 'fotos-de-comercializacion', topic: 'Fotos', title: 'Fotos de comercialización',
    summary: 'Quién las sube, mínimo y quién las ve.',
    tags: ['fotos', 'comercialización', 'marketing', 'hunter', 'pa', 'slack', 'descarga'],
    blocks: [
      { kind: 'list', items: [
        'Captaciones: sección obligatoria con mínimo 10 fotos.',
        'Check-in CL y revisión de trabajos: fotos opcionales, sin mínimo; no van a Slack, Hunter ni Rent Manager.',
        'Nunca aparecen en el informe del propietario.',
        'Al completarse las fotos de una captación se avisa por Slack con un enlace de descarga que vence a los 7 días, sin necesidad de cuenta.',
      ] },
    ],
  },
  {
    slug: 'rent-manager', topic: 'Rent Manager', title: 'Avisos a Rent Manager',
    summary: 'Qué avisos manda HI y cuándo.',
    tags: ['rent manager', 'rm', 'avisos', 'eventos', 'prueba', 'staging', 'disponibilidad'],
    markets: ['CL'], types: ['captacion'],
    blocks: [
      { kind: 'table', head: ['Aviso', 'Cuándo sale'], rows: [
        ['inspection.created / status_changed', 'Al crearse o cambiar de estado'],
        ['rescheduled', 'Al reprogramar la visita'],
        ['keys_collection_scheduled / keys_updated', 'Al coordinar o actualizar las llaves'],
        ['commercial_photos_ready', 'Con las fotos comerciales completas; incluye la disponibilidad, que define solo el receptor'],
        ['availability_updated', 'Cuando un administrador corrige la disponibilidad; guarda el motivo. El ejecutivo no puede cambiarla'],
        ['submitted / report_published / owner_feedback', 'Envío, publicación y respuesta del propietario'],
        ['work_order_updated', 'Cambios en la orden de trabajo'],
        ['final_photos_ready', 'Con las fotos finales (manda la galería completa)'],
        ['finalized', 'Al finalizar'],
      ] },
      { kind: 'list', items: [
        'Los avisos salen en orden y se reintentan solos si fallan.',
        'Las inspecciones de prueba van al Rent Manager de pruebas; las reales, al de producción. Nunca se mezclan.',
        'El estado de cada aviso se ve en Integraciones → Rent Manager.',
      ] },
    ],
  },
  {
    slug: 'avisos-y-notificaciones', topic: 'Avisos', title: 'Slack, correo y WhatsApp',
    summary: 'Qué notificaciones salen y cuáles no.',
    tags: ['slack', 'correo', 'email', 'whatsapp', 'notificación', 'aviso', 'prueba'],
    blocks: [
      { kind: 'list', items: [
        'Slack: avisos al ejecutivo y de fotos de comercialización.',
        'Correo: envío del informe de check-in en PDF.',
        'WhatsApp: botón con mensaje prearmado para coordinar con el arrendatario; muestra solo dirección y departamento. Se manda a mano.',
        'Inspecciones de prueba: no mandan Slack, correo ni HubSpot.',
      ] },
    ],
  },
  {
    slug: 'glosario', topic: 'Glosario', title: 'Glosario',
    summary: 'Términos de HI.',
    tags: ['glosario', 'definición', 'ot', 'partida', 'captación', 'pendiente de cotizar'],
    blocks: [
      { kind: 'table', head: ['Término', 'Definición'], rows: [
        ['Captación', 'Inspección de un inmueble nuevo que entra a administración'],
        ['Check-in', 'Entrega del inmueble al arrendatario'],
        ['Check-out', 'Devolución del inmueble al final del contrato'],
        ['Receptor', 'Quien hace la visita en terreno'],
        ['OT', 'Orden de trabajo para un contratista'],
        ['Partida', 'Cada reparación de la cotización'],
        ['Pendiente de cotizar', 'Partida sin precio todavía; no suma al total ni pasa a la OT'],
        ['Quién repara', 'Homie, dueño o ninguno; se define al finalizar'],
        ['Informe publicado', 'Versión enviada al propietario; queda guardada aunque se vuelva a publicar'],
        ['Inspección de prueba', 'No notifica a nadie y no cuenta en métricas'],
      ] },
    ],
  },
  {
    slug: 'no-veo-mi-inspeccion', topic: 'Preguntas frecuentes', title: 'No veo una inspección en HI',
    summary: 'Qué revisar primero.',
    tags: ['no aparece', 'no veo', 'falta', 'bug', 'soporte', 'check-in'],
    blocks: [
      { kind: 'list', items: [
        '¿Está asignada a otra persona? Un admin puede buscarla por dirección y reasignarla.',
        '¿El negocio tiene cargado el receptor en HubSpot? Sin eso el flujo no la manda.',
        '¿Se disparó el flujo? Un admin lo ve en Integraciones → HubSpot → Registro de entrada.',
        '¿Tenés el país correcto en tu perfil?',
      ] },
    ],
  },
  {
    slug: 'fecha-no-llego-a-hubspot', topic: 'Preguntas frecuentes', title: 'Una fecha no llegó a HubSpot',
    summary: 'Cómo verificarlo.',
    tags: ['fecha', 'hubspot', 'no llegó', 'error', 'sincronización', 'reintentar'],
    blocks: [
      { kind: 'list', items: [
        'Revisá en «Qué devuelve HI a HubSpot» si para ese tipo y país hay campo definido.',
        'Un admin ve el envío y la respuesta de HubSpot en Integraciones → HubSpot → Registro de salida, y puede reintentar.',
        'Si es inspección de prueba, no se envía nada.',
      ] },
    ],
  },
  {
    slug: 'tipo-equivocado', topic: 'Preguntas frecuentes', title: 'Una captación quedó como check-out',
    summary: 'Por qué pasa y cómo evitarlo.',
    tags: ['tipo', 'equivocado', 'captación', 'check-out', 'carga manual'],
    blocks: [
      { kind: 'p', text: 'Pasa cuando una inspección se crea a mano con el tipo equivocado. Es importante porque HI manda las fechas a los campos de HubSpot de ese tipo. La carga manual debe ser excepción y revisando bien el tipo; un admin puede corregirlo.' },
    ],
  },
];
