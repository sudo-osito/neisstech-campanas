// Páginas de afiche: un anuncio de Meta (#/c/<campaña>/afiche/<anuncio>) y una publicación orgánica (#/org/publicacion/<id>).
// Arriba, cómo se ve en cada ubicación con sus zonas de riesgo; abajo, versiones, resultados y textos.
import * as m from "./motor.js";
import * as o from "./org-motor.js";
import { afiche, ubicacionesMeta, ubicacionesOrganico, proporcion, UBIC } from "./afiche.js";
import { logo } from "./logos-redes.js";
import { esc, $, $c, n, pct, x, fecha, fechaHora, icon, kpi } from "./ui.js";

// Resolución real de un medio cuando Meta no la entrega (se mide en el navegador)
const medir = (md) => new Promise((ok) => {
  if (!md?.src || (md.w && md.h)) return ok(md);
  const fin = (w, h) => ok(w && h ? { ...md, w, h, medido: true } : md); const t = setTimeout(() => fin(0, 0), 4000);
  if (md.tipo === "video") { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => { clearTimeout(t); fin(v.videoWidth, v.videoHeight); }; v.onerror = () => { clearTimeout(t); fin(0, 0); }; v.src = md.src; }
  else { const i = new Image(); i.referrerPolicy = "no-referrer"; i.onload = () => { clearTimeout(t); fin(i.naturalWidth, i.naturalHeight); }; i.onerror = () => { clearTimeout(t); fin(0, 0); }; i.src = md.src; }
});
const tablaVersiones = (medios, ubic) => `<table class="tbl vtab"><thead><tr><th class="l">Medio</th><th>Resolución</th><th>Proporción</th><th class="l">Se usa en</th></tr></thead><tbody>${medios.map((md, i) => `<tr><td class="l">${md.tipo === "video" ? "Video" : "Imagen"} ${medios.length > 1 ? i + 1 : ""}</td><td>${md.w ? `${md.w}×${md.h}${md.medido ? ` <small class="muted" title="Copia de la plataforma; Meta no entregó la resolución original">copia</small>` : ""}` : "—"}</td><td>${proporcion(md.w, md.h) || md.ratio || "—"}</td><td class="l">${esc((md.ubicaciones || (medios.length === 1 ? ubic.map((k) => UBIC[k].t) : ["Todas las demás"])).join(", "))}</td></tr>`).join("")}</tbody></table>`;

// ════════════════ ANUNCIO ════════════════
export async function anuncio({ S, M, args, filtro }, { panelCreativo, api }) {
  const c = M.camp.get(args[0]), a = M.ad.get(args[2]);
  if (!c || !a) return { html: `<div class="empty"><h3>Este anuncio no está en los datos</h3><a class="btn" href="#/campanas">Volver</a></div>` };
  const conj = (c.conjuntos || []).find((s) => s.nombre === a.conjunto) || (c.conjuntos || [])[0];
  const ubic = ubicacionesMeta(conj);
  const vers = (a.versiones || []).map((v) => v.tipo === "video" ? { ...v, src: a.video ? `vid/${a.video}.mp4` : null, poster: a.img ? `img/${a.id}.jpg` : "" } : { ...v, src: v.src || (a.img ? `img/${a.id}.jpg` : null) }).filter((v) => v.src);
  let medios = vers.length ? vers : [a.video ? { tipo: "video", src: `vid/${a.video}.mp4`, poster: a.img ? `img/${a.id}.jpg` : "" } : a.img ? { tipo: "imagen", src: `img/${a.id}.jpg` } : null].filter(Boolean);
  medios = await Promise.all(medios.map(medir));
  const pieza = { anuncio: true, cuenta: "neisstech", medios, texto: a.bodies?.[0] || "", titular: a.titles?.[0] || "", cta: "Más información" };
  const AF = afiche(pieza, ubic);
  const f = { ...filtro(), servicio: "", campanas: new Set([c.id]) }, row = m.porAnuncio(M, f).find((r) => r.a.id === a.id);
  const html = `<div class="hero"><div><a class="back" href="#/c/${c.id}/creativos">${icon("atras", 15)} Creativos de ${esc(c.nombre.replace(/ \| Leads/, ""))}</a><h1>${esc(a.nombre)}</h1>
      <div class="sub">${a.estado === "ACTIVE" ? `<span class="pill on">Activo</span>` : `<span class="pill">${a.estado === "PAUSED" ? "Pausado" : "Apagado"}</span>`} ${a.tipo} · ${ubic.length} ubicaciones${conj ? ` · conjunto ${esc(conj.nombre)}` : ""}${!conj?.fb && !conj?.ig ? " · ubicaciones automáticas" : ""}</div></div>
      <div class="acts"><button class="btn" id="ficha">${icon("plan", 15)} Ficha y leads</button></div></div>
    ${AF.html}
    <div class="grid2">
      <div class="card"><div class="cardhead"><h3>Versiones</h3><span class="hint">${medios.length === 1 ? "un solo medio para todas las ubicaciones" : `${medios.length} medios según la ubicación`}</span></div>${tablaVersiones(medios, ubic)}</div>
      <div class="card"><div class="cardhead"><h3>Resultado</h3><span class="hint">${esc(m.periodo(S.fil.per).t)}</span></div>
        <div class="kpis kmini">${kpi("Gasto", $c(row?.m.gasto))}${kpi("Leads", n(row?.leads), `CPL real ${$(row?.cpl)}`)}${kpi("Reuniones", n(row?.terminadas))}${kpi("CTR", pct(row?.m.ctr, 2))}${kpi("Hook rate", a.tipo === "Video" ? pct(row?.m.hookRate, 0) : "—", a.tipo === "Video" ? "3 s ÷ impresiones" : "solo videos")}${kpi("ROAS real", x(row?.roas))}</div></div></div>
    ${pieza.texto || pieza.titular ? `<div class="card pad textos"><h3>Textos del anuncio</h3>${(a.bodies || []).map((b, i) => `<div><small>Texto principal ${a.bodies.length > 1 ? i + 1 : ""}</small><p>${esc(b)}</p></div>`).join("")}${(a.titles || []).map((t, i) => `<div><small>Titular ${a.titles.length > 1 ? i + 1 : ""}</small><p><b>${esc(t)}</b></p></div>`).join("")}</div>` : ""}`;
  return { html, crumbs: `<a href="#/c/${c.id}/creativos">${esc(c.nombre.replace(/ \| Leads/, ""))}</a> / <b>${esc(a.nombre)}</b>`, tools: "", wire: (el) => { AF.wire(el); el.querySelector("#ficha").onclick = () => panelCreativo({ S, M, api }, a, f); } };
}

// ════════════════ PUBLICACIÓN ORGÁNICA ════════════════
export async function publicacion({ O, args }) {
  const p = O.porId.get(decodeURIComponent(args[0] || ""));
  if (!p) return { html: `<div class="empty"><h3>Esta publicación ya no está</h3><a class="btn" href="#/org/publicaciones">Volver</a></div>`, crumbs: "<b>Publicación</b>", tools: "" };
  const r = o.red(p.red), ubic = ubicacionesOrganico(p);
  const md = await medir({ tipo: "imagen", src: p.miniatura });
  const titulo = String(p.texto || "").split("\n")[0];
  const pieza = { anuncio: false, cuenta: r.usuario.replace(/^@/, ""), medios: md.src ? [md] : [], texto: p.texto || "", titular: titulo };
  const AF = afiche(pieza, ubic);
  const C = o.conversaciones(O).filter((c) => c.pub?.id === p.id);
  const seg = o.seguidores(O, p.red, { desde: "2000-01-01" }).hoy;
  const v = (k) => (p.m?.[k] == null ? "—" : (k === "vistas" && p.datos?.vistas_aprox ? "≈" : "") + n(p.m[k]));
  const html = `<div class="hero"><div><a class="back" href="#/org/publicaciones">${icon("atras", 15)} Publicaciones</a><h1>${esc(titulo.length > 70 ? titulo.slice(0, 69) + "…" : titulo) || o.TIPOS[p.tipo]}</h1>
      <div class="sub"><span class="rtag">${logo(p.red, 14)}${r.t}</span> · ${o.TIPOS[p.tipo] || p.tipo} · ${fechaHora(p.fecha)}</div></div>
      <div class="acts"><a class="btn" href="${esc(p.enlace)}" target="_blank" rel="noopener">${icon("enlace", 15)} Abrir en ${r.t}</a></div></div>
    ${["reel", "video", "short"].includes(p.tipo) ? `<p class="small muted af-aviso">Es un video: se muestra su portada. Las zonas de riesgo indican dónde la interfaz tapa el video.</p>` : ""}
    ${AF.html}
    <div class="grid2">
      <div class="card"><div class="cardhead"><h3>Resultado</h3><span class="hint">acumulado hasta hoy</span></div>
        <div class="kpis kmini">${kpi("Me gusta", v("likes"))}${kpi("Comentarios", v("comentarios"))}${kpi("Vistas", v("vistas"))}${kpi("Compartidos", v("compartidos"))}${kpi("Interacciones", n(p.inter))}${kpi("Tasa", seg && p.inter != null ? pct(p.inter / seg, 1) : "—", "÷ seguidores")}</div></div>
      <div class="card"><div class="cardhead"><h3>Comentarios</h3><span class="hint">${C.length ? `${C.length} conversación(es)` : "sin comentarios recogidos"}</span></div>
        ${C.length ? `<div class="pcom">${C.map((c) => `<a href="#/org/mensajes/${encodeURIComponent(c.id)}"><b>${esc(c.autor || "Usuario de " + r.t)}</b><span>${esc(c.ultimo.texto)}</span><em class="${c.estado}">${c.estado === "pendiente" ? "Sin responder" : c.estado === "respondido" ? "Respondido" : "Archivado"}</em></a>`).join("")}</div>` : `<p class="muted small" style="padding:0 var(--s5) var(--s5)">${p.red === "instagram" || p.red === "facebook" || p.red === "youtube" ? "Nadie ha comentado." : `Los comentarios de ${r.t} entran al conectar su API (ver Cuentas).`}</p>`}</div></div>
    ${p.texto ? `<div class="card pad textos"><h3>Texto</h3><p>${esc(p.texto)}</p></div>` : ""}`;
  return { html, crumbs: `<a href="#/org/publicaciones">Publicaciones</a> / <b>${r.t}</b>`, tools: "", wire: (el) => AF.wire(el) };
}
