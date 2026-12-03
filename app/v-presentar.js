// Presentaciones estilo slide (lienzo 1600×900 escalado): planificación de campaña e informes, para el equipo y para gerencia (enlace sin clave).
import * as m from "./motor.js";
import { esc, icon, fecha, $, $c, n, pct, x, aviso, hace } from "./ui.js";
import { medioURL, topHooks, puntaje, verZonas } from "./v-planes.js";
import { slidesInforme } from "./v-informes.js";

const API = "https://neisstech-campanas-api.maxpino.workers.dev";
const FMT = { video: "Video", estatico: "Estático", carrusel: "Carrusel" };
const hdr = (t, r = "") => `<div class="hdr"><img src="logo.svg" alt="Neisstech"><span>${esc(t)}</span><span class="r">${esc(r)}</span></div>`;

// ── Slides del plan ──
export function slidesPlan(doc, { M } = {}) {
  const P = doc.datos, piezas = P.piezas || [];
  const out = [];
  out.push({ html: `<div class="sl cover">${hdr("Planificación de campaña", P.lanzamiento ? "Lanzamiento " + fecha(P.lanzamiento, true) : "")}<div class="ttl"><div class="k">${esc(P.servicio ? nombreServ(M, P) : "Campaña")}</div><h1>${esc(P.titulo || "")}</h1>${P.objetivo ? `<p>${esc(P.objetivo)}</p>` : ""}</div><div class="foot"><span>${piezas.length} pieza${piezas.length === 1 ? "" : "s"} · ${[...new Set(piezas.map((p) => FMT[p.formato]))].join(", ")}</span><span>Neisstech · Marketing</span></div></div>` });
  // Contexto: lo escribe una persona; los números de la campaña anterior del mismo servicio salen del sistema
  const ctxNums = M ? contextoPrevio(M, P) : P.contexto_prev || null;
  if (P.contexto || ctxNums) out.push({ html: `<div class="sl">${hdr(P.titulo, "Contexto")}<div class="bodyy"><h2 class="st">Por qué esta campaña ahora</h2>${P.contexto ? `<p class="lead">${esc(P.contexto)}</p>` : ""}
    ${ctxNums ? `<p class="lead" style="margin-top:34px;font-size:19px;color:var(--muted)">La campaña anterior de este servicio: <b style="color:var(--ink)">${esc(ctxNums.nombre)}</b> (${fecha(ctxNums.desde)} → ${fecha(ctxNums.hasta, true)})</p>
      <div class="kg k5"><div><span>Inversión real</span><b>${$c(ctxNums.costo)}</b></div><div><span>Leads</span><b>${n(ctxNums.leads)}</b><small>${$(ctxNums.cpl)} c/u</small></div><div><span>Reuniones hechas</span><b>${n(ctxNums.reuniones)}</b><small>${$(ctxNums.cReunion)} c/u</small></div><div><span>Pasaron a negocio</span><b>${n(ctxNums.negocios)}</b></div><div class="hl"><span>Ganados</span><b>${n(ctxNums.ganados)}</b><small>${$c(ctxNums.venta)}</small></div></div>` : ""}</div><div class="foot"><span>Neisstech · Marketing</span><span></span></div></div>` });
  piezas.forEach((p, i) => out.push({ pieza: p, html: slidePieza(p, i, piezas.length, P) }));
  out.push({ cierre: true, html: `<div class="sl">${hdr(P.titulo, "Resumen")}<div class="bodyy"><h2 class="st">${piezas.length === 1 ? "La pieza" : `Las ${piezas.length} piezas`}</h2>
    <table class="izq"><colgroup><col style="width:30%"><col style="width:12%"><col style="width:24%"><col style="width:34%"></colgroup><thead><tr><th>Pieza</th><th>Formato</th><th>A quién</th><th>Hook principal</th></tr></thead><tbody>${piezas.map((p, i) => `<tr><td>${esc(p.nombre || `Pieza ${i + 1}`)}</td><td style="text-align:left">${FMT[p.formato]}</td><td style="text-align:left">${esc(p.cargo || "")}${p.area ? " · " + esc(p.area) : ""}</td><td style="text-align:left">${esc(topHooks(p)[0]?.texto || "—")}</td></tr>`).join("")}</tbody></table>
    ${(P.revisiones || []).length ? `<p class="lead" style="margin-top:30px">${(P.revisiones || []).map((r) => `${r.decision === "aprobado" ? "Aprobado" : "Cambios pedidos"} por ${esc(r.por)} · ${fecha(r.en.slice(0, 10), true)}`).join(" · ")}</p>` : ""}</div><div class="foot"><span>Neisstech · Marketing</span><span>Aprueba o pide cambios desde la barra de abajo</span></div></div>` });
  return out;
}
// Números de la campaña anterior del mismo servicio (en la vista pública se usan los guardados al enviar)
export function contextoPrevio(M, P) {
  const prev = P.servicio ? [...M.campanas].filter((c) => c.servicio === P.servicio && c.id !== P.tecnica?.meta_campana_id).sort((a, b) => (b.desde || "").localeCompare(a.desde || ""))[0] : null;
  if (!prev) return null; const r = m.negocio(M, { ...m.periodo("todo"), campanas: new Set([prev.id]), servicio: "" }, {});
  return { nombre: prev.nombre, desde: prev.desde, hasta: prev.hasta, costo: r.meta.costo, leads: r.leads, cpl: r.cpl, reuniones: r.embudo.etapas[3].llegaron, cReunion: r.cTerminada, negocios: r.embudo.etapas[4].llegaron, ganados: r.ganados, venta: r.venta };
}
const nombreServ = (M, P) => (M ? m.nombreServicio(M, P.servicio) : P.servicio_nombre || P.servicio);
function slidePieza(p, i, total, P) {
  const med = p.medios || [], pref = med.find((x) => x.ratio === "9:16") || med.find((x) => x.ratio === "4:5") || med[0];
  const lista = p.formato === "carrusel" ? med : pref ? [pref] : [];
  const tag = (md, k) => md.tipo?.startsWith("video") ? `<video data-car="${k}" ${k ? "hidden" : ""} src="${medioURL(md.clave)}" controls playsinline preload="metadata"></video>` : `<img data-car="${k}" ${k ? "hidden" : ""} src="${medioURL(md.clave)}" alt="">`;
  const hk = topHooks(p);
  return `<div class="sl pieza"><div class="izq">${lista.length ? lista.map(tag).join("") : `<div class="vacio">Creativo pendiente</div>`}<div class="fmt"><span>${FMT[p.formato] || ""}</span>${[...new Set(med.map((x) => x.ratio))].map((r) => `<span>${esc(r)}</span>`).join("")}</div>
      ${lista.length > 1 ? `<div class="car">${lista.map((_, k) => `<button class="${k ? "" : "on"}" data-go="${k}" aria-label="Tarjeta ${k + 1}"></button>`).join("")}</div>` : ""}</div>
    <div class="der"><div class="k">Pieza ${i + 1} de ${total}</div><h2>${esc(p.nombre || `Pieza ${i + 1}`)}</h2>
      <div class="who"><span><b>Cargo</b>${esc(p.cargo || "—")}</span><span><b>Área</b>${esc(p.area || "—")}</span></div>
      <div class="blk"><b>Estrategia</b><p>${esc(p.estrategia || "")}</p></div><div class="blk"><b>Ángulo</b><p style="-webkit-line-clamp:3">${esc(p.angulo || "")}</p></div>
      <div class="blk"><b>Top 3 hooks · ponderados</b><div class="hk">${hk.map((h, k) => `<div><i>${k + 1}</i><span>${esc(h.texto)}</span><em>${puntaje(h) ?? "—"}</em></div>`).join("") || "<p>—</p>"}</div></div>
      <div class="blk"><b>Caption</b><p style="-webkit-line-clamp:3">${esc(p.caption || "")}</p></div>
      ${p.formato === "video" && p.guion ? `<div class="blk guion"><b>Guion</b><p>${esc(p.guion)}</p></div>` : ""}</div></div>`;
}

// ── Motor del deck ──
export function abrirDeck(slides, { titulo = "", inline = null, extra = "", alCambiar, alCerrar } = {}) {
  let i = 0;
  const d = document.createElement("div"); d.className = "deck" + (inline ? " inline" : "");
  d.innerHTML = `<div class="stagew"><div class="slide"></div></div><div class="bar">${inline ? "" : `<button class="btn sm" data-a="cerrar">${icon("cerrar", 14)} Cerrar</button>`}<button class="btn sm ic" data-a="prev" aria-label="Anterior">${icon("atras", 14)}</button><span class="pos"></span><button class="btn sm ic" data-a="next" aria-label="Siguiente">${icon("flecha", 14)}</button>
    <div class="dots">${slides.map((_, k) => `<button data-k="${k}" aria-label="Slide ${k + 1}"></button>`).join("")}</div><button class="btn sm" data-a="zonas" hidden>${icon("zonas", 14)} Formatos y zonas</button>${extra}<button class="btn sm ic" data-a="full" aria-label="Pantalla completa">${icon("presentar", 14)}</button></div>`;
  (inline || document.body).append(d);
  const st = d.querySelector(".stagew"), sl = d.querySelector(".slide");
  const escala = () => { const r = st.getBoundingClientRect(); const s = Math.min((r.width - 32) / 1600, (r.height - 32) / 900); sl.style.transform = `translate(-50%, -50%) scale(${Math.max(0.1, s)})`; };
  const ir = (k) => { i = Math.max(0, Math.min(slides.length - 1, k)); sl.innerHTML = slides[i].html; d.querySelector(".pos").textContent = `${i + 1} / ${slides.length}`;
    d.querySelectorAll(".dots button").forEach((b, j) => b.classList.toggle("on", j === i)); d.querySelector('[data-a="zonas"]').hidden = !slides[i].pieza;
    sl.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => { sl.querySelectorAll("[data-car]").forEach((e) => { e.hidden = e.dataset.car !== b.dataset.go; if (e.tagName === "VIDEO") e.pause(); }); sl.querySelectorAll("[data-go]").forEach((x2) => x2.classList.toggle("on", x2 === b)); }));
    alCambiar?.(i, slides[i]); };
  const k = (e) => { if (e.target.closest("input,textarea")) return; if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); ir(i + 1); } if (["ArrowLeft", "PageUp"].includes(e.key)) ir(i - 1); if (e.key === "Escape" && !inline && !document.querySelector(".modal")) cerrar(); };
  const cerrar = () => { d.remove(); document.removeEventListener("keydown", k); window.removeEventListener("resize", escala); alCerrar?.(); };
  d.querySelector(".bar").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.k) ir(+b.dataset.k); if (b.dataset.a === "prev") ir(i - 1); if (b.dataset.a === "next") ir(i + 1); if (b.dataset.a === "cerrar") cerrar();
    if (b.dataset.a === "zonas") verZonas(slides[i].pieza); if (b.dataset.a === "full") (document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen?.()); });
  st.addEventListener("click", (e) => { if (e.target === st) ir(i + 1); });
  let x0 = null; st.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true }); st.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) ir(i + (dx < 0 ? 1 : -1)); x0 = null; });
  document.addEventListener("keydown", k); window.addEventListener("resize", escala); new ResizeObserver(escala).observe(st);
  ir(0); escala();
  return { ir, cerrar, el: d, actual: () => i };
}
export function deckPlan(doc, { M }) { abrirDeck(slidesPlan(doc, { M }), { titulo: doc.datos.titulo }); }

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
