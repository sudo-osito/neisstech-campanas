// Motor del Sistema Orgánico: funciones puras sobre lo que entrega GET /org. Sin red ni DOM (lo prueba pruebas/organico.test.mjs).
export const REDES = [
  { k: "instagram", t: "Instagram", c: "#E4405F", usuario: "@neisstech", url: "https://instagram.com/neisstech/" },
  { k: "facebook", t: "Facebook", c: "#0866FF", usuario: "Neisstech.Chile", url: "https://facebook.com/Neisstech.Chile/" },
  { k: "youtube", t: "YouTube", c: "#FF0000", usuario: "@neisstech", url: "https://youtube.com/@neisstech" },
  { k: "linkedin", t: "LinkedIn", c: "#0A66C2", usuario: "neisstech-spa", url: "https://linkedin.com/company/neisstech-spa" },
  { k: "tiktok", t: "TikTok", c: "#000000", usuario: "@neisstechspa", url: "https://tiktok.com/@neisstechspa" },
];
export const red = (k) => REDES.find((r) => r.k === k) || { k, t: k, c: "#6B7685" };
export const TIPOS = { reel: "Reel", video: "Video", short: "Short", carrusel: "Carrusel", imagen: "Imagen", texto: "Texto" };
const SUM = ["likes", "comentarios", "compartidos", "guardados"];
const num = (v) => (v == null ? null : +v);
const DIA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
export const DIAS = DIA;
// Hora y día en Chile
const fmtCL = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false, weekday: "short" });
export function enChile(iso) {
  const p = Object.fromEntries(fmtCL.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { f: `${p.year}-${p.month}-${p.day}`, h: +p.hour % 24, d: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday) };
}
export function semana(f) { const d = new Date(f + "T12:00:00Z"); const w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); return d.toISOString().slice(0, 10); }

// Interacciones de una publicación: si la red entrega el total (Instagram con permiso) se usa ese; si no, la suma de lo que sí entrega.
export function interacciones(m) {
  if (!m) return null;
  if (m.interacciones != null) return +m.interacciones;
  const v = SUM.map((k) => num(m[k])).filter((x) => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) : null;
}

export function prepara(d) {
  const hist = new Map();
  for (const r of d.pub_dia || []) { if (!hist.has(r.p)) hist.set(r.p, []); hist.get(r.p).push(r); }
  const seguidoresDe = new Map();
  for (const c of d.cuentas || []) { if (!seguidoresDe.has(c.red)) seguidoresDe.set(c.red, []); seguidoresDe.get(c.red).push(c); }
  // Los posts de anuncios (Meta Ads) solo sirven para mostrar a qué anuncio se comentó: no cuentan en las métricas orgánicas.
  const todas = (d.pubs || []).map((p) => {
    const h = hist.get(p.id) || [], m = h.at(-1) || null, loc = p.fecha ? enChile(p.fecha) : null;
    return { ...p, hist: h, m, f: loc?.f || "", hora: loc?.h, dia: loc?.d, inter: interacciones(m), ruido: !!p.datos?.es_cambio_perfil };
  });
  const pubs = todas.filter((p) => p.tipo !== "anuncio"), porId = new Map(todas.map((p) => [p.id, p]));
  const msjs = (d.msjs || []).map((x) => ({ ...x, pub: porId.get(x.pub_id) || null, f: enChile(x.en).f }));
  // Una respuesta cuyo comentario original no está (borrado o no recogido) se muestra sola, nunca se pierde.
  const ids = new Set(msjs.map((x) => x.id)); for (const x of msjs) if (x.padre && !ids.has(x.padre)) x.padre = null;
  const hijos = new Map(); for (const x of msjs) if (x.padre) { if (!hijos.has(x.padre)) hijos.set(x.padre, []); hijos.get(x.padre).push(x); }
  for (const x of msjs) x.respuestas = (hijos.get(x.id) || []).sort((a, b) => a.en.localeCompare(b.en));
  const sug = new Map(); for (const s of d.sugerencias || []) if (!sug.has(s.msj_id)) sug.set(s.msj_id, s);
  for (const x of msjs) x.sugerencia = sug.get(x.id) || null;
  return { pubs, msjs, porId, seguidoresDe, cuentaDia: d.cuenta_dia || [], corrida: d.corrida, permisos: d.corrida?.permisos || {}, respuestas: d.respuestas || [] };
}

// Seguidores: el último dato y el primero dentro o antes del período (el historial empieza el día de la primera recolección).
export function seguidores(O, k, f) {
  const s = O.seguidoresDe.get(k) || [];
  if (!s.length) return { hoy: null, antes: null, delta: null, desde: null, serie: [] };
  const hoy = s.at(-1), antes = [...s].reverse().find((x) => x.fecha <= f.desde) || null;
  return { hoy: hoy.seguidores, antes: antes?.seguidores ?? null, delta: antes ? hoy.seguidores - antes.seguidores : null, desde: s[0].fecha, serie: s.map((x) => ({ f: x.fecha, v: x.seguidores })) };
}
export const pubsDe = (O, f, { red: r = "", tipo = "", conRuido = false } = {}) => O.pubs.filter((p) => p.f >= f.desde && p.f <= f.hasta && (!r || p.red === r) && (!tipo || p.tipo === tipo) && (conRuido || !p.ruido));

// Resumen por red (lente cohorte: publicaciones del período y todo lo que juntaron hasta hoy).
export function resumenRed(O, k, f) {
  const P = pubsDe(O, f, { red: k }), seg = seguidores(O, k, f);
  const sum = (key) => { const v = P.map((p) => num(p.m?.[key])).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const inter = P.map((p) => p.inter).filter((x) => x != null), I = inter.length ? inter.reduce((a, b) => a + b, 0) : null;
  const semanas = Math.max(1, (new Date(f.hasta) - new Date(f.desde)) / (7 * 864e5));
  return {
    red: k, seg, pubs: P.length, inter: I, porPub: P.length && I != null ? I / P.length : null,
    tasa: P.length && I != null && seg.hoy ? I / P.length / seg.hoy : null,   // interacción por publicación ÷ seguidores
    likes: sum("likes"), comentarios: sum("comentarios"), compartidos: sum("compartidos"), guardados: sum("guardados"), vistas: sum("vistas"), alcance: sum("alcance"),
    frecuencia: f.desde <= "2000-01-01" ? null : P.length / semanas,
  };
}

// Bandeja: lo que escribieron otros (no la marca).
export function bandeja(O, f, { red: r = "", tipo = "", estado = "" } = {}) {
  return O.msjs.filter((x) => !x.de_marca && x.f >= f.desde && x.f <= f.hasta && (!r || x.red === r) && (!tipo || x.tipo === tipo) && (!estado || x.estado === estado));
}
export function mediana(v) { const a = v.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
export function atencion(O, f, filtro = {}) {
  const B = bandeja(O, f, filtro);
  const resp = B.filter((x) => x.estado === "respondido"), pend = B.filter((x) => x.estado === "pendiente"), arch = B.filter((x) => x.estado === "archivado");
  const horas = resp.map((x) => (x.respondido_en ? (new Date(x.respondido_en) - new Date(x.en)) / 36e5 : null)).filter((h) => h != null && h >= 0);
  const porPersona = {}; for (const x of resp) { const p = (x.respondido_por || "Sin registro").replace(/ \(marcado a mano\)$/, ""); (porPersona[p] ||= { n: 0, h: [] }).n++; if (x.respondido_en) porPersona[p].h.push((new Date(x.respondido_en) - new Date(x.en)) / 36e5); }
  const porRed = {}; for (const x of B) { const o = (porRed[x.red] ||= { total: 0, pend: 0, resp: 0 }); o.total++; if (x.estado === "pendiente") o.pend++; if (x.estado === "respondido") o.resp++; }
  const viejo = pend.reduce((a, x) => (!a || x.en < a ? x.en : a), null);
  return { total: B.length, pend: pend.length, resp: resp.length, arch: arch.length, tasa: B.length - arch.length ? resp.length / (B.length - arch.length) : null, medianaH: mediana(horas), dentro24: horas.length ? horas.filter((h) => h <= 24).length / horas.length : null, porPersona, porRed, pendMasViejo: viejo, comentarios: B.filter((x) => x.tipo === "comentario").length, mensajes: B.filter((x) => x.tipo === "mensaje").length };
}

// Qué funciona: por formato y por día y hora de publicación (promedio de interacciones por publicación).
export function porFormato(O, f, r = "") {
  const g = {};
  for (const p of pubsDe(O, f, { red: r })) { const k = p.red + "|" + p.tipo; const o = (g[k] ||= { red: p.red, tipo: p.tipo, n: 0, inter: 0, conDato: 0, vistas: 0, conVistas: 0 }); o.n++; if (p.inter != null) { o.inter += p.inter; o.conDato++; } if (p.m?.vistas != null) { o.vistas += +p.m.vistas; o.conVistas++; } }
  return Object.values(g).map((o) => ({ ...o, prom: o.conDato ? o.inter / o.conDato : null, promVistas: o.conVistas ? o.vistas / o.conVistas : null }));
}
export const BLOQUES = [[6, 9, "6–9"], [9, 12, "9–12"], [12, 15, "12–15"], [15, 18, "15–18"], [18, 21, "18–21"], [21, 30, "21–6"]];
export function horarios(O, f, r = "") {
  const M = DIA.map(() => BLOQUES.map(() => ({ n: 0, s: 0 })));
  for (const p of pubsDe(O, f, { red: r })) {
    if (p.inter == null || p.dia == null || p.dia < 0) continue;
    const h = p.hora < 6 ? p.hora + 24 : p.hora, b = BLOQUES.findIndex(([a, z]) => h >= a && h < z);
    if (b < 0) continue; M[p.dia][b].n++; M[p.dia][b].s += p.inter;
  }
  return M.map((fila) => fila.map((c) => ({ n: c.n, prom: c.n ? c.s / c.n : null })));
}
export function semanal(O, f, r = "") {
  const g = {};
  for (const p of pubsDe(O, f, { red: r })) { const s = semana(p.f); const o = (g[s] ||= { s, pubs: 0, inter: 0 }); o.pubs++; o.inter += p.inter || 0; }
  return Object.values(g).sort((a, b) => a.s.localeCompare(b.s));
}
// Leads que el ARM atribuye a redes orgánicas (códigos de origen /o/ del ARM con canal orgánico, o fuente de una red).
export const ORG_RE = /organico|org[aá]nico|instagram|facebook|youtube|linkedin|tiktok|redes/i;
export const leadsOrganicos = (leads, f) => (leads || []).filter((l) => (l.creado || "").slice(0, 10) >= f.desde && (l.creado || "").slice(0, 10) <= f.hasta && !l.de_campana && ORG_RE.test(`${l.fuente || ""} ${l.canal || ""}`));

// ── Período anterior del mismo largo (para comparar); con «todo el historial» no hay comparación ──
export function anterior(f) {
  if (f.desde <= "2000-01-01") return null;
  const d = new Date(f.desde + "T12:00:00Z"), h = new Date(f.hasta + "T12:00:00Z"), largo = Math.round((h - d) / 864e5) + 1;
  const ph = new Date(d); ph.setUTCDate(ph.getUTCDate() - 1); const pd = new Date(ph); pd.setUTCDate(pd.getUTCDate() - largo + 1);
  return { desde: pd.toISOString().slice(0, 10), hasta: ph.toISOString().slice(0, 10) };
}
// Totales de las redes elegidas en un período (para el resumen y su comparación)
export function totales(O, f, redes) {
  const R = redes.map((k) => resumenRed(O, k, f)), s = (k) => { const v = R.map((x) => x[k]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const seg = R.reduce((a, x) => a + (x.seg.hoy || 0), 0), pubs = s("pubs"), inter = s("inter");
  return { seguidores: seg, nuevos: R.every((x) => x.seg.delta != null) ? R.reduce((a, x) => a + x.seg.delta, 0) : null, pubs, inter, vistas: s("vistas"), tasa: pubs && inter != null && seg ? inter / pubs / seg : null };
}
// Constancia: días con publicación por red en las últimas N semanas
export function constancia(O, redes, semanas = 12, hoy = new Date()) {
  const fin = enChile(hoy.toISOString()).f, ini = new Date(semana(fin) + "T12:00:00Z"); ini.setUTCDate(ini.getUTCDate() - 7 * (semanas - 1));
  const desde = ini.toISOString().slice(0, 10), dias = {};
  for (const p of O.pubs) if (!p.ruido && redes.includes(p.red) && p.f >= desde && p.f <= fin) (dias[p.f] ||= []).push(p.red);
  const cols = [];
  for (let w = 0; w < semanas; w++) { const c = []; for (let d = 0; d < 7; d++) { const x = new Date(ini); x.setUTCDate(x.getUTCDate() + w * 7 + d); const f = x.toISOString().slice(0, 10); c.push({ f, redes: dias[f] || [], futuro: f > fin }); } cols.push(c); }
  const ultima = {}; for (const p of O.pubs) if (!p.ruido && (!ultima[p.red] || p.f > ultima[p.red])) ultima[p.red] = p.f;
  return { cols, ultima, total: Object.values(dias).reduce((a, x) => a + x.length, 0) };
}
// ── Conversaciones de la bandeja: un comentario con sus respuestas, o un hilo de mensajes privados ──
export function conversaciones(O) {
  const hilos = new Map();
  for (const x of O.msjs) {
    if (x.padre) continue;
    const k = x.tipo === "mensaje" ? "h:" + (x.hilo || x.id) : x.id;
    if (!hilos.has(k)) hilos.set(k, []);
    hilos.get(k).push(x);
  }
  return [...hilos.entries()].map(([k, xs]) => {
    xs.sort((a, b) => a.en.localeCompare(b.en));
    const suyos = xs.filter((x) => !x.de_marca), ult = suyos.at(-1) || xs.at(-1), primero = suyos[0] || xs[0];
    const msgs = xs.flatMap((x) => [x, ...x.respuestas]).sort((a, b) => a.en.localeCompare(b.en));
    const estado = suyos.some((x) => x.estado === "pendiente") ? "pendiente" : "respondido";
    return { id: ult.id, k, red: ult.red, tipo: ult.tipo, autor: suyos.find((x) => x.autor)?.autor || null, ultimo: ult, primero, msgs, items: suyos.length ? suyos : xs, estado, en: ult.en, pub: primero.pub, asignado: ult.asignado || null, nota: ult.nota || "", sugerencia: ult.sugerencia, f: ult.f,
      espera: estado === "pendiente" ? (Date.now() - new Date(primero.en)) / 36e5 : null };
  });
}
