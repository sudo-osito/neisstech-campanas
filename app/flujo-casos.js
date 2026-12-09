// Flujo del lead · vista "Todos los casos" (9-dic-2026). Max: "todos los casos mapeados… más visual" y luego "el embudo de remarketing
// debería ser otro embudo separado del principal, al lado, donde en distintas etapas del principal se van hacia el de remarketing; Si no
// contesta también su propio embudo al lado. Estructuremos esto bien… antes de seguir haciendo modificaciones en el flujo real planifiquemos".
// Tres embudos lado a lado: cada fila es una etapa del embudo principal; las flechas muestran desde qué etapa se sale a cada embudo y a dónde vuelve.
// est: activo = funcionando hoy · meta / joaco = listo y esperando a Meta o a Joaquín · propuesta = el plan, aún no está en el flujo real.

const CARRILES_HOV = [
  { id: "e", t: "Entrada", s: "Las dos puertas: anuncio o WhatsApp", c: "#64748B", filas: 2 },
  { id: "c", t: "Primer contacto", s: "María llama al tiro", c: "#056CF2", filas: 2 },
  { id: "v", t: "Conversación", s: "Entiende y propone la reunión", c: "#2563EB", filas: 2 },
  { id: "a", t: "Reunión agendada", s: "El objetivo de María", c: "#1D4ED8", filas: 1 },
  { id: "p", t: "Antes de la reunión", s: "Se queda con María", c: "#0E7490", filas: 2 },
  { id: "r", t: "Reunión", s: "Aquí entra Claudio", c: "#0F766E", filas: 2 },
  { id: "x", t: "Se cae del camino", s: "Cada salida, con su motivo", c: "#B42318", filas: 1 },
];
const COLUMNAS_HOV = [
  { c0: 0, c1: 3, t: "Embudo principal", s: "Del anuncio a la reunión", color: "#056CF2" },
  { c0: 5, c1: 6, t: "Si no contesta", s: "Insistir con orden, sin perderlo", color: "#D97706" },
  { c0: 8, c1: 9, t: "Remarketing", s: "Retomar a los que se enfriaron", color: "#7C3AED" },
];

const P = (id, l, c, f, t, r, d, x = {}) => ({ id, l, c, f, t, r, d, est: "activo", ...x });
const PROP = { est: "propuesta" };

const PASOS_HOV = [
  // ── EMBUDO PRINCIPAL ──
  P("anuncio", "e", 0, 0, "Entrada 1: ve el anuncio", "En Instagram o Facebook", ["Ve un anuncio de manipuladores y llega a la página de la campaña."]),
  P("landing", "e", 1, 0, "Llena el formulario completo", "María lo llama al tiro", ["Deja nombre, empresa, cargo, teléfono y correo.", "Si además nos escribió por WhatsApp en esos minutos, sigue por WhatsApp y no se le saluda dos veces.", "Si ya era contacto nuestro no se duplica; si ya tiene reunión, no se le llama."], { prueba: { caso: "formulario" } }),
  P("abandono", "e", 2, 0, "Deja el formulario a medias", "Alcanzó a dejar su teléfono", ["Se crea el contacto con lo que escribió."], { prueba: { caso: "abandono" } }),
  P("abandono_correo", "e", 3, 0, "Solo dejó su correo", "Sin teléfono", ["Le llega un correo corto de María y pasa a Remarketing por correo."]),
  P("whatsapp", "e", 0, 1, "Entrada 2: nos escribe por WhatsApp", "Directo, sin formulario", ["María Recepción le pregunta qué busca y, si es de manipuladores, sigue María Hovmand sin que se note."]),
  P("abandono_seq", "e", 2, 1, "Le escribimos por WhatsApp", "Si no contesta en 3 h, lo llamamos", ["Saludo corto por WhatsApp. Si contesta, sigue por ahí; si no, María lo llama a las 3 horas (9 a 17 h)."], { msg: "Hola Juan, soy María de Neisstech, ¿cómo estás?" }),
  P("abandono_form", "e", 3, 1, "Vuelve y termina el formulario", "María lo llama al tiro", ["Se le trata como un formulario completo."]),

  P("llamada1", "c", 1, 0, "María lo llama", "Al tiro, a cualquier hora", ["Confirma con quién habla, se presenta con el motivo y espera."], { msg: "Hola, ¿hablo con Juan Pérez?", prueba: { caso: "formulario" } }),

  P("conversa", "v", 1, 0, "Contesta y conversan", "Primera vez o ya conocía", ["Le pregunta si está evaluando esto por primera vez o ya conocía la solución, y reacciona.", "Si no conocía, le explica en dos frases qué hacen los equipos. Nunca da precios: lleva a la reunión."]),
  P("otra", "v", 0, 0, "Contesta otra persona", "Sigue con ella y quedan 2 contactos", ["Le da contexto en simple, pregunta nombre y cargo y sigue con ella hacia la reunión.", "Siempre pide el número o correo correcto de quien dejó los datos: quedan dos contactos en el ARM."]),
  P("despues", "v", 0, 1, "Pide que lo llamen otro día", "Aunque sea en semanas o meses", ["María guarda el día y la hora y lo llama ahí (hasta 5 meses)."]),
  P("porwa", "v", 2, 1, "Pide seguir por WhatsApp", "Prefiere por escrito", ["Le llega un WhatsApp y siguen por ahí, sin llamadas."], { est: "meta", msg: "Hola Juan, soy María de Neisstech. Te escribo por aquí como quedamos en la llamada. Vemos un horario para la reunión?" }),
  P("noagenda", "v", 3, 1, "Conversan pero no agenda", "Quedó en el aire", ["María lo retoma a las 24 horas desde lo último que se habló (hasta 3 veces).", "Si en 7 días no avanza, pasa a Remarketing."]),

  P("agenda", "a", 1, 0, "Agenda la reunión", "Un horario real a la vez", ["Ofrece un horario libre; si no le sirve, el siguiente.", "Pide solo los datos que faltan y confirma."]),

  P("confirmacion", "p", 1, 0, "Le confirmamos la reunión", "Apenas se agenda", ["Invitación al correo y un WhatsApp de confirmación.", "Queda listo su link para reagendar con un toque."], { msg: "Hola Juan, quedó agendada tu reunión con Neisstech para el jueves 10 de diciembre a las 9. Te llegó la invitación a tu correo. Si necesitas cambiarla, responde este mensaje." }),
  P("prereunion", "p", 2, 0, "El día antes: ¿te sigue acomodando?", "El día hábil anterior", ["Con el día bien dicho y el link para cambiar la hora con un toque."], { msg: "Hola Juan, te escribo por la reunión de mañana a las 9 por los manipuladores. ¿Te sigue acomodando? Si prefieres cambiarla, aquí eliges otro horario con un toque: [link] y queda listo." }),
  P("mismodia", "p", 3, 0, "El día de la reunión: recordatorio", "En la mañana y 5 minutos antes", ["Buenos días con el link y el aviso de que empieza."]),
  P("pregunta", "p", 1, 1, "Nos escribe antes de la reunión", "Pregunta algo o manda fotos", ["\"Se lo paso al ejecutivo para que llegue con eso visto.\""]),
  P("reagenda", "p", 2, 1, "Quiere cambiar la hora", "Con el link o por WhatsApp", ["Elige otro horario y la reunión se mueve sola."]),
  P("cancela", "p", 3, 1, "Cancela la reunión", "Sin nueva fecha", ["María lo llama para entender qué pasó y dejar otra fecha. Si no atiende, entra a Si no contesta."], { prueba: { caso: "cancelo" } }),

  P("reunion", "r", 3, 0, "Se conecta y se hace la reunión", "Con un ejecutivo", ["Queda grabada y resumida; desde aquí sigue Claudio."]),
  P("noshow", "r", 3, 1, "No se conecta", "María lo llama a los 10 minutos", ["\"Ya estamos dentro\" con el link y, si no entra, María lo llama para saber qué pasó y reagendar. Si no atiende, entra a Si no contesta."], { est: "joaco", prueba: { caso: "no_show" } }),
  P("tarde", "r", 2, 1, "Se conecta tarde", "La reunión sigue", ["Se anula la llamada de María."], { est: "joaco" }),

  P("humano", "x", 0, 0, "Pide una persona", "", ["Aviso al equipo para que un ejecutivo lo llame hoy."], { tipo: "salida" }),
  P("nocal", "x", 1, 0, "No califica", "", ["Muy chico o fuera de Chile: se cierra con el motivo."], { tipo: "salida" }),
  P("nointeres", "x", 2, 0, "Dice que no le interesa", "", ["Después de preguntar qué cambió y ofrecer verlo más adelante. Pasa a la nutrición mensual de Remarketing, sin llamadas."], { tipo: "salida" }),
  P("nocontactar", "x", 3, 0, "Pide que no lo contacten", "", ["Nadie le escribe ni le llama nunca más."], { tipo: "salida" }),

  // ── SI NO CONTESTA ── (estándar: 6 a 8 intentos en varios canales, rápido al principio y espaciados después; si contesta, vuelve a la conversación)
  P("snc1", "c", 5, 0, "No contesta la primera llamada", "WhatsApp corto y otra llamada a la hora", ["Un WhatsApp corto al tiro y una segunda llamada una hora después."], { msg: "Hola Juan, soy María de Neisstech, por los manipuladores que consultaste. ¿Te llamo más tarde o prefieres que sigamos por aquí?" }),
  P("snc2", "c", 5, 1, "Lo llamamos 1 vez al día", "7 días hábiles, cada día a otra hora", ["Una llamada por día entre 9 y 17 h, a distinta hora.", "Entre medio, un correo el día 3 y un WhatsApp el día 5 (propuesta), para que no sean solo llamadas."], { prueba: { caso: "dias" } }),
  P("telmalo", "c", 6, 1, "El número no funciona", "Tres llamadas fallidas", ["Pasa a una persona para revisar el teléfono."]),
  P("snc_d5", "v", 5, 0, "Día 5 · WhatsApp: ¿mañana o tarde?", "Propuesta · para no ser solo llamadas", ["Le pregunta a qué hora le acomoda que lo llamemos, con botones para contestar con un toque."], { est: "propuesta", wa: { plantilla: "maria_manipuladores_snc_dia5 (borrador)", texto: "Hola Juan, te he llamado un par de veces por los manipuladores. Te llamo en la mañana o en la tarde?", botones: ["En la mañana", "En la tarde", "Mejor por WhatsApp"] } }),
  P("snc_fin", "v", 5, 1, "7 días sin contestar", "Deja de llamar", ["Pasa a Remarketing al día hábil siguiente."]),
  P("snc_vuelve", "v", 6, 1, "Contesta en cualquier momento", "Vuelve al embudo principal", ["Se cortan las llamadas y María conversa desde donde quedó."]),
  P("snc_d3", "c", 6, 0, "Día 3 · correo con el video", "Propuesta · para no ser solo llamadas", ["Un correo corto con el video de cómo funciona y la opción de responder con un horario."], { est: "propuesta", correo: { asunto: "Te intenté llamar por los manipuladores", url: "app/correos/snc-dia3-te-llame.html" } }),

  // ── REMARKETING ── (propuesta, estándar de la industria: segmentar por por qué se enfrió, aportar valor antes de pedir la reunión,
  // prueba social, oferta con plazo real y nutrición larga; cada toque con un trabajo distinto; anuncios a la misma lista en paralelo)
  P("rm1", "v", 8, 0, "Toque 1 · Video del equipo", "Día 1 · WhatsApp", ["Un video corto real: en una planta en Chile una sola persona mueve la carga con el equipo.", "Una pregunta sobre su operación, sin pedir la reunión todavía."], { est: "propuesta", wa: { plantilla: "maria_manipuladores_rmk_video (borrador)", media: { tipo: "video", src: "https://soluciones.neisstech.com/video/hovmand-terreno-vertical-poster.jpg" }, texto: "Hola Juan, soy María de Neisstech. Te dejo un video corto de cómo trabaja el equipo en una planta en Chile: una sola persona mueve la carga sin levantarla. En tu operación qué se mueve a mano hoy?", botones: ["Quiero verlo", "Más adelante"] } }),
  P("rm2", "v", 8, 1, "Toque 2 · Correo: ley del saco", "Día 4 · educar", ["El máximo legal de carga a mano (25 kg) y un chequeo rápido de su operación, con fotos de antes y después.", "Botones para agendar o ver cómo funciona."], { est: "propuesta", correo: { asunto: "¿Tu operación cumple con la ley del saco?", url: "app/correos/rmk-toque2-ley-del-saco.html" } }),
  P("rm3", "a", 8, 0, "Toque 3 · Caso real", "Día 8 · WhatsApp, prueba social", ["Foto real de una planta de bebidas en Chile usando el equipo, sin nombrar a la empresa."], { est: "propuesta", wa: { plantilla: "maria_manipuladores_rmk_caso (borrador)", media: { tipo: "imagen", src: "https://soluciones.neisstech.com/images/bobinas/ccu-3-lleva.jpg" }, texto: "Hola Juan, te muestro un caso real. En una planta de bebidas en Chile los operadores mueven los rollos con este equipo, sin levantarlos a mano. Te tinca ver cómo quedaría en tu operación?", botones: ["Sí, veámoslo", "Ahora no"] } }),
  P("rm4", "p", 8, 0, "Toque 4 · Precio especial", "Día 14 · correo, con plazo real", ["Un precio especial solo para quienes consultaron, con fecha límite (sin decir cuánto: se ve en la reunión)."], { est: "propuesta", correo: { asunto: "Un precio especial por haber consultado", url: "app/correos/rmk-toque4-precio-especial.html" } }),
  P("rm5", "p", 8, 1, "Toque 5 · Vence el precio especial", "Día 21 · WhatsApp", ["Aviso corto de que el precio especial vence y la reunión con un toque."], { est: "propuesta", wa: { plantilla: "maria_manipuladores_rmk_vence (borrador)", texto: "Hola Juan, te recuerdo que el precio especial por los manipuladores vale hasta el viernes 19. Lo vemos esta semana con un ejecutivo?", botones: ["Sí, agendemos", "Más adelante"] } }),
  P("rm6", "r", 8, 0, "Nutrición mensual", "Un contenido útil al mes, 6 meses", ["Mes 1 · WhatsApp: sirve para distintas cargas.", "Mes 2 · correo: 3 señales de que tu operación necesita un manipulador.", "Mes 3 · WhatsApp: video de otra operación.", "Mes 4 · correo: la ley del saco, recordatorio.", "Mes 5 · WhatsApp: caso real.", "Mes 6 · correo: volvemos con el precio especial.", "Si responde o vuelve a la página, María lo llama."], { est: "propuesta", wa: { plantilla: "maria_manipuladores_nutri_cargas (borrador) · mes 1", media: { tipo: "imagen", src: "https://soluciones.neisstech.com/images/hovmand/heroe-v2.jpg" }, texto: "Hola Juan, una consulta que nos hacen harto: sirve para distintas cargas? Sí, el agarre se adapta a lo que muevan. Si en algún momento lo quieren ver, me escribes por aquí", botones: ["Quiero verlo"] }, correo: { asunto: "3 señales de que tu operación necesita un manipulador", url: "app/correos/nutricion-mes2-senales.html" } }),
  P("rm_meta", "r", 9, 0, "Anuncios solo para esta lista", "En paralelo, en Instagram y Facebook", ["Audiencia de Meta con estos contactos: ven el caso real y la oferta mientras dura la secuencia."], PROP),
  P("rm_vuelve", "a", 9, 0, "Responde o vuelve a la página", "Vuelve al embudo principal", ["La secuencia se corta y María conversa (o lo llama si volvió a la página)."], PROP),
  P("sinresp", "x", 8, 0, "Nunca contestó", "", ["Después de 6 meses de nutrición sin respuesta, queda cerrado; más adelante lo retoma Sofía."], { tipo: "salida" }),
];

// [desde, hasta, etiqueta, tipo]: eje (camino principal), rama, sale (se cae), vuelve (regresa), baja/bajo (curvas hacia abajo).
const FLECHAS_HOV = [
  // principal
  ["anuncio", "landing", "", "eje"], ["landing", "llamada1", "al tiro", "eje"], ["llamada1", "conversa", "contesta", "eje"], ["conversa", "agenda", "", "eje"],
  ["agenda", "confirmacion", "", "eje"], ["confirmacion", "prereunion", "", "eje"], ["prereunion", "mismodia", "", "eje"], ["mismodia", "reunion", "", "eje"],
  ["whatsapp", "conversa", "es de manipuladores", "rama"],
  ["landing", "abandono", "lo deja a medias", "rama"], ["abandono", "abandono_seq", "", "rama"], ["abandono_seq", "abandono_form", "vuelve a la página", "rama"],
  ["abandono_seq", "llamada1", "3 h sin respuesta", "rama"], ["abandono_form", "llamada1", "", "vuelve"], ["abandono", "abandono_correo", "solo correo", "rama"],
  ["llamada1", "otra", "contesta otro", "rama"], ["otra", "conversa", "", "rama"], ["conversa", "despues", "", "rama"], ["despues", "llamada1", "a la hora que pidió", "vuelve"],
  ["conversa", "porwa", "", "rama"], ["conversa", "noagenda", "", "rama"],
  ["confirmacion", "pregunta", "", "rama"], ["prereunion", "reagenda", "otra hora", "rama"], ["reagenda", "mismodia", "", "rama"], ["prereunion", "cancela", "", "rama"],
  ["reunion", "noshow", "no se conecta", "rama"], ["noshow", "tarde", "", "rama"],
  ["conversa", "humano", "", "sale"], ["conversa", "nocal", "", "sale"], ["conversa", "nointeres", "", "sale"], ["conversa", "nocontactar", "", "sale"],
  // hacia Si no contesta y de vuelta
  ["llamada1", "snc1", "no contesta", "rama"], ["snc1", "snc2", "", "rama"], ["snc2", "telmalo", "", "rama"], ["telmalo", "humano", "", "sale"],
  ["snc2", "snc_d3", "día 3", "rama"], ["snc_d3", "snc_d5", "día 5", "rama"], ["snc_d5", "snc_fin", "", "rama"], ["snc_fin", "snc_vuelve", "", "rama"], ["snc_vuelve", "conversa", "vuelve", "vuelve"],
  ["cancela", "snc1", "no atiende", "vuelve"], ["noshow", "snc1", "no atiende", "vuelve"],
  // hacia Remarketing y de vuelta
  ["snc_fin", "rm1", "7 días sin respuesta", "rama"], ["noagenda", "rm1", "7 días sin avanzar", "rama"], ["porwa", "rm1", "7 días sin respuesta", "rama"],
  ["abandono_correo", "rm2", "por correo", "rama"], ["nointeres", "rm6", "solo nutrición", "vuelve"],
  ["rm1", "rm2", "", "rama"], ["rm2", "rm3", "", "rama"], ["rm3", "rm4", "", "rama"], ["rm4", "rm5", "", "rama"], ["rm5", "rm6", "", "rama"], ["rm6", "sinresp", "6 meses", "sale"],
  ["rm1", "rm_meta", "", "baja"], ["rm3", "rm_vuelve", "", "rama"], ["rm_vuelve", "conversa", "vuelve", "vuelve"],
];

export const CASOS = { hovmand: { carriles: CARRILES_HOV, pasos: PASOS_HOV, flechas: FLECHAS_HOV, columnas: COLUMNAS_HOV } };
