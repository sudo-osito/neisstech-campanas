// Presentaciones estilo slide (lienzo 1600×900 escalado): planificación de campaña e informes, para el equipo y para gerencia (enlace sin clave).
import * as m from "./motor.js";
import { esc, icon, fecha, $, $c, n, pct, x, aviso, hace } from "./ui.js";
import { medioURL, miniURL, topHooks, puntaje, verZonas, ubicacionesPlan } from "./v-planes.js";
import { slidesInforme } from "./v-informes.js";
import { simulado, zonasHTML, zonasDoble, medioHTML, conectarVideos, UBIC } from "./afiche.js";
import { logo } from "./logos-redes.js";
import { clasePieza, DIN, OTRA_PIEZA, sinPrefijo } from "./dinamicas.js";

const API = "https://neisstech-campanas-api.maxpino.workers.dev";
const FMT = { video: "Video", estatico: "Estático", carrusel: "Carrusel" };
// Edición en vivo (solo dentro del sistema): con «Editar textos» encendido, cada texto de la presentación se vuelve
// editable ahí mismo y se guarda en el plan al salir del campo. ruta = dónde vive en el plan (pz:<id> = la pieza).
let EDITA = false;
const ed = (ruta, v, html, { multi = false, ph = "Escribir…", tag = "div", cls = "" } = {}) => EDITA
  ? `<${tag} class="ed ${multi ? "multi" : ""} ${cls}" data-ed="${esc(ruta)}" ${multi ? "data-multi" : ""} data-ph="${esc(ph)}" contenteditable="plaintext-only" spellcheck="true">${esc(v || "")}</${tag}>` : html;
export function ponerEn(P, ruta, v) {
  const seg = ruta.split("."); let o = P;
  for (let k = 0; k < seg.length - 1; k++) { const s = seg[k], sig = seg[k + 1];
    if (s.startsWith("pz:")) { o = (P.piezas || []).find((x) => String(x.id) === s.slice(3)); if (!o) return; continue; }
    o = o[s] ??= /^\d+$/.test(sig) ? [] : {}; }
  o[seg.at(-1)] = v;
  const m2 = ruta.match(/^pz:([^.]+)\.meta\.textos_principales\.0$/); if (m2) { const p = P.piezas.find((x) => String(x.id) === m2[1]); if (p) p.caption = v; }   // el primer texto principal es el caption
}
// 16-dic (Max: "inspirada en el catálogo de señalización"): banda azul como la del catálogo, con la campaña, la sección y el número de página
const hdr = (t, r = "") => `<div class="hdr"><span class="hdr-l"><img src="logo.svg" alt="Neisstech"></span><span class="hdr-c">${esc(t)}</span><span class="r">${esc(r)}</span><i class="hdr-n"></i></div>`;

const otraCara = (html, t) => ({ html: html.replace(/^(\s*<div class="sl [^"]*">)/, `$1<button class="volver-cr" data-volver-cara>${icon("atras", 16)} ${t}</button>`),
  wire: (el, { ir }) => el.querySelector("[data-volver-cara]")?.addEventListener("click", (e) => { e.stopPropagation(); ir(); }) });
// ── Slides del plan ──
export function slidesPlan(doc, { M, api, editable = false } = {}) {
  EDITA = editable;
  const P = doc.datos, piezas = P.piezas || [];
  const out = [];
  out.push(portada(P, piezas, M));
  // Contexto: lo escribe una persona; los números de la campaña anterior del mismo servicio salen del sistema
  // 18-dic (Max): el contexto son 4 tarjetas ordenadas y las métricas van en su propia lámina (Refresh: campañas anteriores del
  // producto; Producto nuevo: el sistema completo). 18-dic (Max): tarjetas vacías = sin lámina de contexto; nunca vuelve el brief antiguo.
  const conTarjetas = EDITA || (P.contexto_cards || []).some((x) => String(x?.t || "").trim() || String(x?.d || "").trim());
  if (conTarjetas) out.push({ html: slideContexto4(P) });
  // 18-dic (Max): en Producto nuevo no hay lámina de métricas (no son relevantes); solo Refresh la muestra.
  const met = tipoPlan(P, M) === "refresh" ? (M ? metricasPlan(M, P) : P.metricas_prev || null) : null;
  if (met) out.push({ html: slideMetricas(P, met) });
  const destinos = [], hojas = [];
  const hoja = (titulo) => { const h = { html: slidePiezas(piezas, P, titulo, ADM, !hojas.length) }; hojas.push(h); return h; };
  const ADM = Object.fromEntries(Object.entries(M ? metricasAds(M, P) : P.metricas_ads || {}).filter(([k]) => !OTRA_PIEZA.has(k)));
  if (Number(P.tecnica?.presupuesto) > 0) out.push({ html: slideFicha(P, piezas) });
  if (piezas.length > 1) out.push(hoja("Resumen de creativos · apertura"));
  piezas.forEach((p, i) => { destinos.push(out.length); const t = slideTextos(p, i, piezas.length, P);
    // 30-dic (Max): los textos ya no son una lámina aparte ("así no tenemos tantas diapositivas"); se abren desde el creativo y se vuelve a él
    out.push({ pieza: p, ...slidePieza(p, i, piezas.length, P, !!t), ...(t ? { sub: { pieza: p, html: t.replace(/^(\s*<div class="sl [^"]*">)/, `$1<button class="volver-cr" data-al-creativo>${icon("atras", 16)} Volver al creativo</button>`),
      wire: (el, { ir }) => el.querySelector("[data-al-creativo]")?.addEventListener("click", (e) => { e.stopPropagation(); ir(); }) } } : {}) }); });

  // 30-dic (Max): el resumen va justo después del último creativo; recién ahí viene qué pasa con el lead: primero la landing y luego NeissCloser
  if (piezas.length) { const r = hoja("Resumen de creativos"); r.cierre = true; out.push(r); }
  // 30-dic: un destino web sin URL no se presenta (salía un celular vacío con "Falta la URL"); al editar sí aparece, para completarlo
  if (P.tecnica?.url || (P.tecnica?.destino && (EDITA || /whats/i.test(P.tecnica.destino)))) out.push(slideDestino(P, piezas, api));
  // 30-dic (Max): sin María. Los leads llegan a NeissCloser y los llaman los comerciales
  if (conLeads(P) && (piezas.length || EDITA)) out.push({ html: slideNC1(P, piezas), wire: (el, ctx) => el.querySelector("[data-textos]")?.addEventListener("click", (e) => { e.stopPropagation(); ctx.textos(); }),
    // 30-dic (Max): cómo atiende el comercial ya no es una lámina: se abre con un botón desde la de NeissCloser
    sub: otraCara(slideNC2(P), "Volver") });
  for (const h of hojas) h.wire = (sl, { ir, textos }) => { sl.querySelectorAll("[data-ir]").forEach((f) => (f.onclick = (e) => { if (e.target.closest("[contenteditable], details")) return; ir(destinos[+f.dataset.ir]); }));
    const b = sl.querySelector("[data-mapa]"); if (b) b.onclick = (e) => { e.stopPropagation(); textos(); }; };
  // 30-dic (Max): "Dinámicas", solo los creativos de esta campaña en una tabla simple
  if (hojas[0]) hojas[0].sub = slideDinamicas(piezas, P, ADM);
  // 17-dic (Max): desde cada pieza (y sus textos) un botón vuelve al resumen con todos los creativos
  const iResumen = out.indexOf(hojas[0]);
  if (iResumen >= 0) for (const sl of out) if (sl.pieza && typeof sl.html === "string") {
    sl.html = sl.html.replace(/^(\s*<div class="sl [^"]*">)/, `$1<button class="volver-cr" data-volver title="Volver al resumen de creativos">${icon("atras", 16)} Todos los creativos</button>`);
    const w0 = sl.wire; sl.wire = (el, ctx) => { el.querySelector("[data-volver]")?.addEventListener("click", (e) => { e.stopPropagation(); ctx.ir(iResumen); }); return w0?.(el, ctx); };
  }
  out.push(contraportada(P, piezas));
  out.forEach((sl, i) => { for (const x of [sl, sl.sub]) if (typeof x?.html === "string") x.html = x.html.replace('<i class="hdr-n"></i>', `<i class="hdr-n">${String(i + 1).padStart(2, "0")}</i>`); });
  // Clave estable de cada lámina, para las notas del presentador (no depende de la posición: las láminas cambian al editar).
  const vistas = {};
  for (const sl of out.flatMap((x) => x.sub ? [x, x.sub] : [x])) { const cls = (String(sl.html).match(/class="sl ([^"]+)"/)?.[1] || "lamina").replace(/\bcargando\b/, "").trim().replace(/\s+/g, "-") + (sl.cierre ? "-cierre" : "");
    const base = sl.pieza ? `${cls}:${sl.pieza.id}` : cls; vistas[base] = (vistas[base] || 0) + 1; sl.clave = vistas[base] > 1 ? `${base}#${vistas[base]}` : base;
    sl.textos = P.textos_deck?.[sl.clave] || null; }
  return out;
}
// Contexto (Mejora 2.0, 9-dic, Max: «más profesional, de revista»): antetítulo, titular, cuerpo a dos columnas con letra capital,
// cita destacada y un riel de datos clave. La cita y los datos se escriben en el editor (contexto_cita, contexto_datos); sin cita,
// se usa la primera frase. Los números de la campaña anterior, si existen, van al pie.
// 16-dic (Max): el contexto es un brief libre. Lo que escribe la persona sale tal cual, sin letra capital ni cita inventada:
// líneas con "- " o "• " son lista, "# " es un subtítulo, **así** va en negrita y una línea en blanco separa párrafos.
// La cita y los datos clave solo aparecen si se escriben; si no hay ninguno, el texto usa todo el ancho.
const negrita = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
export function briefHTML(t) {
  const out = []; let lista = null;
  for (const l0 of String(t || "").split("\n")) {
    const l = l0.trim(), li = /^[-•*]\s+(.*)$/.exec(l);
    if (li) { (lista ||= []).push(`<li>${negrita(li[1])}</li>`); continue; }
    if (lista) { out.push(`<ul>${lista.join("")}</ul>`); lista = null; }
    if (!l) continue;
    const h = /^#+\s+(.*)$/.exec(l); out.push(h ? `<h3>${negrita(h[1])}</h3>` : `<p>${negrita(l)}</p>`);
  }
  if (lista) out.push(`<ul>${lista.join("")}</ul>`);
  return out.join("");
}
// Tipo de presentación: Refresh (el producto ya tuvo campañas) o Producto nuevo
export const tipoPlan = (P, M) => P.tipo_plan || (M ? (M.campanas.some((c) => c.servicio === P.servicio && c.id !== P.tecnica?.meta_campana_id) ? "refresh" : "nuevo") : P.metricas_prev?.tipo || "nuevo");
// Métricas para la lámina: Refresh = todas las campañas anteriores del mismo producto; Producto nuevo = el sistema completo
// Métricas de marketing de los creativos que vienen de una campaña pasada (pieza.anuncio_id = anuncio de Meta)
export function metricasAds(M, P) {
  const ids = new Set((P.piezas || []).map((p) => p.anuncio_id).filter(Boolean)); if (!ids.size) return {};
  const out = {};
  for (const r of m.porAnuncio(M, { ...m.periodo("todo"), campanas: null, servicio: "" })) if (ids.has(r.a.id) && !OTRA_PIEZA.has(String(r.a.id)))
    out[r.a.id] = { nombre: r.a.nombre, campana: (r.campana?.nombre || "").replace(/\s*\|\s*Leads/i, ""), inversion: r.m.costo, leads: r.leads, cpl: r.cpl, reuniones: r.terminadas, cReunion: r.cTerminada, negocios: r.negocios, cNegocio: r.negocios ? r.m.costo / r.negocios : null };
  return out;
}
export function metricasPlan(M, P) {
  const tipo = tipoPlan(P, M), T = m.periodo("todo");
  let f, titulo, sub;
  if (tipo === "refresh") {
    const camps = M.campanas.filter((c) => c.servicio === P.servicio && c.id !== P.tecnica?.meta_campana_id);
    if (!camps.length) return null;
    f = { ...T, campanas: new Set(camps.map((c) => c.id)), servicio: "" }; titulo = camps.length === 1 ? "La campaña anterior" : `Las ${camps.length} campañas anteriores`;
    sub = camps.map((c) => c.nombre.replace(/\s*\|\s*Leads/i, "")).join(" · ");
  } else { f = { ...T, campanas: null, servicio: "" }; titulo = "El sistema completo hoy"; sub = "Todas las campañas de Neisstech en Meta, del anuncio a la venta"; }
  const r = m.negocio(M, f), et = Object.fromEntries(r.embudo.etapas.map((e) => [e.k, e.llegaron]));
  return { v: 2, tipo, titulo, sub, imp: r.meta.imp, cpm: r.meta.cpm, clics: r.meta.clics, lpv: r.meta.lpv, ctr: r.meta.ctr, programadas: et.programada, inversion: r.meta.costo, leads: r.leads, cpl: r.cpl, reuniones: et.terminada, cReunion: r.cTerminada, negocios: et.negocio, cNegocio: r.cNegocio,
    ganados: r.ganados, cpa: r.cpaReal, venta: r.venta, base: r.base.base, nBase: r.base.negocios, conversion: r.base.conversion, abierta: r.base.abierta, cierre: r.base.cierreCotizados,
    embudo: r.embudo.etapas.filter((e) => !e.side).map((e) => ({ t: e.t, n: e.llegaron })) };
}
function slideContexto4(P) {
  const cs = [0, 1, 2, 3].map((k) => P.contexto_cards?.[k] || {}), vis = EDITA ? cs : cs.filter((x) => String(x.t || "").trim() || String(x.d || "").trim());
  return `<div class="sl cx4">${hdr(P.titulo, "Contexto")}<div class="cx4-g"><div class="cx4-top">${ed("contexto_titulo", P.contexto_titulo, `<h2 class="st">${esc(P.contexto_titulo || "Contexto de campaña")}</h2>`, { tag: "h2", ph: "Contexto de campaña" })}
    ${EDITA || P.contexto_bajada ? ed("contexto_bajada", P.contexto_bajada, `<p class="cx4-baj">${esc(P.contexto_bajada || "")}</p>`, { tag: "p", multi: true, cls: "cx4-baj", ph: "Una descripción bajo el título" }) : ""}</div>
    <div class="cx4-cards n${vis.length}">${vis.map((x) => { const k = cs.indexOf(x); return `<div class="cx4-c"><span class="cx4-n">${String(k + 1).padStart(2, "0")}</span>
      ${ed(`contexto_cards.${k}.t`, x.t, `<b>${esc(x.t || "")}</b>`, { tag: "b", ph: "Título" })}${ed(`contexto_cards.${k}.d`, x.d, `<p>${esc(x.d || "")}</p>`, { tag: "p", multi: true, ph: "Descripción" })}</div>`; }).join("")}</div></div></div>`;
}
// 18-dic (Max): solo métricas de marketing (nada comercial: ganados, venta, cotizaciones ni base de negocio). El embudo parte en
// "Inicio de funnel" con los leads y sigue en 3 zonas: TOFU (agendan reunión), MOFU (asisten) y BOFU (pasan a negocio). Cada
// zona dice cuánto cuesta cada resultado y cuántos se caen (en rojo), con su color y su ícono.
const ICO_MT = {
  ini: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  tofu: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>',
  mofu: '<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  bofu: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
};
const svgMt = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO_MT[k]}</svg>`;
function slideMetricas(P, D) {
  const k = (t, v, s) => `<div class="mt-k"><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
  const prog = D.programadas ?? D.embudo?.find((e) => /programad/i.test(e.t))?.n ?? 0;
  // 18-dic (Max): agendan y asisten son la misma etapa (MOFU · Reunión). TOFU parte en la landing: visitas → leads (conversión).
  // Cada caída dice cuánto se gastó en los que se cayeron: caídas × costo por visita (landing) o × CPL (después del lead).
  const V = D.lpv || 0, L = D.leads, A = prog, H = D.reuniones, N = D.negocios, c0 = Math.max(1, V || L), h = (c) => 0.5 + 0.5 * Math.sqrt(Math.max(0, c) / c0);   // raíz: las visitas no aplastan al resto
  const cpv = V ? D.inversion / V : null, cpl = D.cpl || 0;
  const poly = (l, r) => { const a = ((1 - h(l)) / 2) * 100, b = ((1 - h(r)) / 2) * 100; return `clip-path:polygon(0 ${a}%, 100% ${b}%, 100% ${100 - b}%, 0 ${100 - a}%)`; };
  const caida = (de, a, t, costo) => `<span class="mf2-cae">▼ ${n(de - a)} ${t} · ${pct(de ? (de - a) / de : 0, 0)}</span><span class="mf2-tot">${$c(Math.max(0, de - a) * (costo || 0))}<em>gastado en los que se cayeron</em></span>`;
  const cu = (c, t) => `<span>${$(c ? D.inversion / c : null)} <em>${t}</em></span>`;
  const head = (z, zt, t, color) => `<div class="mf2-z" style="--c:${color}"><i>${svgMt(z)}</i><span>${zt}<small>${t}</small></span></div>`;
  const tofu = V ? `<div class="mf2-col dos">${head("ini", "TOFU", "Landing", "#1E3A8A")}<div class="mf2-s mf2-r" style="background:linear-gradient(90deg,#1E3A8A,#2F5BD3) !important;${poly(V, A)}"><div><b>${n(V)}</b><small>Visitan la landing</small></div><i class="mf2-fl">→</i><div><b>${n(L)}</b><small>Dejan sus datos · ${pct(L / V, 1)}</small></div></div>
      <div class="mf2-d2"><div class="mf2-d"><span class="mf2-ok">Inversión ${$c(D.inversion)}</span>${cu(V, "por visita")}</div><div class="mf2-d">${caida(V, L, "se van sin dejar datos", cpv)}${cu(L, "CPL")}</div></div></div>`
    : `<div class="mf2-col">${head("ini", "TOFU", "Inicio de funnel", "#1E3A8A")}<div class="mf2-s" style="--c:#1E3A8A;${poly(L, A)}"><b>${n(L)}</b><small>Leads</small></div>
      <div class="mf2-d"><span class="mf2-ok">Inversión ${$c(D.inversion)}</span>${cu(L, "CPL")}</div></div>`;
  const seg = `${tofu}
    <div class="mf2-col">${head("tofu", "MOFU", "Reunión", "#5B3FD9")}<div class="mf2-s" style="--c:#5B3FD9;${poly(A, N)}"><b>${n(A)}</b><small>Reuniones agendadas</small><small class="mf2-sub">${n(H)} asisten · ${pct(A ? H / A : null, 0)}</small></div>
      <div class="mf2-d">${caida(L, A, "no agendan", cpl)}${cu(A, "por reunión")}</div></div>
    <div class="mf2-col">${head("bofu", "BOFU", "Negocio", "#0E9F6E")}<div class="mf2-s" style="--c:#0E9F6E;${poly(N, N * 0.92)}"><b>${n(N)}</b><small>Pasan a negocio</small></div>
      <div class="mf2-d">${caida(A, N, "no avanzan", cpl)}${cu(N, "por negocio")}</div></div>`;
  return `<div class="sl mt mt2">${hdr(P.titulo, "Métricas")}<div class="mt-g"><div class="mt-top"><h2 class="st">Métricas <small>${D.tipo === "refresh" ? "Refresh" : "Producto nuevo"}</small></h2><p class="mt-sub"><b>${esc(D.titulo)}</b> · ${esc(D.sub)}</p></div>
    <div class="mt-kpis">${k("Inversión", $c(D.inversion), "con IVA")}${k("Impresiones", D.imp == null ? "—" : n(D.imp), D.cpm == null ? "" : `CPM ${$(D.cpm)}`)}${k("Clics", D.clics == null ? "—" : n(D.clics), D.ctr == null ? "" : `CTR ${pct(D.ctr, 2)}`)}${k("Leads", n(D.leads), `CPL ${$(D.cpl)}`)}</div>
    <div class="mf2 v3 ${V ? "con-landing" : ""}">${seg}</div></div></div>`;
}
function slideContexto(P, ctxNums) {
  const cita = (P.contexto_cita || "").trim(), datos = (P.contexto_datos || []).filter((x) => x.n || x.t);
  const dts = datos.length ? datos : EDITA ? [{}, {}, {}] : [], lado = !!(cita || datos.length || EDITA);
  const largo = String(P.contexto || "").length;
  return `<div class="sl cx ${lado ? "" : "solo"}">${hdr(P.titulo, "Contexto")}<div class="cx-g"><div class="cx-izq"><div class="cx-k">Contexto</div>${ed("contexto_titulo", P.contexto_titulo, `<h2>${esc(P.contexto_titulo || "Por qué esta campaña ahora")}</h2>`, { tag: "h2", ph: "Por qué esta campaña ahora" })}
      ${ed("contexto", P.contexto, `<div class="cx-txt ${largo > 900 ? "dos" : largo < 400 ? "corto" : ""}">${briefHTML(P.contexto)}</div>`, { multi: true, cls: "cx-txt", ph: "Escribe el brief como quieras. - para listas, # para subtítulos, **negrita**" })}
      ${ctxNums ? `<div class="cx-prev"><span>La campaña anterior · ${esc(ctxNums.nombre)}</span><div><b>${$c(ctxNums.costo)}</b><small>inversión</small></div><div><b>${n(ctxNums.leads)}</b><small>leads</small></div><div><b>${n(ctxNums.reuniones)}</b><small>reuniones</small></div><div><b>${n(ctxNums.ganados)}</b><small>ganados · ${$c(ctxNums.venta)}</small></div></div>` : ""}</div>
    ${lado ? `<aside class="cx-der">${cita || EDITA ? `<blockquote class="cx-cita">${ed("contexto_cita", P.contexto_cita, esc(cita), { ph: "Cita destacada (opcional)" })}</blockquote>` : ""}
      ${dts.length ? `<dl class="cx-datos">${dts.map((x, k) => `<div>${ed(`contexto_datos.${k}.n`, x.n, `<dt>${esc(x.n)}</dt>`, { tag: "dt", ph: "11" })}${ed(`contexto_datos.${k}.t`, x.t, `<dd>${esc(x.t)}</dd>`, { tag: "dd", ph: "Qué es ese número" })}</div>`).join("")}</dl>` : ""}</aside>` : ""}</div></div>`;
}
// Números de la campaña anterior del mismo servicio (en la vista pública se usan los guardados al enviar)
export function contextoPrevio(M, P) {
  const prev = P.servicio ? [...M.campanas].filter((c) => c.servicio === P.servicio && c.id !== P.tecnica?.meta_campana_id).sort((a, b) => (b.desde || "").localeCompare(a.desde || ""))[0] : null;
  if (!prev) return null; const r = m.negocio(M, { ...m.periodo("todo"), campanas: new Set([prev.id]), servicio: "" }, {});
  return { nombre: prev.nombre, desde: prev.desde, hasta: prev.hasta, costo: r.meta.costo, leads: r.leads, cpl: r.cpl, reuniones: r.embudo.etapas[3].llegaron, cReunion: r.cTerminada, negocios: r.embudo.etapas[4].llegaron, ganados: r.ganados, venta: r.venta };
}
const nombreServ = (M, P) => (M ? m.nombreServicio(M, P.servicio) : P.servicio_nombre || P.servicio);
// Medios de una pieza, ordenados 9:16 → 4:5 → resto, en el formato que entiende el marco simulado
const mediosDe = (p) => [...(p.medios || [])].sort((a, b) => ORDEN_R.indexOf(a.ratio) - ORDEN_R.indexOf(b.ratio)).map((md) => ({ tipo: md.tipo?.startsWith("video") ? "video" : "imagen", src: medioURL(md.clave), mini: miniURL(md.clave), ...(md.tipo?.startsWith("video") ? { poster: miniURL(md.clave) } : {}), w: md.w, h: md.h, ratio: md.ratio }));
const ORDEN_R = ["9:16", "4:5", "1:1", "16:9"];
const DONDE = { "9:16": ["ig-reels", "Reels y Stories"], "4:5": ["ig-feed", "Feed"], "1:1": ["ig-feed", "Feed"] };
const piezaVista = (p, P, md) => ({ anuncio: true, cuenta: "neisstech", medios: [md], texto: p.caption || "", titular: p.meta?.titulos?.[0] || topHooks(p)[0]?.texto || p.nombre || "", cta: "Más información" });

// Todas las piezas juntas en 9:16, con sus zonas de riesgo
// 16-dic (Max): "Resumen de creativos" (no "N piezas"), y bajo cada creativo sus datos de marketer: etapa del embudo, tipo de
// ángulo, formato, rol en la campaña y el ángulo (17-dic: sin "para", CPL objetivo ni medidas: más corto). Lo que no está escrito en el plan no se muestra.
function slidePiezas(piezas, P, titulo = "Resumen de creativos", ADM = {}, mapa = false) {
  const rev = (P.revisiones || []).at(-1), cierre = titulo !== "Las piezas";
  const fila = (k, v) => (v ? `<div class="rk-f"><dt>${k}</dt><dd>${esc(v)}</dd></div>` : "");
  return `<div class="sl hoja2 rk">${hdr(P.titulo, "Resumen de creativos")}<div class="bodyy"><div class="rk-cab"><h2 class="st">Resumen de creativos <small>${piezas.length === 1 ? "1 pieza" : `${piezas.length} piezas`}</small></h2>${mapa ? `<button class="rk-mapa" data-mapa>Dinámicas ${icon("flecha", 18)}</button>` : ""}</div>
    <div class="sheet" style="--n:${Math.min(piezas.length, 6)}">${piezas.map((p, i) => { const md = mediosDe(p).find((x) => x.ratio === "4:5") || mediosDe(p).find((x) => x.ratio === "9:16") || mediosDe(p)[0];
      const chips = [p.etapa, FMT[p.formato]].filter(Boolean);   // 18-dic (Max): el ángulo va una sola vez, el que se escribe abajo
      return `<figure data-ir="${i}" title="Ver la pieza"><div class="sh-m">${md ? `<img loading="lazy" src="${md.mini}" alt="" onerror="this.onerror=null;${"this.src='"}${md.tipo === "video" ? "" : md.src}${"'"}">${md.tipo === "video" ? `<span class="sh-play">${icon("play", 18)}</span>` : ""}` : `<div class="vacio">Pendiente</div>`}</div>
        <figcaption>${ed(`pz:${p.id}.nombre`, p.nombre, `<b>${esc(p.nombre || `Pieza ${i + 1}`)}</b>`, { tag: "b", ph: "Nombre" })}${chips.length || p.rol || EDITA ? `<div class="rk-chips">${chips.map((c, k) => `<span class="${k === 0 && p.etapa ? "on" : ""}">${esc(c)}</span>`).join("")}${EDITA || p.rol ? ed(`pz:${p.id}.rol`, p.rol, `<span class="rol">${esc(p.rol || "")}</span>`, { tag: "span", cls: "rol", ph: "Rol" }) : ""}</div>` : ""}
          <dl>${(() => { const c = clasePieza(p), d = DIN.get(c.din);   // 30-dic (Max): ángulo (3) + dinámica principal + subdinámica; se eligen en la pieza
            return `${EDITA && !c.ang ? `<div class="rk-f"><dt>Ángulo</dt>${ed(`pz:${p.id}.angulo`, p.angulo, "", { tag: "dd", multi: true, ph: "Ángulo" })}</div>` : c.ang || p.angulo ? `<div class="rk-f"><dt>Ángulo</dt><dd data-din>${esc(c.ang || p.angulo)}</dd></div>` : ""}${d ? `<div class="rk-f"><dt>Dinámica principal</dt><dd data-din>${d.principal}</dd></div><div class="rk-f"><dt>Subdinámica</dt><dd data-din>${d.nombre}</dd></div>` : ""}`; })()}${EDITA || String(p.contexto_card || "").trim() ? `<div class="rk-f rk-ctx"><dt>Contexto</dt>${ed(`pz:${p.id}.contexto_card`, p.contexto_card, `<dd>${esc(p.contexto_card || "")}</dd>`, { tag: "dd", multi: true, ph: "Escribe el contexto de este creativo" })}</div>` : ""}</dl>${(() => { const a = ADM[p.anuncio_id]; if (!a) return "";
          const f2 = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
          return `<details class="rk-met"><summary>Métricas en ${esc(a.campana || "la campaña pasada")}</summary><dl>${f2("Inversión", $c(a.inversion))}${f2("Leads", `${n(a.leads)} · CPL ${$(a.cpl)}`)}${f2("Reuniones hechas", `${n(a.reuniones)}${a.cReunion ? ` · ${$(a.cReunion)} c/u` : ""}`)}${f2("Pasaron a negocio", `${n(a.negocios)}${a.cNegocio ? ` · ${$(a.cNegocio)} c/u` : ""}`)}</dl></details>`; })()}</figcaption></figure>`; }).join("")}</div></div>
    ${rev && cierre ? `<div class="foot"><span></span><span>${rev.decision === "aprobado" ? "Aprobado" : "Cambios pedidos"} por ${esc(rev.por)} · ${fecha(rev.en.slice(0, 10), true)}</span></div>` : ""}</div>`;
}
// Dinámicas de la campaña: una fila por creativo. Los resultados aparecen solo si la campaña ya trajo algún lead.
function slideDinamicas(piezas, P, ADM) {
  const F = piezas.map((p, i) => { const c = clasePieza(p), d = DIN.get(c.din), md = mediosDe(p).find((x) => x.ratio === "4:5") || mediosDe(p)[0];
    return { p, md, nombre: sinPrefijo(p.nombre) || `Pieza ${i + 1}`, ang: c.ang || p.angulo, pr: d?.principal, sub: d?.nombre, a: ADM[p.anuncio_id] }; });
  const corrio = F.some((f) => f.a?.leads), v = (x) => esc(x || "—");
  const html = `<div class="sl dn">${hdr(P.titulo, "Dinámicas")}<div class="dn-g"><div class="rk-cab"><h2 class="st">Dinámicas</h2><button class="rk-mapa" data-al-resumen>${icon("atras", 18)} Volver a los creativos</button></div>
    <div class="dn-t"><table><thead><tr><th>Creativo</th><th>Ángulo</th><th>Dinámica principal</th><th>Subdinámica</th><th>Etapa</th>${corrio ? `<th class="n">Inversión</th><th class="n">Leads</th><th class="n">Costo por lead</th>` : ""}</tr></thead>
    <tbody>${F.map((f) => `<tr><td><div class="dn-p">${f.md ? `<img src="${f.md.mini}" alt="">` : "<i></i>"}<span><b>${esc(f.nombre)}</b><small>${esc(FMT[f.p.formato] || "")}</small></span></div></td><td>${v(f.ang)}</td><td>${v(f.pr)}</td><td><b>${v(f.sub)}</b></td><td>${v(f.p.etapa)}</td>${corrio ? `<td class="n">${f.a ? $(f.a.inversion) : "—"}</td><td class="n">${f.a ? n(f.a.leads) : "—"}</td><td class="n">${f.a?.leads ? $(f.a.cpl) : "—"}</td>` : ""}</tr>`).join("")}</tbody></table></div></div></div>`;
  return { html, wire: (el, { ir }) => el.querySelector("[data-al-resumen]").addEventListener("click", (e) => { e.stopPropagation(); ir(); }) };
}
// Portada y contraportada de revista (Mejora 2.0, 9-dic, Max: «una imagen portada completa de revista»). La foto va a sangre en
// toda la lámina (la portada elegida en el plan; si no hay, el primer creativo), con cabecera arriba, titular grande, bajada con
// el objetivo y las llamadas de portada al pie. La contraportada repite la foto (sin espejar: tiene equipos y a veces texto reales) con el nombre y el lanzamiento a la derecha.
const fotoPortada = (P, piezas) => P.portada?.clave ? { tipo: P.portada.tipo, src: medioURL(P.portada.clave), mini: miniURL(P.portada.clave) } : (() => { const t = piezas.flatMap((p) => mediosDe(p)); return t.find((x) => x.tipo !== "video" && x.ratio === "4:5") || t.find((x) => x.tipo !== "video") || t[0]; })();
const fotoHTML = (md) => md ? `<img src="${md.tipo === "video" ? md.mini : md.src}" alt="">` : "";
function contraportada(P, piezas) {
  const partes = String(P.titulo || "").split(/\s*\|\s*/).filter(Boolean);
  return { html: `<div class="sl cov3 contra${P.portada?.propia ? " propia" : ""}"><div class="c3-foto">${fotoHTML(fotoPortada(P, piezas))}</div>
    <div class="c3-masth"><img src="logo.svg" alt="Neisstech"><span>Planificación de campaña</span></div>
    <div class="c3-mid"><div class="c3-k">${esc(partes.slice(1).join(" · "))}</div><h1 class="${(partes[0] || "").length > 14 ? "largo" : ""}"><span>${esc(partes[0] || "")}</span></h1>${P.lanzamiento ? `<p>Lanzamiento · ${fecha(P.lanzamiento, true)}</p>` : ""}</div></div>` };
}
// 17-dic (Max): "las portadas no deberían verse así de complicadas"; la contraportada "está perfecta literalmente".
// La portada es la misma: logo con "Planificación de campaña", la cápsula, el título sobre la banda y el lanzamiento.
function portada(P, piezas) { return contraportada(P, piezas); }

// La pieza (Mejora 2.0, 9-dic, Max): solo el creativo y sus resoluciones, sin interfaz de la red. El único interruptor es la
// zona de riesgo: la regla única de Meta para 9:16 desde marzo de 2026 (Reels y Stories de IG y FB): 14 % arriba, 35 % abajo y
// 6 % a cada costado. Fuera del área segura el creativo se oscurece con un rayado fino; el área segura lleva marcas de esquina
// y las cotas en el margen. En 4:5 (Feed) la interfaz va fuera del creativo: no hay zona.
const ZR = { arriba: 14, abajo: 35, lado: 6 };
const zonaRiesgo = () => `<div class="zr" aria-hidden="true">
    <div class="zr-b zr-t"><span><b>${ZR.arriba} %</b> perfil y cámara</span></div><div class="zr-b zr-d"><span><b>${ZR.abajo} %</b> texto, botón y perfil del anuncio</span></div>
    <div class="zr-b zr-l"></div><div class="zr-b zr-r"></div>
    <div class="zr-s"><i></i><i></i><i></i><i></i><em>Área segura</em></div></div>`;
function slidePieza(p, i, total, P, conTextos) {
  const med = mediosDe(p);
  const est = { v: 0, zona: false };   // 9-dic (Max): la zona de riesgo parte apagada
  const html = `<div class="sl pz5"><div class="pz-esc"></div><aside class="pz-lado">
      <div class="pz-k">Pieza ${i + 1} de ${total} · ${FMT[p.formato] || ""}</div><h2>${esc(p.nombre || `Pieza ${i + 1}`)}</h2>
      ${(() => { const c = clasePieza(p), d = DIN.get(c.din); return c.ang || d ? `<dl class="pz-din">${[["Ángulo", c.ang], ["Dinámica principal", d?.principal], ["Subdinámica", d?.nombre]].filter(([, v]) => v).map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""; })()}
      <div class="pz-ctl"></div>
      ${conTextos ? `<button class="pz-tx" data-textos>${p.formato === "video" ? "Ver guion y textos" : "Ver textos"} ${icon("flecha", 18)}</button>` : ""}
      ${p.estrategia || EDITA ? `<div class="pz-estr"><span>Estrategia</span>${ed(`pz:${p.id}.estrategia`, p.estrategia, `<p>${esc(p.estrategia)}</p>`, { tag: "p", multi: true, ph: "La estrategia de la pieza" })}</div>` : ""}</aside></div>`;
  const wire = (sl, ctx) => {
    sl.querySelector("[data-textos]")?.addEventListener("click", (e) => { e.stopPropagation(); ctx.textos(); });
    const ctl = sl.querySelector(".pz-ctl"), esc2 = sl.querySelector(".pz-esc");
    if (!med.length) { esc2.innerHTML = `<div class="vacio">Creativo pendiente</div>`; return; }
    const pinta = () => {
      const md = med[est.v], vertical = md.ratio === "9:16", ar = vertical ? "9/16" : md.ratio === "4:5" ? "4/5" : (md.w && md.h ? `${md.w}/${md.h}` : "1/1");
      const grupo = (t, cuerpo) => `<div class="pz-g"><span>${t}</span>${cuerpo}</div>`;
      ctl.innerHTML = grupo("Resolución", `<div class="pz-seg">${med.map((x, k) => `<button data-v="${k}" class="${k === est.v ? "on" : ""}"><b>${esc(x.ratio)}</b><small>${x.w ? `${x.w}×${x.h}` : ""}</small></button>`).join("")}</div>`)
        + `<div class="pz-sw"><button data-t="zona" class="${est.zona && vertical ? "on" : ""}" ${vertical ? "" : "disabled"}><i></i>Zona de riesgo</button>
           <small class="pz-nota">${vertical ? `Meta tapa el ${ZR.arriba} % de arriba, el ${ZR.abajo} % de abajo y el ${ZR.lado} % de cada costado en Reels y Stories.` : "En el Feed (4:5) la interfaz va fuera del creativo: no hay zona de riesgo."}</small></div>`;
      esc2.innerHTML = `<div class="pc-tel ${vertical ? "v" : "c"} ${est.zona && vertical ? "" : "sinzonas"}"><div class="af-tel"><div class="af-full" style="aspect-ratio:${ar}">${medioHTML(md)}${vertical ? zonaRiesgo() : ""}</div></div></div>`;
      conectarVideos(esc2);
      ctl.querySelectorAll("[data-v]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); est.v = +b.dataset.v; pinta(); }));
      ctl.querySelectorAll("[data-t]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); est.zona = !est.zona; pinta(); }));
    };
    pinta();
  };
  return { html, wire };
}

// A dónde llega la gente: la landing real (o el formulario instantáneo, o WhatsApp), cargada sin medir nada.
// El HTML lo trae el Worker (/destino) con un guardia que apaga el píxel, las visitas y el envío del formulario;
// el iframe va aislado (sin allow-same-origin): la página no puede leer nada del sistema.
const UTM = (P, p) => `utm_source=meta&utm_medium=paid_social&utm_campaign=${encodeURIComponent(P.tecnica?.nombre_meta || P.titulo || "")}&utm_content=${encodeURIComponent(p?.nombre || "")}`;
function slideDestino(P, piezas, api) {
  const T = P.tecnica || {}, tipo = T.destino || "Landing (sitio web)", url = T.url || "";
  const est = { disp: "cel" };
  const html = `<div class="sl destino2"><div class="dt-bar"><div class="dt-t"><span>Destino</span><b>${esc(tipo)}</b></div>
      ${url ? `<a class="dt-url" href="${esc(url)}" target="_blank" rel="noopener" title="Abrir la página real (esta sí cuenta la visita)">${esc(url.replace(/^https?:\/\//, ""))} ↗</a>` : ""}<div class="pc-fila dst-ctl"></div></div>
    <div class="dst-esc"></div></div>`;
  const wire = async (sl) => {
    const ctl = sl.querySelector(".dst-ctl"), esc2 = sl.querySelector(".dst-esc");
    const esForm = /formulario/i.test(tipo), esWa = /whatsapp/i.test(tipo);
    if (esForm) {
      const ad = piezas.find((p) => p.meta?.ad_id)?.meta?.ad_id;
      esc2.innerHTML = iphoneHTML(`<div class="dst-cel-in"><div class="pv-carga">Cargando el formulario de Meta…</div></div>`);
      const caja = esc2.querySelector(".dst-cel-in");
      if (!ad || !api) { caja.innerHTML = `<div class="pv-carga">El formulario se ve cuando la campaña tiene anuncios en Meta</div>`; return; }
      try { const f = await api(`/formulario/${ad}`); caja.innerHTML = formularioHTML(f); }
      catch (e) { caja.innerHTML = `<div class="pv-carga">${esc(e.message)}</div>`; }
      return;
    }
    if (!api && url) { esc2.innerHTML = `<div class="dst-cel"><div class="pv-carga">La vista de la página se ve dentro del sistema.<br><br><a href="${esc(url)}" target="_blank" rel="noopener">Abrir la página</a></div></div>`; return; }
    if (esWa || !url) { esc2.innerHTML = `<div class="dst-cel"><div class="pv-carga">${esWa ? "El anuncio abre un chat de WhatsApp con Neisstech" : "Falta la URL de destino en Técnica"}</div></div>`; return; }
    let html2 = null;
    const pinta = () => {
      ctl.innerHTML = [["cel", "Celular"], ["pc", "Escritorio"]].map(([k, t]) => `<button data-d="${k}" class="${est.disp === k ? "on" : ""}">${t}</button>`).join("");
      ctl.querySelectorAll("[data-d]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); est.disp = b.dataset.d; pinta(); }));
      esc2.innerHTML = est.disp === "cel" ? iphoneHTML() : macHTML(url);
      if (html2) esc2.querySelector("iframe").srcdoc = sinBarra(html2); else esc2.querySelector("iframe").srcdoc = `<p style="font:16px system-ui;color:#888;padding:24px">Cargando la página…</p>`;
      encajarWeb(esc2);
    };
    pinta();
    try { const sep = url.includes("?") ? "&" : "?"; const r = await api(`/destino?u=${encodeURIComponent(url + sep + UTM(P, piezas[0]))}`); html2 = r.html; const f = esc2.querySelector("iframe"); if (f) f.srcdoc = sinBarra(html2); }
    catch (e) { esc2.querySelector("iframe").srcdoc = `<p style="font:16px system-ui;color:#c00;padding:24px">${esc(e.message)}</p>`; }
  };
  return { html, wire };
}
// 16-dic (Max): el celular es el iPhone de la app ARM (marco negro con anillos de aluminio, botones, Dynamic Island, barra de estado
// e indicador de inicio) y el escritorio es un MacBook Pro con Safari (pantalla con muesca, barra de Safari y base de aluminio).
const ICO_SENAL = `<svg viewBox="0 0 18 12"><g fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></g></svg>`;
const ICO_WIFI = `<svg viewBox="0 0 16 12"><path fill="currentColor" d="M8 2.2c2.3 0 4.4.9 6 2.4l1.1-1.2A10.3 10.3 0 0 0 8 .6 10.3 10.3 0 0 0 .9 3.4L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.3c1.4 0 2.7.5 3.7 1.4l1.1-1.2A7 7 0 0 0 8 3.9a7 7 0 0 0-4.8 1.8l1.1 1.2c1-.9 2.3-1.4 3.7-1.4Zm0 3.3c.6 0 1.1.2 1.5.5L8 11 6.5 9.3c.4-.3.9-.5 1.5-.5Z"/></svg>`;
// 16-dic (Max): sin barra de scroll dentro del equipo, y la página escalada justo al ancho y alto de la pantalla (se puede recorrer entera)
const sinBarra = (h) => `<style>html{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none;width:0;height:0}</style>` + h;
function encajarWeb(raiz) {
  const f = raiz.querySelector(".ip-web iframe, .mb-web iframe"); if (!f) return;
  const ancho = f.closest(".mb-web") ? 1440 : 390;
  const ajusta = () => { const c = f.parentElement; if (!c.clientWidth) return; const k = c.clientWidth / ancho; f.style.width = ancho + "px"; f.style.height = c.clientHeight / k + "px"; f.style.transform = `scale(${k})`; };
  ajusta(); requestAnimationFrame(ajusta); new ResizeObserver(ajusta).observe(f.parentElement);
}
const iphoneHTML = (dentro = `<iframe sandbox="allow-scripts allow-forms" title="Landing"></iframe>`) => `<div class="ip"><i class="ip-b ip-acc"></i><i class="ip-b ip-sube"></i><i class="ip-b ip-baja"></i><i class="ip-b ip-lado"></i><i class="ip-b ip-cam"></i>
  <div class="ip-pant"><div class="ip-isla"></div><div class="ip-est"><span>9:41</span><span>${ICO_SENAL}${ICO_WIFI}<i class="ip-bat"></i></span></div><div class="ip-web">${dentro}</div><div class="ip-inicio"></div></div></div>`;
const macHTML = (url) => `<div class="mb"><div class="mb-tapa"><div class="mb-pant"><i class="mb-muesca"></i>
  <div class="mb-menu"><span><svg viewBox="0 0 14 17"><path fill="currentColor" d="M11.6 9c0-2 1.7-3 1.8-3.1a3.9 3.9 0 0 0-3-1.6c-1.3-.1-2.5.8-3.2.8-.6 0-1.6-.7-2.7-.7A4 4 0 0 0 1.2 6.4c-1.4 2.5-.4 6.1 1 8.1.7 1 1.5 2 2.5 2s1.4-.6 2.6-.6 1.5.6 2.6.6 1.7-1 2.4-2a8 8 0 0 0 1.1-2.2A3.4 3.4 0 0 1 11.6 9ZM9.5 3A3.4 3.4 0 0 0 10.3.5 3.5 3.5 0 0 0 8 1.7a3.2 3.2 0 0 0-.8 2.4A2.9 2.9 0 0 0 9.5 3Z"/></svg><b>Safari</b>Archivo<i>Edición</i><i>Visualización</i><i>Historial</i></span><span>${ICO_WIFI}<i class="mb-bat"></i>Mié 9:41</span></div>
  <div class="mb-saf"><span class="mb-sem"><i></i><i></i><i></i></span><span class="mb-nav"><b>‹</b><b>›</b></span><span class="mb-url"><svg viewBox="0 0 12 14"><path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1.5" y="6" width="9" height="7" rx="1.6" fill="currentColor"/></svg>${esc(url.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</span><span class="mb-acc"><i></i><i></i></span></div>
  <div class="mb-web"><iframe sandbox="allow-scripts allow-forms" title="Landing"></iframe></div></div></div><div class="mb-base"><i></i></div></div>`;
function formularioHTML(f) {
  const q = f.preguntas || [];
  return `<div class="lf"><div class="lf-top"><b>${esc(f.nombre || "Formulario")}</b></div>
    ${f.intro ? `<div class="lf-intro"><b>${esc(f.intro.titulo || "")}</b><p>${esc(f.intro.texto || "")}</p></div>` : ""}
    <div class="lf-q">${q.map((x) => `<label><span>${esc(x.label)}</span>${x.opciones?.length ? `<select disabled>${x.opciones.map((o) => `<option>${esc(o)}</option>`).join("")}</select>` : `<input disabled placeholder="${esc(x.tipo === "EMAIL" ? "correo@empresa.cl" : x.tipo === "PHONE" ? "+56 9 …" : "")}">`}</label>`).join("")}</div>
    ${f.gracias ? `<div class="lf-ty"><b>${esc(f.gracias.titulo || "")}</b><p>${esc(f.gracias.texto || "")}</p></div>` : ""}</div>`;
}

// ── NeissCloser (30-dic, Max): "quitar TODO lo de María… los leads llegan al NeissCaller, donde los comerciales se encargan de
// atenderlos y llamarlos". Dos láminas iguales para todas las campañas que traen leads: por dónde pasa el lead y cómo lo atiende el
// comercial. Las pantallas (img/nc) son las reales de la app, con datos neutros; las reglas salen de app-crm/docs/CARTAS.md.
// Las campañas de tienda no la muestran (la persona compra, no hay a quién llamar) ni las que van directo a su vendedor.
const conLeads = (P) => { const d = String(P.tecnica?.destino || ""); return P.sin_flujo !== true && !/tienda|producto en|ya lo atiende/i.test(d); };
const EQUIPO_NC = [["ceci", "Ceci"], ["bastian", "Bastián"], ["felix", "Félix"], ["cesar", "César"]];
const flechaNC = `<i class="nc-fl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></i>`;
const icoNC = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICO_NC = { reunion: '<rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 11 7-4v10l-7-4z"/>', visita: '<path d="M12 22s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12Z"/><circle cx="12" cy="10" r="2.6"/>', cotiza: '<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v6h5M9 13h6M9 17h6"/>', wa: '<path d="M21 12a9 9 0 0 1-13.3 7.9L3 21l1.2-4.5A9 9 0 1 1 21 12Z"/>' };
function slideNC1(P, piezas) {
  const dest = String(P.tecnica?.destino || "Landing (sitio web)"), form = /formulario/i.test(dest), web = /landing|p[aá]gina|sitio/i.test(dest), wa = /whats/i.test(dest);
  const host = String(P.tecnica?.url || "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const fotos = piezas.map((p) => mediosDe(p).find((x) => x.ratio === "4:5") || mediosDe(p)[0]).filter(Boolean).slice(0, 3);
  const campos = ["Nombre", "Empresa", "Teléfono", "Correo"].map((t) => `<span>${t}</span>`).join("");
  const datos = wa && !web ? `<div class="nc-wa">${icoNC(ICO_NC.wa)}</div>` : `<div class="nc-form">${host && !form ? `<em>${esc(host)}</em>` : ""}${campos}<b>Enviar</b></div>`;
  const paso = (k, t, d, vista) => `<div class="nc-p" style="--i:${k}"><div class="nc-v">${vista}</div><div class="nc-t"><i>${k + 1}</i><b>${t}</b></div><p>${d}</p></div>`;
  return `<div class="sl nc nc-a">${hdr(P.titulo, "NeissCloser")}<div class="nc-g"><div class="nc-cab"><h2 class="nc-h">Cada lead llega a NeissCloser y lo llama un comercial</h2><button class="nc-mas" data-textos>Cómo atiende cada lead ${icon("flecha", 18)}</button></div>
    <div class="nc-row">${paso(0, "Ve el anuncio", "En Instagram o Facebook.", `<div class="nc-fotos n${fotos.length}">${fotos.map((m2) => `<img src="${m2.mini}" alt="">`).join("") || icon("play", 40)}</div>`)}${flechaNC}
      ${paso(1, wa && !web ? "Escribe por WhatsApp" : "Deja sus datos", form ? "En el formulario, sin salir de la red." : wa && web ? "En la página, o escribe por WhatsApp." : wa ? "El chat se abre desde el anuncio." : "En la página de la campaña.", datos)}${flechaNC}
      ${paso(2, "Entra a NeissCloser", "Con su campaña, el anuncio que vio y lo que busca.", `<div class="nc-app"><img src="img/nc/app.png" alt=""><strong>NeissCloser</strong><span>Banco de leads</span><u>Lead nuevo</u></div>`)}${flechaNC}
      ${paso(3, "Lo llama un comercial", "Cada lead se asigna a una persona del equipo.", `<div class="nc-eq">${EQUIPO_NC.map(([a, t]) => `<figure><img src="img/nc/${a}.webp" alt=""><figcaption>${t}</figcaption></figure>`).join("")}</div>`)}</div>
    <div class="nc-sale"><span>De la llamada sale</span>${[["reunion", "Reunión online", "#056CF2"], ["visita", "Visita técnica", "#0B7285"], ["cotiza", "Cotización", "#6741D9"]].map(([k, t, c]) => `<div style="background:${c}">${icoNC(ICO_NC[k])}<b>${t}</b></div>`).join("")}</div></div></div>`;
}
function slideNC2(P) {
  const tel = (img, k, t, d) => `<div class="nc-tel" style="--i:${k}"><div class="nc-t"><i>${k + 1}</i><b>${t}</b></div><p>${d}</p><div class="nc-ip">${iphoneHTML(`<img src="img/nc/${img}.webp" alt="">`)}</div></div>`;
  const intentos = [["El primer día", "Cuando recibe el lead"], ["2 horas después", ""], ["2 días hábiles después", ""], ["3 días hábiles después", ""], ["6 días después", "Último intento y se cierra"]];
  return `<div class="sl nc nc-b">${hdr(P.titulo, "NeissCloser")}<div class="nc-g2"><div class="nc-izq"><h2 class="nc-h">Así atiende el comercial cada lead</h2>
      <div class="nc-k">Si no contesta, lo intenta 5 veces</div><ol class="nc-int">${intentos.map(([t, d], k) => `<li style="--i:${k}"><i>${k + 1}</i><div><b>${t}</b>${d ? `<span>${d}</span>` : ""}</div></li>`).join("")}</ol>
      <p class="nc-pie">Cada intento lleva llamada, WhatsApp y correo.</p></div>
    ${tel("llamar", 0, "Lo llama", "Desde su celular, con los datos a la vista.")}${tel("resultado", 1, "Marca cómo le fue", "Agenda ahí mismo la reunión o la visita.")}${tel("aviso", 2, "Le escribe", "WhatsApp listo para enviar. El correo sale solo.")}</div></div>`;
}

// 30-dic (Max): "una diapositiva con algunas configuraciones necesarias a mencionar: edad, regiones, ubicaciones, budget, si es ABO o CBO, si
// envía a landing… una mini presentación de la campaña, súper corto". Sale sola de Publicación (P.tecnica) y solo si ya hay presupuesto.
const UBI_TXT = { reels: "Reels", stories: "Stories", feed: "Feed" };
function slideFicha(P, piezas) {
  const t = P.tecnica || {}, geo = String(t.geo || "Chile"), monto = Number(t.presupuesto), plata = (v) => "$" + Math.round(v).toLocaleString("es-CL");
  const [, e1, e2] = /(\d{2})\s*(?:a|-|–)\s*(\d{2})/.exec(geo) || [, t.edad_min || "18", "65"];
  const zona = geo.replace(/\([^)]*\)/g, "").replace(/,?\s*\d{2}\s*(?:a|-|–)\s*\d{2}\s*años/i, "").trim().replace(/[,·]$/, ""), donde = /^chile$/i.test(zona) ? "Todo Chile" : zona;
  const tipo = t.tipo_presupuesto || (/\b(ABO|CBO)\b/.exec(t.conjuntos || "") || [])[1] || "";
  const ub = ubicacionesPlan(P), red = (pre, k, n2) => { const l = ["feed", "stories", "reels"].filter((x) => ub.includes(`${pre}-${x}`)).map((x) => UBI_TXT[x]); return l.length ? `<div class="fc-red">${logo(k, 34)}<div><b>${n2}</b><span>${l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l.at(-1) : l[0]}</span></div></div>` : ""; };
  const otras = [["tt", "tiktok", "TikTok"], ["yt-shorts", "youtube", "YouTube Shorts"], ["li-feed", "linkedin", "LinkedIn"]].filter(([k]) => ub.includes(k)).map(([, k, n2]) => `<div class="fc-red">${logo(k, 34)}<div><b>${n2}</b></div></div>`).join("");
  const cuenta = (f2, uno, mas) => { const c = piezas.filter((p) => p.formato === f2).length; return c ? `${c} ${c === 1 ? uno : mas}` : ""; };
  const mezcla = [cuenta("video", "video", "videos"), cuenta("estatico", "estático", "estáticos"), cuenta("carrusel", "carrusel", "carruseles")].filter(Boolean).join(" y ");
  const d = String(t.destino || ""), host = String(t.url || "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), tienda = /tienda|producto en/i.test(d), form = /formulario/i.test(d), wa = /whats/i.test(d) && !/p[aá]gina|landing/i.test(d);
  const pasos = [["Ve el anuncio", mezcla], ...(tienda ? [["Entra al producto", "En neisstech.com"], ["Compra online", "Paga ahí mismo"]]
    : form ? [["Deja sus datos", "En un formulario de Meta, sin salir de la red"], ["Lo llama un comercial", "El lead llega a NeissCloser"]]
    : wa ? [["Escribe por WhatsApp", "Desde el anuncio"], ["Le responde un comercial", ""]]
    : [["Entra a la landing", /neisstech/i.test(host) ? "En neisstech.com" : "La página de la campaña"], ["Deja sus datos", "En el formulario de la página"], ["Lo llama un comercial", "El lead llega a NeissCloser"]])];
  const card = (k, v, x2 = "", cls = "") => `<div class="fc-c ${cls}"><span class="fc-k">${k}</span>${v}${x2 ? `<p>${x2}</p>` : ""}</div>`;
  return `<div class="sl nc fc">${hdr(P.titulo, "La campaña")}<div class="fc-g"><h2 class="nc-h">La campaña en una mirada</h2>
    <div class="fc-row"><div class="fc-plata"><span class="fc-k">Presupuesto</span><strong>${plata(monto)}</strong><b>diarios</b><em>Unos ${plata(monto * 30)} al mes, más IVA</em>
        ${tipo ? `<div class="fc-abo"><u>${esc(tipo)}</u><p>${tipo === "CBO" ? "El presupuesto se fija en la campaña y Meta lo reparte" : "El presupuesto se fija en el conjunto de anuncios"}</p></div>` : ""}</div>
      <div class="fc-cs">${card("Edad", `<b class="fc-v">${e1} a ${e2} años</b>`, "Hombres y mujeres")}${card("Región", `<b class="fc-v">${esc(donde)}</b>`, String(t.advantage) === "true" ? "Público abierto: Meta busca a quién le interesa" : "")}
        ${card("Dónde aparece", `<div class="fc-reds">${red("ig", "instagram", "Instagram")}${red("fb", "facebook", "Facebook")}${otras}</div>`)}${card("Objetivo", `<b class="fc-v">${tienda ? "Ventas" : esc(t.objetivo_meta || "Clientes potenciales")}</b>`, tienda ? "Meta optimiza por compras" : wa ? "Meta optimiza por conversaciones" : "Meta optimiza por personas que dejan sus datos")}</div></div>
    <div class="fc-paso" style="--n:${pasos.length}">${pasos.map(([a2, b2], k) => `<div style="--i:${k}"><i>${k + 1}</i><div><b>${a2}</b>${b2 ? `<span>${b2}</span>` : ""}</div></div>`).join("")}</div></div></div>`;
}

// Textos que corre la pieza (5/5/5 de Meta) y el guion, si es video
// Texto escrito como copy: cada frase en su línea, respetando los saltos que escribió la persona.
const frases = (t) => String(t || "").split(/\n\s*\n/).map((bl) => bl.split(/\n/).flatMap((l) => l.split(/(?<=[.!?…])\s+(?=[¿¡"“A-ZÁÉÍÓÚÑ0-9])/)).map((x) => x.trim()).filter(Boolean)).filter((bl) => bl.length);
const copyHTML = (t) => frases(t).map((bl) => `<div class="cp-bl">${bl.map((f) => `<p>${esc(f)}</p>`).join("")}</div>`).join("");
// 14-dic (Max): cada formato con su estructura. Video = estructura narrativa en tres partes (gancho, desarrollo y CTA,
// escrita como copy) y solo el gancho escogido, sin los otros ponderados. Estático = sus textos en la estructura de la pieza
// (eyebrow, título, bajada y botón), editables; nunca un guion. A la derecha, los textos de Meta con su largo contra el
// máximo visible y la publicación armada como se ve en el Feed.
const MAX_META = { textos_principales: 125, titulos: 40, descripciones: 30 };
const largo = (v, max) => { const n = [...String(v || "")].length; return `<i class="tx-n ${n > max ? "pasa" : ""}" title="Caracteres visibles antes de ver más: ${max}">${n}/${max}</i>`; };
const corta = (t, max) => { const a = [...String(t || "").replace(/\s+/g, " ").trim()]; return a.length > max ? `${esc(a.slice(0, max).join("").trimEnd())}… <span>más</span>` : esc(a.join("")); };
function slideTextos(p, i, total, P) {
  const t = p.meta || {}, cuerpos = t.textos_principales?.length ? t.textos_principales : p.caption ? [p.caption] : [], tit = t.titulos || [], des = t.descripciones || [];
  const esVideo = p.formato === "video" || (p.formato === "carrusel" && (p.medios || []).some((m) => m.tipo?.startsWith("video"))), r = `pz:${p.id}`;
  const N = p.narrativa || {}, gancho = N.gancho || topHooks(p)[0]?.texto || "";
  const EN = [["Eyebrow", "en_eyebrow", "e"], ["Título", "en_titulo", "t"], ["Bajada", "en_bajada", "b"], ["Botón", "en_cta", "c"]];
  const enPieza = EN.filter(([, k]) => EDITA || String(p[k] || "").trim());
  if (!EDITA && !cuerpos.length && !gancho && !(esVideo && (N.desarrollo || p.guion)) && !enPieza.length) return null;
  const parte = (k, rotulo, sub, v, ph) => (EDITA || String(v || "").trim()) ? `<div class="nr nr-${k}"><div class="tx4-k">${rotulo}<small>${sub}</small></div>${ed(`${r}.narrativa.${k}`, v, `<div class="cp">${copyHTML(v)}</div>`, { multi: true, cls: "cp-ed", ph })}</div>` : "";
  const izq = esVideo
    ? `<div class="tx4-h">Estructura narrativa</div><div class="nr-g">
        ${parte("gancho", "Gancho", "los primeros segundos", gancho, "Lo que detiene el scroll")}
        ${parte("desarrollo", "Desarrollo", "problema, consecuencia y solución", N.desarrollo || (N.gancho ? "" : p.guion), "Problema, consecuencia y solución")}
        ${parte("cta", "CTA", "lo que tiene que hacer", N.cta, "La acción")}</div>`
    : `<div class="tx4-h">Textos de la pieza</div>${enPieza.length ? `<div class="enp">${enPieza.map(([n2, k, c]) => `<div class="enp-${c}"><span>${n2}</span>${ed(`${r}.${k}`, p[k], `<p>${esc(p[k])}</p>`, { tag: "p", multi: k === "en_bajada", ph: n2 })}</div>`).join("")}</div>` : `<p class="tx-falta">Faltan los textos de la pieza.</p>`}`;
  const lista = (k, arr) => `<ol class="tx4-ol">${(EDITA && !arr.length ? [""] : arr).map((c, j) => `<li>${ed(`${r}.meta.${k}.${j}`, c, `<span>${esc(c)}</span>`, { tag: "span", ph: k === "titulos" ? "Titular" : "Descripción" })}${largo(c, MAX_META[k])}</li>`).join("")}</ol>`;
  const cu = EDITA && !cuerpos.length ? [""] : cuerpos;
  // La publicación como se ve en el Feed: el texto principal se corta en 125 caracteres, el creativo en 4:5 y abajo el titular, la descripción y el botón.
  const md = mediosDe(p), m45 = md.find((x) => x.ratio === "4:5") || md[0];
  const post = (c, k) => `<div class="tx-post" data-car="tp${i}-${k}" ${k ? "hidden" : ""}>
      <div class="tp-h"><img src="isotipo.svg" alt=""><div><b>Neisstech</b><small>Publicidad</small></div></div>
      <p class="tp-t">${corta(c, MAX_META.textos_principales)}</p>
      <div class="tp-m">${m45 ? `<img src="${esc(m45.tipo === "video" ? m45.poster : m45.mini || m45.src)}" alt="">` : ""}</div>
      <div class="tp-pie"><div><small>neisstech.com</small><b>${esc(tit[Math.min(k, tit.length - 1)] || "")}</b><span>${esc(des[Math.min(k, des.length - 1)] || "")}</span></div><em>Más información</em></div></div>`;
  return `<div class="sl tx4 tx5">${hdr(P.titulo, `Pieza ${i + 1} de ${total} · textos`)}
    <div class="tx4-top col"><h2>${esc(p.nombre || "")}</h2>${p.cargo || p.area ? `<div class="tx-para">Para <b>${esc([p.cargo, p.area].filter(Boolean).join(" · "))}</b></div>` : ""}</div>
    <div class="tx4-g">
      <section class="tx4-c">${izq}</section>
      <section class="tx4-c meta"><div class="tx4-h">Textos del anuncio en Meta</div>
        ${cu.length ? `<div class="tx4-k">Texto principal${cu.length > 1 ? `<span class="tx-vs">${cu.map((_, k) => `<button data-go="tp${i}-${k}" class="${k ? "" : "on"}" aria-label="Versión ${k + 1}">${k + 1}</button>`).join("")}</span>` : ""}</div><div class="tx-cu tx4-tp">${cu.map((c, k) => `<div data-car="tp${i}-${k}" ${k ? "hidden" : ""}>${ed(`${r}.meta.textos_principales.${k}`, c, `<div class="cp">${copyHTML(c)}</div>`, { multi: true, cls: "cp-ed", ph: "Texto principal" })}<div class="tx-pie">${largo(c, MAX_META.textos_principales)}<span>${[...String(c || "")].length > MAX_META.textos_principales ? "pasa los 125 caracteres: hay que acortarlo" : "dentro de los 125 caracteres"}</span></div></div>`).join("")}</div>` : ""}
        <div class="tx4-2">${tit.length || EDITA ? `<div><div class="tx4-k">Titulares</div>${lista("titulos", tit)}</div>` : ""}${des.length || EDITA ? `<div><div class="tx4-k">Descripciones</div>${lista("descripciones", des)}</div>` : ""}</div></section>
      <aside class="tx-postw">${cu.map(post).join("")}</aside>
    </div></div>`;
}

// ── Motor del deck ──
// 18-dic (Max): "Editar textos" sirve para TODO texto de la presentación, aunque sea un título fijo del sistema. Los textos que
// no vienen del plan (títulos, rótulos, etiquetas) se cambian por lámina: P.textos_deck[clave de la lámina][texto original] = texto nuevo.
// Se aplican al mostrar la lámina (también en la vista de gerencia). Los que vienen del plan se editan en su campo, como siempre.
const NO_TX = "[data-ed], button, a, input, textarea, select, iframe, svg, video, script, style, .hdr-n, .sl.fl, .ip, .mb, .m3-c, .dst-ctl, .dn, .pz-din, [data-din]";
const norm = (t) => String(t || "").replace(/\s+/g, " ").trim();
function textosLibres(raiz, cambios, editar) {
  if (!raiz) return [];
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), nodos = [];
  while (w.nextNode()) { const n = w.currentNode, t = norm(n.nodeValue); if (t && !n.parentElement.closest(NO_TX)) nodos.push(n); }
  const marcados = [];
  for (const n of nodos) {
    const orig = norm(n.nodeValue), nuevo = cambios?.[orig];
    if (nuevo != null) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), nuevo);
    if (!editar) continue;
    const pa = n.parentElement, solo = [...pa.childNodes].every((c) => c === n || (c.nodeType === 3 && !c.nodeValue.trim()));
    let el = pa; if (!solo) { el = document.createElement("span"); n.replaceWith(el); el.append(n); }
    el.dataset.orig = orig; el.dataset.tx = ""; el.classList.add("tx-libre"); el.contentEditable = "plaintext-only"; el.spellcheck = true; marcados.push(el);
  }
  return marcados;
}
export function abrirDeck(slides0, { titulo = "", inline = null, extra = "", alCambiar, alCerrar, alBoton, alEditar, alTexto, editando = () => false } = {}) {
  let i = 0, slides = slides0, sub = false;   // sub: se está viendo la otra cara de la lámina (los textos del creativo)
  const cara = () => (sub ? slides[i].sub : slides[i]);
  const d = document.createElement("div"); d.className = "deck" + (inline ? " inline" : "");
  d.innerHTML = `<div class="stagew"><div class="slide"></div></div><div class="bar">${inline ? "" : `<button class="btn sm" data-a="cerrar">${icon("cerrar", 14)} Cerrar</button>`}<button class="btn sm ic" data-a="prev" aria-label="Anterior">${icon("atras", 14)}</button><span class="pos"></span><button class="btn sm ic" data-a="next" aria-label="Siguiente">${icon("flecha", 14)}</button>
    <div class="dots">${slides.map((_, k) => `<button data-k="${k}" aria-label="Slide ${k + 1}"></button>`).join("")}</div><button class="btn sm" data-a="zonas" hidden>${icon("zonas", 14)} Formatos y zonas</button>${extra}<button class="btn sm ic" data-a="full" aria-label="Pantalla completa">${icon("presentar", 14)}</button></div>`;
  (inline || document.body).append(d);
  const st = d.querySelector(".stagew"), sl = d.querySelector(".slide");
  const escala = () => { const r = st.getBoundingClientRect(); const s = Math.min((r.width - 32) / 1600, (r.height - 32) / 900); sl.style.transform = `translate(-50%, -50%) scale(${Math.max(0.1, s)})`; };
  const ir = (k = i, s = false) => { i = Math.max(0, Math.min(slides.length - 1, k)); sub = s && !!slides[i].sub; sl.innerHTML = cara().html; d.querySelector(".pos").textContent = `${i + 1} / ${slides.length}`;
    d.querySelectorAll(".dots button").forEach((b, j) => b.classList.toggle("on", j === i)); d.querySelector('[data-a="zonas"]').hidden = !slides[i].pieza;
    sl.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => { sl.querySelectorAll("[data-car]").forEach((e) => { e.hidden = e.dataset.car !== b.dataset.go; if (e.tagName === "VIDEO") e.pause(); }); sl.querySelectorAll("[data-go]").forEach((x2) => x2.classList.toggle("on", x2 === b)); }));
    d.querySelector('[data-a="zonas"]').hidden = true;
    cara().wire?.(sl.firstElementChild, { ir, textos: () => ir(i, true) });
    const raizI = sl.firstElementChild, slI = cara(), edit = !!alTexto && editando();
    const libres = textosLibres(raizI, slI.textos, edit);
    if (slI.textos && !edit) setTimeout(() => { if (sl.firstElementChild === raizI) textosLibres(raizI, slI.textos, false); }, 900);   // lo que la lámina dibuja después
    for (const e of libres) { const v0 = norm(e.textContent);
      e.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); e.blur(); } if (ev.key === "Escape") { e.textContent = v0; e.blur(); } ev.stopPropagation(); });
      e.addEventListener("click", (ev) => { ev.stopPropagation(); ev.preventDefault(); });
      e.addEventListener("blur", () => { const v = norm(e.textContent); if (v !== v0) alTexto(slI.clave, e.dataset.orig, v, e); }); }
    sl.querySelectorAll("[data-ed]").forEach((e) => { const v0 = e.innerText.trim();
      e.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !e.hasAttribute("data-multi")) { ev.preventDefault(); e.blur(); } if (ev.key === "Escape") { e.innerText = v0; e.blur(); } ev.stopPropagation(); });
      e.addEventListener("blur", () => { const v = e.innerText.replace(/\u00a0/g, " ").replace(/\n{3,}/g, "\n\n").trim(); if (v !== v0) alEditar?.(e.dataset.ed, v, e); }); });
    alCambiar?.(i, cara()); };
  const k = (e) => { if (e.target.closest("input,textarea,[contenteditable]")) return; if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); ir(i + 1); } if (["ArrowLeft", "PageUp"].includes(e.key)) ir(i - 1); if (e.key === "Escape" && sub) return ir(); if (e.key === "Escape" && !inline && !document.querySelector(".modal")) cerrar(); };
  const cerrar = () => { d.remove(); document.removeEventListener("keydown", k); window.removeEventListener("resize", escala); alCerrar?.(); };
  d.querySelector(".bar").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.k) ir(+b.dataset.k); if (b.dataset.a === "prev") ir(i - 1); if (b.dataset.a === "next") ir(i + 1); if (b.dataset.a === "cerrar") cerrar();
    if (b.dataset.a === "zonas") verZonas(slides[i].pieza);
    if (b.dataset.a && !["prev", "next", "cerrar", "zonas", "full"].includes(b.dataset.a)) alBoton?.(b.dataset.a, b);
 if (b.dataset.a === "full") (document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen?.()); });
  st.addEventListener("click", (e) => { if (e.target === st) ir(i + 1); });   // solo el fondo avanza: los controles dentro de la slide no
  let x0 = null; st.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true }); st.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) ir(i + (dx < 0 ? 1 : -1)); x0 = null; });
  document.addEventListener("keydown", k); window.addEventListener("resize", escala); new ResizeObserver(escala).observe(st);
  ir(0); escala();
  // Cambia las slides sin moverse (al editar): si cambia la cantidad, rehace los puntos
  const rehacer = (nuevas, pintar = true) => { const n0 = slides.length, clave = slides[i]?.clave; slides = nuevas; const mia = clave ? nuevas.findIndex((x) => x.clave === clave) : -1; if (mia >= 0) i = mia; /* al editar aparecen láminas vacías: se sigue en la misma */ if (nuevas.length !== n0) d.querySelector(".dots").innerHTML = slides.map((_, k2) => `<button data-k="${k2}" aria-label="Slide ${k2 + 1}"></button>`).join(""); if (pintar) ir(Math.min(i, slides.length - 1), sub); else d.querySelector(".pos").textContent = `${i + 1} / ${slides.length}`; };
  return { ir, cerrar, rehacer, el: d, actual: () => i, enTextos: () => sub };
}
// Presentación del plan dentro del sistema. Con guardar (el del editor) se pueden corregir los textos en vivo,
// por ejemplo mientras gerencia comenta: se guarda al salir de cada campo, en el mismo plan.
export function deckPlan(doc, { M, api, guardar, alCerrar } = {}) {
  let edita = false, notas = null;
  const hacer = () => slidesPlan(doc, { M, api, editable: edita });
  const boton = () => `<button class="btn sm ${edita ? "on" : ""}" data-a="editar">${icon("editar", 14)} ${edita ? "Listo" : "Editar textos"}</button><span class="ed-est"></span>`;
  const btnNotas = () => { const n2 = Object.values(doc.datos.notas_presentacion || {}).filter((t) => String(t).trim()).length; return `<button class="btn sm ${notas ? "on" : ""}" data-a="notas">${icon("coment", 14)} Notas${n2 ? ` <span class="nt-n">${n2}</span>` : ""}</button>`; };
  const dk = abrirDeck(hacer(), { titulo: doc.datos.titulo, alCerrar, extra: guardar ? `<span class="nt-w">${btnNotas()}</span><span class="ed-w">${boton()}</span>` : "",
    alCambiar: () => notas?.pintar(),
    alBoton: (a) => { if (a === "notas") { notas ? notas.cerrar() : (notas = panelNotas()); dk.el.querySelector(".nt-w").innerHTML = btnNotas(); return; }
      if (a !== "editar") return; edita = !edita; dk.el.classList.toggle("editando", edita); dk.el.querySelector(".ed-w").innerHTML = boton(); dk.rehacer(hacer()); },
    editando: () => edita,
    alTexto: async (clave, orig, v) => { const td = (doc.datos.textos_deck ||= {}), m = (td[clave] ||= {});
      if (!v || v === orig) delete m[orig]; else m[orig] = v; if (!Object.keys(m).length) delete td[clave];
      const est = dk.el.querySelector(".ed-est"); est.textContent = "Guardando…"; est.className = "ed-est";
      const ok = await guardar(); est.textContent = ok === false ? "No se guardó" : "Guardado"; est.className = "ed-est " + (ok === false ? "mal" : "ok"); dk.rehacer(hacer(), false); },
    alEditar: async (ruta, v) => { ponerEn(doc.datos, ruta, v); const est = dk.el.querySelector(".ed-est"); est.textContent = "Guardando…"; est.className = "ed-est";
      const ok = await guardar(); est.textContent = ok === false ? "No se guardó" : "Guardado"; est.className = "ed-est " + (ok === false ? "mal" : "ok"); dk.rehacer(hacer(), false); } });
  // Notas del presentador (9-dic, Max): una por lámina, para escribir mientras presenta y recibe feedback. Se guardan solas en
  // el plan (notas_presentacion, por la clave de la lámina) y gerencia no las ve (el Worker las saca de la vista pública).
  function panelNotas() {
    const pn = document.createElement("aside"); pn.className = "nt-p"; dk.el.append(pn); dk.el.classList.add("con-notas");
    let espera = null, clave = null;
    const N = () => (doc.datos.notas_presentacion ||= {});
    const nombreDe = (el) => (el?.querySelector(".mp-k, h2, h1, .hdr .r")?.textContent || "").trim().slice(0, 60);
    const guardarYa = async () => { clearTimeout(espera); espera = null; const e = pn.querySelector(".nt-est"); if (e) { e.textContent = "Guardando…"; e.className = "nt-est"; }
      const ok = await guardar(); if (e) { e.textContent = ok === false ? "No se guardó" : "Guardado"; e.className = "nt-est " + (ok === false ? "mal" : "ok"); } dk.el.querySelector(".nt-w").innerHTML = btnNotas(); };
    const pintar = () => {
      if (espera) guardarYa();
      const sl = hacer().flatMap((x, n) => [{ ...x, n }, ...(x.sub ? [{ ...x.sub, n, textosDe: true }] : [])]), i = dk.actual(), yo = sl.findIndex((x) => x.n === i && !!x.textosDe === dk.enTextos()); clave = sl[yo]?.clave; const actual = dk.el.querySelector(".slide .sl");
      const otras = sl.map((x, k) => [k, x]).filter(([k, x]) => k !== yo && String(N()[x.clave] || "").trim());
      pn.innerHTML = `<div class="nt-h"><b>Notas</b><span>Lámina ${i + 1}${nombreDe(actual) ? " · " + esc(nombreDe(actual)) : ""}</span><button class="nt-x" aria-label="Cerrar notas">${icon("cerrar", 14)}</button></div>
        <textarea class="nt-t" placeholder="Lo que dicen, lo que hay que cambiar, lo que quedó pendiente…">${esc(N()[clave] || "")}</textarea><div class="nt-est"></div>
        ${otras.length ? `<div class="nt-o"><div class="nt-ok">Otras láminas con notas</div>${otras.map(([k, x]) => `<button data-ir-nota="${x.n}" ${x.textosDe ? "data-tx-nota" : ""}><b>${x.n + 1}</b><span>${esc(String(N()[x.clave]).trim().split("\n")[0].slice(0, 90))}</span></button>`).join("")}</div>` : ""}`;
      const t = pn.querySelector(".nt-t");
      t.addEventListener("keydown", (e) => e.stopPropagation());
      t.addEventListener("input", () => { N()[clave] = t.value; clearTimeout(espera); pn.querySelector(".nt-est").textContent = "Escribiendo…"; espera = setTimeout(guardarYa, 900); });
      t.addEventListener("blur", () => { if (espera) guardarYa(); });
      pn.querySelector(".nt-x").onclick = () => cerrar();
      pn.querySelectorAll("[data-ir-nota]").forEach((b) => (b.onclick = () => dk.ir(+b.dataset.irNota, b.hasAttribute("data-tx-nota"))));
    };
    const cerrar = () => { if (espera) guardarYa(); pn.remove(); dk.el.classList.remove("con-notas"); notas = null; dk.el.querySelector(".nt-w").innerHTML = btnNotas(); };
    pintar(); setTimeout(() => pn.querySelector(".nt-t")?.focus(), 50);
    return { pintar, cerrar };
  }
  return dk;
}

// ── Vista pública de gerencia (#/p/<token>) ──
export async function publica(app, token) {
  app.innerHTML = `<div class="arranque"><img src="logo.svg" alt=""></div>`;
  let d; try { const r = await fetch(`${API}/p/${encodeURIComponent(token)}`); d = await r.json(); if (!r.ok) throw new Error(d.error || "No disponible"); }
  catch (e) { app.innerHTML = `<div class="login"><div class="lcard"><img src="logo.svg" alt="Neisstech"><h1>Enlace no disponible</h1><p>${esc(e.message)}. Pide uno nuevo al equipo de marketing.</p></div></div>`; return; }
  const doc = d.doc, esPlan = d.tipo === "plan"; let coms = d.comentarios;
  const slides = esPlan ? slidesPlan(doc, {}) : slidesInforme(doc);
  document.title = `${doc.titulo} · Neisstech`;
  const nombre = () => localStorage.getItem("nt-mk-nombre") || "";
  app.innerHTML = `<div class="pub"><div class="pubtop"><img src="logo.svg" alt="Neisstech"><span class="t">${esc(doc.titulo)}</span>${esPlan ? `<span class="pill ${doc.estado === "aprobado" || doc.estado === "campana" ? "ok" : doc.estado === "cambios" ? "warn" : "blue"}" id="est">${{ aprobado: "Aprobado", campana: "Aprobado", cambios: "Con cambios pedidos" }[doc.estado] || "Para revisión"}</span>` : ""}
    <button class="btn" id="vcom">${icon("coment", 16)} Comentarios <span id="ncom">${coms.length || ""}</span></button>${esPlan ? `<button class="btn" id="cambios">Pedir cambios</button><button class="btn ok" id="aprobar">${icon("check", 16)} Aprobar</button>` : ""}</div><div id="dk" style="display:grid;min-height:0"></div></div>`;
  const deck = abrirDeck(slides, { inline: app.querySelector("#dk") });
  deck.el.style.borderRadius = "0"; deck.el.style.minHeight = "calc(100vh - 62px)";
  const pedirNombre = (t) => { const v = prompt(t, nombre()); if (v?.trim()) localStorage.setItem("nt-mk-nombre", v.trim()); return v?.trim() || ""; };
  const panel = () => { document.querySelector(".pubside")?.remove(); const s = slides[deck.actual()]; const pid = s.pieza?.id || "";
    const p = document.createElement("div"); p.className = "pubside";
    const lista = () => coms.map((c) => `<div class="com ${c.resuelto ? "res" : ""}"><div class="hd2"><b>${esc(c.por)}</b>${c.pieza ? `<span>· ${esc(doc.datos.piezas?.find((x) => x.id === c.pieza)?.nombre || "pieza")}</span>` : ""}<span style="margin-left:auto">${hace(c.en)}</span></div><p>${esc(c.texto)}</p></div>`).join("") || `<p class="muted small">Sin comentarios todavía.</p>`;
    p.innerHTML = `<div class="hd"><h3>Comentarios</h3><button class="btn ghost ic" style="margin-left:auto" data-x>${icon("cerrar")}</button></div><div class="lst">${lista()}</div>
      <div class="ft"><div class="fl"><textarea id="tc" rows="3" placeholder="${s.pieza ? `Comentario sobre la pieza ${esc(s.pieza.nombre || "")}` : "Comentario general"}"></textarea></div><button class="btn pri" id="env">Enviar comentario</button></div>`;
    document.body.append(p); p.querySelector("[data-x]").onclick = () => p.remove();
    p.querySelector("#env").onclick = async () => { const t = p.querySelector("#tc").value.trim(); if (!t) return; const nm = nombre() || pedirNombre("Tu nombre, para firmar el comentario"); if (!nm) return;
      const r = await fetch(`${API}/p/${token}/comentar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nombre: nm, texto: t, pieza: pid }) }); const j = await r.json();
      if (!r.ok) return aviso(j.error || "No se pudo enviar", true); coms.push(j.comentario); p.querySelector(".lst").innerHTML = lista(); p.querySelector("#tc").value = ""; app.querySelector("#ncom").textContent = coms.length; aviso("Comentario enviado al equipo"); }; };
  app.querySelector("#vcom").onclick = panel;
  const decidir = async (decision) => { const nm = nombre() || pedirNombre("Tu nombre, para registrar la decisión"); if (!nm) return;
    const nota = prompt(decision === "aprobado" ? "¿Algún comentario con la aprobación? (opcional)" : "¿Qué cambios pides?", "") ?? null; if (nota === null) return;
    if (decision === "cambios" && !nota.trim()) return aviso("Cuéntanos qué cambiar", true);
    const r = await fetch(`${API}/p/${token}/decision`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nombre: nm, decision, nota }) }); const j = await r.json();
    if (!r.ok) return aviso(j.error || "No se pudo registrar", true); const e = app.querySelector("#est"); e.className = "pill " + (decision === "aprobado" ? "ok" : "warn"); e.textContent = decision === "aprobado" ? "Aprobado" : "Con cambios pedidos"; aviso(decision === "aprobado" ? "Aprobado. El equipo ya lo ve." : "Cambios pedidos. El equipo ya lo ve."); };
  app.querySelector("#aprobar")?.addEventListener("click", () => decidir("aprobado")); app.querySelector("#cambios")?.addEventListener("click", () => decidir("cambios"));
}
