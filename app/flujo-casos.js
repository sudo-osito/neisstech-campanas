// Flujo del lead · vista "Todos los casos" (9-dic-2026). Plan para evaluar ANTES de construir (Max).
// Embudos lado a lado y cada uno con SUS etapas (Max: "cada uno debería seguir su propia etapa, no las de la principal; no hace sentido
// tener reunión en remarketing; cada etapa del remarketing debe tener su posible reingreso al flujo").
// En Si no contesta y Remarketing, cada etapa tiene a su derecha "si responde": qué hace el lead y a qué etapa del principal vuelve.
// est: activo = funcionando hoy · meta / joaco = listo y esperando a Meta o a Joaquín · propuesta = el plan, aún no está en el flujo real.
// Reglas de los mensajes (Max): nunca el nombre de un cliente (CCU = "una planta de bebidas en Chile"); la oferta es "un precio especial" sin
// decir cuánto; nada de "no te escribo más"; el lead siempre tiene WhatsApp; los WhatsApp NUNCA llevan respuestas precargadas (botones):
// tiene que sentirse siempre como una conversación con una persona (Max, 9-dic).

const IMG = "https://soluciones.neisstech.com";
const COLUMNAS_HOV = [
  { c0: 0, c1: 1, t: "WhatsApp directo · Neisstech", s: "General: no viene de una campaña", color: "#16A34A" },
  { c0: 3, c1: 6, t: "Campaña · Manipuladores", s: "Del anuncio a la reunión", color: "#056CF2" },
  { c0: 8, c1: 9, t: "Reagendar", s: "Si no puede, elige otra hora", color: "#0E7490" },
  { c0: 11, c1: 12, t: "Si no contesta", s: "Una semana insistiendo con orden", color: "#D97706" },
  { c0: 14, c1: 15, t: "Remarketing · WhatsApp", s: "Mensajes cortos, como conversación", color: "#7C3AED" },
  { c0: 17, c1: 18, t: "Remarketing · Correo", s: "Correos con diseño y una sola acción", color: "#9333EA" },
];
const CARRILES_HOV = [
  // WhatsApp directo · Neisstech (Max, 9-dic: "si llegó a WhatsApp no llegó de ninguna campaña: entra por un flujo más general de Neisstech:
  // consultoría, casos específicos, todas las soluciones")
  { id: "w0", col: 0, t: "Entrada", s: "Escribe sin venir de una campaña", c: "#16A34A", filas: 1 },
  { id: "w1", col: 0, t: "Entender qué busca", s: "Una pregunta, como persona", c: "#16A34A", filas: 1 },
  { id: "w2", col: 0, t: "Qué necesita", s: "Cada caso a su camino", c: "#16A34A", filas: 3 },
  { id: "w3", col: 0, t: "Reunión o persona", s: "El objetivo", c: "#16A34A", filas: 1 },
  // Embudo principal
  { id: "e", col: 1, t: "Entrada", s: "El anuncio de la campaña", c: "#64748B", filas: 2 },
  { id: "c", col: 1, t: "Primer contacto", s: "María llama al tiro", c: "#056CF2", filas: 1 },
  { id: "v", col: 1, t: "Conversación", s: "Entiende y propone la reunión", c: "#2563EB", filas: 2 },
  { id: "a", col: 1, t: "Reunión agendada", s: "El objetivo de María", c: "#1D4ED8", filas: 1 },
  { id: "p", col: 1, t: "Antes de la reunión", s: "Se queda con María", c: "#0E7490", filas: 2 },
  { id: "r", col: 1, t: "Reunión", s: "Aquí entra Claudio", c: "#0F766E", filas: 2 },
  { id: "x", col: 1, t: "Se cae del camino", s: "Cada salida con su motivo", c: "#B42318", filas: 1 },
  // Reagendar (Max: "un funnel nuevo donde en distintas situaciones entran en distintos lugares, así no llenamos el principal")
  { id: "g0", col: 2, t: "Entrada", s: "Cada situación entra en su lugar", c: "#0E7490", filas: 2 },
  { id: "g1", col: 2, t: "Llamada a los 15 minutos", s: "Si no se conectó o canceló", c: "#0E7490", filas: 1 },
  { id: "g2", col: 2, t: "Llamada a la hora", s: "Si no contestó la anterior", c: "#0E7490", filas: 1 },
  { id: "g3", col: 2, t: "Llamada al día siguiente", s: "Último intento por teléfono", c: "#0E7490", filas: 1 },
  { id: "g4", col: 2, t: "Link para elegir otra hora", s: "Por WhatsApp", c: "#0E7490", filas: 1 },
  { id: "g5", col: 2, t: "A las 24 horas", s: "Si no eligió", c: "#0E7490", filas: 1 },
  { id: "g6", col: 2, t: "La semana siguiente", s: "Último intento antes de Remarketing", c: "#0E7490", filas: 1 },
  { id: "gx", col: 2, t: "Salida", s: "Sin nueva fecha", c: "#B45309", filas: 1 },
  // Si no contesta
  { id: "s0", col: 3, t: "Día 0", s: "No contestó la primera llamada", c: "#D97706", filas: 1 },
  { id: "s1", col: 3, t: "Días 1 a 7", s: "Una llamada al día", c: "#D97706", filas: 2 },
  { id: "s3", col: 3, t: "Día 3", s: "Correo", c: "#D97706", filas: 1 },
  { id: "s5", col: 3, t: "Día 5", s: "WhatsApp", c: "#D97706", filas: 1 },
  { id: "sx", col: 3, t: "Salida", s: "Pasa a Remarketing", c: "#B45309", filas: 1 },
  // Remarketing · WhatsApp
  { id: "k0", col: 4, t: "Entrada", s: "Por qué se enfrió", c: "#7C3AED", filas: 2 },
  { id: "k1", col: 4, t: "Mensaje 1 · día 2", s: "Mostrar", c: "#7C3AED", filas: 1 },
  { id: "k2", col: 4, t: "Mensaje 2 · día 9", s: "Prueba real", c: "#7C3AED", filas: 1 },
  { id: "k3", col: 4, t: "Mensaje 3 · día 16", s: "Precio especial", c: "#7C3AED", filas: 1 },
  { id: "k4", col: 4, t: "Mensaje 4 · día 21", s: "Vence el precio", c: "#7C3AED", filas: 1 },
  { id: "k5", col: 4, t: "Nutrición Neisstech", s: "Un mensaje al mes · otras soluciones", c: "#7C3AED", filas: 2 },
  { id: "kx", col: 4, t: "Salida", s: "Cierre sin insistir", c: "#B42318", filas: 1 },
  // Remarketing · Correo
  { id: "m0", col: 5, t: "Entrada", s: "Todos los que tienen correo", c: "#9333EA", filas: 1 },
  { id: "m1", col: 5, t: "Correo 1 · día 1", s: "El dolor", c: "#9333EA", filas: 1 },
  { id: "m2", col: 5, t: "Correo 2 · día 5", s: "Educar", c: "#9333EA", filas: 1 },
  { id: "m3", col: 5, t: "Correo 3 · día 10", s: "Prueba real", c: "#9333EA", filas: 1 },
  { id: "m4", col: 5, t: "Correo 4 · día 15", s: "Precio especial", c: "#9333EA", filas: 1 },
  { id: "m5", col: 5, t: "Correo 5 · día 20", s: "Vence el precio", c: "#9333EA", filas: 1 },
  { id: "m6", col: 5, t: "Nutrición Neisstech", s: "Un correo al mes · otras soluciones", c: "#9333EA", filas: 1 },
  { id: "mx", col: 5, t: "Salida", s: "Cierre sin insistir", c: "#B42318", filas: 1 },
];


// Tipos de llamada (9-dic, Max: "si en la reagendación vuelve a contestar, María no debe empezar con el mismo flujo de antes; hay distintos tipos de
// llamada, debemos crearlos y tenerlos mapeados"). Cada llamada del plan dice qué tipo es; María recibe la situación (SITUACIÓN) y su memoria.
const GUION = {
  primera: { t: "Primera llamada", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["Presentarse y el motivo", "Mira, te habla María, de Neisstech. Te llamaba porque nos dejaste tus datos en una publicación de manipuladores de bobinas. ¿Te acuerdas?"],
    ["Primera vez o ya conocía", "¿Estás evaluando esto por primera vez o ya conocías la solución?"],
    ["La reunión: primero el interés, después un horario real", "Lo mejor es verlo en una reunión cortita con uno de nuestros ejecutivos, ¿te parece? … Tengo el jueves a las 10, ¿te sirve?"],
    ["Solo los datos que faltan", "Oye, me fijé que me falta un dato tuyo, ¿te puedo molestar un poquito?"],
    ["Confirmar y cerrar", "Ya, listo, quedó el jueves a las 10. Te llega la invitación al correo."]] },
  abandono: { t: "Primera llamada · dejó el formulario a medias", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["Presentarse y el motivo, sin decir que no terminó", "Mira, te habla María, de Neisstech. Te llamaba porque estuviste viendo nuestra publicación de manipuladores. ¿Te acuerdas?"],
    ["Sigue como la primera llamada", "Primera vez o ya conocía, la reunión, los datos y el cierre."]] },
  dias: { t: "Seguimiento · no contestó antes", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["Decir que lo estuvo llamando, sin reproche", "Mira, te habla María, de Neisstech. Te estuve llamando estos días por los manipuladores, ¿te pillo bien ahora?"],
    ["Retomar desde donde corresponde", "Si nunca hablaron: primera vez o ya conocía. Si ya hablaron (memoria): directo a lo pendiente."],
    ["La reunión y el cierre", "Igual que la primera llamada."]] },
  programada: { t: "Llamada que pidió", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["Te llamo como quedamos", "Mira, te habla María, de Neisstech. Te llamo como quedamos, por los manipuladores. ¿Te pillo bien?"],
    ["Retomar lo último de la memoria", "La otra vez me contaste que mueven tambores en San Miguel y quedamos en ver un horario…"],
    ["Directo a la reunión", "Tengo el jueves a las 10, ¿te sirve?"],
    ["Confirmar y cerrar", "Listo, quedó. Te llega la invitación al correo."]] },
  noshow: { t: "Reagendación · no se conectó", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["El motivo, sin reproche (cambia según el intento)", "A los 15 min: \"Te llamaba porque hoy teníamos la reunión por los manipuladores y no alcanzamos a verte, ¿pasó algo?\" · A la hora: \"Te llamé hace un rato por la reunión de hoy…\" · Al día siguiente: \"Te llamo por la reunión de ayer que no alcanzamos a hacer…\""],
    ["Escuchar y reaccionar", "Ah, ya, te entiendo, pasa harto."],
    ["Otra fecha, un horario real (puede ser en semanas)", "¿Te sirve el lunes a las 11?"],
    ["Confirmar corto", "Listo, quedó el lunes a las 11. Te llega la invitación nueva."]] },
  cancelo: { t: "Reagendación · canceló", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["El motivo", "Mira, te habla María, de Neisstech. Vi que cancelaste la reunión de los manipuladores, ¿pasó algo?"],
    ["Según lo que diga", "Si fue la hora: otra fecha. Si cambió algo de fondo: qué cambió y verlo más adelante (en semanas o meses)."],
    ["Confirmar corto", "Listo, quedó. Te llega la invitación."]] },
  link: { t: "Reagendación · no eligió hora con el link", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["El motivo", "Mira, te habla María, de Neisstech. Te mandé ayer el link para elegir otra hora de la reunión, ¿la vemos ahora rapidito?"],
    ["Un horario real", "Tengo el miércoles a las 3, ¿te sirve?"],
    ["Confirmar corto", "Listo, quedó."]] },
  semana: { t: "Reagendación · la semana siguiente", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["Retomar lo pendiente, sin presión", "Mira, te habla María, de Neisstech. Te llamo por la reunión de los manipuladores que nos quedó pendiente la semana pasada, ¿la vemos esta semana?"],
    ["Un horario real", "Tengo el jueves a las 10, ¿te sirve?"],
    ["Si no es el momento", "Ya, tranqui. ¿Para cuándo crees que podrías tener un rato? (y lo deja programado, aunque sea en meses)"]] },
  remarketing: { t: "Respondió un mensaje de Remarketing", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["Retomar lo que respondió", "Mira, te habla María, de Neisstech. Te llamo porque me respondiste el mensaje del video, ¿qué es lo que mueven ustedes?"],
    ["Si respondió por el precio especial", "Te dejo anotado el precio especial y lo ves con el ejecutivo en la reunión."],
    ["La reunión y el cierre", "Tengo el jueves a las 10, ¿te sirve?"]] },
  derivado: { t: "Le pasaron este número", pasos: [
    ["Confirmar con quién habla", "Hola, ¿hablo con Juan Pérez?"],
    ["Quién le pasó el número y qué es, en simple", "Mira, te habla María, de Neisstech. Te llamo porque Pedro, de tu empresa, me pasó tu número. Dejaste tus datos por unos equipos para mover carga sin cargar el peso, ¿te acuerdas?"],
    ["Sigue como la primera llamada", "Primera vez o ya conocía, la reunión (si Pedro ya agendó, invitarlo a sumarse), los datos y el cierre."]] },
  otra: { t: "Contesta otra persona (dentro de cualquier llamada)", pasos: [
    ["Quién es", "Ah, ya. ¿Con quién hablo?"],
    ["Contexto en simple", "Te llamaba porque Juan Pérez dejó este número en una publicación de manipuladores de carga, unos equipos para mover carga sin cargar el peso. ¿Tú trabajas en Farko?"],
    ["Su cargo y seguir con él", "¿Y qué cargo tienes? … ¿Ahí mueven ese tipo de cargas?"],
    ["Siempre el contacto correcto", "Oye, y para no perderle la pista a Juan, ¿me pasas su número o su correo?"]] },
};
const CON = (g, x = {}) => ({ guion: GUION[g], ...x });
const P = (id, l, c, f, t, r, d, x = {}) => ({ id, l, c, f, t, r, d, est: "activo", ...x });
const PROP = (x = {}) => ({ est: "propuesta", ...x });
const VUELVE = (x = {}) => ({ est: "propuesta", ...x });

const PASOS_HOV = [
  // ═══ WHATSAPP DIRECTO · NEISSTECH (general, sirve para todas las campañas) ═══
  P("wa_in", "w0", 0, 0, "Escribe por WhatsApp", "Sin pasar por una campaña", ["Escribe al WhatsApp de Neisstech: por la web, una recomendación, un catálogo o porque ya nos conoce.", "No sabemos qué busca: lo atiende María de Neisstech (Recepción), no la de una campaña."]),
  P("wa_que", "w1", 0, 0, "María le pregunta qué busca", "Corto y humano", ["Una sola pregunta para entender qué necesita y para qué operación.", "Si ya lo dijo en su mensaje, no se lo vuelve a preguntar."], { msg: "Hola / cuéntame, qué necesitas?" }),
  P("wa_campana", "w2", 0, 0, "Una solución con campaña", "Manipuladores, Safety Gate, pintura, hologramas", ["Entra al embudo de esa campaña, en Conversación, sin que se note el cambio (sigue la misma María).", "Manipuladores: entra a Conversación del embudo de la izquierda."]),
  P("wa_catalogo", "w2", 1, 0, "Otra solución del catálogo", "Señalética, tableros, racks, etc.", ["María de Neisstech entiende qué necesita, cuánto y para dónde, y propone una reunión cortita con un ejecutivo."]),
  P("wa_consult", "w2", 0, 1, "Consultoría o proyecto completo", "Levantamiento, Lean, 5S, layout", ["No se vende un producto: se propone una reunión con un ejecutivo para entender el proyecto y, si corresponde, una visita."], { est: "propuesta" }),
  P("wa_cliente", "w2", 1, 1, "Ya es cliente", "Postventa, repuestos, un proyecto en curso", ["Pasa a una persona del equipo con el motivo. María no le vende nada."]),
  P("wa_cotiza", "w2", 0, 2, "Pide una cotización directa", "\"Cuánto cuesta X\"", ["María pide solo lo mínimo (qué, cuánto, dónde) y lo lleva a la reunión cortita para darle el valor correcto; si es un producto simple, lo pasa a un ejecutivo para cotizar."], { est: "propuesta" }),
  P("wa_otro", "w2", 1, 2, "No es un cliente", "Proveedor, trabajo, otro tema", ["Respuesta corta y amable, y le dice a quién escribir. No entra a ningún embudo."], { est: "propuesta" }),
  P("wa_reunion", "w3", 0, 0, "Reunión con un ejecutivo", "La agenda María de Neisstech", ["Mismos recordatorios y el mismo Reagendar que en las campañas."], { est: "propuesta" }),
  P("wa_persona", "w3", 1, 0, "Lo atiende una persona", "Con el motivo anotado", ["Aviso al equipo para que lo atienda hoy."]),

  // ═══ EMBUDO PRINCIPAL ═══
  P("anuncio", "e", 3, 0, "Entrada 1: ve el anuncio", "Instagram o Facebook", ["Ve un anuncio de manipuladores y llega a la página de la campaña."]),
  P("landing", "e", 4, 0, "Llena el formulario", "María lo llama al tiro", ["Deja nombre, empresa, cargo, teléfono y correo.", "Si además nos escribió por WhatsApp, sigue por WhatsApp y no se le saluda dos veces.", "Si ya era contacto nuestro no se duplica; si ya tiene reunión, no se le llama."], { prueba: { caso: "formulario" } }),
  P("abandono", "e", 5, 0, "Deja el formulario a medias", "Alcanzó a dejar su teléfono", ["Se crea el contacto con lo que escribió."], { prueba: { caso: "abandono" } }),
  P("abandono_correo", "e", 6, 0, "Solo dejó su correo", "Sin teléfono", ["Le llega un correo corto de María y entra a Remarketing por correo."]),
  P("abandono_seq", "e", 5, 1, "Le escribimos por WhatsApp", "Si no contesta en 3 h, lo llamamos", ["Saludo corto. Si contesta, sigue por ahí; si no, María lo llama a las 3 horas (9 a 17 h)."], { msg: "Hola Juan, soy María de Neisstech, ¿cómo estás?" , guion: GUION.abandono }),
  P("abandono_form", "e", 6, 1, "Vuelve y lo termina", "María lo llama al tiro", ["Se le trata como un formulario completo."]),

  P("llamada1", "c", 4, 0, "María lo llama", "Al tiro, a cualquier hora", ["Confirma con quién habla, se presenta con el motivo y espera."], { msg: "Hola, ¿hablo con Juan Pérez?", prueba: { caso: "formulario" } , llega: "Primera vez: sus datos del formulario (empresa, cargo, correo), qué anuncio vio y la ficha del producto. Si ya hubo contacto antes, su MEMORIA y retoma desde ahí." , guion: GUION.primera }),

  P("conversa", "v", 4, 0, "Contesta y conversan", "Primera vez o ya conocía", ["Le pregunta si está evaluando esto por primera vez o ya conocía la solución, y reacciona.", "Si no conocía, le explica en dos frases qué hacen los equipos. Nunca da precios: lleva a la reunión."]),
  P("otra", "v", 3, 0, "Contesta otra persona", "Sigue con ella: 2 contactos", ["Le da contexto, pregunta nombre y cargo y sigue con ella hacia la reunión.", "Siempre pide el contacto correcto de quien dejó los datos: quedan dos contactos en el ARM."], { llega: "Si después llama al contacto correcto: sabe quién le pasó el número y qué conversaron con esa persona." , guion: GUION.otra, guion2: GUION.derivado }),
  P("despues", "v", 3, 1, "Pide que lo llamen otro día", "Aunque sea en semanas", ["María guarda el día y la hora y lo llama ahí (hasta 5 meses)."], { llega: "Su MEMORIA: lo que conversaron, por qué pidió que lo llamaran a esa hora y en qué paso quedaron. Abre con \"te llamo como quedamos\"." , guion: GUION.programada }),
  P("porwa", "v", 5, 1, "Pide seguir por WhatsApp", "El mensaje parte donde quedó", ["Le llega un WhatsApp que retoma justo donde quedó la llamada: si recién empezaban, no se le habla de la reunión en frío.", "Cómo se elige: antes de cortar, María guarda hasta dónde llegaron (inicio, ya contó qué necesita, ya se habló de la reunión o pidió información). Si no lo guardó, se deduce de la transcripción.", "Después siguen por WhatsApp sin llamadas. Si en 7 días no responde, entra a Remarketing."], PROP({ variantes: [
    { cuando: "Recién empezaban (solo se presentaron)", plantilla: "maria_manipuladores_por_aqui_inicio (borrador)", texto: "Hola Juan, soy María de Neisstech. Te escribo por aquí como quedamos en la llamada. Qué es lo que necesitan mover?" },
    { cuando: "Ya le contó qué necesita", plantilla: "maria_manipuladores_por_aqui_necesidad (borrador)", texto: "Hola Juan, soy María de Neisstech. Te escribo por aquí como quedamos. Lo que me contaste lo ve mejor un ejecutivo contigo en una reunión cortita. Te tinca?" },
    { cuando: "Ya habían hablado de la reunión", plantilla: "maria_manipuladores_por_aqui_v2 (enviada a Meta)", texto: "Hola Juan, soy María de Neisstech. Te escribo por aquí como quedamos en la llamada. Vemos un horario para la reunión?" },
    { cuando: "Pidió información o fotos", plantilla: "maria_manipuladores_por_aqui_info (borrador)", texto: "Hola Juan, soy María de Neisstech. Como quedamos, te dejo la página con fotos y videos del equipo: soluciones.neisstech.com/hovmand . Me cuentas qué te parece?" },
  ] })),
  P("noagenda", "v", 6, 1, "Conversan pero no agenda", "Quedó en el aire", ["María lo retoma a las 24 horas desde lo último que se habló (hasta 3 veces). Si en 7 días no avanza, entra a Remarketing."]),

  P("agenda", "a", 4, 0, "Agenda la reunión", "Un horario real a la vez", ["Ofrece un horario libre; si no le sirve, el siguiente. Pide solo los datos que faltan y confirma."]),
  P("link_agendar", "a", 5, 0, "Elige él la hora con un link", "Si no se logra en el chat", ["En el peor de los casos (no se logra agendar en el chat, o prefiere elegir él), María le manda su link personal.", "Ve los horarios libres reales de los próximos días, toca uno y la reunión queda agendada. No llena nada (si no tenemos su correo, solo se lo pide para mandarle la invitación).", "Si ya tiene una reunión, la página se lo dice y le ofrece cambiar la hora.", "La página ya está hecha y probada: falta que María la use."], PROP({ wa: { plantilla: "Mensaje de María dentro del chat (no es plantilla)", texto: "Dale / aquí eliges el horario que te acomode con un toque / [link]" } })),

  P("confirmacion", "p", 4, 0, "Le confirmamos la reunión", "Apenas se agenda", ["Invitación al correo y un WhatsApp corto de confirmación, sin instrucciones (si necesita cambiarla, igual va a responder)."], { wa: { plantilla: "maria_manipuladores_reunion_agendada_v2 (enviada a Meta; reemplaza a la v1)", texto: "Hola Juan, quedó tu reunión para el jueves 10 de diciembre a las 9. Te llegó la invitación al correo con el link." } }),
  P("prereunion", "p", 5, 0, "1 día antes: le recuerda la reunión", "El día hábil anterior", ["Un recordatorio, no una pregunta: le recuerda el día y la hora.", "Si responde que no puede: entra a Reagendar y ahí recién recibe su link para elegir otra hora."], { est: "meta", wa: { plantilla: "maria_manipuladores_recordatorio_dia_antes_v1 (enviada a Meta)", texto: "Hola Juan, te recuerdo nuestra reunión de mañana a las 9 por los manipuladores. Nos vemos ahí." } }),
  P("m30", "p", 6, 0, "30 minutos antes: recordatorio", "Sea la hora que sea", ["Un recordatorio corto. Reemplaza al \"buenos días\" que hoy manda el servidor de reuniones a primera hora aunque la reunión sea en la tarde (eso se saca).", "Si responde que no puede: entra a Reagendar."], { est: "meta", wa: { plantilla: "maria_manipuladores_recordatorio_30min_v1 (enviada a Meta)", texto: "Hola Juan, en 30 minutos es nuestra reunión por los manipuladores. Nos vemos." } }),
  P("pregunta", "p", 4, 1, "Hace una pregunta antes de la reunión", "María le contesta corto", ["Si antes de la reunión escribe con una duda, María le contesta corto.", "Si manda fotos o planos de su operación, María no los recibe: le dice que se los muestre al ejecutivo en la reunión, para verlos juntos.", "Si pregunta precio o algo técnico: lo ve el ejecutivo en la reunión."]),
  P("m5", "p", 6, 1, "5 minutos antes: el link", "Solo si no respondió el de 30", ["Un WhatsApp con el link para entrar directo.", "Si ya respondió el recordatorio de 30 minutos, no sale: no hace falta recordarle de nuevo."], { est: "meta", wa: { plantilla: "maria_manipuladores_recordatorio_5min_v1 (enviada a Meta)", texto: "Hola Juan, ya vamos a partir. Entra aquí: [link de la reunión] y te esperamos." } }),

  P("reunion", "r", 6, 0, "Se hace la reunión", "Con un ejecutivo", ["Queda grabada y resumida; desde aquí sigue Claudio."]),
  P("noshow", "r", 6, 1, "No se conecta", "Entra a Reagendar", ["A los 3 y 8 minutos: \"ya estamos dentro\" con el link.", "Si no entra: pasa a Reagendar (María lo llama a los 15 minutos)."], { est: "joaco" }),
  P("tarde", "r", 5, 1, "Se conecta tarde", "La reunión sigue", ["Se anula la llamada de María."], { est: "joaco" }),

  P("humano", "x", 3, 0, "Pide una persona", "", ["Aviso al equipo para que un ejecutivo lo llame hoy."], { tipo: "salida" }),
  P("nocal", "x", 4, 0, "No califica", "", ["Muy chico o fuera de Chile: se cierra con el motivo."], { tipo: "salida" }),
  P("nointeres", "x", 5, 0, "No le interesa", "", ["Después de preguntar qué cambió y ofrecer verlo más adelante. Entra a la nutrición de Remarketing, sin llamadas."], { tipo: "salida" }),
  P("nocontactar", "x", 6, 0, "No lo contacten más", "", ["Nadie le escribe ni le llama nunca más."], { tipo: "salida" }),

  // ═══ REAGENDAR ═══ (Max: "si no entra, a los 15 minutos; si no responde, a la hora; si no, al día siguiente; si ahí no se concreta, link";
  // cada situación entra en un lugar distinto del embudo)
  P("g_noshow", "g0", 8, 0, "No se conectó a la reunión", "Entra a la llamada de 15 min", ["Después de los avisos de \"ya estamos dentro\" con el link."], PROP()),
  P("cancela", "g0", 9, 0, "Canceló sin decir nada", "Entra a la llamada de 15 min", ["Canceló desde el calendario o la invitación sin escribir."], PROP({ prueba: { caso: "cancelo" } , guion: GUION.cancelo })),
  P("g_nopuede", "g0", 8, 1, "Dijo que no puede", "Entra directo al link", ["Respondió un recordatorio o escribió que no puede: ya está conversando, así que el link va en el mismo chat."], PROP()),
  P("g_l15", "g1", 8, 0, "María lo llama", "15 minutos después", ["Para saber qué pasó, sin reproches, y dejar otra fecha en la misma llamada (puede ser en semanas o meses)."], PROP({ prueba: { caso: "no_show" }, llega: "La SITUACIÓN (no llegó o canceló) y su MEMORIA: qué conversaron y para qué era la reunión." , guion: GUION.noshow })),
  P("g_l15_r", "g1", 9, 0, "Si contesta y agenda", "Vuelve a Le confirmamos la reunión", ["Queda la reunión nueva y vuelven los recordatorios."], PROP()),
  P("g_l60", "g2", 8, 0, "María lo llama de nuevo", "Una hora después", ["Si no contestó la de los 15 minutos."], PROP({ llega: "Su MEMORIA y que no contestó hace una hora." , guion: GUION.noshow })),
  P("g_l60_r", "g2", 9, 0, "Si contesta y agenda", "Vuelve a Le confirmamos la reunión", ["Queda la reunión nueva."], PROP()),
  P("g_ld", "g3", 8, 0, "María lo llama al día siguiente", "Entre 9 y 17 h", ["Último intento por teléfono."], PROP({ llega: "Su MEMORIA y que ayer no lo pilló." , guion: GUION.noshow })),
  P("g_ld_r", "g3", 9, 0, "Si contesta y agenda", "Vuelve a Le confirmamos la reunión", ["Queda la reunión nueva."], PROP()),
  P("g_link", "g4", 8, 0, "Le manda el link para elegir otra hora", "Por WhatsApp", ["Su link personal en neisstech.com: ve los horarios libres reales y elige uno con un toque.", "Si dijo por qué no puede, María reacciona en una frase antes."], PROP({ wa: { plantilla: "En el chat si respondió; si no, plantilla de reagendar (borrador)", texto: "Uy ya, no hay drama / aquí eliges otra hora / [link]" } })),
  P("g_link_r", "g4", 9, 0, "Si elige una hora", "Vuelve a Le confirmamos la reunión", ["La reunión se mueve sola y le llega la confirmación nueva."], PROP()),
  P("g_llama", "g5", 8, 0, "Si no eligió, María lo llama", "Una vez más", ["Para dejar la fecha en la llamada."], PROP({ llega: "Su MEMORIA y el link que le mandó ayer." , guion: GUION.link })),
  P("g_llama_r", "g5", 9, 0, "Si contesta y agenda", "Vuelve a Le confirmamos la reunión", ["Queda la reunión nueva."], PROP()),
  P("g_sem", "g6", 8, 0, "María lo llama la semana siguiente", "Un WhatsApp si no contesta", ["Último intento: lo llama la semana siguiente para dejar la reunión, y si no contesta le deja un WhatsApp corto.", "Nunca dice que es el último intento."], PROP({ guion: GUION.semana, llega: "Su MEMORIA: la reunión que quedó pendiente, las llamadas de la semana pasada y el link que le mandó.", wa: { plantilla: "maria_manipuladores_reagendar_semana (borrador)", texto: "Hola Juan, te llamé por la reunión que nos quedó pendiente. Esta semana tengo el jueves a las 10, te sirve?" } })),
  P("g_sem_r", "g6", 9, 0, "Si contesta y agenda", "Vuelve a Le confirmamos la reunión", ["Queda la reunión nueva y vuelven los recordatorios."], PROP()),
  P("g_fin", "gx", 8, 0, "No se concreta nada", "Recién ahí, Remarketing", ["Sin más llamadas: sigue por mensajes en Remarketing."], PROP()),

  // ═══ SI NO CONTESTA ═══ (estándar: 6 a 8 intentos en varios canales; si contesta en cualquier etapa, vuelve al principal)
  P("snc1", "s0", 11, 0, "WhatsApp al tiro", "Si no contesta la primera llamada", ["Si no contesta la primera llamada, María le escribe por WhatsApp al tiro para seguir por ahí (10-dic).", "Si responde, María lo lleva pronto a una llamada o a la reunión. Si no responde en una hora, o la conversación queda en nada, se retoman las llamadas."], { wa: { plantilla: "maria_manipuladores_seguimos_v1 (aprobada)", texto: "Hola Juan, soy María de Neisstech, por los manipuladores que consultaste. ¿Te llamo más tarde o prefieres que sigamos por aquí?" }, llega: "Sabe que no contestó la primera llamada; si responde, retoma corto y propone llamarlo." }),
  P("snc1_r", "s0", 12, 0, "Si contesta o responde", "Vuelve a Conversación", ["Se cortan las llamadas y María conversa desde ahí."], VUELVE({ est: "activo" })),
  P("snc2", "s1", 11, 0, "Una llamada al día", "7 días hábiles, a distinta hora", ["Una llamada por día entre 9 y 17 h: 15, 11, 16, 10, 14, 12 y 9 h."], { prueba: { caso: "dias" } , llega: "Su MEMORIA: cuántas veces lo llamó y lo que le escribió. Abre con \"te estuve llamando estos días\", sin repetir el primer guion." , guion: GUION.dias }),
  P("snc2_r", "s1", 12, 0, "Si contesta la llamada", "Vuelve a Conversación", ["María sigue desde donde quedó: \"te estuve llamando estos días\"."], VUELVE({ est: "activo" })),
  P("telmalo", "s1", 11, 1, "El número no funciona", "Tres llamadas fallidas", ["Pasa a una persona para revisar el teléfono."]),
  P("snc_d3", "s3", 11, 0, "Correo con el video", "Te intenté llamar", ["Un correo corto con el video y una pregunta: qué día y hora le acomoda que lo llamemos."], PROP({ correo: { asunto: "Te intenté llamar por los manipuladores", url: "app/correos/snc-dia3-te-llame.html" } })),
  P("snc_d3_r", "s3", 12, 0, "Si responde un horario", "Vuelve a Primer contacto", ["María lo llama a esa hora (llamada programada). Si toca \"Escribirle a María\", sigue por WhatsApp."], VUELVE({ guion: GUION.programada })),
  P("snc_d5", "s5", 11, 0, "WhatsApp el día 2 y el día 5", "Dos mensajes, distintos entre sí", ["Solo dos WhatsApp en la semana: uno el día 2 y otro el día 5, y nunca suenan igual (no se debe sentir como un bot).", "El del día 2 cuenta por qué lo busca y le pide un rato para una llamada. El del día 5 parte desde otro lado: lo que puede ganar su operación, y le deja elegir cómo seguir."], PROP({ vt: "Los dos WhatsApp de la semana", variantes: [
    { cuando: "Día 2", plantilla: "maria_manipuladores_snc_dia2 (borrador)", texto: "Hola Juan, mira, te contaba por los manipuladores de carga que estuviste viendo. No sé cómo estarás, tienes un rato para una llamada?" },
    { cuando: "Día 5", plantilla: "maria_manipuladores_snc_dia5 (borrador)", texto: "Juan, cómo va la semana? Me quedé pensando en lo que mueven en tu planta. Hay equipos con los que una sola persona mueve sacos y tambores sin levantarlos. Te llamo un ratito o lo vemos por aquí?" },
  ] })),
  P("snc_d5_r", "s5", 12, 0, "Si responde", "Vuelve a Primer contacto", ["Si dice cuándo le acomoda: María lo llama al día siguiente a esa hora.", "Si prefiere por WhatsApp: siguen conversando por ahí."], VUELVE({ guion: GUION.programada })),
  P("snc_fin", "sx", 11, 0, "7 días sin contestar", "Deja de llamar", ["Al día hábil siguiente entra a Remarketing."]),

  // ═══ REMARKETING ═══ (Max: "se debe separar en 2, WhatsApp y correo"; "dentro del remarketing también se debe nutrir con otras soluciones de Neisstech,
  // eso ya es un remarketing más general que podemos reutilizar para las otras campañas"). Los dos corren en paralelo, en días distintos.
  P("rm_in", "k0", 14, 0, "No contestó la semana", "Desde Si no contesta", ["Nunca hablamos con él: el primer mensaje parte mostrando el equipo."], PROP()),
  P("rm_in2", "k0", 15, 0, "Conversó pero no agendó", "Desde Conversación o Reagendar", ["Ya sabe qué es: los mensajes usan lo que conversó (su carga, su cargo)."], PROP()),
  P("rm_in3", "k0", 14, 1, "Dijo que no le interesa", "Solo nutrición", ["No recibe los mensajes de venta: solo la nutrición de Neisstech, sin llamadas."], PROP()),
  P("rm1", "k1", 14, 0, "Primer mensaje", "Solo texto", ["Retoma con una pregunta sobre su operación, sin pedir la reunión. Solo texto: en WhatsApp no se mandan fotos ni videos."], PROP({ wa: { plantilla: "maria_manipuladores_rmk_1 (borrador)", texto: "Hola Juan, soy María de Neisstech. Hace unos días viste lo de los manipuladores de carga y me quedé con la duda: qué es lo que más les cuesta mover hoy en la planta?" } })),
  P("rm1_r", "k1", 15, 0, "Si responde", "Vuelve a Primer contacto", ["Si le interesa: María lo llama (9 a 17 h) o siguen por WhatsApp si prefiere.", "Si dice que más adelante: le pregunta qué mes y lo programa."], VUELVE({ guion: GUION.remarketing, llega: "Su MEMORIA y qué mensaje respondió. Parte desde lo que contestó." })),
  P("rm3", "k2", 14, 0, "Cómo lo resuelven otras plantas", "Solo texto", ["Cuenta en una frase cómo lo resolvió otra planta en Chile, sin nombrar a la empresa, y pregunta cómo lo hacen ellos."], PROP({ wa: { plantilla: "maria_manipuladores_rmk_2 (borrador)", texto: "Juan, una planta de bebidas en Chile ya mueve los rollos hasta la máquina con una sola persona y sin levantarlos. Ustedes cómo lo están haciendo hoy?" } })),
  P("rm3_r", "k2", 15, 0, "Si responde", "Vuelve a Conversación", ["María conversa desde lo que dijo y le propone la reunión (con horario o con su link)."], VUELVE()),
  P("rm5a", "k3", 14, 0, "Precio especial", "Sin fechas ni cifras", ["Un precio especial por haber consultado, sin decir cuánto ni poner fechas."], PROP({ wa: { plantilla: "maria_manipuladores_rmk_3 (borrador)", texto: "Juan, por haber consultado te podemos dar un precio especial en los manipuladores. Si te sirve lo vemos en una reunión cortita con un ejecutivo, te acomoda esta semana?" } })),
  P("rm5a_r", "k3", 15, 0, "Si responde que sí", "Vuelve a Reunión agendada", ["María le ofrece un horario o su link y deja anotado el precio especial."], VUELVE()),
  P("rm5", "k4", 14, 0, "Último aviso del precio", "Sin fechas", ["Aviso corto de que el precio especial no dura para siempre, sin poner una fecha."], PROP({ wa: { plantilla: "maria_manipuladores_rmk_4 (borrador)", texto: "Hola Juan, el precio especial de los manipuladores lo mantenemos por poco tiempo más. Te guardo un rato con el ejecutivo para verlo?" } })),
  P("rm5_r", "k4", 15, 0, "Si responde que sí", "Vuelve a Reunión agendada", ["María le ofrece un horario y agenda."], VUELVE()),
  P("rm6", "k5", 14, 0, "Un WhatsApp al mes", "6 meses, solo texto", ["Contenido general de Neisstech, reutilizable en todas las campañas: no solo manipuladores. Un WhatsApp al mes durante 6 meses, solo texto.", "Si responde por cualquier solución, María lo retoma (o lo deriva a la campaña de esa solución)."], PROP({ vt: "Un WhatsApp al mes", variantes: [{"cuando": "Mes 1", "plantilla": "neisstech_nutricion_mes1 (borrador)", "texto": "Hola Juan, soy María de Neisstech. Te cuento otra cosa que hacemos: una barra que avisa con alarma antes de que una grúa horquilla golpee un portón. En tu planta ha pasado alguna vez?"}, {"cuando": "Mes 2", "plantilla": "neisstech_nutricion_mes2 (borrador)", "texto": "Juan, una pregunta rápida: en tu planta la demarcación del piso dura o hay que repintarla seguido?"}, {"cuando": "Mes 3", "plantilla": "neisstech_nutricion_mes3 (borrador)", "texto": "Hola Juan, cómo va todo? Me acordé de ti porque los manipuladores no son solo para bobinas, también mueven sacos, tambores y cajas sin que nadie cargue el peso."}, {"cuando": "Mes 4", "plantilla": "neisstech_nutricion_mes4 (borrador)", "texto": "Juan, te pregunto algo: el piso de tu bodega aguanta bien el tráfico o se está repintando cada tanto?"}, {"cuando": "Mes 5", "plantilla": "neisstech_nutricion_mes5 (borrador)", "texto": "Hola Juan, en las plantas que visitamos el punto más delicado casi siempre es donde se cruzan grúas y personas. En la tuya cómo lo tienen resuelto?"}, {"cuando": "Mes 6", "plantilla": "neisstech_nutricion_mes6 (borrador)", "texto": "Juan, todavía tienes el precio especial en los manipuladores por haber consultado. Si te sirve lo vemos con un ejecutivo en una reunión cortita."}] })),
  P("rm6_r", "k5", 15, 0, "Si responde", "Vuelve a Conversación", ["María conversa desde lo que dijo, aunque sea por otra solución."], VUELVE()),
  P("rm_meta", "k5", 14, 1, "Anuncios solo para esta lista", "En paralelo, Instagram y Facebook", ["Audiencia de Meta con estos contactos: ven el caso real y el precio especial mientras duran los mensajes."], PROP()),
  P("rm_meta_r", "k5", 15, 1, "Si vuelve a la página", "Vuelve a Primer contacto", ["Si deja sus datos de nuevo, María lo llama al tiro."], VUELVE()),
  P("sinresp", "kx", 14, 0, "Nunca contestó", "", ["Después de 6 meses sin respuesta queda cerrado; más adelante lo retoma Sofía."], { tipo: "salida" }),
  P("rm_no", "kx", 15, 0, "Pide no recibir más", "", ["No contactar: nadie le escribe más."], { tipo: "salida" }),

  P("rmc_in", "m0", 17, 0, "Tiene correo", "Desde cualquier entrada de la izquierda", ["Los mismos que entran a Remarketing por WhatsApp, si tienen correo. Los correos salen en días distintos a los WhatsApp.", "El que dijo que no solo recibe la nutrición. El que solo dejó su correo recibe todo por aquí."], PROP()),
  P("rmc1", "m1", 17, 0, "Tu planta no es gimnasio", "El dolor, con antes y después", ["Gancho aprobado de Hovmand: el costo de cargar a mano (espalda, licencia, puesto vacío) y el antes y después del mismo operador."], PROP({ correo: { asunto: "Tu planta no es gimnasio", url: "app/correos/rmk-correo1-gimnasio.html" } })),
  P("rmc1_r", "m1", 18, 0, "Si responde o ve el video", "Vuelve a Conversación", ["Si responde: María conversa por correo o WhatsApp. Si abrió el video dos veces, María lo llama."], VUELVE()),
  P("rmc2", "m2", 17, 0, "25 kg. Ni un gramo más.", "La ley del saco y un chequeo", ["El máximo legal de carga a mano y cuatro preguntas para saber si su operación cumple."], PROP({ correo: { asunto: "25 kg. Ni un gramo más.", url: "app/correos/rmk-correo2-ley-del-saco.html" } })),
  P("rmc2_r", "m2", 18, 0, "Si agenda con el botón", "Vuelve a Le confirmamos", ["El botón abre su link personal: elige la hora y la reunión queda agendada."], VUELVE()),
  P("rmc3", "m3", 17, 0, "La línea parada 33 días", "Miedo a perder producción y dinero", ["Sin casos reales (Max, 10-dic): el costo de cargar a mano para la empresa (operación detenida, licencia, multa) y el equipo como solución."], PROP({ correo: { asunto: "¿Cuánto te cuesta tener la línea parada 33 días?", url: "app/correos/rmk-correo3-caso-real.html" } })),
  P("rmc3_r", "m3", 18, 0, "Si responde o ve el video", "Vuelve a Conversación", ["María lo retoma desde ahí."], VUELVE()),
  P("rmc4", "m4", 17, 0, "Tienes un precio especial", "Sin fechas ni cifras", ["Solo para quienes consultaron. El valor exacto se ve en la reunión."], PROP({ correo: { asunto: "Tienes un precio especial", url: "app/correos/rmk-correo4-precio-especial.html" } })),
  P("rmc4_r", "m4", 18, 0, "Si agenda con el botón", "Vuelve a Le confirmamos", ["Queda la reunión con el precio especial anotado."], VUELVE()),
  P("rmc5", "m5", 17, 0, "Último aviso del precio", "Sin fechas", ["Corto, con un solo botón para agendar."], PROP({ correo: { asunto: "Tu precio especial no dura mucho más", url: "app/correos/rmk-correo5-vence.html" } })),
  P("rmc5_r", "m5", 18, 0, "Si agenda con el botón", "Vuelve a Le confirmamos", ["Queda la reunión nueva."], VUELVE()),
  P("rmc6", "m6", 17, 0, "Un correo a la semana", "6 meses", ["Contenido general de Neisstech, reutilizable en todas las campañas. Un correo cada semana durante 6 meses (26 correos), cada uno con una solución distinta.", "Son borradores: se reescriben desde el flujo con Editar textos."], PROP({ serie: [{"cuando": "Semana 1", "correo": {"url": "app/correos/nut-s01.html"}}, {"cuando": "Semana 2", "correo": {"url": "app/correos/nut-s02.html"}}, {"cuando": "Semana 3", "correo": {"url": "app/correos/nut-s03.html"}}, {"cuando": "Semana 4", "correo": {"url": "app/correos/nut-s04.html"}}, {"cuando": "Semana 5", "correo": {"url": "app/correos/nut-s05.html"}}, {"cuando": "Semana 6", "correo": {"url": "app/correos/nut-s06.html"}}, {"cuando": "Semana 7", "correo": {"url": "app/correos/nut-s07.html"}}, {"cuando": "Semana 8", "correo": {"url": "app/correos/nut-s08.html"}}, {"cuando": "Semana 9", "correo": {"url": "app/correos/nut-s09.html"}}, {"cuando": "Semana 10", "correo": {"url": "app/correos/nut-s10.html"}}, {"cuando": "Semana 11", "correo": {"url": "app/correos/nut-s11.html"}}, {"cuando": "Semana 12", "correo": {"url": "app/correos/nut-s12.html"}}, {"cuando": "Semana 13", "correo": {"url": "app/correos/nut-s13.html"}}, {"cuando": "Semana 14", "correo": {"url": "app/correos/nut-s14.html"}}, {"cuando": "Semana 15", "correo": {"url": "app/correos/nut-s15.html"}}, {"cuando": "Semana 16", "correo": {"url": "app/correos/nut-s16.html"}}, {"cuando": "Semana 17", "correo": {"url": "app/correos/nut-s17.html"}}, {"cuando": "Semana 18", "correo": {"url": "app/correos/nut-s18.html"}}, {"cuando": "Semana 19", "correo": {"url": "app/correos/nut-s19.html"}}, {"cuando": "Semana 20", "correo": {"url": "app/correos/nut-s20.html"}}, {"cuando": "Semana 21", "correo": {"url": "app/correos/nut-s21.html"}}, {"cuando": "Semana 22", "correo": {"url": "app/correos/nut-s22.html"}}, {"cuando": "Semana 23", "correo": {"url": "app/correos/nut-s23.html"}}, {"cuando": "Semana 24", "correo": {"url": "app/correos/nut-s24.html"}}, {"cuando": "Semana 25", "correo": {"url": "app/correos/nut-s25.html"}}, {"cuando": "Semana 26", "correo": {"url": "app/correos/nut-s26.html"}}] })),
  P("rmc6_r", "m6", 18, 0, "Si responde o hace clic", "Vuelve a Conversación", ["María lo retoma por la solución que le interesó."], VUELVE({ correo: { asunto: "Tu mejor operador, con licencia (otro ejemplo)", url: "app/correos/nutricion-senales.html" } })),
  P("rmc_fin", "mx", 17, 0, "Sin respuesta en 6 meses", "", ["Queda cerrado; más adelante lo retoma Sofía."], { tipo: "salida" }),
  P("rmc_no", "mx", 18, 0, "Se da de baja", "", ["No recibe más correos."], { tipo: "salida" }),
];

// [desde, hasta, etiqueta, tipo]: eje (camino principal), rama, sale (se cae), vuelve (regresa al principal), baja/bajo (curvas hacia abajo).
const FLECHAS_HOV = [
  // Embudo principal
  ["anuncio", "landing", "", "eje"], ["landing", "llamada1", "al tiro", "eje"], ["llamada1", "conversa", "contesta", "eje"], ["conversa", "agenda", "", "eje"],
  ["agenda", "confirmacion", "", "eje"], ["conversa", "link_agendar", "prefiere elegir él", "rama"], ["porwa", "link_agendar", "no se logra en el chat", "rama"], ["link_agendar", "confirmacion", "", "rama"], ["confirmacion", "prereunion", "", "eje"], ["prereunion", "m30", "", "eje"], ["m30", "m5", "si no respondió", "eje"], ["m30", "reunion", "si respondió", "rama"], ["m5", "reunion", "", "eje"],
  ["confirmacion", "pregunta", "", "rama"], 
  
  ["landing", "abandono", "lo deja a medias", "rama"], ["abandono", "abandono_seq", "", "rama"], ["abandono_seq", "abandono_form", "vuelve a la página", "rama"],
  ["abandono_seq", "llamada1", "3 h sin respuesta", "rama"], ["abandono_form", "llamada1", "", "vuelve"], ["abandono", "abandono_correo", "solo correo", "rama"],
  ["llamada1", "otra", "contesta otro", "rama"], ["otra", "conversa", "", "rama"], ["conversa", "despues", "", "rama"], ["despues", "llamada1", "a la hora que pidió", "vuelve"],
  ["conversa", "porwa", "", "rama"], ["conversa", "noagenda", "", "rama"],
  
  ["reunion", "noshow", "no se conecta", "rama"], ["noshow", "tarde", "", "rama"],
  ["conversa", "humano", "", "sale"], ["conversa", "nocal", "", "sale"], ["conversa", "nointeres", "", "sale"], ["conversa", "nocontactar", "", "sale"],
  // WhatsApp directo · Neisstech
  ["wa_in", "wa_que", "", "eje"], ["wa_que", "wa_campana", "", "rama"], ["wa_que", "wa_catalogo", "", "rama"], ["wa_que", "wa_consult", "", "rama"], ["wa_que", "wa_cliente", "", "rama"],
  ["wa_que", "wa_cotiza", "", "rama"], ["wa_que", "wa_otro", "", "rama"], ["wa_catalogo", "wa_reunion", "", "rama"], ["wa_consult", "wa_reunion", "", "rama"], ["wa_cotiza", "wa_reunion", "", "rama"],
  ["wa_cliente", "wa_persona", "", "rama"], ["wa_campana", "conversa", "es de manipuladores", "rama"],
  // Al embudo Reagendar: cada situación entra en su lugar
  ["noshow", "g_noshow", "no se conecta", "rama"], ["prereunion", "g_nopuede", "no puede", "rama"], ["m30", "g_nopuede", "no puede", "rama"],
  ["g_noshow", "g_l15", "", "rama"], ["cancela", "g_l15", "", "rama"], ["g_nopuede", "g_link", "directo al link", "rama"],
  ["g_l15", "g_l15_r", "", "rama"], ["g_l15", "g_l60", "no contesta", "rama"], ["g_l60", "g_l60_r", "", "rama"], ["g_l60", "g_ld", "no contesta", "rama"],
  ["g_ld", "g_ld_r", "", "rama"], ["g_ld", "g_link", "no se concreta", "rama"], ["g_link", "g_link_r", "", "rama"], ["g_link", "g_llama", "24 h sin elegir", "rama"],
  ["g_llama", "g_llama_r", "", "rama"], ["g_llama", "g_sem", "sin fecha", "rama"], ["g_sem", "g_sem_r", "", "rama"], ["g_sem", "g_fin", "", "rama"], ["g_sem_r", "confirmacion", "agenda", "vuelve"],
  ["g_l15_r", "confirmacion", "agenda", "vuelve"], ["g_l60_r", "confirmacion", "agenda", "vuelve"], ["g_ld_r", "confirmacion", "agenda", "vuelve"],
  ["g_link_r", "confirmacion", "elige otra hora", "vuelve"], ["g_llama_r", "confirmacion", "agenda", "vuelve"], 
  // Al embudo Si no contesta
  ["llamada1", "snc1", "no contesta", "rama"], 
  ["snc1", "snc1_r", "", "rama"], ["snc1", "snc2", "", "rama"], ["snc2", "snc2_r", "", "rama"], ["snc2", "telmalo", "", "rama"], ["telmalo", "humano", "", "sale"],
  ["snc2", "snc_d3", "", "rama"], ["snc_d3", "snc_d3_r", "", "rama"], ["snc_d3", "snc_d5", "", "rama"], ["snc_d5", "snc_d5_r", "", "rama"], ["snc_d5", "snc_fin", "", "rama"],
  // Reingresos de Si no contesta
  ["snc1_r", "conversa", "contesta", "vuelve"], ["snc2_r", "conversa", "contesta", "vuelve"], ["snc_d3_r", "llamada1", "a su hora", "vuelve"], ["snc_d5_r", "llamada1", "en su franja", "vuelve"],
  
  
  // Al Remarketing (WhatsApp y correo en paralelo)
  ["snc_fin", "rm_in", "", "rama"], ["noagenda", "rm_in2", "7 días sin avanzar", "rama"], ["porwa", "rm_in2", "7 días sin responder", "rama"], ["g_fin", "rm_in2", "sin fecha", "rama"],
  ["nointeres", "rm_in3", "", "vuelve"], ["abandono_correo", "rmc_in", "solo correo", "rama"], ["rm_in", "rmc_in", "si tiene correo", "rama"],
  ["rm_in", "rm1", "", "rama"], ["rm_in2", "rm1", "", "rama"], ["rm_in3", "rm6", "solo nutrición", "bajo"],
  ["rm1", "rm1_r", "", "rama"], ["rm1", "rm3", "", "rama"], ["rm3", "rm3_r", "", "rama"], ["rm3", "rm5a", "", "rama"], ["rm5a", "rm5a_r", "", "rama"], ["rm5a", "rm5", "", "rama"],
  ["rm5", "rm5_r", "", "rama"], ["rm5", "rm6", "", "rama"], ["rm6", "rm6_r", "", "rama"], ["rm6", "rm_meta", "", "rama"], ["rm_meta", "rm_meta_r", "", "rama"], ["rm6", "sinresp", "6 meses", "sale"],
  ["rmc_in", "rmc1", "", "rama"], ["rmc1", "rmc1_r", "", "rama"], ["rmc1", "rmc2", "", "rama"], ["rmc2", "rmc2_r", "", "rama"], ["rmc2", "rmc3", "", "rama"], ["rmc3", "rmc3_r", "", "rama"], ["rmc3", "rmc4", "", "rama"],
  ["rmc4", "rmc4_r", "", "rama"], ["rmc4", "rmc5", "", "rama"], ["rmc5", "rmc5_r", "", "rama"], ["rmc5", "rmc6", "", "rama"], ["rmc6", "rmc6_r", "", "rama"], ["rmc6", "rmc_fin", "6 meses", "sale"],
  // Reingresos de Remarketing
  ["rm1_r", "llamada1", "le interesa", "vuelve"], ["rm3_r", "conversa", "responde", "vuelve"], ["rm5a_r", "agenda", "responde que sí", "vuelve"], ["rm5_r", "agenda", "responde que sí", "vuelve"],
  ["rm6_r", "conversa", "responde", "vuelve"], ["rm_meta_r", "llamada1", "vuelve a la página", "vuelve"],
  ["rmc1_r", "conversa", "responde", "vuelve"], ["rmc2_r", "confirmacion", "agenda", "vuelve"], ["rmc3_r", "conversa", "responde", "vuelve"], ["rmc4_r", "confirmacion", "agenda", "vuelve"],
  ["rmc5_r", "confirmacion", "agenda", "vuelve"], ["rmc6_r", "conversa", "responde", "vuelve"],
];

export const CASOS = { hovmand: { carriles: CARRILES_HOV, pasos: PASOS_HOV, flechas: FLECHAS_HOV, columnas: COLUMNAS_HOV } };
