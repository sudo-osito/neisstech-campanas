// Planificación de campañas: planes → piezas (creativo + narrativa escrita por personas) → presentación a gerencia → campaña.
// Reglas: cerebro 08-presentaciones.md (qué va en el slide) y 07-hooks-ponderados.md (criterios y pesos).
import * as m from "./motor.js";
import { esc, icon, fecha, hace, aviso, modal, debounce, $, n, pct, x, kpi } from "./ui.js";
import { ZONAS, ratioDe } from "./zonas.js";
import { vistaPrevia } from "./afiche.js";
import { abrirPanel } from "./panel.js";
import { API, S as ST } from "./main.js";
import { deckPlan, contextoPrevio, casosMaria, recorridoDe, tipoPlan, metricasPlan, metricasAds } from "./v-presentar.js";

export const ESTADOS = [["borrador", "Borrador"], ["revision", "En revisión"], ["aprobado", "Aprobado"], ["campana", "Campaña"]];
const ETQ = { borrador: "Borrador", revision: "En revisión", cambios: "Con cambios pedidos", aprobado: "Aprobado", campana: "Campaña en Meta", descartado: "Descartado" };
const PILL = { borrador: "", revision: "blue", cambios: "warn", aprobado: "ok", campana: "on", descartado: "bad" };
export const CRIT = [["dolor", "Dolor del cargo", 30], ["espec", "Especificidad", 20], ["interr", "Interrupción", 20], ["claro", "Claro en 3 s", 15], ["voz", "Voz Neisstech", 15]];
export const puntaje = (h) => { const s = CRIT.reduce((t, [k, , w]) => t + ((+h.notas?.[k] || 0) / 5) * w, 0); return CRIT.every(([k]) => h.notas?.[k]) ? Math.round(s) : null; };
export const topHooks = (p) => [...(p.hooks || [])].filter((h) => h.texto?.trim()).sort((a, b) => (puntaje(b) ?? -1) - (puntaje(a) ?? -1)).slice(0, 3);
export const medioURL = (c) => `${API}/m/${c}`;
// Miniatura liviana (JPEG ~480 px) para listas y grillas; si un medio aún no la tiene, la imagen cae al original y el video queda oscuro
export const miniURL = (c) => `${API}/m/${c}/mini`;
export const miniHTML = (md, cls = "") => `<img ${cls ? `class="${cls}"` : ""} loading="lazy" decoding="async" src="${miniURL(md.clave)}" alt="" ${md.tipo?.startsWith("video") ? `onerror="this.onerror=null;this.style.visibility='hidden'"` : `onerror="this.onerror=null;this.src='${medioURL(md.clave)}'"`}>`;
const uid = () => Math.random().toString(36).slice(2, 10);
const CAMPOS = [["estrategia", "Estrategia general del creativo", "Qué tiene que lograr esta pieza y por qué este enfoque."], ["angulo", "Ángulo", "Desde dónde se cuenta: el dolor, la escena o la comparación."],
  ["cargo", "Cargo al que se dirige", "Ej.: Jefe de bodega"], ["area", "Área", "Ej.: Operaciones / Logística"], ["caption", "Caption", "Texto que acompaña la publicación."], ["guion", "Guion del video", "Escena por escena: lo que se ve y lo que se escucha."]];
// 16-dic (Max): datos de marketer de cada creativo, para el resumen de creativos de la presentación
export const MKT_PZ = [["etapa", "Etapa del embudo", ["TOFU", "MOFU", "BOFU"]],
  ["angulo_tipo", "Tipo de ángulo", ["Error / problema", "Resultado / prueba", "Antes y después", "Comparación", "Educativo", "Testimonio", "Vitrina", "Oferta"]],
  ["rol", "En la campaña", ["Ganador que se queda", "Variante", "Nuevo", "A prueba"]]];
// Lo que dice el estático (su «guion»): se pide solo cuando la pieza no es video
CAMPOS.push(["contexto_card", "Contexto (sale en el resumen de creativos)", "Lo que quieras contar de este creativo: por qué va, qué se espera, de dónde sale."]);
CAMPOS.push(["en_eyebrow", "Eyebrow", "Texto chico sobre el título. Ej.: Manejo de cargas"], ["en_titulo", "Título en la pieza", "El texto grande del creativo"], ["en_bajada", "Bajada", "La frase de apoyo bajo el título"], ["en_cta", "Botón (CTA)", "Ej.: Evalúa con nosotros"]);
// Dónde se publica la campaña: la presentación solo muestra estas ubicaciones
export const UBI_OPC = [["ig-reels", "Instagram Reels"], ["ig-stories", "Instagram Stories"], ["ig-feed", "Instagram Feed"], ["fb-reels", "Facebook Reels"], ["fb-stories", "Facebook Stories"], ["fb-feed", "Facebook Feed"], ["tt", "TikTok"], ["yt-shorts", "YouTube Shorts"], ["li-feed", "LinkedIn"]];
export function ubicacionesPlan(P) {
  const t = P.tecnica || {};
  if (Array.isArray(t.ubic) && t.ubic.length) return t.ubic;
  const s = String(t.ubicaciones || ""), out = [];
  const red = (nombre, pre) => { const m = new RegExp(nombre + "[^·]*", "i").exec(s); if (!m) return; for (const [k, w] of [["reels", "reels"], ["stories", "stories"], ["feed", "feed"]]) if (new RegExp(w, "i").test(m[0])) out.push(`${pre}-${k}`); };
  red("Instagram", "ig"); red("Facebook", "fb");
  if (/tiktok/i.test(s)) out.push("tt"); if (/youtube/i.test(s)) out.push("yt-shorts"); if (/linkedin/i.test(s)) out.push("li-feed");
  if (/Reels \+ Stories \+ Feed IG/i.test(s)) out.push("ig-reels", "ig-stories", "ig-feed");
  if (out.length) return [...new Set(out)];
  return (P.plataforma || "meta") === "meta" ? ["ig-reels", "ig-stories", "ig-feed", "fb-reels", "fb-stories", "fb-feed"] : UBI_OPC.map(([k]) => k);
}

export const estadoPill = (e) => `<span class="pill ${PILL[e] || ""}">${ETQ[e] || e}</span>`;

// Revisión antes de enviar: completo y sin texto de IA sin editar
export function revisar(plan) {
  const faltas = [];
  if (!plan.titulo?.trim()) faltas.push("El plan no tiene título.");
  if (!(plan.piezas || []).length) faltas.push("No hay piezas.");
  for (const [i, p] of (plan.piezas || []).entries()) {
    const nm = `Pieza ${i + 1}${p.nombre ? ` (${p.nombre})` : ""}`, f = [];
    if (!(p.medios || []).length) f.push("creativo");
    for (const [k, t] of CAMPOS) { if ((k === "guion" && p.formato !== "video") || k.startsWith("en_") || k === "contexto_card") continue; if (!String(p[k] || "").trim()) f.push(t.toLowerCase()); }
    if (topHooks(p).length < 3) f.push("3 hooks"); else if (topHooks(p).some((h) => puntaje(h) == null)) f.push("ponderar los hooks");
    if (f.length) faltas.push(`${nm}: falta ${f.join(", ")}.`);
    const ia = [...CAMPOS.map(([k]) => k).filter((k) => p.autor?.[k]?.ia && String(p[k] || "").trim() === String(p.autor[k].ia).trim()), ...(p.hooks || []).filter((h) => h.ia && String(h.texto || "").trim() === String(h.ia).trim()).map(() => "un hook")];
    if (ia.length) faltas.push(`${nm}: ${ia.join(", ")} sigue tal como lo sugirió la IA. Una persona tiene que escribirlo o editarlo.`);
  }
  return faltas;
}

// ════════════════ LISTA ════════════════
export async function lista({ api, nav, M }) {
  const { docs } = await api("/docs?tipo=plan");
  const card = (d) => { const p = d.datos, med = (p.piezas || []).flatMap((x) => x.medios || []).filter((x) => x.tipo?.startsWith("image")).slice(0, 4);
    return `<button class="pcard" data-id="${d.id}"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${estadoPill(d.estado)}<span class="small muted">${p.lanzamiento ? "lanza " + fecha(p.lanzamiento, true) : "sin fecha"}</span></div>
      <h3>${esc(d.titulo || "Sin título")}</h3><div class="meta"><span>${esc(m.nombreServicio(M, p.servicio))}</span><span>·</span><span>${(p.piezas || []).length} piezas</span><span>·</span><span>${esc(d.por)} ${hace(d.actualizado)}</span></div>
      ${med.length ? `<div class="thumbs">${med.map((x) => miniHTML(x)).join("")}</div>` : ""}</button>`; };
  const grupos = [["Por presentar y en revisión", docs.filter((d) => ["borrador", "revision", "cambios"].includes(d.estado))], ["Aprobados y campañas", docs.filter((d) => ["aprobado", "campana"].includes(d.estado))], ["Descartados", docs.filter((d) => d.estado === "descartado")]];
  return { crumbs: `<b>Planificación</b>`, tools: "",
    html: `<div class="hero"><div><h1>Planificación</h1></div><div class="acts"><button class="btn pri" id="nuevo">${icon("mas", 16)} Nuevo plan</button></div></div>
      ${docs.length ? grupos.filter(([, g]) => g.length).map(([t, g]) => `<section><div class="secthead"><h2>${t}</h2><span class="hint">${g.length}</span></div><div class="plist">${g.map(card).join("")}</div></section>`).join("")
        : `<div class="card"><div class="empty"><h3>Todavía no hay planes</h3><p>Un plan reúne las piezas de una campaña (video, estático o carrusel) con su estrategia, ángulo, cargo, área, hooks ponderados, caption y guion.</p><button class="btn pri" id="nuevo2">${icon("mas", 16)} Crear el primero</button></div></div>`}`,
    wire: (el) => { el.querySelectorAll(".pcard").forEach((b) => (b.onclick = () => nav(`#/plan/${b.dataset.id}`))); const nv = () => nuevoPlan({ api, nav, M }); el.querySelector("#nuevo")?.addEventListener("click", nv); el.querySelector("#nuevo2")?.addEventListener("click", nv); } };
}
function nuevoPlan({ api, nav, M }) {
  const servs = (ST.datos.catalogo || []);
  const { el, cerrar } = modal(`<h2>Nuevo plan de campaña</h2><form class="form" id="np"><div class="fl"><label>Nombre de la campaña</label><input name="t" required placeholder="Ej.: Pintura | Leads | Ene 2027"></div>
    <div class="row2"><div class="fl"><label>Servicio</label><select name="s">${servs.map((s) => `<option value="${s.codigo}">${esc(s.nombre)}</option>`).join("")}</select></div><div class="fl"><label>Lanzamiento previsto</label><input type="date" name="f"></div></div>
    <div class="fl"><label>Objetivo de negocio, en una frase</label><input name="o" placeholder="Ej.: 20 reuniones con jefes de bodega en enero"></div><div class="acts"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Crear</button></div></form>`);
  el.querySelector("#np").onsubmit = async (e) => { e.preventDefault(); const f = e.target; const id = "p" + Date.now().toString(36);
    const datos = { titulo: f.t.value.trim(), servicio: f.s.value, lanzamiento: f.f.value, objetivo: f.o.value.trim(), contexto: "", plataforma: "meta", piezas: [], tecnica: { utm: "utm_source=meta&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}", advantage: true, edad_min: 25 }, revisiones: [] };
    try { await api(`/doc/plan/${id}`, { method: "PUT", body: { datos, estado: "borrador", titulo: datos.titulo } }); cerrar(); nav(`#/plan/${id}`); } catch (er) { aviso(er.message, true); } };
}

// ════════════════ EDITOR ════════════════
// Estado de la vista: sección del plan, pieza abierta y sub-sección de la pieza (se conservan entre repintados)
let piezaSel = null, tabPlan = "campana", piezaAbierta = false, subPieza = "creativo";
// Guardado: una sola cola por plan y una sola versión vigente, para que el autoguardado y los guardados inmediatos nunca choquen entre sí.
const VERS = {}; let cola = Promise.resolve(), pendiente = null, alVaciar = null, CACHE_ED = null;
export const olvidarPlan = () => { CACHE_ED = null; };
export async function vaciar() { if (pendiente) { clearTimeout(pendiente); pendiente = null; await alVaciar?.(); } await cola; }
export async function editor({ S, M, args, api, nav, render }) {
  const id = args[0];
  await vaciar();   // primero termina lo que se estaba guardando; si no, se leería una versión vieja y el siguiente guardado la reviviría (hooks que «volvían» al borrarlos)
  // Los cuatro datos del plan se piden al entrar o cuando algo los cambia; el resto de los clics repinta desde memoria (antes cada clic tardaba ~0,8 s)
  if (!CACHE_ED || CACHE_ED.id !== id || Date.now() - CACHE_ED.t > 120000) { const [a, b, c, d] = await Promise.all([api(`/doc/plan/${id}`), api(`/sugerencias?plan=${id}`), api(`/comentarios?tipo=plan&ref=${id}`), api(`/enlaces?ref=${id}`)]); CACHE_ED = { id, t: Date.now(), doc: a.doc, sugerencias: b.sugerencias, comentarios: c.comentarios, enlaces: d.enlaces }; }
  const { doc, sugerencias, comentarios, enlaces } = CACHE_ED;
  if (!doc) return { html: `<div class="empty"><h3>Este plan no existe</h3><a class="btn" href="#/planes">Volver</a></div>`, tools: "" };
  const P = doc.datos; VERS[id] = Math.max(VERS[id] || 0, doc.version);
  P.piezas ||= []; if (!P.piezas.find((p) => p.id === piezaSel)) { piezaSel = P.piezas[0]?.id || null; piezaAbierta = false; }
  if (!["campana", "piezas", "publicacion", "maria", "revision"].includes(tabPlan)) tabPlan = "campana";
  const pz = P.piezas.find((p) => p.id === piezaSel);
  const pend = sugerencias.filter((s) => s.estado === "nueva"), comAb = comentarios.filter((c) => !c.resuelto);
  // Fase: la elige la persona con un clic (gerencia la mueve sola al aprobar o pedir cambios)
  const faseAct = doc.estado === "cambios" ? "revision" : doc.estado;
  const fases = `<div class="fases" role="group" aria-label="Fase del plan">${ESTADOS.map(([k, t]) => `<button data-fase="${k}" class="${faseAct === k ? "on" : ""}">${t}</button>`).join("")}</div>`;
  const SECC = [["campana", "Campaña"], ["piezas", `Piezas<span class="c">${P.piezas.length}</span>`], ["publicacion", "Publicación"], ["maria", "María"], ["revision", `Revisión${comAb.length ? `<span class="c">${comAb.length}</span>` : ""}`]];
  const tabs = `<nav class="secc">${SECC.map(([k, t], i) => `<a href="#" data-tab="${k}" class="${tabPlan === k ? "on" : ""}"><i>${i + 1}</i>${t}</a>`).join("")}</nav>`;

  const htmlPieza = (p) => {
    const sug = (campo) => pend.filter((s) => s.pieza_id === p.id && s.campo === campo).map((s) => `<div class="sug" data-sug="${s.id}"><div class="hd">${icon("ia", 13)} Sugerencia de la IA<span class="r"><button class="btn sm" data-usar="${s.id}">Usar y editar</button><button class="btn sm ghost" data-desc="${s.id}">Descartar</button></span></div><div>${esc(s.texto)}</div>${s.fuente && s.fuente !== "Claude" ? `<div class="small muted">${esc(s.fuente)}</div>` : ""}</div>`).join("");
    const campo = ([k, t, ph]) => { if (k === "guion" && p.formato !== "video") return ""; if (k.startsWith("en_") && p.formato === "video") return ""; const a = p.autor?.[k] || {}; const iaSin = a.ia && String(p[k] || "").trim() === String(a.ia).trim();
      return `<div class="fl ${iaSin ? "ia" : ""}"><label for="c-${k}">${t}${iaSin ? `<span class="iaflag">IA sin editar</span>` : ""}<span class="who">${a.por ? `${esc(a.por)} · ${hace(a.en)}` : ""}</span></label>
        <textarea id="c-${k}" data-campo="${k}" rows="${k === "guion" ? 8 : k === "caption" ? 4 : k.startsWith("en_") ? 1 : 2}" class="${k === "guion" ? "guion" : ""}" placeholder="${esc(ph)}">${esc(p[k] || "")}</textarea>${sug(k)}</div>`; };
    const hooks = [...(p.hooks || [])].map((h) => ({ h, s: puntaje(h) })).sort((a, b) => (b.s ?? -1) - (a.s ?? -1));
    const top = new Set(topHooks(p).map((h) => h.id));
    const hk = hooks.map(({ h, s }, i) => `<div class="hook ${top.has(h.id) ? "top" : ""}" data-hook="${h.id}"><div class="hd"><span class="rk">${i + 1}</span><span class="small muted">${h.ia && String(h.texto || "").trim() === String(h.ia).trim() ? `<span class="iaflag">IA sin editar</span>` : esc(h.por || "")}</span><span class="sc" title="Puntaje ponderado 0–100">${s ?? "—"}</span><button class="btn sm ghost ic" data-delhook="${h.id}" aria-label="Quitar hook">${icon("basura", 14)}</button></div>
      <textarea data-hooktxt="${h.id}" rows="1" placeholder="Escribe el hook: la primera frase o los primeros 3 segundos">${esc(h.texto || "")}</textarea>
      <div class="crit">${CRIT.map(([k, t, w]) => `<label><span title="${esc(t)} · peso ${w} %">${t} · ${w}%</span><div class="stars">${[1, 2, 3, 4, 5].map((v) => `<button type="button" class="${(+h.notas?.[k] || 0) >= v ? "on" : ""}" data-nota="${h.id}|${k}|${v}">${v}</button>`).join("")}</div></label>`).join("")}</div></div>`).join("");
    const ads = (p.anuncio_ids || []).map((i) => M.ad.get(i)).filter(Boolean);
    const real = ads.length ? m.meta(M, { ...m.periodo("todo"), campanas: null, servicio: "" }, ads) : null;
    const i = P.piezas.indexOf(p), prev = P.piezas[i - 1], sig = P.piezas[i + 1], ok = revisar({ titulo: "x", piezas: [p] }).length === 0;
    const SUB = [["creativo", "Creativo"], ["narrativa", "Narrativa"], ["hooks", `Hooks<span class="c">${(p.hooks || []).filter((h) => h.texto?.trim()).length}</span>`], ["textos", "Textos"], ["anuncios", `Anuncios en Meta${ads.length ? `<span class="c">${ads.length}</span>` : ""}`]];
    const cab = `<div class="pz-cab"><button class="btn ghost sm" id="volver">${icon("atras", 14)} Piezas</button><div class="pz-t"><b>${esc(p.nombre || `Pieza ${i + 1}`)}</b><span class="chk ${ok ? "ok" : "warn"}">${ok ? "lista" : "incompleta"}</span></div>
      <div class="pz-nav"><button class="btn ghost sm ic" data-ir-pz="${prev?.id || ""}" ${prev ? "" : "disabled"} aria-label="Pieza anterior">${icon("atras", 14)}</button><span>${i + 1} de ${P.piezas.length}</span><button class="btn ghost sm ic" data-ir-pz="${sig?.id || ""}" ${sig ? "" : "disabled"} aria-label="Pieza siguiente">${icon("flecha", 14)}</button></div></div>
      <nav class="subsecc">${SUB.map(([k, t]) => `<a href="#" data-sub="${k}" class="${subPieza === k ? "on" : ""}">${t}</a>`).join("")}</nav>`;
    let cuerpoPz;
    const sel = ([k, t, ops]) => `<div class="fl"><label for="c-${k}">${t}</label><select id="c-${k}" data-campo="${k}"><option value="">—</option>${ops.map((o) => `<option ${p[k] === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>`;
    // 18-dic (Max): si el creativo viene de una campaña pasada, se liga a su anuncio para mostrar sus métricas en la presentación
    const adsServ = (M?.anuncios || []).filter((a) => M.camp.get(a.campana_id)?.servicio === P.servicio);
    const selAd = `<div class="fl"><label for="c-anuncio_id">Viene de una campaña pasada (muestra sus métricas)</label><select id="c-anuncio_id" data-campo="anuncio_id"><option value="">No: es nuevo</option>${adsServ.map((a) => `<option value="${a.id}" ${p.anuncio_id === a.id ? "selected" : ""}>${esc((M.camp.get(a.campana_id)?.nombre || "").replace(/\s*\|\s*Leads/i, ""))} · ${esc(a.nombre)}</option>`).join("")}</select></div>`;
    if (subPieza === "narrativa") cuerpoPz = `<div class="form"><div class="row3">${MKT_PZ.map(sel).join("")}</div>${selAd}${CAMPOS.slice(0, 2).map(campo).join("")}${campo(CAMPOS.find(([k]) => k === "contexto_card"))}<div class="row2">${CAMPOS.slice(2, 4).map(campo).join("")}</div></div>`;
    else if (subPieza === "hooks") cuerpoPz = `<p class="small muted" style="margin:0 0 4px">El top 3 se marca solo. Cada criterio va de 1 a 5.</p><div class="hooks">${hk}</div>${pend.filter((s) => s.pieza_id === p.id && s.campo === "hook").map((s) => `<div class="sug"><div class="hd">${icon("ia", 13)} Hook sugerido por la IA<span class="r"><button class="btn sm" data-usar="${s.id}">Usar y editar</button><button class="btn sm ghost" data-desc="${s.id}">Descartar</button></span></div><div>${esc(s.texto)}</div></div>`).join("")}<button class="btn sm" id="addhook" style="justify-self:start">${icon("mas", 14)} Agregar hook</button>`;
    // Textos para Meta: hasta 5 variantes de cada uno (Meta las combina). Largo recomendado por Meta: 125 / 40 / 30 caracteres.
    const LISTAS = [["textos_principales", "Texto principal", 125, 3, "Lo que va sobre el anuncio"], ["titulos", "Titulares", 40, 1, "Ej.: ¿Cumples con la ley del saco?"], ["descripciones", "Descripciones", 30, 1, "Ej.: Levanta, rota y transporta"]];
    const lista = ([k, t, max, filas, ph]) => { const arr = p.meta?.[k]?.length ? p.meta[k] : [k === "textos_principales" ? p.caption || "" : ""];
      return `<div class="fl"><div class="lab">${t} <span class="who">${arr.filter((v) => v.trim()).length} de 5</span></div><div class="tlist">${arr.map((v, i) => `<div class="trow"><textarea data-ml="${k}|${i}" rows="${filas}" placeholder="${esc(ph)}">${esc(v)}</textarea><span class="tcount ${v.length > max ? "warn" : ""}" data-mlc="${k}|${i}">${v.length}/${max}</span>${P.piezas.length > 1 ? `<button class="btn sm ghost ic" data-mlall="${k}|${i}" title="Copiar a todos los creativos" aria-label="Copiar a todos los creativos">${icon("copiar", 14)}</button>` : ""}<button class="btn sm ghost ic" data-mldel="${k}|${i}" aria-label="Quitar">${icon("basura", 14)}</button></div>`).join("")}</div>
        ${k === "textos_principales" ? sug("caption") : ""}${arr.length < 5 ? `<button class="btn sm" data-mladd="${k}" style="justify-self:start">${icon("mas", 14)} Agregar</button>` : ""}</div>`; };
    if (subPieza === "textos") cuerpoPz = `<div class="form">${CAMPOS.slice(4).filter(([k]) => k !== "caption" && k !== "contexto_card").map(campo).join("")}<div class="grp-t">Textos para Meta</div>${LISTAS.map(lista).join("")}<div class="fl"><label for="c-notas">Notas internas <span class="who">no van a la presentación</span></label><textarea id="c-notas" data-campo="notas" rows="2">${esc(p.notas || "")}</textarea></div></div>`;
    if (subPieza === "anuncios") cuerpoPz = `<div class="form"><select class="ctl" id="vinc"><option value="">Vincular un anuncio…</option>${M.anuncios.filter((a) => !(p.anuncio_ids || []).includes(a.id)).sort((a, b) => b.creado.localeCompare(a.creado)).map((a) => `<option value="${a.id}">${esc(a.nombre)} · ${esc((M.camp.get(a.campana_id)?.nombre || "").replace(/ \| Leads/, ""))}</option>`).join("")}</select>
        ${ads.map((a) => `<div class="mitem"><img class="tn" src="mini/${a.id}.jpg" alt=""><div><b>${esc(a.nombre)}</b><small>${a.estado === "ACTIVE" ? "activo" : "pausado"}</small></div><button class="btn sm ghost ic" data-desv="${a.id}" aria-label="Desvincular">${icon("cerrar", 14)}</button></div>`).join("")}
        ${real ? `<div class="kpis k4">${kpi("Gasto", $(real.gasto))}${kpi("CTR", pct(real.ctr, 2))}${kpi("Hook rate", pct(real.hookRate, 0))}${kpi("Leads Meta", n(real.leadsMeta))}</div>` : `<p class="small muted">Al lanzar, vincula los anuncios para comparar el puntaje de los hooks con el resultado real.</p>`}</div>`;
    else if (!cuerpoPz) cuerpoPz = `<div class="pz-crea"><div class="form"><div class="fl"><label for="pz-nombre">Nombre de la pieza</label><input id="pz-nombre" value="${esc(p.nombre || "")}" placeholder="Ej.: V1 · El repintado eterno"></div>
        <div class="fl"><label>Formato</label><div class="seg" id="fmt">${[["video", "Video"], ["estatico", "Estático"], ["carrusel", "Carrusel"]].map(([k, t]) => `<button data-f="${k}" class="${p.formato === k ? "on" : ""}">${t}</button>`).join("")}</div></div>
        <div class="fl"><label>Versiones ${p.formato === "carrusel" ? "(cada tarjeta, en orden)" : "(una por formato: 9:16, 4:5…)"}</label>
          <div class="mlist">${(p.medios || []).map((md, i) => `<div class="mitem">${miniHTML(md, "tn")}<div><b title="${esc(md.nombre)}">${esc(md.nombre)}</b><small>${md.w ? `${md.w}×${md.h}` : ""} · ${(md.bytes / 1048576).toFixed(1)} MB</small></div>
            <select class="ctl" data-ratio="${i}">${["9:16", "4:5", "1:1", "1.91:1", "16:9"].map((r) => `<option ${md.ratio === r ? "selected" : ""}>${r}</option>`).join("")}${!["9:16", "4:5", "1:1", "1.91:1", "16:9"].includes(md.ratio) ? `<option selected>${esc(md.ratio || "otro")}</option>` : ""}</select>
            <button class="btn sm ghost ic" data-delmed="${i}" aria-label="Quitar">${icon("basura", 14)}</button></div>`).join("")}</div>
          <label class="drop" id="drop">${icon("subir", 20)}<span><b>Subir video o imagen</b><br>arrastra aquí o haz clic · hasta 95 MB</span><input type="file" accept="image/*,video/*" multiple hidden id="file"></label></div>
        <div class="pz-pie">${(p.medios || []).length ? `<button class="btn" id="verzonas">${icon("zonas", 16)} Ver en cada red</button>` : ""}<button class="btn danger ghost" id="delpz">${icon("basura", 16)} Quitar pieza</button></div></div></div>`;
    return `<div class="pzed2">${cab}<div class="card pad pz-cuerpo">${cuerpoPz}</div></div>`;
  };
  const grupo = (t, cuerpo) => `<section class="card pad grp"><h3>${t}</h3>${cuerpo}</section>`;
  const tecnica = () => { const t = P.tecnica || {}; const vinc = t.meta_campana_id && M.camp.get(t.meta_campana_id);
    const f = (k, l, tipo = "text", ph = "", opts) => `<div class="fl"><label for="t-${k}">${l}</label>${opts ? `<select id="t-${k}" data-tec="${k}">${opts.map((o) => `<option ${String(t[k] ?? "") === o ? "selected" : ""}>${o}</option>`).join("")}</select>` : tipo === "area" ? `<textarea id="t-${k}" data-tec="${k}" rows="3" placeholder="${esc(ph)}">${esc(t[k] || "")}</textarea>` : `<input id="t-${k}" data-tec="${k}" type="${tipo}" value="${esc(t[k] ?? "")}" placeholder="${esc(ph)}">`}</div>`;
    return `<div class="grps">
      ${grupo("Campaña en Meta", `<div class="form"><div class="row2">${f("nombre_meta", "Nombre", "text", P.titulo)}${f("objetivo_meta", "Objetivo", "", "", ["", "Clientes potenciales", "Tráfico", "Interacción", "Reconocimiento", "Ventas"])}</div>
        <div class="row2">${f("meta_campana_id", "ID en Meta (al crearla)", "text", "120…")}<div class="fl"><label>Vínculo</label><div class="vinc">${vinc ? `<a class="pill on" href="#/c/${vinc.id}/resumen">Conectada</a>` : t.meta_campana_id ? `<span class="pill warn">Llega con los datos de mañana</span>` : `<span class="small muted">Sin vincular</span>`}</div></div></div></div>`)}
      ${grupo("Destino", `<div class="form"><div class="row2">${f("destino", "A dónde lleva", "", "", ["", "Landing (sitio web)", "Formulario instantáneo", "WhatsApp"])}${f("evento", "Conversión", "", "", ["", "Lead (píxel + CAPI)", "Formulario instantáneo", "Conversación"])}</div>${f("url", "URL", "url", "https://soluciones.neisstech.com/…")}${f("utm", "Parámetros UTM", "text")}</div>`)}
      ${grupo("Público y presupuesto", `<div class="form"><div class="row3">${f("presupuesto", "Diario (CLP)", "number", "15000")}${f("inicio", "Inicio", "date")}${f("edad_min", "Edad mínima", "number", "25")}</div><div class="row2">${f("geo", "Ubicación geográfica", "text", "Chile")}${f("advantage", "Público Advantage+", "", "", ["true", "false"])}</div>${f("conjuntos", "Conjuntos", "area", "Un conjunto por línea: nombre, público, exclusiones")}</div>`)}
      ${grupo("Dónde se publica", `<div class="ubi-chk">${(() => { const on = new Set(ubicacionesPlan(P)); return UBI_OPC.map(([k, l]) => `<label class="${on.has(k) ? "on" : ""}"><input type="checkbox" data-ubi="${k}" ${on.has(k) ? "checked" : ""}>${l}</label>`).join(""); })()}</div>`)}
      ${grupo("Notas", f("notas_tec", "Notas técnicas", "area"))}</div>`; };
  const campanaSec = () => { const opcPortada = P.piezas.flatMap((pz) => (pz.medios || []).map((md) => ({ ...md, de: pz.nombre })));
    return `<div class="grps">
      ${grupo("La campaña", `<div class="form"><div class="fl"><label>Nombre</label><input data-plan="titulo" value="${esc(P.titulo || "")}"></div><div class="row2"><div class="fl"><label>Servicio</label><select data-plan="servicio">${(S.datos.catalogo || []).map((s) => `<option value="${s.codigo}" ${P.servicio === s.codigo ? "selected" : ""}>${esc(s.nombre)}</option>`).join("")}</select></div><div class="fl"><label>Lanzamiento</label><input type="date" data-plan="lanzamiento" value="${esc(P.lanzamiento || "")}"></div></div></div>`)}
      ${grupo("Para qué y por qué ahora", `<div class="form"><div class="fl"><label>Objetivo</label><textarea data-plan="objetivo" rows="2">${esc(P.objetivo || "")}</textarea></div><div class="row2"><div class="fl"><label>Tipo de presentación</label><select data-plan="tipo_plan"><option value="">Automático (${tipoPlan({ ...P, tipo_plan: "" }, M) === "refresh" ? "Refresh" : "Producto nuevo"})</option><option value="refresh" ${P.tipo_plan === "refresh" ? "selected" : ""}>Refresh: métricas de las campañas anteriores</option><option value="nuevo" ${P.tipo_plan === "nuevo" ? "selected" : ""}>Producto nuevo: métricas del sistema completo</option></select></div>
          <div class="fl"><label>Descripción bajo el título del contexto</label><input data-plan="contexto_bajada" value="${esc(P.contexto_bajada || "")}" placeholder="Una frase que resuma el porqué"></div></div>
        <div class="fl"><label>Contexto en 4 tarjetas (título y descripción)</label><div class="cx4-ed">${[0, 1, 2, 3].map((k) => `<input data-ctxc="${k}|t" value="${esc(P.contexto_cards?.[k]?.t || "")}" placeholder="Título ${k + 1}"><textarea data-ctxc="${k}|d" rows="2" placeholder="Descripción ${k + 1}">${esc(P.contexto_cards?.[k]?.d || "")}</textarea>`).join("")}</div></div>
        <div class="fl"><label>Título de la lámina de contexto</label><input data-plan="contexto_titulo" value="${esc(P.contexto_titulo || "")}" placeholder="Por qué esta campaña ahora"></div>
        <div class="fl"><label>Brief (texto libre)</label><textarea data-plan="contexto" rows="12" style="min-height:240px" placeholder="Escribe lo que quieras, como quieras. Sale tal cual en la presentación.&#10;&#10;- Una línea con guion es una lista&#10;# Una línea con # es un subtítulo&#10;**Entre dobles asteriscos** va en negrita">${esc(P.contexto || "")}</textarea><small class="muted">- lista · # subtítulo · **negrita** · línea en blanco = párrafo nuevo. Los números de la campaña anterior los agrega el sistema.</small></div>
        <div class="fl"><label>Cita destacada (opcional)</label><input data-plan="contexto_cita" value="${esc(P.contexto_cita || "")}" placeholder="Vacía: no se muestra"></div>
        <div class="fl"><label>Datos clave (opcional, salen grandes al lado)</label><div class="cx-ed">${[0, 1, 2].map((k) => `<input data-ctxd="${k}|n" value="${esc(P.contexto_datos?.[k]?.n || "")}" placeholder="11" aria-label="Número ${k + 1}"><input data-ctxd="${k}|t" value="${esc(P.contexto_datos?.[k]?.t || "")}" placeholder="Qué es ese número" aria-label="Qué es el número ${k + 1}">`).join("")}</div></div></div>`)}
      ${grupo("Portada de la presentación", `<div class="port-opc">${opcPortada.map((md) => `<button type="button" data-portada="${md.clave}" data-ptipo="${md.tipo}" class="${P.portada?.clave === md.clave ? "on" : ""}" title="${esc(md.de || "")}">${miniHTML(md)}</button>`).join("")}<label class="port-sub">${icon("mas", 16)} Subir<input type="file" id="portfile" accept="image/*,video/*" hidden></label></div>`)}</div>`; };
  // María: lo que hace con los leads de esta campaña y cómo es la llamada. Sale en la presentación (antes de Test María).
  const mariaSec = () => { const R = P.maria || {};
    // 9-dic (Mejora 2.0): «flujos» pasó a «casos» (caso → qué se hace). Los viejos se convierten al abrir la sección.
    if (!R.casos?.length && R.flujos?.length) { R.casos = casosMaria(R); delete R.flujos; P.maria = R; }
    const ta = (k, filas, ph) => `<textarea data-mr="${k}" rows="${filas}" placeholder="${esc(ph)}">${esc(R[k] || "")}</textarea>`;
    const lista = (k, cols, vacio) => `<div class="mr-l">${(R[k] || []).map((x, i) => `<div class="mr-f">${cols.map(([c, ph, filas, ops]) => ops ? `<select data-mrl="${k}|${i}|${c}" aria-label="${esc(ph)}">${ops.map(([v, t]) => `<option value="${v}" ${String(x[c] ?? "") === String(v) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>` : filas ? `<textarea data-mrl="${k}|${i}|${c}" rows="${filas}" placeholder="${esc(ph)}">${esc(x[c] || "")}</textarea>` : `<input data-mrl="${k}|${i}|${c}" value="${esc(x[c] || "")}" placeholder="${esc(ph)}">`).join("")}<div class="mr-acc"><button class="btn sm ghost ic" data-mrmov="${k}|${i}|-1" title="Subir" aria-label="Subir" ${i ? "" : "disabled"}>${icon("subir", 14)}</button><button class="btn sm ghost ic" data-mrmov="${k}|${i}|1" title="Bajar" aria-label="Bajar" ${i < R[k].length - 1 ? "" : "disabled"}>${icon("bajar", 14)}</button><button class="btn sm ghost ic" data-mrdel="${k}|${i}" title="Quitar" aria-label="Quitar">${icon("basura", 14)}</button></div></div>`).join("") || `<p class="small muted">${vacio}</p>`}
      <button class="btn sm" data-mradd="${k}" style="justify-self:start">${icon("mas", 14)} Agregar</button></div>`;
    return `<div class="grps">
      ${grupo("Objetivo", `<div class="form"><div class="fl"><label>Qué cuenta como éxito</label>${ta("objetivo", 4, "La primera línea es el objetivo principal; las siguientes, lo que hace después.")}</div></div>`)}
      ${grupo("Cómo habla", `<div class="form"><div class="fl"><label>Una regla por línea</label>${ta("voz", 8, "Directa, segura y con chispa…")}</div></div>`)}
      ${grupo("Qué se hace con cada lead", lista("casos", [["caso", "Caso (ej.: Envió el formulario)"], ["accion", "Qué se hace (directo: canal, cuándo y cuántas veces)", 2]], "Sin casos todavía."))}
      ${grupo("Estructura de llamada", lista("llamada", [["t", "Fase (ej.: 1 · Confirmar con quién habla)"], ["objetivo", "Objetivo de la fase", 2], ["d", "Qué se hace (sin frases de ejemplo)", 2], ["ejemplo", "Cómo lo dice María (una frase de ejemplo)", 2]], "Sin fases todavía."))}
      ${grupo("Recorrido del lead", `<p class="small muted" style="margin:0 0 12px">Del anuncio a la reunión: las etapas del camino principal y, en cada una, adónde va el lead en cada caso. Sale en la presentación antes del resumen de creativos.${R.camino?.length ? "" : " Ahora se arma solo desde el destino de la campaña."}</p>
        ${R.camino?.length ? "" : `<button class="btn sm" data-mrrec style="margin-bottom:14px">Armar desde la campaña para editarlo</button>`}
        <div class="small muted" style="margin:4px 0 8px;font-weight:600">Camino</div>${lista("camino", [["t", "Etapa (ej.: Landing)"], ["d", "Qué pasa en esta etapa", 2]], "Sin etapas propias.")}
        <div class="small muted" style="margin:18px 0 8px;font-weight:600">Ramas</div>${lista("ramas", [["desde", "En la etapa", 0, (R.camino || []).map((c, j) => [j, `${j + 1} · ${c.t || "Etapa"}`])], ["cuando", "Si… (ej.: No contesta)"], ["va", "Adónde va o qué se hace", 2]], "Sin ramas propias.")}`)}
      ${grupo("Objeciones", lista("objeciones", [["t", "El cliente dice…"], ["d", "María responde…", 2]], "Sin objeciones todavía."))}</div>`; };
  const revision = () => `<div class="grid2"><div class="card"><div class="cardhead"><h3>Comentarios</h3><span class="hint">de gerencia y del equipo</span></div><div style="padding:0 var(--s5) var(--s5);display:grid;gap:var(--s3)">
      ${comentarios.map((c) => `<div class="com ${c.resuelto ? "res" : ""}"><div class="hd2"><b>${esc(c.por)}</b><span>${c.rol === "gerencia" ? "gerencia" : "equipo"}</span>${c.pieza ? `<span>· ${esc(P.piezas.find((p) => p.id === c.pieza)?.nombre || "pieza")}</span>` : ""}<span style="margin-left:auto">${hace(c.en)}</span><button class="btn sm ghost" data-res="${c.id}">${c.resuelto ? "Reabrir" : "Resuelto"}</button></div><p>${esc(c.texto)}</p></div>`).join("") || `<p class="muted small">Sin comentarios todavía.</p>`}
      <div class="fl"><textarea id="ncom" rows="2" placeholder="Comentario interno…"></textarea></div><button class="btn sm" id="addcom" style="justify-self:start">Comentar</button></div></div>
    <div class="stack"><div class="card"><div class="cardhead"><h3>Decisiones de gerencia</h3></div><div style="padding:0 var(--s5) var(--s5);display:grid;gap:var(--s2)">${(P.revisiones || []).map((r) => `<div class="com"><div class="hd2"><b>${esc(r.por)}</b><span class="pill ${r.decision === "aprobado" ? "ok" : "warn"}">${r.decision === "aprobado" ? "Aprobó" : "Pidió cambios"}</span><span style="margin-left:auto">${hace(r.en)}</span></div>${r.nota ? `<p>${esc(r.nota)}</p>` : ""}</div>`).join("") || `<p class="muted small">Aún no hay decisión.</p>`}</div></div>
      <div class="card"><div class="cardhead"><h3>Enlaces enviados</h3></div><div style="padding:0 var(--s5) var(--s5);display:grid;gap:var(--s2)">${enlaces.map((e) => `<div class="mitem" style="box-shadow:none;background:var(--bg)"><div><b>${e.activo ? "Activo" : "Revocado"}</b><small>${esc(e.por)} · ${hace(e.creado)}</small></div>${e.activo ? `<button class="btn sm" data-copy="${e.token}">${icon("copiar", 14)} Copiar</button><button class="btn sm ghost danger" data-rev="${e.token}">Revocar</button>` : ""}</div>`).join("") || `<p class="muted small">Todavía no se envía a gerencia.</p>`}</div></div></div></div>`;

  const grillaPiezas = () => `<div class="pz-grilla">${P.piezas.map((p, i) => { const md = (p.medios || []).find((x) => x.ratio === "9:16") || (p.medios || [])[0]; const ok = revisar({ titulo: "x", piezas: [p] }).length === 0;
      return `<button class="pzc" data-pz="${p.id}"><span class="pzc-m">${md ? miniHTML(md) : `<i>${i + 1}</i>`}</span><b>${esc(p.nombre || `Pieza ${i + 1}`)}</b><small>${{ video: "Video", estatico: "Estático", carrusel: "Carrusel" }[p.formato]} · <span class="chk ${ok ? "ok" : "warn"}">${ok ? "lista" : "incompleta"}</span></small></button>`; }).join("")}
      <button class="pzc nueva" id="addpz"><span class="pzc-m">${icon("mas", 26)}</span><b>Agregar pieza</b></button></div>`;
  const cuerpo = tabPlan === "publicacion" ? tecnica() : tabPlan === "revision" ? revision() : tabPlan === "maria" ? mariaSec() : tabPlan === "piezas" ? (piezaAbierta && pz ? htmlPieza(pz) : grillaPiezas()) : campanaSec();
  const html = `<div class="plan-top"><div class="plan-cab"><div><h1>${esc(P.titulo || "Plan sin título")}</h1><div class="sub">${esc(m.nombreServicio(M, P.servicio))} · ${P.lanzamiento ? "lanza " + fecha(P.lanzamiento, true) : "sin fecha"} · <span id="guardado">guardado ${hace(doc.actualizado)}</span></div></div>
      <div class="acts"><button class="btn" id="ver">${icon("presentar", 16)} Presentación</button><button class="btn pri" id="enviar">${icon("enlace", 16)} Enviar a gerencia</button><button class="btn ghost ic" id="mas" title="Más opciones">${icon("ajustes", 16)}</button></div></div>
    <div class="plan-fase">${fases}${doc.estado === "cambios" ? `<span class="pill warn">Gerencia pidió cambios</span>` : ""}${pend.length ? `<span class="pill">${icon("ia", 13)} ${pend.length} sugerencia${pend.length === 1 ? "" : "s"} de la IA</span>` : ""}</div>
    ${tabs}</div><div class="plan-cuerpo">${cuerpo}</div>`;

  // ── Guardado automático con control de versión ──
  let sucio = false;
  const hacer = async (estado) => {
    try { const r = await api(`/doc/plan/${id}`, { method: "PUT", body: { datos: P, estado, titulo: P.titulo, version: VERS[id] } });
      if (r._status === 409) { aviso("Otra persona guardó este plan recién. Recargo para no pisar su trabajo.", true); VERS[id] = r.version; CACHE_ED = null; setTimeout(render, 1200); return false; }
      VERS[id] = r.version; doc.estado = estado; doc.version = r.version; doc.actualizado = r.actualizado; sucio = false; const g = document.getElementById("guardado"); if (g) g.textContent = `guardado ${hace(r.actualizado)}`; return true; } catch (e) { aviso(e.message, true); return false; }
  };
  const guardar = (estado = doc.estado) => { clearTimeout(pendiente); pendiente = null; alVaciar = null; return (cola = cola.then(() => hacer(estado))); };
  const autoguardar = () => { clearTimeout(pendiente); alVaciar = () => guardar(); pendiente = setTimeout(() => guardar(), 1200); };
  const marcar = (p, campo) => { p.autor ||= {}; const prev = p.autor[campo] || {}; p.autor[campo] = { por: S.nombre, en: new Date().toISOString(), ...(prev.ia ? { ia: prev.ia } : {}) }; };
  const cambio = () => { sucio = true; const g = document.getElementById("guardado"); if (g) g.textContent = "guardando…"; autoguardar(); };

  const wire = (el) => {
    el.querySelectorAll("[data-tab]").forEach((a) => (a.onclick = async (e) => { e.preventDefault(); if (sucio) await guardar(); if (tabPlan === a.dataset.tab && a.dataset.tab === "piezas") piezaAbierta = false; tabPlan = a.dataset.tab; render(); }));
    el.querySelectorAll("[data-sub]").forEach((a) => (a.onclick = async (e) => { e.preventDefault(); if (sucio) await guardar(); subPieza = a.dataset.sub; render(); }));
    el.querySelectorAll("[data-ir-pz]").forEach((b) => (b.onclick = async () => { if (!b.dataset.irPz) return; if (sucio) await guardar(); piezaSel = b.dataset.irPz; render(); }));
    el.querySelector("#volver")?.addEventListener("click", async () => { if (sucio) await guardar(); piezaAbierta = false; render(); });
    el.querySelectorAll("[data-fase]").forEach((b) => (b.onclick = async () => { const f = b.dataset.fase; if (f === faseAct) return;
      if (f === "campana" && !P.tecnica?.meta_campana_id) aviso("Queda como campaña. Pega el ID de Meta en Publicación para que lleguen sus métricas.");
      await guardar(f); render(); }));
    el.querySelectorAll("[data-plan]").forEach((i) => i.addEventListener("input", () => { P[i.dataset.plan] = i.value; cambio(); }));
    el.querySelectorAll("[data-ctxc]").forEach((i) => i.addEventListener("input", () => { const [k, c] = i.dataset.ctxc.split("|"); P.contexto_cards ||= []; while (P.contexto_cards.length <= +k) P.contexto_cards.push({}); P.contexto_cards[+k] ||= {}; P.contexto_cards[+k][c] = i.value; cambio(); }));
    el.querySelectorAll("[data-ctxd]").forEach((i) => i.addEventListener("input", () => { const [k, c] = i.dataset.ctxd.split("|"); P.contexto_datos ||= []; while (P.contexto_datos.length <= +k) P.contexto_datos.push({}); P.contexto_datos[+k][c] = i.value; cambio(); }));
    el.querySelectorAll("[data-mr]").forEach((t) => t.addEventListener("input", () => { P.maria ||= {}; P.maria[t.dataset.mr] = t.value; cambio(); }));
    const alto = (t) => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };   // los textos de María crecen con lo escrito
    el.querySelectorAll(".mr-f textarea, textarea[data-mr]").forEach((t) => { alto(t); t.addEventListener("input", () => alto(t)); });
    el.querySelectorAll("[data-mrl]").forEach((t) => t.addEventListener("input", () => { const [k, i, c] = t.dataset.mrl.split("|"); P.maria[k][+i][c] = t.value; cambio(); }));
    el.querySelector("[data-mrrec]")?.addEventListener("click", async () => { const r = recorridoDe(P); P.maria ||= {}; P.maria.camino = r.camino.map((x) => ({ ...x })); P.maria.ramas = r.ramas.map((x) => ({ ...x })); await guardar(); render(); });
    el.querySelectorAll("[data-mradd]").forEach((b) => (b.onclick = async () => { P.maria ||= {}; (P.maria[b.dataset.mradd] ||= []).push({}); await guardar(); render(); }));
    // Ordenar (7-dic): si los títulos van numerados («3 · Contexto»), se renumeran solos al mover, agregar o quitar
    const renum = (k) => { const L = P.maria[k] || []; if (L.some((x) => /^\d+[a-z]?\s*·\s*/.test(x.t || ""))) L.forEach((x, j) => { if (/^\d+[a-z]?\s*·\s*/.test(x.t || "")) x.t = x.t.replace(/^\d+[a-z]?\s*·\s*/, `${j + 1} · `); }); };
    el.querySelectorAll("[data-mrdel]").forEach((b) => (b.onclick = async () => { const [k, i] = b.dataset.mrdel.split("|"); P.maria[k].splice(+i, 1); renum(k); await guardar(); render(); }));
    el.querySelectorAll("[data-mrmov]").forEach((b) => (b.onclick = async () => { const [k, i, d] = b.dataset.mrmov.split("|"), L = P.maria[k], a = +i, z = a + +d; if (z < 0 || z >= L.length) return; [L[a], L[z]] = [L[z], L[a]]; renum(k); await guardar(); render(); }));
    el.querySelectorAll("[data-tec]").forEach((i) => i.addEventListener("input", () => { P.tecnica ||= {}; P.tecnica[i.dataset.tec] = i.value; cambio(); }));
    el.querySelectorAll("[data-ubi]").forEach((c) => c.addEventListener("change", () => { P.tecnica ||= {}; P.tecnica.ubic = [...el.querySelectorAll("[data-ubi]:checked")].map((x) => x.dataset.ubi); c.parentElement.classList.toggle("on", c.checked); cambio(); }));
    el.querySelectorAll("[data-portada]").forEach((b) => (b.onclick = async () => { P.portada = P.portada?.clave === b.dataset.portada ? null : { clave: b.dataset.portada, tipo: b.dataset.ptipo }; await guardar(); render(); }));
    el.querySelector("#portfile")?.addEventListener("change", async (e) => { const fl = e.target.files[0]; if (!fl) return; try { const r = await subirConMini(api, fl); P.portada = { clave: r.clave, tipo: r.tipo }; await guardar(); render(); } catch (er) { aviso(er.message, true); } });
    el.querySelectorAll("[data-pz]").forEach((b) => (b.onclick = async () => { if (sucio) await guardar(); piezaSel = b.dataset.pz; piezaAbierta = true; subPieza = "creativo"; render(); }));
    el.querySelector("#addpz")?.addEventListener("click", async () => { const p = { id: uid(), formato: "video", medios: [], hooks: [{ id: uid(), texto: "", notas: {} }, { id: uid(), texto: "", notas: {} }, { id: uid(), texto: "", notas: {} }], autor: {} }; P.piezas.push(p); piezaSel = p.id; piezaAbierta = true; subPieza = "creativo"; await guardar(); render(); });
    if (pz && tabPlan === "piezas" && piezaAbierta) {
      el.querySelectorAll("[data-campo]").forEach((t) => t.addEventListener("input", () => { pz[t.dataset.campo] = t.value; marcar(pz, t.dataset.campo); const fl = t.closest(".fl"); const a = pz.autor[t.dataset.campo]; if (fl && a.ia && t.value.trim() !== String(a.ia).trim()) { fl.classList.remove("ia"); fl.querySelector(".iaflag")?.remove(); } cambio(); }));
      el.querySelector("#pz-nombre")?.addEventListener("input", (e) => { pz.nombre = e.target.value; cambio(); });
      el.querySelectorAll("#fmt button").forEach((b) => (b.onclick = async () => { pz.formato = b.dataset.f; await guardar(); render(); }));
      const ml = (k) => { pz.meta ||= {}; if (!pz.meta[k]?.length) pz.meta[k] = [k === "textos_principales" ? pz.caption || "" : ""]; return pz.meta[k]; };
      el.querySelectorAll("[data-ml]").forEach((t) => t.addEventListener("input", () => { const [k, i] = t.dataset.ml.split("|"); ml(k)[+i] = t.value;
        if (k === "textos_principales" && +i === 0) { pz.caption = t.value; marcar(pz, "caption"); }
        const c = el.querySelector(`[data-mlc="${k}|${i}"]`); if (c) { const max = +c.textContent.split("/")[1]; c.textContent = `${t.value.length}/${max}`; c.classList.toggle("warn", t.value.length > max); } cambio(); }));
      el.querySelectorAll("[data-mladd]").forEach((b) => (b.onclick = async () => { const a = ml(b.dataset.mladd); if (a.length < 5) a.push(""); await guardar(); render(); }));
      // Copiar un texto a la misma posición en todos los demás creativos (reemplaza lo que haya ahí)
      el.querySelectorAll("[data-mlall]").forEach((b) => (b.onclick = async () => { const [k, i] = b.dataset.mlall.split("|"), v = ml(k)[+i] || "", nom = { textos_principales: "Texto principal", titulos: "Titular", descripciones: "Descripción" }[k];
        if (!v.trim()) return aviso("Escribe el texto antes de copiarlo", true);
        const otras = P.piezas.filter((x) => x !== pz); if (!confirm(`¿Poner este texto como ${nom} ${+i + 1} en los otros ${otras.length} creativos?\n\nReemplaza el que tengan en esa posición.`)) return;
        for (const x of otras) { x.meta ||= {}; const a = x.meta[k]?.length ? x.meta[k] : (x.meta[k] = [k === "textos_principales" ? x.caption || "" : ""]); while (a.length < +i) a.push(""); a[+i] = v; if (k === "textos_principales" && +i === 0) x.caption = v; }
        await guardar(); aviso(`Copiado a ${otras.length} creativos`); }));
      el.querySelectorAll("[data-mldel]").forEach((b) => (b.onclick = async () => { const [k, i] = b.dataset.mldel.split("|"); const a = ml(k); a.splice(+i, 1); if (k === "textos_principales") pz.caption = a[0] || ""; await guardar(); render(); }));
      el.querySelectorAll("[data-hooktxt]").forEach((t) => t.addEventListener("input", () => { const h = pz.hooks.find((x) => x.id === t.dataset.hooktxt); h.texto = t.value; h.por = S.nombre; cambio(); }));
      el.querySelectorAll("[data-nota]").forEach((b) => (b.onclick = async () => { const [hid, k, v] = b.dataset.nota.split("|"); const h = pz.hooks.find((x) => x.id === hid); h.notas ||= {}; h.notas[k] = +v; await guardar(); render(); }));
      el.querySelectorAll("[data-delhook]").forEach((b) => (b.onclick = async () => { pz.hooks = pz.hooks.filter((h) => h.id !== b.dataset.delhook); b.closest(".hook")?.remove(); await guardar(); render(); }));
      el.querySelector("#addhook") && (el.querySelector("#addhook").onclick = async () => { pz.hooks.push({ id: uid(), texto: "", notas: {} }); await guardar(); render(); });
      el.querySelector("#delpz") && (el.querySelector("#delpz").onclick = async () => { if (!confirm("¿Quitar esta pieza del plan?")) return; P.piezas = P.piezas.filter((p) => p.id !== pz.id); piezaSel = null; piezaAbierta = false; await guardar(); render(); });
      el.querySelectorAll("[data-ratio]").forEach((s) => (s.onchange = () => { pz.medios[+s.dataset.ratio].ratio = s.value; cambio(); }));
      el.querySelectorAll("[data-delmed]").forEach((b) => (b.onclick = async () => { pz.medios.splice(+b.dataset.delmed, 1); await guardar(); render(); }));
      el.querySelector("#vinc") && (el.querySelector("#vinc").onchange = async (e) => { if (!e.target.value) return; pz.anuncio_ids = [...(pz.anuncio_ids || []), e.target.value]; await guardar(); render(); });
      el.querySelectorAll("[data-desv]").forEach((b) => (b.onclick = async () => { pz.anuncio_ids = pz.anuncio_ids.filter((i) => i !== b.dataset.desv); await guardar(); render(); }));
      el.querySelector("#verzonas")?.addEventListener("click", () => verZonas(pz));
      const drop = el.querySelector("#drop"), file = el.querySelector("#file");
      const subir = async (files) => { for (const fl of files) { if (fl.size > 95 * 1048576) { aviso(`${fl.name}: pesa más de 95 MB`, true); continue; }
        drop.innerHTML = `<span>Subiendo ${esc(fl.name)}… ${(fl.size / 1048576).toFixed(1)} MB</span>`;
        try { const dim = await dimensiones(fl); const r = await subirConMini(api, fl); pz.medios ||= []; pz.medios.push({ clave: r.clave, tipo: r.tipo, nombre: fl.name, bytes: r.bytes, ...dim, ratio: ratioDe(dim.w, dim.h) || "9:16" }); } catch (e) { aviso(`${fl.name}: ${e.message}`, true); } }
        await guardar(); render(); };
      if (file) { file.onchange = () => subir([...file.files]);
      drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); }); drop.addEventListener("dragleave", () => drop.classList.remove("over"));
      drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); subir([...e.dataTransfer.files]); }); }
    }
    // Sugerencias de la IA: se toman (quedan marcadas como IA hasta que una persona edite) o se descartan
    el.querySelectorAll("[data-usar]").forEach((b) => (b.onclick = async () => { const s = sugerencias.find((x) => x.id === b.dataset.usar); const p = P.piezas.find((x) => x.id === s.pieza_id); if (!p) return;
      if (s.campo === "hook") { p.hooks ||= []; const vacio = p.hooks.find((h) => !h.texto?.trim()); const h = vacio || { id: uid(), notas: {} }; h.texto = s.texto; h.ia = s.texto; h.por = "IA"; if (!vacio) p.hooks.push(h); }
      else { p[s.campo] = s.texto; p.autor ||= {}; p.autor[s.campo] = { por: S.nombre, en: new Date().toISOString(), ia: s.texto }; }
      await api(`/sugerencias/${s.id}/estado`, { method: "POST", body: { estado: "usada" } }); await guardar(); CACHE_ED = null; render(); }));
    el.querySelectorAll("[data-desc]").forEach((b) => (b.onclick = async () => { await api(`/sugerencias/${b.dataset.desc}/estado`, { method: "POST", body: { estado: "descartada" } }); CACHE_ED = null; render(); }));
    el.querySelectorAll("[data-res]").forEach((b) => (b.onclick = async () => { await api(`/comentarios/${b.dataset.res}/resolver`, { method: "POST" }); CACHE_ED = null; render(); }));
    el.querySelector("#addcom")?.addEventListener("click", async () => { const t = el.querySelector("#ncom").value.trim(); if (!t) return; await api("/comentarios", { method: "POST", body: { tipo: "plan", ref: id, texto: t } }); CACHE_ED = null; render(); });
    el.querySelectorAll("[data-copy]").forEach((b) => (b.onclick = () => copiarEnlace(b.dataset.copy)));
    el.querySelectorAll("[data-rev]").forEach((b) => (b.onclick = async () => { if (!confirm("¿Revocar este enlace? Quien lo tenga ya no podrá abrirlo.")) return; await api(`/enlaces/${b.dataset.rev}/revocar`, { method: "POST" }); CACHE_ED = null; render(); }));
    el.querySelector("#ver").onclick = async () => { if (sucio) await guardar(); let edito = false; deckPlan({ ...doc, datos: P }, { M, api, comentarios, guardar: () => { edito = true; sucio = true; return guardar(); }, alCerrar: () => { if (edito) render(); } }); };
    el.querySelector("#enviar").onclick = async () => { P.contexto_prev = contextoPrevio(M, P); P.metricas_prev = metricasPlan(M, P); P.metricas_ads = metricasAds(M, P); P.servicio_nombre = m.nombreServicio(M, P.servicio); await guardar(); const faltas = revisar(P);
      const activo = enlaces.find((e) => e.activo); let token = activo?.token;
      if (!token) { token = (await api("/enlaces", { method: "POST", body: { tipo: "plan", ref: id } })).token; CACHE_ED = null; }
      if (doc.estado === "borrador" || doc.estado === "cambios") await guardar("revision");
      const url = enlacePublico(token);
      modal(`<h2>Listo para gerencia</h2><p class="muted">Este enlace abre la presentación sin clave. Gerencia puede comentar cada pieza y aprobar o pedir cambios. Se puede revocar cuando quieras.</p>${faltas.length ? `<details class="small" style="margin:4px 0 10px"><summary class="muted" style="cursor:pointer">Quedan ${faltas.length} detalle${faltas.length > 1 ? "s" : ""} por completar (no impide enviarlo)</summary><ul style="margin:8px 0 0;padding-left:18px;display:grid;gap:4px">${faltas.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></details>` : ""}<div class="fl"><input readonly value="${esc(url)}" id="lk"></div><div class="acts"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${icon("ojo", 16)} Abrir</a><button class="btn pri" id="cp">${icon("copiar", 16)} Copiar enlace</button></div>`, { alCerrar: render }).el.querySelector("#cp").onclick = () => copiarEnlace(token); };
    el.querySelector("#campana")?.addEventListener("click", async () => { if (doc.estado === "campana") return nav(P.tecnica?.meta_campana_id && M.camp.get(P.tecnica.meta_campana_id) ? `#/c/${P.tecnica.meta_campana_id}/resumen` : location.hash);
      if (!P.tecnica?.meta_campana_id) { tabPlan = "publicacion"; render(); return aviso("Pega el ID de la campaña creada en Meta en Configuración técnica.", true); } await guardar("campana"); aviso("El plan quedó como campaña. Sus métricas aparecen solas desde mañana."); render(); });
    el.querySelector("#mas").onclick = () => { const { el: b, cerrar } = modal(`<h2>Opciones del plan</h2><div class="stack" style="gap:8px"><button class="btn" id="dup">${icon("copiar", 16)} Duplicar plan</button><button class="btn" id="desc">${doc.estado === "descartado" ? "Volver a borrador" : "Marcar como descartado"}</button><button class="btn danger" id="del">${icon("basura", 16)} Eliminar plan</button></div><div class="acts"><button class="btn" data-cerrar>Cerrar</button></div>`);
      b.querySelector("#dup").onclick = async () => { const nid = "p" + Date.now().toString(36); const d = structuredClone(P); d.titulo += " (copia)"; d.revisiones = []; delete d.tecnica?.meta_campana_id; await api(`/doc/plan/${nid}`, { method: "PUT", body: { datos: d, estado: "borrador", titulo: d.titulo } }); cerrar(); nav(`#/plan/${nid}`); };
      b.querySelector("#desc").onclick = async () => { await guardar(doc.estado === "descartado" ? "borrador" : "descartado"); cerrar(); render(); };
      b.querySelector("#del").onclick = async () => { if (!confirm("¿Eliminar el plan para siempre? Los enlaces de gerencia dejan de funcionar.")) return; await api(`/doc/plan/${id}`, { method: "DELETE" }); cerrar(); nav("#/planes"); }; };
  };
  return { crumbs: `<a href="#/planes">Planificación</a><span>/</span><b>${esc(P.titulo || "Plan")}</b>`, tools: "", html, wire };
}
export const enlacePublico = (t) => `${location.origin}${location.pathname}#/p/${t}`;
function copiarEnlace(t) { navigator.clipboard.writeText(enlacePublico(t)).then(() => aviso("Enlace copiado"), () => aviso("No se pudo copiar: selecciónalo a mano", true)); }
// Miniatura JPEG (480 px de ancho) hecha en el navegador al subir: un cuadro del segundo 1 si es video
async function miniDe(f) {
  const u = URL.createObjectURL(f);
  try {
    const el = await new Promise((res, rej) => { if (f.type.startsWith("video")) { const v = document.createElement("video"); v.muted = true; v.preload = "auto"; v.src = u; v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); }; v.onseeked = () => res(v); v.onerror = rej; } else { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; } });
    const w0 = el.videoWidth || el.naturalWidth, h0 = el.videoHeight || el.naturalHeight; if (!w0) return null;
    const w = Math.min(480, w0), h = Math.round((h0 * w) / w0), c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(el, 0, 0, w, h);
    return await new Promise((r) => c.toBlob(r, "image/jpeg", 0.8));
  } catch { return null; } finally { URL.revokeObjectURL(u); }
}
async function subirConMini(api, fl) {
  const r = await api("/medios", { method: "POST", raw: fl, headers: { "Content-Type": fl.type, "X-Nombre": encodeURIComponent(fl.name) } });
  const b = await miniDe(fl); if (b) await api(`/medios/${r.clave}/mini`, { method: "POST", raw: b, headers: { "Content-Type": "image/jpeg" } }).catch(() => {});
  return r;
}
function dimensiones(f) {
  return new Promise((res) => { const u = URL.createObjectURL(f); const fin = (w, h) => { URL.revokeObjectURL(u); res({ w, h }); };
    if (f.type.startsWith("video")) { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => fin(v.videoWidth, v.videoHeight); v.onerror = () => fin(0, 0); v.src = u; }
    else { const i = new Image(); i.onload = () => fin(i.naturalWidth, i.naturalHeight); i.onerror = () => fin(0, 0); i.src = u; } });
}

// ════════════════ VISOR DE ZONAS ════════════════
export function verZonas(p) {
  const medios = (p.medios || []).map((md) => ({ tipo: md.tipo?.startsWith("video") ? "video" : "imagen", src: medioURL(md.clave), w: md.w, h: md.h, ratio: md.ratio }));
  const PV = vistaPrevia({ anuncio: true, cuenta: "neisstech", medios, texto: p.caption || "", titular: p.nombre || "", cta: "Más información" }, ["ig-reels", "ig-stories", "ig-feed", "fb-reels", "fb-stories", "fb-feed", "tt", "yt-shorts", "li-feed", "li-vertical"]);
  abrirPanel({ titulo: esc(p.nombre || "Pieza"), sub: medios.length ? `${medios.length} versión(es)` : "Sube un creativo para verlo", izq: PV.html, der: medios.length ? `<details class="sec" open><summary>Versiones</summary><div class="in">${(p.medios || []).map((md) => `<div class="vrow"><span>${esc(md.nombre || md.tipo)}</span><b>${md.w ? `${md.w}×${md.h} · ${esc(md.ratio || "")}` : esc(md.ratio || "—")}</b></div>`).join("")}</div></details>` : "", wire: (ov) => PV.wire(ov) });
}
