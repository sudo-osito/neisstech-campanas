// Sistema Orgánico · 5 secciones: Resumen, Mensajes, Publicaciones, Análisis y Cuentas.
// Un solo filtro de red arriba en todas las vistas. Mensajes es una bandeja de 3 paneles (lista · conversación · contexto).
import * as o from "./org-motor.js";
import * as m from "./motor.js";
import { logo } from "./logos-redes.js";
import { vistaPrevia, ubicacionesOrganico } from "./afiche.js";
import { abrirPanel } from "./panel.js";
import { esc, n, pct, dec, fecha, fechaHora, hace, icon, tabla, conectarTablas, conectarTips, kpi, aviso, modal, delta, descargar, csv } from "./ui.js";

export const OF = { red: "" };
const conectadas = () => o.REDES.filter((r) => !r.sinConectar).map((r) => r.k);
const redesSel = () => (OF.red ? [OF.red] : conectadas());
const tipoT = (t) => o.TIPOS[t] || t || "—";
const corto = (s, k = 90) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > k ? t.slice(0, k - 1) + "…" : t; };
const mini = (p, cls = "") => (p?.miniatura ? `<img class="${cls}" src="${esc(p.miniatura)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ph ${cls}'}))">` : `<span class="ph ${cls}"></span>`);
const redTag = (k) => { const r = o.red(k); return `<span class="rtag">${logo(k, 14)}${esc(r.t)}</span>`; };
const avatar = (c) => `<span class="av" style="--rc:${o.red(c.red).c}">${inicial(c)}<span class="avr">${logo(c.red, 12)}</span></span>`;
const espera = (h) => (h == null ? "" : h < 1 ? "menos de 1 h" : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} días`);
const horas = (h) => (h == null ? "—" : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} d`);
const sinDato = (t = "—") => `<span class="sd" title="La red todavía no entrega este dato. Ver Cuentas.">${t}</span>`;
const fl = (S) => m.periodo(S.fil.per);
const vistas = (p) => (p.m?.vistas == null ? "—" : (p.datos?.vistas_aprox ? "≈" : "") + n(p.m.vistas));
// Hora corta para la lista: minutos u horas si es de hoy, días si es de esta semana, si no la fecha.
const cuando = (x) => { const h = (Date.now() - new Date(x.en)) / 36e5; return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 24 ? `${Math.round(h)} h` : h < 24 * 7 ? `${Math.round(h / 24)} d` : fecha(x.f, x.f.slice(0, 4) !== new Date().toISOString().slice(0, 4)); };
const autorDe = (c) => c.autor || `Usuario de ${o.red(c.red).t}`;
const inicial = (c) => esc((c.autor || "?").replace(/^@/, "")[0].toUpperCase());

// ── Barra superior: red + período ─────────────────────────────────────────────
function barra(S, { periodo = true, extra = "" } = {}) {
  const P = [["todo", "Todo el historial"], ["7d", "Últimos 7 días"], ["30d", "Últimos 30 días"], ["90d", "Últimos 90 días"], ["sem", "Esta semana"], ["sem-1", "Semana pasada"], ["mes", "Este mes"], ["mes-1", "Mes pasado"]];
  const custom = /_/.test(S.fil.per);
  const per = periodo ? `<select class="ctl" id="f-per" aria-label="Período">${P.map(([k, t]) => `<option value="${k}" ${S.fil.per === k ? "selected" : ""}>${t}</option>`).join("")}<option value="custom" ${custom ? "selected" : ""}>Rango…</option></select>
    ${custom ? `<input class="ctl" type="date" id="f-d" value="${S.fil.per.split("_")[0]}"><input class="ctl" type="date" id="f-h" value="${S.fil.per.split("_")[1]}">` : ""}` : "";
  const r = OF.red ? o.red(OF.red) : null;
  const chips = `<details class="kmenu redsel"><summary class="ctl" aria-label="Red">${r ? `${logo(r.k, 15)} ${r.t}` : "Todas las redes"} ${icon("bajar", 14)}</summary><div class="kpop">
    <button data-red="" class="${OF.red ? "" : "on"}">Todas las redes</button>${o.REDES.map((x) => `<button data-red="${x.k}" class="${OF.red === x.k ? "on" : ""}">${logo(x.k, 15)} ${x.t}</button>`).join("")}</div></details>`;
  return chips + extra + per;
}
// Menús de 3 puntos (y el de red): se cierran al hacer clic afuera o con Escape.
document.addEventListener("click", (e) => { for (const d of document.querySelectorAll("details.kmenu[open]")) if (!d.contains(e.target) || e.target.closest(".kpop button, .kpop a")) d.open = false; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") for (const d of document.querySelectorAll("details.kmenu[open]")) d.open = false; });
function conectarBarra(tl, render) { tl.querySelectorAll("[data-red]").forEach((b) => (b.onclick = () => { OF.red = b.dataset.red; render(); })); }

// ── Gráficos ─────────────────────────────────────────────────────────────────
function barrasLinea(serie, { alto = 200, tB = "Publicaciones", tL = "Interacciones" } = {}) {
  if (!serie.length) return `<div class="empty">Sin publicaciones en el período.</div>`;
  const W = 1000, H = alto, pl = 40, pr = 44, pt = 14, pb = 26, iw = W - pl - pr, ih = H - pt - pb;
  const mb = Math.max(1, ...serie.map((d) => d.b)), ml = Math.max(1, ...serie.map((d) => d.l)), bw = iw / serie.length, X = (i) => pl + bw * i + bw / 2;
  const paso = Math.max(1, Math.ceil(serie.length / 9));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tB} y ${tL}"><g class="grid">${[0, 0.5, 1].map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${pt + ih * (1 - t)}" y2="${pt + ih * (1 - t)}"/>`).join("")}</g>
    ${[0, 0.5, 1].map((t) => `<text x="${pl - 8}" y="${pt + ih * (1 - t) + 4}" text-anchor="end">${Math.round(mb * t)}</text><text x="${W - pr + 8}" y="${pt + ih * (1 - t) + 4}">${Math.round(ml * t)}</text>`).join("")}
    ${serie.map((d, i) => { const h = (d.b / mb) * ih; return `<rect x="${pl + bw * i + bw * 0.2}" y="${pt + ih - h}" width="${Math.max(1, bw * 0.6)}" height="${h}" rx="${Math.min(4, bw * 0.2)}" fill="#BFD7FB"/>`; }).join("")}
    <path d="${serie.map((d, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${(pt + ih - (d.l / ml) * ih).toFixed(1)}`).join("")}" fill="none" stroke="#056CF2" stroke-width="2.2" stroke-linejoin="round"/>
    ${serie.map((d, i) => `<circle cx="${X(i)}" cy="${pt + ih - (d.l / ml) * ih}" r="3" fill="#056CF2"/>${i % paso === 0 ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(d.t)}</text>` : ""}<rect x="${pl + bw * i}" y="${pt}" width="${bw}" height="${ih}" fill="transparent" data-tip="${esc(`${d.tt || d.t} · ${d.b} ${tB.toLowerCase()} · ${d.l} ${tL.toLowerCase()}`)}"/>`).join("")}</svg>`;
}
function lineas(series) {   // seguidores: una línea por red
  const largas = series.filter((s) => s.v.length >= 2);
  if (!largas.length) return `<div class="empty small"><p>Los seguidores se guardan una vez al día desde el ${fecha(series[0]?.v[0]?.f || m.hoyISO(), true)}. La curva aparece desde el segundo día.</p></div>`;
  const W = 1000, H = 200, pl = 50, pr = 14, pt = 12, pb = 24, iw = W - pl - pr, ih = H - pt - pb;
  const fs = [...new Set(largas.flatMap((s) => s.v.map((x) => x.f)))].sort(), X = (f) => pl + (iw * fs.indexOf(f)) / Math.max(1, fs.length - 1);
  const mn = Math.min(...largas.flatMap((s) => s.v.map((x) => x.v))), mx = Math.max(...largas.flatMap((s) => s.v.map((x) => x.v))), Y = (v) => pt + ih - ((v - mn) / Math.max(1, mx - mn)) * ih;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Seguidores por día"><g class="grid"><line x1="${pl}" x2="${W - pr}" y1="${pt}" y2="${pt}"/><line x1="${pl}" x2="${W - pr}" y1="${pt + ih}" y2="${pt + ih}"/></g><text x="${pl - 8}" y="${pt + 4}" text-anchor="end">${n(mx)}</text><text x="${pl - 8}" y="${pt + ih + 4}" text-anchor="end">${n(mn)}</text>
    ${largas.map((s) => `<path d="${s.v.map((x, i) => `${i ? "L" : "M"}${X(x.f).toFixed(1)},${Y(x.v).toFixed(1)}`).join("")}" fill="none" stroke="${s.c}" stroke-width="2.4"/>${s.v.map((x) => `<circle cx="${X(x.f)}" cy="${Y(x.v)}" r="6" fill="transparent" data-tip="${esc(`${s.t} · ${fecha(x.f, true)} · ${n(x.v)}`)}"/>`).join("")}`).join("")}
    ${fs.map((f, i) => (i % Math.max(1, Math.ceil(fs.length / 8)) === 0 ? `<text x="${X(f)}" y="${H - 5}" text-anchor="middle">${fecha(f)}</text>` : "")).join("")}</svg>`;
}
const serieSemanal = (S) => S.map((w) => ({ t: fecha(w.s), tt: `Semana del ${fecha(w.s, true)}`, b: w.pubs, l: w.inter }));

// ════════════════ RESUMEN ════════════════
export function resumen({ S, O, nav }) {
  const f = fl(S), ant = o.anterior(f), R = redesSel();
  const T = o.totales(O, f, R), TA = ant ? o.totales(O, ant, R) : null;
  const C = o.conversaciones(O).filter((c) => R.includes(c.red));
  const pend = C.filter((c) => c.estado === "pendiente").sort((a, b) => b.espera - a.espera);
  const A = o.atencion(O, f, { red: OF.red });
  const cons = o.constancia(O, R, 12);
  const top = o.pubsDe(O, f, { red: OF.red }).filter((p) => p.inter != null).sort((a, b) => b.inter - a.inter || b.f.localeCompare(a.f)).slice(0, 4);
  const d = (k) => (TA && T[k] != null && TA[k] != null ? delta(T[k], TA[k]) : "");
  const vsAnt = TA ? "vs período anterior" : "";
  const filasRed = o.REDES.filter((r) => !OF.red || r.k === OF.red).map((r) => ({ r, x: r.sinConectar ? null : o.resumenRed(O, r.k, f), ult: cons.ultima[r.k] }));
  const html = `<div class="hero"><div><h1>Resumen</h1><div class="sub">${esc(f.t)} · ${OF.red ? o.red(OF.red).t : "todas las redes"}</div></div></div>
    <div class="card espera ${pend.length ? "" : "ok"}">
      <div class="cardhead"><h3>${pend.length ? `${pend.length} ${pend.length === 1 ? "mensaje espera" : "mensajes esperan"} respuesta` : "Todo respondido"}</h3>${pend.length ? `<span class="hint">el más antiguo primero</span>` : ""}<div class="right"><a class="btn sm ${pend.length ? "pri" : ""}" href="#/org/mensajes">Abrir mensajes</a></div></div>
      ${pend.length ? `<div class="esp">${pend.slice(0, 5).map((c) => `<a class="espi" href="#/org/mensajes/${encodeURIComponent(c.id)}">${avatar(c)}<span class="et"><b>${esc(autorDe(c))}</b><span>${esc(corto(c.ultimo.texto, 110)) || "(sin texto)"}</span></span>${redTag(c.red)}<span class="ew ${c.espera > 24 ? "tarde" : ""}">${espera(c.espera)}</span></a>`).join("")}</div>`
        : `<p class="muted small" style="padding:0 var(--s5) var(--s5)">No hay comentarios ni mensajes privados esperando.</p>`}</div>
    <div class="kpis k3">${kpi("Seguidores", n(T.seguidores), T.nuevos != null ? `${T.nuevos >= 0 ? "+" : ""}${n(T.nuevos)} en el período` : "historial desde el 4 dic")}${kpi("Publicaciones", `${n(T.pubs)} ${d("pubs")}`, vsAnt)}${kpi("Interacciones", `${n(T.inter)} ${d("inter")}`, "me gusta, comentarios, compartidos y guardados")}
      ${kpi("Tasa de interacción", `${pct(T.tasa, 1)} ${d("tasa")}`, "por publicación ÷ seguidores")}${kpi("Vistas de video", `${n(T.vistas)} ${d("vistas")}`, "YouTube e Instagram")}${kpi("Tiempo de respuesta", horas(A.medianaH), A.tasa != null ? `${pct(A.tasa, 0)} respondido` : "sin respuestas todavía")}</div>
    <div class="card"><div class="cardhead"><h3>Por red</h3></div>
      ${tabla({ id: "res-red", filas: filasRed, clic: (z) => { if (z.r.sinConectar) return nav("#/org/cuentas"); OF.red = z.r.k; nav("#/org/publicaciones"); }, cols: [
        { k: "red", t: "Red", al: "l", w: "22%", sort: (z) => z.r.t, r: (z) => `${redTag(z.r.k)} <small class="muted">${esc(z.r.usuario)}</small>` },
        { k: "seg", t: "Seguidores", sort: (z) => z.x?.seg.hoy, r: (z) => (z.x ? n(z.x.seg.hoy) : `<span class="muted">sin conectar</span>`) },
        { k: "nuevos", t: "Nuevos", sort: (z) => z.x?.seg.delta, r: (z) => (z.x?.seg.delta != null ? (z.x.seg.delta >= 0 ? "+" : "") + n(z.x.seg.delta) : "—") },
        { k: "pubs", t: "Publicaciones", sort: (z) => z.x?.pubs, r: (z) => (z.x ? n(z.x.pubs) : "—") },
        { k: "inter", t: "Interacciones", sort: (z) => z.x?.inter, r: (z) => (z.x ? n(z.x.inter) : "—") },
        { k: "tasa", t: "Tasa", sort: (z) => z.x?.tasa, r: (z) => (z.x ? pct(z.x.tasa, 1) : "—") },
        { k: "ult", t: "Última publicación", sort: (z) => z.ult, r: (z) => (z.r.sinConectar ? "—" : z.ult ? `<span class="${m.dias(z.ult, m.hoyISO()) > 14 ? "tarde" : ""}">hace ${m.dias(z.ult, m.hoyISO())} d</span>` : `<span class="tarde">nunca</span>`) }] })}</div>
    <div class="grid2">
      <div class="card"><div class="cardhead"><h3>Mejores publicaciones</h3><span class="hint">por interacciones</span><div class="right"><a class="btn sm" href="#/org/publicaciones">Ver todas</a></div></div>
        ${top.length ? `<div class="pgrid g4">${top.map(tarjetaPub).join("")}</div>` : `<div class="empty">Sin publicaciones en el período.</div>`}</div>
      <div class="card"><div class="cardhead"><h3>Constancia</h3><span class="hint">días con publicación · últimas 12 semanas</span></div>${calendario(cons)}</div></div>`;
  return { html, crumbs: "<b>Resumen</b>", tools: barra(S), wire: (el, tl, ctx) => { conectarBarra(tl, ctx.render); conectarTablas(el, ctx.render); conectarPubs(el, O); } };
}
function calendario(c) {
  const col = (x) => (x.futuro ? "fut" : x.redes.length > 1 ? "c2" : x.redes.length ? "c1" : "");
  return `<div class="calbox"><div class="cal"><div class="cald">${["L", "", "M", "", "V", "", "D"].map((x) => `<span>${x}</span>`).join("")}</div>${c.cols.map((w) => `<div class="calw">${w.map((x) => `<i class="${col(x)}" title="${fecha(x.f, true)}${x.redes.length ? " · " + x.redes.map((r) => o.red(r).t).join(", ") : x.futuro ? "" : " · sin publicación"}"></i>`).join("")}</div>`).join("")}</div>
    <div class="calp"><span><i class="c1"></i>1 publicación</span><span><i class="c2"></i>2 o más</span><b>${n(c.total)} en 12 semanas</b></div></div>`;
}

// ════════════════ MENSAJES (bandeja de 3 paneles) ════════════════
// Solo dos vistas: Comentarios (orgánicos y de anuncios) y Mensajes. Todo queda a la vista, respondido o no, del más nuevo al más antiguo.
export const MS = { tipo: "comentario", q: "", scroll: 0 };
const TIPOS = [["comentario", "Comentarios"], ["mensaje", "Mensajes"]];
const esAnuncio = (c) => c.pub?.tipo === "anuncio" || !!c.ultimo?.datos?.anuncio;
const nombreAnuncio = (c) => c.pub?.datos?.anuncio || c.ultimo?.datos?.anuncio || "";
function filtrarConv(C) {
  const q = MS.q.trim().toLowerCase();
  return C.filter((c) => (!OF.red || c.red === OF.red) && c.tipo === MS.tipo
    && (!q || `${c.autor || ""} ${c.msgs.map((x) => x.texto).join(" ")} ${c.pub?.texto || ""} ${nombreAnuncio(c)}`.toLowerCase().includes(q)))
    .sort((a, b) => b.msgs.at(-1).en.localeCompare(a.msgs.at(-1).en));
}
// ¿Se puede responder desde aquí? Instagram entrega el usuario solo con el permiso de comentarios, que es el mismo que deja responder.
function puedeResponder(O, c) {
  if (c.ultimo?.de_marca) return false;   // solo hay mensajes nuestros: no hay a quién responder
  if (c.tipo === "mensaje") return true;
  if (c.red === "instagram") return O.msjs.some((x) => x.red === "instagram" && x.autor && !x.de_marca);
  if (c.red === "facebook") return !!O.permisos.fb_comentarios?.ok;
  if (c.red === "youtube") return !!O.permisos.yt_oauth?.ok;
  return false;
}
let teclas = null;
document.addEventListener("keydown", (e) => { if (teclas && location.hash.startsWith("#/org/mensajes")) teclas(e); });
export function mensajes(ctx) {
  const { S, O, args, api, render, nav, recargarOrg } = ctx;
  const C = o.conversaciones(O), L = filtrarConv(C);
  const cuenta = (k) => C.filter((c) => (!OF.red || c.red === OF.red) && c.tipo === k).length;
  const selId = args[0] ? decodeURIComponent(args[0]) : null, sel = C.find((c) => c.id === selId) || null;
  const ancho = window.innerWidth > 900;
  if (!sel && L.length && ancho) { history.replaceState(null, "", `#/org/mensajes/${encodeURIComponent(L[0].id)}`); return mensajes({ ...ctx, args: [L[0].id] }); }
  const equipo = [...new Set([S.nombre, ...O.msjs.map((x) => x.asignado), ...O.respuestas.map((r) => r.por)].filter(Boolean))];
  const ult = (c) => c.msgs.at(-1);
  const origen = (c) => c.tipo === "mensaje" ? "Mensaje privado" : esAnuncio(c) ? `Anuncio · ${nombreAnuncio(c)}` : c.pub ? `Publicación del ${fecha(c.pub.f)}` : "Comentario";
  const item = (c) => `<a class="ci ${c.id === sel?.id ? "on" : ""} ${c.estado === "pendiente" ? "nuevo" : ""}" href="#/org/mensajes/${encodeURIComponent(c.id)}">
      ${avatar(c)}
      <span class="cb"><span class="c1"><b>${esc(autorDe(c))}</b><time>${cuando(ult(c))}</time></span>
      <span class="c2"><span>${ult(c).de_marca ? "Tú: " : ""}${esc(corto(ult(c).texto, 80)) || "(sin texto)"}</span>${c.estado === "pendiente" ? `<i class="punto" title="Sin responder"></i>` : ""}</span>
      <span class="c3">${esc(corto(origen(c), 48))}${c.asignado ? ` · ${esc(c.asignado.split(" ")[0])}` : ""}</span></span></a>`;
  const lista = `<div class="ilist"><div class="ihead"><div class="tabs2" role="tablist">${TIPOS.map(([k, t]) => `<button role="tab" aria-selected="${MS.tipo === k}" data-tipo="${k}" class="${MS.tipo === k ? "on" : ""}">${t}<span>${cuenta(k)}</span></button>`).join("")}</div>
      <label class="isearch">${icon("buscar", 15)}<input id="q" placeholder="Buscar" value="${esc(MS.q)}" aria-label="Buscar persona, texto o anuncio"></label></div>
    <div class="iscroll" id="iscroll">${L.length ? L.map(item).join("") : `<div class="empty small"><h3>${MS.tipo === "mensaje" ? "Sin mensajes" : "Sin comentarios"}</h3><p>${MS.q ? "Prueba con otra búsqueda." : "Todavía no llega nada aquí."}</p></div>`}</div></div>`;
  let centro = `<div class="ithread vacio"><div class="empty"><span class="bigic">${icon("bandeja", 28)}</span><h3>Elige una conversación</h3><p>J y K para moverte · R para responder</p></div></div>`, lado = "";
  if (sel) {
    const pr = puedeResponder(O, sel), url = sel.pub?.enlace || o.red(sel.red).url, rt = o.red(sel.red).t;
    const burbujas = sel.msgs.map((x) => `<div class="msg ${x.de_marca ? "nos" : ""}"><div class="mtx">${esc(x.texto) || "<i>(sin texto: puede ser un sticker o una imagen)</i>"}</div><div class="mm">${x.de_marca ? esc((x.autor || "Neisstech").replace(/^Neisstech · /, "")) : esc(x.autor || autorDe(sel))} · ${fechaHora(x.en)}${x.de_marca ? `<button class="mborrar" data-borrar="${esc(x.id)}" title="${x.tipo === "mensaje" ? "Quitar de la plataforma" : "Borrar el comentario en la red"}">${icon("basura", 13)}<span>Borrar</span></button>` : ""}</div></div>`).join("");
    const respondidoPor = sel.items.find((x) => x.respondido_por);
    // Comentarios con forma de comentario (como en la red): publicación arriba, el comentario y sus respuestas en hilo, responder ahí mismo.
    const esCom = sel.tipo === "comentario";
    const avDe = (x) => x.de_marca ? `<span class="av marca"><img src="isotipo.svg" alt="Neisstech"></span>` : `<span class="av" style="--rc:${o.red(sel.red).c}">${esc((x.autor || "?").replace(/^@/, "")[0].toUpperCase())}</span>`;
    const porQuien = (x) => { const q = String(x.autor || "").replace(/^Neisstech · /, ""); return x.de_marca && q && !/^neisstech$/i.test(q) ? ` · escrito por ${esc(q)}` : ""; };
    const borrarBtn = (x) => `<button class="mborrar" data-borrar="${esc(x.id)}" title="${x.tipo === "mensaje" ? "Quitar de la plataforma" : "Borrar el comentario en la red"}">${icon("basura", 13)}<span>Borrar</span></button>`;
    const comentario = (x, hijo) => `<div class="cm ${hijo ? "hijo" : ""} ${x.de_marca ? "nos" : ""}">${avDe(x)}<div class="cmb"><div class="cmt"><b>${x.de_marca ? "Neisstech" : esc(x.autor || autorDe(sel))}</b><p>${esc(x.texto) || "<i>(sin texto: puede ser un sticker o una imagen)</i>"}</p></div>
        <div class="cma"><time title="${fechaHora(x.en)}">${cuando(x)}${porQuien(x)}</time>${!x.de_marca && pr && !sel.ultimo.de_marca ? `<button class="lnkr" data-aresp>Responder</button>` : ""}${x.de_marca ? borrarBtn(x) : ""}</div></div></div>`;
    const raiz = sel.msgs.find((x) => !x.padre) || sel.msgs[0], hijos = sel.msgs.filter((x) => x !== raiz);
    const formCom = sel.ultimo.de_marca ? "" : pr ? `<div class="cm hijo nos cmform"><span class="av marca"><img src="isotipo.svg" alt=""></span><div class="cmb"><div class="tbox"><textarea id="resp" rows="1" placeholder="Responder como Neisstech" aria-label="Respuesta"></textarea><button class="btn pri sm" id="enviar" title="Enviar (⌘ Enter)">${icon("enviar", 14)} Enviar</button></div><span class="thint">⌘ Enter para enviar · se publica como Neisstech y queda registrado con tu nombre</span></div></div>`
      : `<div class="cmno"><span>Responder comentarios de ${rt} desde aquí todavía no está activo: falta un permiso de Meta.</span><a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">${icon("enlace", 14)} Responder en ${rt}</a></div>`;
    const menu = `<details class="kmenu"><summary class="kbtn" aria-label="Más opciones" title="Más opciones">${icon("puntos", 18)}</summary><div class="kpop">
        <a href="${esc(url)}" target="_blank" rel="noopener">${icon("enlace", 15)} Abrir en ${rt}</a>
        ${sel.ultimo.de_marca ? "" : sel.estado === "pendiente" ? `<button data-est="respondido">${icon("check", 15)} Marcar como respondido</button>` : `<button data-est="pendiente">${icon("bandeja", 15)} Marcar sin responder</button>`}
        <hr><small>Asignar a</small>
        ${equipo.map((p) => `<button data-asig="${esc(p)}" class="${sel.asignado === p ? "on" : ""}">${sel.asignado === p ? icon("check", 15) : `<span class="ini">${esc(p[0])}</span>`} ${esc(p)}</button>`).join("")}
        ${sel.asignado ? `<button data-asig="">${icon("cerrar", 15)} Quitar asignación</button>` : ""}</div></details>`;
    centro = `<div class="ithread"><div class="thead">${ancho ? "" : `<a class="kbtn" href="#/org/mensajes" aria-label="Volver">${icon("atras", 18)}</a>`}${avatar(sel)}
        <div class="tt"><b>${esc(autorDe(sel))}</b><span>${rt} · ${sel.tipo === "mensaje" ? "Mensaje privado" : esAnuncio(sel) ? "Comentario en un anuncio" : "Comentario"}${sel.asignado ? ` · <em class="asig">${esc(sel.asignado)}</em>` : ""}</span></div>${menu}</div>
      <div class="tbody ${esCom ? "escom" : ""}" id="tbody">${sel.pub ? `<a class="tpost" href="${esc(sel.pub.enlace)}" target="_blank" rel="noopener">${mini(sel.pub)}<span><small>${esAnuncio(sel) ? `Anuncio · ${esc(nombreAnuncio(sel))}` : `${rt} · publicación del ${fecha(sel.pub.f, true)}`}</small>${esc(corto(sel.pub.texto, 160)) || (esAnuncio(sel) ? "" : tipoT(sel.pub.tipo))}</span>${icon("enlace", 14)}</a>` : ""}
        ${esCom ? `<div class="hilo">${comentario(raiz)}${hijos.map((x) => comentario(x, true)).join("")}${formCom}</div>`
          : burbujas + (sel.estado === "respondido" && respondidoPor ? `<div class="tnote">${icon("check", 14)} Respondido por ${esc(respondidoPor.respondido_por)}${respondidoPor.respondido_en ? " · " + fechaHora(respondidoPor.respondido_en) : ""}</div>` : "")}</div>
      ${sel.sugerencia ? `<div class="tsug">${icon("ia", 15)}<div><small>Borrador de la IA · hay que editarlo antes de enviar</small><p>${esc(sel.sugerencia.texto)}</p></div><button class="btn sm" id="usar">Usar</button><button class="btn sm ghost" id="desc">Descartar</button></div>` : ""}
      ${esCom || sel.ultimo.de_marca ? "" : pr ? `<div class="tcomp"><div class="tbox"><textarea id="resp" rows="2" placeholder="Responder como Neisstech" aria-label="Respuesta"></textarea><button class="btn pri" id="enviar" title="Enviar (⌘ Enter)">${icon("enviar", 15)} Enviar</button></div><span class="thint">⌘ Enter para enviar · queda registrado con tu nombre</span></div>`
        : `<div class="tcomp no"><span>Responder mensajes de ${rt} desde aquí todavía no está activo: falta un permiso de Meta.</span><a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">${icon("enlace", 14)} Abrir en ${rt}</a></div>`}</div>`;
    const otros = sel.autor ? C.filter((c) => c.autor === sel.autor && c.id !== sel.id) : [];
    lado = `<aside class="ictx">${sel.pub ? `<div class="cx"><h4>${esAnuncio(sel) ? "Anuncio" : "Publicación"}</h4><a class="cxp" href="${esc(sel.pub.enlace)}" target="_blank" rel="noopener">${mini(sel.pub)}</a>${esAnuncio(sel) ? `<p class="cxa"><b>${esc(nombreAnuncio(sel))}</b>${sel.pub.datos?.estado === "ACTIVE" ? `<span class="pill-ok">Encendido</span>` : ""}</p>` : `<div class="cxm"><span>${icon("corazon", 14)} ${n(sel.pub.m?.likes)}</span><span>${icon("coment", 14)} ${n(sel.pub.m?.comentarios)}</span>${sel.pub.m?.vistas != null ? `<span>${icon("ojo", 14)} ${n(sel.pub.m.vistas)}</span>` : ""}<small>${fecha(sel.pub.f, true)}</small></div>`}</div>` : ""}
      <div class="cx"><h4>Nota interna</h4><textarea id="nota" rows="3" placeholder="Solo la ve el equipo">${esc(sel.nota || "")}</textarea></div>
      ${otros.length ? `<div class="cx"><h4>Más de ${esc(sel.autor)}</h4>${otros.slice(0, 5).map((c) => `<a class="cxo" href="#/org/mensajes/${encodeURIComponent(c.id)}">${esc(corto(c.ultimo.texto, 60))}<small>${fecha(c.f, true)}</small></a>`).join("")}</div>` : ""}</aside>`;
  }
  const html = `<div class="inbox ${sel ? "consel" : ""}">${lista}${centro}${lado}</div>`;
  return { html, crumbs: `<b>Mensajes</b>`, tools: barra(S, { periodo: false }), wire: (el, tl) => {
    conectarBarra(tl, render); teclas = null;
    const sc = el.querySelector("#iscroll"); if (sc) { sc.scrollTop = MS.scroll; sc.addEventListener("scroll", () => (MS.scroll = sc.scrollTop)); const on = el.querySelector(".ci.on"); if (on && (on.offsetTop < sc.scrollTop || on.offsetTop > sc.scrollTop + sc.clientHeight - 60)) sc.scrollTop = on.offsetTop - 80; }
    const tb = el.querySelector("#tbody"); if (tb && !tb.classList.contains("escom")) tb.scrollTop = tb.scrollHeight;
    el.querySelectorAll("[data-tipo]").forEach((b) => (b.onclick = () => { MS.tipo = b.dataset.tipo; MS.scroll = 0; nav("#/org/mensajes"); }));
    const q = el.querySelector("#q"); let tq; q.addEventListener("input", () => { clearTimeout(tq); tq = setTimeout(async () => { MS.q = q.value; MS.scroll = 0; await render(); const z = document.getElementById("q"); z?.focus(); z?.setSelectionRange(z.value.length, z.value.length); }, 220); });
    if (!sel) return;
    const siguiente = () => { const i = L.findIndex((c) => c.id === sel.id); return L[i + 1] || L[i - 1] || null; };
    // Cambiar estado: se ve al instante y después se guarda en el servidor
    const estado = async (e) => {
      for (const x of sel.items) { x.estado = e; if (e === "respondido") { x.respondido_por ||= S.nombre + " (marcado a mano)"; x.respondido_en ||= new Date().toISOString(); } }
      render();
      try { for (const x of sel.items) await api(`/org/msj/${encodeURIComponent(x.id)}`, { method: "POST", body: { estado: e } }); aviso(e === "respondido" ? "Marcado como respondido" : "Volvió a sin responder"); }
      catch (err) { aviso(err.message, true); await recargarOrg(); render(); }
    };
    el.querySelectorAll("[data-est]").forEach((b) => (b.onclick = () => estado(b.dataset.est)));
    el.querySelectorAll("[data-asig]").forEach((b) => b.onclick = async () => { const v = b.dataset.asig || null; for (const x of sel.items) x.asignado = v; render(); try { for (const x of sel.items) await api(`/org/msj/${encodeURIComponent(x.id)}`, { method: "POST", body: { asignado: v || "" } }); aviso(v ? `Asignado a ${v}` : "Sin asignar"); } catch (err) { aviso(err.message, true); } });
    // Borrar lo nuestro: el comentario se borra en la red; un privado solo se quita de aquí (Meta no deja anularlo por API).
    el.querySelectorAll("[data-borrar]").forEach((bt) => bt.onclick = async () => {
      const x = sel.msgs.find((m) => m.id === bt.dataset.borrar); if (!x) return;
      const dm = x.tipo === "mensaje";
      if (!confirm(dm ? "Meta no permite borrar mensajes privados desde aquí: el cliente lo seguirá viendo. Para anularlo, hazlo desde la app de Instagram o Messenger.\n\n¿Quitarlo solo de la plataforma?" : `¿Borrar este comentario de ${x.red === "instagram" ? "Instagram" : x.red === "facebook" ? "Facebook" : "YouTube"}? No se puede deshacer.`)) return;
      bt.disabled = true; bt.lastChild.textContent = "Borrando…";
      try { await api("/org/borrar", { method: "POST", body: { id: x.id, solo_aqui: dm } }); aviso(dm ? "Quitado de la plataforma" : "Comentario borrado"); await recargarOrg(); render(); }
      catch (err) { aviso(err.message, true); bt.disabled = false; bt.lastChild.textContent = "Borrar"; }
    });
    const nota = el.querySelector("#nota"); nota?.addEventListener("change", async () => { sel.ultimo.nota = nota.value; try { await api(`/org/msj/${encodeURIComponent(sel.ultimo.id)}`, { method: "POST", body: { nota: nota.value } }); aviso("Nota guardada"); } catch (err) { aviso(err.message, true); } });
    const ta = el.querySelector("#resp"); let sugId = null;
    el.querySelector("#usar")?.addEventListener("click", () => { sugId = sel.sugerencia.id; ta.value = sel.sugerencia.texto; ta.focus(); });
    el.querySelector("#desc")?.addEventListener("click", async () => { await api(`/org/sug/${sel.sugerencia.id}/estado`, { method: "POST", body: { estado: "descartada" } }); await recargarOrg(); render(); });
    const enviar = async () => {
      const t = ta.value.trim(); if (!t) return ta.focus();
      const b = el.querySelector("#enviar"); b.disabled = true; b.textContent = "Enviando…";
      try { await api("/org/responder", { method: "POST", body: { id: sel.ultimo.id, texto: t, sugerencia_id: sugId } }); aviso("Respuesta publicada"); await recargarOrg(); render(); }
      catch (err) { aviso(err.message, true); b.disabled = false; b.innerHTML = `${icon("enviar", 15)} Enviar`; }
    };
    el.querySelector("#enviar")?.addEventListener("click", enviar);
    el.querySelectorAll("[data-aresp]").forEach((b) => (b.onclick = () => { ta?.scrollIntoView({ block: "center", behavior: "smooth" }); ta?.focus(); }));
    ta?.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); enviar(); } });
    teclas = (e) => {
      if (e.target.closest("input,textarea,select") || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = L.findIndex((c) => c.id === sel.id);
      if (e.key === "j" && L[i + 1]) nav(`#/org/mensajes/${encodeURIComponent(L[i + 1].id)}`);
      else if (e.key === "k" && i > 0) nav(`#/org/mensajes/${encodeURIComponent(L[i - 1].id)}`);
      else if (e.key === "r" && ta) { e.preventDefault(); ta.focus(); }
    };
  } };
}

// ════════════════ PUBLICACIONES ════════════════
const PV = { vista: "grid", orden: "recientes", tipo: "" };
const ORDEN = { recientes: ["Más recientes", (p) => p.f], inter: ["Más interacciones", (p) => p.inter ?? -1], vistas: ["Más vistas", (p) => p.m?.vistas ?? -1], comentarios: ["Más comentarios", (p) => p.m?.comentarios ?? -1] };
function tarjetaPub(p) {
  return `<button class="pc" data-pub="${esc(p.id)}"><span class="pimg">${mini(p)}<span class="pb">${redTag(p.red)}</span>${["reel", "video", "short"].includes(p.tipo) ? `<span class="pv">${icon("play", 12)}</span>` : ""}</span>
    <span class="pt">${esc(corto(p.texto, 80)) || tipoT(p.tipo)}</span>
    <span class="pm"><span title="Me gusta">${icon("corazon", 13)} ${n(p.m?.likes)}</span><span title="Comentarios">${icon("coment", 13)} ${p.m?.comentarios == null ? "—" : n(p.m.comentarios)}</span>${p.m?.vistas != null ? `<span title="Vistas${p.datos?.vistas_aprox ? " (cifra pública redondeada de YouTube)" : ""}">${icon("ojo", 13)} ${vistas(p)}</span>` : ""}<time>${fecha(p.f)}</time></span></button>`;
}
export function publicaciones({ S, O, render }) {
  const f = fl(S), P = o.pubsDe(O, f, { red: OF.red, tipo: PV.tipo }).sort((a, b) => { const v = ORDEN[PV.orden][1]; const A = v(a), B = v(b); return typeof A === "string" ? B.localeCompare(A) : B - A; });
  const tipos = [...new Set(O.pubs.filter((p) => !OF.red || p.red === OF.red).map((p) => p.tipo))];
  const extra = `<select class="ctl" id="p-tipo" aria-label="Formato"><option value="">Todos los formatos</option>${tipos.map((t) => `<option value="${t}" ${PV.tipo === t ? "selected" : ""}>${tipoT(t)}</option>`).join("")}</select>`;
  const cuerpo = PV.vista === "grid" ? (P.length ? `<div class="pgrid">${P.map(tarjetaPub).join("")}</div>` : `<div class="card"><div class="empty">Sin publicaciones con este filtro.</div></div>`)
    : `<div class="card">${tabla({ id: "org-pubs", def: { k: "f", dir: -1 }, filas: P, clic: (p) => panelPublicacion(O, p), cols: [
        { k: "texto", t: "Publicación", al: "l", w: "38%", sort: (p) => p.texto || "", r: (p) => `<div class="nm">${mini(p)}<div><b>${esc(corto(p.texto, 70)) || tipoT(p.tipo)}</b><small>${o.red(p.red).t} · ${tipoT(p.tipo)}</small></div></div>` },
        { k: "f", t: "Fecha", w: "104px", r: (p) => fecha(p.f, true) }, { k: "likes", t: "Me gusta", sort: (p) => p.m?.likes, r: (p) => n(p.m?.likes) },
        { k: "comentarios", t: "Comentarios", sort: (p) => p.m?.comentarios, r: (p) => (p.m?.comentarios == null ? sinDato() : n(p.m.comentarios)) },
        { k: "vistas", t: "Vistas", sort: (p) => p.m?.vistas, r: (p) => vistas(p) },
        { k: "alcance", t: "Alcance", sort: (p) => p.m?.alcance, r: (p) => (p.m?.alcance == null ? sinDato() : n(p.m.alcance)) },
        { k: "inter", t: "Interacciones", r: (p) => (p.inter ? `<b>${n(p.inter)}</b>` : p.inter === 0 ? `<span class="zero">0</span>` : "—") }] })}</div>`;
  const html = `<div class="hero"><div><h1>Publicaciones</h1><div class="sub">${n(P.length)} publicaciones · ${esc(f.t)} · números acumulados hasta hoy</div></div>
      <div class="acts"><select class="ctl" id="p-ord" aria-label="Ordenar">${Object.entries(ORDEN).map(([k, [t]]) => `<option value="${k}" ${PV.orden === k ? "selected" : ""}>${t}</option>`).join("")}</select>
      <div class="seg"><button data-v="grid" class="${PV.vista === "grid" ? "on" : ""}" aria-label="Cuadrícula">${icon("cuadricula", 15)}</button><button data-v="tabla" class="${PV.vista === "tabla" ? "on" : ""}" aria-label="Tabla">${icon("lista", 15)}</button></div>
      <button class="btn" id="csv">${icon("descargar", 15)} CSV</button></div></div>${cuerpo}`;
  return { html, crumbs: "<b>Publicaciones</b>", tools: barra(S, { extra }), wire: (el, tl) => {
    conectarBarra(tl, render); conectarTablas(el, render); conectarPubs(el, O);
    tl.querySelector("#p-tipo").onchange = (e) => { PV.tipo = e.target.value; render(); };
    el.querySelector("#p-ord").onchange = (e) => { PV.orden = e.target.value; render(); };
    el.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { PV.vista = b.dataset.v; render(); }));
    el.querySelector("#csv").onclick = () => descargar(`neisstech-publicaciones-${f.desde}_${f.hasta}.csv`, csv([["red", "fecha", "formato", "texto", "enlace", "me_gusta", "comentarios", "compartidos", "guardados", "vistas", "alcance", "interacciones"], ...P.map((p) => [p.red, p.f, p.tipo, (p.texto || "").replace(/\s+/g, " "), p.enlace, p.m?.likes, p.m?.comentarios, p.m?.compartidos, p.m?.guardados, p.m?.vistas, p.m?.alcance, p.inter])]));
  } };
}

function conectarPubs(el, O) { el.querySelectorAll("[data-pub]").forEach((b) => b.addEventListener("click", () => panelPublicacion(O, O.porId.get(b.dataset.pub)))); }
// Ficha de la publicación (barra lateral): vista por formato de su red con las zonas de riesgo, resultado, comentarios y texto
function panelPublicacion(O, p) {
  if (!p) return;
  const r = o.red(p.red), titulo = String(p.texto || "").split("\n")[0];
  const PV = vistaPrevia({ anuncio: false, cuenta: r.usuario.replace(/^@/, ""), medios: p.miniatura ? [{ tipo: "imagen", src: p.miniatura }] : [], texto: p.texto || "", titular: titulo }, ubicacionesOrganico(p));
  const C = o.conversaciones(O).filter((c) => c.pub?.id === p.id), seg = o.seguidores(O, p.red, { desde: "2000-01-01" }).hoy;
  const v = (k) => (p.m?.[k] == null ? "—" : (k === "vistas" && p.datos?.vistas_aprox ? "≈" : "") + n(p.m[k]));
  const kp = (t, x) => `<div><b>${x}</b><span>${t}</span></div>`;
  const der = `<div class="mini-kpis">${kp("me gusta", v("likes"))}${kp("comentarios", v("comentarios"))}${kp("vistas", v("vistas"))}${kp("compartidos", v("compartidos"))}${kp("interacciones", n(p.inter))}${kp("tasa", seg && p.inter != null ? pct(p.inter / seg, 1) : "—")}</div>
    ${C.length ? `<details class="sec" open><summary>Comentarios · ${C.length}</summary><div class="in">${C.map((c) => `<a class="lrow" href="#/org/mensajes/${encodeURIComponent(c.id)}"><span><b>${esc(autorDe(c))}</b><small>${esc(corto(c.ultimo.texto, 80))}</small></span><em class="${c.estado === "pendiente" ? "tarde" : "muted"}">${c.estado === "pendiente" ? "Sin responder" : c.estado === "respondido" ? "Respondido" : "Archivado"}</em></a>`).join("")}</div></details>` : ""}
    ${p.texto ? `<details class="sec" open><summary>Texto</summary><div class="in copy"><p>${esc(p.texto)}</p></div></details>` : ""}
    <a class="btn" href="${esc(p.enlace)}" target="_blank" rel="noopener">${icon("enlace", 15)} Abrir en ${r.t}</a>`;
  abrirPanel({ titulo: esc(corto(titulo, 80)) || o.TIPOS[p.tipo], sub: `${redTag(p.red)} ${o.TIPOS[p.tipo] || ""} · ${fechaHora(p.fecha)}`, izq: PV.html, der, wire: (ov, cerrar) => { PV.wire(ov); ov.querySelectorAll("a.lrow").forEach((a) => a.addEventListener("click", cerrar)); } });
}
// ════════════════ ANÁLISIS ════════════════
const TABS = [["crecimiento", "Crecimiento"], ["interaccion", "Interacción"], ["formatos", "Formatos"], ["horarios", "Días y horarios"], ["audiencia", "Audiencia"]];
export function analisis({ S, O, args, render }) {
  const tab = TABS.some(([k]) => k === args[0]) ? args[0] : "crecimiento", f = fl(S), R = redesSel();
  let cuerpo = "";
  if (tab === "crecimiento") {
    const filas = R.map((k) => ({ k, ...o.seguidores(O, k, f) }));
    cuerpo = `<div class="kpis">${filas.map((x) => kpi(o.red(x.k).t, n(x.hoy), x.delta != null ? `${x.delta >= 0 ? "+" : ""}${n(x.delta)} en el período` : `historial desde ${fecha(x.desde, true)}`)).join("")}</div>
      <div class="card"><div class="cardhead"><h3>Seguidores por día</h3><span class="hint"><span class="leyenda">${R.map((k) => `<span><i style="background:${o.red(k).c}"></i>${o.red(k).t}</span>`).join("")}</span></span></div><div class="chartw">${lineas(R.map((k) => ({ t: o.red(k).t, c: o.red(k).c, v: o.seguidores(O, k, { desde: "2000-01-01" }).serie })))}</div></div>
      <div class="card pad"><h3>Alcance y visitas al perfil</h3><p class="muted small">Personas alcanzadas, visitas al perfil y clics al sitio web por día. Instagram los entrega con el permiso de métricas (ver <a href="#/org/cuentas">Cuentas</a>).</p></div>`;
  } else if (tab === "interaccion") {
    const filas = R.map((k) => o.resumenRed(O, k, f));
    cuerpo = `<div class="card"><div class="cardhead"><h3>Publicaciones e interacciones por semana</h3><span class="hint"><span class="leyenda"><span><i style="background:#BFD7FB"></i>Publicaciones</span><span><i style="background:#056CF2"></i>Interacciones</span></span></span></div><div class="chartw">${barrasLinea(serieSemanal(o.semanal(O, f, OF.red)))}</div></div>
      <div class="card">${tabla({ id: "an-int", filas, cols: [{ k: "red", t: "Red", al: "l", w: "18%", r: (x) => redTag(x.red) }, { k: "pubs", t: "Publicaciones", r: (x) => n(x.pubs) }, { k: "frecuencia", t: "Por semana", r: (x) => (x.frecuencia == null ? "—" : dec(x.frecuencia)) }, { k: "likes", t: "Me gusta", r: (x) => n(x.likes) }, { k: "comentarios", t: "Comentarios", r: (x) => n(x.comentarios) }, { k: "compartidos", t: "Compartidos", r: (x) => (x.compartidos == null ? sinDato() : n(x.compartidos)) }, { k: "inter", t: "Interacciones", r: (x) => n(x.inter) }, { k: "porPub", t: "Por publicación", r: (x) => dec(x.porPub) }, { k: "tasa", t: "Tasa", r: (x) => pct(x.tasa, 1) }] })}</div>`;
  } else if (tab === "formatos") {
    const F = o.porFormato(O, f, OF.red).sort((a, b) => (b.prom ?? -1) - (a.prom ?? -1)), mx = Math.max(1, ...F.map((x) => x.prom || 0));
    cuerpo = `<div class="card"><div class="cardhead"><h3>Interacciones promedio por formato</h3><span class="hint">con menos de 5 publicaciones el promedio todavía no es confiable</span></div>
      <div class="hbars">${F.map((x) => `<div class="hb"><span class="hlab">${redTag(x.red)} ${tipoT(x.tipo)}</span><span class="hbar"><i style="width:${((x.prom || 0) / mx) * 100}%;background:${o.red(x.red).c}"></i></span><b>${dec(x.prom)}</b><small class="${x.n < 5 ? "tarde" : ""}">${x.n} publ.</small><small>${x.promVistas != null ? n(x.promVistas) + " vistas" : ""}</small></div>`).join("") || `<div class="empty">Sin publicaciones en el período.</div>`}</div></div>`;
  } else if (tab === "horarios") {
    const H = o.horarios(O, f, OF.red), mx = Math.max(1, ...H.flat().map((c) => c.prom || 0));
    const cand = H.flatMap((fila, d) => fila.map((c, b) => ({ d, b, ...c }))).filter((c) => c.n >= 3).sort((a, b) => b.prom - a.prom)[0];
    cuerpo = `<div class="card"><div class="cardhead"><h3>Interacciones promedio según día y hora de publicación</h3><span class="hint">hora de Chile · el número es cuántas publicaciones hay en esa franja</span></div>
      ${cand ? `<p class="small" style="padding:0 var(--s5) var(--s3)">La franja con más interacción y al menos 3 publicaciones es <b>${o.DIAS[cand.d]} de ${o.BLOQUES[cand.b][2]} h</b> (${dec(cand.prom)} interacciones promedio).</p>` : ""}
      <div class="heat"><div></div>${o.BLOQUES.map((b) => `<div class="hh">${b[2]}</div>`).join("")}${H.map((fila, d) => `<div class="hd">${o.DIAS[d]}</div>${fila.map((c) => `<div class="hc" style="--a:${c.prom == null ? 0 : 0.12 + 0.88 * (c.prom / mx)}" title="${o.DIAS[d]} · ${c.n} publicación(es) · ${c.prom == null ? "sin datos" : dec(c.prom) + " interacciones promedio"}">${c.n || ""}</div>`).join("")}`).join("")}</div></div>`;
  } else {
    cuerpo = `<div class="card pad"><h3>Audiencia</h3><p class="muted">Ciudad, edad y género de los seguidores. Instagram los entrega con el permiso <code>instagram_manage_insights</code>, que todavía no está activo; YouTube, al conectar la cuenta de Google del canal (ver <a href="#/org/cuentas">Cuentas</a>).</p></div>`;
  }
  const html = `<div class="hero"><div><h1>Análisis</h1><div class="sub">${esc(f.t)} · ${OF.red ? o.red(OF.red).t : "todas las redes"}</div></div></div>
    <nav class="tabs">${TABS.map(([k, t]) => `<a href="#/org/analisis/${k}" class="${tab === k ? "on" : ""}">${t}</a>`).join("")}</nav>${cuerpo}`;
  return { html, crumbs: `<b>Análisis</b>`, tools: barra(S), wire: (el, tl) => { conectarBarra(tl, render); conectarTablas(el, render); conectarTips(el); } };
}

// ════════════════ CUENTAS ════════════════
export const CAPS = {
  instagram: [["ig_perfil", "Seguidores y publicaciones"], ["ig_publicaciones", "Me gusta y comentarios por publicación"], ["ig_comentarios", "Texto de los comentarios"], ["ig_usuario_comentario", "Quién comentó y responder comentarios", "instagram_manage_comments"], ["ig_metricas_pub", "Alcance, guardados, compartidos y vistas", "instagram_manage_insights"], ["ig_metricas_cuenta", "Alcance diario, visitas al perfil y audiencia", "instagram_manage_insights"], ["ig_mensajes", "Mensajes privados (Direct) y responderlos", "instagram_manage_messages"]],
  facebook: [["fb_pagina", "Seguidores de la página"], ["fb_publicaciones", "Lista de publicaciones"], ["fb_metricas_pub", "Reacciones, comentarios y compartidos", "pages_read_user_content"], ["fb_comentarios", "Comentarios y responderlos", "pages_manage_engagement"], ["fb_mensajes", "Messenger y responderlo", "pages_messaging"]],
  youtube: [["yt_videos", "Últimos 15 videos con vistas y me gusta"], ["yt_canal", "Suscriptores"], ["yt_oauth", "Comentarios, responder, minutos vistos y audiencia", "cuenta de Google del canal"]],
  linkedin: [["li_publico", "Seguidores y publicaciones recientes con reacciones (página pública)"], ["linkedin", "Historial completo, impresiones, comentarios y responder", "Community Management API"]],
  tiktok: [["tt_publico", "Todos los videos con reproducciones (perfil público)"], ["tiktok", "Seguidores, me gusta, comentarios y audiencia", "TikTok Display API"]],
};
export const PASOS = {
  meta: ["Business Manager → Configuración del negocio → Usuarios del sistema → el usuario de OptimizoAPP.", "Verificar que tenga la página Neisstech y la cuenta de Instagram @neisstech con control total.", "Generar un token nuevo para OptimizoAPP marcando también los permisos que faltan (abajo).", "Guardarlo en el llavero del Mac como neisstech-meta-token y correr herramientas/conectar-meta.sh: revisa los permisos y carga el token de la página en el servidor.", "Para que los mensajes lleguen al instante: en developers.facebook.com → OptimizoAPP → Webhooks, suscribir Página (feed, messages) e Instagram (comments, messages) a https://neisstech-campanas-api.maxpino.workers.dev/org/webhook/meta, y pasar el secreto de la app y un token de verificación (META_APP_SECRET y META_WEBHOOK_TOKEN)."],
  youtube: ["En console.cloud.google.com, crear un proyecto y activar YouTube Data API v3 y YouTube Analytics API.", "Pantalla de consentimiento OAuth: tipo Externo, en producción (si queda en prueba, Google corta el acceso cada 7 días).", "Credenciales → Crear ID de cliente OAuth → Aplicación web, con URI de redireccionamiento: https://neisstech-campanas-api.maxpino.workers.dev/org/oauth/google", "Pasar el ID y el secreto del cliente para cargarlos en el servidor (GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET).", "Volver aquí, apretar Conectar con Google y entrar con la cuenta dueña del canal @neisstech."],
  linkedin: ["Crear una app en developers.linkedin.com asociada a la página de Neisstech.", "Pedir el producto Community Management API (LinkedIn lo revisa a mano; suele tardar días).", "Un administrador de la página autoriza la app una vez."],
  tiktok: ["Crear una app en developers.tiktok.com con Login Kit y los permisos user.info.stats y video.list.", "Enviarla a revisión de TikTok.", "La cuenta @neisstechspa autoriza la app una vez. Responder comentarios no está abierto en la API de TikTok."],
};
export function cuentas({ O, api, render, recargarOrg }) {
  const c = O.corrida, cx = O.conexiones || {};
  const botonYt = cx.youtube?.conectado ? `<div class="cbtn"><span class="small muted">Conectado con Google ${hace(cx.youtube.desde)}</span><button class="btn sm ghost" id="yt-off">Desconectar</button></div>`
    : `<div class="cbtn"><button class="btn sm pri" id="yt-on" ${cx.youtube?.configurado ? "" : "disabled title=\"Primero hay que crear el cliente de Google (pasos abajo)\""}>Conectar con Google</button>${cx.youtube?.configurado ? "" : `<span class="small muted">falta el cliente de Google</span>`}</div>`;
  const estadoRed = (k) => { const caps = CAPS[k]; const ok = caps.filter(([id]) => O.permisos[id]?.ok).length; return ok === caps.length ? ["Conectada", "ok"] : ok ? ["Parcial", "yellow"] : ["Sin conectar", ""]; };
  const html = `<div class="hero"><div><h1>Cuentas</h1><div class="sub">${c ? `Última sincronización ${hace(c.en)} · automática todos los días a las 07:40` : "Todavía no se sincroniza"}</div></div><div class="acts"><button class="btn" id="sync">${icon("remarketing", 15)} Sincronizar ahora</button></div></div>
    <div class="cuentas">${o.REDES.map((r) => { const [et, cls] = estadoRed(r.k); const faltan = CAPS[r.k].filter(([id, , p]) => p && !O.permisos[id]?.ok); const meta = ["instagram", "facebook"].includes(r.k);
      return `<div class="card cta" style="--rc:${r.c}"><div class="ch"><span class="cl">${logo(r.k, 22, { blanco: r.k !== "instagram" })}</span><div><b>${r.t}</b><a href="${r.url}" target="_blank" rel="noopener">${esc(r.usuario)}</a></div><span class="pill ${cls}">${et}</span></div>
        ${r.k === "youtube" ? botonYt : ""}<ul class="cc">${CAPS[r.k].map(([id, t, p]) => `<li class="${O.permisos[id]?.ok ? "si" : "no"}"><span>${O.permisos[id]?.ok ? icon("check", 13) : ""}</span><span>${esc(t)}${!O.permisos[id]?.ok && p ? ` <code>${esc(p)}</code>` : ""}</span></li>`).join("")}</ul>
        ${faltan.length ? `<details><summary>Cómo conectar lo que falta</summary><ol>${PASOS[meta ? "meta" : r.k].map((p) => `<li>${esc(p)}</li>`).join("")}</ol>${meta ? `<p class="small muted">Permisos que faltan: ${[...new Set(faltan.map(([, , p]) => p))].map((p) => `<code>${esc(p)}</code>`).join(" ")}</p>` : ""}</details>` : ""}</div>`; }).join("")}</div>
    <div class="card pad medida"><h3>Cómo se mide</h3>
      <p><b>Publicaciones del período.</b> Se cuentan las publicadas en el período con todo lo que juntaron hasta hoy.</p>
      <p><b>Interacciones.</b> Me gusta + comentarios + compartidos + guardados, con lo que cada red entregue.</p>
      <p><b>Tasa de interacción.</b> Interacciones por publicación ÷ seguidores de hoy.</p>
      <p><b>Seguidores.</b> Una foto por día desde el 4 dic 2026.</p>
      <p><b>Tiempo de respuesta.</b> Mediana entre el mensaje y su primera respuesta. Tasa de respuesta: respondidos ÷ (recibidos − archivados).</p>
      <p><b>Responder.</b> La respuesta la escribe una persona y sale con la cuenta de Neisstech. Los borradores de la IA hay que editarlos antes de enviar.</p></div>`;
  return { html, crumbs: "<b>Cuentas</b>", tools: "", wire: (el) => {
    el.querySelector("#yt-on")?.addEventListener("click", async () => { try { const r = await api("/org/conectar/youtube", { method: "POST" }); location.href = r.url; } catch (err) { aviso(err.message, true); } });
    el.querySelector("#yt-off")?.addEventListener("click", async () => { if (!confirm("¿Desconectar YouTube? Se deja de leer comentarios y métricas del canal.")) return; await api("/org/desconectar/youtube", { method: "POST" }); await recargarOrg(); render(); });
    el.querySelector("#sync").onclick = async (e) => { const b = e.currentTarget; b.disabled = true; b.textContent = "Sincronizando…"; try { await api("/org/actualizar", { method: "POST" }); await recargarOrg(); aviso("Redes sincronizadas"); render(); } catch (err) { aviso(err.message, true); b.disabled = false; b.textContent = "Sincronizar ahora"; } };
  } };
}
