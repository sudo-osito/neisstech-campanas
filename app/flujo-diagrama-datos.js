// Flujo del lead: UN SOLO GRAN FLUJO (9-dic-2026, Max).
// "Debería ser todo un gran flujo, no verse como distintos y que las líneas estén todas cruzadas. Que tenga una gran estructura super
// visual, con iconos, logos de marcas; que tenga distintas entradas que entren al mismo sistema."
// Estructura: arriba las entradas (con su logo) → un camino central de arriba hacia abajo → los rodeos (Si no contesta, Reagendar) quedan
// al lado del paso del que salen y vuelven a él → todo lo que no avanza cae abajo a Remarketing, que también devuelve al camino.
// Formularios (Max): el formulario no se puede enviar incompleto y es ilegal usar datos de quien no lo envió: si no lo envía, no se le contacta.
// Las posiciones son a mano (c = columna, 0 es el camino central; r = fila): así nada se cruza. herramientas/diagrama/layout.mjs traza
// las flechas (ángulos rectos, esquivando formas) y genera app/flujo-diagrama-layout.js.
// Formas (ISO 5807): ini/fin terminal (tono ok éxito, x se cae, n neutro) · acc acción · llam llamada · dec decisión (Sí / No) · esp espera ·
// wa WhatsApp que sale · mail correo que sale · ev algo que puede pasar en cualquier momento.
// logos: marcas que se ven en la forma (instagram, facebook, whatsapp, gmail, meet) · ic: icono (arm, chat, agenda, persona, ciclo).
// ref = id (o lista de ids) de pasos en flujo-casos.js: de ahí sale el detalle (mensajes, correos, guiones). est = activo | propuesta | meta | joaco.
// Flechas: [desde, hasta, etiqueta, { s, e }] con s / e = lado de salida / llegada (r, l, b, t) cuando el automático no basta.

// Franjas horizontales (etapas del camino central) y recuadros de los rodeos
export const ETAPAS = [
  { t: "Entradas", s: "Cada canal entra al mismo sistema", r0: 0, r1: 1, color: "#475569" },
  { t: "Primer contacto", s: "María lo llama al tiro", r0: 2, r1: 4, color: "#056CF2" },
  { t: "Conversación", s: "Entiende qué necesita", r0: 5, r1: 9, color: "#2563EB" },
  { t: "Agenda", s: "Un horario real o su link", r0: 10, r1: 13, color: "#1D4ED8" },
  { t: "Antes de la reunión", s: "Confirmar y recordar", r0: 14, r1: 16, color: "#0E7490" },
  { t: "Reunión", s: "Aquí entra Claudio", r0: 17, r1: 22, color: "#0F766E" },
  { t: "Remarketing", s: "WhatsApp, correo y anuncios en paralelo", r0: 23, r1: 29, color: "#7C3AED" },
];
export const BLOQUES = [
  { t: "Si no contesta", s: "Una semana insistiendo con orden", c0: 1, c1: 3, r0: 3, r1: 5, color: "#D97706" },
  { t: "Reagendar", s: "Busca otra fecha", c0: 1, c1: 2, r0: 17, r1: 22, color: "#0E7490" },
  { t: "WhatsApp directo", s: "No viene de un anuncio", c0: -4, c1: -3, r0: 0, r1: 2, color: "#16A34A" },
];

const n = (id, c, r, k, t, x = {}) => ({ id, c, r, k, t, ...x });

export const NODOS = [
  // ── Entradas ──
  n("e_ads", 0, 0, "ini", "Ve un anuncio en Instagram o Facebook", { s: "Anuncio de los manipuladores de carga",  logos: ["instagram", "facebook"], ref: "anuncio", grande: true }),
  n("e_wa", -3, 0, "ini", "Nos escribe por WhatsApp", { s: "Sin venir de un anuncio: por la web, una recomendación o un catálogo",  logos: ["whatsapp"], ref: "wa_in", grande: true }),
  n("d_form", 0, 1, "dec", "¿Deja sus datos en el formulario?"),
  n("x_noform", 1, 1, "fin", "No se le contacta", { s: "Si no envía el formulario, no usamos ningún dato suyo",  tono: "x" }),
  n("d_waque", -3, 1, "dec", "¿Qué necesita?", { ref: "wa_que" }),
  n("x_cli", -4, 1, "fin", "Ya es cliente", { s: "Lo atiende una persona del equipo",  tono: "n", ref: "wa_cliente", ic: "persona" }),
  n("x_otro", -4, 2, "fin", "No busca comprar", { s: "Se le responde amable y se le dice a quién escribir",  tono: "n", ref: "wa_otro" }),
  n("x_cot", -4, 2, "fin", "Pide el precio de algo simple", { s: "Un ejecutivo le envía la cotización",  tono: "ok", est: "propuesta" }),

  // ── Primer contacto ──
  n("llama", 0, 2, "llam", "Recibe una llamada de María", { s: "Al tiro, apenas deja sus datos",  ref: "llamada1" }),
  n("d_cont", 0, 3, "dec", "¿Contesta?"),
  n("d_quien", 0, 4, "dec", "¿Contesta quien dejó los datos?"),
  n("otra", -1, 4, "acc", "Se conversa con quien contestó", { s: "Y se le pide el número de quien dejó los datos",  ic: "persona", ref: "otra" }),
  n("esp10", -1, 3, "esp", "Se espera 10 minutos", ),

  // Si no contesta (rodeo a la derecha)
  n("snc_esp1", 1, 3, "esp", "Se espera 1 hora", { s: "Sin enviar ningún mensaje todavía" }),
  n("snc_ll", 1, 4, "llam", "Se le vuelve a llamar", { s: "Una hora después; desde el día siguiente, una vez al día a otra hora", ref: ["snc1", "snc2"] }),
  n("d_snc", 1, 5, "dec", "¿Contesta o responde?"),
  n("d_7", 2, 5, "dec", "¿Pasó una semana?"),
  n("d_dia1", 2, 4, "dec", "¿Sigue siendo el primer día?"),
  n("snc_wad", 3, 4, "wa", "Se envía un mensaje por WhatsApp", { s: "Mira, te contaba por los manipuladores, no sé cómo estarás, tienes un rato para una llamada?", logos: ["whatsapp"], ref: "snc_d5" }),
  n("snc_espd", 2, 3, "esp", "Se espera al día siguiente", { s: "El día 3 también le llega un correo", logos: ["gmail"], ref: "snc_d3" }),

  // ── Conversación ──
  n("conv", 0, 5, "acc", "Conversa con María", { s: "Cuenta qué necesita y María le explica la solución",  ic: "chat", ref: "conversa" }),
  n("d_reu", 0, 6, "dec", "¿Acepta una reunión con un ejecutivo?"),
  n("d_inter", -1, 6, "dec", "¿Le interesa la solución?"),
  n("d_como", -1, 7, "dec", "¿Cómo prefiere seguir?"),
  n("prog", -2, 7, "esp", "Se espera hasta el día que pidió", { s: "Ese día María lo llama, aunque sea en meses",  ref: "despues" }),
  n("segwa", -1, 8, "wa", "Se envía un mensaje por WhatsApp", { s: "Retoma justo donde quedó la conversación",  logos: ["whatsapp"], ref: ["porwa", "noagenda"] }),
  n("d_segwa", -1, 9, "dec", "¿Responde en una semana?"),
  n("d_pq", -2, 6, "dec", "¿Por qué no?"),
  n("x_hum", -3, 5, "fin", "Pide hablar con una persona", { s: "Un ejecutivo lo llama el mismo día",  tono: "n", ic: "persona", ref: "humano" }),
  n("x_no", -3, 6, "fin", "No es para él o no quiere que lo contacten", { s: "No se le vuelve a escribir",  tono: "x", ref: ["nocal", "nocontactar"] }),

  // ── Agenda ──
  n("ofrece", 0, 10, "acc", "María le ofrece un horario", { s: "Un día y una hora reales de la agenda",  ic: "agenda", ref: "agenda" }),
  n("d_sirve", 0, 11, "dec", "¿Le sirve el horario?"),
  n("link", 1, 11, "wa", "Se envía un mensaje con un link", { s: "Para que elija él el día y la hora",  logos: ["whatsapp"], ref: "link_agendar" }),
  n("d_elige", 1, 12, "dec", "¿Elige un horario?"),
  n("reserva", 0, 12, "acc", "Queda agendada la reunión", { s: "Le llega la invitación a su correo",  logos: ["meet"], ref: "agenda" }),

  // ── Antes de la reunión ──
  n("conf", 0, 14, "wa", "Se envía un mensaje de confirmación", { s: "Con el día y la hora de la reunión",  logos: ["whatsapp"], ref: "confirmacion" }),
  n("rec", 0, 15, "wa", "Se envían recordatorios", { s: "Un día antes, 30 minutos antes y 5 minutos antes con el link",  logos: ["whatsapp"], ref: ["prereunion", "m30", "m5"] }),
  n("d_np", 0, 16, "dec", "¿Avisa que no puede?"),
  n("ev_can", 2, 15, "ev", "Cancela la reunión desde su calendario", { ref: "cancela" }),

  // ── Reunión ──
  n("d_con", 0, 17, "dec", "¿Se conecta a la reunión?", { ref: "noshow" }),
  n("ok", 0, 18, "fin", "Tiene la reunión con un ejecutivo", { s: "Siguiente paso: la propuesta",  tono: "ok", logos: ["meet"], ref: "reunion", grande: true }),

  // Reagendar (rodeo a la derecha)
  n("rg_ll", 1, 17, "llam", "Recibe una llamada de María", { s: "15 minutos después, para buscar otra fecha",  ref: ["g_l15", "g_l60", "g_ld"] }),
  n("d_rgc", 1, 18, "dec", "¿Contesta y elige otra fecha?"),
  n("d_int", 2, 18, "dec", "¿Quedan llamadas por hacer?"),
  n("rg_esp", 2, 17, "esp", "Se espera para volver a llamar", ),
  n("rg_link", 1, 19, "wa", "Se envía un mensaje con un link", { s: "Para que elija otro día y hora",  logos: ["whatsapp"], ref: "g_link" }),
  n("d_rgel", 1, 20, "dec", "¿Elige un horario en un día?"),
  n("rg_sem", 1, 21, "llam", "Se le vuelve a llamar", { s: "Al día siguiente y la semana siguiente",  ref: ["g_llama", "g_sem"] }),
  n("d_sem", 1, 22, "dec", "¿Agenda la reunión?"),

  // ── Remarketing ──
  n("rmk", 0, 23, "acc", "Empieza un seguimiento de 3 semanas", { s: "Por WhatsApp, correo y anuncios al mismo tiempo",  ic: "ciclo", ref: ["rm_in", "rm_in2"], est: "propuesta" }),
  n("rmk_wa", -1, 24, "wa", "Se envían 4 mensajes por WhatsApp", { s: "Un video, un caso real, un precio especial y su vencimiento",  logos: ["whatsapp"], ref: ["rm1", "rm3", "rm5a", "rm5"] }),
  n("rmk_mail", 1, 24, "mail", "Se envían 5 correos", { s: "Su problema, cómo resolverlo, un caso real, un precio especial y su vencimiento",  logos: ["gmail"], ref: ["rmc1", "rmc2", "rmc3", "rmc4", "rmc5"] }),
  n("rmk_ads", 2, 24, "acc", "Ve anuncios hechos para él", { s: "En Instagram y Facebook",  logos: ["instagram", "facebook"], ref: "rm_meta" }),
  n("d_rmk", 0, 25, "dec", "¿Responde, agenda o vuelve a dejar sus datos?"),
  n("nut", 0, 26, "wa", "Se envía un mensaje al mes", { s: "Cada mes, otra solución de Neisstech, por WhatsApp y correo",  logos: ["whatsapp", "gmail"], ref: ["rm6", "rmc6"] }),
  n("d_nut", 0, 27, "dec", "¿Responde?"),
  n("d_6", 0, 28, "dec", "¿Pasaron 6 meses?"),
  n("esp_mes", 1, 28, "esp", "Se espera un mes"),
  n("x_fin", 0, 29, "fin", "Se cierra por ahora", { s: "Más adelante se le vuelve a contactar",  tono: "x", ref: "sinresp" }),
  n("ev_baja", 2, 26, "ev", "Pide que no le escriban más", { ref: ["rm_no", "rmc_no"] }),
  n("x_baja", 2, 27, "fin", "No se le escribe más", { tono: "x" }),
];

export const FLECHAS = [
  // Entradas
  ["e_ads", "d_form"], ["d_form", "llama", "Sí"], ["d_form", "x_noform", "No"],
  ["e_wa", "d_waque"], ["d_waque", "x_cli", "Ya es cliente"], ["d_waque", "x_otro", "No es cliente"], ["d_waque", "x_cot", "Cotización simple"],
  ["d_waque", "conv", "Necesita una solución", { s: "b", e: "l" }],
  // Primer contacto
  ["llama", "d_cont"], ["d_cont", "d_quien", "Sí"], ["d_cont", "snc_esp1", "No"],
  ["d_quien", "conv", "Sí"], ["d_quien", "otra", "No"], ["otra", "conv", "sigue la conversación", { s: "b", e: "l" }], ["otra", "esp10", "a quien dejó los datos"], ["esp10", "llama", "", { s: "t", e: "l" }],
  // Si no contesta
  ["snc_esp1", "snc_ll"], ["snc_ll", "d_snc"], ["d_snc", "conv", "Sí"], ["d_snc", "d_7", "No"],
  ["d_7", "d_dia1", "No"], ["d_dia1", "snc_espd", "Sí"], ["d_dia1", "snc_wad", "No"], ["snc_wad", "snc_espd", "", { s: "t", e: "r" }], ["snc_espd", "snc_ll", "vuelve a llamar", { s: "l", e: "t" }], ["d_7", "rmk", "Sí", { s: "r", e: "r" }],
  // Conversación
  ["conv", "d_reu"], ["d_reu", "ofrece", "Sí"], ["d_reu", "d_inter", "No"],
  ["d_inter", "d_como", "Sí, pero no ahora"], ["d_inter", "d_pq", "No"],
  ["d_como", "prog", "Que lo llamen otro día"], ["prog", "llama", "lo llama", { s: "t", e: "l" }],
  ["d_como", "segwa", "Por WhatsApp o no decide"], ["segwa", "d_segwa"], ["d_segwa", "conv", "Sí", { s: "r", e: "l" }], ["d_segwa", "rmk", "No", { s: "b", e: "l" }],
  ["d_pq", "x_hum", "Pide una persona", { s: "t", e: "r" }], ["d_pq", "x_no", "No califica"], ["d_pq", "nut", "No es el momento", { s: "b", e: "l" }],
  // Agenda
  ["ofrece", "d_sirve"], ["d_sirve", "reserva", "Sí"], ["d_sirve", "link", "No"], ["link", "d_elige"], ["d_elige", "reserva", "Sí", { s: "l", e: "r" }], ["d_elige", "rg_sem", "No", { s: "r", e: "r" }],
  // Antes de la reunión
  ["reserva", "conf"], ["conf", "rec"], ["rec", "d_np"], ["d_np", "d_con", "No"], ["d_np", "rg_link", "Sí", { s: "r", e: "l" }],
  ["ev_can", "rg_ll", "", { s: "b", e: "t" }],
  // Reunión
  ["d_con", "ok", "Sí"], ["d_con", "rg_ll", "No"],
  // Reagendar
  ["rg_ll", "d_rgc"], ["d_rgc", "reserva", "Sí", { s: "l", e: "r" }], ["d_rgc", "d_int", "No"], ["d_int", "rg_esp", "Sí"], ["rg_esp", "rg_ll", "vuelve a llamar"],
  ["d_int", "rg_link", "No", { s: "b", e: "r" }], ["rg_link", "d_rgel"], ["d_rgel", "reserva", "Sí", { s: "l", e: "r" }], ["d_rgel", "rg_sem", "No"],
  ["rg_sem", "d_sem"], ["d_sem", "reserva", "Sí", { s: "l", e: "r" }], ["d_sem", "rmk", "No", { s: "b", e: "r" }],
  // Remarketing
  ["rmk", "rmk_wa", "WhatsApp"], ["rmk", "rmk_mail", "si tiene correo"], ["rmk", "rmk_ads", "en paralelo", { s: "r", e: "t" }],
  ["rmk_wa", "d_rmk", "", { s: "b", e: "l" }], ["rmk_mail", "d_rmk", "", { s: "b", e: "r" }], ["rmk_ads", "d_rmk", "", { s: "b", e: "r" }],
  ["d_rmk", "conv", "Sí", { s: "l", e: "l" }], ["d_rmk", "nut", "No"],
  ["nut", "d_nut"], ["d_nut", "conv", "Sí", { s: "l", e: "l" }], ["d_nut", "d_6", "No"], ["d_6", "esp_mes", "No"], ["esp_mes", "nut", "el mes siguiente", { s: "t", e: "r" }], ["d_6", "x_fin", "Sí"],
  ["ev_baja", "x_baja"],
];

export const FORMAS = {
  ini: "Entrada", fin: "Fin", acc: "Acción", llam: "Llamada de María", dec: "Decisión", esp: "Espera", wa: "WhatsApp que sale", mail: "Correo que sale",
  ev: "Puede pasar en cualquier momento",
};
