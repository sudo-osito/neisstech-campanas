// Planificación de campañas: planes → piezas (creativo + narrativa escrita por personas) → presentación a gerencia → campaña.
// Reglas: cerebro 08-presentaciones.md (qué va en el slide) y 07-hooks-ponderados.md (criterios y pesos).
import * as m from "./motor.js";
import { esc, icon, fecha, hace, aviso, modal, debounce, $, n, pct, x } from "./ui.js";
import { ZONAS, ratioDe } from "./zonas.js";
import { vistaPrevia } from "./afiche.js";
import { abrirPanel } from "./panel.js";
import { API, S as ST } from "./main.js";
import { deckPlan, contextoPrevio } from "./v-presentar.js";

export const ESTADOS = [["borrador", "Borrador"], ["revision", "En revisión"], ["aprobado", "Aprobado"], ["campana", "Campaña"]];
const ETQ = { borrador: "Borrador", revision: "En revisión", cambios: "Con cambios pedidos", aprobado: "Aprobado", campana: "Campaña en Meta", descartado: "Descartado" };
const PILL = { borrador: "", revision: "blue", cambios: "warn", aprobado: "ok", campana: "on", descartado: "bad" };
export const CRIT = [["dolor", "Dolor del cargo", 30], ["espec", "Especificidad", 20], ["interr", "Interrupción", 20], ["claro", "Claro en 3 s", 15], ["voz", "Voz Neisstech", 15]];
export const puntaje = (h) => { const s = CRIT.reduce((t, [k, , w]) => t + ((+h.notas?.[k] || 0) / 5) * w, 0); return CRIT.every(([k]) => h.notas?.[k]) ? Math.round(s) : null; };
export const topHooks = (p) => [...(p.hooks || [])].filter((h) => h.texto?.trim()).sort((a, b) => (puntaje(b) ?? -1) - (puntaje(a) ?? -1)).slice(0, 3);
export const medioURL = (c) => `${API}/m/${c}`;
const uid = () => Math.random().toString(36).slice(2, 10);
const CAMPOS = [["estrategia", "Estrategia general del creativo", "Qué tiene que lograr esta pieza y por qué este enfoque."], ["angulo", "Ángulo", "Desde dónde se cuenta: el dolor, la escena o la comparación."],
  ["cargo", "Cargo al que se dirige", "Ej.: Jefe de bodega"], ["area", "Área", "Ej.: Operaciones / Logística"], ["caption", "Caption", "Texto que acompaña la publicación."], ["guion", "Guion del video", "Escena por escena: lo que se ve y lo que se escucha."]];
// Lo que dice el estático (su «guion»): se pide solo cuando la pieza no es video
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
    for (const [k, t] of CAMPOS) { if ((k === "guion" && p.formato !== "video") || k.startsWith("en_")) continue; if (!String(p[k] || "").trim()) f.push(t.toLowerCase()); }
    if (topHooks(p).length < 3) f.push("3 hooks"); else if (topHooks(p).some((h) => puntaje(h) == null)) f.push("ponderar los hooks");
    if (f.length) faltas.push(`${nm}: falta ${f.join(", ")}.`);
    const ia = [...CAMPOS.map(([k]) => k).filter((k) => p.autor?.[k]?.ia && String(p[k] || "").trim() === p.autor[k].ia.trim()), ...(p.hooks || []).filter((h) => h.ia && h.texto.trim() === h.ia.trim()).map(() => "un hook")];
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
      ${med.length ? `<div class="thumbs">${med.map((x) => x.tipo?.startsWith("video") ? `<video src="${medioURL(x.clave)}#t=2" muted preload="metadata"></video>` : `<img loading="lazy" src="${medioURL(x.clave)}" alt="">`).join("")}</div>` : ""}</button>`; };
  const grupos = [["Por presentar y en revisión", docs.filter((d) => ["borrador", "revision", "cambios"].includes(d.estado))], ["Aprobados y campañas", docs.filter((d) => ["aprobado", "campana"].includes(d.estado))], ["Descartados", docs.filter((d) => d.estado === "descartado")]];
  return { crumbs: `<b>Planificación</b>`, tools: "",
    html: `<div class="hero"><div><h1>Planificación de campañas</h1><div class="sub">Se arma aquí, se presenta a gerencia con un enlace y, al aprobarse, pasa a ser campaña del sistema.</div></div><div class="acts"><button class="btn pri" id="nuevo">${icon("mas", 16)} Nuevo plan</button></div></div>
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
let piezaSel = null, tabPlan = "narrativa";
// Guardado: una sola cola por plan y una sola versión vigente, para que el autoguardado y los guardados inmediatos nunca choquen entre sí.
const VERS = {}; let cola = Promise.resolve(), pendiente = null, alVaciar = null;
export async function vaciar() { if (pendiente) { clearTimeout(pendiente); pendiente = null; await alVaciar?.(); } await cola; }
export async function editor({ S, M, args, api, nav, render }) {
  const id = args[0];
  await vaciar();   // primero termina lo que se estaba guardando; si no, se leería una versión vieja y el siguiente guardado la reviviría (hooks que «volvían» al borrarlos)
  const [{ doc }, { sugerencias }, { comentarios }, { enlaces }] = await Promise.all([api(`/doc/plan/${id}`), api(`/sugerencias?plan=${id}`), api(`/comentarios?tipo=plan&ref=${id}`), api(`/enlaces?ref=${id}`)]);
  if (!doc) return { html: `<div class="empty"><h3>Este plan no existe</h3><a class="btn" href="#/planes">Volver</a></div>`, tools: "" };
  const P = doc.datos; VERS[id] = Math.max(VERS[id] || 0, doc.version);
  P.piezas ||= []; if (!P.piezas.find((p) => p.id === piezaSel)) piezaSel = P.piezas[0]?.id || null;
  const pz = P.piezas.find((p) => p.id === piezaSel);
  const pend = sugerencias.filter((s) => s.estado === "nueva"), comAb = comentarios.filter((c) => !c.resuelto);
  const idx = ESTADOS.findIndex(([k]) => k === (doc.estado === "cambios" ? "revision" : doc.estado));
  const stepper = `<div class="estado-plan">${ESTADOS.map(([k, t], i) => `${i ? `<span class="sep"></span>` : ""}<span class="st ${i < idx ? "done" : i === idx ? "on" : ""}">${i < idx ? icon("check", 13) : ""}${t}</span>`).join("")}${doc.estado === "cambios" ? `<span class="pill warn" style="margin-left:8px">Gerencia pidió cambios</span>` : ""}</div>`;
  const tabs = `<nav class="tabs">${[["narrativa", `Piezas<span class="c">${P.piezas.length}</span>`], ["tecnica", "Configuración técnica"], ["revision", `Revisión${comAb.length ? `<span class="c">${comAb.length}</span>` : ""}`]].map(([k, t]) => `<a href="#" data-tab="${k}" class="${tabPlan === k ? "on" : ""}">${t}</a>`).join("")}</nav>`;

  const htmlPieza = (p) => {
    const sug = (campo) => pend.filter((s) => s.pieza_id === p.id && s.campo === campo).map((s) => `<div class="sug" data-sug="${s.id}"><div class="hd">${icon("ia", 13)} Sugerencia de la IA<span class="r"><button class="btn sm" data-usar="${s.id}">Usar y editar</button><button class="btn sm ghost" data-desc="${s.id}">Descartar</button></span></div><div>${esc(s.texto)}</div>${s.fuente && s.fuente !== "Claude" ? `<div class="small muted">${esc(s.fuente)}</div>` : ""}</div>`).join("");
    const campo = ([k, t, ph]) => { if (k === "guion" && p.formato !== "video") return ""; if (k.startsWith("en_") && p.formato === "video") return ""; const a = p.autor?.[k] || {}; const iaSin = a.ia && String(p[k] || "").trim() === a.ia.trim();
      return `<div class="fl ${iaSin ? "ia" : ""}"><label for="c-${k}">${t}${iaSin ? `<span class="iaflag">IA sin editar</span>` : ""}<span class="who">${a.por ? `${esc(a.por)} · ${hace(a.en)}` : ""}</span></label>
        <textarea id="c-${k}" data-campo="${k}" rows="${k === "guion" ? 8 : k === "caption" ? 4 : k.startsWith("en_") ? 1 : 2}" class="${k === "guion" ? "guion" : ""}" placeholder="${esc(ph)}">${esc(p[k] || "")}</textarea>${sug(k)}</div>`; };
    const hooks = [...(p.hooks || [])].map((h) => ({ h, s: puntaje(h) })).sort((a, b) => (b.s ?? -1) - (a.s ?? -1));
    const top = new Set(topHooks(p).map((h) => h.id));
    const hk = hooks.map(({ h, s }, i) => `<div class="hook ${top.has(h.id) ? "top" : ""}" data-hook="${h.id}"><div class="hd"><span class="rk">${i + 1}</span><span class="small muted">${h.ia && h.texto.trim() === h.ia.trim() ? `<span class="iaflag">IA sin editar</span>` : esc(h.por || "")}</span><span class="sc" title="Puntaje ponderado 0–100">${s ?? "—"}</span><button class="btn sm ghost ic" data-delhook="${h.id}" aria-label="Quitar hook">${icon("basura", 14)}</button></div>
      <textarea data-hooktxt="${h.id}" rows="1" placeholder="Escribe el hook: la primera frase o los primeros 3 segundos">${esc(h.texto || "")}</textarea>
      <div class="crit">${CRIT.map(([k, t, w]) => `<label><span title="${esc(t)} · peso ${w} %">${t} · ${w}%</span><div class="stars">${[1, 2, 3, 4, 5].map((v) => `<button type="button" class="${(+h.notas?.[k] || 0) >= v ? "on" : ""}" data-nota="${h.id}|${k}|${v}">${v}</button>`).join("")}</div></label>`).join("")}</div></div>`).join("");
    const ads = (p.anuncio_ids || []).map((i) => M.ad.get(i)).filter(Boolean);
    const real = ads.length ? m.meta(M, { ...m.periodo("todo"), campanas: null, servicio: "" }, ads) : null;
    return `<div class="pzed"><div class="stack" style="gap:var(--s3)">
        <div class="fl"><label>Formato</label><div class="seg" id="fmt">${[["video", "Video"], ["estatico", "Estático"], ["carrusel", "Carrusel"]].map(([k, t]) => `<button data-f="${k}" class="${p.formato === k ? "on" : ""}">${t}</button>`).join("")}</div></div>
        <div class="fl"><label>Creativo ${p.formato === "carrusel" ? "(cada tarjeta, en orden)" : "(una versión por formato: 9:16, 4:5…)"}</label>
          <div class="mlist">${(p.medios || []).map((md, i) => `<div class="mitem">${md.tipo?.startsWith("video") ? `<video class="tn" src="${medioURL(md.clave)}#t=2" muted preload="metadata"></video>` : `<img class="tn" src="${medioURL(md.clave)}" alt="">`}<div><b title="${esc(md.nombre)}">${esc(md.nombre)}</b><small>${md.w ? `${md.w}×${md.h}` : ""} · ${(md.bytes / 1048576).toFixed(1)} MB</small></div>
            <select class="ctl" data-ratio="${i}">${["9:16", "4:5", "1:1", "1.91:1", "16:9"].map((r) => `<option ${md.ratio === r ? "selected" : ""}>${r}</option>`).join("")}${!["9:16", "4:5", "1:1", "1.91:1", "16:9"].includes(md.ratio) ? `<option selected>${esc(md.ratio || "otro")}</option>` : ""}</select>
            <button class="btn sm ghost ic" data-delmed="${i}" aria-label="Quitar">${icon("basura", 14)}</button></div>`).join("")}</div>
          <label class="drop" id="drop">${icon("subir", 20)}<span><b>Subir video o imagen</b><br>arrastra aquí o haz clic · hasta 95 MB</span><input type="file" accept="image/*,video/*" multiple hidden id="file"></label>
          ${(p.medios || []).length ? `<button class="btn" id="verzonas">${icon("zonas", 16)} Ver formatos y zonas de riesgo</button>` : ""}</div>
        <div class="fl"><label>Nombre interno de la pieza</label><input id="pz-nombre" value="${esc(p.nombre || "")}" placeholder="Ej.: V1 · El repintado eterno"></div>
        <details class="sec" ${ads.length ? "open" : ""}><summary>Anuncios en Meta vinculados (${ads.length})</summary><div class="in" style="display:grid;gap:8px">
          <select class="ctl" id="vinc"><option value="">Vincular un anuncio…</option>${M.anuncios.filter((a) => !(p.anuncio_ids || []).includes(a.id)).sort((a, b) => b.creado.localeCompare(a.creado)).map((a) => `<option value="${a.id}">${esc(a.nombre)} · ${esc((M.camp.get(a.campana_id)?.nombre || "").replace(/ \| Leads/, ""))}</option>`).join("")}</select>
          ${ads.map((a) => `<div class="mitem"><img class="tn" src="mini/${a.id}.jpg" alt=""><div><b>${esc(a.nombre)}</b><small>${a.estado === "ACTIVE" ? "activo" : "pausado"}</small></div><button class="btn sm ghost ic" data-desv="${a.id}">${icon("cerrar", 14)}</button></div>`).join("")}
          ${real ? `<div class="small">Resultado real: gasto <b>${$(real.gasto)}</b> · CTR <b>${pct(real.ctr, 2)}</b> · hook rate <b>${pct(real.hookRate, 0)}</b> · leads Meta <b>${n(real.leadsMeta)}</b></div>` : `<p class="small muted">Al lanzar, vincula los anuncios: así se compara el puntaje de los hooks con el hook rate real.</p>`}</div></details>
        <button class="btn danger ghost" id="delpz">${icon("basura", 16)} Quitar esta pieza</button></div>
      <div class="form">${CAMPOS.slice(0, 2).map(campo).join("")}<div class="row2">${CAMPOS.slice(2, 4).map(campo).join("")}</div>
        <div class="fl"><div class="lab">Hooks ponderados <span class="small muted" style="font-weight:500">el top 3 se marca solo · criterios de 1 a 5</span></div><div class="hooks">${hk}</div>${pend.filter((s) => s.pieza_id === p.id && s.campo === "hook").map((s) => `<div class="sug"><div class="hd">${icon("ia", 13)} Hook sugerido por la IA<span class="r"><button class="btn sm" data-usar="${s.id}">Usar y editar</button><button class="btn sm ghost" data-desc="${s.id}">Descartar</button></span></div><div>${esc(s.texto)}</div></div>`).join("")}
          <button class="btn sm" id="addhook" style="justify-self:start">${icon("mas", 14)} Agregar hook</button></div>
        ${CAMPOS.slice(4).map(campo).join("")}
        <div class="fl"><label for="c-notas">Notas internas (no van al slide)</label><textarea id="c-notas" data-campo="notas" rows="2">${esc(p.notas || "")}</textarea></div></div></div>`;
  };
  const tecnica = () => { const t = P.tecnica || {}; const vinc = t.meta_campana_id && M.camp.get(t.meta_campana_id);
    const f = (k, l, tipo = "text", ph = "", opts) => `<div class="fl"><label for="t-${k}">${l}</label>${opts ? `<select id="t-${k}" data-tec="${k}">${opts.map((o) => `<option ${String(t[k] ?? "") === o ? "selected" : ""}>${o}</option>`).join("")}</select>` : tipo === "area" ? `<textarea id="t-${k}" data-tec="${k}" rows="3" placeholder="${esc(ph)}">${esc(t[k] || "")}</textarea>` : `<input id="t-${k}" data-tec="${k}" type="${tipo}" value="${esc(t[k] ?? "")}" placeholder="${esc(ph)}">`}</div>`;
    const opcPortada = P.piezas.flatMap((pz) => (pz.medios || []).map((md) => ({ ...md, de: pz.nombre })));
    const portadaHTML = `<div class="card pad portada-ed"><div class="fl"><label>Portada de la presentación</label><div class="port-opc">${opcPortada.map((md) => `<button type="button" data-portada="${md.clave}" data-ptipo="${md.tipo}" class="${P.portada?.clave === md.clave ? "on" : ""}" title="${esc(md.de || "")}">${md.tipo === "video" ? `<video src="${medioURL(md.clave)}#t=1" muted playsinline preload="metadata"></video>` : `<img src="${medioURL(md.clave)}" alt="">`}</button>`).join("")}<label class="port-sub">${icon("mas", 16)} Subir otra<input type="file" id="portfile" accept="image/*,video/*" hidden></label></div><small class="muted">${P.portada ? "Elegida. Clic de nuevo para quitarla." : "Sin elegir: se usa el primer creativo."}</small></div></div>`;
    return `${portadaHTML}<div class="nota">Esto no aparece en los slides de gerencia. Es la configuración para crear la campaña en Meta tal como se aprobó.</div>
    <div class="card pad"><div class="form"><div class="row3">${f("nombre_meta", "Nombre en Meta", "text", P.titulo)}${f("objetivo_meta", "Objetivo en Meta", "", "", ["", "Clientes potenciales", "Tráfico", "Interacción", "Reconocimiento", "Ventas"])}${f("destino", "Destino", "", "", ["", "Landing (sitio web)", "Formulario instantáneo", "WhatsApp"])}</div>
      <div class="row3">${f("url", "URL de destino", "url", "https://soluciones.neisstech.com/…")}${f("presupuesto", "Presupuesto diario (CLP)", "number", "15000")}${f("inicio", "Inicio", "date")}</div>
      <div class="row3">${f("edad_min", "Edad mínima", "number", "25")}${f("geo", "Ubicación", "text", "Chile")}<div></div></div>
      <div class="fl"><label>Dónde se publica <small class="muted">(la presentación muestra solo estas ubicaciones)</small></label><div class="ubi-chk">${(() => { const on = new Set(ubicacionesPlan(P)); return UBI_OPC.map(([k, l]) => `<label class="${on.has(k) ? "on" : ""}"><input type="checkbox" data-ubi="${k}" ${on.has(k) ? "checked" : ""}>${l}</label>`).join(""); })()}</div></div>
      <div class="row2">${f("evento", "Evento de conversión", "", "", ["", "Lead (píxel + CAPI)", "Formulario instantáneo", "Conversación"])}${f("advantage", "Público Advantage+", "", "", ["true", "false"])}</div>
      ${f("utm", "Parámetros UTM", "text")}${f("conjuntos", "Conjuntos y públicos", "area", "Un conjunto por línea: nombre, público, exclusiones")}${f("notas_tec", "Notas técnicas", "area")}
      <div class="row2">${f("meta_campana_id", "ID de la campaña en Meta (al crearla)", "text", "120…")}<div class="fl"><label>Vínculo</label><div style="padding-top:8px">${vinc ? `<a class="pill on" href="#/c/${vinc.id}/resumen">Conectada: ${esc(vinc.nombre)}</a>` : t.meta_campana_id ? `<span class="pill warn">Ese ID aún no llega en los datos (se recogen a las 07:30)</span>` : `<span class="small muted">Sin vincular</span>`}</div></div></div>
      <p class="small muted">Reglas de la casa: sin fecha de término, Advantage+ encendido (advantage_audience = 1) y edad mínima 25 o menos. Ver cerebro Meta Ads.</p></div></div>`; };
  const revision = () => `<div class="grid2"><div class="card"><div class="cardhead"><h3>Comentarios</h3><span class="hint">de gerencia y del equipo</span></div><div style="padding:0 var(--s5) var(--s5);display:grid;gap:var(--s3)">
      ${comentarios.map((c) => `<div class="com ${c.resuelto ? "res" : ""}"><div class="hd2"><b>${esc(c.por)}</b><span>${c.rol === "gerencia" ? "gerencia" : "equipo"}</span>${c.pieza ? `<span>· ${esc(P.piezas.find((p) => p.id === c.pieza)?.nombre || "pieza")}</span>` : ""}<span style="margin-left:auto">${hace(c.en)}</span><button class="btn sm ghost" data-res="${c.id}">${c.resuelto ? "Reabrir" : "Resuelto"}</button></div><p>${esc(c.texto)}</p></div>`).join("") || `<p class="muted small">Sin comentarios todavía.</p>`}
      <div class="fl"><textarea id="ncom" rows="2" placeholder="Comentario interno…"></textarea></div><button class="btn sm" id="addcom" style="justify-self:start">Comentar</button></div></div>
    <div class="stack"><div class="card"><div class="cardhead"><h3>Decisiones de gerencia</h3></div><div style="padding:0 var(--s5) var(--s5);display:grid;gap:var(--s2)">${(P.revisiones || []).map((r) => `<div class="com"><div class="hd2"><b>${esc(r.por)}</b><span class="pill ${r.decision === "aprobado" ? "ok" : "warn"}">${r.decision === "aprobado" ? "Aprobó" : "Pidió cambios"}</span><span style="margin-left:auto">${hace(r.en)}</span></div>${r.nota ? `<p>${esc(r.nota)}</p>` : ""}</div>`).join("") || `<p class="muted small">Aún no hay decisión.</p>`}</div></div>
      <div class="card"><div class="cardhead"><h3>Enlaces enviados</h3></div><div style="padding:0 var(--s5) var(--s5);display:grid;gap:var(--s2)">${enlaces.map((e) => `<div class="mitem" style="box-shadow:none;background:var(--bg)"><div><b>${e.activo ? "Activo" : "Revocado"}</b><small>${esc(e.por)} · ${hace(e.creado)}</small></div>${e.activo ? `<button class="btn sm" data-copy="${e.token}">${icon("copiar", 14)} Copiar</button><button class="btn sm ghost danger" data-rev="${e.token}">Revocar</button>` : ""}</div>`).join("") || `<p class="muted small">Todavía no se envía a gerencia.</p>`}</div></div></div></div>`;

  const cuerpo = tabPlan === "tecnica" ? tecnica() : tabPlan === "revision" ? revision() : `
    <div class="card pad"><div class="form"><div class="row3"><div class="fl"><label>Nombre de la campaña</label><input data-plan="titulo" value="${esc(P.titulo || "")}"></div><div class="fl"><label>Servicio</label><select data-plan="servicio">${(S.datos.catalogo || []).map((s) => `<option value="${s.codigo}" ${P.servicio === s.codigo ? "selected" : ""}>${esc(s.nombre)}</option>`).join("")}</select></div><div class="fl"><label>Lanzamiento previsto</label><input type="date" data-plan="lanzamiento" value="${esc(P.lanzamiento || "")}"></div></div>
      <div class="row2"><div class="fl"><label>Objetivo de negocio (portada)</label><textarea data-plan="objetivo" rows="2">${esc(P.objetivo || "")}</textarea></div><div class="fl"><label>Por qué esta campaña ahora (contexto)</label><textarea data-plan="contexto" rows="2" placeholder="Lo escribe una persona. Los números de la campaña anterior del servicio los agrega el sistema solo.">${esc(P.contexto || "")}</textarea></div></div></div></div>
    <div class="editor"><div class="piezas">${P.piezas.map((p, i) => { const im = (p.medios || []).find((x) => x.tipo?.startsWith("image")); const v = (p.medios || []).find((x) => x.tipo?.startsWith("video")); const ok = revisar({ titulo: "x", piezas: [p] }).length === 0;
      return `<button class="pz ${p.id === piezaSel ? "on" : ""}" data-pz="${p.id}">${im ? `<img class="tn" src="${medioURL(im.clave)}" alt="">` : v ? `<video class="tn" src="${medioURL(v.clave)}#t=2" muted preload="metadata"></video>` : `<span class="tn">${i + 1}</span>`}<div><b>${esc(p.nombre || `Pieza ${i + 1}`)}</b><small>${{ video: "Video", estatico: "Estático", carrusel: "Carrusel" }[p.formato]} · <span class="chk ${ok ? "ok" : "warn"}">${ok ? "lista" : "incompleta"}</span></small></div></button>`; }).join("")}
      <button class="btn" id="addpz">${icon("mas", 16)} Agregar pieza</button></div>
      <div>${pz ? htmlPieza(pz) : `<div class="card"><div class="empty"><h3>Agrega la primera pieza</h3><p>Cada pieza es un creativo con su narrativa: un video, un estático o un carrusel.</p></div></div>`}</div></div>`;

  const html = `<div class="hero"><div><h1>${esc(P.titulo || "Plan sin título")}</h1><div class="sub">${estadoPill(doc.estado)} ${esc(m.nombreServicio(M, P.servicio))} · ${P.lanzamiento ? "lanza " + fecha(P.lanzamiento, true) : "sin fecha de lanzamiento"} · <span id="guardado">${esc(doc.por)} ${hace(doc.actualizado)}</span></div><div style="margin-top:12px">${stepper}</div></div>
    <div class="acts"><button class="btn" id="ver">${icon("presentar", 16)} Ver presentación</button><button class="btn pri" id="enviar">${icon("enlace", 16)} Enviar a gerencia</button>${["aprobado", "campana"].includes(doc.estado) ? `<button class="btn ok" id="campana">${icon("check", 16)} ${doc.estado === "campana" ? "Campaña creada" : "Pasar a campaña"}</button>` : ""}<button class="btn ghost ic" id="mas" title="Más">${icon("ajustes", 16)}</button></div></div>
    ${pend.length ? `<div class="nota">${icon("ia", 16)}<span><b>${pend.length} sugerencia(s) de la IA</b> esperan revisión. Aparecen bajo cada campo: se toman, se editan o se descartan. Un texto de IA sin editar no se puede enviar a gerencia.</span></div>` : ""}
    ${doc.estado === "cambios" ? `<div class="nota warn"><span><b>Gerencia pidió cambios.</b> Revisa la pestaña Revisión, ajusta las piezas y vuelve a enviar.</span></div>` : ""}
    ${tabs}${cuerpo}`;

  // ── Guardado automático con control de versión ──
  let sucio = false;
  const hacer = async (estado) => {
    try { const r = await api(`/doc/plan/${id}`, { method: "PUT", body: { datos: P, estado, titulo: P.titulo, version: VERS[id] } });
      if (r._status === 409) { aviso("Otra persona guardó este plan recién. Recargo para no pisar su trabajo.", true); VERS[id] = r.version; setTimeout(render, 1200); return false; }
      VERS[id] = r.version; doc.estado = estado; sucio = false; const g = document.getElementById("guardado"); if (g) g.textContent = `guardado ${hace(r.actualizado)}`; return true; } catch (e) { aviso(e.message, true); return false; }
  };
  const guardar = (estado = doc.estado) => { clearTimeout(pendiente); pendiente = null; alVaciar = null; return (cola = cola.then(() => hacer(estado))); };
  const autoguardar = () => { clearTimeout(pendiente); alVaciar = () => guardar(); pendiente = setTimeout(() => guardar(), 1200); };
  const marcar = (p, campo) => { p.autor ||= {}; const prev = p.autor[campo] || {}; p.autor[campo] = { por: S.nombre, en: new Date().toISOString(), ...(prev.ia ? { ia: prev.ia } : {}) }; };
  const cambio = () => { sucio = true; const g = document.getElementById("guardado"); if (g) g.textContent = "guardando…"; autoguardar(); };

  const wire = (el) => {
    el.querySelectorAll("[data-tab]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); tabPlan = a.dataset.tab; render(); }));
    el.querySelectorAll("[data-plan]").forEach((i) => i.addEventListener("input", () => { P[i.dataset.plan] = i.value; cambio(); }));
    el.querySelectorAll("[data-tec]").forEach((i) => i.addEventListener("input", () => { P.tecnica ||= {}; P.tecnica[i.dataset.tec] = i.value; cambio(); }));
    el.querySelectorAll("[data-ubi]").forEach((c) => c.addEventListener("change", () => { P.tecnica ||= {}; P.tecnica.ubic = [...el.querySelectorAll("[data-ubi]:checked")].map((x) => x.dataset.ubi); c.parentElement.classList.toggle("on", c.checked); cambio(); }));
    el.querySelectorAll("[data-portada]").forEach((b) => (b.onclick = async () => { P.portada = P.portada?.clave === b.dataset.portada ? null : { clave: b.dataset.portada, tipo: b.dataset.ptipo }; await guardar(); render(); }));
    el.querySelector("#portfile")?.addEventListener("change", async (e) => { const fl = e.target.files[0]; if (!fl) return; try { const r = await api("/medios", { method: "POST", raw: fl, headers: { "Content-Type": fl.type, "X-Nombre": encodeURIComponent(fl.name) } }); P.portada = { clave: r.clave, tipo: r.tipo }; await guardar(); render(); } catch (er) { aviso(er.message, true); } });
    el.querySelectorAll("[data-pz]").forEach((b) => (b.onclick = async () => { if (sucio) await guardar(); piezaSel = b.dataset.pz; render(); }));
    el.querySelector("#addpz")?.addEventListener("click", async () => { const p = { id: uid(), formato: "video", medios: [], hooks: [{ id: uid(), texto: "", notas: {} }, { id: uid(), texto: "", notas: {} }, { id: uid(), texto: "", notas: {} }], autor: {} }; P.piezas.push(p); piezaSel = p.id; await guardar(); render(); });
    if (pz && tabPlan === "narrativa") {
      el.querySelectorAll("[data-campo]").forEach((t) => t.addEventListener("input", () => { pz[t.dataset.campo] = t.value; marcar(pz, t.dataset.campo); const fl = t.closest(".fl"); const a = pz.autor[t.dataset.campo]; if (fl && a.ia && t.value.trim() !== a.ia.trim()) { fl.classList.remove("ia"); fl.querySelector(".iaflag")?.remove(); } cambio(); }));
      el.querySelector("#pz-nombre")?.addEventListener("input", (e) => { pz.nombre = e.target.value; cambio(); });
      el.querySelectorAll("#fmt button").forEach((b) => (b.onclick = async () => { pz.formato = b.dataset.f; await guardar(); render(); }));
      el.querySelectorAll("[data-hooktxt]").forEach((t) => t.addEventListener("input", () => { const h = pz.hooks.find((x) => x.id === t.dataset.hooktxt); h.texto = t.value; h.por = S.nombre; cambio(); }));
      el.querySelectorAll("[data-nota]").forEach((b) => (b.onclick = async () => { const [hid, k, v] = b.dataset.nota.split("|"); const h = pz.hooks.find((x) => x.id === hid); h.notas ||= {}; h.notas[k] = +v; await guardar(); render(); }));
      el.querySelectorAll("[data-delhook]").forEach((b) => (b.onclick = async () => { pz.hooks = pz.hooks.filter((h) => h.id !== b.dataset.delhook); b.closest(".hook")?.remove(); await guardar(); render(); }));
      el.querySelector("#addhook").onclick = async () => { pz.hooks.push({ id: uid(), texto: "", notas: {} }); await guardar(); render(); };
      el.querySelector("#delpz").onclick = async () => { if (!confirm("¿Quitar esta pieza del plan?")) return; P.piezas = P.piezas.filter((p) => p.id !== pz.id); piezaSel = null; await guardar(); render(); };
      el.querySelectorAll("[data-ratio]").forEach((s) => (s.onchange = () => { pz.medios[+s.dataset.ratio].ratio = s.value; cambio(); }));
      el.querySelectorAll("[data-delmed]").forEach((b) => (b.onclick = async () => { pz.medios.splice(+b.dataset.delmed, 1); await guardar(); render(); }));
      el.querySelector("#vinc").onchange = async (e) => { if (!e.target.value) return; pz.anuncio_ids = [...(pz.anuncio_ids || []), e.target.value]; await guardar(); render(); };
      el.querySelectorAll("[data-desv]").forEach((b) => (b.onclick = async () => { pz.anuncio_ids = pz.anuncio_ids.filter((i) => i !== b.dataset.desv); await guardar(); render(); }));
      el.querySelector("#verzonas")?.addEventListener("click", () => verZonas(pz));
      const drop = el.querySelector("#drop"), file = el.querySelector("#file");
      const subir = async (files) => { for (const fl of files) { if (fl.size > 95 * 1048576) { aviso(`${fl.name}: pesa más de 95 MB`, true); continue; }
        drop.innerHTML = `<span>Subiendo ${esc(fl.name)}… ${(fl.size / 1048576).toFixed(1)} MB</span>`;
        try { const dim = await dimensiones(fl); const r = await api("/medios", { method: "POST", raw: fl, headers: { "Content-Type": fl.type, "X-Nombre": encodeURIComponent(fl.name) } }); pz.medios ||= []; pz.medios.push({ clave: r.clave, tipo: r.tipo, nombre: fl.name, bytes: r.bytes, ...dim, ratio: ratioDe(dim.w, dim.h) || "9:16" }); } catch (e) { aviso(`${fl.name}: ${e.message}`, true); } }
        await guardar(); render(); };
      file.onchange = () => subir([...file.files]);
      drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); }); drop.addEventListener("dragleave", () => drop.classList.remove("over"));
      drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); subir([...e.dataTransfer.files]); });
    }
    // Sugerencias de la IA: se toman (quedan marcadas como IA hasta que una persona edite) o se descartan
    el.querySelectorAll("[data-usar]").forEach((b) => (b.onclick = async () => { const s = sugerencias.find((x) => x.id === b.dataset.usar); const p = P.piezas.find((x) => x.id === s.pieza_id); if (!p) return;
      if (s.campo === "hook") { p.hooks ||= []; const vacio = p.hooks.find((h) => !h.texto?.trim()); const h = vacio || { id: uid(), notas: {} }; h.texto = s.texto; h.ia = s.texto; h.por = "IA"; if (!vacio) p.hooks.push(h); }
      else { p[s.campo] = s.texto; p.autor ||= {}; p.autor[s.campo] = { por: S.nombre, en: new Date().toISOString(), ia: s.texto }; }
      await api(`/sugerencias/${s.id}/estado`, { method: "POST", body: { estado: "usada" } }); await guardar(); render(); }));
    el.querySelectorAll("[data-desc]").forEach((b) => (b.onclick = async () => { await api(`/sugerencias/${b.dataset.desc}/estado`, { method: "POST", body: { estado: "descartada" } }); render(); }));
    el.querySelectorAll("[data-res]").forEach((b) => (b.onclick = async () => { await api(`/comentarios/${b.dataset.res}/resolver`, { method: "POST" }); render(); }));
    el.querySelector("#addcom")?.addEventListener("click", async () => { const t = el.querySelector("#ncom").value.trim(); if (!t) return; await api("/comentarios", { method: "POST", body: { tipo: "plan", ref: id, texto: t } }); render(); });
    el.querySelectorAll("[data-copy]").forEach((b) => (b.onclick = () => copiarEnlace(b.dataset.copy)));
    el.querySelectorAll("[data-rev]").forEach((b) => (b.onclick = async () => { if (!confirm("¿Revocar este enlace? Quien lo tenga ya no podrá abrirlo.")) return; await api(`/enlaces/${b.dataset.rev}/revocar`, { method: "POST" }); render(); }));
    el.querySelector("#ver").onclick = async () => { if (sucio) await guardar(); deckPlan({ ...doc, datos: P }, { M, api, comentarios }); };
    el.querySelector("#enviar").onclick = async () => { P.contexto_prev = contextoPrevio(M, P); P.servicio_nombre = m.nombreServicio(M, P.servicio); await guardar(); const faltas = revisar(P);
      if (faltas.length) return modal(`<h2>Antes de enviar a gerencia</h2><p class="muted">El plan tiene que estar completo y escrito por personas.</p><ul style="margin:0;padding-left:18px;display:grid;gap:6px">${faltas.map((f) => `<li>${esc(f)}</li>`).join("")}</ul><div class="acts"><button class="btn pri" data-cerrar>Entendido</button></div>`);
      const activo = enlaces.find((e) => e.activo); let token = activo?.token;
      if (!token) token = (await api("/enlaces", { method: "POST", body: { tipo: "plan", ref: id } })).token;
      if (doc.estado === "borrador" || doc.estado === "cambios") await guardar("revision");
      const url = enlacePublico(token);
      modal(`<h2>Listo para gerencia</h2><p class="muted">Este enlace abre la presentación sin clave. Gerencia puede comentar cada pieza y aprobar o pedir cambios. Se puede revocar cuando quieras.</p><div class="fl"><input readonly value="${esc(url)}" id="lk"></div><div class="acts"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${icon("ojo", 16)} Abrir</a><button class="btn pri" id="cp">${icon("copiar", 16)} Copiar enlace</button></div>`, { alCerrar: render }).el.querySelector("#cp").onclick = () => copiarEnlace(token); };
    el.querySelector("#campana")?.addEventListener("click", async () => { if (doc.estado === "campana") return nav(P.tecnica?.meta_campana_id && M.camp.get(P.tecnica.meta_campana_id) ? `#/c/${P.tecnica.meta_campana_id}/resumen` : location.hash);
      if (!P.tecnica?.meta_campana_id) { tabPlan = "tecnica"; render(); return aviso("Pega el ID de la campaña creada en Meta en Configuración técnica.", true); } await guardar("campana"); aviso("El plan quedó como campaña. Sus métricas aparecen solas desde mañana."); render(); });
    el.querySelector("#mas").onclick = () => { const { el: b, cerrar } = modal(`<h2>Opciones del plan</h2><div class="stack" style="gap:8px"><button class="btn" id="dup">${icon("copiar", 16)} Duplicar plan</button><button class="btn" id="desc">${doc.estado === "descartado" ? "Volver a borrador" : "Marcar como descartado"}</button><button class="btn danger" id="del">${icon("basura", 16)} Eliminar plan</button></div><div class="acts"><button class="btn" data-cerrar>Cerrar</button></div>`);
      b.querySelector("#dup").onclick = async () => { const nid = "p" + Date.now().toString(36); const d = structuredClone(P); d.titulo += " (copia)"; d.revisiones = []; delete d.tecnica?.meta_campana_id; await api(`/doc/plan/${nid}`, { method: "PUT", body: { datos: d, estado: "borrador", titulo: d.titulo } }); cerrar(); nav(`#/plan/${nid}`); };
      b.querySelector("#desc").onclick = async () => { await guardar(doc.estado === "descartado" ? "borrador" : "descartado"); cerrar(); render(); };
      b.querySelector("#del").onclick = async () => { if (!confirm("¿Eliminar el plan para siempre? Los enlaces de gerencia dejan de funcionar.")) return; await api(`/doc/plan/${id}`, { method: "DELETE" }); cerrar(); nav("#/planes"); }; };
  };
  return { crumbs: `<a href="#/planes">Planificación</a><span>/</span><b>${esc(P.titulo || "Plan")}</b>`, tools: "", html, wire };
}
export const enlacePublico = (t) => `${location.origin}${location.pathname}#/p/${t}`;
function copiarEnlace(t) { navigator.clipboard.writeText(enlacePublico(t)).then(() => aviso("Enlace copiado"), () => aviso("No se pudo copiar: selecciónalo a mano", true)); }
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
