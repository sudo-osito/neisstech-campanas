// Flujo del lead: UN SOLO GRAN FLUJO (9-dic-2026, Max). Datos: flujo-diagrama-datos.js · posiciones y flechas: flujo-diagrama-layout.js
// (herramientas/diagrama/layout.mjs) · detalle de cada paso (mensajes, correos, guiones): flujo-casos.js (ref).
// Arriba las entradas con su logo, al centro el camino, al lado los rodeos que vuelven, abajo Remarketing. Rombos con Sí / No, flechas
// naranjas punteadas = vuelve atrás, saltitos donde una flecha pasa por encima de otra.
import { esc, icon } from "./ui.js";
import { logo } from "./logos-redes.js";
import * as ESTATICO from "./flujo-diagrama-datos.js";
import { calcularLayout } from "./flujo-layout.js";
import { CORREOS, correoHTML, claveCorreo, FOTOS_CORREO } from "./flujo-correos.js";
const { FORMAS } = ESTATICO;
// 10-dic (Max: "que te puedas conectar con MCP y modificar en tiempo real"): el flujo vive en el documento config/flujo-diagrama-<servicio>
// (se edita con las herramientas MCP flujo_ver y flujo_cambiar). La página lo consulta cada pocos segundos y se redibuja sola, en el
// mismo lugar y zoom. Si no hay sesión o el documento no existe, usa flujo-diagrama-datos.js.
const DOC_FLUJO = (serv) => `/doc/config/flujo-diagrama-${serv || "hovmand"}`;
// 10-dic (Max: "quiero poder configurar los mensajes yo"): los textos de los mensajes se guardan aparte, en config/flujo-mensajes-<servicio>
// ({ pasos: { idPaso: { msg, wa, variantes: [...], asunto } } }), y pisan los de flujo-casos.js.
const DOC_MSJ = (serv) => `/doc/config/flujo-mensajes-${serv || "hovmand"}`;
const conSerie = (p, o) => !p.serie ? p : { ...p, serie: p.serie.map((x, i) => { const base = CORREOS[claveCorreo(x.correo.url)] || {}, cam = o?.serie?.[i];
  return { ...x, correo: { ...x.correo, asunto: cam?.asunto ?? base.asunto, cambios: cam } }; }) };
const conMensajes = (p, o) => !o ? conSerie(p) : conSerie({ ...p, msg: o.msg ?? p.msg, wa: p.wa && { ...p.wa, texto: o.wa ?? p.wa.texto }, variantes: p.variantes?.map((v, i) => ({ ...v, texto: o.variantes?.[i] ?? v.texto })),
  correo: p.correo && { ...p.correo, asunto: o.asunto ?? o.correo?.asunto ?? p.correo.asunto, cambios: o.correo }, editado: true }, o);
// Contenido completo de un correo: el base (flujo-correos-datos.js) con lo que Max editó encima
const datosCorreo = (c) => { const base = CORREOS[claveCorreo(c.url)]; return base ? { ...base, ...(c.cambios || {}), asunto: c.asunto } : null; };
import { CASOS } from "./flujo-casos.js";

const ESTADO = { activo: ["Funcionando hoy", "ok"], propuesta: ["Propuesta: aún no está en el flujo real", "plan"], meta: ["Listo, esperando la aprobación de Meta", "pau"], joaco: ["Listo, esperando a Joaquín", "pau"] };
const ETQ = { propuesta: "Propuesta", meta: "Espera a Meta", joaco: "Espera a Joaquín" };
const CAB = { llam: "Llamada", wa: "WhatsApp", mail: "Correo", esp: "Espera", ev: "En cualquier momento" };
const TINTA = { ini: ["#FFFFFF", "#0F172A"], acc: ["#FFFFFF", "#7B8797"], llam: ["#EAF2FF", "#2563EB"], dec: ["#FEF3C7", "#D97706"], esp: ["#F1F5F9", "#64748B"],
  wa: ["#E3F7EA", "#1E9E4E"], mail: ["#FDECEA", "#D93025"], ev: ["#FFF1F2", "#E11D48"] };
const FIN = { ok: ["#DCFCE7", "#15803D"], x: ["#FEE4E2", "#B42318"], n: ["#F1F5F9", "#64748B"] };
const tinta = (n) => n.k === "fin" ? FIN[n.tono || "n"] : TINTA[n.k];

// Logos de marca (Instagram y Facebook vienen de logos-redes.js; WhatsApp, Gmail y Meet, dibujados aquí)
const MARCA = {
  whatsapp: (s) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#25D366"/><path fill="#fff" d="M16 6.5A9.5 9.5 0 0 0 7.8 20.8L6.5 25.5l4.8-1.3A9.5 9.5 0 1 0 16 6.5zm0 17.3a7.8 7.8 0 0 1-4-1.1l-.3-.2-2.8.8.8-2.7-.2-.3A7.8 7.8 0 1 1 16 23.8z"/><path fill="#fff" d="M20.3 17.9c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.4 6.4 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1c0 1.2.9 2.4 1 2.6.1.2 1.8 2.7 4.3 3.8 1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.3-.2z"/></svg>`,
  gmail: (s) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#fff" stroke="#E5E7EB"/><path fill="#4285F4" d="M6 11v12h4V14.5z"/><path fill="#34A853" d="M22 14.5V23h4V11z"/><path fill="#EA4335" d="M10 14.5 16 19l6-4.5V9.5L16 14l-6-4.5z"/><path fill="#FBBC04" d="M22 9.5V14.5l4-3.5v-.6c0-1.6-1.9-2.6-3.2-1.6z"/><path fill="#C5221F" d="M6 10.4v.6l4 3.5V9.5l-.8-.7C7.9 7.8 6 8.8 6 10.4z"/></svg>`,
  meet: (s) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#fff" stroke="#E5E7EB"/><path fill="#00832D" d="M18 16l3-2.5V10l-3 3z"/><rect x="6" y="10" width="12" height="12" rx="2" fill="#2684FC"/><path fill="#00AC47" d="M18 16v6h-2l5-4.5z"/><path fill="#00832D" d="M21 13.5l5-4v13l-5-4z"/><rect x="8.5" y="12.5" width="7" height="7" rx="1" fill="#fff" opacity=".9"/></svg>`,
};
const marca = (k, s) => MARCA[k] ? MARCA[k](s) : `<span class="dg-lg" style="width:${s}px;height:${s}px">${logo(k, s)}</span>`;
// Iconos (trazo, 24×24)
const IC = {
  arm: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3v3H8z"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  ciclo: '<path d="M4 4v6h6M20 20v-6h-6"/><path d="M5.5 15a8 8 0 0 0 13.4 2.5M18.5 9A8 8 0 0 0 5.1 6.5"/>',
  fono: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  rayo: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
};
const ico = (k, s = 14) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const ICK = { llam: "fono", esp: "reloj", ev: "rayo" };

function forma(n, q, f, s) {
  const { x, y, w, h } = q, r = h / 2, st = `fill="${f}" stroke="${s}"`;
  switch (n.vista ? "rica" : n.k) {
    case "ini": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(r, 40)}" ${st} stroke-width="3"/>`;
    case "fin": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${st}/>`;
    case "dec": return `<path d="M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}Z" ${st}/>`;
    case "esp": return `<path d="M${x} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x}Z" ${st}/>`;
    case "wa": case "mail": case "llam": case "rica": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#fff" stroke="${s}" stroke-width="2.4"/>`;
    case "ev": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" ${st}/><rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="14" fill="none" stroke="${s}" stroke-dasharray="5 4"/>`;
    default: return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" ${st}/>`;
  }
}
// La flecha toca el borde real del rombo o de la terminal (se desliza por su primer o último tramo, sin perder el ángulo recto)
function alBorde(p, q, k) {
  if (!["dec", "ini", "fin"].includes(k)) return p;
  const cx = q.x + q.w / 2, cy = q.y + q.h / 2, [x, y] = p, hw = q.w / 2, hh = q.h / 2;
  const vert = Math.abs(y - (q.y + q.h)) < 2 || Math.abs(y - q.y) < 2, lado = Math.abs(x - q.x) < 2 || Math.abs(x - (q.x + q.w)) < 2;
  if (k === "dec") { if (vert) { const d = hh * Math.max(0, 1 - Math.abs(x - cx) / hw); return [x, y > cy ? cy + d : cy - d]; }
    if (lado) { const d = hw * Math.max(0, 1 - Math.abs(y - cy) / hh); return [x > cx ? cx + d : cx - d, y]; } }
  else if (lado) { const r = Math.min(hh, k === "ini" ? 40 : hh), dy = Math.max(0, Math.abs(y - cy) - (hh - r)), d = hw - r + Math.sqrt(Math.max(0, r * r - dy * dy)); return [x > cx ? cx + d : cx - d, y]; }
  return p;
}
// Recorrido ortogonal con esquinas redondeadas y saltitos donde cruza otra flecha
function trazo(pts, saltos = [], R = 14, S = 9) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  const tramo = (k, hasta) => { const [ax, ay] = pts[k - 1], [bx] = hasta; const sx = saltos.filter(([kk]) => kk === k).map(([, x]) => x).sort((a, b) => bx > ax ? a - b : b - a);
    for (const x of sx) { const dir = bx > ax ? 1 : -1; d += `L${x - dir * S} ${ay}A${S} ${S} 0 0 ${dir > 0 ? 1 : 0} ${x + dir * S} ${ay}`; } };
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), r = Math.min(R, l1 / 2, l2 / 2);
    if (ay === by) tramo(i, pts[i]);
    if (r < 1) { d += `L${bx} ${by}`; continue; }
    d += `L${bx - ((bx - ax) / l1) * r} ${by - ((by - ay) / l1) * r}Q${bx} ${by} ${bx + ((cx - bx) / l2) * r} ${by + ((cy - by) / l2) * r}`;
  }
  const n = pts.length - 1; if (pts[n - 1][1] === pts[n][1]) tramo(n, pts[n]);
  return d + `L${pts[n][0]} ${pts[n][1]}`;
}

const aviso2 = (sl, t) => { const a = document.createElement("div"); a.className = "dg-vivo"; a.textContent = t; sl.appendChild(a); setTimeout(() => a.remove(), 2600); };
// 16-dic (Max: "el flujo nuevo, como el de Hovmand, pero para pintura"): un servicio sin casos propios usa la misma estructura de
// Hovmand con su producto, SIN los mensajes escritos para manipuladores. En esos servicios la llamada, el WhatsApp libre y los
// correos los genera María con su guion (terminal MARIA, 16-dic): no hay textos fijos que copiar. Los fijos (plantillas v4) llegan
// por config/flujo-mensajes-<servicio> ({ pasos: { id: { wa, plantilla } } }) y solo esos se muestran.
const PRODUCTO_FLUJO = { pintura: "demarcación con pintura", holograma: "hologramas", safetygate: "Safety Gate", graficas: "gráficas y gestión visual", "demarcacion-virtual": "demarcación virtual" };
const conProducto = (P, D) => { const prod = PRODUCTO_FLUJO[P.servicio] || String(P.servicio_nombre || P.servicio || "la solución").toLowerCase();
  const f = (t) => typeof t !== "string" ? t : t.replace(/\b(los |un |el |del |de )?manipulador(es|a)?( de (carga|bobinas))?/gi, (m, art) => `${art && /de/i.test(art) ? art : ""}${prod}`).replace(/Hovmand/g, prod);
  return { ...D, NODOS: D.NODOS.map((n) => ({ ...n, t: f(n.t), s: f(n.s), msg: n.msg ? undefined : n.msg })) }; };
function adaptado(P, MSJ) {
  const prod = PRODUCTO_FLUJO[P.servicio] || String(P.servicio_nombre || P.servicio || "la solución").toLowerCase();
  const sust = (t) => typeof t !== "string" ? t : t.replace(/\b(los |un |el |del |de )?manipulador(es|a)?( de (carga|bobinas))?/gi, (m, art) => `${art && /de/i.test(art) ? art : ""}${prod}`).replace(/Hovmand/g, prod).replace(/\bbobinas?\b/gi, "pisos");
  const genera = "Lo que dice lo genera María en el momento, con su guion de esta campaña: no hay un texto fijo.";
  return { ...CASOS.hovmand, pasos: CASOS.hovmand.pasos.map((p) => {
    const o = MSJ[p.id], tenia = p.msg || p.wa || p.variantes, mail = p.correo || p.serie;
    const d = mail ? ["Correo de nutrición: esta campaña todavía no tiene una serie fija."] : [...(p.d || []).map(sust), ...(tenia && !o?.wa && !o?.vars ? [genera] : [])];
    return { id: p.id, l: p.l, c: p.c, f: p.f, est: p.est, t: sust(p.t), r: sust(p.r), d, ...(o?.wa ? { wa: { plantilla: o.plantilla || "", texto: o.wa } } : {}),
      ...(o?.vars?.length ? { variantes: o.vars, vt: o.vt || "WhatsApp que salen, en orden" } : {}) }; }) };
}
// 18-dic (Max): el flujo no debe mostrar 1 segundo una versión anterior. Se guarda lo último leído por servicio y la presentación
// lo precarga al abrir; mientras no esté, la lámina espera en blanco en vez de dibujar la versión base.
const CACHE_DG = new Map();
async function leerFlujo(api, P) {
  let [r, rm] = await Promise.all([api(DOC_FLUJO(P.servicio)).catch(() => null), api(DOC_MSJ(P.servicio)).catch(() => null)]);
  if (!r?.doc?.datos?.NODOS && !CASOS[P.servicio]) { const h = await api(DOC_FLUJO("hovmand")).catch(() => null); if (h?.doc?.datos?.NODOS) r = { doc: { ...h.doc, version: 0, datos: conProducto(P, h.doc.datos) } }; }
  const doc = r?.doc, dm = rm?.doc, v = { datos: doc?.datos?.NODOS ? doc.datos : null, mensajes: dm?.datos, version: doc?.version, clave: `${doc?.version || 0}:${dm?.version || 0}`, hay: !!(doc?.datos?.NODOS || dm) };
  CACHE_DG.set(P.servicio, v); return v;
}
export const precargarFlujo = (api, P) => { if (api && !CACHE_DG.has(P.servicio)) leerFlujo(api, P).catch(() => {}); };
export function slideDiagrama(P, opts = {}) {
  if (opts.api && opts.clave == null) { const c = CACHE_DG.get(P.servicio); if (c?.hay) opts = { ...opts, datos: c.datos || opts.datos, mensajes: c.mensajes, version: c.version, clave: c.clave }; }
  const esperando = !!(opts.api && opts.clave == null);
  const { llamar = null, alternar = null } = opts, ADS = (opts.anuncios || []).filter((a) => a.img || a.video);
  const MSJ = opts.mensajes?.pasos || {}, CA = CASOS[P.servicio] || adaptado(P, MSJ), REF = Object.fromEntries(CA.pasos.map((p) => [p.id, conMensajes(p, MSJ[p.id])]));
  const D = opts.datos || ESTATICO, { NODOS, FLECHAS, BLOQUES } = D;
  const L = calcularLayout(D), N = {}, FL = [];
  for (const nd of NODOS) N[nd.id] = { ...nd, q: L.nodos[nd.id], sal: [], ent: [], refs: [].concat(nd.ref || []).map((r) => REF[r]).filter(Boolean) };
  FLECHAS.forEach(([a, b, t], j) => { const g = L.flechas[j], f = { j, a, b, t: t || "", lab: g.lab, saltos: g.saltos || [], pts: g.pts.map((p) => p.slice()) };
    f.pts[0] = alBorde(f.pts[0], N[a].q, N[a].k); f.pts[f.pts.length - 1] = alBorde(f.pts[f.pts.length - 1], N[b].q, N[b].k);
    f.cls = /^Sí(,|$)/.test(f.t) ? "si" : /^No(,|$)/.test(f.t) ? "no" : ""; FL.push(f); N[a].sal.push(f); N[b].ent.push(f); });
  // Naranja = vuelve: cierra un ciclo (recorriendo desde las entradas, llega a un paso que todavía está en el camino recorrido),
  // sube en el diagrama, o sale de un rodeo (Si no contesta, Reagendar) para volver al camino a la misma altura o más arriba.
  const enBloque = (nd) => BLOQUES.find((k) => nd.c >= k.c0 && nd.c <= k.c1 && nd.r >= k.r0 && nd.r <= k.r1);
  const pila = new Set(), visto = new Set(), atras = new Set();
  const dfs = (id) => { visto.add(id); pila.add(id); for (const f of N[id].sal) { if (pila.has(f.b)) atras.add(f.j); else if (!visto.has(f.b)) dfs(f.b); } pila.delete(id); };
  NODOS.filter((n) => n.k === "ini").concat(NODOS).forEach((n) => !visto.has(n.id) && dfs(n.id));
  for (const f of FL) { const A = N[f.a], B = N[f.b], ka = enBloque(A);
    f.ciclo = atras.has(f.j) || B.r < A.r || (ka && ka !== enBloque(B) && B.r <= A.r); }
  const estDe = (nd) => nd.est || (nd.k === "dec" ? "activo" : nd.refs.some((p) => p.est === "propuesta") ? "propuesta" : nd.refs.find((p) => p.est && p.est !== "activo")?.est) || "activo";
  const est = { sel: null, x: 0, y: 0, k: 0.3, ley: false, ...(opts.vistaInicial || {}) };

  // Cartas que se ven como lo que son (10-dic, Max): llamada, chat de WhatsApp, correo, pregunta, espera, final
  // Lo que de verdad sale (para la vista previa de la carta): el texto del WhatsApp o el asunto del correo
  const previa = (nd) => { if (nd.msg) return nd.msg; for (const p of nd.refs) { const t = p.wa?.texto || p.variantes?.[0]?.texto || (nd.k === "wa" ? p.msg : "") ; if (t) return t; } return ""; };
  const asuntoReal = (nd) => { for (const p of nd.refs) { const a = p.correo?.asunto || (p.serie && p.serie[0]?.correo?.asunto); if (a) return a; } return ""; };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const VISTA = {
    llamada_wa: () => `<span class="dg-split"><span class="dg-sp-l"><span class="dg-av mini">M<i></i></span><b>En llamada</b><small>02:14</small><span class="dg-ondas"><i></i><i></i><i></i><i></i><i></i></span></span>
      <span class="dg-sp-r"><span class="dg-sp-h">${marca("whatsapp", 14)}<b>WhatsApp</b></span><i class="in"></i><i class="out"></i><i class="in c"></i></span></span>`,
    calendario: () => { const hoy = new Date(), dias = ["L", "M", "M", "J", "V"];
      return `<span class="dg-cal"><span class="dg-cal-h">${ico("agenda", 13)}<b>${MESES[hoy.getMonth()]}</b><small>horarios libres</small></span>
        <span class="dg-cal-d">${dias.map((d, i) => `<i class="${i === 2 ? "on" : ""}"><small>${d}</small>${10 + i}</i>`).join("")}</span>
        <span class="dg-cal-t"><i>9:00</i><i class="on">10:00</i><i>11:30</i><i>15:00</i></span></span>`; },
    // La meta del flujo (Max: "este último paso debería verse hermoso"): una videollamada en curso
    meta: () => `<span class="dg-meta"><span class="dg-meta-top"><span class="dg-live"><i></i>En reunión</span>${marca("meet", 22)}<span class="dg-meta-ok">★ Objetivo cumplido</span></span>
      <span class="dg-tiles"><span class="dg-tile"><span class="dg-tav n">N</span><small>Ejecutivo · Neisstech</small></span><span class="dg-tile"><span class="dg-tav c">${ico("persona", 22)}</span><small>Cliente</small></span></span>
      <span class="dg-ctrl"><i>${ico("fono", 12)}</i><i class="r">${ico("fono", 12)}</i><i>●</i></span></span>`,
    reserva: () => `<span class="dg-res">${marca("meet", 26)}<span><b>Reunión con un ejecutivo</b><small>Invitación enviada a su correo</small></span><i>✓</i></span>`,
  };
  const RICO = {
    llam: (nd) => `<span class="dg-call"><span class="dg-av">M<i></i><i></i></span><span class="dg-cw"><b>María · Neisstech</b><small>${ico("fono", 11)} Llamando…</small></span><span class="dg-cb"><i class="no">${ico("fono", 13)}</i><i class="si">${ico("fono", 13)}</i></span></span>`,
    wa: () => `<span class="dg-wah">${marca("whatsapp", 18)}<b>WhatsApp</b><small>María · Neisstech</small></span>`,
    mail: () => `<span class="dg-mh">${marca("gmail", 18)}<b>Correo</b><small>De María · Neisstech</small></span>`,
  };
  const SIMB = { dec: `<span class="dg-sim q">?</span>`, esp: `<span class="dg-sim t">⌛</span>`, ev: `<span class="dg-sim ev">${ico("rayo", 18)}</span>`,
    fin: (nd) => `<span class="dg-sim f ${nd.tono || "n"}">${nd.tono === "ok" ? "✓" : nd.tono === "x" ? "✕" : "⚑"}</span>` };
  const nodoHTML = (nd) => { const q = nd.q, e = estDe(nd), [, s] = tinta(nd), icK = nd.ic || (nd.k === "ev" || nd.k === "esp" || nd.k === "dec" || nd.k === "fin" ? null : ICK[nd.k]);
    const texto = `<span class="dg-ct"><b>${esc(nd.t)}</b>${nd.s ? `<span>${esc(nd.s)}</span>` : ""}</span>`;
    if (nd.vista && VISTA[nd.vista]) return `<button class="dg-n rica v-${nd.vista}${e !== "activo" ? " prop" : ""}" data-n="${nd.id}" style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--s:${s}">
        ${VISTA[nd.vista](nd)}${texto}${ETQ[e] ? `<em class="dg-e ${e}">${ETQ[e]}</em>` : ""}</button>`;
    if (RICO[nd.k]) { const pv = previa(nd), as = asuntoReal(nd);
      const burbuja = nd.k === "wa" ? `${texto}<span class="dg-chat">${pv ? `<span class="dg-bub"><span>${esc(pv)}</span><em>✓✓</em></span>` : `<span class="dg-bub vacia"><i></i><i></i><em>✓✓</em></span>`}</span>`
        : nd.k === "mail" ? `${texto}<span class="dg-inbox">${marca("gmail", 14)}<b>María</b><span>${esc(as || "Asunto del correo")}</span></span>`
        : texto;
      const extra = nd.logos?.filter((l) => !(nd.k === "wa" && l === "whatsapp") && !(nd.k === "mail" && l === "gmail")).map((l) => marca(l, 16)).join("") || "";
      return `<button class="dg-n rica k-${nd.k}${e !== "activo" ? " prop" : ""}" data-n="${nd.id}" style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--s:${s}">
        ${RICO[nd.k](nd)}${burbuja}${extra ? `<span class="dg-xl">${extra}</span>` : ""}${ETQ[e] ? `<em class="dg-e ${e}">${ETQ[e]}</em>` : ""}</button>`; }
    const sim = SIMB[nd.k] ? (typeof SIMB[nd.k] === "function" ? SIMB[nd.k](nd) : SIMB[nd.k]) : "";
    const lbl = nd.k === "esp" ? "" : CAB[nd.k];
    const ancho = nd.k === "dec" ? q.w * 0.6 : q.w - 30;
    const arriba = nd.logos?.length ? `<span class="dg-logos">${nd.logos.map((l) => marca(l, nd.grande ? 32 : 22)).join("")}${lbl && !nd.grande ? `<i class="dg-k">${esc(lbl)}</i>` : ""}</span>`
      : lbl || icK ? `<i class="dg-k${lbl ? "" : " solo"}">${icK ? ico(icK, lbl ? 14 : 22) : ""}${lbl ? esc(lbl) : ""}</i>` : "";
    return `<button class="dg-n k-${nd.k}${nd.grande ? " grande" : ""}${e !== "activo" ? " prop" : ""}" data-n="${nd.id}" style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--s:${s}">
      <span class="dg-in" style="max-width:${ancho}px">${sim}${arriba}<b>${esc(nd.t)}</b>${nd.s ? `<span>${esc(nd.s)}</span>` : ""}</span>
      ${ETQ[e] ? `<em class="dg-e ${e}">${ETQ[e]}</em>` : ""}</button>`; };
  const svg = () => `<svg class="dg-s" width="${L.W}" height="${L.H}"><defs>${["n", "si", "no", "ci"].map((k) => `<marker id="dg-m-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>`).join("")}</defs>
    <g>${Object.values(N).map((nd) => { const e = estDe(nd), [f, s] = tinta(nd); return `<g class="dg-f${e !== "activo" ? " prop" : ""}" data-f="${nd.id}">${forma(nd, nd.q, f, s)}</g>`; }).join("")}</g>
    <g class="dg-ads-l">${lineasAds()}</g><g>${FL.map((f) => `<path class="dg-a ${f.cls}${f.ciclo ? " ciclo" : ""}" data-j="${f.j}" d="${trazo(f.pts, f.saltos)}" marker-end="url(#dg-m-${f.ciclo ? "ci" : f.cls || "n"})"/>`).join("")}</g></svg>`;
  const etiquetas = () => FL.filter((f) => f.t && f.lab).map((f) => `<span class="dg-et ${f.cls}${f.ciclo ? " ciclo" : ""}" data-j="${f.j}" style="left:${f.lab.x}px;top:${f.lab.y}px;min-width:${f.lab.w}px">${esc(f.t)}</span>`).join("");
  const fondo = () => L.etapas.map((e, i) => `<div class="dg-etapa${i % 2 ? " par" : ""}" style="top:${e.y}px;height:${e.h}px;--c:${e.color}"><div class="dg-etapa-t"><b>${esc(e.t)}</b><span>${esc(e.s)}</span></div></div>`).join("")
    + L.bloques.map((b) => `<div class="dg-bloque" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;--c:${b.color}"><div class="dg-bloque-t"><b>${esc(b.t)}</b><span>${esc(b.s)}</span></div></div>`).join("");

  // Los anuncios de la campaña arriba de todo (Max: "mostrar los 6 anuncios al principio"): cada uno baja a la entrada
  const AW = 176, AH = 252, AG = 22, A = L.anuncios, eq = L.nodos.e_ads || { y: 0 };
  const nA = Math.min(ADS.length, 8), anchoA = nA * AW + (nA - 1) * AG, xA = (i) => A.cx - anchoA / 2 + i * (AW + AG), yA = A.y + 116, busY = eq.y - 46;
  const anuncios = () => !nA ? "" : `<div class="dg-ads-t" style="left:${A.cx - 700}px;top:${A.y}px;width:1400px"><span class="dg-logos">${marca("instagram", 30)}${marca("facebook", 30)}</span><b>${ADS.length === 1 ? "El anuncio" : `Los ${ADS.length} anuncios`} de esta campaña</b><span>Cada persona entra por uno de estos</span></div>`
    + ADS.slice(0, nA).map((a, i) => `<button class="dg-ad" data-ad="${i}" style="left:${xA(i)}px;top:${yA}px;width:${AW}px"><span class="dg-ad-m" style="height:${AH}px"><img src="${esc(a.img)}" alt="" loading="lazy">${a.tipo === "Video" || a.video ? `<i class="dg-ad-v">${icon("play", 10)} Video</i>` : ""}${a.leads != null ? `<em class="dg-ad-l"><b>${a.leads}</b> ${a.leads === 1 ? "lead" : "leads"}</em>` : ""}</span><span class="dg-ad-n">${esc(a.nombre || "Anuncio " + (i + 1))}</span></button>`).join("");
  const lineasAds = () => !nA ? "" : ADS.slice(0, nA).map((_, i) => { const x = xA(i) + AW / 2, y0 = yA + AH + 44; return `<path class="dg-a" d="${trazo([[x, y0], [x, busY], [eq.x + eq.w / 2, busY]])}"/>`; }).join("")
    + `<path class="dg-a" d="M${eq.x + eq.w / 2} ${busY}V${eq.y}" marker-end="url(#dg-m-n)"/>`;
  const ley = `<div class="dg-ley-g">${["ini", "fin", "acc", "llam", "dec", "esp", "wa", "mail", "ev"].map((k) => { const nd = { k, tono: "x" }, [f, s] = tinta(nd), q = { x: 2, y: 2, w: 52, h: k === "dec" ? 34 : 30 };
      return `<div><svg width="56" height="38">${forma(nd, q, f, s)}</svg>${esc(FORMAS[k])}</div>`; }).join("")}</div>
    <hr><div class="dg-ley-f"><i class="si"></i>Sí</div><div class="dg-ley-f"><i class="no"></i>No</div><div class="dg-ley-f"><i class="ci"></i>Vuelve atrás en el flujo</div>
    <div class="dg-ley-f"><svg width="34" height="16"><path d="M0 11H10A6 6 0 0 1 22 11H34" fill="none" stroke="#64748B" stroke-width="2.4"/><path d="M16 0V16" stroke="#64748B" stroke-width="2.4"/></svg>Una flecha pasa por encima de otra</div>
    <hr><div class="dg-ley-f"><i class="pr"></i>Borde punteado: propuesta, aún no está en el flujo real</div>
    <p>Parte arriba en una entrada y sigue las flechas hacia abajo. En cada rombo elige Sí o No. Toca cualquier forma para ver qué pasa ahí, el mensaje real y adónde puede seguir.</p>`;

  const html = `<div class="sl fl dg ${esperando ? "cargando" : ""}"><div class="fl-v" tabindex="0" aria-label="Diagrama del flujo: arrastra para moverte, pellizca o usa + y − para acercar"><div class="fl-w" style="width:${L.W}px;height:${L.H}px"></div></div>
    <div class="fl-hud"><div class="fl-tit"><b>Flujo del lead · ${esc(P.titulo || "Hovmand")}</b></div>
      <button class="fl-lb" data-ley aria-expanded="false">Cómo leerlo</button></div>
    <div class="fl-ley dg-ley" hidden>${ley}</div>
    <div class="fl-mini"><div class="fl-mini-w"></div><div class="fl-mini-v"></div></div>
    <div class="fl-z"><button data-z="menos" aria-label="Alejar">−</button><button data-z="mas" aria-label="Acercar">+</button><button data-z="ajustar">Ver todo</button></div>
    <aside class="fl-p" hidden></aside></div>`;

  const wire = (sl) => {
    const V = sl.querySelector(".fl-v"), W = sl.querySelector(".fl-w"), Pn = sl.querySelector(".fl-p"), MI = sl.querySelector(".fl-mini"), MV = sl.querySelector(".fl-mini-v");
    const MS = 200 / L.W;
    W.innerHTML = fondo() + svg() + etiquetas() + anuncios() + Object.values(N).map(nodoHTML).join("");
    MI.style.height = L.H * MS + "px";
    MI.querySelector(".fl-mini-w").innerHTML = L.etapas.map((e) => `<i style="left:0;right:0;top:${e.y * MS}px;height:${e.h * MS}px;background:${e.color}"></i>`).join("")
      + Object.values(N).map((nd) => `<b style="left:${nd.q.x * MS}px;top:${nd.q.y * MS}px;width:${nd.q.w * MS}px;height:${nd.q.h * MS}px;--c:${tinta(nd)[1]}"></b>`).join("");
    const escalaDeck = () => sl.getBoundingClientRect().width / sl.offsetWidth || 1;
    const libre = () => V.clientWidth - (Pn.hidden ? 0 : 520);
    const aplicar = (suave) => { W.style.transition = suave ? "transform .5s cubic-bezier(.2,.7,.2,1)" : "none"; W.style.transform = `translate(${est.x}px,${est.y}px) scale(${est.k})`;
      W.classList.toggle("lejos", est.k < 0.42);
      if (opts.recordar) try { sessionStorage.setItem(opts.recordar, JSON.stringify({ x: est.x, y: est.y, k: est.k })); } catch {}
      MV.style.cssText = `left:${-est.x / est.k * MS}px;top:${-est.y / est.k * MS}px;width:${V.clientWidth / est.k * MS}px;height:${V.clientHeight / est.k * MS}px`; };
    const ARR = 90, ABA = 20;
    const encuadrar = (x0, y0, w, h, suave = true, kMax = 1.1) => { const vw = libre() - 40, vh = V.clientHeight - ARR - ABA; est.k = Math.min(kMax, vw / w, vh / h); est.x = 20 + (vw - w * est.k) / 2 - x0 * est.k; est.y = ARR + (vh - h * est.k) / 2 - y0 * est.k; aplicar(suave); };
    const todo = (s) => encuadrar(0, 0, L.W, L.H, s);
    // 18-dic (Max): parte ocupando todo el ancho de la pantalla, desde arriba (no lejos y chico)
    const inicio = () => { const vw = libre() - 40; est.k = Math.min(1.1, vw / L.W); est.x = 20 + (vw - L.W * est.k) / 2; est.y = ARR; aplicar(false); };
    const irEtapa = (i) => { const e = L.etapas[i], vw = libre() - 40; est.k = Math.min(0.9, vw / L.W * 1.6, (V.clientHeight - ARR - ABA) / e.h); est.k = Math.max(est.k, 0.5);
      const c = N.conv.q; est.x = 20 + vw / 2 - (c.x + c.w / 2) * est.k; est.y = ARR - e.y * est.k + 10; aplicar(true); };
    const zoom = (f, cx = V.clientWidth / 2, cy = V.clientHeight / 2) => { const k2 = Math.max(0.08, Math.min(2, est.k * f)); est.x = cx - (cx - est.x) * (k2 / est.k); est.y = cy - (cy - est.y) * (k2 / est.k); est.k = k2; aplicar(false); };
    const enfocar = (nd) => { const q = nd.q; est.k = Math.min(1.05, Math.max(est.k, 0.8)); est.x = libre() / 2 - (q.x + q.w / 2) * est.k; est.y = (V.clientHeight + ARR) / 2 - (q.y + q.h / 2) * est.k; aplicar(true); };

    const resaltar = (id) => { W.classList.toggle("foco", !!id); W.querySelectorAll(".on").forEach((e) => e.classList.remove("on")); if (!id) return;
      const nd = N[id], vec = new Set([id]); for (const f of [...nd.sal, ...nd.ent]) { vec.add(f.a); vec.add(f.b); W.querySelector(`.dg-a[data-j="${f.j}"]`)?.classList.add("on"); W.querySelector(`.dg-et[data-j="${f.j}"]`)?.classList.add("on"); }
      vec.forEach((v) => { W.querySelector(`.dg-n[data-n="${v}"]`)?.classList.add("on"); W.querySelector(`.dg-f[data-f="${v}"]`)?.classList.add("on"); }); };
    const fila = (f, adelante) => { const o = N[adelante ? f.b : f.a]; return `<button class="dg-paso${f.ciclo ? " ciclo" : ""}" data-sel="${o.id}">${f.t ? `<em class="${f.cls}">${esc(f.t)}</em>` : ""}<span><i>${esc(FORMAS[o.k])}</i>${esc(o.t)}</span>${f.ciclo ? `<small>vuelve atrás</small>` : ""}</button>`; };
    const detalle = (p, nd, varios) => `${varios ? `<h4 class="dg-sub">${esc(p.t)}</h4>` : ""}
        <ul class="fl-q">${p.d.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        ${[p.guion, p.guion2].filter(Boolean).map((g, k) => `<h4>${k ? "Y la llamada siguiente" : "Guion de esta llamada"} · ${esc(g.t)}</h4><ol class="fl-guion">${g.pasos.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ol>`).join("")}
        ${p.llega ? `<h4>Con qué llega María</h4><div class="fl-llega">${esc(p.llega)}</div>` : ""}
        ${p.variantes ? `<h4>${esc(p.vt || "WhatsApp que sale, según hasta dónde llegó la llamada")}</h4>${p.variantes.map((w) => `<div class="fl-var"><b>${esc(w.cuando)}</b>${w.plantilla ? `<code>${esc(w.plantilla)}</code>` : ""}</div><div class="fl-wa"><p>${esc(w.texto)}</p></div>`).join("")}`
          : p.msg ? `<h4>${nd.k === "llam" ? "Cómo parte" : "Mensaje que sale"}</h4><div class="${nd.k === "wa" ? "fl-wa" : "fl-msg"}">${nd.k === "wa" ? `<p>${esc(p.msg)}</p>` : esc(p.msg)}</div>` : ""}
        ${p.wa ? `<h4>WhatsApp que sale${p.wa.plantilla ? ` · <code>${esc(p.wa.plantilla)}</code>` : ""}</h4><div class="fl-wa">${p.wa.media ? `<div class="fl-wa-m${p.wa.media.tipo === "video" ? " vid" : ""}"><img src="${esc(p.wa.media.src)}" alt=""></div>` : ""}<p>${esc(p.wa.texto)}</p></div>` : ""}
        ${p.serie ? `<h4>Los ${p.serie.length} correos</h4>${p.serie.map((x, i) => { const dc = datosCorreo(x.correo); return `<details class="dg-serie"><summary><b>${esc(x.cuando)}</b><span>${esc(x.correo.asunto || "")}</span></summary><div class="fl-mail"><iframe data-srcdoc="${esc(dc ? correoHTML(dc) : "")}" title="${esc(x.correo.asunto || "")}"></iframe></div></details>`; }).join("")}` : ""}
        ${p.correo ? (() => { const dc = datosCorreo(p.correo); return `<h4>Correo que sale</h4><div class="fl-mail-a">Asunto: <b>${esc(p.correo.asunto)}</b></div><div class="fl-mail"><iframe ${dc ? `srcdoc="${esc(correoHTML(dc))}"` : `src="${esc(p.correo.url)}"`} loading="lazy" title="${esc(p.correo.asunto)}"></iframe></div>`; })() : ""}`;
    const panel = () => {
      const nd = N[est.sel]; if (!nd) { Pn.hidden = true; return; }
      const e = estDe(nd), [eT, eC] = ESTADO[e] || ESTADO.activo, prueba = nd.refs.find((p) => p.prueba?.caso);
      Pn.hidden = false; Pn.style.setProperty("--c", tinta(nd)[1]);
      Pn.innerHTML = `<button class="fl-x" aria-label="Cerrar">${icon("cerrar", 16)}</button>
        <div class="fl-pk">${esc(FORMAS[nd.k])}</div><h3>${esc(nd.t)}</h3>${nd.s ? `<p class="dg-ps">${esc(nd.s)}</p>` : ""}
        ${opts.api ? `<button class="dg-edit" data-editar>${icon("editar", 15)} Editar textos</button>` : ""}
        ${nd.k === "dec" ? "" : `<div class="fl-pe ${eC}">${eT}</div>`}
        ${nd.sal.length ? `<h4>${nd.k === "dec" ? "Respuestas posibles" : "Después"}</h4>${nd.sal.map((f) => fila(f, true)).join("")}` : ""}
        ${nd.ent.length ? `<h4>Llega desde</h4>${nd.ent.map((f) => fila(f, false)).join("")}` : ""}
        ${nd.refs.length ? `<h4>Qué pasa aquí</h4>${nd.refs.map((p) => detalle(p, nd, nd.refs.length > 1)).join("")}` : ""}
        ${nd.notas?.length ? `<h4>María también tiene en cuenta</h4><ul class="fl-q">${nd.notas.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        ${prueba && llamar ? `<h4>¿Lo probamos?</h4><button class="fl-go" data-llamar="${prueba.prueba.caso}">${icon("fono", 18)} Que María me llame</button><div class="fl-res2"></div>` : ""}`;
      Pn.querySelector(".fl-x").onclick = (ev) => { ev.stopPropagation(); seleccionar(null); };
      Pn.querySelector("[data-editar]")?.addEventListener("click", (ev) => { ev.stopPropagation(); editor(nd); });
      Pn.querySelectorAll("details.dg-serie").forEach((d) => d.addEventListener("toggle", () => { const f = d.querySelector("iframe"); if (d.open && !f.srcdoc) f.srcdoc = f.dataset.srcdoc; }));
      Pn.querySelectorAll("[data-sel]").forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); seleccionar(b.dataset.sel, true); }));
      Pn.querySelector("[data-llamar]")?.addEventListener("click", async (ev) => { ev.stopPropagation(); const b = ev.currentTarget, out = Pn.querySelector(".fl-res2");
        b.disabled = true; out.className = "fl-res2"; out.textContent = "Pidiendo la llamada…"; const r = await llamar(b.dataset.llamar).catch((er) => ({ error: er.message }));
        b.disabled = false; out.className = "fl-res2 " + (r?.ok ? "ok" : r?.cancelado ? "" : "mal"); out.textContent = r?.cancelado ? "" : r?.ok ? "María está llamando." : r?.error || "No se pudo pedir la llamada."; });
    };
    const verAnuncio = (i) => { const a = ADS[i]; est.sel = null; resaltar(null); Pn.hidden = false; Pn.style.setProperty("--c", "#0866FF");
      Pn.innerHTML = `<button class="fl-x" aria-label="Cerrar">${icon("cerrar", 16)}</button><div class="fl-pk">Anuncio ${i + 1} de ${ADS.length}</div><h3>${esc(a.nombre || "Anuncio")}</h3>
        ${a.leads != null ? `<div class="fl-ph"><b>${a.leads}</b><span>${a.leads === 1 ? "lead llegó por este anuncio" : "leads llegaron por este anuncio"}</span></div>` : ""}
        <div class="dg-ad-big">${a.video ? `<video src="${esc(a.video)}" poster="${esc(a.img)}" controls playsinline preload="none"></video>` : `<img src="${esc(a.img)}" alt="">`}</div>
        <h4>Después</h4><button class="dg-paso" data-sel="e_ads"><span><i>Entrada</i>${esc(N.e_ads.t)}</span></button>`;
      Pn.querySelector(".fl-x").onclick = (ev) => { ev.stopPropagation(); Pn.hidden = true; };
      Pn.querySelector("[data-sel]").onclick = (ev) => { ev.stopPropagation(); seleccionar("e_ads", true); }; };
    // Editor de textos: título y bajada de la forma (documento del flujo) y todos sus mensajes (documento de mensajes)
    const editor = (nd) => {
      const campo = (k, lbl, v, area = true) => `<label class="dg-f-l">${esc(lbl)}${area ? `<textarea data-k="${k}" rows="${Math.min(8, Math.max(2, Math.ceil(String(v || "").length / 46)))}">${esc(v || "")}</textarea>` : `<input data-k="${k}" value="${esc(v || "")}">`}</label>`;
      const msjs = nd.refs.map((p) => { const partes = [];
        if (p.msg) partes.push(campo(`${p.id}|msg`, nd.k === "llam" ? "Cómo parte la llamada" : "Mensaje", p.msg));
        if (p.wa) partes.push(campo(`${p.id}|wa`, "Mensaje de WhatsApp", p.wa.texto));
        (p.variantes || []).forEach((v, i) => partes.push(campo(`${p.id}|v${i}`, "WhatsApp · " + v.cuando, v.texto)));
        const camposCorreo = (dc, ck, titulo) => `<b>${esc(titulo)}</b>${campo(ck("asunto"), "Asunto", dc.asunto, false)}${campo(ck("preheader"), "Texto de vista previa (lo que se ve junto al asunto)", dc.preheader, false)}
            <label class="dg-f-l">Foto<select data-k="${ck("foto")}">${FOTOS_CORREO.concat(!dc.foto || FOTOS_CORREO.some(([u]) => u === dc.foto) ? [] : [[dc.foto, "Foto actual"]]).map(([u, t]) => `<option value="${esc(u)}"${u === dc.foto ? " selected" : ""}>${esc(t)}</option>`).join("")}<option value=""${dc.foto ? "" : " selected"}>Sin foto</option></select></label>
            ${campo(ck("titular"), "Título", dc.titular)}${campo(ck("cuerpo"), "Texto (un párrafo por bloque, separados por una línea en blanco; <b>negrita</b> permitido)", (dc.cuerpo || []).join("\n\n"))}
            ${campo(ck("boton"), "Texto del botón", dc.boton, false)}${campo(ck("pd"), "P.D. (opcional)", dc.pd)}`;
        (p.serie || []).forEach((x, i) => { const dc = datosCorreo(x.correo); if (dc) partes.push(`<details class="dg-correo-ed dg-serie-ed"><summary>${esc(x.cuando)} · ${esc(dc.asunto)}</summary>${camposCorreo(dc, (k) => `${p.id}|serie.${i}.${k}`, x.cuando)}</details>`); });
        const dc = p.correo && datosCorreo(p.correo);
        if (dc) { const ck = (k) => `${p.id}|correo.${k}`;
          partes.push(`<div class="dg-correo-ed"><b>Correo</b>${campo(`${p.id}|asunto`, "Asunto", dc.asunto, false)}${campo(ck("preheader"), "Texto de vista previa (lo que se ve junto al asunto)", dc.preheader, false)}
            <label class="dg-f-l">Foto<select data-k="${ck("foto")}">${FOTOS_CORREO.concat(FOTOS_CORREO.some(([u]) => u === dc.foto) ? [] : [[dc.foto, "Foto actual"]]).map(([u, t]) => `<option value="${esc(u)}"${u === dc.foto ? " selected" : ""}>${esc(t)}</option>`).join("")}<option value="">Sin foto</option></select></label>
            ${campo(ck("titular"), "Título", dc.titular)}${campo(ck("cuerpo"), "Texto (un párrafo por bloque, separados por una línea en blanco; <b>negrita</b> permitido)", (dc.cuerpo || []).join("\n\n"))}
            ${campo(ck("boton"), "Texto del botón", dc.boton, false)}${campo(ck("pd"), "P.D. (opcional)", dc.pd)}</div>`); }
        else if (p.correo) partes.push(campo(`${p.id}|asunto`, "Asunto del correo", p.correo.asunto, false));
        return partes.length ? `${nd.refs.length > 1 ? `<h4 class="dg-sub">${esc(p.t)}</h4>` : ""}${partes.join("")}` : ""; }).join("");
      Pn.innerHTML = `<button class="fl-x" aria-label="Cerrar">${icon("cerrar", 16)}</button><div class="fl-pk">Editar textos · ${esc(FORMAS[nd.k])}</div><h3>${esc(nd.t)}</h3>
        <h4>Lo que dice la forma</h4>${campo("t", "Título", nd.t)}${campo("s", "Bajada", nd.s)}
        ${msjs ? `<h4>Mensajes</h4>${msjs}` : `<p class="dg-ps">Esta forma no tiene mensajes.</p>`}
        <p class="dg-ps">Los cambios se ven al tiro en el flujo, para todos. Los WhatsApp de verdad necesitan además que Meta apruebe la plantilla nueva.</p>
        <div class="dg-f-b"><button class="dg-g" data-guardar>Guardar</button><button data-cancelar>Cancelar</button><span class="dg-f-r"></span></div>`;
      Pn.querySelector(".fl-x").onclick = (ev) => { ev.stopPropagation(); seleccionar(null); };
      Pn.querySelector("[data-cancelar]").onclick = (ev) => { ev.stopPropagation(); panel(); };
      Pn.querySelectorAll("input,textarea,select").forEach((i) => i.addEventListener("keydown", (ev) => ev.stopPropagation()));
      Pn.querySelector("[data-guardar]").onclick = async (ev) => { ev.stopPropagation(); const b = ev.currentTarget, out = Pn.querySelector(".dg-f-r"); b.disabled = true; out.textContent = "Guardando…";
        const val = Object.fromEntries([...Pn.querySelectorAll("[data-k]")].map((i) => [i.dataset.k, i.value.trim()]));
        // Vista previa del correo mientras se edita no hace falta: al guardar se redibuja con el correo nuevo
        try {
          if (val.t !== nd.t || (val.s || "") !== (nd.s || "")) { const r = await opts.api(DOC_FLUJO(P.servicio)), doc = r.doc, D2 = doc?.datos || JSON.parse(JSON.stringify(D));
            const x = D2.NODOS.find((y) => y.id === nd.id); x.t = val.t; if (val.s) x.s = val.s; else delete x.s;
            const w = await opts.api(DOC_FLUJO(P.servicio), { method: "PUT", body: { datos: D2, version: doc?.version, titulo: "Flujo del lead", estado: "vigente" } }); if (w._status === 409 || w.error) throw new Error(w.error || "Alguien guardó justo antes: vuelve a intentarlo"); }
          const ks = Object.keys(val).filter((k) => k.includes("|"));
          if (ks.length) { const r = await opts.api(DOC_MSJ(P.servicio)), doc = r.doc, M2 = doc?.datos || { pasos: {} }; M2.pasos ||= {};
            for (const k of ks) { const [id, c] = k.split("|"), o = (M2.pasos[id] ||= {});
              if (c.startsWith("serie.")) { const [, i, cc] = c.split("."), so = ((o.serie ||= [])[+i] ||= {}); so[cc] = cc === "cuerpo" ? val[k].split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean) : val[k];
                if (cc === "foto") so.foto_alt = (FOTOS_CORREO.find(([u]) => u === val[k]) || [])[1] || ""; continue; }
              if (c.startsWith("correo.")) { const cc = c.slice(7), co = (o.correo ||= {}); co[cc] = cc === "cuerpo" ? val[k].split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean) : val[k];
                if (cc === "foto") co.foto_alt = (FOTOS_CORREO.find(([u]) => u === val[k]) || [])[1] || ""; }
              else if (c[0] === "v" && c !== "variantes") { (o.variantes ||= [])[+c.slice(1)] = val[k]; } else o[c] = val[k]; }
            const w = await opts.api(DOC_MSJ(P.servicio), { method: "PUT", body: { datos: M2, version: doc?.version, titulo: "Mensajes del flujo", estado: "vigente" } }); if (w._status === 409 || w.error) throw new Error(w.error || "Alguien guardó justo antes: vuelve a intentarlo"); }
          out.textContent = "Guardado"; refrescar();
        } catch (e) { out.textContent = e.message; b.disabled = false; } };
    };
    const seleccionar = (id, mover = false) => { est.sel = id; W.querySelectorAll(".dg-n").forEach((x) => x.classList.toggle("sel", x.dataset.n === id)); resaltar(id);
      if (!id) { Pn.hidden = true; return; } panel(); if (mover) enfocar(N[id]); };

    let arr = null;
    V.addEventListener("pointerdown", (ev) => { if (ev.target.closest(".dg-n,.dg-ad,button,input")) return; arr = { x: ev.clientX, y: ev.clientY, x0: est.x, y0: est.y, mov: false }; V.setPointerCapture(ev.pointerId); V.classList.add("mueve"); });
    V.addEventListener("pointermove", (ev) => { if (!arr) return; const s = escalaDeck(); est.x = arr.x0 + (ev.clientX - arr.x) / s; est.y = arr.y0 + (ev.clientY - arr.y) / s; arr.mov ||= Math.hypot(ev.clientX - arr.x, ev.clientY - arr.y) > 4; aplicar(false); });
    const soltar = () => { if (arr && !arr.mov && est.sel) seleccionar(null); arr = null; V.classList.remove("mueve"); }; V.addEventListener("pointerup", soltar); V.addEventListener("pointercancel", () => { arr = null; V.classList.remove("mueve"); });
    V.addEventListener("wheel", (ev) => { ev.preventDefault(); const s = escalaDeck(), r = V.getBoundingClientRect(), cx = (ev.clientX - r.left) / s, cy = (ev.clientY - r.top) / s;
      if (ev.ctrlKey || ev.metaKey) zoom(Math.exp(-ev.deltaY * 0.012), cx, cy); else { est.x -= ev.deltaX / s; est.y -= ev.deltaY / s; aplicar(false); } }, { passive: false });
    V.addEventListener("dblclick", (ev) => { if (ev.target.closest(".dg-n")) return; const s = escalaDeck(), r = V.getBoundingClientRect(); zoom(1.6, (ev.clientX - r.left) / s, (ev.clientY - r.top) / s); });
    ["touchstart", "touchend"].forEach((t) => sl.addEventListener(t, (ev) => ev.stopPropagation(), { passive: true }));
    V.addEventListener("keydown", (ev) => { if (ev.key === "+" || ev.key === "=") { zoom(1.25); ev.stopPropagation(); } if (ev.key === "-") { zoom(0.8); ev.stopPropagation(); } if (ev.key === "0") { todo(true); ev.stopPropagation(); } if (ev.key === "Escape") seleccionar(null); });
    W.addEventListener("click", (ev) => { const ad = ev.target.closest(".dg-ad"); if (ad) { ev.stopPropagation(); verAnuncio(+ad.dataset.ad); return; } const n2 = ev.target.closest(".dg-n"); if (!n2) return; ev.stopPropagation(); seleccionar(n2.dataset.n, false); });
    W.addEventListener("pointerover", (ev) => { if (est.sel) return; const n2 = ev.target.closest(".dg-n"); if (n2) resaltar(n2.dataset.n); });
    W.addEventListener("pointerout", (ev) => { if (est.sel) return; const n2 = ev.target.closest(".dg-n"); if (n2 && !n2.contains(ev.relatedTarget)) resaltar(null); });
    let mArr = false; const irMini = (ev) => { const r = MI.getBoundingClientRect(), s = r.width / 200; const wx = (ev.clientX - r.left) / s / MS, wy = (ev.clientY - r.top) / s / MS;
      est.x = V.clientWidth / 2 - wx * est.k; est.y = V.clientHeight / 2 - wy * est.k; aplicar(false); };
    MI.addEventListener("pointerdown", (ev) => { ev.stopPropagation(); mArr = true; MI.setPointerCapture(ev.pointerId); irMini(ev); });
    MI.addEventListener("pointermove", (ev) => mArr && irMini(ev)); MI.addEventListener("pointerup", () => (mArr = false));
    sl.querySelector(".fl-z").addEventListener("click", (ev) => { const b = ev.target.closest("[data-z]"); if (!b) return; ev.stopPropagation();
      if (b.dataset.z === "mas") zoom(1.3); if (b.dataset.z === "menos") zoom(1 / 1.3); if (b.dataset.z === "ajustar") todo(true); });
    sl.querySelector("[data-ley]").addEventListener("click", (ev) => { ev.stopPropagation(); est.ley = !est.ley; sl.querySelector(".fl-ley").hidden = !est.ley; ev.currentTarget.setAttribute("aria-expanded", est.ley); });
    sl.irA = (id) => seleccionar(id, true);   // para pruebas y enlaces
    // Página sola del flujo: al recargarse por un cambio, vuelve al mismo lugar y zoom
    let previo = null; try { previo = opts.recordar && JSON.parse(sessionStorage.getItem(opts.recordar) || "null"); } catch {}
    if (opts.vistaInicial) { aplicar(false); if (est.sel && N[est.sel]) seleccionar(est.sel, false); if (est.ley) { sl.querySelector(".fl-ley").hidden = false; sl.querySelector("[data-ley]").setAttribute("aria-expanded", true); } }
    else if (previo?.k) { Object.assign(est, previo); aplicar(false); } else inicio();
    let refrescar = () => {};
    // En vivo: cada 3 s mira si el documento del flujo cambió (versión) y, si cambió, se redibuja aquí mismo sin perder la vista
    if (opts.api) { let parado = false;
      const mirar = async (forzar) => { if (parado || !sl.isConnected) return;
        // 16-dic: sin diagrama propio, parte del vigente de Hovmand (con su producto); al editarlo se guarda como el de este servicio
        const F = await leerFlujo(opts.api, P), clave = F.clave;
        if (F.hay && (clave !== opts.clave || forzar)) { parado = true;
          const nuevo = slideDiagrama(P, { ...opts, datos: F.datos || opts.datos, mensajes: F.mensajes, version: F.version, clave, vistaInicial: esperando ? null : { x: est.x, y: est.y, k: est.k, sel: est.sel, ley: est.ley } });
          const t = document.createElement("div"); t.innerHTML = nuevo.html; const n = t.firstElementChild; sl.replaceWith(n); nuevo.wire(n);
          if (opts.clave != null) aviso2(n, "Flujo actualizado"); return; }
        sl.classList.remove("cargando"); setTimeout(mirar, 3000); };
      refrescar = () => mirar(true); mirar(); }
    return true;
  };
  return { html, wire };
}
