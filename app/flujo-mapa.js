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
  { id: "b", t: "Emilia", s: "BOFU · cotización y cierre", c: "#9AA3AF", filas: 1, apagado: true },
  { id: "s", t: "Sofía", s: "Retoma a los que se enfriaron", c: "#9AA3AF", filas: 1, apagado: true },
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
    { id: "llamada2", l: "m", c: 3, f: 1, t: "Segunda llamada", r: "Una hora después, si no contestó", flujo: "prospeccion",
      d: ["Si no contesta la primera, vuelve a llamar una hora después.", "Si contesta otra persona, deja recado y pregunta cuándo ubicarlo."] },
    { id: "dias", l: "m", c: 4, f: 1, t: "Días siguientes", r: hov ? "1 llamada por día hábil, 7 días, cada día a otra hora" : "Llamadas 3 y 4 en otra franja, con WhatsApp B y C", flujo: "prospeccion",
      d: hov ? ["Tras las 2 primeras llamadas: 1 llamada por día hábil durante 7 días (15, 11, 16, 10, 14, 12 y 9 h).", "Tope de 10 llamadas. Solo la plantilla seguimos_v1.", "Al terminar sin respuesta pasa a remarketing."]
        : ["Día 1: llamada 3 en la franja contraria y WhatsApp B.", "Día 2: llamada 4 y WhatsApp C, que invita a la reunión.", "Sin respuesta: pasa a remarketing."],
      prueba: { caso: "dias" } },
    { id: "conversa", l: "m", c: 3, f: 0, t: "Conversa y califica", r: "Entiende el dolor y lleva a la reunión", flujo: "prospeccion",
      d: ["Pregunta con propósito, una cosa a la vez, y explica de qué depende el valor sin dar precios.", "Lo que hace con cada caso está en la lámina Qué hace con cada lead."] },
    { id: "agenda", l: "m", c: 4, f: 0, t: "Agenda la reunión", r: "Meet en el CRM, una por hora · Prospecto en Zoho", flujo: "prospeccion",
      d: ["Crea el evento en el CRM con Google Meet; en Zoho queda como Prospecto.", "A los 5 minutos el lead pasa al flujo de antes de la reunión."],
      prueba: { pasos: "En la llamada de prueba, pedir la reunión y revisar que aparezca en el CRM, el calendario y Zoho." } },
    { id: "prereunion", l: "m", c: 5, f: 0, t: "Antes de la reunión", r: hov ? "Confirma y manda el link para cambiar la hora" : "Recordatorios antes de la reunión online", flujo: ["prereunion", "prereunion_general"],
      d: [hov ? "El día hábil anterior (o 2 h antes si es el mismo día) le escribe para confirmar, con un link para reagendar con un toque." : "Le recuerda la reunión y el enlace de Meet; 5 minutos antes le avisa que comienza.", "A las 7:00 María manda a César y Bastián su agenda del día en PDF."],
      fallas: hov ? ["El flujo de antes de la reunión es el general y aún usa el prompt antiguo: dice reunión de 15 minutos.", "La plantilla del aviso de antes de la reunión está en revisión de Meta."] : [],
      prueba: { pasos: "Agendar una reunión de prueba, abrir el link de reagendar y mover la hora: debe cambiar en Nexor, el calendario y el ARM." } },
    { id: "abandono_seq", l: "m", c: 2, f: 1, t: "Secuencia de abandono", r: hov ? "Primero un WhatsApp de saludo, la llamada a las 3 h" : "WhatsApp de abandono y llamada a los 15 min", flujo: "abandonos",
      d: hov ? ["Primero le escribe por WhatsApp; a las 3 horas lo llama.", "Después sigue con los días siguientes y, al terminar, pasa a remarketing."] : ["WhatsApp de abandono y llamada de María a los 15 minutos.", "Solo correo: un correo con botón para retomar."],
      prueba: { caso: "abandono" } },
    { id: "remarketing", l: "m", c: 5, f: 1, t: "Remarketing", r: "3 días, un WhatsApp por día, y un correo", flujo: "remarketing",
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
    { id: "reunion", l: "r", c: 6, f: 0, t: "Reunión online", r: "Claudio entra 2 min antes, graba y hace la minuta", flujo: "claudio_prereunion",
      d: ["Claudio entra con el bot de grabación y lee el chat del Meet.", "Si nadie lo admite a los 5 minutos, avisa al equipo."],
      prueba: { pasos: "Hacer una reunión de prueba y revisar que Claudio entre, grabe y deje la minuta." } },
    { id: "reagenda", l: "r", c: 5, f: 0, t: "Cambia la hora", r: hov ? "Un toque en el link y se mueve todo" : "Se le propone otro horario hasta acordar", flujo: "claudio_prereunion",
      d: hov ? ["Elige otro horario libre y la reunión se mueve en Nexor, el calendario y el ARM; Nexor le avisa al lead."] : ["Se revisa el calendario y se le propone otro horario; si propone otro, se busca hasta acordar.", "Al acordar: calendarios, correo y WhatsApp al lead."] },
    { id: "noshow", l: "r", c: 7, f: 0, t: "No llegó", r: "Recordatorio a los 3 min; María lo vuelve a llamar", flujo: "claudio_prereunion",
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
    { id: "sofia", l: "s", c: 1, f: 0, t: "Sofía retoma", r: "Standby de 30 días y clientes de Zoho sin contacto en 6 meses", flujo: "sofia",
      d: ["Escribe desde su propio número con la plantilla del producto; hasta 50 clientes nuevos por día, sin duplicados.", "3 intentos por producto, uno al mes; si responde, agenda la reunión online y vuelve al flujo."] },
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

// Geometría del lienzo (px del mundo; el lienzo se escala y se mueve encima). Cada paso ocupa una casilla; el camino
// principal es más grande que las ramas, y las salidas más chicas aún.
const IZQ = 330, SW = 350, SH = 172, PX = 450, PY = 206, TOPE = 40, PIE = 40;
const TAM = { eje: [350, 172], rama: [300, 136], salida: [270, 108] };
function geometria(PSs) {
  let y = 0; const g = {};
  for (const c of CARRILES) { g[c.id] = { y, h: TOPE + c.filas * PY - (PY - SH) + PIE }; y += g[c.id].h + 28; }
  const cols = Math.max(...PSs.map((p) => p.c)) + 1;
  return { carril: g, W: IZQ + cols * PX + 40, H: y - 28 };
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

const ESTADOS = { activo: ["Activo", "ok"], pausado: ["Pausado en Nexor", "pau"], falta: ["Aún no existe", "fal"], plan: ["De esta campaña", "plan"], salida: ["Se cae aquí", "sal"], vivo: ["Leyendo Nexor", "plan"], nada: ["Sin construir", "nada"] };
const DIA = 864e5, VIGENCIA = 7;   // una prueba vale 7 días: después hay que volver a probar
const ultimaPrueba = (log, id) => (log?.[id] || [])[0] || null;
const estadoPrueba = (u) => !u ? "no" : u.ok === false ? "mal" : (Date.now() - new Date(u.en)) / DIA > VIGENCIA ? "vieja" : "ok";
const fechaCorta = (iso) => new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short" }).replace(".", "");

export function slideFlujo(P, { api, llamar }) {
  const serv = P.servicio, F = PRODUCTO[serv];
  const PSs = pasos(serv), PS = Object.fromEntries(PSs.map((p) => [p.id, p]));
  for (const [a, b, , t] of FLECHAS) if (t === "eje") PS[a].eje = PS[b].eje = true;
  const G = geometria(PSs), CAR = Object.fromEntries(CARRILES.map((c) => [c.id, c]));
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

  const carriles = () => CARRILES.map((c) => { const g = G.carril[c.id];
    return `<div class="fl-car${c.apagado ? " off" : ""}" data-car="${c.id}" style="top:${g.y}px;height:${g.h}px;--c:${c.c}"><button class="fl-car-t" data-ir-car="${c.id}"><b>${c.t}</b><span>${c.s}${c.apagado ? " · sin construir" : ""}</span></button></div>`; }).join("");
  const nodo = (p, cnt) => { const q = caja(G, p), e = estadoDe(p), [eT, eC] = ESTADOS[e], u = ultimaPrueba(est.log, p.id), pe = estadoPrueba(u);
    const prueba = p.prueba && api ? `<span class="fl-pr ${pe}">${pe === "no" ? "Sin probar" : pe === "mal" ? "Falló " + fechaCorta(u.en) : (pe === "vieja" ? "Volver a probar · " : "Probado ") + fechaCorta(u.en)}</span>` : "";
    return `<button class="fl-n ${clase(p)} ${eC}${est.sel === p.id ? " sel" : ""}" data-n="${p.id}" style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--c:${CAR[p.l].c}">
      <span class="fl-e">${eT}${p.fallas?.length ? ` <i class="fl-f" title="Problemas conocidos">${p.fallas.length}</i>` : ""}</span>
      <b class="fl-t">${esc(p.t)}</b>${p.tipo === "salida" ? "" : `<span class="fl-r">${esc(p.r)}</span>`}${prueba}
      ${cnt?.n ? `<span class="fl-c" title="Leads aquí hoy">${cnt.n}</span>` : ""}</button>`; };
  const flechas = (cnts) => `<svg class="fl-s" width="${G.W}" height="${G.H}"><defs>
      ${["eje", "rama", "sale", "off"].map((k) => `<marker id="fl-m-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${k === "eje" ? 4 : 7}" markerHeight="${k === "eje" ? 4 : 7}" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>`).join("")}</defs>
    ${FLECHAS.map((f, j) => { const d = ruta(G, PS, f); const A = PS[f[0]], B = PS[f[1]];
      const off = CAR[A.l].apagado || CAR[B.l].apagado || !funciona(B), t = f[3], mk = off ? "off" : t === "eje" ? "eje" : t === "sale" ? "sale" : "rama";
      const vivo = !off && t !== "sale" && (cnts[f[0]]?.n || 0) > 0;
      return `<path class="fl-a ${t}${off ? " off" : ""}${vivo ? " vivo" : ""}" data-f="${j}" data-a="${f[0]}" data-b="${f[1]}" d="${d}" style="--c:${CAR[A.l].c}" marker-end="url(#fl-m-${mk})"/>`; }).join("")}</svg>`
    + FLECHAS.map((f, j) => f[2] ? `<span class="fl-et ${f[3]}" data-et="${j}">${esc(f[2])}</span>` : "").join("");

  const html = `<div class="sl fl"><div class="fl-v" tabindex="0" aria-label="Lienzo del flujo: arrastra para moverte, pellizca o usa + y − para acercar"><div class="fl-w" style="width:${G.W}px;height:${G.H}px"></div></div>
    <div class="fl-hud"><div class="fl-tit"><b>Flujo del lead${F ? " · " + esc(F) : ""}</b><span class="fl-res"></span></div>
      <button class="fl-lb" data-ley aria-expanded="false">Cómo leerlo</button></div>
    <div class="fl-ley" hidden>
      <div><i class="eje"></i>Camino principal</div><div><i class="rama"></i>Camino alternativo</div><div><i class="sale"></i>Se cae del camino</div><div><i class="vuelve"></i>Vuelve atrás</div>
      <hr><div><i class="st ok"></i>Activo</div><div><i class="st pau"></i>Pausado en Nexor</div><div><i class="st nada"></i>Sin construir</div>
      <hr><div><i class="nm">4</i>Leads en ese paso hoy</div><p>Arrastra para moverte, pellizca o usa + y − para acercar. Toca un paso para ver qué pasa ahí y probarlo.</p></div>
    <div class="fl-mini"><div class="fl-mini-w"></div><div class="fl-mini-v"></div></div>
    <div class="fl-z"><button data-z="menos" aria-label="Alejar">−</button><button data-z="mas" aria-label="Acercar">+</button><button data-z="ajustar">Ver todo</button></div>
    <aside class="fl-p" hidden></aside></div>`;

  const wire = async (sl) => {
    const V = sl.querySelector(".fl-v"), W = sl.querySelector(".fl-w"), Pn = sl.querySelector(".fl-p"), R = sl.querySelector(".fl-res"), MI = sl.querySelector(".fl-mini"), MV = sl.querySelector(".fl-mini-v");
    const MS = 200 / G.W;   // escala del minimapa
    MI.style.height = G.H * MS + "px"; MI.querySelector(".fl-mini-w").innerHTML = CARRILES.map((c) => `<i style="top:${G.carril[c.id].y * MS}px;height:${G.carril[c.id].h * MS}px;background:${c.c}"></i>`).join("")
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
      const L = pa.getTotalLength(), pt = pa.getPointAtLength(L * (FLECHAS[+e.dataset.et][3] === "eje" ? 0.5 : 0.5)); e.style.left = pt.x + "px"; e.style.top = pt.y + "px"; });
    const pintar = () => {
      const cnts = contar(est.vivo);
      W.innerHTML = carriles() + flechas(cnts) + PSs.map((p) => nodo(p, cnts[p.id])).join("");
      etiquetas(); aplicar(false);
      const conPrueba = PSs.filter((p) => p.prueba && !CAR[p.l].apagado), ok = conPrueba.filter((p) => estadoPrueba(ultimaPrueba(est.log, p.id)) === "ok").length;
      const caidos = PSs.filter((p) => p.tipo === "salida").reduce((s, p) => s + (cnts[p.id]?.n || 0), 0);
      R.innerHTML = !api ? "" : est.cargando ? "Leyendo Nexor…" : est.error ? `<em class="mal">${esc(est.error)}</em>`
        : `<em>${est.vivo?.total || 0} leads hoy</em><em class="${caidos ? "mal" : ""}">${caidos} se cayeron</em><em class="${ok === conPrueba.length ? "ok" : "warn"}">${ok}/${conPrueba.length} pasos probados</em>`;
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
      const cnt = contar(est.vivo)[p.id], e = estadoDe(p), f = p.flujo && flujoDe(p), car = CAR[p.l], hist = (est.log?.[p.id] || []).slice(0, 4);
      const desde = FLECHAS.filter((x2) => x2[1] === p.id).map((x2) => PS[x2[0]]), hacia = FLECHAS.filter((x2) => x2[0] === p.id).map((x2) => [PS[x2[1]], x2[2]]);
      Pn.hidden = false; Pn.style.setProperty("--c", car.c);
      Pn.innerHTML = `<button class="fl-x" aria-label="Cerrar">${icon("cerrar", 16)}</button>
        <div class="fl-pk">${car.t} · ${p.eje ? "camino principal" : p.tipo === "salida" ? "se cae del camino" : "camino alternativo"}</div><h3>${esc(p.t)}</h3>
        <div class="fl-pe ${ESTADOS[e][1]}">${ESTADOS[e][0]}${f && !car.apagado ? ` · <span>${esc(f.nombre)}</span>` : ""}</div>
        ${api && est.vivo ? `<div class="fl-ph"><b>${cnt?.n || 0}</b><span>${p.tipo === "salida" ? "leads se cayeron aquí" : "leads están aquí hoy"}</span></div>
          ${cnt ? `<ul class="fl-det">${Object.entries(cnt.det).map(([k, v]) => `<li><span>${esc(k)}</span><b>${v}</b></li>`).join("")}</ul>` : ""}` : ""}
        <h4>Qué pasa</h4><ul class="fl-q">${p.d.map((x2) => `<li>${esc(x2)}</li>`).join("")}</ul>
        ${p.fallas?.length ? `<h4>Problemas conocidos</h4><ul class="fl-q mal">${p.fallas.map((x2) => `<li>${esc(x2)}</li>`).join("")}</ul>` : ""}
        <h4>Conexiones</h4><div class="fl-cx">${desde.map((q) => `<button data-sel="${q.id}">${icon("atras", 13)} ${esc(q.t)}</button>`).join("")}${hacia.map(([q, et]) => `<button data-sel="${q.id}">${esc(q.t)}${et ? ` <small>${esc(et)}</small>` : ""} ${icon("flecha", 13)}</button>`).join("")}</div>
        ${p.prueba && api && !car.apagado ? `<h4>Probar este paso</h4>
          ${p.prueba.caso ? `<button class="fl-go" data-llamar="${p.prueba.caso}">${icon("fono", 18)} Que María me llame en este caso</button>` : ""}
          ${p.prueba.pasos ? `<p class="fl-pp">${esc(p.prueba.pasos)}</p>` : ""}
          <div class="fl-res2"></div>
          <div class="fl-rg"><input class="fl-nota" placeholder="Qué viste (opcional)"><button data-ok="1">${icon("check", 14)} Funcionó</button><button data-ok="0" class="mal">Falló</button></div>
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

    pintar(); todo(false);
    if (api && F) {
      const [vivo, log] = await Promise.all([api(`/flujo/estado?servicio=${serv}`).catch((e) => ({ error: e.message })), api(`/doc/config/flujo-pruebas-${serv}`).catch(() => ({ doc: null }))]);
      est.cargando = false; if (vivo.error) est.error = vivo.error; else est.vivo = vivo; est.log = log.doc?.datos || {};
      if (sl.isConnected) pintar();
    } else if (api && !F) { est.cargando = false; est.error = "Este producto aún no tiene flujo propio en Nexor"; pintar(); }
  };
  return { html, wire };
}
