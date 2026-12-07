// Presentaciones estilo slide (lienzo 1600×900 escalado): planificación de campaña e informes, para el equipo y para gerencia (enlace sin clave).
import * as m from "./motor.js";
import { esc, icon, fecha, $, $c, n, pct, x, aviso, hace } from "./ui.js";
import { medioURL, miniURL, topHooks, puntaje, verZonas, ubicacionesPlan } from "./v-planes.js";
import { slidesInforme } from "./v-informes.js";
import { simulado, zonasHTML, zonasDoble, medioHTML, conectarVideos, UBIC } from "./afiche.js";
import { logo } from "./logos-redes.js";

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
const hdr = (t, r = "") => `<div class="hdr"><img src="logo.svg" alt="Neisstech"><span>${esc(t)}</span><span class="r">${esc(r)}</span></div>`;

// ── Slides del plan ──
export function slidesPlan(doc, { M, api, editable = false } = {}) {
  EDITA = editable;
  const P = doc.datos, piezas = P.piezas || [];
  const out = [];
  out.push(portada(P, piezas, M));
  // Contexto: lo escribe una persona; los números de la campaña anterior del mismo servicio salen del sistema
  const ctxNums = M ? contextoPrevio(M, P) : P.contexto_prev || null;
  if (P.contexto || ctxNums || EDITA) out.push({ html: `<div class="sl">${hdr(P.titulo, "Contexto")}<div class="bodyy"><h2 class="st">Por qué esta campaña ahora</h2>${ed("contexto", P.contexto, P.contexto ? `<p class="lead">${esc(P.contexto)}</p>` : "", { multi: true, cls: "lead", ph: "Por qué esta campaña ahora" })}
    ${ctxNums ? `<p class="lead" style="margin-top:34px;font-size:19px;color:var(--muted)">La campaña anterior de este servicio: <b style="color:var(--ink)">${esc(ctxNums.nombre)}</b> (${fecha(ctxNums.desde)} → ${fecha(ctxNums.hasta, true)})</p>
      <div class="kg k5"><div><span>Inversión real</span><b>${$c(ctxNums.costo)}</b></div><div><span>Leads</span><b>${n(ctxNums.leads)}</b><small>${$(ctxNums.cpl)} c/u</small></div><div><span>Reuniones hechas</span><b>${n(ctxNums.reuniones)}</b><small>${$(ctxNums.cReunion)} c/u</small></div><div><span>Pasaron a negocio</span><b>${n(ctxNums.negocios)}</b></div><div class="hl"><span>Ganados</span><b>${n(ctxNums.ganados)}</b><small>${$c(ctxNums.venta)}</small></div></div>` : ""}</div><div class="foot"><span>Neisstech · Marketing</span><span></span></div></div>` });
  const destinos = [], hojas = [];
  const hoja = (titulo) => { const h = { html: slidePiezas(piezas, P, titulo) }; hojas.push(h); return h; };
  if (piezas.length > 1) out.push(hoja("Las piezas"));
  piezas.forEach((p, i) => { destinos.push(out.length); out.push({ pieza: p, ...slidePieza(p, i, piezas.length, P, api) }); const t = slideTextos(p, i, piezas.length, P); if (t) out.push({ pieza: p, html: t }); });

  if (P.tecnica?.url || P.tecnica?.destino) out.push(slideDestino(P, piezas, api));
  if (mariaVisible(P)) { out.push(slideMariaPlan(P), slideMariaLlamada(P)); if (P.maria?.objeciones?.length) out.push(slideMariaObjeciones(P)); }
  if (api && piezas.length) out.push(slideMaria(P, piezas, api, M));
  if (piezas.length) { const r = hoja("Resumen"); r.cierre = true; out.push(r); }
  for (const h of hojas) h.wire = (sl, { ir }) => sl.querySelectorAll("[data-ir]").forEach((f) => (f.onclick = () => ir(destinos[+f.dataset.ir])));
  out.push(contraportada(P, piezas));
  return out;
}
// Números de la campaña anterior del mismo servicio (en la vista pública se usan los guardados al enviar)
export function contextoPrevio(M, P) {
  const prev = P.servicio ? [...M.campanas].filter((c) => c.servicio === P.servicio && c.id !== P.tecnica?.meta_campana_id).sort((a, b) => (b.desde || "").localeCompare(a.desde || ""))[0] : null;
  if (!prev) return null; const r = m.negocio(M, { ...m.periodo("todo"), campanas: new Set([prev.id]), servicio: "" }, {});
  return { nombre: prev.nombre, desde: prev.desde, hasta: prev.hasta, costo: r.meta.costo, leads: r.leads, cpl: r.cpl, reuniones: r.embudo.etapas[3].llegaron, cReunion: r.cTerminada, negocios: r.embudo.etapas[4].llegaron, ganados: r.ganados, venta: r.venta };
}
const nombreServ = (M, P) => (M ? m.nombreServicio(M, P.servicio) : P.servicio_nombre || P.servicio);
// Medios de una pieza, ordenados 9:16 → 4:5 → resto, en el formato que entiende el marco simulado
const mediosDe = (p) => [...(p.medios || [])].sort((a, b) => ORDEN_R.indexOf(a.ratio) - ORDEN_R.indexOf(b.ratio)).map((md) => ({ tipo: md.tipo?.startsWith("video") ? "video" : "imagen", src: medioURL(md.clave), mini: miniURL(md.clave), w: md.w, h: md.h, ratio: md.ratio }));
const ORDEN_R = ["9:16", "4:5", "1:1", "16:9"];
const DONDE = { "9:16": ["ig-reels", "Reels y Stories"], "4:5": ["ig-feed", "Feed"], "1:1": ["ig-feed", "Feed"] };
const piezaVista = (p, P, md) => ({ anuncio: true, cuenta: "neisstech", medios: [md], texto: p.caption || "", titular: p.meta?.titulos?.[0] || topHooks(p)[0]?.texto || p.nombre || "", cta: "Más información" });

// Todas las piezas juntas en 9:16, con sus zonas de riesgo
function slidePiezas(piezas, P, titulo = "Las piezas") {
  const rev = (P.revisiones || []).at(-1);
  return `<div class="sl hoja2">${hdr(P.titulo, titulo)}<div class="bodyy"><h2 class="st">${piezas.length === 1 ? "1 pieza" : `${piezas.length} piezas`}</h2>
    <div class="sheet" style="--n:${Math.min(piezas.length, 6)}">${piezas.map((p, i) => { const md = mediosDe(p).find((x) => x.ratio === "9:16") || mediosDe(p)[0];
      return `<figure data-ir="${i}" title="Ver la pieza"><div class="sh-m">${md ? `<img loading="lazy" src="${md.mini}" alt="" onerror="this.onerror=null;${"this.src='"}${md.tipo === "video" ? "" : md.src}${"'"}">${md.tipo === "video" ? `<span class="sh-play">${icon("play", 18)}</span>` : ""}` : `<div class="vacio">Pendiente</div>`}</div>
        <figcaption><b>${esc(p.nombre || `Pieza ${i + 1}`)}</b><span>${FMT[p.formato] || ""} · ${[...new Set((p.medios || []).map((x) => x.ratio))].join(" y ") || "sin versión"}</span></figcaption></figure>`; }).join("")}</div></div>
    ${rev && titulo === "Resumen" ? `<div class="foot"><span></span><span>${rev.decision === "aprobado" ? "Aprobado" : "Cambios pedidos"} por ${esc(rev.por)} · ${fecha(rev.en.slice(0, 10), true)}</span></div>` : ""}</div>`;
}
// Contraportada: cierra con la misma foto y el nombre de la campaña, sin más texto.
function contraportada(P, piezas) {
  const md = P.portada?.clave ? { tipo: P.portada.tipo, src: medioURL(P.portada.clave) } : (() => { const t = piezas.flatMap((p) => mediosDe(p)); return t.find((x) => x.tipo !== "video" && x.ratio === "9:16") || t.find((x) => x.tipo !== "video") || t[0]; })();
  const partes = String(P.titulo || "").split(/\s*\|\s*/).filter(Boolean);
  return { html: `<div class="sl cov2 contra"><div class="cv-img">${md ? `<img src="${md.tipo === "video" ? md.mini : md.src}" alt="">` : ""}</div>
    <div class="cv-txt"><div class="cv-top"><img src="logo.svg" alt="Neisstech"></div><div class="cv-mid"><div class="cv-k">${esc(partes.slice(1).join(" · "))}</div><h1>${esc(partes[0] || "")}</h1>${P.lanzamiento ? `<p>Lanzamiento · ${fecha(P.lanzamiento, true)}</p>` : ""}</div><div></div></div></div>` };
}
// Portada de revista: la foto (o un cuadro del video) a sangre a la derecha y el título a la izquierda.
// La imagen es la portada elegida en Configuración técnica o, si no hay, el primer creativo.
function portada(P, piezas, M) {
  const T = P.tecnica || {}, md = P.portada?.clave ? { tipo: P.portada.tipo, src: medioURL(P.portada.clave) } : (() => { const todos = piezas.flatMap((p) => mediosDe(p)); return todos.find((x) => x.tipo !== "video" && x.ratio === "9:16") || todos.find((x) => x.tipo !== "video") || todos[0]; })();
  const img = md ? `<img src="${md.tipo === "video" ? md.mini : md.src}" alt="">` : "";
  const partes = String(P.titulo || "").split(/\s*\|\s*/).filter(Boolean);
  const redes = [...new Set(ubicacionesPlan(P).map((k) => UBIC[k]?.red).filter(Boolean))];
  const datos = [["Lanzamiento", P.lanzamiento ? fecha(P.lanzamiento, true) : "—"], ["Dónde", redes.map((r) => ({ instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube", linkedin: "LinkedIn" }[r])).join(" y ") || "—"],
    ["Piezas", `${piezas.length} · ${[...new Set(piezas.map((p) => FMT[p.formato]))].join(", ").toLowerCase()}`], ["Inversión diaria", T.presupuesto ? $c(+T.presupuesto) : "—"]];
  return { html: `<div class="sl cov2"><div class="cv-txt"><div class="cv-top"><img src="logo.svg" alt="Neisstech"><span>Planificación de campaña</span></div>
    <div class="cv-mid"><div class="cv-k">${esc(partes.slice(1).join(" · ") || (P.servicio ? nombreServ(M, P) : "Campaña"))}</div><h1>${esc(partes[0] || "")}</h1>${ed("objetivo", P.objetivo, P.objetivo ? `<p>${esc(P.objetivo)}</p>` : "", { tag: "p", ph: "Objetivo de la campaña" })}</div>
    <dl class="cv-datos">${datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div>
    <div class="cv-img">${img}</div></div>` };
}

// La pieza, interactiva: el creativo grande al centro y, a la derecha, la columna para configurarlo: versión, ubicación
// (solo donde se publica la campaña) y qué se ve encima. El video se reproduce con su línea de tiempo.
const NOMBRE_UBIC = (k) => `${{ instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube", linkedin: "LinkedIn" }[UBIC[k].red]} · ${UBIC[k].t}`;
const ZU = new Set(["ig-reels", "ig-stories", "fb-reels", "fb-stories"]);
const VERT = ["ig-reels", "ig-stories", "fb-reels", "fb-stories", "tt", "yt-shorts"], CUAD = ["ig-feed", "fb-feed", "li-feed"];
function slidePieza(p, i, total, P, api) {
  const med = mediosDe(p), adId = p.meta?.ad_id, plan = ubicacionesPlan(P);
  const est = { v: 0, u: null, zonas: true, meta: false, ui: true, real: false };
  const html = `<div class="sl pz5"><div class="pz-esc"></div><aside class="pz-lado">
      <div class="pz-k">Pieza ${i + 1} de ${total} · ${FMT[p.formato] || ""}</div><h2>${esc(p.nombre || `Pieza ${i + 1}`)}</h2>
      <div class="pz-ctl"></div>
      ${p.estrategia || EDITA ? `<div class="pz-estr"><span>Estrategia</span>${ed(`pz:${p.id}.estrategia`, p.estrategia, `<p>${esc(p.estrategia)}</p>`, { tag: "p", multi: true, ph: "La estrategia de la pieza" })}</div>` : ""}</aside></div>`;
  const wire = (sl) => {
    const ctl = sl.querySelector(".pz-ctl"), esc2 = sl.querySelector(".pz-esc");
    if (!med.length) { esc2.innerHTML = `<div class="vacio">Creativo pendiente</div>`; return; }
    const pinta = async () => {
      const md = med[est.v], base = md.ratio === "9:16" ? VERT : CUAD;
      let lista = base.filter((k) => plan.includes(k)); if (!lista.length) lista = base.filter((k) => UBIC[k].red === "instagram" || UBIC[k].red === "facebook");
      if (!lista.includes(est.u)) est.u = lista[0];
      const redes = [...new Set(lista.map((k) => UBIC[k].red))], redAct = UBIC[est.u].red, formatos = lista.filter((k) => UBIC[k].red === redAct);
      const u = UBIC[est.u], puedeReal = !!(adId && api && u.meta);
      const grupo = (t, cuerpo) => `<div class="pz-g"><span>${t}</span>${cuerpo}</div>`;
      ctl.innerHTML = (med.length > 1 ? grupo("Versión", `<div class="pz-seg">${med.map((x, k) => `<button data-v="${k}" class="${k === est.v ? "on" : ""}"><b>${esc(x.ratio)}</b><small>${x.w ? `${x.w}×${x.h}` : ""}</small></button>`).join("")}</div>`) : "")
        + grupo("Red", `<div class="pz-seg">${redes.map((r) => `<button data-red="${r}" class="${r === redAct ? "on" : ""}"><span class="pz-red">${logo(r, 16)}${{ instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube", linkedin: "LinkedIn" }[r]}</span></button>`).join("")}</div>`)
        + (formatos.length > 1 ? grupo("Formato", `<div class="pz-seg">${formatos.map((k) => `<button data-u="${k}" class="${k === est.u ? "on" : ""}"><b>${esc(UBIC[k].t)}</b></button>`).join("")}</div>`) : "")
        + grupo("Ver", `<div class="pz-sw">${u.zona ? `<button data-t="zonas" class="${est.zonas ? "on" : ""}"><i></i>Zonas de riesgo</button>${u.zona && ZU.has(est.u) ? `<button data-t="meta" class="${est.meta ? "on" : ""}"><i></i>Regla general de Meta</button>` : ""}` : ""}<button data-t="ui" class="${est.ui && !est.real ? "on" : ""}"><i></i>Interfaz de la red</button>${puedeReal ? `<button data-t="real" class="${est.real ? "on" : ""}"><i></i>Vista real de Meta</button>` : ""}</div>${u.zona ? "" : `<small class="pz-nota">En el Feed la interfaz va fuera del creativo.</small>`}`);
      const pieza = { anuncio: true, cuenta: "neisstech", medios: [md], texto: p.caption || "", titular: p.meta?.titulos?.[0] || topHooks(p)[0]?.texto || p.nombre || "", cta: "Más información" };
      if (est.real && puedeReal) {
        const [w, h] = u.meta; const k = Math.min(1.4, 800 / h);
        esc2.innerHTML = `<div class="pc-real" style="width:${w * k}px;height:${h * k}px"><div style="transform:scale(${k});transform-origin:0 0;width:${w}px;height:${h}px"><div class="pv-carga">Cargando la vista de Meta…</div></div></div>`;
        try { const r = await api(`/vista/${adId}?u=${est.u}`); esc2.querySelector(".pc-real > div").innerHTML = `<iframe src="${esc(r.src)}" width="${w}" height="${h}" scrolling="no" title="Vista previa de Meta"></iframe>${u.marco === "9:16" ? `<div class="${est.zonas ? "" : "sinzonas"} ${est.meta ? "ver-meta" : ""}" style="position:absolute;inset:0">${zonasDoble(u.zona)}</div>` : ""}`; }
        catch { esc2.querySelector(".pc-real > div").innerHTML = `<div class="pv-carga">Meta no entregó la vista</div>`; }
      } else {
        const marco = est.ui ? simulado(pieza, est.u) : `<div class="af-tel"><div class="${u.marco === "9:16" ? "af-full" : "af-media"}" style="aspect-ratio:${md.ratio === "9:16" && u.marco !== "9:16" ? "4/5" : u.marco.replace(":", "/")}">${medioHTML(md)}${zonasDoble(u.zona)}</div></div>`;
        esc2.innerHTML = `<div class="pc-tel ${est.zonas ? "" : "sinzonas"} ${est.meta ? "ver-meta" : ""} ${u.marco === "9:16" ? "v" : "c"}">${marco}</div>`;
        conectarVideos(esc2);
      }
      ctl.querySelectorAll("[data-v]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); est.v = +b.dataset.v; pinta(); }));
      ctl.querySelectorAll("[data-u]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); est.u = b.dataset.u; pinta(); }));
      ctl.querySelectorAll("[data-red]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const mismo = UBIC[est.u].t; est.u = lista.find((k) => UBIC[k].red === b.dataset.red && UBIC[k].t === mismo) || lista.find((k) => UBIC[k].red === b.dataset.red); pinta(); }));
      ctl.querySelectorAll("[data-t]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const t = b.dataset.t; if (t === "real") est.real = !est.real; else if (t === "ui") { est.ui = est.real ? true : !est.ui; est.real = false; } else if (t === "meta") est.meta = !est.meta; else est.zonas = !est.zonas; pinta(); }));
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
      esc2.innerHTML = `<div class="dst-cel"><div class="pv-carga">Cargando el formulario de Meta…</div></div>`;
      if (!ad || !api) { esc2.firstElementChild.innerHTML = `<div class="pv-carga">El formulario se ve cuando la campaña tiene anuncios en Meta</div>`; return; }
      try { const f = await api(`/formulario/${ad}`); esc2.firstElementChild.innerHTML = formularioHTML(f); }
      catch (e) { esc2.firstElementChild.innerHTML = `<div class="pv-carga">${esc(e.message)}</div>`; }
      return;
    }
    if (!api && url) { esc2.innerHTML = `<div class="dst-cel"><div class="pv-carga">La vista de la página se ve dentro del sistema.<br><br><a href="${esc(url)}" target="_blank" rel="noopener">Abrir la página</a></div></div>`; return; }
    if (esWa || !url) { esc2.innerHTML = `<div class="dst-cel"><div class="pv-carga">${esWa ? "El anuncio abre un chat de WhatsApp con Neisstech" : "Falta la URL de destino en Técnica"}</div></div>`; return; }
    let html2 = null;
    const pinta = () => {
      ctl.innerHTML = [["cel", "Celular"], ["pc", "Escritorio"]].map(([k, t]) => `<button data-d="${k}" class="${est.disp === k ? "on" : ""}">${t}</button>`).join("");
      ctl.querySelectorAll("[data-d]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); est.disp = b.dataset.d; pinta(); }));
      esc2.innerHTML = est.disp === "cel" ? `<div class="dst-cel"><iframe sandbox="allow-scripts allow-forms" title="Landing"></iframe></div>` : `<div class="dst-pc"><div class="dst-bar"><i></i><i></i><i></i><span>${esc(url.replace(/^https?:\/\//, ""))}</span></div><div class="dst-pcv"><iframe sandbox="allow-scripts allow-forms" title="Landing"></iframe></div></div>`;
      if (html2) esc2.querySelector("iframe").srcdoc = html2; else esc2.querySelector("iframe").srcdoc = `<p style="font:16px system-ui;color:#888;padding:24px">Cargando la página…</p>`;
    };
    pinta();
    try { const sep = url.includes("?") ? "&" : "?"; const r = await api(`/destino?u=${encodeURIComponent(url + sep + UTM(P, piezas[0]))}`); html2 = r.html; const f = esc2.querySelector("iframe"); if (f) f.srcdoc = html2; }
    catch (e) { esc2.querySelector("iframe").srcdoc = `<p style="font:16px system-ui;color:#c00;padding:24px">${esc(e.message)}</p>`; }
  };
  return { html, wire };
}
function formularioHTML(f) {
  const q = f.preguntas || [];
  return `<div class="lf"><div class="lf-top"><b>${esc(f.nombre || "Formulario")}</b></div>
    ${f.intro ? `<div class="lf-intro"><b>${esc(f.intro.titulo || "")}</b><p>${esc(f.intro.texto || "")}</p></div>` : ""}
    <div class="lf-q">${q.map((x) => `<label><span>${esc(x.label)}</span>${x.opciones?.length ? `<select disabled>${x.opciones.map((o) => `<option>${esc(o)}</option>`).join("")}</select>` : `<input disabled placeholder="${esc(x.tipo === "EMAIL" ? "correo@empresa.cl" : x.tipo === "PHONE" ? "+56 9 …" : "")}">`}</label>`).join("")}</div>
    ${f.gracias ? `<div class="lf-ty"><b>${esc(f.gracias.titulo || "")}</b><p>${esc(f.gracias.texto || "")}</p></div>` : ""}</div>`;
}

// Probar el recorrido completo: María llama a Max como si fuera un lead nuevo que llegó por el anuncio elegido.
const FLUJO_DE = { hovmand: "Hovmand", safetygate: "Safety Gate", pintura: "Pintura", hologramas: "Hologramas" };
function slideMaria(P, piezas, api, M) {
  const est = { pieza: 0, modo: "landing", flujos: null, enviando: false, res: null };
  const html = `<div class="sl maria2">${hdr(P.titulo, "")}<div class="mr2"><h2>Test María</h2><div class="mr2-g"><div class="mr2-piezas"></div><aside class="mr2-card"></aside></div></div></div>`;
  const wire = async (sl) => {
    const cp = sl.querySelector(".mr2-piezas"), card = sl.querySelector(".mr2-card");
    const flujo = () => { const f = est.flujos || []; return est.modo === "landing" ? f.find((x) => x.general) : f.find((x) => x.nombre === "Directo a " + FLUJO_DE[P.servicio]); };
    const pinta = () => {
      cp.innerHTML = piezas.map((p, i) => { const md = mediosDe(p).find((x) => x.ratio === "9:16") || mediosDe(p)[0];
        return `<button data-p="${i}" class="${i === est.pieza ? "on" : ""}"><span class="mr2-m">${md ? `<img loading="lazy" src="${md.mini}" alt="">` : ""}</span><span>${esc(p.nombre || `Pieza ${i + 1}`)}</span></button>`; }).join("");
      const directo = FLUJO_DE[P.servicio];
      card.innerHTML = `<div class="mr2-k">Llega desde</div><div class="mr2-pz">${esc(piezas[est.pieza].nombre || "")}</div>
        <div class="mr2-k">Flujo</div><div class="mr2-seg"><button data-m="landing" class="${est.modo === "landing" ? "on" : ""}">Como la landing</button>${directo ? `<button data-m="directo" class="${est.modo === "directo" ? "on" : ""}">Directo a ${esc(directo)}</button>` : ""}</div>
        <div class="mr2-k">Llama a</div><div class="mr2-tel">+56 9 9802 9260</div>
        <button class="mr2-go" ${est.enviando || !flujo() ? "disabled" : ""}>${est.enviando ? "Pidiendo la llamada…" : "Llamarme ahora"}</button>
        ${est.res ? `<div class="mr2-res ${est.res.ok ? "ok" : "mal"}">${est.res.ok ? "María te está llamando." : esc(est.res.error)}</div>` : ""}`;
      cp.querySelectorAll("[data-p]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); est.pieza = +b.dataset.p; est.res = null; pinta(); }));
      card.querySelectorAll("[data-m]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); est.modo = b.dataset.m; est.res = null; pinta(); }));
      card.querySelector(".mr2-go").onclick = async (e) => {
        e.stopPropagation(); const p = piezas[est.pieza];
        if (!confirm(`María va a llamar ahora al +56 9 9802 9260 como si llegaras desde "${p.nombre}". ¿Sigo?`)) return;
        est.enviando = true; est.res = null; pinta();
        try { est.res = await api("/maria/probar", { method: "POST", body: { flujo: flujo().id, servicio: P.servicio || "", campana: P.tecnica?.nombre_meta || P.titulo || "", conjunto: (P.tecnica?.conjuntos || "").split(" · ")[0], anuncio: p.nombre || "", landing: P.tecnica?.url || "" } }); }
        catch (er) { est.res = { error: er.message }; }
        est.enviando = false; pinta();
      };
    };
    pinta();
    if (!est.flujos) { try { est.flujos = (await api("/maria/flujos")).flujos || []; } catch (e) { est.flujos = []; est.res = { error: e.message }; } pinta(); }
  };
  return { html, wire };
}

// Textos que corre la pieza (5/5/5 de Meta) y el guion, si es video
// Texto escrito como copy: cada frase en su línea, respetando los saltos que escribió la persona.
const frases = (t) => String(t || "").split(/\n\s*\n/).map((bl) => bl.split(/\n/).flatMap((l) => l.split(/(?<=[.!?…])\s+(?=[¿¡"“A-ZÁÉÍÓÚÑ0-9])/)).map((x) => x.trim()).filter(Boolean)).filter((bl) => bl.length);
const copyHTML = (t) => frases(t).map((bl) => `<div class="cp-bl">${bl.map((f) => `<p>${esc(f)}</p>`).join("")}</div>`).join("");
function slideTextos(p, i, total, P) {
  const t = p.meta || {}, cuerpos = t.textos_principales?.length ? t.textos_principales : p.caption ? [p.caption] : [], tit = t.titulos || [], des = t.descripciones || [], hk = topHooks(p);
  const esVideo = p.formato === "video", r = `pz:${p.id}`;
  const EN = [["Eyebrow", "en_eyebrow", "e"], ["Título", "en_titulo", "t"], ["Bajada", "en_bajada", "b"], ["Botón", "en_cta", "c"]];
  const enPieza = EN.filter(([, k]) => EDITA || String(p[k] || "").trim());
  if (!EDITA && !cuerpos.length && !(esVideo && p.guion) && !enPieza.length && !hk.length) return null;
  const izq = esVideo && (p.guion || EDITA) ? `<div class="tx-k">Guion</div>${ed(`${r}.guion`, p.guion, `<div class="cp">${copyHTML(p.guion)}</div>`, { multi: true, cls: "cp-ed", ph: "Escena por escena" })}`
    : enPieza.length ? `<div class="tx-k">Lo que dice la pieza</div><div class="enp">${enPieza.map(([n2, k, c]) => `<div class="enp-${c}"><span>${n2}</span>${ed(`${r}.${k}`, p[k], `<p>${esc(p[k])}</p>`, { tag: "p", multi: k === "en_bajada", ph: n2 })}</div>`).join("")}</div>`
    : `<div class="tx-k">Guion</div><p class="tx-falta">Falta escribir lo que dice la pieza.</p>`;
  const lista = (k, arr) => (EDITA && !arr.length ? [""] : arr).map((c, j) => ed(`${r}.meta.${k}.${j}`, c, `<span>${esc(c)}</span>`, { tag: "span", ph: k === "titulos" ? "Titular" : "Descripción" })).join("");
  const cu = EDITA && !cuerpos.length ? [""] : cuerpos;
  return `<div class="sl tx3">${hdr(P.titulo, `Pieza ${i + 1} de ${total} · textos`)}<div class="tx3-g"><div class="tx3-izq"><h2>${esc(p.nombre || "")}</h2>${p.cargo || p.area ? `<div class="tx-para">Para <b>${esc([p.cargo, p.area].filter(Boolean).join(" · "))}</b></div>` : ""}${izq}</div>
    <div class="tx3-der">${hk.length ? `<div class="tx-k">Hooks${hk.some((h) => puntaje(h) != null) ? " · ponderados" : ""}</div><ol class="tx-hk">${hk.map((h) => `<li>${ed(`${r}.hooks.${p.hooks.indexOf(h)}.texto`, h.texto, `<span>${esc(h.texto)}</span>`, { tag: "span", ph: "Hook" })}${puntaje(h) != null ? `<em>${puntaje(h)}</em>` : ""}</li>`).join("")}</ol>` : ""}
      ${cu.length ? `<div class="tx-k">Texto principal${cu.length > 1 ? `<span class="tx-vs">${cu.map((_, k) => `<button data-go="tp${i}-${k}" class="${k ? "" : "on"}">${k + 1}</button>`).join("")}</span>` : ""}</div><div class="tx-cu">${cu.map((c, k) => `<div data-car="tp${i}-${k}" ${k ? "hidden" : ""}>${ed(`${r}.meta.textos_principales.${k}`, c, `<div class="cp">${copyHTML(c)}</div>`, { multi: true, cls: "cp-ed", ph: "Texto principal" })}</div>`).join("")}</div>` : ""}
      ${tit.length || EDITA ? `<div class="tx-k">Titulares</div><div class="tx-ch">${lista("titulos", tit)}</div>` : ""}
      ${des.length || EDITA ? `<div class="tx-k">Descripciones</div><div class="tx-ch">${lista("descripciones", des)}</div>` : ""}</div></div>
</div>`;
}

// ── María: el plan de la campaña (objetivo, cómo habla, qué recibe cada lead) y la llamada (guion y objeciones) ──
// Vive en P.maria; se escribe y corrige en la misma presentación con «Editar textos».
const mariaVisible = (P) => EDITA || !!(P.maria && (P.maria.objetivo || P.maria.llamada?.length));
const lineas = (t) => String(t || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
function slideMariaPlan(P) {
  const R = P.maria || {}, fl = R.flujos?.length ? R.flujos : EDITA ? [{}] : [];
  return { html: `<div class="sl mp">${hdr(P.titulo, "María")}<div class="mp-g"><div class="mp-izq"><div class="mp-k">El plan de María</div>
      ${ed("maria.objetivo", R.objetivo, `<div class="mp-obj">${lineas(R.objetivo).map((l, k) => `<p class="${k ? "" : "uno"}">${esc(l)}</p>`).join("")}</div>`, { multi: true, cls: "mp-obj", ph: "Qué cuenta como éxito" })}
      <div class="mp-t">Cómo habla</div>${ed("maria.voz", R.voz, `<ul class="mp-voz">${lineas(R.voz).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`, { multi: true, cls: "mp-voz", ph: "Una regla por línea" })}</div>
    <div class="mp-der"><div class="mp-t">Qué hace con cada lead</div><div class="mp-fl">${fl.map((f, k) => `<div class="mp-f"><div class="mp-fh">${ed(`maria.flujos.${k}.t`, f.t, `<b>${esc(f.t)}</b>`, { tag: "b", ph: "Quién" })}${ed(`maria.flujos.${k}.cuando`, f.cuando, `<em>${esc(f.cuando)}</em>`, { tag: "em", ph: "Qué hace" })}</div>${ed(`maria.flujos.${k}.d`, f.d, `<p>${esc(f.d)}</p>`, { tag: "p", ph: "Detalle" })}</div>`).join("")}</div></div></div></div>`, wire: (sl) => encajar(sl.querySelector(".mp-g")) };
}
// Si el texto no cabe, se achica la letra (hasta 62 %) en vez de cortarse: lo que escribe el equipo puede crecer.
const encajar = (el) => { if (!el) return; let k = 1; el.style.setProperty("--k", k); while (el.scrollHeight > el.clientHeight + 1 && k > 0.62) { k -= 0.03; el.style.setProperty("--k", k); } };
// El número de cada paso sale del título si lo trae («1b · Si contesta otra persona»); si no, es el orden.
const numPaso = (t, k) => { const m2 = String(t || "").match(/^\s*(\d+[a-z]?)\s*[·.)\-–]\s*(.+)$/i); return m2 ? [m2[1], m2[2]] : [String(k + 1), t || ""]; };
function slideMariaLlamada(P) {
  const R = P.maria || {}, ll = R.llamada?.length ? R.llamada : EDITA ? [{}] : [];
  return { html: `<div class="sl mp ml">${hdr(P.titulo, "María")}<div class="mp-g uno"><div class="mp-izq"><div class="mp-k">La llamada</div>
      <ol class="ml-pasos ${ll.length > 5 ? "dos" : ""}">${ll.map((x, k) => { const [nu, ti] = numPaso(x.t, k); return `<li><i>${esc(nu)}</i><div>${ed(`maria.llamada.${k}.t`, x.t, `<b>${esc(ti)}</b>`, { tag: "b", ph: "Etapa" })}${ed(`maria.llamada.${k}.d`, x.d, `<p>${esc(x.d)}</p>`, { tag: "p", multi: true, ph: "Qué dice o pregunta" })}</div></li>`; }).join("")}</ol></div></div></div>`,
    wire: (sl) => encajar(sl.querySelector(".mp-g")) };
}
function slideMariaObjeciones(P) {
  const R = P.maria || {}, ob = R.objeciones?.length ? R.objeciones : EDITA ? [{}] : [];
  return { html: `<div class="sl mp ml">${hdr(P.titulo, "María")}<div class="mp-g uno"><div class="mp-izq"><div class="mp-k">Si el cliente dice</div>
      <div class="ml-ob">${ob.map((x, k) => `<div>${ed(`maria.objeciones.${k}.t`, x.t, `<b>${esc(x.t)}</b>`, { tag: "b", ph: "Objeción" })}${ed(`maria.objeciones.${k}.d`, x.d, `<p>${esc(x.d)}</p>`, { tag: "p", ph: "Respuesta" })}</div>`).join("")}</div></div></div></div>`,
    wire: (sl) => encajar(sl.querySelector(".mp-g")) };
}

// ── Motor del deck ──
export function abrirDeck(slides0, { titulo = "", inline = null, extra = "", alCambiar, alCerrar, alBoton, alEditar } = {}) {
  let i = 0, slides = slides0;
  const d = document.createElement("div"); d.className = "deck" + (inline ? " inline" : "");
  d.innerHTML = `<div class="stagew"><div class="slide"></div></div><div class="bar">${inline ? "" : `<button class="btn sm" data-a="cerrar">${icon("cerrar", 14)} Cerrar</button>`}<button class="btn sm ic" data-a="prev" aria-label="Anterior">${icon("atras", 14)}</button><span class="pos"></span><button class="btn sm ic" data-a="next" aria-label="Siguiente">${icon("flecha", 14)}</button>
    <div class="dots">${slides.map((_, k) => `<button data-k="${k}" aria-label="Slide ${k + 1}"></button>`).join("")}</div><button class="btn sm" data-a="zonas" hidden>${icon("zonas", 14)} Formatos y zonas</button>${extra}<button class="btn sm ic" data-a="full" aria-label="Pantalla completa">${icon("presentar", 14)}</button></div>`;
  (inline || document.body).append(d);
  const st = d.querySelector(".stagew"), sl = d.querySelector(".slide");
  const escala = () => { const r = st.getBoundingClientRect(); const s = Math.min((r.width - 32) / 1600, (r.height - 32) / 900); sl.style.transform = `translate(-50%, -50%) scale(${Math.max(0.1, s)})`; };
  const ir = (k) => { i = Math.max(0, Math.min(slides.length - 1, k)); sl.innerHTML = slides[i].html; d.querySelector(".pos").textContent = `${i + 1} / ${slides.length}`;
    d.querySelectorAll(".dots button").forEach((b, j) => b.classList.toggle("on", j === i)); d.querySelector('[data-a="zonas"]').hidden = !slides[i].pieza;
    sl.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => { sl.querySelectorAll("[data-car]").forEach((e) => { e.hidden = e.dataset.car !== b.dataset.go; if (e.tagName === "VIDEO") e.pause(); }); sl.querySelectorAll("[data-go]").forEach((x2) => x2.classList.toggle("on", x2 === b)); }));
    d.querySelector('[data-a="zonas"]').hidden = true;
    slides[i].wire?.(sl.firstElementChild, { ir });
    sl.querySelectorAll("[data-ed]").forEach((e) => { const v0 = e.innerText.trim();
      e.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !e.hasAttribute("data-multi")) { ev.preventDefault(); e.blur(); } if (ev.key === "Escape") { e.innerText = v0; e.blur(); } ev.stopPropagation(); });
      e.addEventListener("blur", () => { const v = e.innerText.replace(/\u00a0/g, " ").replace(/\n{3,}/g, "\n\n").trim(); if (v !== v0) alEditar?.(e.dataset.ed, v, e); }); });
    alCambiar?.(i, slides[i]); };
  const k = (e) => { if (e.target.closest("input,textarea,[contenteditable]")) return; if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); ir(i + 1); } if (["ArrowLeft", "PageUp"].includes(e.key)) ir(i - 1); if (e.key === "Escape" && !inline && !document.querySelector(".modal")) cerrar(); };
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
  const rehacer = (nuevas, pintar = true) => { const n0 = slides.length; slides = nuevas; if (nuevas.length !== n0) d.querySelector(".dots").innerHTML = slides.map((_, k2) => `<button data-k="${k2}" aria-label="Slide ${k2 + 1}"></button>`).join(""); if (pintar) ir(Math.min(i, slides.length - 1)); else d.querySelector(".pos").textContent = `${i + 1} / ${slides.length}`; };
  return { ir, cerrar, rehacer, el: d, actual: () => i };
}
// Presentación del plan dentro del sistema. Con guardar (el del editor) se pueden corregir los textos en vivo,
// por ejemplo mientras gerencia comenta: se guarda al salir de cada campo, en el mismo plan.
export function deckPlan(doc, { M, api, guardar, alCerrar } = {}) {
  let edita = false;
  const hacer = () => slidesPlan(doc, { M, api, editable: edita });
  const boton = () => `<button class="btn sm ${edita ? "on" : ""}" data-a="editar">${icon("editar", 14)} ${edita ? "Listo" : "Editar textos"}</button><span class="ed-est"></span>`;
  const dk = abrirDeck(hacer(), { titulo: doc.datos.titulo, alCerrar, extra: guardar ? `<span class="ed-w">${boton()}</span>` : "",
    alBoton: (a) => { if (a !== "editar") return; edita = !edita; dk.el.classList.toggle("editando", edita); dk.el.querySelector(".ed-w").innerHTML = boton(); dk.rehacer(hacer()); },
    alEditar: async (ruta, v) => { ponerEn(doc.datos, ruta, v); const est = dk.el.querySelector(".ed-est"); est.textContent = "Guardando…"; est.className = "ed-est";
      const ok = await guardar(); est.textContent = ok === false ? "No se guardó" : "Guardado"; est.className = "ed-est " + (ok === false ? "mal" : "ok"); dk.rehacer(hacer(), false); } });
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
