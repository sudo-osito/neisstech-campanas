// Motor de métricas del Sistema de Medición · Neisstech. Funciones puras: entran los datos de /datos y un filtro, salen números.
// Cada fórmula está escrita en el cerebro: 30-clientes/neisstech/sistema-medicion/03-metricas.md y 04-embudos.md.
export const IVA = 1.19;
export const MADUREZ_DIAS = 60;

// ── Embudos ──────────────────────────────────────────────────────────────────
export const MKT = [
  { k: "maria", t: "En María", hoy: ["todo"], d: "María cocinando: la agente está conversando con el lead." },
  { k: "gestion", t: "Gestión reunión online", hoy: ["gestion_reunion"], d: "Aceptó reunión y una persona la está coordinando." },
  { k: "programada", t: "Reuniones programadas", hoy: ["reunion"], d: "Tiene una reunión online con fecha." },
  { k: "terminada", t: "Reuniones terminadas", hoy: ["visado"], d: "La reunión se hizo (con minuta o visita) y espera el visado de César o Bastián." },
  { k: "negocio", t: "Pasaron a negocio", hoy: ["negocio"], d: "Pasó al embudo comercial (o tiene un negocio en Zoho posterior al lead)." },
  // 15-dic (Max): cotización enviada = algún negocio del lead tiene cotización en Zoho (o ya se ganó). Es la gestión formal donde también se puede caer.
  { k: "cotizado", t: "Cotización enviada", hoyFn: (l) => l.cotizandoHoy, d: "Se le envió una cotización: en Zoho, como cotización, PDF adjunto al negocio o correo con la cotización (o ya se ganó). Hoy = negocio abierto con cotización." },
  // 15-dic (Max): el embudo termina en lo vendido
  { k: "ganado", t: "Ganado (vendido)", hoy: [], d: "Ya se vendió: su negocio en Zoho está ganado." },
  { k: "remarketing", t: "Remarketing", conv: false, side: true, hoy: ["remarketing", "retomar"], d: "No es el momento o no hay necesidad hoy: queda para volver a contactar." },
];
export const MKT_FUERA = [
  { k: "humano", t: "Necesita humano", hoy: ["humano"] }, { k: "sin_respuesta", t: "No contestaron", hoy: ["sin_respuesta"] },
  { k: "no_aplica", t: "No aplica", hoy: ["no_aplica"] }, { k: "partner", t: "Partners", hoy: ["partner"] }, { k: "sin_estado", t: "Sin estado en Nexor", hoy: ["sin_estado"] },
];
export const COM = {
  Spot: { etapas: [
    { k: "gestion", t: "Gestión visita", e: ["Gestion Visita"] }, { k: "visita", t: "Visita", e: ["Visita", "Visita Tecnica"] },
    { k: "corto", t: "Cierre corto plazo", e: ["Cierre Corto Plazo"] }, { k: "forecast", t: "Forecast", e: ["Forecast"] }, { k: "cierre", t: "Cierre", e: ["Ganada", "Preparación NV"] }] },
  Proyectos: { etapas: [
    { k: "gestion", t: "Gestión visita", e: ["Gestion Visita"] }, { k: "visita", t: "Visita", e: ["Visita", "Visita Tecnica"] },
    { k: "preparacion", t: "Preparación", e: ["Preparación"] }, { k: "proyecto", t: "Proyecto", e: ["Proyecto"] },
    { k: "espera", t: "En espera", e: ["Revisión", "Presentación", "Evaluacion", "Presupuesto", "Decision"], sub: "revisión, presentación, evaluación, presupuesto y decisión" },
    { k: "forecast", t: "Forecast", e: ["Forecast"] }, { k: "cierre", t: "Ganados", e: ["Ganada", "Preparación NV"] }] },
};
export const PERDIDO = ["Negocio Perdido"];

// ── Fechas ───────────────────────────────────────────────────────────────────
export const hoyISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
export const sumaDias = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const dias = (a, b) => Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5);
export function semanaISO(iso) { const d = new Date(iso + "T12:00:00Z"); const dia = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - dia + 3); const y = d.getUTCFullYear(); const p = new Date(Date.UTC(y, 0, 4)); const w = 1 + Math.round(((d - p) / 864e5 - 3 + ((p.getUTCDay() + 6) % 7)) / 7); return `${y}-S${String(w).padStart(2, "0")}`; }
export function lunesDe(iso) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); }
export function periodo(clave, hoy = hoyISO()) {
  if (clave === "todo") return { desde: "2000-01-01", hasta: hoy, t: "Todo el historial" };
  if (/^\d+d$/.test(clave)) { const n = parseInt(clave); return { desde: sumaDias(hoy, -(n - 1)), hasta: hoy, t: `Últimos ${n} días` }; }
  if (clave === "mes") return { desde: hoy.slice(0, 8) + "01", hasta: hoy, t: "Este mes" };
  if (clave === "mes-1") { const d = new Date(hoy.slice(0, 8) + "01T12:00:00Z"); d.setUTCDate(0); const h = d.toISOString().slice(0, 10); return { desde: h.slice(0, 8) + "01", hasta: h, t: "Mes pasado" }; }
  if (clave === "sem") return { desde: lunesDe(hoy), hasta: hoy, t: "Esta semana" };
  if (clave === "sem-1") { const l = sumaDias(lunesDe(hoy), -7); return { desde: l, hasta: sumaDias(l, 6), t: "Semana pasada" }; }
  const m = /^(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})$/.exec(clave); if (m) return { desde: m[1], hasta: m[2], t: `${m[1]} → ${m[2]}` };
  return periodo("todo", hoy);
}

// ── Índices ──────────────────────────────────────────────────────────────────
export function prepara(d) {
  const M = { ...d };
  M.camp = new Map(d.campanas.map((c) => [c.id, c]));
  M.ad = new Map(d.anuncios.map((a) => [a.id, a]));
  M.neg = new Map(d.negocios.map((n) => [n.id, n]));
  M.leadsPorAd = new Map(); for (const l of d.leads) if (l.anuncio_id) (M.leadsPorAd.get(l.anuncio_id) || M.leadsPorAd.set(l.anuncio_id, []).get(l.anuncio_id)).push(l);
  M.metPorAd = new Map(); for (const m of d.metricas) (M.metPorAd.get(m.a) || M.metPorAd.set(m.a, []).get(m.a)).push(m);
  M.alc = new Map(d.alcance.map((x) => [`${x.periodo}|${x.nivel}|${x.ref}`, x]));
  M.primerDia = d.metricas.length ? d.metricas[0].f : hoyISO();
  M.servicios = new Map((d.catalogo || []).map((s) => [s.codigo, s]));
  marcaCotizado(M);
  return M;
}
// Valor de un negocio para la base: precio de lista de Zoho → última cotización neta → null. Los datos viejos sin precio_lista lo toman del monto.
export const valorBase = (n) => n.precio_lista ?? (n.monto_fuente === "precio_lista" ? n.monto_zoho ?? n.monto : null) ?? n.cotizacion ?? null;
// Etapa Cotización enviada: llegó si algún negocio suyo tiene cotización en Zoho o ya se ganó; hoy, si ese negocio sigue abierto.
function marcaCotizado(M) {
  for (const l of M.leads) {
    const ns = (l.negocio_ids || []).map((id) => M.neg.get(id)).filter(Boolean);
    l.cotizandoHoy = ns.some((n) => n.cotizado && n.grupo === "abierto");
    if (l.llego) l.llego.cotizado = ns.some((n) => n.cotizado || n.grupo === "ganado");
  }
}
const NOM_SERV = { "gestion-visual": "Gestión visual" };   // código de los planes que no está en el catálogo del ARM
export const nombreServicio = (M, c) => M.servicios.get(c)?.nombre || NOM_SERV[c] || (c ? c[0].toUpperCase() + c.slice(1).replace(/-/g, " ") : "Sin servicio");

// ── Filtro: { desde, hasta, campanas: Set|null, servicio: ""|código, plataforma } ──
const enRango = (iso, f) => iso && iso.slice(0, 10) >= f.desde && iso.slice(0, 10) <= f.hasta;
const campOk = (M, cid, f) => { if (!cid) return false; if (f.campanas && !f.campanas.has(cid)) return false; const c = M.camp.get(cid); if (!c) return false; if (f.servicio && c.servicio !== f.servicio) return false; if (f.plataforma && f.plataforma !== "todas" && c.plataforma !== f.plataforma) return false; return true; };
export const anunciosDe = (M, f) => M.anuncios.filter((a) => campOk(M, a.campana_id, f));

// Métricas de Meta del período (suma de días). El alcance exacto solo existe para semanas ISO y meses completos.
export function meta(M, f, ads = anunciosDe(M, f)) {
  const r = { gasto: 0, imp: 0, alcanceSuma: 0, clics: 0, lpv: 0, leadsMeta: 0, v3s: 0, thru: 0, dias: new Set() };
  const ids = new Set(ads.map((a) => a.id));
  for (const m of M.metricas) if (ids.has(m.a) && m.f >= f.desde && m.f <= f.hasta) { r.gasto += m.g; r.imp += m.i; r.alcanceSuma += m.r; r.clics += m.c; r.lpv += m.v; r.leadsMeta += m.l; r.v3s += m.h; r.thru += m.t; if (m.g > 0) r.dias.add(m.f); }
  r.diasConGasto = r.dias.size; delete r.dias;
  r.costo = r.gasto * IVA;
  const ex = alcanceExacto(M, f); r.alcance = ex ?? r.alcanceSuma; r.alcanceExacto = ex != null;
  r.frec = r.alcance ? r.imp / r.alcance : null; r.cpm = r.imp ? (r.gasto / r.imp) * 1000 : null; r.ctr = r.imp ? r.clics / r.imp : null; r.cpc = r.clics ? r.gasto / r.clics : null;
  r.cplMeta = r.leadsMeta ? r.gasto / r.leadsMeta : null; r.hookRate = r.imp && r.v3s ? r.v3s / r.imp : null;
  return r;
}
function alcanceExacto(M, f) {
  let clave = null;
  if (f.desde === lunesDe(f.desde) && f.hasta === sumaDias(f.desde, 6)) clave = semanaISO(f.desde);
  else if (f.desde.endsWith("-01") && f.hasta.slice(0, 7) === f.desde.slice(0, 7)) { const fin = sumaDias(sumaDias(f.desde, 32).slice(0, 8) + "01", -1); if (f.hasta === fin || f.hasta === hoyISO()) clave = f.desde.slice(0, 7); }
  if (!clave) return null;
  if (!f.campanas && !f.servicio) return M.alc.get(`${clave}|cuenta|todas`)?.alcance ?? null;
  const cs = M.campanas.filter((c) => campOk(M, c.id, f));
  if (cs.length === 1) return M.alc.get(`${clave}|campana|${cs[0].id}`)?.alcance ?? 0;
  return null;   // varias campañas: el alcance no se suma (personas repetidas)
}

// Leads del período (cohorte por fecha de creación del lead) que vienen de campañas del filtro.
export function leadsDe(M, f, { soloCampana = true } = {}) {
  return M.leads.filter((l) => enRango(l.creado, f) && (soloCampana ? l.de_campana && campOk(M, l.campana_id, f) : (!f.servicio || l.servicio === f.servicio)));
}
export function embudoMarketing(leads) {
  const n = leads.length, cnt = (fn) => leads.filter(fn).length;
  const etapas = MKT.map((e) => ({ ...e, hoyN: cnt((l) => (e.hoyFn ? e.hoyFn(l) : e.hoy.includes(l.columna) && !(e.k === "negocio" && l.cotizandoHoy))), llegaron: e.k === "maria" ? n : cnt((l) => l.llego?.[e.k]) }));
  const fuera = MKT_FUERA.map((e) => ({ ...e, hoyN: cnt((l) => e.hoy.includes(l.columna)) }));
  return { total: n, etapas, fuera, archivados: cnt((l) => l.archivado), ganados: cnt((l) => l.llego?.ganado) };
}
// Negocios únicos ligados a un grupo de leads
export function negociosDe(M, leads) { const s = new Map(); for (const l of leads) for (const id of l.negocio_ids || []) { const n = M.neg.get(id); if (n) s.set(id, n); } return [...s.values()]; }

// Costo directo de un negocio según cómo se cobra su servicio: por unidad (× unidades de la cotización), por negocio (fijo) o % de la venta.
export const unidadesDe = (n) => n.unidades_manual ?? n.unidades ?? null;
// Costo directo de una venta y de dónde sale, en este orden: escrito a mano en Ventas → costo por unidad o por negocio
// del servicio (lo que sabe el equipo) → costo de cada producto en Zoho (línea por línea de la cotización) → % del servicio
// (lo que ninguna línea cubre). Si no alcanza para calcularlo, v = null: falta dato, nunca cero.
export function costoDe(costos, n) {
  if (n.costo_manual != null) return { v: n.costo_manual, fuente: "a mano" };
  const propio = costos?.[n.servicio], c = propio && propio.valor !== "" && propio.valor != null ? propio : costos?._defecto, hay = c && c.valor !== "" && c.valor != null;
  if (hay && c.tipo === "unidad") { const u = unidadesDe(n); return u == null ? { v: null, falta: "unidades" } : { v: +c.valor * u, fuente: `${u} u.` }; }
  if (hay && (c.tipo === "monto" || c.tipo === "negocio")) return { v: +c.valor, fuente: "por negocio" };
  if (n.monto == null) return { v: null, falta: "monto" };
  const con = (n.lineas || []).filter((l) => l.costo_u && l.cantidad), prod = con.reduce((s, l) => s + l.costo_u * l.cantidad, 0), venta = con.reduce((s, l) => s + (l.total || 0), 0);
  const resto = Math.max(0, n.monto - venta);
  if (con.length && resto < 1) return { v: prod, fuente: "Zoho" };
  if (!hay) return { v: null, falta: "costo" };
  const pct = (resto * +c.valor) / 100;
  return con.length ? { v: prod + pct, fuente: `Zoho + ${c.valor} %` } : { v: pct, fuente: `${c.valor} %` };
}
export const costoServicio = (costos, n) => costoDe(costos, n).v;
// Ajustes del equipo sobre los negocios de Zoho (vista Ventas), solo en este sistema; Zoho no se toca:
// monto corregido, unidades corregidas y archivado (el negocio se ignora en todas las métricas, y se puede reactivar).
export function aplicaAjustes(M, ajustes = {}, unidadesViejas = {}) {
  M.negociosTodos ||= M.negocios;
  for (const n of M.negociosTodos) {
    if (!("monto_zoho" in n)) n.monto_zoho = n.monto;
    const a = ajustes[n.id] || {};
    n.monto = a.monto != null && a.monto !== "" ? +a.monto : n.monto_zoho;
    n.monto_editado = a.monto != null && a.monto !== "";
    const u = a.unidades ?? unidadesViejas?.[n.id];
    n.unidades_manual = u === "" || u == null ? null : +u;
    n.costo_manual = a.costo == null || a.costo === "" ? null : +a.costo;
    n.archivado = !!a.archivado; n.nota_ajuste = a.nota || "";
    n.lead_ids_zoho ||= [...(n.lead_ids || [])];
    n.lead_ids = a.lead_id ? [String(a.lead_id)] : [...n.lead_ids_zoho]; n.origen_manual = a.lead_id ? { lead_id: String(a.lead_id), campana_id: a.campana_id || null } : null;
  }
  // Origen asignado a mano: el lead elegido pasa a tener ese negocio (y la campaña indicada). Siempre se parte de lo original.
  for (const l of M.leads) {
    l.base ||= { negocio_ids: [...(l.negocio_ids || [])], de_campana: l.de_campana, campana_id: l.campana_id, llego: l.llego ? { ...l.llego } : null };
    l.negocio_ids = [...l.base.negocio_ids]; l.de_campana = l.base.de_campana; l.campana_id = l.base.campana_id; if (l.base.llego) l.llego = { ...l.base.llego };
  }
  const porId = new Map(M.leads.map((l) => [String(l.id), l]));
  for (const n of M.negociosTodos) {
    if (!n.origen_manual) continue; const l = porId.get(n.origen_manual.lead_id); if (!l) continue;
    for (const x of M.leads) if (x !== l) x.negocio_ids = (x.negocio_ids || []).filter((id) => id !== n.id);
    if (!l.negocio_ids.includes(n.id)) l.negocio_ids.push(n.id);
    if (n.origen_manual.campana_id) { l.de_campana = true; l.campana_id = n.origen_manual.campana_id; }
    if (l.llego) l.llego.negocio = true;
  }
  M.negocios = M.negociosTodos.filter((n) => !n.archivado);
  M.neg = new Map(M.negocios.map((n) => [n.id, n]));
  for (const l of M.leads) { if (l.llego) l.llego.ganado = (l.negocio_ids || []).some((id) => M.neg.get(id)?.grupo === "ganado"); }
  marcaCotizado(M);
  M.leadsPorAd = new Map(); for (const l of M.leads) if (l.anuncio_id && l.campana_id) (M.leadsPorAd.get(l.anuncio_id) || M.leadsPorAd.set(l.anuncio_id, []).get(l.anuncio_id)).push(l);
}
export const aplicaUnidades = (M, manual = {}) => aplicaAjustes(M, M.ajustes || {}, manual);
// El cruce completo: costo real vs lo que llegaron a ser los leads del período.
// ROAS real = (venta ganada − costo de lo vendido) ÷ costo real de publicidad. El de venta (sin descontar costos) va aparte.
// Los costos salen solos de M.costos (Costos y Ventas): cada venta trae su costo, sin que la vista tenga que pasarlo.
export function negocio(M, f, costos) {
  costos ||= M.costos || {};
  const ads = anunciosDe(M, f), mt = meta(M, f, ads), L = leadsDe(M, f), E = embudoMarketing(L), N = negociosDe(M, L);
  const gan = N.filter((n) => n.grupo === "ganado"), abiertos = N.filter((n) => n.grupo === "abierto");
  const venta = gan.reduce((s, n) => s + (n.monto || 0), 0);
  const ponderado = abiertos.some((n) => n.prob != null) ? abiertos.reduce((s, n) => s + (n.monto || 0) * ((n.prob ?? 0) / 100), 0) : null;   // Zoho no siempre entrega Probability: sin dato no es cero
  const pipeline = abiertos.reduce((s, n) => s + (n.monto || 0), 0);
  const cs = gan.map((n) => costoServicio(costos, n)); const faltaCosto = gan.filter((n, i) => cs[i] == null).map((n) => n.servicio || "sin servicio");
  const costoServ = cs.reduce((s, x) => s + (x || 0), 0);
  const et = Object.fromEntries(E.etapas.map((e) => [e.k, e.llegaron]));
  const div = (a, b) => (b ? a / b : null);
  const primer = L.reduce((m, l) => (l.creado && (!m || l.creado < m) ? l.creado.slice(0, 10) : m), null);
  // Base de negocio (15-dic, Max): valor de los negocios de estos leads. Cada negocio vale su precio de lista en Zoho; si no tiene,
  // su última cotización neta (las revisiones no se suman). Base convertida = venta ganada. Sin ningún monto: no entra (falta dato, no cero).
  const enBase = N.filter((n) => valorBase(n) != null), sumC = (a) => a.reduce((s, n) => s + valorBase(n), 0);
  const base = enBase.length ? sumC(enBase) : null;
  const bAb = sumC(enBase.filter((n) => n.grupo === "abierto")), bPe = sumC(enBase.filter((n) => n.grupo === "perdido")), bGa = sumC(enBase.filter((n) => n.grupo === "ganado"));
  const cot = N.filter((n) => n.cotizado);
  const B = { base, negocios: enBase.length, cotizaciones: cot.length, convertida: venta, conversion: base ? venta / base : null, abierta: base == null ? null : bAb, perdida: base == null ? null : bPe,
    pAbierta: base ? bAb / base : null, pPerdida: base ? bPe / base : null, ganadaEnBase: bGa, promedio: enBase.length ? base / enBase.length : null,
    sobrePublicidad: base != null && mt.costo ? base / mt.costo : null, costoCotizacion: div(mt.costo, et.cotizado), tasaCotizacion: div(et.cotizado, et.negocio), cierreCotizados: div(cot.filter((n) => n.grupo === "ganado").length, cot.length) };
  return { meta: mt, leads: L.length, leadsL: L, embudo: E, base: B, negocios: N, ganados: gan.length, perdidos: N.filter((n) => n.grupo === "perdido").length, abiertos: abiertos.length, venta, pipeline, ponderado,
    sinMonto: N.filter((n) => n.monto == null).length,
    cpl: div(mt.costo, L.length), cProgramada: div(mt.costo, et.programada), cTerminada: div(mt.costo, et.terminada), cNegocio: div(mt.costo, et.negocio), cpaReal: div(mt.costo, gan.length),
    // 16-dic (Max): sin costo cargado igual se muestra el número (esas ventas se cuentan sin descontar costo) y la vista avisa con faltaCosto
    roas: mt.costo ? (venta - costoServ) / mt.costo : null, roasVenta: mt.costo ? venta / mt.costo : null, roasProy: mt.costo && ponderado != null ? (venta + ponderado) / mt.costo : null,
    margen: venta - costoServ - mt.costo, faltaCosto: [...new Set(faltaCosto)], costoServ,
    madurez: primer ? dias(primer, hoyISO()) : null, tasaAgenda: div(et.programada, L.length), asistencia: div(et.terminada, et.programada), pasoNegocio: div(et.negocio, et.terminada), winRate: div(gan.length, gan.length + N.filter((n) => n.grupo === "perdido").length) };
}

// Por anuncio y por campaña (todas las filas con la misma lente que el filtro)
export function porAnuncio(M, f, costos) {
  costos ||= M.costos || {};
  return anunciosDe(M, f).map((a) => { const mt = meta(M, f, [a]);
    const L = (M.leadsPorAd.get(a.id) || []).filter((l) => enRango(l.creado, f)); const N = negociosDe(M, L); const gan = N.filter((n) => n.grupo === "ganado"); const venta = gan.reduce((s, n) => s + (n.monto || 0), 0);
    const cs = gan.map((n) => costoServicio(costos, n)), falta = cs.some((x) => x == null), costoServ = cs.reduce((s, x) => s + (x || 0), 0);
    const ll = (k) => L.filter((l) => l.llego?.[k]).length; const c = mt.costo;
    return { a, campana: M.camp.get(a.campana_id), m: mt, leads: L.length, programadas: ll("programada"), terminadas: ll("terminada"), negocios: ll("negocio"), ganados: gan.length, venta,
      cpl: L.length ? c / L.length : null, cTerminada: ll("terminada") ? c / ll("terminada") : null, cpaReal: gan.length ? c / gan.length : null, costoServ, faltaCosto: falta,
      roas: c ? (venta - costoServ) / c : null, roasVenta: c ? venta / c : null, margen: venta - costoServ - c }; });
}
export function porCampana(M, f, costos) {
  return M.campanas.filter((c) => campOk(M, c.id, f)).map((c) => ({ c, ...negocio(M, { ...f, campanas: new Set([c.id]) }, costos) }));
}
// Serie diaria para gráficos
export function serieDiaria(M, f) {
  const ids = new Set(anunciosDe(M, f).map((a) => a.id)), g = new Map(), L = leadsDe(M, f);
  for (let d = f.desde < M.primerDia ? M.primerDia : f.desde; d <= f.hasta; d = sumaDias(d, 1)) g.set(d, { f: d, gasto: 0, leads: 0, imp: 0 });
  for (const m of M.metricas) if (ids.has(m.a) && g.has(m.f)) { const x = g.get(m.f); x.gasto += m.g; x.imp += m.i; }
  for (const l of L) { const x = g.get(l.creado.slice(0, 10)); if (x) x.leads++; }
  return [...g.values()];
}

// ── Comercial (Zoho) ─────────────────────────────────────────────────────────
export function embudoComercial(negocios, pipeline) {
  const P = COM[pipeline], N = negocios.filter((n) => n.pipeline === pipeline);
  const idx = (n) => P.etapas.findIndex((e) => e.e.includes(n.etapa));
  const monto = (arr) => arr.reduce((s, n) => s + (n.monto || 0), 0);
  const etapas = P.etapas.map((e, i) => { const hoy = N.filter((n) => idx(n) === i), lleg = N.filter((n) => idx(n) >= i); return { ...e, hoyN: hoy.length, hoyMonto: monto(hoy), llegaron: lleg.length, negs: hoy }; });
  const perdidos = N.filter((n) => PERDIDO.includes(n.etapa)), otras = N.filter((n) => idx(n) < 0 && !PERDIDO.includes(n.etapa));
  const porOtra = {}; for (const n of otras) (porOtra[n.etapa] ||= []).push(n);
  const gan = N.filter((n) => n.grupo === "ganado");
  return { total: N.length, etapas, perdidos: { n: perdidos.length, monto: monto(perdidos), negs: perdidos }, otras: Object.entries(porOtra).map(([etapa, negs]) => ({ etapa, n: negs.length, monto: monto(negs), negs })),
    winRate: gan.length + perdidos.length ? gan.length / (gan.length + perdidos.length) : null, ticket: gan.some((n) => n.monto != null) ? monto(gan) / gan.filter((n) => n.monto != null).length : null,
    abierto: monto(N.filter((n) => n.grupo === "abierto")), ponderado: N.some((n) => n.grupo === "abierto" && n.prob != null) ? N.filter((n) => n.grupo === "abierto").reduce((s, n) => s + (n.monto || 0) * ((n.prob ?? 0) / 100), 0) : null, sinMonto: N.filter((n) => n.monto == null).length };
}
// Actividad del período (lente del informe): lo que pasó entre desde y hasta
export function actividad(M, f, costos) {
  const mt = meta(M, f), L = leadsDe(M, f), todos = leadsDe(M, f, { soloCampana: false });
  const reunHechas = M.leads.filter((l) => l.llego?.terminada && l.reunion_estado === "completed" && enRango(l.reunion_inicio, f) && (!f.servicio || l.servicio === f.servicio));
  const reunProg = M.leads.filter((l) => l.reunion_inicio && enRango(l.reunion_inicio, f) && (!f.servicio || l.servicio === f.servicio));
  const N = M.negocios.filter((n) => !f.servicio || n.servicio === f.servicio);
  const nuevos = N.filter((n) => enRango(n.creado, f)), ganados = N.filter((n) => n.grupo === "ganado" && enRango(n.etapa_desde || n.cierre, f)), perdidos = N.filter((n) => n.grupo === "perdido" && enRango(n.etapa_desde || n.modificado, f));
  const deCamp = (arr) => arr.filter((n) => (n.lead_ids || []).length);
  const monto = (arr) => arr.reduce((s, n) => s + (n.monto || 0), 0);
  return { meta: mt, leadsCampana: L.length, leadsTodos: todos.length, reunProg: reunProg.length, reunHechas: reunHechas.length, nuevos, ganados, perdidos, ventaGanada: monto(ganados), ventaGanadaCamp: monto(deCamp(ganados)), ganadosCamp: deCamp(ganados).length, nuevosCamp: deCamp(nuevos).length, cRuenion: reunHechas.length ? mt.costo / reunHechas.length : null };
}
// Inversión atribuida a un lead: gasto de su anuncio ÷ leads ARM de ese anuncio (de por vida)
export function inversionLead(M, l) {
  if (!l.anuncio_id) return null; const ms = M.metPorAd.get(l.anuncio_id) || []; const g = ms.reduce((s, m) => s + m.g, 0); const n = (M.leadsPorAd.get(l.anuncio_id) || []).length;
  return n ? (g * IVA) / n : null;
}

// ── Reuniones (Nexor + calendario del ARM) · lente actividad: reuniones con inicio dentro del período ──
export const EST_REU = { agendada: "Agendada", hecha: "Hecha", cancelada: "Cancelada", no_show: "No asistió", reagendada: "Reagendada", pasada: "Pasada (sin estado)" };
const fechaCL = (iso) => (iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date(iso)) : "");
// Si el período llega hasta hoy, se suman también las reuniones ya agendadas a futuro.
// Los eventos del calendario (Google o CRM) no tienen estado: los que ya pasaron quedan como «pasada», no como agendada.
export function reunionesDe(M, f, { soloCampana = false, anfitrion = "", tipo = "", estado = "" } = {}) {
  const hoy = hoyISO(), hasta = f.hasta >= hoy ? "9999-12-31" : f.hasta;
  return (M.reuniones || []).map((r) => { const fe = fechaCL(r.inicio); return { ...r, f: fe, estado: r.estado === "agendada" && r.origen !== "nexor" && fe < hoy ? "pasada" : r.estado }; }).filter((r) => r.f >= f.desde && r.f <= hasta
    && (!soloCampana || r.de_campana) && (!f.servicio || r.servicio === f.servicio) && (!anfitrion || r.anfitrion === anfitrion) && (!tipo || r.tipo === tipo) && (!estado || r.estado === estado));
}
export function resumenReuniones(M, R, hoy = hoyISO()) {
  const c = (fn) => R.filter(fn).length;
  const pasadas = R.filter((r) => r.f < hoy && !["cancelada", "pasada"].includes(r.estado));
  const hechas = c((r) => r.estado === "hecha"), noShow = c((r) => r.estado === "no_show");
  const leadsHechas = new Set(R.filter((r) => r.estado === "hecha" && r.lead_id).map((r) => r.lead_id));
  const L = [...leadsHechas].map((id) => M.leads.find((l) => l.id === id)).filter(Boolean);
  const negs = negociosDe(M, L);
  return {
    total: R.length, pasadaSinEstado: c((r) => r.estado === "pasada"), agendadas: c((r) => r.estado === "agendada"), proximas: c((r) => r.estado === "agendada" && r.f >= hoy), hechas, canceladas: c((r) => r.estado === "cancelada"), noShow,
    sinCerrar: c((r) => r.estado === "agendada" && r.f < hoy),   // agendada en el pasado: nadie marcó si se hizo
    asistencia: hechas + noShow ? hechas / (hechas + noShow) : null, cumplimiento: pasadas.length ? hechas / pasadas.length : null,
    aNegocio: L.filter((l) => l.llego?.negocio).length, ganados: L.filter((l) => l.llego?.ganado).length, leadsHechas: L.length,
    monto: negs.reduce((a, n) => a + (n.monto || 0), 0), venta: negs.filter((n) => n.grupo === "ganado").reduce((a, n) => a + (n.monto || 0), 0),
    sinLead: c((r) => !r.lead_id),
  };
}
export function agrupaReuniones(M, R, clave) {
  const g = new Map();
  for (const r of R) { const k = clave(r) || "Sin dato"; if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
  return [...g.entries()].map(([k, rs]) => ({ k, R: rs, ...resumenReuniones(M, rs) }));
}
export function semanalReuniones(R) {
  const g = {};
  for (const r of R) { const s = lunesDe(r.f); const o = (g[s] ||= { s, agendadas: 0, hechas: 0, canceladas: 0 }); o.agendadas++; if (r.estado === "hecha") o.hechas++; if (r.estado === "cancelada") o.canceladas++; }
  return Object.values(g).sort((a, b) => a.s.localeCompare(b.s));
}

// ── Origen de los leads: de dónde vienen y hasta dónde llegan (lente cohorte) ──
export const ORIGENES = {
  campana: { t: "Campaña", k: (M, l) => (l.campana_id && M.camp.get(l.campana_id)?.nombre.replace(/ \| Leads/, "")) || (l.de_campana ? l.campana : "Fuera de campañas") },
  anuncio: { t: "Anuncio", k: (M, l) => (l.anuncio_id && M.ad.get(l.anuncio_id)?.nombre) || l.anuncio || (l.de_campana ? "Anuncio sin identificar" : "Fuera de campañas") },
  fuente: { t: "Fuente", k: (M, l) => ({ meta_landing: "Meta → landing", meta_form: "Meta → formulario", landing: "Landing directa", whatsapp: "WhatsApp", equipo: "Equipo" })[l.fuente] || l.fuente || "Sin fuente" },
  canal: { t: "Canal", k: (M, l) => ({ formulario: "Formulario", abandono: "Abandono de formulario", whatsapp_directo: "WhatsApp directo", feria: "Feria", referido: "Referido", directo: "Directo" })[l.canal] || l.canal || "Sin canal" },
  agente: { t: "María / flujo", k: (M, l) => l.agente || l.flujo || "Sin agente" },
  servicio: { t: "Servicio", k: (M, l) => nombreServicio(M, l.servicio) },
  familia: { t: "Familia", k: (M, l) => l.familia || "Sin familia" },
  equipo: { t: "Quién del equipo", k: (M, l) => l.tomado_por || l.atendido_por || l.directo_por || l.ultimo_intento_por || "Solo María" },
};
export function porOrigen(M, f, dim, { soloCampana = false } = {}) {
  const L = leadsDe(M, f, { soloCampana }), g = new Map(), fn = ORIGENES[dim].k;
  for (const l of L) { const k = fn(M, l); if (!g.has(k)) g.set(k, []); g.get(k).push(l); }
  return [...g.entries()].map(([k, ls]) => {
    const negs = negociosDe(M, ls), cnt = (x) => ls.filter((l) => l.llego?.[x]).length;
    return { k, leads: ls.length, programada: cnt("programada"), terminada: cnt("terminada"), negocio: cnt("negocio"), ganados: cnt("ganado"),
      venta: negs.filter((n) => n.grupo === "ganado").reduce((a, n) => a + (n.monto || 0), 0), pipeline: negs.filter((n) => n.grupo === "abierto").reduce((a, n) => a + (n.monto || 0), 0), L: ls };
  });
}
export function semanalOrigen(M, f, dim, { soloCampana = false, top = 5 } = {}) {
  const L = leadsDe(M, f, { soloCampana }), fn = ORIGENES[dim].k, tot = new Map();
  for (const l of L) { const k = fn(M, l); tot.set(k, (tot.get(k) || 0) + 1); }
  const grupos = [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map((x) => x[0]);
  const sem = {};
  for (const l of L) { const s = lunesDe(l.creado.slice(0, 10)); const k = grupos.includes(fn(M, l)) ? fn(M, l) : "Otros"; ((sem[s] ||= {})[k] = (sem[s][k] || 0) + 1); }
  return { grupos: tot.size > top ? [...grupos, "Otros"] : grupos, semanas: Object.keys(sem).sort().map((s) => ({ s, v: sem[s] })) };
}
