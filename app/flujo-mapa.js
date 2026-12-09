// Flujo del lead: un lienzo explorable de TODO el recorrido que funciona hoy (Mejora 2.0, 9-dic, Max: "super entendible,
// explorable como un lienzo… donde se pueda ver cada cosa del flujo que tenemos hoy funcionando. Así sabemos dónde nos
// estamos cayendo. Debemos siempre testear todo el flujo").
// Fuentes: los tableros de Miro (Flujo comercial GENERAL, María, Claudio externo, Emilia, Sofía, Safety Gate), el vault
// (María en Nexor, 9-dic) y Nexor en vivo (/flujo/estado: qué flujos están activos y en qué etapa está hoy cada lead).
// Cada paso dice qué pasa, quién lo hace, si está activo, cuántos leads hay ahí hoy y cuándo se probó por última vez.
import { esc, icon } from "./ui.js";

const PRODUCTO = { hovmand: "Hovmand", safetygate: "Safety Gate", pintura: "Pintura", hologramas: "Hologramas", "demarcacion-virtual": "Hologramas" };

// Carriles: uno por dueño del lead, en el orden en que el lead los recorre.
const CARRILES = [
  { id: "e", t: "Entrada", s: "Cómo llega el lead", c: "#64748B", filas: 2 },
  { id: "m", t: "María", s: "TOFU · hasta la reunión", c: "#056CF2", filas: 3 },
  { id: "r", t: "Reunión", s: "La frontera: aquí entra Claudio", c: "#0E7490", filas: 1 },
  { id: "c", t: "Claudio", s: "MOFU · de la reunión a cotizar", c: "#6D28D9", filas: 2 },
  { id: "b", t: "Emilia", s: "BOFU · cotización y cierre", c: "#15803D", filas: 1 },
  { id: "s", t: "Sofía", s: "Retoma a los que se enfriaron", c: "#C2410C", filas: 1 },
];

// Los pasos. flujo = clave de /flujo/estado (su estado en Nexor); sin flujo, el estado es el escrito aquí (fuera de Nexor).
// tipo: paso | salida (donde el lead se cae del camino). prueba: caso = se prueba con una llamada real de María; si no, pasos a mano.
function pasos(serv) {
  const hov = serv === "hovmand";
  return [
    // Entrada
    { id: "anuncio", l: "e", c: 0, f: 0, t: "Anuncio en Meta", r: "Las piezas de esta campaña, con sus UTM", est: "plan",
      d: ["Cada anuncio lleva a la landing con utm_campaign, utm_content (la pieza) y utm_term (el conjunto).", "Así María sabe desde qué anuncio llegó y lo usa en la conversación."],
      prueba: { pasos: "Abrir el anuncio en vista previa y tocar el botón: debe abrir la landing con las UTM en la dirección." } },
    { id: "landing", l: "e", c: 1, f: 0, t: "Landing con formulario", r: "Deja nombre, teléfono, correo y cargo", est: "plan",
      d: ["Al enviar, el lead nace en Nexor y en el CRM (llamada.ts) y entra a la María general.", "Si es de un producto con flujo propio, la función de entrada lo pasa a la María de ese producto."],
      prueba: { pasos: "Enviar el formulario con un número de prueba y revisar que aparezca en Nexor con su origen y la llamada salga sola." } },
    { id: "ficha", l: "e", c: 2, f: 0, t: "Se arma la ficha", r: "Campaña, anuncio y landing en el contexto de María", flujo: "general",
      d: ["Función María - Contexto de campaña al iniciar: carga la ficha de la campaña en el contexto.", hov ? "Hovmand lleva su ficha dentro de la función." : "La ficha sale de Médula (Campañas/<producto>.md)."],
      prueba: { caso: "formulario", pasos: "La llamada de prueba debe nombrar el producto y el anuncio correctos." } },
    { id: "whatsapp", l: "e", c: 0, f: 1, t: "Escribe directo por WhatsApp", r: "María Recepción lo ubica en su producto", flujo: "recepcion",
      d: ["Entra sin código: en 1 a 3 mensajes descubre qué necesita y lo pasa a la María del producto.", "El traspaso es invisible: mismo chat, sin volver a saludar."],
      prueba: { pasos: "Escribirle a María desde un número de prueba, sin código, y ver que termine en la María del producto." } },
    { id: "abandono", l: "e", c: 1, f: 1, t: "Deja el formulario a medias", r: "Dejó teléfono o correo y se fue", flujo: "abandonos",
      d: ["A los pocos minutos se crea como lead con lo que alcanzó a escribir.", "Entra a su propia secuencia de abandono, con otro mensaje."],
      prueba: { caso: "abandono" } },

    // María
    { id: "llamada1", l: "m", c: 2, f: 0, t: "Llamada inmediata", r: hov ? "Al tiro, también fuera de horario si envió el formulario" : "Lunes a viernes de 9:00 a 17:00, en minutos", flujo: "prospeccion",
      d: ["Llama en cuanto entra el lead. María llama solo de 9:00 a 17:00, salvo quien envía el formulario" + (hov ? ": a ese se le llama al tiro, a cualquier hora." : "."), "Después de la llamada le escribe por WhatsApp."],
      prueba: { caso: "formulario" } },
    { id: "llamada2", l: "m", c: 3, f: 0, t: "Segunda llamada", r: "Una hora después, si no contestó", flujo: "prospeccion",
      d: ["Si no contesta la primera, vuelve a llamar una hora después.", "Si contesta otra persona, deja recado y pregunta cuándo ubicarlo."] },
    { id: "dias", l: "m", c: 4, f: 0, t: "Días siguientes", r: hov ? "1 llamada por día hábil, 7 días, cada día a otra hora" : "Llamadas 3 y 4 en otra franja, con WhatsApp B y C", flujo: "prospeccion",
      d: hov ? ["Tras las 2 primeras llamadas: 1 llamada por día hábil durante 7 días (15, 11, 16, 10, 14, 12 y 9 h).", "Tope de 10 llamadas. Solo la plantilla seguimos_v1.", "Al terminar sin respuesta pasa a remarketing."]
        : ["Día 1: llamada 3 en la franja contraria y WhatsApp B.", "Día 2: llamada 4 y WhatsApp C, que invita a la reunión.", "Sin respuesta: pasa a remarketing."],
      prueba: { caso: "dias" } },
    { id: "conversa", l: "m", c: 5, f: 0, t: "Conversa y califica", r: "Entiende el dolor y lleva a la reunión", flujo: "prospeccion",
      d: ["Pregunta con propósito, una cosa a la vez, y explica de qué depende el valor sin dar precios.", "Lo que hace con cada caso está en la lámina Qué hace con cada lead."] },
    { id: "agenda", l: "m", c: 6, f: 0, t: "Agenda la reunión", r: "Meet en el CRM, una por hora · Prospecto en Zoho", flujo: "prospeccion",
      d: ["Crea el evento en el CRM con Google Meet; en Zoho queda como Prospecto.", "A los 5 minutos el lead pasa al flujo de antes de la reunión."],
      prueba: { pasos: "En la llamada de prueba, pedir la reunión y revisar que aparezca en el CRM, el calendario y Zoho." } },
    { id: "prereunion", l: "m", c: 7, f: 0, t: "Antes de la reunión", r: hov ? "Confirma y manda el link para cambiar la hora" : "Recordatorios antes de la reunión online", flujo: ["prereunion", "prereunion_general"],
      d: [hov ? "El día hábil anterior (o 2 h antes si es el mismo día) le escribe para confirmar, con un link para reagendar con un toque." : "Le recuerda la reunión y el enlace de Meet; 5 minutos antes le avisa que comienza.", "A las 7:00 María manda a César y Bastián su agenda del día en PDF."],
      fallas: hov ? ["El flujo de antes de la reunión es el general y aún usa el prompt antiguo: dice reunión de 15 minutos.", "La plantilla del aviso de antes de la reunión está en revisión de Meta."] : [],
      prueba: { pasos: "Agendar una reunión de prueba, abrir el link de reagendar y mover la hora: debe cambiar en Nexor, el calendario y el ARM." } },
    { id: "abandono_seq", l: "m", c: 2, f: 1, t: "Secuencia de abandono", r: hov ? "Primero un WhatsApp de saludo, la llamada a las 3 h" : "WhatsApp de abandono y llamada a los 15 min", flujo: "abandonos",
      d: hov ? ["Primero le escribe por WhatsApp; a las 3 horas lo llama.", "Después sigue con los días siguientes y, al terminar, pasa a remarketing."] : ["WhatsApp de abandono y llamada de María a los 15 minutos.", "Solo correo: un correo con botón para retomar."],
      prueba: { caso: "abandono" } },
    { id: "remarketing", l: "m", c: 4, f: 1, t: "Remarketing", r: "3 días, un WhatsApp por día, y un correo", flujo: "remarketing",
      d: ["Para los que no contestaron: un WhatsApp al día durante 3 días y un correo.", "Si sigue sin responder, se cierra (Limbo)."],
      fallas: ["Visto el 11-nov en Miro: elegía entre 2 plantillas y repetía el mismo mensaje. Revisar en la prueba."],
      prueba: { caso: "remarketing" } },
    { id: "humano", l: "m", c: 2, f: 2, t: "Pide una persona", r: "Requiere humano: ningún agente le escribe", tipo: "salida",
      d: ["Pasa a Requiere humano y la IA se detiene.", "Una persona lo toma y lo mueve de etapa. Con reunión agendada sigue en la reunión."] },
    { id: "nocal", l: "m", c: 3, f: 2, t: "No califica", r: "Bajo el mínimo o fuera de Chile", tipo: "salida",
      d: ["Se cierra con su motivo. Queda guardado para la base de no calificados."] },
    { id: "nointeres", l: "m", c: 4, f: 2, t: "No le interesa", r: "O pidió que no lo contacten", tipo: "salida",
      d: ["Se cierra en Limbo. Ningún agente le vuelve a escribir; solo una persona puede reabrirlo."] },
    { id: "sinresp", l: "m", c: 5, f: 2, t: "Nunca respondió", r: "Terminó llamadas y remarketing sin respuesta", tipo: "salida",
      d: ["Se cierra en Limbo después del remarketing.", "Más adelante lo puede retomar Sofía."] },

    // Reunión
    { id: "reunion", l: "r", c: 8, f: 0, t: "Reunión online", r: "Claudio entra 2 min antes, graba y hace la minuta", flujo: "claudio_prereunion",
      d: ["Claudio entra con el bot de grabación y lee el chat del Meet.", "Si nadie lo admite a los 5 minutos, avisa al equipo."],
      prueba: { pasos: "Hacer una reunión de prueba y revisar que Claudio entre, grabe y deje la minuta." } },
    { id: "reagenda", l: "r", c: 7, f: 0, t: "Cambia la hora", r: hov ? "Un toque en el link y se mueve todo" : "Se le propone otro horario hasta acordar", flujo: "claudio_prereunion",
      d: hov ? ["Elige otro horario libre y la reunión se mueve en Nexor, el calendario y el ARM; Nexor le avisa al lead."] : ["Se revisa el calendario y se le propone otro horario; si propone otro, se busca hasta acordar.", "Al acordar: calendarios, correo y WhatsApp al lead."] },
    { id: "noshow", l: "r", c: 9, f: 0, t: "No llegó", r: "Recordatorio a los 3 min; María lo vuelve a llamar", flujo: "claudio_prereunion",
      d: ["Recordatorio a los 3 minutos." + (hov ? " A los 10 minutos María lo llama sabiendo que no llegó y le ofrece otro horario." : " A los 5 pasa a Requiere humano."), "Sigue siendo de María: nunca pasa a Claudio si la reunión no ocurrió."],
      prueba: { caso: "no_show" } },

    // Claudio
    { id: "minuta", l: "c", c: 0, f: 0, t: "Minuta y propuesta", r: "Le escribe a César lo que entendió y qué propone", est: "activo",
      d: ["Claudio hace la minuta y la ficha del lead con la grabación.", "Le escribe a César (Bastián también puede visar): lo que entendió y su propuesta de camino."] },
    { id: "visado", l: "c", c: 1, f: 0, t: "Visado", r: "César o Bastián: el primero que visa elige el camino", est: "activo",
      d: ["Caminos: no (se cierra), reagendar o standby, visita presencial, cotizar directo o pasar a una persona.", "El lead pasa solo a la etapa del camino elegido."],
      prueba: { pasos: "Visar una minuta de prueba y revisar que el lead cambie de etapa solo." } },
    { id: "precot", l: "c", c: 2, f: 0, t: "Pre cotización", r: "Confirma el producto y qué necesita", flujo: "claudio_precot",
      d: ["Claudio externo, por WhatsApp: confirma producto y necesidad.", "Si está listo, pasa a Preparación."] },
    { id: "levant", l: "c", c: 2, f: 1, t: "Visita de Bastián", r: "Levantamiento en terreno", flujo: "claudio_levant",
      d: ["Se agenda la visita; a las 7:00 y a las 13:00 Claudio le recuerda a Bastián sus visitas.", "30 minutos después pregunta cómo fue y arma la nota para visar."] },
    { id: "prep", l: "c", c: 3, f: 0, t: "Preparación", r: "Pide todo lo necesario para cotizar", flujo: "claudio_prep",
      d: ["Pide de una vez todo lo que falta para cotizar.", "Cuando el cliente envía todo, pasa a Cotización y avisa a Bastián."] },
    { id: "standby", l: "c", c: 1, f: 1, t: "Reagendar o standby", r: "Espera la fecha que dio el cliente", est: "activo",
      d: ["Al llegar la fecha, termina en otra reunión online o en la visita.", "Sin fecha: 2 meses por defecto."] },

    // Emilia
    { id: "cot", l: "b", c: 4, f: 0, t: "Cotización", r: "Seguimiento por WhatsApp los días 3, 7, 14 y 21", flujo: "emilia_cot",
      d: ["Emilia escribe desde su número; con 2 WhatsApp sin respuesta y 3 días hábiles, una llamada.", "Cambios y condiciones los anota y los pasa a Bastián; nunca inventa precios."] },
    { id: "forecast", l: "b", c: 5, f: 0, t: "Forecast", r: "Pide la fecha de la orden de compra", flujo: "emilia_forecast",
      d: ["Seguimiento cada 3 días hábiles hasta la orden de compra.", "No o más adelante: Standby, y lo retoma Sofía."] },
    { id: "ganado", l: "b", c: 6, f: 0, t: "Ganado", r: "Orden de compra recibida", est: "falta",
      d: ["Ganado en el CRM y en Zoho."] },

    // Sofía
    { id: "sofia", l: "s", c: 2, f: 0, t: "Sofía retoma", r: "Standby de 30 días y clientes de Zoho sin contacto en 6 meses", flujo: "sofia",
      d: ["Escribe desde su propio número con la plantilla del producto; hasta 50 clientes nuevos por día, sin duplicados.", "3 intentos por producto, uno al mes; si responde, agenda la reunión online y vuelve al flujo."] },
  ];
}

const FLECHAS = [
  ["anuncio", "landing"], ["landing", "ficha"], ["landing", "abandono", "lo deja a medias"], ["whatsapp", "ficha"], ["ficha", "llamada1"],
  ["abandono", "abandono_seq"], ["llamada1", "llamada2", "no contesta"], ["llamada2", "dias", "no contesta"], ["dias", "conversa", "contesta"],
  ["llamada1", "conversa", "contesta", "arco"], ["conversa", "agenda"], ["agenda", "prereunion"], ["dias", "remarketing", "sin respuesta"],
  ["abandono_seq", "dias"], ["remarketing", "sinresp", "sigue sin responder"], ["remarketing", "conversa", "responde", "vuelve"],
  ["conversa", "humano", "", "sale"], ["conversa", "nocal", "", "sale"], ["conversa", "nointeres", "", "sale"],
  ["prereunion", "reunion"], ["prereunion", "reagenda", "quiere otra hora"], ["reagenda", "reunion"], ["reunion", "noshow", "no llega"], ["noshow", "dias", "vuelve a María", "vuelve"],
  ["reunion", "minuta", "la reunión ocurre"], ["minuta", "visado"], ["visado", "precot", "cotizar"], ["visado", "levant", "visita"], ["visado", "standby", "más adelante"],
  ["precot", "prep"], ["levant", "prep"], ["prep", "cot"], ["cot", "forecast"], ["forecast", "ganado"], ["standby", "sofia", "se enfría", "baja"], ["sinresp", "sofia", "meses después", "baja"],
  ["sofia", "reunion", "agenda de nuevo", "vuelve"],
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

function contar(vivo) {
  const por = {};
  for (const [fl, etapas] of Object.entries(vivo?.conteo || {})) {
    const mapa = ETAPA[fl]; if (!mapa) continue;
    for (const [st, nn] of Object.entries(etapas)) {
      const id = (fl === "claudio_prereunion" && st === "contacto_humano") ? "humano" : SALIDA[st] || mapa[st] || mapa._;
      por[id] = por[id] || { n: 0, det: {} }; por[id].n += nn; por[id].det[NOMBRE_ETAPA[st] || st] = (por[id].det[NOMBRE_ETAPA[st] || st] || 0) + nn;
    }
  }
  return por;
}

// Geometría del lienzo (en px del mundo; el lienzo se escala y se mueve encima).
const IZQ = 310, CW = 320, CH = 150, PX = 430, PY = 186, TOPE = 46, PIE = 34;
function geometria() {
  let y = 0; const g = {};
  for (const c of CARRILES) { g[c.id] = { y, h: TOPE + c.filas * PY - (PY - CH) + PIE }; y += g[c.id].h + 24; }
  const cols = 10;
  return { carril: g, W: IZQ + cols * PX + 40, H: y };
}
const pos = (G, p) => ({ x: IZQ + p.c * PX, y: G.carril[p.l].y + TOPE + p.f * PY });

const ESTADOS = { activo: ["Activo", "ok"], pausado: ["Pausado en Nexor", "pau"], falta: ["Aún no existe", "fal"], plan: ["De esta campaña", "plan"], salida: ["Se cae aquí", "sal"], vivo: ["Sin datos en vivo", "plan"] };
const DIA = 864e5, VIGENCIA = 7;   // una prueba vale 7 días: después hay que volver a probar
const ultimaPrueba = (log, id) => (log?.[id] || [])[0] || null;
const estadoPrueba = (u) => !u ? "no" : u.ok === false ? "mal" : (Date.now() - new Date(u.en)) / DIA > VIGENCIA ? "vieja" : "ok";
const fechaCorta = (iso) => new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short" }).replace(".", "");

function ruta(G, PS, [a, b, , tipo]) {
  const A = PS[a], B = PS[b]; if (!A || !B) return "";
  const pa = pos(G, A), pb = pos(G, B), r = 18;
  if (tipo === "vuelve" || tipo === "arco") {   // vueltas atrás y saltos: curva por encima
    const x1 = pa.x + CW / 2, y1 = pa.y, x2 = pb.x + CW / 2, y2 = pb.y, alto = Math.min(y1, y2) - (tipo === "arco" ? 34 : 54);
    if (Math.abs(y1 - y2) < 4 || tipo === "arco") return `M${x1} ${y1} C${x1} ${alto} ${x2} ${alto} ${x2} ${y2}`;
    const sx = pa.x + (pb.x >= pa.x ? CW : 0), sy = pa.y + CH / 2, ex = pb.x + CW / 2, ey = pb.y + CH;
    return `M${sx} ${sy} C${sx + (pb.x >= pa.x ? 140 : -140)} ${sy} ${ex} ${ey + 160} ${ex} ${ey}`;
  }
  if (tipo === "baja") { const x1 = pa.x + CW / 2, y1 = pa.y + CH, x2 = pb.x + CW / 2, y2 = pb.y; return `M${x1} ${y1} C${x1} ${y1 + 260} ${x2} ${y2 - 260} ${x2} ${y2}`; }
  if (tipo === "sale") { const x1 = pa.x + CW / 2, y1 = pa.y + CH, x2 = pb.x + CW / 2, y2 = pb.y; return `M${x1} ${y1} C${x1} ${y1 + 120} ${x2} ${y2 - 120} ${x2} ${y2}`; }
  if (pb.y === pa.y && pb.x > pa.x) return `M${pa.x + CW} ${pa.y + CH / 2} H${pb.x}`;
  if (pb.x === pa.x) return pb.y > pa.y ? `M${pa.x + CW / 2} ${pa.y + CH} V${pb.y}` : `M${pa.x + CW / 2} ${pa.y} V${pb.y + CH}`;
  if (pb.x > pa.x) {   // hacia la derecha y a otra fila: codo por el medio del espacio entre columnas
    const sx = pa.x + CW, sy = pa.y + CH / 2, ex = pb.x, ey = pb.y + CH / 2, mx = ex - 25;
    const dir = ey > sy ? 1 : -1;
    return `M${sx} ${sy} H${mx - r} Q${mx} ${sy} ${mx} ${sy + dir * r} V${ey - dir * r} Q${mx} ${ey} ${mx + r} ${ey} H${ex}`;
  }
  // hacia la izquierda y abajo: baja, cruza por el pasillo y entra por arriba
  const sx = pa.x + CW / 2, sy = pa.y + CH, ex = pb.x + CW / 2, ey = pb.y, my = ey - 30;
  return `M${sx} ${sy} V${my - r} Q${sx} ${my} ${sx - r} ${my} H${ex + r} Q${ex} ${my} ${ex} ${my + r} V${ey}`;
}

export function slideFlujo(P, { api, hdr, llamar }) {
  const serv = P.servicio, F = PRODUCTO[serv];
  const PSs = pasos(serv), PS = Object.fromEntries(PSs.map((p) => [p.id, p])), G = geometria();
  const est = { vivo: null, log: null, logV: null, cargando: !!(api && F), error: "", sel: null, x: 0, y: 0, k: 0.3 };
  // Un paso puede tener varios flujos posibles (el propio del producto o el general): vale el primero activo.
  const flujoDe = (p) => { const fs = [].concat(p.flujo || []).map((k) => est.vivo?.flujos?.[k]).filter(Boolean); return fs.find((f) => f.activo) || fs[0] || null; };
  const estadoDe = (p) => {
    if (p.tipo === "salida") return "salida";
    if (p.flujo) { if (!est.vivo) return api && F ? "vivo" : "plan"; const f = flujoDe(p); return !f ? "falta" : f.activo ? "activo" : "pausado"; }
    return p.est;
  };
  const carriles = CARRILES.map((c) => { const g = G.carril[c.id];
    return `<div class="fl-car" data-car="${c.id}" style="top:${g.y}px;height:${g.h}px;--c:${c.c}"><div class="fl-car-t"><b>${c.t}</b><span>${c.s}</span></div></div>`; }).join("");
  const nodo = (p, cnt) => { const q = pos(G, p), e = estadoDe(p), [eT, eC] = ESTADOS[e], u = ultimaPrueba(est.log, p.id), pe = estadoPrueba(u), car = CARRILES.find((c) => c.id === p.l);
    const prueba = p.prueba ? `<span class="fl-pr ${pe}">${pe === "no" ? "Sin probar" : pe === "mal" ? "Falló " + fechaCorta(u.en) : (pe === "vieja" ? "Volver a probar · " : "Probado ") + fechaCorta(u.en)}</span>` : "";
    return `<button class="fl-n ${eC}${p.tipo === "salida" ? " salida" : ""}${est.sel === p.id ? " sel" : ""}" data-n="${p.id}" style="left:${q.x}px;top:${q.y}px;--c:${car.c}">
      <span class="fl-e">${eT}${p.fallas?.length ? ` <i class="fl-f" title="${esc(p.fallas.length)} problema conocido">${p.fallas.length}</i>` : ""}</span>
      <b class="fl-t">${esc(p.t)}</b><span class="fl-r">${esc(p.r)}</span>${prueba}
      ${cnt?.n ? `<span class="fl-c" title="Leads aquí hoy">${cnt.n}</span>` : ""}</button>`; };
  const svg = (cnts) => `<svg class="fl-s" width="${G.W}" height="${G.H}"><defs><marker id="fl-pt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#94A3B8"/></marker></defs>
    ${FLECHAS.map((f) => { const d = ruta(G, PS, f); if (!d) return ""; const vivo = (cnts[f[0]]?.n || 0) > 0 && f[3] !== "sale" && !["pausado", "falta"].includes(estadoDe(PS[f[1]]));   // solo se mueve hacia pasos que funcionan
      return `<path class="fl-a ${f[3] || ""}${vivo ? " vivo" : ""}" d="${d}" marker-end="url(#fl-pt)"/>`; }).join("")}</svg>`
    + FLECHAS.filter((f) => f[2]).map((f) => { const A = PS[f[0]], B = PS[f[1]]; const pa = pos(G, A), pb = pos(G, B);
      let x = (pa.x + pb.x + CW) / 2, y = (pa.y + pb.y + CH) / 2;
      if (f[3] === "vuelve" || f[3] === "arco") { y = Math.min(pa.y, pb.y) - (f[3] === "arco" ? 30 : 48); x = (pa.x + pb.x + CW) / 2; }
      else if (pa.y === pb.y) y = pa.y + CH / 2 - 22; else if (f[3] === "sale" || f[3] === "baja") { x = (pa.x + pb.x + CW) / 2; y = (pa.y + CH + pb.y) / 2; }
      else if (pb.x > pa.x) { x = pb.x - 25; y = (pa.y + pb.y + CH) / 2; } else { x = (pa.x + pb.x + CW) / 2; y = pb.y - 30; }
      return `<span class="fl-et" style="left:${x}px;top:${y}px">${esc(f[2])}</span>`; }).join("");

  const html = `<div class="sl fl">${hdr(P.titulo, "Flujo del lead")}
    <div class="fl-top"><div><div class="mp-k">Flujo del lead${F ? " · " + esc(F) : ""}</div><h2 class="st">Dónde está cada lead hoy y dónde se cae</h2></div>
      <div class="fl-res"></div></div>
    <div class="fl-ir">${CARRILES.map((c) => `<button data-ir-car="${c.id}" style="--c:${c.c}">${c.t}</button>`).join("")}<button data-ir-car="todo">Todo</button>
      <span class="fl-ley"><i class="ok"></i>Activo <i class="pau"></i>Pausado <i class="fal"></i>Aún no existe <i class="sal"></i>Se cae aquí</span></div>
    <div class="fl-v" tabindex="0" aria-label="Lienzo del flujo: arrastra para moverte, pellizca o usa + y − para acercar"><div class="fl-w" style="width:${G.W}px;height:${G.H}px"></div></div>
    <div class="fl-z"><button data-z="mas" aria-label="Acercar">+</button><button data-z="menos" aria-label="Alejar">−</button><button data-z="ajustar">Ver todo</button></div>
    <aside class="fl-p" hidden></aside></div>`;

  const wire = async (sl) => {
    const V = sl.querySelector(".fl-v"), W = sl.querySelector(".fl-w"), Pn = sl.querySelector(".fl-p"), R = sl.querySelector(".fl-res");
    const escalaDeck = () => sl.getBoundingClientRect().width / sl.offsetWidth || 1;
    const aplicar = (suave) => { W.style.transition = suave ? "transform .45s cubic-bezier(.2,.7,.2,1)" : "none"; W.style.transform = `translate(${est.x}px,${est.y}px) scale(${est.k})`; W.classList.toggle("lejos", est.k < 0.5); };
    const encuadrar = (x0, y0, w, h, suave = true) => { const vw = V.clientWidth, vh = V.clientHeight; est.k = Math.min(1.1, Math.min(vw / w, vh / h) * 0.94); est.x = (vw - w * est.k) / 2 - x0 * est.k; est.y = (vh - h * est.k) / 2 - y0 * est.k; aplicar(suave); };
    const todo = (s) => encuadrar(0, 0, G.W, G.H, s);
    const carril = (id) => { const ps = PSs.filter((p) => p.l === id).map((p) => pos(G, p)); const g = G.carril[id];
      const x0 = Math.min(...ps.map((q) => q.x)) - 60, x1 = Math.max(...ps.map((q) => q.x)) + CW + 60; encuadrar(Math.min(x0, 0), g.y - 10, x1 - Math.min(x0, 0), g.h + 20); };
    const zoom = (f, cx = V.clientWidth / 2, cy = V.clientHeight / 2) => { const k2 = Math.max(0.12, Math.min(2, est.k * f)); est.x = cx - (cx - est.x) * (k2 / est.k); est.y = cy - (cy - est.y) * (k2 / est.k); est.k = k2; aplicar(false); };

    const pintar = () => {
      const cnts = contar(est.vivo);
      W.innerHTML = carriles + svg(cnts) + PSs.map((p) => nodo(p, cnts[p.id])).join("");
      // Resumen arriba: leads reales, cuántos se cayeron y cuánto del flujo está probado
      const conPrueba = PSs.filter((p) => p.prueba), ok = conPrueba.filter((p) => estadoPrueba(ultimaPrueba(est.log, p.id)) === "ok").length;
      const caidos = PSs.filter((p) => p.tipo === "salida").reduce((s, p) => s + (cnts[p.id]?.n || 0), 0), total = est.vivo?.total || 0;
      const otros = Object.values(est.vivo?.otros || {}).reduce((s, v) => s + v, 0);
      R.innerHTML = !api ? `<div class="fl-k"><b>${PSs.filter((p) => p.tipo !== "salida").length}</b><span>pasos del flujo</span></div>`
        : est.cargando ? `<div class="fl-k"><span>Leyendo Nexor…</span></div>`
        : est.error ? `<div class="fl-k mal"><span>${esc(est.error)}</span></div>`
        : `<div class="fl-k"><b>${total}</b><span>leads reales en el flujo${otros ? ` · ${otros} sin flujo activo` : ""}</span></div>
           <div class="fl-k ${caidos ? "mal" : ""}"><b>${caidos}</b><span>se cayeron del camino</span></div>
           <div class="fl-k ${ok === conPrueba.length ? "" : "warn"}"><b>${ok}/${conPrueba.length}</b><span>pasos probados esta semana</span></div>`;
      if (est.sel) panel();
    };

    const guardarPrueba = async (id, ok, nota, auto = false) => {
      const doc = `/doc/config/flujo-pruebas-${serv}`;
      for (let intento = 0; intento < 2; intento++) {
        const r = await api(doc).catch(() => ({ doc: null })); const datos = r.doc?.datos || {};
        let por = ""; try { por = localStorage.getItem("nt-mk-nombre") || ""; } catch {}
        datos[id] = [{ en: new Date().toISOString(), ok, nota: String(nota || "").slice(0, 600), por, auto }, ...(datos[id] || [])].slice(0, 20);
        const w = await api(doc, { method: "PUT", body: { datos, titulo: `Pruebas del flujo · ${F}`, estado: "vigente", version: r.doc?.version } }).catch((e) => ({ error: e.message }));
        if (!w._status || w._status !== 409) { if (!w.error) { est.log = datos; } return w; }
      }
    };

    const panel = () => {
      const p = PS[est.sel]; if (!p) { Pn.hidden = true; return; }
      const cnt = contar(est.vivo)[p.id], e = estadoDe(p), f = p.flujo && flujoDe(p), car = CARRILES.find((c) => c.id === p.l), hist = (est.log?.[p.id] || []).slice(0, 4);
      Pn.hidden = false; Pn.style.setProperty("--c", car.c);
      Pn.innerHTML = `<button class="fl-x" aria-label="Cerrar">${icon("cerrar", 16)}</button>
        <div class="fl-pk">${car.t} · ${car.s}</div><h3>${esc(p.t)}</h3>
        <div class="fl-pe ${ESTADOS[e][1]}">${ESTADOS[e][0]}${f ? ` · <span>${esc(f.nombre)}</span>` : p.flujo && est.vivo ? " · no hay flujo para este producto" : ""}</div>
        ${api ? `<div class="fl-ph"><b>${cnt?.n || 0}</b><span>${p.tipo === "salida" ? "leads se cayeron aquí" : "leads están aquí hoy"}</span></div>
          ${cnt ? `<ul class="fl-det">${Object.entries(cnt.det).map(([k, v]) => `<li><span>${esc(k)}</span><b>${v}</b></li>`).join("")}</ul>` : ""}` : ""}
        <h4>Qué pasa</h4><ul class="fl-q">${p.d.map((x2) => `<li>${esc(x2)}</li>`).join("")}</ul>
        ${p.fallas?.length ? `<h4>Problemas conocidos</h4><ul class="fl-q mal">${p.fallas.map((x2) => `<li>${esc(x2)}</li>`).join("")}</ul>` : ""}
        ${p.prueba && api ? `<h4>Probar este paso</h4>
          ${p.prueba.caso ? `<button class="fl-go" data-llamar="${p.prueba.caso}">${icon("fono", 18)} Que María me llame en este caso</button>` : ""}
          ${p.prueba.pasos ? `<p class="fl-pp">${esc(p.prueba.pasos)}</p>` : ""}
          <div class="fl-res2"></div>
          <div class="fl-rg"><input class="fl-nota" placeholder="Qué viste (opcional)"><button data-ok="1">${icon("check", 14)} Funcionó</button><button data-ok="0" class="mal">Falló</button></div>
          ${hist.length ? `<ul class="fl-hist">${hist.map((h) => `<li class="${h.ok === false ? "mal" : "ok"}"><b>${h.ok === false ? "Falló" : "Funcionó"}</b> ${fechaCorta(h.en)}${h.por ? " · " + esc(h.por) : ""}${h.nota ? `<span>${esc(h.nota)}</span>` : ""}</li>`).join("")}</ul>` : ""}` : ""}`;
      Pn.querySelector(".fl-x").onclick = (ev) => { ev.stopPropagation(); est.sel = null; Pn.hidden = true; W.querySelectorAll(".fl-n.sel").forEach((n2) => n2.classList.remove("sel")); };
      Pn.querySelectorAll("input").forEach((i) => i.addEventListener("keydown", (ev) => ev.stopPropagation()));
      Pn.querySelector("[data-llamar]")?.addEventListener("click", async (ev) => { ev.stopPropagation(); const b = ev.currentTarget, out = Pn.querySelector(".fl-res2");
        b.disabled = true; out.textContent = "Pidiendo la llamada…"; const r = await llamar(b.dataset.llamar).catch((er) => ({ error: er.message }));
        b.disabled = false; out.className = "fl-res2 " + (r?.ok ? "ok" : r?.cancelado ? "" : "mal"); out.textContent = r?.cancelado ? "" : r?.ok ? "María está llamando. Cuando termine, marca cómo salió." : r?.error || "No se pudo pedir la llamada."; });
      Pn.querySelectorAll("[data-ok]").forEach((b) => b.addEventListener("click", async (ev) => { ev.stopPropagation(); b.disabled = true;
        const r = await guardarPrueba(p.id, b.dataset.ok === "1", Pn.querySelector(".fl-nota")?.value);
        if (r?.error) { Pn.querySelector(".fl-res2").className = "fl-res2 mal"; Pn.querySelector(".fl-res2").textContent = r.error; b.disabled = false; return; } pintar(); }));
    };

    // Moverse por el lienzo: arrastrar el fondo, rueda o pellizco para acercar, doble clic para acercar ahí.
    let arr = null;
    V.addEventListener("pointerdown", (ev) => { if (ev.target.closest(".fl-n,button,input")) return; arr = { x: ev.clientX, y: ev.clientY, x0: est.x, y0: est.y }; V.setPointerCapture(ev.pointerId); V.classList.add("mueve"); });
    V.addEventListener("pointermove", (ev) => { if (!arr) return; const s = escalaDeck(); est.x = arr.x0 + (ev.clientX - arr.x) / s; est.y = arr.y0 + (ev.clientY - arr.y) / s; aplicar(false); });
    const soltar = () => { arr = null; V.classList.remove("mueve"); }; V.addEventListener("pointerup", soltar); V.addEventListener("pointercancel", soltar);
    V.addEventListener("wheel", (ev) => { ev.preventDefault(); const s = escalaDeck(), r = V.getBoundingClientRect(), cx = (ev.clientX - r.left) / s, cy = (ev.clientY - r.top) / s;
      if (ev.ctrlKey || ev.metaKey) zoom(Math.exp(-ev.deltaY * 0.012), cx, cy); else { est.x -= ev.deltaX / s; est.y -= ev.deltaY / s; aplicar(false); } }, { passive: false });
    V.addEventListener("dblclick", (ev) => { if (ev.target.closest(".fl-n")) return; const s = escalaDeck(), r = V.getBoundingClientRect(); zoom(1.6, (ev.clientX - r.left) / s, (ev.clientY - r.top) / s); });
    ["touchstart", "touchend", "click"].forEach((t) => V.addEventListener(t, (ev) => ev.stopPropagation(), { passive: true }));
    V.addEventListener("keydown", (ev) => { if (ev.key === "+" || ev.key === "=") { zoom(1.25); ev.stopPropagation(); } if (ev.key === "-") { zoom(0.8); ev.stopPropagation(); } if (ev.key === "0") { todo(true); ev.stopPropagation(); } });
    W.addEventListener("click", (ev) => { const n2 = ev.target.closest(".fl-n"); if (!n2) return; ev.stopPropagation(); est.sel = n2.dataset.n;
      W.querySelectorAll(".fl-n").forEach((x2) => x2.classList.toggle("sel", x2 === n2)); panel(); });
    sl.querySelector(".fl-z").addEventListener("click", (ev) => { const b = ev.target.closest("[data-z]"); if (!b) return; ev.stopPropagation();
      if (b.dataset.z === "mas") zoom(1.3); if (b.dataset.z === "menos") zoom(1 / 1.3); if (b.dataset.z === "ajustar") todo(true); });
    sl.querySelector(".fl-ir").addEventListener("click", (ev) => { const b = ev.target.closest("[data-ir-car]"); if (!b) return; ev.stopPropagation(); b.dataset.irCar === "todo" ? todo(true) : carril(b.dataset.irCar); });

    pintar(); todo(false);
    if (api && F) {
      const [vivo, log] = await Promise.all([api(`/flujo/estado?servicio=${serv}`).catch((e) => ({ error: e.message })), api(`/doc/config/flujo-pruebas-${serv}`).catch(() => ({ doc: null }))]);
      est.cargando = false; if (vivo.error) est.error = vivo.error; else est.vivo = vivo; est.log = log.doc?.datos || {};
      if (sl.isConnected) pintar();
    } else if (api && !F) { est.cargando = false; est.error = "Este producto aún no tiene flujo propio en Nexor: va por la María general."; pintar(); }
  };
  return { html, wire };
}
