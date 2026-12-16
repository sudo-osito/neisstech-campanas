// Flujo del lead: un lienzo explorable de TODO el recorrido que funciona hoy (Mejora 2.0, 9-dic, Max: "super entendible,
// explorable como un lienzo… donde se pueda ver cada cosa del flujo que tenemos hoy funcionando. Así sabemos dónde nos
// estamos cayendo. Debemos siempre testear todo el flujo").
// Fuentes: los tableros de Miro (Flujo comercial GENERAL, María, Claudio externo, Emilia, Sofía, Safety Gate), el vault
// (María en Nexor, 9-dic) y Nexor en vivo (/flujo/estado: qué flujos están activos y en qué etapa está hoy cada lead).
// Cada paso dice qué pasa, quién lo hace, si está activo, cuántos leads hay ahí hoy y cuándo se probó por última vez.
import { esc, icon } from "./ui.js";
import { CASOS } from "./flujo-casos.js";
import { slideDiagrama } from "./flujo-diagrama.js";
const SOLO_DIAGRAMA = new Set(["reactivacion", "gestion-reunion"]);

const PRODUCTO = { hovmand: "Hovmand", safetygate: "Safety Gate", pintura: "Pintura", hologramas: "Hologramas", "demarcacion-virtual": "Hologramas" };

// Carriles: uno por dueño del lead, en el orden en que el lead los recorre.
const CARRILES = [
  { id: "e", t: "Entrada", s: "Cómo llega el lead", c: "#64748B", filas: 2 },
  { id: "m", t: "María", s: "TOFU · hasta la reunión", c: "#056CF2", filas: 3 },
  { id: "r", t: "Reunión", s: "La frontera: aquí entra Claudio", c: "#0E7490", filas: 1 },
  { id: "c", t: "Claudio", s: "MOFU · de la reunión a cotizar", c: "#6D28D9", filas: 2 },
  { id: "b", t: "Emilia", s: "BOFU · cotización y cierre", c: "#9AA3AF", filas: 1, apagado: true },
  { id: "s", t: "Sofía", s: "Retoma a los que se enfriaron", c: "#9AA3AF", filas: 1, apagado: true },
];

// Los pasos. flujo = clave de /flujo/estado (su estado en Nexor); sin flujo, el estado es el escrito aquí (fuera de Nexor).
// tipo: paso | salida (donde el lead se cae del camino). prueba: caso = se prueba con una llamada real de María; si no, pasos a mano.
// 9-dic (Max): textos comerciales, simples y sin nada técnico, para mostrarlos a gerencia.
function pasos(serv) {
  const hov = serv === "hovmand";
  return [
    // Entrada
    { id: "anuncio", l: "e", c: 0, f: 0, t: "Ve el anuncio", r: "En Instagram o Facebook", est: "plan",
      d: ["La persona ve uno de los anuncios de esta campaña y toca el botón para saber más."],
      prueba: { pasos: "Abre el anuncio y toca el botón: tiene que llevarte a la página de la campaña." } },
    { id: "landing", l: "e", c: 1, f: 0, t: "Deja sus datos", r: "Llena el formulario de la página", est: "plan",
      d: ["En la página de la campaña deja su nombre, teléfono y correo.", "Desde ese momento María ya sabe quién es y qué le interesó."],
      prueba: { pasos: "Llena el formulario con tu número: María debería llamarte en pocos minutos." } },
    { id: "ficha", l: "e", c: 2, f: 0, t: "María se prepara", r: "Sabe qué anuncio vio y qué le interesa", flujo: "general",
      d: ["Antes de llamar, María ya sabe qué anuncio vio la persona y qué producto le interesa.", "Así la llamada parte desde lo que el cliente pidió, no en frío."],
      prueba: { caso: "formulario", pasos: "En la llamada de prueba, María tiene que nombrar el producto correcto." } },
    { id: "whatsapp", l: "e", c: 0, f: 1, t: "Escribe por WhatsApp", r: "Sin pasar por el formulario", flujo: "recepcion",
      d: ["Si la persona escribe directo, María le pregunta qué necesita y sigue la conversación con ella."],
      prueba: { pasos: "Escríbele a María por WhatsApp desde tu celular y fíjate si te entiende y te guía." } },
    { id: "abandono", l: "e", c: 1, f: 1, t: "No termina el formulario", r: "Alcanzó a dejar su teléfono", flujo: "abandonos",
      d: ["Empezó a llenar el formulario y se fue a medias.", "Igual no se pierde: María lo contacta."],
      prueba: { caso: "abandono" } },

    // María
    { id: "llamada1", l: "m", c: 2, f: 0, t: "María lo llama", r: hov ? "Al tiro, apenas deja sus datos" : "En minutos, en horario de oficina", flujo: "prospeccion",
      d: ["María llama apenas llegan los datos, mientras la persona todavía tiene el tema en la cabeza.", hov ? "Si no contesta, le deja un WhatsApp corto y lo vuelve a llamar una hora después." : "Después de la llamada le deja un WhatsApp."],
      prueba: { caso: "formulario" } },
    { id: "llamada2", l: "m", c: 3, f: 1, t: "Vuelve a llamar", r: "Una hora después, si no contestó", flujo: "prospeccion",
      d: ["Si no contesta, María vuelve a intentar una hora después."] },
    { id: "dias", l: "m", c: 4, f: 1, t: "Insiste los días siguientes", r: hov ? "Una llamada al día, a distinta hora" : "Llamadas y WhatsApp por dos días más", flujo: "prospeccion",
      d: [hov ? "Si sigue sin contestar, María lo llama una vez al día durante una semana, cada día a otra hora." : "Si sigue sin contestar, María lo intenta dos días más, por llamada y WhatsApp.", "Así no se pierde nadie solo porque estaba ocupado."],
      prueba: { caso: "dias" } },
    { id: "conversa", l: "m", c: 3, f: 0, t: "Conversa", r: "Entiende qué necesita", flujo: "prospeccion",
      d: ["María conversa como una ejecutiva: entiende qué necesita la persona y le explica en simple.", "No da precios: el objetivo es llevarlo a una reunión con un ejecutivo."] },
    { id: "agenda", l: "m", c: 4, f: 0, t: "Agenda la reunión", r: "Con un ejecutivo de Neisstech", flujo: "prospeccion",
      d: ["Le ofrece un horario real de la agenda y deja la reunión online reservada.", "El cliente recibe la invitación en su correo."],
      prueba: { pasos: "En la llamada de prueba acepta una reunión: tiene que llegarte la invitación al correo." } },
    { id: "prereunion", l: "m", c: 5, f: 0, t: "Le recuerda la reunión", r: hov ? "Y puede cambiar la hora" : "Para que no se le olvide", flujo: ["prereunion", "prereunion_general"],
      d: [hov ? "El día antes le escribe para confirmar. Si no puede, cambia la hora él mismo con un toque." : "Antes de la reunión le recuerda el día, la hora y el enlace para conectarse.", "Cada mañana, el equipo recibe su agenda del día."],
      fallas: [],
      prueba: { pasos: "Agenda una reunión de prueba y revisa que te llegue el recordatorio." } },
    { id: "abandono_seq", l: "m", c: 2, f: 1, t: "Retoma al que se fue", r: hov ? "Primero un WhatsApp, después una llamada" : "Un WhatsApp y una llamada", flujo: "abandonos",
      d: ["María le escribe para retomar donde quedó y después lo llama."],
      prueba: { caso: "abandono" } },
    { id: "remarketing", l: "m", c: 5, f: 1, t: "Último intento", r: "Mensajes por unos días más", flujo: "remarketing",
      d: [hov ? "Si después de la semana de llamadas nunca contestó, María le escribe tres WhatsApp distintos y un correo, espaciados en dos semanas, y cierra con la puerta abierta." : "Si después de las llamadas nunca contestó, María le escribe unos días más para retomar."],
      fallas: hov ? ["Los tres WhatsApp nuevos esperan la aprobación de Meta (9-dic)."] : ["Revisar que no repita el mismo mensaje cada día."],
      prueba: { caso: "remarketing" } },
    { id: "humano", l: "m", c: 2, f: 2, t: "Pide hablar con una persona", tipo: "salida",
      d: ["María deja de escribirle y le avisa al equipo para que lo atienda una persona."] },
    { id: "nocal", l: "m", c: 3, f: 2, t: "No es cliente para nosotros", tipo: "salida",
      d: ["Por ejemplo, está fuera de Chile o lo que necesita es muy chico. Se cierra con el motivo anotado."] },
    { id: "nointeres", l: "m", c: 4, f: 2, t: "No le interesa", tipo: "salida",
      d: ["Se cierra con respeto y no se le vuelve a escribir."] },
    { id: "sinresp", l: "m", c: 5, f: 2, t: "Nunca contestó", tipo: "salida",
      d: ["Después de todos los intentos sin respuesta, se cierra. Más adelante se puede retomar."] },

    // Reunión
    { id: "reunion", l: "r", c: 6, f: 0, t: "Reunión con el ejecutivo", r: "Online, se graba y queda resumida", flujo: "claudio_prereunion",
      d: ["El cliente se reúne online con un ejecutivo de Neisstech.", "La reunión queda grabada y resumida, para que nada se pierda."],
      prueba: { pasos: "Haz una reunión de prueba y revisa que después llegue el resumen." } },
    { id: "reagenda", l: "r", c: 5, f: 0, t: "Cambia la hora", r: "Sin perder la reunión", flujo: "claudio_prereunion",
      d: ["Si no puede, elige otro horario y la reunión se mueve sola."] },
    { id: "noshow", l: "r", c: 7, f: 0, t: "No llegó", r: "María lo llama y busca otro horario", flujo: "claudio_prereunion",
      d: ["Si no se conecta, María lo llama para saber qué pasó y le ofrece otro horario."],
      prueba: { caso: "no_show" } },

    // Claudio
    { id: "minuta", l: "c", c: 0, f: 0, t: "Resumen de la reunión", r: "Qué necesita el cliente y qué se propone", est: "activo",
      d: ["Después de la reunión, el equipo recibe un resumen: qué necesita el cliente y cuál es el siguiente paso propuesto."] },
    { id: "visado", l: "c", c: 1, f: 0, t: "El equipo aprueba", r: "Y elige cómo seguir", est: "activo",
      d: ["César o Bastián revisan el resumen y deciden el camino: cotizar, visitar la planta, retomarlo más adelante o cerrarlo."],
      prueba: { pasos: "Aprueba un resumen de prueba y revisa que el cliente pase solo a la etapa elegida." } },
    { id: "precot", l: "c", c: 2, f: 0, t: "Confirma qué necesita", r: "Producto y cantidades", flujo: "claudio_precot",
      d: ["Se le escribe al cliente para confirmar qué producto necesita antes de cotizar."] },
    { id: "levant", l: "c", c: 2, f: 1, t: "Visita a la planta", r: "Bastián va a terreno", flujo: "claudio_levant",
      d: ["Cuando hace falta ver el lugar, Bastián visita la planta del cliente."] },
    { id: "prep", l: "c", c: 3, f: 0, t: "Reúne todo para cotizar", r: "Fotos, medidas y datos", flujo: "claudio_prep",
      d: ["Se le pide al cliente de una vez todo lo necesario para hacer la cotización."] },
    { id: "standby", l: "c", c: 1, f: 1, t: "Más adelante", r: "Se retoma en la fecha que dio", est: "activo",
      d: ["Si el cliente no está listo, se anota la fecha que dio y se retoma ese día."] },

    // Emilia
    { id: "cot", l: "b", c: 4, f: 0, t: "Cotización", r: "Se envía y se le hace seguimiento", flujo: "emilia_cot",
      d: ["Se envía la cotización y se le hace seguimiento hasta tener respuesta."] },
    { id: "forecast", l: "b", c: 5, f: 0, t: "Cierre", r: "Hasta la orden de compra", flujo: "emilia_forecast",
      d: ["Seguimiento hasta que llega la orden de compra."] },
    { id: "ganado", l: "b", c: 6, f: 0, t: "Venta", r: "Orden de compra recibida", est: "falta",
      d: ["El cliente compra."] },

    // Sofía
    { id: "sofia", l: "s", c: 1, f: 0, t: "Retoma clientes antiguos", r: "Los que se enfriaron o quedaron en pausa", flujo: "sofia",
      d: ["Retoma a quienes quedaron en pausa o no compraron hace meses, para llevarlos a una nueva reunión."] },
  ];
}

// [desde, hasta, etiqueta, tipo]. tipo: eje (camino principal), rama (camino alternativo), sale (se cae), vuelve (regresa atrás).
const FLECHAS = [
  ["anuncio", "landing", "", "eje"], ["landing", "ficha", "", "eje"], ["ficha", "llamada1", "", "eje"], ["llamada1", "conversa", "contesta", "eje"],
  ["conversa", "agenda", "", "eje"], ["agenda", "prereunion", "", "eje"], ["prereunion", "reunion", "", "eje"], ["reunion", "minuta", "la reunión ocurre", "eje"],
  ["minuta", "visado", "", "eje"], ["visado", "precot", "cotizar", "eje"], ["precot", "prep", "", "eje"], ["prep", "cot", "", "eje"], ["cot", "forecast", "", "eje"], ["forecast", "ganado", "", "eje"],
  ["landing", "abandono", "lo deja a medias", "rama"], ["whatsapp", "ficha", "", "rama"], ["abandono", "abandono_seq", "", "rama"],
  ["llamada1", "llamada2", "no contesta", "rama"], ["llamada2", "dias", "no contesta", "rama"], ["abandono_seq", "dias", "", "bajo"], ["dias", "conversa", "contesta", "vuelve"],
  ["dias", "remarketing", "sin respuesta", "rama"], ["remarketing", "conversa", "responde", "vuelve"], ["remarketing", "sinresp", "", "sale"],
  ["conversa", "humano", "", "sale"], ["conversa", "nocal", "", "sale"], ["conversa", "nointeres", "", "sale"],
  ["prereunion", "reagenda", "otra hora", "rama"], ["reagenda", "reunion", "", "rama"], ["reunion", "noshow", "no llega", "rama"], ["noshow", "dias", "vuelve a María", "vuelve"],
  ["visado", "levant", "visita", "rama"], ["visado", "standby", "más adelante", "rama"], ["levant", "prep", "", "rama"],
  ["standby", "sofia", "se enfría", "baja"], ["sinresp", "sofia", "meses después", "baja"], ["sofia", "reunion", "agenda de nuevo", "vuelve"],
];

// Etapas de Nexor → paso del lienzo. Las salidas valen en cualquier flujo de María; el resto depende del flujo.
const SALIDA = { necesita_humano: "humano", awaiting_human_response: "humano", contacto_humano: "humano", bajo_minimo: "nocal", fuera_de_chile: "nocal",
  no_interesado: "nointeres", no_contactar: "nointeres", sin_respuesta: "sinresp", sin_respuesta_final: "sinresp" };
const ETAPA = {
  prospeccion: { new: "llamada1", llamada_ahora: "llamada1", contacted: "dias", llamada_programada: "dias", solo_whatsapp: "dias", engaged: "conversa", reunion_agendada: "agenda", pasar_a_prereunion: "agenda", espera_remarketing: "remarketing", _: "dias" },
  abandonos: { engaged: "conversa", reunion_agendada: "agenda", pasar_a_prereunion: "agenda", espera_remarketing: "remarketing", _: "abandono_seq" },
  remarketing: { engaged: "conversa", reunion_agendada: "agenda", pasar_a_prereunion: "agenda", _: "remarketing" },
  prereunion: { _: "prereunion" }, prereunion_general: { _: "prereunion" },
  claudio_prereunion: { reagendar: "reagenda", no_asistira: "noshow", _: "reunion" },
  claudio_precot: { _: "precot" }, claudio_levant: { _: "levant" }, claudio_prep: { _: "prep" }, emilia_cot: { _: "cot" }, emilia_forecast: { _: "forecast" },
};
const NOMBRE_ETAPA = { new: "Nuevo", llamada_ahora: "Llamando ahora", contacted: "Contactado", llamada_programada: "Llamada programada", solo_whatsapp: "Solo WhatsApp",
  engaged: "Conversando", reunion_agendada: "Reunión agendada", pasar_a_prereunion: "Pasando a antes de la reunión", espera_remarketing: "Esperando remarketing",
  necesita_humano: "Necesita una persona", awaiting_human_response: "Esperando a una persona", contacto_humano: "Pidió una persona", bajo_minimo: "Bajo el mínimo",
  fuera_de_chile: "Fuera de Chile", no_interesado: "No interesado", no_contactar: "No contactar", sin_respuesta: "Sin respuesta", sin_respuesta_final: "Sin respuesta (final)",
  reagendar: "Reagendar", no_asistira: "No asistirá", sin_corrida: "Sin flujo activo" };

// Leads de una campaña → paso del lienzo (9-dic, Max: los números van en la página de cada campaña, no en la presentación).
// Sale de los datos del sistema (último ingreso): flujo y etapa en Nexor para la parte de María, y la columna del ARM
// para lo que pasa después de la reunión.
const ETIQUETA = { "Reunión agendada": "reunion_agendada", "Llamada programada": "llamada_programada", "En conversación": "engaged", "In conversation": "engaged",
  "Necesita a Bastián": "necesita_humano", "Contactado": "contacted", "Contacted": "contacted", "Reagendar": "reagendar", "Sin respuesta final": "sin_respuesta_final",
  "No asistirá": "no_asistira", "New": "new", "Nuevo": "new", "Bajo mínimo": "bajo_minimo", "No interesado": "no_interesado", "Solo WhatsApp": "solo_whatsapp", "Sin respuesta": "sin_respuesta" };
const COLUMNA = { negocio: "precot", visado: "visado", retomar: "standby", humano: "humano", no_aplica: "nocal", sin_respuesta: "sinresp", remarketing: "remarketing", reunion: "reunion", gestion_reunion: "agenda" };
const flujoClave = (nom = "") => /Claudio externo - Pre-reunión/.test(nom) ? "claudio_prereunion" : /Abandonos/.test(nom) ? "abandonos" : /Remarketing/.test(nom) ? "remarketing" : /Pre-reunión/.test(nom) ? "prereunion" : "prospeccion";
export function contarLeads(leads = []) {
  const por = {}; let fuera = 0;
  for (const l of leads) {
    let id = l.llego?.ganado ? "ganado" : COLUMNA[l.columna] || null;
    const st = ETIQUETA[l.estado_nexor];
    if (!id && st) { const fl = flujoClave(l.flujo), mapa = ETAPA[fl]; id = (fl === "claudio_prereunion" && st === "contacto_humano") ? "humano" : SALIDA[st] || mapa[st] || mapa._; }
    if (!id) { fuera++; continue; }
    por[id] = por[id] || { n: 0 }; por[id].n++;
  }
  return { por, total: leads.length, fuera };
}

// Geometría del lienzo (px del mundo; el lienzo se escala y se mueve encima). Cada paso ocupa una casilla; el camino
// principal es más grande que las ramas, y las salidas más chicas aún.
const IZQ = 330, SW = 350, SH = 172, PX = 450, PY = 206, TOPE = 40, PIE = 40;
const TAM = { eje: [350, 172], rama: [300, 136], salida: [270, 108] };
function geometria(PSs, carr = CARRILES, arriba = 0) {
  // 9-dic (Max): cada embudo apila SUS etapas (carril.col); sin col, el carril cruza todo el ancho como antes.
  const ys = {}, g = {};
  for (const c of carr) { const k = c.col ?? "_", y = ys[k] ?? arriba; g[c.id] = { y, h: TOPE + c.filas * PY - (PY - SH) + PIE }; ys[k] = y + g[c.id].h + 28; }
  const cols = Math.max(...PSs.map((p) => p.c)) + 1;
  return { carril: g, W: IZQ + cols * PX + 40, H: Math.max(...Object.values(ys)) - 28 };
}
const clase = (p) => p.tipo === "salida" ? "salida" : p.eje ? "eje" : "rama";
const caja = (G, p) => { const [w, h] = TAM[clase(p)]; return { x: IZQ + p.c * PX + (SW - w) / 2, y: G.carril[p.l].y + TOPE + p.f * PY + (SH - h) / 2, w, h }; };

function ruta(G, PS, [a, b, , tipo]) {
  const A = caja(G, PS[a]), B = caja(G, PS[b]), r = 22;
  const acx = A.x + A.w / 2, acy = A.y + A.h / 2, bcx = B.x + B.w / 2, bcy = B.y + B.h / 2;
  if (tipo === "vuelve") {   // regresa a un paso anterior: curva que sale por arriba y entra por abajo (o al revés)
    if (B.y + B.h < A.y) return `M${acx} ${A.y} C${acx} ${A.y - 130} ${bcx} ${B.y + B.h + 130} ${bcx} ${B.y + B.h}`;
    return `M${acx} ${A.y} C${acx} ${A.y - 120} ${bcx} ${B.y - 120} ${bcx} ${B.y}`;
  }
  if (tipo === "sale" || tipo === "baja") { const k = tipo === "baja" ? 300 : 90; return `M${acx} ${A.y + A.h} C${acx} ${A.y + A.h + k} ${bcx} ${B.y - k} ${bcx} ${B.y}`; }
  if (tipo === "bajo") return `M${acx} ${A.y + A.h} C${acx} ${A.y + A.h + 90} ${bcx} ${B.y + B.h + 90} ${bcx} ${B.y + B.h}`;
  if (Math.abs(acy - bcy) < 2 && B.x > A.x) return `M${A.x + A.w} ${acy} H${B.x}`;
  if (Math.abs(acx - bcx) < 2) return bcy > acy ? `M${acx} ${A.y + A.h} V${B.y}` : `M${acx} ${A.y} V${B.y + B.h}`;
  if (B.x > A.x + A.w) {   // a la derecha y a otra fila: codo en el pasillo entre columnas
    const sx = A.x + A.w, ex = B.x, mx = ex - 40, d = bcy > acy ? 1 : -1;
    return `M${sx} ${acy} H${mx - r} Q${mx} ${acy} ${mx} ${acy + d * r} V${bcy - d * r} Q${mx} ${bcy} ${mx + r} ${bcy} H${ex}`;
  }
  // hacia abajo y a la izquierda (la reunión pasa a Claudio): baja, cruza por el pasillo entre carriles y entra por arriba
  const my = B.y - 46, d = bcx < acx ? -1 : 1;
  return `M${acx} ${A.y + A.h} V${my - r} Q${acx} ${my} ${acx + d * r} ${my} H${bcx - d * r} Q${bcx} ${my} ${bcx} ${my + r} V${B.y}`;
}

const ESTADOS = { activo: ["Funcionando", "ok"], pausado: ["En pausa", "pau"], falta: ["Por construir", "fal"], plan: ["Esta campaña", "plan"], salida: ["Se cae aquí", "sal"], vivo: ["Cargando", "plan"], nada: ["Sin construir", "nada"], meta: ["Espera a Meta", "pau"], joaco: ["Espera a Joaquín", "pau"], propuesta: ["Propuesta", "plan"], apagado: ["Apagado", "nada"] };
const DIA = 864e5, VIGENCIA = 7;   // una prueba vale 7 días: después hay que volver a probar
const ultimaPrueba = (log, id) => (log?.[id] || [])[0] || null;
const estadoPrueba = (u) => !u ? "no" : u.ok === false ? "mal" : (Date.now() - new Date(u.en)) / DIA > VIGENCIA ? "vieja" : "ok";
const fechaCorta = (iso) => new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short" }).replace(".", "");

export function slideFlujo(P, opts = {}) {
  // 9-dic (Max): la vista principal pasa a ser un diagrama de flujo tradicional (Sí / No, ciclos, conectores entre embudos).
  // 14-dic: flujos que existen solo como diagrama (sin casos propios), p. ej. reactivacion = María retoma el pipeline del ARM
  // 16-dic (Max): todas las campañas usan el flujo nuevo (el diagrama); las que no tienen casos propios lo adaptan (flujo-diagrama.js)
  if ((opts.vista || "diagrama") === "diagrama") return slideDiagrama(P, { ...opts, alternar: (v) => slideFlujo(P, { ...opts, vista: v }) });
  const { api, llamar = null, conteo = null } = opts;
  // 9-dic (Max: "todos los casos mapeados, más visual"): segunda vista con cada caso y sus ramas (flujo-casos.js), mismo lienzo.
  const vista = opts.vista === "casos" && CASOS[P.servicio] ? "casos" : "resumen";
  const M = vista === "casos" ? CASOS[P.servicio] : { carriles: CARRILES, pasos: pasos(P.servicio), flechas: FLECHAS };
  const CARR = M.carriles, FL = M.flechas;
  // Con conteo (página de la campaña) se ven los leads en cada paso; en la presentación no hay números.
  const serv = P.servicio, F = PRODUCTO[serv];
  const PSs = M.pasos, PS = Object.fromEntries(PSs.map((p) => [p.id, p]));
  for (const [a, b, , t] of FL) if (t === "eje") PS[a].eje = PS[b].eje = true;
  const COLS = M.columnas || [], G = geometria(PSs, CARR, COLS.length ? 96 : 0), CAR = Object.fromEntries(CARR.map((c) => [c.id, c]));
  const est = { vivo: null, log: null, cargando: !!(api && F), error: "", sel: null, x: 0, y: 0, k: 0.3, ley: false };
  // Un paso puede tener varios flujos posibles (el propio del producto o el general): vale el primero activo.
  const flujoDe = (p) => { const fs = [].concat(p.flujo || []).map((k) => est.vivo?.flujos?.[k]).filter(Boolean); return fs.find((f) => f.activo) || fs[0] || null; };
  const estadoDe = (p) => {
    if (p.tipo === "salida") return "salida";
    if (CAR[p.l].apagado) return "nada";   // 9-dic (Max): Emilia y Sofía no tienen nada construido ni funcionando
    if (p.flujo) { if (!est.vivo) return api && F ? "vivo" : "plan"; const f = flujoDe(p); return !f ? "falta" : f.activo ? "activo" : "pausado"; }
    return p.est;
  };
  const funciona = (p) => !["pausado", "falta", "nada"].includes(estadoDe(p));

  // 9-dic (Max): embudos lado a lado (principal, si no contesta, remarketing): una franja vertical por embudo con su título arriba.
  const columnas = () => COLS.map((k) => `<div class="fl-col" style="left:${IZQ + k.c0 * PX - 34}px;width:${(k.c1 - k.c0 + 1) * PX - 32}px;height:${G.H}px;--c:${k.color}"><div class="fl-col-t"><b>${esc(k.t)}</b><span>${esc(k.s || "")}</span></div></div>`).join("");
  const anchoCol = (k) => ({ x: IZQ + k.c0 * PX - 34, w: (k.c1 - k.c0 + 1) * PX - 32 });
  const carriles = () => columnas() + CARR.map((c) => { const g = G.carril[c.id];
    if (c.col !== undefined) { const a = anchoCol(COLS[c.col]);
      return `<div class="fl-car encol" data-car="${c.id}" style="top:${g.y}px;height:${g.h}px;left:${a.x}px;width:${a.w}px;right:auto;--c:${c.c}"><button class="fl-car-c" data-ir-car="${c.id}"><b>${esc(c.t)}</b>${c.s ? `<span>${esc(c.s)}</span>` : ""}</button></div>`; }
    return `<div class="fl-car${c.apagado ? " off" : ""}" data-car="${c.id}" style="top:${g.y}px;height:${g.h}px;--c:${c.c}"><button class="fl-car-t" data-ir-car="${c.id}"><b>${c.t}</b><span>${c.s}${c.apagado ? " · sin construir" : ""}</span></button></div>`; }).join("");
  const nodo = (p, cnt) => { const q = caja(G, p), e = estadoDe(p), [eT, eC] = ESTADOS[e], u = ultimaPrueba(est.log, p.id), pe = estadoPrueba(u);
    const prueba = p.prueba && api ? `<span class="fl-pr ${pe}">${pe === "no" ? "Sin probar" : pe === "mal" ? "Falló " + fechaCorta(u.en) : (pe === "vieja" ? "Volver a probar · " : "Probado ") + fechaCorta(u.en)}</span>` : "";
    return `<button class="fl-n ${clase(p)} ${eC}${est.sel === p.id ? " sel" : ""}" data-n="${p.id}" style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--c:${CAR[p.l].c}">
      <span class="fl-e">${eT}${p.fallas?.length ? ` <i class="fl-f" title="Por mejorar">${p.fallas.length}</i>` : ""}</span>
      <b class="fl-t">${esc(p.t)}</b>${p.tipo === "salida" ? "" : `<span class="fl-r">${esc(p.r)}</span>`}${prueba}
      ${cnt?.n ? `<span class="fl-c" title="Leads aquí hoy">${cnt.n}</span>` : ""}</button>`; };
  const flechas = (cnts) => `<svg class="fl-s" width="${G.W}" height="${G.H}"><defs>
      ${["eje", "rama", "sale", "off"].map((k) => `<marker id="fl-m-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${k === "eje" ? 4 : 7}" markerHeight="${k === "eje" ? 4 : 7}" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>`).join("")}</defs>
    ${FL.map((f, j) => { const d = ruta(G, PS, f); const A = PS[f[0]], B = PS[f[1]];
      const off = CAR[A.l].apagado || CAR[B.l].apagado || !funciona(B), t = f[3], mk = off ? "off" : t === "eje" ? "eje" : t === "sale" ? "sale" : "rama";
      const vivo = !off && t !== "sale" && (cnts[f[0]]?.n || 0) > 0;
      return `<path class="fl-a ${t}${off ? " off" : ""}${vivo ? " vivo" : ""}" data-f="${j}" data-a="${f[0]}" data-b="${f[1]}" d="${d}" style="--c:${CAR[A.l].c}" marker-end="url(#fl-m-${mk})"/>`; }).join("")}</svg>`
    + FL.map((f, j) => f[2] ? `<span class="fl-et ${f[3]}" data-et="${j}">${esc(f[2])}</span>` : "").join("");

  const html = `<div class="sl fl"><div class="fl-v" tabindex="0" aria-label="Lienzo del flujo: arrastra para moverte, pellizca o usa + y − para acercar"><div class="fl-w" style="width:${G.W}px;height:${G.H}px"></div></div>
    <div class="fl-hud"><div class="fl-tit"><b>Flujo del lead${F ? " · " + esc(F) : ""}</b><span class="fl-res"></span></div>
      ${CASOS[serv] ? `<div class="fl-vis"><button data-vista="diagrama">Diagrama</button><button data-vista="resumen" class="${vista === "resumen" ? "on" : ""}">Resumen</button><button data-vista="casos" class="${vista === "casos" ? "on" : ""}">Todos los casos</button></div>` : ""}
      <button class="fl-lb" data-ley aria-expanded="false">Cómo leerlo</button></div>
    <div class="fl-ley" hidden>
      <div><i class="eje"></i>Camino principal</div><div><i class="rama"></i>Camino alternativo</div><div><i class="sale"></i>Se cae del camino</div><div><i class="vuelve"></i>Vuelve atrás</div>
      <hr><div><i class="st ok"></i>Funcionando</div><div><i class="st pau"></i>En pausa</div><div><i class="st nada"></i>Sin construir</div>
      <hr><div><i class="nm">4</i>Leads en ese paso hoy</div><p>Arrastra para moverte, pellizca o usa + y − para acercar. Toca un paso para ver qué pasa ahí y probarlo.</p></div>
    <div class="fl-mini"><div class="fl-mini-w"></div><div class="fl-mini-v"></div></div>
    <div class="fl-z"><button data-z="menos" aria-label="Alejar">−</button><button data-z="mas" aria-label="Acercar">+</button><button data-z="ajustar">Ver todo</button></div>
    <aside class="fl-p" hidden></aside></div>`;

  const wire = async (sl) => {
    const V = sl.querySelector(".fl-v"), W = sl.querySelector(".fl-w"), Pn = sl.querySelector(".fl-p"), R = sl.querySelector(".fl-res"), MI = sl.querySelector(".fl-mini"), MV = sl.querySelector(".fl-mini-v");
    const MS = 200 / G.W;   // escala del minimapa
    MI.style.height = G.H * MS + "px"; MI.querySelector(".fl-mini-w").innerHTML = CARR.map((c) => { const a = c.col !== undefined ? anchoCol(COLS[c.col]) : { x: 0, w: G.W }; return `<i style="top:${G.carril[c.id].y * MS}px;height:${G.carril[c.id].h * MS}px;left:${a.x * MS}px;width:${a.w * MS}px;right:auto;background:${c.c}"></i>`; }).join("")
      + PSs.map((p) => { const q = caja(G, p); return `<b class="${clase(p)}" style="left:${q.x * MS}px;top:${q.y * MS}px;width:${q.w * MS}px;height:${q.h * MS}px;--c:${CAR[p.l].c}"></b>`; }).join("");
    const escalaDeck = () => sl.getBoundingClientRect().width / sl.offsetWidth || 1;
    const libre = () => V.clientWidth - (Pn.hidden ? 0 : 520);   // el panel de detalle tapa la derecha
    const aplicar = (suave) => {
      W.style.transition = suave ? "transform .5s cubic-bezier(.2,.7,.2,1)" : "none"; W.style.transform = `translate(${est.x}px,${est.y}px) scale(${est.k})`;
      W.classList.toggle("lejos", est.k < 0.5);
      // El nombre del carril acompaña al moverse: queda pegado al borde izquierdo de la pantalla
      const izq = Math.max(0, -est.x / est.k + 16); W.querySelectorAll(".fl-car-t").forEach((t) => { t.style.transform = `translateX(${izq}px)`; t.classList.toggle("pega", izq > 0); });
      MV.style.cssText = `left:${-est.x / est.k * MS}px;top:${-est.y / est.k * MS}px;width:${V.clientWidth / est.k * MS}px;height:${V.clientHeight / est.k * MS}px`;
    };
    // Encuadra dejando libre la franja de arriba (título) y la de abajo (controles)
    const ARR = 84, ABA = 20;
    const encuadrar = (x0, y0, w, h, suave = true, kMax = 1.1) => { const vw = libre() - 40, vh = V.clientHeight - ARR - ABA; est.k = Math.min(kMax, Math.min(vw / w, vh / h)); est.x = 20 + (vw - w * est.k) / 2 - x0 * est.k; est.y = ARR + (vh - h * est.k) / 2 - y0 * est.k; aplicar(suave); };
    const todo = (s) => encuadrar(0, 0, G.W, G.H, s);
    const carril = (id) => { const qs = PSs.filter((p) => p.l === id).map((p) => caja(G, p)), g = G.carril[id];
      const x0 = Math.min(...qs.map((q) => q.x)) - 60, x1 = Math.max(...qs.map((q) => q.x + q.w)) + 60; encuadrar(x0, g.y - 20, x1 - x0, g.h + 40); };
    const zoom = (f, cx = V.clientWidth / 2, cy = V.clientHeight / 2) => { const k2 = Math.max(0.12, Math.min(2, est.k * f)); est.x = cx - (cx - est.x) * (k2 / est.k); est.y = cy - (cy - est.y) * (k2 / est.k); est.k = k2; aplicar(false); };
    const enfocar = (p) => { const q = caja(G, p), k = Math.max(est.k, 0.75), vw = libre(); est.k = Math.min(k, 1.1); est.x = vw / 2 - (q.x + q.w / 2) * est.k; est.y = V.clientHeight / 2 - (q.y + q.h / 2) * est.k; aplicar(true); };

    const etiquetas = () => W.querySelectorAll(".fl-et").forEach((e) => { const pa = W.querySelector(`.fl-a[data-f="${e.dataset.et}"]`); if (!pa) return;
      const L = pa.getTotalLength(), pt = pa.getPointAtLength(L * (FL[+e.dataset.et][3] === "eje" ? 0.5 : 0.5)); e.style.left = pt.x + "px"; e.style.top = pt.y + "px"; });
    const pintar = () => {
      const cnts = conteo?.por || {};
      W.innerHTML = carriles() + flechas(cnts) + PSs.map((p) => nodo(p, cnts[p.id])).join("");
      etiquetas(); aplicar(false);
      const conPrueba = PSs.filter((p) => p.prueba && !CAR[p.l].apagado), ok = conPrueba.filter((p) => estadoPrueba(ultimaPrueba(est.log, p.id)) === "ok").length;
      const caidos = PSs.filter((p) => p.tipo === "salida").reduce((s, p) => s + (cnts[p.id]?.n || 0), 0);
      R.innerHTML = !api ? "" : est.cargando ? "Cargando…" : est.error ? `<em class="mal">${esc(est.error)}</em>`
        : conteo ? `<em>${conteo.total} leads</em><em class="${caidos ? "mal" : ""}">${caidos} se cayeron</em>${conteo.fuera ? `<em>${conteo.fuera} sin etapa</em>` : ""}<em class="${ok === conPrueba.length ? "ok" : "warn"}">${ok}/${conPrueba.length} pasos probados</em>` : "";
      if (est.sel) panel();
    };
    // Al pasar sobre un paso se iluminan sus conexiones y lo demás se apaga: se ve de dónde viene y adónde va.
    const resaltar = (id) => { W.classList.toggle("foco", !!id); if (!id) { W.querySelectorAll(".on").forEach((e) => e.classList.remove("on")); return; }
      const vec = new Set([id]); W.querySelectorAll(".fl-a").forEach((pa) => { const on = pa.dataset.a === id || pa.dataset.b === id; pa.classList.toggle("on", on); if (on) { vec.add(pa.dataset.a); vec.add(pa.dataset.b); } W.querySelector(`.fl-et[data-et="${pa.dataset.f}"]`)?.classList.toggle("on", on); });
      W.querySelectorAll(".fl-n").forEach((n2) => n2.classList.toggle("on", vec.has(n2.dataset.n))); };

    const guardarPrueba = async (id, ok, nota) => {
      const doc = `/doc/config/flujo-pruebas-${serv}`;
      for (let intento = 0; intento < 2; intento++) {
        const r = await api(doc).catch(() => ({ doc: null })); const datos = r.doc?.datos || {};
        let por = ""; try { por = localStorage.getItem("nt-mk-nombre") || ""; } catch {}
        datos[id] = [{ en: new Date().toISOString(), ok, nota: String(nota || "").slice(0, 600), por }, ...(datos[id] || [])].slice(0, 20);
        const w = await api(doc, { method: "PUT", body: { datos, titulo: `Pruebas del flujo · ${F}`, estado: "vigente", version: r.doc?.version } }).catch((e) => ({ error: e.message }));
        if (w._status !== 409) { if (!w.error) est.log = datos; return w; }
      }
      return { error: "Otra persona guardó al mismo tiempo. Prueba de nuevo." };
    };

    const panel = () => {
      const p = PS[est.sel]; if (!p) { Pn.hidden = true; return; }
      const cnt = conteo?.por?.[p.id], e = estadoDe(p), f = p.flujo && flujoDe(p), car = CAR[p.l], hist = (est.log?.[p.id] || []).slice(0, 4);
      Pn.hidden = false; Pn.style.setProperty("--c", car.c);
      Pn.innerHTML = `<button class="fl-x" aria-label="Cerrar">${icon("cerrar", 16)}</button>
        <div class="fl-pk">${(() => { const k = COLS.find((x) => p.c >= x.c0 && p.c <= x.c1); return k ? `${k.t} · ${car.t}` : car.t + (p.tipo === "salida" ? " · se cae aquí" : p.eje ? "" : " · camino alternativo"); })()}</div><h3>${esc(p.t)}</h3>
        <div class="fl-pe ${ESTADOS[e][1]}">${ESTADOS[e][0]}</div>
        ${conteo ? `<div class="fl-ph"><b>${cnt?.n || 0}</b><span>${p.tipo === "salida" ? ((cnt?.n || 0) === 1 ? "lead quedó aquí" : "leads quedaron aquí") : ((cnt?.n || 0) === 1 ? "lead en este paso" : "leads en este paso")}</span></div>` : ""}
        <h4>Qué pasa aquí</h4><ul class="fl-q">${p.d.map((x2) => `<li>${esc(x2)}</li>`).join("")}</ul>
        ${[p.guion, p.guion2].filter(Boolean).map((g, k) => `<h4>${k ? "Y la llamada siguiente" : "Guion de esta llamada"} · ${esc(g.t)}</h4><ol class="fl-guion">${g.pasos.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ol>`).join("")}
        ${p.llega ? `<h4>Con qué llega María</h4><div class="fl-llega">${esc(p.llega)}</div>` : ""}
        ${p.msg ? `<h4>Mensaje que sale</h4><div class="fl-msg">${esc(p.msg)}</div>` : ""}
        ${p.variantes ? `<h4>WhatsApp que sale, según hasta dónde llegó la llamada</h4>${p.variantes.map((w) => `<div class="fl-var"><b>${esc(w.cuando)}</b>${w.plantilla ? `<code>${esc(w.plantilla)}</code>` : ""}</div><div class="fl-wa"><p>${esc(w.texto)}</p>${(w.botones || []).length ? `<div class="fl-wa-b">${w.botones.map((b) => `<span>${esc(b)}</span>`).join("")}</div>` : ""}</div>`).join("")}` : ""}
        ${p.wa ? `<h4>WhatsApp que sale${p.wa.plantilla ? ` · <code>${esc(p.wa.plantilla)}</code>` : ""}</h4><div class="fl-wa">${p.wa.media ? `<div class="fl-wa-m${p.wa.media.tipo === "video" ? " vid" : ""}"><img src="${esc(p.wa.media.src)}" alt=""></div>` : ""}<p>${esc(p.wa.texto)}</p>${(p.wa.botones || []).length ? `<div class="fl-wa-b">${p.wa.botones.map((b) => `<span>${esc(b)}</span>`).join("")}</div>` : ""}</div>` : ""}
        ${p.correo ? `<h4>Correo que sale</h4><div class="fl-mail-a">Asunto: <b>${esc(p.correo.asunto)}</b></div><div class="fl-mail"><iframe src="${esc(p.correo.url)}" loading="lazy" title="${esc(p.correo.asunto)}"></iframe></div><a class="fl-mail-l" href="${esc(p.correo.url)}" target="_blank" rel="noopener">Abrir el correo completo</a>` : ""}
        ${p.fallas?.length ? `<h4>Por mejorar</h4><ul class="fl-q mal">${p.fallas.map((x2) => `<li>${esc(x2)}</li>`).join("")}</ul>` : ""}
        ${p.prueba && api && !car.apagado ? `<h4>¿Lo probamos?</h4>
          ${p.prueba.caso && llamar ? `<button class="fl-go" data-llamar="${p.prueba.caso}">${icon("fono", 18)} Que María me llame</button>` : ""}
          ${p.prueba.pasos ? `<p class="fl-pp">${esc(p.prueba.pasos)}</p>` : ""}
          <div class="fl-res2"></div>
          <div class="fl-rg"><input class="fl-nota" placeholder="Comentario (opcional)"><button data-ok="1">${icon("check", 14)} Funcionó</button><button data-ok="0" class="mal">Falló</button></div>
          ${hist.length ? `<ul class="fl-hist">${hist.map((h) => `<li class="${h.ok === false ? "mal" : "ok"}"><b>${h.ok === false ? "Falló" : "Funcionó"}</b> ${fechaCorta(h.en)}${h.por ? " · " + esc(h.por) : ""}${h.nota ? `<span>${esc(h.nota)}</span>` : ""}</li>`).join("")}</ul>` : ""}` : ""}`;
      Pn.querySelector(".fl-x").onclick = (ev) => { ev.stopPropagation(); seleccionar(null); };
      Pn.querySelectorAll("input").forEach((i) => i.addEventListener("keydown", (ev) => ev.stopPropagation()));
      Pn.querySelectorAll("[data-sel]").forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); seleccionar(b.dataset.sel, true); }));
      Pn.querySelector("[data-llamar]")?.addEventListener("click", async (ev) => { ev.stopPropagation(); const b = ev.currentTarget, out = Pn.querySelector(".fl-res2");
        b.disabled = true; out.className = "fl-res2"; out.textContent = "Pidiendo la llamada…"; const r = await llamar(b.dataset.llamar).catch((er) => ({ error: er.message }));
        b.disabled = false; out.className = "fl-res2 " + (r?.ok ? "ok" : r?.cancelado ? "" : "mal"); out.textContent = r?.cancelado ? "" : r?.ok ? "María está llamando. Cuando termine, marca cómo salió." : r?.error || "No se pudo pedir la llamada."; });
      Pn.querySelectorAll("[data-ok]").forEach((b) => b.addEventListener("click", async (ev) => { ev.stopPropagation(); b.disabled = true;
        const r = await guardarPrueba(p.id, b.dataset.ok === "1", Pn.querySelector(".fl-nota")?.value);
        if (r?.error) { const o = Pn.querySelector(".fl-res2"); o.className = "fl-res2 mal"; o.textContent = r.error; b.disabled = false; return; } pintar(); }));
    };
    const seleccionar = (id, mover = false) => { est.sel = id; W.querySelectorAll(".fl-n").forEach((x2) => x2.classList.toggle("sel", x2.dataset.n === id));
      if (!id) { Pn.hidden = true; return; } panel(); if (mover) enfocar(PS[id]); };

    // Moverse: arrastrar el fondo, dos dedos o rueda para desplazar, pellizco o Ctrl+rueda para acercar, doble clic para acercar ahí.
    let arr = null;
    V.addEventListener("pointerdown", (ev) => { if (ev.target.closest(".fl-n,button,input")) return; arr = { x: ev.clientX, y: ev.clientY, x0: est.x, y0: est.y }; V.setPointerCapture(ev.pointerId); V.classList.add("mueve"); });
    V.addEventListener("pointermove", (ev) => { if (!arr) return; const s = escalaDeck(); est.x = arr.x0 + (ev.clientX - arr.x) / s; est.y = arr.y0 + (ev.clientY - arr.y) / s; aplicar(false); });
    const soltar = () => { arr = null; V.classList.remove("mueve"); }; V.addEventListener("pointerup", soltar); V.addEventListener("pointercancel", soltar);
    V.addEventListener("wheel", (ev) => { ev.preventDefault(); const s = escalaDeck(), r = V.getBoundingClientRect(), cx = (ev.clientX - r.left) / s, cy = (ev.clientY - r.top) / s;
      if (ev.ctrlKey || ev.metaKey) zoom(Math.exp(-ev.deltaY * 0.012), cx, cy); else { est.x -= ev.deltaX / s; est.y -= ev.deltaY / s; aplicar(false); } }, { passive: false });
    V.addEventListener("dblclick", (ev) => { if (ev.target.closest(".fl-n")) return; const s = escalaDeck(), r = V.getBoundingClientRect(); zoom(1.6, (ev.clientX - r.left) / s, (ev.clientY - r.top) / s); });
    ["touchstart", "touchend"].forEach((t) => sl.addEventListener(t, (ev) => ev.stopPropagation(), { passive: true }));
    V.addEventListener("keydown", (ev) => { if (ev.key === "+" || ev.key === "=") { zoom(1.25); ev.stopPropagation(); } if (ev.key === "-") { zoom(0.8); ev.stopPropagation(); } if (ev.key === "0") { todo(true); ev.stopPropagation(); } });
    W.addEventListener("click", (ev) => { const c = ev.target.closest("[data-ir-car]"); if (c) { ev.stopPropagation(); carril(c.dataset.irCar); return; }
      const n2 = ev.target.closest(".fl-n"); if (!n2) return; ev.stopPropagation(); seleccionar(n2.dataset.n, true); });
    W.addEventListener("pointerover", (ev) => { const n2 = ev.target.closest(".fl-n"); if (n2) resaltar(n2.dataset.n); });
    W.addEventListener("pointerout", (ev) => { const n2 = ev.target.closest(".fl-n"); if (n2 && !n2.contains(ev.relatedTarget)) resaltar(null); });
    // Minimapa: tocar o arrastrar mueve la vista a ese lugar
    let mArr = false; const irMini = (ev) => { const r = MI.getBoundingClientRect(), s = r.width / 200; const wx = (ev.clientX - r.left) / s / MS, wy = (ev.clientY - r.top) / s / MS;
      est.x = V.clientWidth / 2 - wx * est.k; est.y = V.clientHeight / 2 - wy * est.k; aplicar(false); };
    MI.addEventListener("pointerdown", (ev) => { ev.stopPropagation(); mArr = true; MI.setPointerCapture(ev.pointerId); irMini(ev); });
    MI.addEventListener("pointermove", (ev) => mArr && irMini(ev)); MI.addEventListener("pointerup", () => (mArr = false));
    sl.querySelector(".fl-z").addEventListener("click", (ev) => { const b = ev.target.closest("[data-z]"); if (!b) return; ev.stopPropagation();
      if (b.dataset.z === "mas") zoom(1.3); if (b.dataset.z === "menos") zoom(1 / 1.3); if (b.dataset.z === "ajustar") todo(true); });
    sl.querySelector("[data-ley]").addEventListener("click", (ev) => { ev.stopPropagation(); est.ley = !est.ley; sl.querySelector(".fl-ley").hidden = !est.ley; ev.currentTarget.setAttribute("aria-expanded", est.ley); });

    sl.querySelector(".fl-vis")?.addEventListener("click", (ev) => { const bt = ev.target.closest("[data-vista]"); if (!bt || bt.dataset.vista === vista) return; ev.stopPropagation();
      const nuevo = slideFlujo(P, { ...opts, vista: bt.dataset.vista }), t = document.createElement("div"); t.innerHTML = nuevo.html; const n = t.firstElementChild; sl.replaceWith(n); nuevo.wire(n); });
    pintar(); todo(false);
    if (api && F) {
      const [vivo, log] = await Promise.all([api(`/flujo/estado?servicio=${serv}`).catch((e) => ({ error: e.message })), api(`/doc/config/flujo-pruebas-${serv}`).catch(() => ({ doc: null }))]);
      est.cargando = false; if (vivo.error) est.error = vivo.error; else est.vivo = vivo; est.log = log.doc?.datos || {};
      if (sl.isConnected) pintar();
    } else if (api && !F) { est.cargando = false; est.error = "Este producto aún no tiene flujo propio en Nexor"; pintar(); }
  };
  return { html, wire };
}
