// Marketing Neisstech — dos sistemas en una app: Marketing (Dashboard + Presentación) y Orgánico (redes, bandeja y respuestas).
// Arranque, sesión, navegación por sistema y filtros globales.
import * as m from "./motor.js";
import { esc, icon, aviso, hace, fecha } from "./ui.js";
import * as T from "./v-tablero.js";
import * as PL from "./v-planes.js";
import * as IN from "./v-informes.js";
import * as PR from "./v-presentar.js";
import * as OV from "./v-organico.js";
import * as RE from "./v-reuniones.js";
import * as CO from "./v-costos.js";
import * as VE from "./v-ventas.js";
import * as om from "./org-motor.js";

export const API = "https://neisstech-campanas-api.maxpino.workers.dev";
const LS = { tok: "nt-mk-token", nom: "nt-mk-nombre", fil: "nt-mk-filtros" };
export const S = { token: localStorage.getItem(LS.tok) || "", nombre: localStorage.getItem(LS.nom) || "", datos: null, M: null, costos: {}, costosDoc: null, fil: { per: "todo", servicio: "", ...JSON.parse(localStorage.getItem(LS.fil) || "{}") } };
const app = document.getElementById("app");

export async function api(ruta, { method = "GET", body, raw, headers = {} } = {}) {
  const r = await fetch(API + ruta, { method, headers: { ...(raw ? {} : { "Content-Type": "application/json" }), ...(S.token ? { Authorization: "Bearer " + S.token } : {}), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && !ruta.startsWith("/p/")) { salir(); throw new Error("Sesión vencida"); }
  if (!r.ok && r.status !== 409) throw new Error(d.error || `Error ${r.status}`);
  return { ...d, _status: r.status };
}
export const filtro = (extra = {}) => ({ ...m.periodo(S.fil.per), campanas: null, servicio: S.fil.servicio, plataforma: "todas", ...extra });
export const nav = (h) => { if (location.hash === h) render(); else location.hash = h; };
function salir() { localStorage.removeItem(LS.tok); S.token = ""; S.datos = null; entrar(); }

// ── Entrada ──
function entrar(error = "") {
  app.innerHTML = `<div class="login"><form class="lcard" autocomplete="on">
    <img src="logo.svg" alt="Neisstech"><h1>Optimizo Marketing</h1><p>Campañas pagadas y redes orgánicas de Neisstech.</p>
    <label for="nom">Tu nombre</label><input id="nom" name="nombre" required value="${esc(S.nombre)}" placeholder="Para firmar lo que edites" autocomplete="name">
    <label for="cl">Clave del equipo</label><input id="cl" type="password" name="password" required autocomplete="current-password">
    <p class="err">${esc(error)}</p><button class="btn pri">Entrar</button><div class="by-opt"><span>by</span><img src="optimizo-logo.svg" alt="Optimizo"></div></form></div>`;
  const f = app.querySelector("form"); (S.nombre ? f.cl : f.nom).focus();
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); const b = f.querySelector("button"); b.disabled = true; b.textContent = "Entrando…";
    try { const r = await api("/auth", { method: "POST", body: { clave: f.cl.value, nombre: f.nom.value.trim() } }); S.token = r.token; S.nombre = r.nombre; localStorage.setItem(LS.tok, r.token); localStorage.setItem(LS.nom, r.nombre); await cargar(); }
    catch (err) { entrar(err.message === "Clave incorrecta" ? "Esa clave no es. Pídesela a Max." : err.message); }
  });
}
export async function cargar() {
  app.innerHTML = `<div class="arranque"><img src="logo.svg" alt=""></div>`;
  const [d, c, v] = await Promise.all([api("/datos"), api("/doc/costos/servicios"), api("/doc/config/ventas")]);
  S.datos = d; S.costosDoc = c.doc; S.costos = c.doc?.datos?.servicios || {}; S.ventasDoc = v.doc;
  S.M = m.prepara(d); S.M.costos = S.costos; S.M.ajustes = v.doc?.datos?.negocios || {}; m.aplicaAjustes(S.M, S.M.ajustes, c.doc?.datos?.unidades);
  pintarShell(); render();
}
export async function recargarDatos() { const d = await api("/datos"); S.datos = d; S.M = m.prepara(d); S.M.costos = S.costos; S.M.ajustes = S.ventasDoc?.datos?.negocios || {}; m.aplicaAjustes(S.M, S.M.ajustes, S.costosDoc?.datos?.unidades); }
export async function recargarOrg() { const d = await api("/org"); S.org = d; S.O = om.prepara(d); }

// ── Rutas: dos sistemas, cada uno con su barra lateral ──
// Todas las vistas de Marketing (la barra muestra solo MENU; el resto se alcanza con pestañas dentro de su grupo)
const RUTAS = [
  { k: "panorama", t: "Panorama", v: T.panorama },
  { k: "campanas", t: "Campañas", v: T.campanas },
  { k: "leads", t: "Leads", v: T.leads }, { k: "embudos", t: "Embudos", v: T.embudos }, { k: "origen", t: "Origen", v: RE.origen }, { k: "reuniones", t: "Reuniones", v: RE.reuniones }, { k: "remarketing", t: "Remarketing", v: T.remarketing },
  { k: "ventas", t: "Ventas", v: VE.ventas }, { k: "costos", t: "Costos", v: CO.costos },
  { k: "planes", t: "Planes", v: PL.lista }, { k: "informes", t: "Informes a gerencia", v: IN.lista },
  { k: "definiciones", t: "Cómo se mide", v: T.definiciones },
];
// Barra lateral de Marketing: 5 entradas. Cada una agrupa sus vistas en pestañas.
const MENU = [
  { k: "panorama", t: "Panorama", i: "panorama", grupo: ["panorama"] },
  { k: "campanas", t: "Campañas", i: "campana", grupo: ["campanas", "c"], sub: true },
  { k: "leads", t: "Leads", i: "leads", grupo: ["leads", "embudos", "origen", "reuniones", "remarketing"] },
  { k: "ventas", t: "Ventas", i: "check", grupo: ["ventas", "costos"] },
  { k: "planes", t: "Planificación", i: "plan", grupo: ["planes", "informes", "plan", "informe"] },
];
const PESTANAS = { leads: [["leads", "Leads"], ["embudos", "Embudos"], ["origen", "Origen"], ["reuniones", "Reuniones"], ["remarketing", "Remarketing"]], ventas: [["ventas", "Ventas"], ["costos", "Costos"]], planes: [["planes", "Planes"], ["informes", "Informes a gerencia"]] };
const grupoDe = (k) => Object.keys(PESTANAS).find((g) => PESTANAS[g].some(([x]) => x === k));
const RUTAS_ORG = [
  { k: "resumen", t: "Resumen", i: "panorama", v: OV.resumen },
  { k: "mensajes", t: "Mensajes", i: "bandeja", v: OV.mensajes, cnt: true },
  { k: "publicaciones", t: "Publicaciones", i: "cuadricula", v: OV.publicaciones },
  { k: "analisis", t: "Análisis", i: "analisis", v: OV.analisis },
  { k: "cuentas", t: "Cuentas", i: "cuentas", v: OV.cuentas, oculto: true },
];
const ORG_VIEJAS = { panorama: "resumen", bandeja: "mensajes", contenido: "analisis", conexiones: "cuentas", red: "publicaciones", publicacion: "publicaciones" };
const OTRAS = { c: T.campana, plan: PL.editor, informe: IN.editor };
function ruta() {
  let h = decodeURIComponent(location.hash.slice(1));
  const vieja = /^c-(\d+)(?:-(\w+))?$/.exec(h); if (vieja) { h = `/c/${vieja[1]}/${vieja[2] || "creativos"}`; history.replaceState(null, "", "#" + h); }   // enlaces de la plataforma anterior
  const [hh, q] = h.split("?"); h = hh;
  if (q) {   // vuelta de una conexión (p. ej. Google): se avisa y se limpia la dirección
    const p = new URLSearchParams(q); history.replaceState(null, "", "#" + h);
    setTimeout(() => p.get("conectado") ? (aviso("YouTube conectado. Sincronizando…"), api("/org/actualizar", { method: "POST" }).then(recargarOrg).then(render).catch(() => {})) : p.get("error") && aviso("No se pudo conectar: " + p.get("error"), true), 300);
  }
  const seg = h.replace(/^\//, "").split("/").filter(Boolean);
  return { k: seg[0] || "panorama", args: seg.slice(1) };
}
function pintarShell() {
  app.innerHTML = `<div class="shell"><aside class="side" id="side"><a class="brand" href="#/panorama"><img src="logo.svg" alt="Neisstech"><span id="brandsub">Optimizo<br>Marketing</span></a>
    <div class="sistema" role="tablist" aria-label="Sistema"><a href="#/panorama" id="sis-mkt" role="tab">Marketing</a><a href="#/org/resumen" id="sis-org" role="tab">Orgánico</a></div><nav class="nav" id="nav"></nav>
    <div class="sidefoot"><div class="row"><span>${esc(S.nombre)}</span><button id="salir">Salir</button></div><div class="row" id="frescura"></div><div class="row"><a id="pielink"></a></div><a class="by-opt" href="https://optimizo.ai" target="_blank" rel="noopener"><span>by</span><img src="optimizo-logo.svg" alt="Optimizo"></a></div></aside>
    <main class="main" id="main"><header class="top"><button class="btn ghost ic menu" id="menu" aria-label="Menú">${icon("menu")}</button><div class="crumbs" id="crumbs"></div><div class="tools" id="tools"></div></header><div class="content" id="content"></div></main></div>`;
  app.querySelector("#salir").onclick = salir;
  app.querySelector("#menu").onclick = () => app.querySelector("#side").classList.toggle("open");
  const ing = S.datos.ingesta;
  app.querySelector("#frescura").innerHTML = ing ? `<span title="Meta, ARM y Zoho se recogen una vez al día (07:30)">Datos ${hace(ing.en)}</span><span>${fecha(ing.en.slice(0, 10))}</span>` : "Sin datos aún";
}
function pintarNav(k, args) {
  const org = k === "org", v = args[0] || "resumen";
  document.getElementById("sis-mkt").className = org ? "" : "on"; document.getElementById("sis-org").className = org ? "on" : "";
  document.getElementById("sis-mkt").setAttribute("aria-selected", !org); document.getElementById("sis-org").setAttribute("aria-selected", org);
  if (org) {
    const pend = S.O ? om.conversaciones(S.O).filter((c) => c.estado === "pendiente").length : 0;
    document.getElementById("nav").innerHTML = RUTAS_ORG.filter((r) => !r.oculto).map((r) => `<a href="#/org/${r.k}" class="${v === r.k || (r.k === "publicaciones" && v === "publicacion") ? "on" : ""}">${icon(r.i)}<span class="t">${r.t}</span>${r.cnt && pend ? `<span class="badge">${pend}</span>` : ""}</a>`).join("");
    return;
  }
  // En la barra solo las campañas encendidas; las pasadas viven en Campañas (y la que estás mirando se muestra aunque esté apagada).
  const cs = S.M.campanas.filter((c) => c.estado === "ACTIVE" || (k === "c" && args[0] === c.id)).sort((a, b) => (b.desde || "").localeCompare(a.desde || ""));
  document.getElementById("nav").innerHTML = MENU.map((r) => `<a href="#/${r.k}" class="${r.grupo.includes(k) ? "on" : ""}">${icon(r.i)}<span class="t">${r.t}</span>${r.k === "campanas" ? `<span class="cnt">${S.M.campanas.length}</span>` : ""}</a>` +
    (r.sub ? cs.map((c) => `<a class="sub ${k === "c" && args[0] === c.id ? "on" : ""}" href="#/c/${c.id}/resumen" title="${esc(c.nombre)}"><span class="dot ${c.estado === "ACTIVE" ? "on" : ""}"></span><span class="t">${esc(c.nombre.replace(/ \| Leads/, ""))}</span></a>`).join("") : "")).join("");
}
// Filtros globales (período y servicio) para las vistas de medición
export function herramientasFiltro({ servicio = true } = {}) {
  const P = [["todo", "Todo el historial"], ["7d", "Últimos 7 días"], ["30d", "Últimos 30 días"], ["90d", "Últimos 90 días"], ["sem", "Esta semana"], ["sem-1", "Semana pasada"], ["mes", "Este mes"], ["mes-1", "Mes pasado"]];
  const custom = /_/.test(S.fil.per);
  const servs = [...new Set(S.M.campanas.map((c) => c.servicio).filter(Boolean))];
  return `<select class="ctl" id="f-per" aria-label="Período">${P.map(([k, t]) => `<option value="${k}" ${S.fil.per === k ? "selected" : ""}>${t}</option>`).join("")}<option value="custom" ${custom ? "selected" : ""}>Rango…</option></select>
    ${custom ? `<input class="ctl" type="date" id="f-d" value="${S.fil.per.split("_")[0]}"><input class="ctl" type="date" id="f-h" value="${S.fil.per.split("_")[1]}">` : ""}
    ${servicio ? `<select class="ctl" id="f-serv" aria-label="Servicio"><option value="">Todos los servicios</option>${servs.map((s) => `<option value="${s}" ${S.fil.servicio === s ? "selected" : ""}>${esc(m.nombreServicio(S.M, s))}</option>`).join("")}</select>` : ""}
    <select class="ctl" disabled title="Google Ads, TikTok Ads y LinkedIn Ads se conectan con el mismo modelo"><option>Meta Ads</option></select>`;
}
function conectarFiltro(el) {
  const g = () => { localStorage.setItem(LS.fil, JSON.stringify(S.fil)); render(); };
  el.querySelector("#f-per")?.addEventListener("change", (e) => { if (e.target.value === "custom") { const p = m.periodo("30d"); S.fil.per = `${p.desde}_${p.hasta}`; } else S.fil.per = e.target.value; g(); });
  const dh = () => { const d = el.querySelector("#f-d").value, h = el.querySelector("#f-h").value; if (d && h && d <= h) { S.fil.per = `${d}_${h}`; g(); } };
  el.querySelector("#f-d")?.addEventListener("change", dh); el.querySelector("#f-h")?.addEventListener("change", dh);
  el.querySelector("#f-serv")?.addEventListener("change", (e) => { S.fil.servicio = e.target.value; g(); });
  el.querySelector("#f-red")?.addEventListener("change", (e) => { OV.OF.red = e.target.value; render(); });
}

let ultimo = "", turno = 0;
// Pie de la barra: cuándo se actualizaron los datos y el botón para actualizar a mano (además de la corrida diaria)
let esperandoPedido = null;
function pintarFrescura(org) {
  const el = document.getElementById("frescura"); if (!el) return;
  const fr = org ? S.O?.corrida?.en : S.datos.ingesta?.en;
  el.innerHTML = `<span title="${org ? "Se actualiza solo todos los días a las 07:40" : "Se actualiza solo todos los días a las 07:30"}">${esperandoPedido && !org ? "Actualizando…" : fr ? `Datos ${hace(fr)}` : "Sin datos aún"}</span><button id="refrescar" ${esperandoPedido && !org ? "disabled" : ""}>Actualizar</button>`;
  el.querySelector("#refrescar").onclick = () => (org ? actualizarOrg() : actualizarMarketing());
}
async function actualizarOrg() {
  const b = document.getElementById("refrescar"); b.disabled = true; b.textContent = "Actualizando…";
  try { await api("/org/actualizar", { method: "POST" }); await recargarOrg(); aviso("Redes actualizadas"); render(); } catch (e) { aviso(e.message, true); pintarFrescura(true); }
}
async function actualizarMarketing() {
  try { const r = await api("/actualizar", { method: "POST" }); esperandoPedido = r.pedido?.en || new Date().toISOString(); pintarFrescura(false); aviso("Actualizando Meta, ARM, Zoho y Nexor: tarda unos minutos."); vigilarPedido(); } catch (e) { aviso(e.message, true); }
}
async function vigilarPedido() {
  if (!esperandoPedido) return;
  try {
    const r = await api("/actualizar");
    if (r.pedido?.estado === "listo" || (r.ultima && r.ultima > esperandoPedido)) { esperandoPedido = null; await recargarDatos(); aviso("Métricas actualizadas"); render(); return; }
    if (r.pedido?.estado === "error") { esperandoPedido = null; aviso("La actualización falló: " + (r.pedido.error || ""), true); pintarFrescura(false); return; }
    if (Date.now() - new Date(esperandoPedido) > 25 * 60e3) { esperandoPedido = null; aviso("La actualización no partió: el Mac del recolector debe estar apagado o sin conexión.", true); pintarFrescura(false); return; }
  } catch {}
  setTimeout(vigilarPedido, 20000);
}
export async function render() {
  const { k, args } = ruta();
  if (k === "p") return PR.publica(app, args[0]);
  if (!S.token) return entrar();
  if (!S.datos) return cargar().catch((e) => entrar(e.message));
  if (k === "org" && ORG_VIEJAS[args[0]]) { history.replaceState(null, "", "#/org/" + ORG_VIEJAS[args[0]]); return render(); }
  if (k === "org" && !S.O) { try { await recargarOrg(); } catch (e) { aviso(e.message, true); } }
  if (!document.getElementById("content")) pintarShell();
  pintarNav(k, args);
  document.getElementById("side").classList.remove("open");
  const org = k === "org", r = org ? RUTAS_ORG.find((x) => x.k === (args[0] || "resumen")) || RUTAS_ORG[0] : RUTAS.find((x) => x.k === k), v = r?.v || OTRAS[k] || T.panorama;
  pintarFrescura(org);
  const pl = document.getElementById("pielink"); pl.href = org ? "#/org/cuentas" : "#/definiciones"; pl.textContent = org ? "Cuentas conectadas" : "Cómo se mide"; pl.className = (org ? args[0] === "cuentas" : k === "definiciones") ? "on" : "";
  document.title = (org ? "Orgánico" : "Marketing") + " · Neisstech";
  const cont = document.getElementById("content"), tools = document.getElementById("tools"), crumbs = document.getElementById("crumbs");
  await Promise.all([PL.vaciar(), IN.vaciarInforme()]);   // lo que quedó escrito se guarda antes de cambiar de vista
  const clave = location.hash, yo = ++turno;
  const cambia = ultimo !== k + args.join("/");
  const espera = cambia ? setTimeout(() => { cont.innerHTML = `<div class="empty"><div class="arranque" style="min-height:40vh"><img src="logo.svg" alt="Cargando"></div></div>`; cont.removeAttribute("data-ruta"); }, 150) : null;
  try {
    const ctx = { S, M: S.M, O: S.O, args: org ? args.slice(1) : args, api, nav, filtro, render, recargarOrg };
    const out = await v(ctx);
    clearTimeout(espera);
    if (yo !== turno) return;   // empezó otra vista mientras esta cargaba
    crumbs.innerHTML = out.crumbs || `<b>${esc(r?.t || "")}</b>`;
    tools.innerHTML = out.tools ?? herramientasFiltro(out.filtro || {}) + (out.toolsExtra || "");
    const g = !org && grupoDe(k);
    cont.innerHTML = (g ? `<nav class="gtabs" aria-label="Secciones">${PESTANAS[g].map(([x, t]) => `<a href="#/${x}" class="${x === k ? "on" : ""}">${t}</a>`).join("")}</nav>` : "") + out.html;
    conectarFiltro(tools);
    out.wire?.(cont, tools, ctx);
    cont.dataset.ruta = location.hash;
    if (cambia) document.getElementById("main").scrollTo({ top: 0 });
    ultimo = k + args.join("/");
  } catch (e) { clearTimeout(espera); console.error(e); crumbs.innerHTML = `<b>${esc(r?.t || "")}</b>`; tools.innerHTML = ""; cont.dataset.ruta = clave; cont.innerHTML = `<div class="empty"><h3>No se pudo cargar esta vista</h3><p>${esc(e.message)}</p></div>`; }
}
window.addEventListener("hashchange", render);
window.addEventListener("error", (e) => aviso("Error: " + e.message, true));
render();

// 16-dic (Max vio la versión vieja por la caché del navegador): cada 2 minutos y al volver a la pestaña se mira version.json
// (sin caché). Si el sitio publicado es más nuevo que el cargado, aparece un aviso para recargar con un clic.
(() => {
  const mia = +(document.getElementById("versiones")?.textContent.match(/\?v=(\d+)/)?.[1] || 0);
  if (!mia) return;
  let avisado = false;
  const mirar = async () => {
    if (avisado || document.hidden) return;
    try {
      const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" }); if (!r.ok) return;
      const { v } = await r.json(); if (!(+v > mia)) return;
      avisado = true; const b = document.createElement("button"); b.className = "nueva-version";
      b.innerHTML = `Hay una versión nueva del sistema <b>Recargar</b>`; b.onclick = () => location.reload(); document.body.append(b);
    } catch {}
  };
  setInterval(mirar, 120000); document.addEventListener("visibilitychange", mirar); setTimeout(mirar, 4000);
})();
