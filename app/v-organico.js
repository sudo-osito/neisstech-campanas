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
const autorDe = (c) => c.autor || `Usuario de ${o.red(c.red).t}`;
const inicial = (c) => esc((c.autor || "?").replace(/^@/, "")[0].toUpperCase());

// ── Barra superior: red + período ─────────────────────────────────────────────
function barra(S, { periodo = true, extra = "" } = {}) {
  const P = [["todo", "Todo el historial"], ["7d", "Últimos 7 días"], ["30d", "Últimos 30 días"], ["90d", "Últimos 90 días"], ["sem", "Esta semana"], ["sem-1", "Semana pasada"], ["mes", "Este mes"], ["mes-1", "Mes pasado"]];
  const custom = /_/.test(S.fil.per);
  const per = periodo ? `<select class="ctl" id="f-per" aria-label="Período">${P.map(([k, t]) => `<option value="${k}" ${S.fil.per === k ? "selected" : ""}>${t}</option>`).join("")}<option value="custom" ${custom ? "selected" : ""}>Rango…</option></select>
    ${custom ? `<input class="ctl" type="date" id="f-d" value="${S.fil.per.split("_")[0]}"><input class="ctl" type="date" id="f-h" value="${S.fil.per.split("_")[1]}">` : ""}` : "";
  const chips = `<div class="seg redseg" role="group" aria-label="Red"><button data-red="" class="${OF.red ? "" : "on"}">Todas</button>${o.REDES.map((r) => `<button data-red="${r.k}" class="${OF.red === r.k ? "on" : ""}" title="${r.t}">${logo(r.k, 15)}<span class="rn">${r.t}</span></button>`).join("")}</div>`;
  return chips + extra + per;
}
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
export const MS = { carpeta: "pendiente", q: "", tipo: "", recientes: false, scroll: 0 };
const CARPETAS = [["pendiente", "Sin responder"], ["mios", "Asignados a mí"], ["respondido", "Respondidos"], ["archivado", "Archivados"], ["todos", "Todos"]];
const enCarpeta = (c, k, S) => k === "todos" || (k === "mios" ? c.asignado === S.nombre && c.estado !== "archivado" : c.estado === k);
function filtrarConv(C, S) {
  const q = MS.q.trim().toLowerCase();
  return C.filter((c) => (!OF.red || c.red === OF.red) && (!MS.tipo || c.tipo === MS.tipo) && enCarpeta(c, MS.carpeta, S)
    && (!q || `${c.autor || ""} ${c.msgs.map((x) => x.texto).join(" ")} ${c.pub?.texto || ""}`.toLowerCase().includes(q)))
    .sort((a, b) => (MS.carpeta === "pendiente" && !MS.recientes ? a.primero.en.localeCompare(b.primero.en) : b.en.localeCompare(a.en)));
}
// ¿Se puede responder desde aquí? Instagram entrega el usuario solo con el permiso de comentarios, que es el mismo que deja responder.
function puedeResponder(O, c) {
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
  const C = o.conversaciones(O), L = filtrarConv(C, S);
  const cuenta = (k) => C.filter((c) => (!OF.red || c.red === OF.red) && (!MS.tipo || c.tipo === MS.tipo) && enCarpeta(c, k, S)).length;
  const selId = args[0] ? decodeURIComponent(args[0]) : null, sel = C.find((c) => c.id === selId) || null;
  const ancho = window.innerWidth > 900;
  if (!sel && L.length && ancho) { history.replaceState(null, "", `#/org/mensajes/${encodeURIComponent(L[0].id)}`); return mensajes({ ...ctx, args: [L[0].id] }); }
  const equipo = [...new Set([S.nombre, ...O.msjs.map((x) => x.asignado), ...O.respuestas.map((r) => r.por)].filter(Boolean))];
  const item = (c) => `<a class="ci ${c.id === sel?.id ? "on" : ""} ${c.estado}" href="#/org/mensajes/${encodeURIComponent(c.id)}">
      ${avatar(c)}
      <span class="cb"><span class="c1"><b>${esc(autorDe(c))}</b><time>${hace(c.en).replace("hace ", "")}</time></span>
      <span class="c2">${esc(corto(c.ultimo.texto, 70)) || "(sin texto)"}</span>
      <span class="c3">${redTag(c.red)}<span>${c.tipo === "mensaje" ? "Privado" : "Comentario"}</span>${c.asignado ? `<span>· ${esc(c.asignado.split(" ")[0])}</span>` : ""}${c.espera != null && c.espera > 24 ? `<span class="ew tarde">espera ${espera(c.espera)}</span>` : ""}</span></span></a>`;
  const lista = `<div class="ilist"><div class="ihead"><div class="carp">${CARPETAS.map(([k, t]) => `<button data-carp="${k}" class="${MS.carpeta === k ? "on" : ""}">${t}<span>${cuenta(k)}</span></button>`).join("")}</div>
      <div class="isearch">${icon("buscar", 15)}<input id="q" placeholder="Buscar persona o texto" value="${esc(MS.q)}" aria-label="Buscar"></div>
      <div class="iopts"><div class="seg sm">${[["", "Todo"], ["comentario", "Comentarios"], ["mensaje", "Privados"]].map(([k, t]) => `<button data-tipo="${k}" class="${MS.tipo === k ? "on" : ""}">${t}</button>`).join("")}</div>
        ${MS.carpeta === "pendiente" ? `<button class="lnk" id="orden">${MS.recientes ? "Más nuevos primero" : "Más antiguos primero"}</button>` : ""}</div></div>
    <div class="iscroll" id="iscroll">${L.length ? L.map(item).join("") : `<div class="empty small"><h3>${MS.carpeta === "pendiente" ? "Nada sin responder" : "Sin mensajes"}</h3><p>${MS.q ? "Prueba con otra búsqueda." : MS.carpeta === "pendiente" ? "Todo lo que llegó está respondido o archivado." : "No hay mensajes en esta carpeta."}</p></div>`}</div></div>`;
  let centro = `<div class="ithread vacio"><div class="empty"><span class="bigic">${icon("bandeja", 28)}</span><h3>Elige un mensaje</h3><p>J y K para moverte · R para responder · E para archivar</p></div></div>`, lado = "";
  if (sel) {
    const pr = puedeResponder(O, sel), url = sel.pub?.enlace || o.red(sel.red).url;
    const burbujas = sel.msgs.map((x) => `<div class="msg ${x.de_marca ? "nos" : ""}"><div class="mtx">${esc(x.texto) || "<i>(sin texto: puede ser un sticker o una imagen)</i>"}</div><div class="mm">${x.de_marca ? esc(x.autor || "Neisstech") : esc(x.autor || autorDe(sel))} · ${fechaHora(x.en)}${x.de_marca ? ` · <button class="mborrar" data-borrar="${esc(x.id)}" title="${x.tipo === "mensaje" ? "Quitar de la plataforma" : "Borrar el comentario en la red"}">Borrar</button>` : ""}</div></div>`).join("");
    const respondidoPor = sel.items.find((x) => x.respondido_por);
    centro = `<div class="ithread"><div class="thead">${ancho ? "" : `<a class="btn ghost ic" href="#/org/mensajes" aria-label="Volver">${icon("atras")}</a>`}${avatar(sel)}
        <div class="tt"><b>${esc(autorDe(sel))}</b><span>${redTag(sel.red)} ${sel.tipo === "mensaje" ? "Mensaje privado" : "Comentario"} · ${fechaHora(sel.primero.en)}</span></div>
        <div class="ta"><select class="ctl sm" id="asig" aria-label="Asignar a"><option value="">Sin asignar</option>${equipo.map((p) => `<option ${sel.asignado === p ? "selected" : ""}>${esc(p)}</option>`).join("")}</select>
          ${sel.estado === "archivado" ? `<button class="btn sm" data-est="pendiente">Sacar de archivados</button>` : `<button class="btn sm ghost" data-est="archivado" title="Archivar (E)">${icon("archivar", 15)} Archivar</button>`}
          ${sel.estado === "pendiente" ? `<button class="btn sm ghost" data-est="respondido" title="Ya se respondió por otro lado">${icon("check", 15)} Marcar respondido</button>` : sel.estado === "respondido" ? `<button class="btn sm ghost" data-est="pendiente">Volver a sin responder</button>` : ""}</div></div>
      <div class="tbody" id="tbody">${sel.pub ? `<a class="tpost" href="${esc(sel.pub.enlace)}" target="_blank" rel="noopener">${mini(sel.pub)}<span><small>Comentó en la publicación del ${fecha(sel.pub.f, true)}</small>${esc(corto(sel.pub.texto, 140)) || tipoT(sel.pub.tipo)}</span>${icon("enlace", 14)}</a>` : ""}
        ${burbujas}${sel.estado === "respondido" && respondidoPor ? `<div class="tnote">${icon("check", 14)} Respondido por ${esc(respondidoPor.respondido_por)}${respondidoPor.respondido_en ? " · " + fechaHora(respondidoPor.respondido_en) : ""}</div>` : ""}</div>
      ${sel.sugerencia ? `<div class="tsug">${icon("ia", 15)}<div><small>Borrador de la IA · hay que editarlo antes de enviar</small><p>${esc(sel.sugerencia.texto)}</p></div><button class="btn sm" id="usar">Usar</button><button class="btn sm ghost" id="desc">Descartar</button></div>` : ""}
      ${sel.estado === "archivado" ? "" : pr ? `<div class="tcomp"><textarea id="resp" rows="3" placeholder="Responder como Neisstech…"></textarea><div class="tcb"><span class="muted small">Sale con la cuenta de Neisstech y queda registrado que la escribiste tú · ⌘ Enter envía</span><button class="btn pri" id="enviar">${icon("enviar", 15)} Responder</button></div></div>`
        : `<div class="tcomp no"><div><b>Responder desde aquí todavía no está activo en ${o.red(sel.red).t}.</b><span>Falta el permiso de Meta que entrega quién comentó y deja responder (ver Cuentas). Mientras tanto, responde en la red y márcalo aquí.</span></div><div class="tcb"><a class="btn pri" href="${esc(url)}" target="_blank" rel="noopener">Abrir en ${o.red(sel.red).t}</a>${sel.estado === "pendiente" ? `<button class="btn" data-est="respondido">Ya lo respondí</button>` : ""}</div></div>`}</div>`;
    const otros = sel.autor ? C.filter((c) => c.autor === sel.autor && c.id !== sel.id) : [];
    lado = `<aside class="ictx"><div class="cx"><h4>Publicación</h4>${sel.pub ? `<a class="cxp" href="${esc(sel.pub.enlace)}" target="_blank" rel="noopener">${mini(sel.pub)}</a><div class="cxm"><span>${icon("corazon", 14)} ${n(sel.pub.m?.likes)}</span><span>${icon("coment", 14)} ${n(sel.pub.m?.comentarios)}</span>${sel.pub.m?.vistas != null ? `<span>${icon("ojo", 14)} ${n(sel.pub.m.vistas)}</span>` : ""}</div><small class="muted">${tipoT(sel.pub.tipo)} · ${fecha(sel.pub.f, true)}</small>` : `<p class="muted small">Mensaje privado, sin publicación.</p>`}</div>
      <div class="cx"><h4>Nota interna</h4><textarea id="nota" rows="3" placeholder="Solo la ve el equipo. Ej.: es lead, se derivó a César.">${esc(sel.nota || "")}</textarea></div>
      <div class="cx"><h4>Estado</h4><div class="cxl"><span>${sel.estado === "pendiente" ? `<b class="tarde">Sin responder</b> · espera ${espera(sel.espera)}` : sel.estado === "respondido" ? "Respondido" : "Archivado"}</span><span>${sel.asignado ? "Asignado a " + esc(sel.asignado) : "Sin asignar"}</span></div></div>
      ${otros.length ? `<div class="cx"><h4>Otros mensajes de ${esc(sel.autor)}</h4>${otros.slice(0, 5).map((c) => `<a class="cxo" href="#/org/mensajes/${encodeURIComponent(c.id)}">${esc(corto(c.ultimo.texto, 60))}<small>${fecha(c.f, true)}</small></a>`).join("")}</div>` : ""}</aside>`;
  }
  const html = `<div class="inbox ${sel ? "consel" : ""}">${lista}${centro}${lado}</div>`;
  return { html, crumbs: `<b>Mensajes</b>`, tools: barra(S, { periodo: false }), wire: (el, tl) => {
    conectarBarra(tl, render); teclas = null;
    const sc = el.querySelector("#iscroll"); if (sc) { sc.scrollTop = MS.scroll; sc.addEventListener("scroll", () => (MS.scroll = sc.scrollTop)); const on = el.querySelector(".ci.on"); if (on && (on.offsetTop < sc.scrollTop || on.offsetTop > sc.scrollTop + sc.clientHeight - 60)) sc.scrollTop = on.offsetTop - 80; }
    const tb = el.querySelector("#tbody"); if (tb) tb.scrollTop = tb.scrollHeight;
    el.querySelectorAll("[data-carp]").forEach((b) => (b.onclick = () => { MS.carpeta = b.dataset.carp; MS.scroll = 0; nav("#/org/mensajes"); }));
    el.querySelectorAll("[data-tipo]").forEach((b) => (b.onclick = () => { MS.tipo = b.dataset.tipo; MS.scroll = 0; nav("#/org/mensajes"); }));
    el.querySelector("#orden")?.addEventListener("click", () => { MS.recientes = !MS.recientes; render(); });
    const q = el.querySelector("#q"); let tq; q.addEventListener("input", () => { clearTimeout(tq); tq = setTimeout(async () => { MS.q = q.value; MS.scroll = 0; await render(); const z = document.getElementById("q"); z?.focus(); z?.setSelectionRange(z.value.length, z.value.length); }, 220); });
    if (!sel) return;
    const siguiente = () => { const i = L.findIndex((c) => c.id === sel.id); return L[i + 1] || L[i - 1] || null; };
    // Cambiar estado: se ve al instante y después se guarda en el servidor
    const estado = async (e) => {
      const sale = MS.carpeta !== "todos" && !enCarpeta({ ...sel, estado: e }, MS.carpeta, S), sig = sale ? siguiente() : sel;
      for (const x of sel.items) { x.estado = e; if (e === "respondido") { x.respondido_por ||= S.nombre + " (marcado a mano)"; x.respondido_en ||= new Date().toISOString(); } }
      nav(sig ? `#/org/mensajes/${encodeURIComponent(sig.id)}` : "#/org/mensajes");
      try { for (const x of sel.items) await api(`/org/msj/${encodeURIComponent(x.id)}`, { method: "POST", body: { estado: e } }); aviso(e === "archivado" ? "Archivado" : e === "respondido" ? "Marcado como respondido" : "Volvió a sin responder"); }
      catch (err) { aviso(err.message, true); await recargarOrg(); render(); }
    };
    el.querySelectorAll("[data-est]").forEach((b) => (b.onclick = () => estado(b.dataset.est)));
    el.querySelector("#asig").onchange = async (e) => { const v = e.target.value || null; for (const x of sel.items) x.asignado = v; render(); try { for (const x of sel.items) await api(`/org/msj/${encodeURIComponent(x.id)}`, { method: "POST", body: { asignado: v || "" } }); aviso(v ? `Asignado a ${v}` : "Sin asignar"); } catch (err) { aviso(err.message, true); } };
    // Borrar lo nuestro: el comentario se borra en la red; un privado solo se quita de aquí (Meta no deja anularlo por API).
    el.querySelectorAll("[data-borrar]").forEach((bt) => bt.onclick = async () => {
      const x = sel.msgs.find((m) => m.id === bt.dataset.borrar); if (!x) return;
      const dm = x.tipo === "mensaje";
      if (!confirm(dm ? "Meta no permite borrar mensajes privados desde aquí: el cliente lo seguirá viendo. Para anularlo, hazlo desde la app de Instagram o Messenger.\n\n¿Quitarlo solo de la plataforma?" : `¿Borrar este comentario de ${x.red === "instagram" ? "Instagram" : x.red === "facebook" ? "Facebook" : "YouTube"}? No se puede deshacer.`)) return;
      bt.disabled = true; bt.textContent = "Borrando…";
      try { await api("/org/borrar", { method: "POST", body: { id: x.id, solo_aqui: dm } }); aviso(dm ? "Quitado de la plataforma" : "Comentario borrado"); await recargarOrg(); render(); }
      catch (err) { aviso(err.message, true); bt.disabled = false; bt.textContent = "Borrar"; }
    });
    const nota = el.querySelector("#nota"); nota?.addEventListener("change", async () => { sel.ultimo.nota = nota.value; try { await api(`/org/msj/${encodeURIComponent(sel.ultimo.id)}`, { method: "POST", body: { nota: nota.value } }); aviso("Nota guardada"); } catch (err) { aviso(err.message, true); } });
    const ta = el.querySelector("#resp"); let sugId = null;
    el.querySelector("#usar")?.addEventListener("click", () => { sugId = sel.sugerencia.id; ta.value = sel.sugerencia.texto; ta.focus(); });
    el.querySelector("#desc")?.addEventListener("click", async () => { await api(`/org/sug/${sel.sugerencia.id}/estado`, { method: "POST", body: { estado: "descartada" } }); await recargarOrg(); render(); });
    const enviar = async () => {
      const t = ta.value.trim(); if (!t) return ta.focus();
      const b = el.querySelector("#enviar"); b.disabled = true; b.textContent = "Enviando…";
      try { await api("/org/responder", { method: "POST", body: { id: sel.ultimo.id, texto: t, sugerencia_id: sugId } }); aviso("Respuesta publicada"); const sig = siguiente(); await recargarOrg(); nav(sig && MS.carpeta === "pendiente" ? `#/org/mensajes/${encodeURIComponent(sig.id)}` : location.hash); }
      catch (err) { aviso(err.message, true); b.disabled = false; b.innerHTML = `${icon("enviar", 15)} Responder`; }
    };
    el.querySelector("#enviar")?.addEventListener("click", enviar);
    ta?.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); enviar(); } });
    teclas = (e) => {
      if (e.target.closest("input,textarea,select") || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = L.findIndex((c) => c.id === sel.id);
      if (e.key === "j" && L[i + 1]) nav(`#/org/mensajes/${encodeURIComponent(L[i + 1].id)}`);
      else if (e.key === "k" && i > 0) nav(`#/org/mensajes/${encodeURIComponent(L[i - 1].id)}`);
      else if (e.key === "e" && sel.estado !== "archivado") estado("archivado");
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
