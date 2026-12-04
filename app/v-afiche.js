// Páginas de afiche: un anuncio de Meta (#/c/<campaña>/afiche/<anuncio>) y una publicación orgánica (#/org/publicacion/<id>).
// Arriba, cómo se ve en cada ubicación con sus zonas de riesgo; abajo, versiones, resultados y textos.
import * as m from "./motor.js";
import * as o from "./org-motor.js";
import { escenario, ubicacionesMeta, ubicacionesOrganico, proporcion, UBIC } from "./afiche.js";
import { logo } from "./logos-redes.js";
import { esc, $, $c, n, pct, x, fecha, fechaHora, icon, kpi, hace, aviso } from "./ui.js";

// Resolución real de un medio cuando Meta no la entrega (se mide en el navegador)
const medir = (md) => new Promise((ok) => {
  if (!md?.src || (md.w && md.h)) return ok(md);
  const fin = (w, h) => ok(w && h ? { ...md, w, h, medido: true } : md); const t = setTimeout(() => fin(0, 0), 4000);
  if (md.tipo === "video") { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => { clearTimeout(t); fin(v.videoWidth, v.videoHeight); }; v.onerror = () => { clearTimeout(t); fin(0, 0); }; v.src = md.src; }
  else { const i = new Image(); i.referrerPolicy = "no-referrer"; i.onload = () => { clearTimeout(t); fin(i.naturalWidth, i.naturalHeight); }; i.onerror = () => { clearTimeout(t); fin(0, 0); }; i.src = md.src; }
});
const tablaVersiones = (medios, ubic) => `<table class="tbl vtab"><thead><tr><th class="l">Medio</th><th>Resolución</th><th>Proporción</th><th class="l">Se usa en</th></tr></thead><tbody>${medios.map((md, i) => `<tr><td class="l">${md.tipo === "video" ? "Video" : "Imagen"} ${medios.length > 1 ? i + 1 : ""}</td><td>${md.w ? `${md.w}×${md.h}${md.medido ? ` <small class="muted" title="Copia de la plataforma; Meta no entregó la resolución original">copia</small>` : ""}` : "—"}</td><td>${proporcion(md.w, md.h) || md.ratio || "—"}</td><td class="l">${esc((md.ubicaciones || (medios.length === 1 ? ubic.map((k) => UBIC[k].t) : ["Todas las demás"])).join(", "))}</td></tr>`).join("")}</tbody></table>`;

// ════════════════ FICHA DEL ANUNCIO (todo en una página) ════════════════
const CAMPOS = [["idea", "Idea"], ["angulo", "Ángulo"], ["quien", "A quién le habla"], ["dolor", "Dolor"], ["guion", "Guion"], ["nota", "Nota del equipo"]];
export async function anuncio({ S, M, args, filtro, api }, { recorrido, panelLead }) {
  const c = M.camp.get(args[0]), a = M.ad.get(args[2]);
  if (!c || !a) return { html: `<div class="empty"><h3>Este anuncio no está en los datos</h3><a class="btn" href="#/campanas">Volver</a></div>` };
  const conj = (c.conjuntos || []).find((s) => s.nombre === a.conjunto) || (c.conjuntos || [])[0];
  const ubic = ubicacionesMeta(conj);
  const vers = (a.versiones || []).map((v) => v.tipo === "video" ? { ...v, src: a.video ? `vid/${a.video}.mp4` : null, poster: a.img ? `img/${a.id}.jpg` : "" } : { ...v, src: v.src || (a.img ? `img/${a.id}.jpg` : null) }).filter((v) => v.src);
  let medios = vers.length ? vers : [a.video ? { tipo: "video", src: `vid/${a.video}.mp4`, poster: a.img ? `img/${a.id}.jpg` : "" } : a.img ? { tipo: "imagen", src: `img/${a.id}.jpg` } : null].filter(Boolean);
  const [med, doc] = await Promise.all([Promise.all(medios.map(medir)), api(`/doc/ficha/${a.id}`).then((r) => r.doc).catch(() => null)]);
  medios = med;
  const pieza = { anuncio: true, cuenta: "neisstech", medios, texto: a.bodies?.[0] || "", titular: a.titles?.[0] || "", cta: "Más información" };
  const ESC = escenario(pieza, ubic);
  const f = { ...filtro(), servicio: "", campanas: new Set([c.id]) }, row = m.porAnuncio(M, f).find((r) => r.a.id === a.id);
  const L = [...(M.leadsPorAd.get(a.id) || [])].sort((p, q) => (q.creado || "").localeCompare(p.creado || ""));
  const F = { ...a.ficha_base, ...(doc?.datos || {}) };
  const html = `<div class="fa-head"><a class="back" href="#/c/${c.id}/creativos">${icon("atras", 15)} ${esc(c.nombre.replace(/ \| Leads/, ""))}</a>
      <h1>${esc(a.nombre)}</h1><div class="sub">${a.estado === "ACTIVE" ? `<span class="pill on">Activo</span>` : `<span class="pill">${a.estado === "PAUSED" ? "Pausado" : "Apagado"}</span>`} ${a.tipo} · creado ${fecha(a.creado, true)} · ${ubic.length} ubicaciones${!conj?.fb && !conj?.ig ? " (automáticas)" : ""}</div></div>
    <div class="fa">
      <section class="card fa-izq">${ESC.html}</section>
      <div class="fa-der">
        <section class="card"><div class="cardhead"><h3>Resultado</h3><span class="hint">${esc(m.periodo(S.fil.per).t)}</span></div>
          <div class="kpis kmini">${kpi("Gasto", $c(row?.m.gasto), `${n(row?.m.imp)} impresiones`)}${kpi("Leads", n(row?.leads), `CPL real ${$(row?.cpl)}`)}${kpi("Reuniones", n(row?.terminadas), row?.cTerminada ? `${$(row.cTerminada)} c/u` : "")}
            ${kpi("Negocios", n(row?.negocios))}${kpi("Ganados", n(row?.ganados), $c(row?.venta))}${kpi("ROAS real", x(row?.roas))}${kpi("CTR", pct(row?.m.ctr, 2))}${kpi("CPM", $(row?.m.cpm))}${kpi("Hook rate", a.tipo === "Video" ? pct(row?.m.hookRate, 0) : "—", a.tipo === "Video" ? "3 s ÷ impresiones" : "solo videos")}</div></section>
        <section class="card"><div class="cardhead"><h3>Ficha</h3><span class="hint" id="stf">${doc ? `editada por ${esc(doc.por)} ${hace(doc.actualizado)}` : "ficha base del informe"}</span><div class="right"><button class="btn sm pri" id="gf" disabled>Guardado</button></div></div>
          <div class="fa-ficha">${CAMPOS.map(([k, t]) => `<label><span>${t}</span><textarea data-c="${k}" rows="${k === "guion" ? 6 : 2}">${esc(F[k] || "")}</textarea></label>`).join("")}</div></section>
        <section class="card"><div class="cardhead"><h3>Textos en Meta</h3></div><div class="fa-txt">
          ${(a.bodies || []).map((b, i) => `<div><small>Texto principal${a.bodies.length > 1 ? " " + (i + 1) : ""}</small><p>${esc(b)}</p></div>`).join("")}
          ${(a.titles || []).map((t, i) => `<div><small>Titular${a.titles.length > 1 ? " " + (i + 1) : ""}</small><p><b>${esc(t)}</b></p></div>`).join("")}
          ${(a.descs || []).map((t) => `<div><small>Descripción</small><p>${esc(t)}</p></div>`).join("")}
          ${a.destino ? `<div><small>Destino</small><p class="url">${esc(a.destino)}</p></div>` : ""}</div></section>
        <section class="card"><div class="cardhead"><h3>Versiones</h3><span class="hint">${medios.length === 1 ? "un medio para todas las ubicaciones" : `${medios.length} medios según la ubicación`}</span></div>${tablaVersiones(medios, ubic)}</section>
        <section class="card"><div class="cardhead"><h3>Leads de este anuncio</h3><span class="hint">${L.length ? `${L.length} · el más nuevo primero` : "ninguno identificado"}</span></div>
          ${L.length ? `<div class="fa-leads">${L.map((l) => `<button data-l="${esc(l.id)}"><span><b>${esc(l.nombre)}</b><small>${esc(l.empresa || "")} · ${fecha(l.creado, true)}</small></span>${recorrido(l)}</button>`).join("")}</div>` : ""}</section>
      </div></div>`;
  return { html, crumbs: `<a href="#/c/${c.id}/creativos">${esc(c.nombre.replace(/ \| Leads/, ""))}</a> / <b>${esc(a.nombre)}</b>`, tools: "", wire: (el) => {
    ESC.wire(el);
    el.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => panelLead(M, L.find((l) => l.id === b.dataset.l))));
    const gf = el.querySelector("#gf"); let version = doc?.version;
    el.querySelectorAll("[data-c]").forEach((t) => t.addEventListener("input", () => { gf.disabled = false; gf.textContent = "Guardar ficha"; }));
    gf.onclick = async () => {
      const datos = Object.fromEntries(CAMPOS.map(([k]) => [k, el.querySelector(`[data-c="${k}"]`).value]));
      gf.disabled = true; gf.textContent = "Guardando…";
      try { const r = await api(`/doc/ficha/${a.id}`, { method: "PUT", body: { datos, estado: "ok", titulo: a.nombre, version } }); if (r._status === 409) { aviso("Alguien la editó recién: recarga la página.", true); gf.disabled = false; gf.textContent = "Guardar ficha"; return; } version = r.version; el.querySelector("#stf").textContent = `guardada por ${r.por} recién`; gf.textContent = "Guardado"; aviso("Ficha guardada"); }
      catch (e) { aviso(e.message, true); gf.disabled = false; gf.textContent = "Guardar ficha"; }
    };
  } };
}

// ════════════════ PUBLICACIÓN ORGÁNICA ════════════════
export async function publicacion({ O, args }) {
  const p = O.porId.get(decodeURIComponent(args[0] || ""));
  if (!p) return { html: `<div class="empty"><h3>Esta publicación ya no está</h3><a class="btn" href="#/org/publicaciones">Volver</a></div>`, crumbs: "<b>Publicación</b>", tools: "" };
  const r = o.red(p.red), ubic = ubicacionesOrganico(p);
  const md = await medir({ tipo: "imagen", src: p.miniatura });
  const titulo = String(p.texto || "").split("\n")[0];
  const pieza = { anuncio: false, cuenta: r.usuario.replace(/^@/, ""), medios: md.src ? [md] : [], texto: p.texto || "", titular: titulo };
  const ESC = escenario(pieza, ubic);
  const C = o.conversaciones(O).filter((c) => c.pub?.id === p.id);
  const seg = o.seguidores(O, p.red, { desde: "2000-01-01" }).hoy;
  const v = (k) => (p.m?.[k] == null ? "—" : (k === "vistas" && p.datos?.vistas_aprox ? "≈" : "") + n(p.m[k]));
  const html = `<div class="fa-head"><a class="back" href="#/org/publicaciones">${icon("atras", 15)} Publicaciones</a><h1>${esc(titulo.length > 70 ? titulo.slice(0, 69) + "…" : titulo) || o.TIPOS[p.tipo]}</h1>
      <div class="sub"><span class="rtag">${logo(p.red, 14)}${r.t}</span> · ${o.TIPOS[p.tipo] || p.tipo} · ${fechaHora(p.fecha)} · <a href="${esc(p.enlace)}" target="_blank" rel="noopener">abrir en ${r.t}</a></div></div>
    <div class="fa">
      <section class="card fa-izq">${["reel", "video", "short"].includes(p.tipo) ? `<p class="small muted" style="margin:0 0 var(--s2)">Es un video: se muestra su portada con las zonas donde la interfaz tapa el video.</p>` : ""}${ESC.html}</section>
      <div class="fa-der">
        <section class="card"><div class="cardhead"><h3>Resultado</h3><span class="hint">acumulado hasta hoy</span></div>
          <div class="kpis kmini">${kpi("Me gusta", v("likes"))}${kpi("Comentarios", v("comentarios"))}${kpi("Vistas", v("vistas"))}${kpi("Compartidos", v("compartidos"))}${kpi("Interacciones", n(p.inter))}${kpi("Tasa", seg && p.inter != null ? pct(p.inter / seg, 1) : "—", "÷ seguidores")}</div></section>
        <section class="card"><div class="cardhead"><h3>Comentarios</h3><span class="hint">${C.length ? `${C.length} conversación(es)` : "sin comentarios recogidos"}</span></div>
          ${C.length ? `<div class="pcom">${C.map((c) => `<a href="#/org/mensajes/${encodeURIComponent(c.id)}"><b>${esc(c.autor || "Usuario de " + r.t)}</b><span>${esc(c.ultimo.texto)}</span><em class="${c.estado}">${c.estado === "pendiente" ? "Sin responder" : c.estado === "respondido" ? "Respondido" : "Archivado"}</em></a>`).join("")}</div>` : `<p class="muted small" style="padding:0 var(--s5) var(--s5)">${["instagram", "facebook", "youtube"].includes(p.red) ? "Nadie ha comentado." : `Los comentarios de ${r.t} entran al conectar su API (ver Cuentas).`}</p>`}</section>
        ${p.texto ? `<section class="card"><div class="cardhead"><h3>Texto</h3></div><div class="fa-txt"><p>${esc(p.texto)}</p></div></section>` : ""}
      </div></div>`;
  return { html, crumbs: `<a href="#/org/publicaciones">Publicaciones</a> / <b>${r.t}</b>`, tools: "", wire: (el) => ESC.wire(el) };
}
