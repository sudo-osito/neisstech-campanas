// Flujo del lead · vista "Todos los casos" (9-dic-2026, Max: "todos los casos posibles mapeados y trabajados, todos los caminos,
// los caminos de caminos… necesito verlo de una manera más visual"). Mismo lienzo que el resumen (flujo-mapa.js): cada caso es un
// paso conectado, con su estado real hoy, qué pasa, el mensaje exacto que sale y su botón de prueba.
// est: activo = funcionando en Nexor · meta = la plantilla espera la aprobación de Meta · joaco = el cambio espera que Joaquín lo publique.
// Los ids que se repiten con el resumen (llamada1, conversa, agenda, dias, remarketing, abandono_seq, prereunion, reagenda, reunion, noshow,
// humano, nocal, nointeres, sinresp) reciben el conteo de leads de la campaña.

const CARRILES_HOV = [
  { id: "e", t: "Cómo entra", s: "Las puertas de entrada", c: "#64748B", filas: 3 },
  { id: "m", t: "La llamada", s: "Cómo puede terminar", c: "#056CF2", filas: 2 },
  { id: "s", t: "Si no contesta", s: "La semana de llamadas", c: "#2563EB", filas: 2 },
  { id: "k", t: "Remarketing", s: "Mensajes distintos, sin llamadas", c: "#7C3AED", filas: 2 },
  { id: "p", t: "Antes de la reunión", s: "Se queda con María", c: "#0E7490", filas: 2 },
  { id: "r", t: "La reunión", s: "Aquí entra Claudio", c: "#0F766E", filas: 2 },
  { id: "x", t: "Se cae del camino", s: "Cada salida, con su motivo", c: "#B42318", filas: 1 },
];

const SEG = "Hola Juan, soy María de Neisstech, por los manipuladores que consultaste. ¿Te llamo más tarde o prefieres que sigamos por aquí?";
const P = (id, l, c, f, t, r, d, x = {}) => ({ id, l, c, f, t, r, d, est: "activo", ...x });

const PASOS_HOV = [
  // Cómo entra
  P("landing", "e", 0, 0, "Envía el formulario", "En la página de manipuladores", ["Deja nombre, empresa, cargo, teléfono y correo.", "Entra a María Hovmand · Prospección con la ficha de la campaña."], { prueba: { caso: "formulario" } }),
  P("dup_wa", "e", 1, 1, "Escribió por WhatsApp al mismo tiempo", "En los 3 minutos después de enviar", ["No se le llama: sigue la conversación por WhatsApp y no se le saluda dos veces."]),
  P("dup", "e", 2, 1, "Ya existía en Nexor", "Mismo correo o teléfono", ["No se duplica: sigue el lead que ya existía.", "Si ya tiene reunión, no se le llama: María solo lo acompaña hasta la reunión."]),
  P("abandono", "e", 0, 1, "Deja el formulario a medias", "Alcanzó a dejar su teléfono", ["Se crea el lead con lo que escribió y los datos que faltan.", "Sin nombre se saluda sin nombre, nunca \"Cliente\" ni \"Desconocido\"."], { prueba: { caso: "abandono" } }),
  P("abandono_seq", "e", 1, 2, "Primero se le escribe", "WhatsApp altiro", ["Le llega un saludo corto por WhatsApp.", "Si contesta, María sigue por WhatsApp y no se le llama, salvo que lo pida.", "Si no contesta en 3 horas, María lo llama (lunes a viernes, 9 a 17 h)."], { msg: "Hola Juan, soy María de Neisstech, ¿cómo estás?" }),
  P("abandono_form", "e", 2, 2, "Después sí envía el formulario", "Sale de Abandonos", ["Recibe la llamada inmediata como cualquier formulario (arreglado el 9-dic: antes quedaba pegado en Abandonos)."]),
  P("abandono_correo", "e", 3, 2, "Solo dejó el correo", "Sin teléfono", ["Le llega un correo corto de María con el link de la página.", "Si no responde en 5 días, sigue con el correo de Remarketing."]),
  P("whatsapp", "e", 2, 0, "Escribe directo por WhatsApp", "Sin pasar por el formulario", ["María Recepción le pregunta qué necesita.", "Si es de manipuladores, pasa a María Hovmand sin que se note (arreglado el 9-dic: antes caía en la María general, con el prompt antiguo)."]),

  // La llamada
  P("llamada1", "m", 1, 0, "María lo llama", "Al tiro, a cualquier hora", ["Formulario: al tiro, cualquier día y a cualquier hora (el único caso fuera de horario).", "Confirma con quién habla, se presenta con el motivo y espera."], { msg: "Hola, ¿hablo con Juan Pérez?", prueba: { caso: "formulario" } }),
  P("conversa", "m", 2, 0, "Conversa", "Primera vez o ya conocía", ["Le pregunta si está evaluando esto por primera vez o ya conocía la solución, y reacciona a lo que dice.", "Si no conocía, le explica en dos frases qué hacen los equipos.", "Nunca da precios: lleva a la reunión."], { msg: "Mira, te habla María, de Neisstech. Te llamaba porque nos dejaste tus datos en una publicación de manipuladores de bobinas. ¿Te acuerdas?" }),
  P("agenda", "m", 3, 0, "Agenda la reunión", "Un horario real a la vez", ["Ofrece un horario libre del calendario; si no le sirve, el siguiente, hasta llegar a un acuerdo.", "Pide solo los datos que faltan (correo de la empresa, comuna) y confirma.", "Si la agenda falla: \"te confirmamos hoy mismo\" y avisa al equipo."]),
  P("otra", "m", 1, 1, "Contesta otra persona", "No es quien dejó los datos", ["Le pregunta quién es, su cargo y si lo quiere ver él o le pasa el número correcto.", "Si es número equivocado, se despide y no se le contacta más."]),
  P("despues", "m", 2, 1, "\"Llámame el jueves\"", "Ahora no puede", ["María pregunta a qué hora y lo llama a esa hora, aunque sea en semanas o meses (hasta 5 meses; antes se perdía a los 10 días)."]),
  P("porwa", "m", 3, 1, "\"Escríbeme por WhatsApp\"", "Prefiere por escrito", ["Le llega un WhatsApp y sigue por ahí, sin llamadas.", "Si no responde en 7 días, pasa a Remarketing."], { est: "meta", msg: "Hola Juan, soy María de Neisstech. Como quedamos en la llamada, te escribo por aquí por los manipuladores. ¿Te parece si vemos un horario para la reunión con el ejecutivo?" }),
  P("noagenda", "m", 4, 1, "Conversa pero no agenda", "Quedó en el aire", ["A las 24 horas sin respuesta, María lo retoma por WhatsApp desde lo último que se habló (hasta 3 veces).", "Si en 7 días no avanza, pasa a Remarketing."]),

  // Si no contesta
  P("wa_seg", "s", 1, 0, "Un WhatsApp corto", "Apenas no contesta", ["Un solo mensaje, y la segunda llamada una hora después."], { msg: SEG }),
  P("llamada2", "s", 2, 0, "Segunda llamada", "Una hora después", ["Si contesta, sigue la conversación normal."]),
  P("dias", "s", 3, 0, "Una llamada por día", "Una semana, a distinta hora", ["Una llamada por día hábil durante una semana: 15, 11, 16, 10, 14, 12 y 9 h.", "Si escribe por WhatsApp en cualquier momento, las llamadas se cortan.", "Nunca fines de semana ni feriados, nunca dos llamadas en menos de 5 minutos, máximo 10 en total."], { prueba: { caso: "dias" } }),
  P("espera", "s", 4, 0, "Pasa a Remarketing", "Al día hábil siguiente, 10:00", ["Terminó la semana sin respuesta: deja de llamar y sigue por mensajes."]),
  P("sinwa", "s", 2, 1, "No tiene WhatsApp", "Solo llamadas", ["Los pasos de WhatsApp se saltan solos; las llamadas siguen igual."]),
  P("telmalo", "s", 3, 1, "El número falla siempre", "Tres llamadas fallidas", ["Pasa a Necesita una persona para revisar el teléfono (antes quedaba reintentando para siempre)."]),

  // Remarketing
  P("remarketing", "k", 1, 0, "WhatsApp con algo nuevo", "Día 0", ["Un solo dueño: Nexor ya no manda mensajes por su cuenta en este flujo.", "Nunca el mismo mensaje dos veces."], { est: "meta", msg: "Hola Juan, soy María de Neisstech, por los manipuladores de carga. Te cuento algo corto: no son solo para bobinas, también hay para tambores, sacos y cajas. ¿Qué es lo que más mueven ustedes?", prueba: { caso: "remarketing" } }),
  P("rmk_correo", "k", 2, 0, "Correo", "3 días hábiles después", ["Asunto: Lo de los manipuladores. Link a la página con fotos y videos y la reunión cortita."], { msg: "Te escribo por los manipuladores de carga que consultaste en Neisstech. Por si te sirve, aquí hay fotos y videos de cómo funcionan. Con uno de nuestros ejecutivos ves en una reunión cortita cuál calza con lo que mueven ustedes. ¿Te acomoda esta semana o la próxima?" }),
  P("rmk2", "k", 3, 0, "WhatsApp: ¿más adelante?", "3 días hábiles después", ["Le da la opción de verlo en otro mes, sin presión."], { est: "meta", msg: "Hola Juan, te escribe María de Neisstech. Si ahora no es buen momento para ver lo de los manipuladores, no hay problema. ¿Te parece si lo vemos más adelante? Dime un mes y te escribo ahí." }),
  P("rmk3", "k", 4, 0, "WhatsApp de cierre", "4 días hábiles después", ["Deja la puerta abierta y deja de escribir."], { est: "meta", msg: "Hola Juan, María de Neisstech otra vez. Por ahora no te escribo más por los manipuladores. Si más adelante lo quieren ver, me escribes por aquí y lo coordinamos altiro." }),
  P("rmk_resp", "k", 2, 1, "Responde", "En cualquier momento", ["La secuencia se corta y María conversa desde lo que dijo.", "Si pide que lo llamen, vuelve la semana de llamadas."]),

  // Antes de la reunión
  P("confirmacion", "p", 3, 0, "Confirmación", "Apenas se agenda", ["Invitación al correo y un WhatsApp de confirmación, sin nombres de nadie del equipo.", "Queda listo su link para reagendar con un toque.", "Ya no salen los catálogos de remarketing (espera a Joaquín)."], { msg: "Hola Juan, quedó agendada tu reunión con Neisstech para el jueves, 10 de diciembre a las 09:00. Te llegó la invitación a tu correo. Si necesitas cambiarla, responde este mensaje." }),
  P("prereunion", "p", 4, 0, "¿Te sigue acomodando?", "El día hábil anterior", ["Entre 10 y 17 h, con el día dicho bien (\"mañana\", \"el lunes 15\").", "No sale si agendó hace menos de 3 horas ni si él mismo ya la movió.", "Si responde \"sí\": \"Buena, ahí nos vemos.\" Nada más."], { msg: "Hola Juan, te escribo por la reunión de mañana a las 09:00 por los manipuladores. ¿Te sigue acomodando? Si prefieres cambiarla, aquí eliges otro horario con un toque: [link] y queda listo." }),
  P("mismodia", "p", 5, 0, "El mismo día", "En la mañana y 5 minutos antes", ["Buenos días con el link de la reunión y el aviso de que empieza."], { msg: "Buenos días, Juan. Te recuerdo que hoy a las 09:00 tenemos nuestra reunión. Puedes entrar desde aquí: [link]. Cualquier consulta, me avisas por este medio." }),
  P("pregunta", "p", 3, 1, "Pregunta o manda fotos", "Antes de la reunión", ["\"Se lo paso al ejecutivo para que llegue con eso visto.\"", "Precio o algo técnico: lo ve el ejecutivo en la reunión."]),
  P("reagenda", "p", 4, 1, "Cambia la hora", "Con el link o por WhatsApp", ["Toca el link, ve los horarios libres y elige uno: la reunión se mueve sola en el calendario y en Nexor.", "O se lo pide a María por WhatsApp y ella la mueve."]),
  P("cancela", "p", 5, 1, "Cancela la reunión", "Por WhatsApp o en el calendario", ["Por WhatsApp: María pregunta qué pasó y ofrece moverla.", "Desde el calendario sin decir nada: en menos de 30 minutos María lo llama para entender qué pasó y dejar otra fecha."], { prueba: { caso: "cancelo" } }),

  // La reunión
  P("reunion", "r", 6, 0, "La reunión ocurre", "Con un ejecutivo", ["Queda grabada y resumida; el equipo aprueba y decide el camino. Desde aquí sigue Claudio."], { prueba: { pasos: "Haz una reunión de prueba y revisa que después llegue el resumen." } }),
  P("noshow", "r", 6, 1, "No entra", "Ya estamos dentro, y la llamada", ["A los 3 y 8 minutos: \"ya estamos dentro\" con el link.", "Si no entra, se marca el no-show y María lo llama en 10 minutos para saber qué pasó y reagendar.", "Si no contesta, vuelve la semana de llamadas."], { est: "joaco", msg: "Hola Juan, ¿cómo estás? Ya estamos dentro de la reunión y te esperamos. Te dejo nuevamente el enlace por si lo necesitas: [link]. Quedamos atentos.", prueba: { caso: "no_show" } }),
  P("tarde", "r", 7, 1, "Llega tarde", "Ya está en la sala", ["Se anula la llamada de María y la reunión sigue."], { est: "joaco" }),

  // Se cae del camino
  P("humano", "x", 1, 0, "Pide una persona", "", ["Pasa a Necesita una persona con el motivo y llega el aviso por Telegram para que un ejecutivo lo llame hoy."], { tipo: "salida" }),
  P("nocal", "x", 2, 0, "No califica", "", ["Muy chico o fuera de Chile: se cierra con el motivo anotado."], { tipo: "salida" }),
  P("nointeres", "x", 3, 0, "No le interesa", "", ["Solo después de preguntar qué cambió y ofrecer verlo más adelante.", "Si dijo que no dos veces: 2 WhatsApp suaves, uno por semana, sin llamadas."], { tipo: "salida" }),
  P("nocontactar", "x", 4, 0, "No me contacten más", "", ["Nadie le escribe ni le llama nunca más, de ningún flujo."], { tipo: "salida" }),
  P("sinresp", "x", 5, 0, "Nunca contestó", "", ["Después de Remarketing queda en Sin respuesta; más adelante lo retoma Sofía."], { tipo: "salida" }),
];

// [desde, hasta, etiqueta, tipo]: eje (camino principal), rama, sale (se cae), vuelve (regresa atrás), baja/bajo (curvas hacia abajo).
const FLECHAS_HOV = [
  ["landing", "llamada1", "al tiro", "eje"], ["llamada1", "conversa", "contesta", "eje"], ["conversa", "agenda", "", "eje"], ["agenda", "confirmacion", "", "eje"],
  ["confirmacion", "prereunion", "", "eje"], ["prereunion", "mismodia", "", "eje"], ["mismodia", "reunion", "", "eje"],
  ["landing", "dup_wa", "", "rama"], ["landing", "dup", "", "rama"],
  ["abandono", "abandono_seq", "", "rama"], ["abandono_seq", "llamada1", "3 h sin respuesta", "rama"], ["abandono", "abandono_form", "", "bajo"], ["abandono_form", "llamada1", "", "vuelve"],
  ["abandono", "abandono_correo", "solo correo", "bajo"], ["abandono_correo", "rmk_correo", "5 días", "baja"],
  ["whatsapp", "conversa", "Recepción lo deriva", "rama"],
  ["llamada1", "otra", "", "rama"], ["conversa", "despues", "", "rama"], ["conversa", "porwa", "", "rama"], ["conversa", "noagenda", "", "rama"],
  ["despues", "llamada1", "a la hora que pidió", "vuelve"], ["porwa", "remarketing", "7 días", "baja"], ["noagenda", "remarketing", "7 días", "baja"],
  ["llamada1", "wa_seg", "no contesta", "baja"], ["wa_seg", "llamada2", "", "rama"], ["llamada2", "dias", "no contesta", "rama"], ["dias", "espera", "", "rama"],
  ["llamada2", "sinwa", "", "rama"], ["dias", "telmalo", "", "rama"], ["dias", "conversa", "contesta", "vuelve"],
  ["espera", "remarketing", "", "baja"], ["remarketing", "rmk_correo", "", "rama"], ["rmk_correo", "rmk2", "", "rama"], ["rmk2", "rmk3", "", "rama"],
  ["remarketing", "rmk_resp", "", "rama"], ["rmk_resp", "conversa", "", "vuelve"],
  ["confirmacion", "pregunta", "", "rama"], ["prereunion", "reagenda", "otra hora", "rama"], ["reagenda", "mismodia", "", "rama"], ["prereunion", "cancela", "", "rama"],
  ["cancela", "llamada1", "María lo llama", "vuelve"],
  ["reunion", "noshow", "no entra", "rama"], ["noshow", "tarde", "", "rama"], ["noshow", "llamada1", "María lo llama", "vuelve"],
  ["conversa", "humano", "", "sale"], ["conversa", "nocal", "", "sale"], ["conversa", "nointeres", "", "sale"], ["conversa", "nocontactar", "", "sale"],
  ["telmalo", "humano", "", "sale"], ["rmk3", "sinresp", "", "sale"],
];

export const CASOS = { hovmand: { carriles: CARRILES_HOV, pasos: PASOS_HOV, flechas: FLECHAS_HOV } };
