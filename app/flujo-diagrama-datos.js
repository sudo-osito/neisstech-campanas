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
  { t: "Primer contacto", s: "María llama al tiro", r0: 2, r1: 5, color: "#056CF2" },
  { t: "Conversación", s: "Entiende qué necesita", r0: 6, r1: 10, color: "#2563EB" },
  { t: "Agenda", s: "Un horario real o su link", r0: 11, r1: 14, color: "#1D4ED8" },
  { t: "Antes de la reunión", s: "Confirmar y recordar", r0: 15, r1: 17, color: "#0E7490" },
  { t: "Reunión", s: "Aquí entra Claudio", r0: 18, r1: 23, color: "#0F766E" },
  { t: "Remarketing", s: "WhatsApp, correo y anuncios en paralelo", r0: 24, r1: 30, color: "#7C3AED" },
];
export const BLOQUES = [
  { t: "Si no contesta", s: "Una semana insistiendo con orden", c0: 1, c1: 2, r0: 4, r1: 7, color: "#D97706" },
  { t: "Reagendar", s: "Busca otra fecha", c0: 1, c1: 2, r0: 18, r1: 23, color: "#0E7490" },
  { t: "WhatsApp directo", s: "No viene de una campaña", c0: -4, c1: -3, r0: 0, r1: 3, color: "#16A34A" },
];

const n = (id, c, r, k, t, x = {}) => ({ id, c, r, k, t, ...x });

export const NODOS = [
  // ── Entradas ──
  n("e_ads", 0, 0, "ini", "Ve un anuncio de la campaña", { s: "Instagram o Facebook", logos: ["instagram", "facebook"], ref: "anuncio", grande: true }),
  n("e_wa", -3, 0, "ini", "Escribe por WhatsApp", { s: "Desde la web, una recomendación o un catálogo", logos: ["whatsapp"], ref: "wa_in", grande: true }),
  n("d_form", 0, 1, "dec", "¿Envía el formulario?"),
  n("x_noform", 1, 1, "fin", "No se le contacta", { s: "Sin formulario no se guarda ni se usa ningún dato", tono: "x" }),
  n("d_waque", -3, 1, "dec", "¿Qué necesita?", { ref: "wa_que" }),
  n("x_cli", -4, 1, "fin", "Ya es cliente", { s: "Lo atiende una persona del equipo", tono: "n", ref: "wa_cliente", ic: "persona" }),
  n("x_otro", -4, 2, "fin", "No es cliente", { s: "Respuesta corta y a quién escribir", tono: "n", ref: "wa_otro" }),
  n("x_cot", -4, 3, "fin", "Cotización simple", { s: "Un ejecutivo lo cotiza", tono: "ok", est: "propuesta" }),

  // ── Primer contacto ──
  n("lead", 0, 2, "acc", "Se crea el lead en el ARM", { s: "Sin duplicar si ya era contacto", ic: "arm", ref: "landing" }),
  n("llama", 0, 3, "llam", "María lo llama al tiro", { s: "A cualquier hora, sabe qué anuncio vio", ref: "llamada1" }),
  n("d_cont", 0, 4, "dec", "¿Contesta?"),
  n("d_quien", 0, 5, "dec", "¿Es quien dejó los datos?"),
  n("otra", -1, 5, "acc", "Sigue con quien contestó", { s: "Y pide el contacto correcto: 2 contactos en el ARM", ic: "persona", ref: "otra" }),
  n("esp10", -1, 4, "esp", "10 minutos", { s: "Llama al contacto original" }),

  // Si no contesta (rodeo a la derecha)
  n("snc_wa", 1, 4, "wa", "WhatsApp corto al tiro", { logos: ["whatsapp"], ref: "snc1" }),
  n("snc_esp", 1, 5, "esp", "1 hora, después cada día hábil", { s: "A otra hora cada día, 9 a 17 h" }),
  n("snc_ll", 1, 6, "llam", "La vuelve a llamar", { s: "Día 3 también un correo · día 5 un WhatsApp", logos: ["gmail", "whatsapp"], ref: ["snc2", "snc_d3", "snc_d5"] }),
  n("d_snc", 1, 7, "dec", "¿Contesta o responde?"),
  n("d_7", 2, 7, "dec", "¿Van 7 días?"),

  // ── Conversación ──
  n("conv", 0, 6, "acc", "Conversan", { s: "Primera vez o ya conocía · nunca da precios", ic: "chat", ref: "conversa" }),
  n("d_reu", 0, 7, "dec", "¿Acepta la reunión?"),
  n("d_inter", -1, 7, "dec", "¿Le interesa?"),
  n("d_como", -1, 8, "dec", "¿Cómo quiere seguir?"),
  n("prog", -2, 8, "esp", "Hasta el día y hora que pidió", { s: "Aunque sea en meses", ref: "despues" }),
  n("segwa", -1, 9, "wa", "Le escribe retomando donde quedó", { s: "4 versiones según lo que hablaron", logos: ["whatsapp"], ref: ["porwa", "noagenda"] }),
  n("d_segwa", -1, 10, "dec", "¿Responde en 7 días?"),
  n("d_pq", -2, 7, "dec", "¿Por qué no?"),
  n("x_hum", -3, 6, "fin", "Pide una persona", { s: "Lo llama alguien del equipo hoy", tono: "n", ic: "persona", ref: "humano" }),
  n("x_no", -3, 7, "fin", "No califica o no quiere contacto", { s: "Se cierra con el motivo", tono: "x", ref: ["nocal", "nocontactar"] }),

  // ── Agenda ──
  n("ofrece", 0, 11, "acc", "Ofrece un horario real", { s: "Uno a la vez", ic: "agenda", ref: "agenda" }),
  n("d_sirve", 0, 12, "dec", "¿Le sirve?"),
  n("link", 1, 12, "wa", "Le manda su link para elegir la hora", { s: "En neisstech.com, horarios reales", logos: ["whatsapp"], ref: "link_agendar" }),
  n("d_elige", 1, 13, "dec", "¿Elige una hora?"),
  n("reserva", 0, 13, "acc", "Reserva la reunión", { s: "Invitación con el link al correo", logos: ["meet"], ref: "agenda" }),

  // ── Antes de la reunión ──
  n("conf", 0, 15, "wa", "Confirmación por WhatsApp", { s: "Quedó tu reunión para el jueves 11 a las 10", logos: ["whatsapp"], ref: "confirmacion" }),
  n("rec", 0, 16, "wa", "Recordatorios", { s: "1 día antes y 30 minutos antes; a los 5 minutos el link si no respondió", logos: ["whatsapp"], ref: ["prereunion", "m30", "m5"] }),
  n("d_np", 0, 17, "dec", "¿Dice que no puede?"),
  n("ev_can", 2, 16, "ev", "Cancela desde el calendario", { ref: "cancela" }),

  // ── Reunión ──
  n("d_con", 0, 18, "dec", "¿Se conecta a la reunión?", { ref: "noshow" }),
  n("ok", 0, 19, "fin", "Reunión hecha", { s: "Queda grabada y resumida: sigue Claudio", tono: "ok", logos: ["meet"], ref: "reunion", grande: true }),

  // Reagendar (rodeo a la derecha)
  n("rg_ll", 1, 18, "llam", "María lo llama", { s: "15 min después · sabe qué pasó", ref: ["g_l15", "g_l60", "g_ld"] }),
  n("d_rgc", 1, 19, "dec", "¿Contesta y deja fecha?"),
  n("d_int", 2, 19, "dec", "¿Quedan intentos?"),
  n("rg_esp", 2, 18, "esp", "1 hora · día siguiente", { s: "Siguiente intento" }),
  n("rg_link", 1, 20, "wa", "Link para elegir otra hora", { logos: ["whatsapp"], ref: "g_link" }),
  n("d_rgel", 1, 21, "dec", "¿Elige en 24 horas?"),
  n("rg_sem", 1, 22, "llam", "La llama de nuevo", { s: "Al día siguiente y la semana siguiente", ref: ["g_llama", "g_sem"] }),
  n("d_sem", 1, 23, "dec", "¿Agenda?"),

  // ── Remarketing ──
  n("rmk", 0, 24, "acc", "Pasa a Remarketing", { s: "Los mensajes usan lo que ya sabe de él", ic: "ciclo", ref: ["rm_in", "rm_in2"], est: "propuesta" }),
  n("rmk_wa", -1, 25, "wa", "4 WhatsApp en 3 semanas", { s: "Video · caso real · precio especial · vence", logos: ["whatsapp"], ref: ["rm1", "rm3", "rm5a", "rm5"] }),
  n("rmk_mail", 1, 25, "mail", "5 correos en 3 semanas", { s: "Dolor · educar · caso real · precio especial · vence", logos: ["gmail"], ref: ["rmc1", "rmc2", "rmc3", "rmc4", "rmc5"] }),
  n("rmk_ads", 2, 25, "acc", "Anuncios solo para esta lista", { s: "Caso real y precio especial", logos: ["instagram", "facebook"], ref: "rm_meta" }),
  n("d_rmk", 0, 26, "dec", "¿Responde, agenda o vuelve a la página?"),
  n("nut", 0, 27, "wa", "Nutrición Neisstech", { s: "Una solución distinta cada mes, por WhatsApp y correo", logos: ["whatsapp", "gmail"], ref: ["rm6", "rmc6"] }),
  n("d_nut", 0, 28, "dec", "¿Responde?"),
  n("d_6", 0, 29, "dec", "¿Van 6 meses?"),
  n("esp_mes", 1, 29, "esp", "1 mes"),
  n("x_fin", 0, 30, "fin", "Cerrado", { s: "Lo retoma Sofía más adelante", tono: "x", ref: "sinresp" }),
  n("ev_baja", 2, 27, "ev", "Pide no recibir más", { ref: ["rm_no", "rmc_no"] }),
  n("x_baja", 2, 28, "fin", "Nadie le escribe más", { tono: "x" }),
];

export const FLECHAS = [
  // Entradas
  ["e_ads", "d_form"], ["d_form", "lead", "Sí"], ["d_form", "x_noform", "No"],
  ["e_wa", "d_waque"], ["d_waque", "x_cli", "Ya es cliente"], ["d_waque", "x_otro", "No es cliente"], ["d_waque", "x_cot", "Cotización simple"],
  ["d_waque", "conv", "Una solución de Neisstech", { s: "b", e: "l" }],
  // Primer contacto
  ["lead", "llama"], ["llama", "d_cont"], ["d_cont", "d_quien", "Sí"], ["d_cont", "snc_wa", "No"],
  ["d_quien", "conv", "Sí"], ["d_quien", "otra", "No"], ["otra", "conv", "sigue con él", { s: "b", e: "l" }], ["otra", "esp10", "el contacto original"], ["esp10", "llama", "", { s: "t", e: "l" }],
  // Si no contesta
  ["snc_wa", "snc_esp"], ["snc_esp", "snc_ll"], ["snc_ll", "d_snc"], ["d_snc", "conv", "Sí", { s: "l", e: "r" }], ["d_snc", "d_7", "No"],
  ["d_7", "snc_esp", "No, otro día", { s: "t", e: "r" }], ["d_7", "rmk", "Sí", { s: "r", e: "r" }],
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
