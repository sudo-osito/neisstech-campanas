// Afiche: cómo se ve un creativo en cada ubicación donde se publica, con la interfaz de la red simulada encima,
// las zonas de riesgo (donde la interfaz tapa el creativo) y la versión o el recorte que usa cada ubicación.
// Lo usan los anuncios (Campañas), las publicaciones orgánicas y la planificación.
import { ZONAS } from "./zonas.js";
import { logo } from "./logos-redes.js";
import { esc, icon } from "./ui.js";

const Zid = (id) => ZONAS.find((z) => z.id === id);
// Ubicaciones: marco (proporción del área del creativo), tipo de interfaz y zona de riesgo que aplica
export const UBIC = {
  "ig-feed": { red: "instagram", t: "Instagram · Feed", et: "Feed", marco: "4:5", ui: "feed", zona: "meta-feed-45" },
  "ig-stories": { red: "instagram", t: "Instagram · Stories", et: "Stories", marco: "9:16", ui: "stories", zona: "meta-reels" },
  "ig-reels": { red: "instagram", t: "Instagram · Reels", et: "Reels", marco: "9:16", ui: "reels", zona: "meta-reels-btn" },
  "ig-grilla": { red: "instagram", t: "Instagram · Grilla del perfil", et: "Grilla", marco: "3:4", ui: "grilla", zona: null },
  "fb-feed": { red: "facebook", t: "Facebook · Feed", et: "Feed", marco: "4:5", ui: "feed", zona: "meta-feed-45" },
  "fb-stories": { red: "facebook", t: "Facebook · Stories", et: "Stories", marco: "9:16", ui: "stories", zona: "meta-reels" },
  "fb-reels": { red: "facebook", t: "Facebook · Reels", et: "Reels", marco: "9:16", ui: "reels", zona: "meta-reels-btn" },
  "yt-video": { red: "youtube", t: "YouTube · Video", et: "Video", marco: "16:9", ui: "yt", zona: null },
  "yt-shorts": { red: "youtube", t: "YouTube · Shorts", et: "Shorts", marco: "9:16", ui: "reels", zona: "yt-shorts" },
  "li-feed": { red: "linkedin", t: "LinkedIn · Feed", et: "Feed", marco: "4:5", ui: "feed", zona: "li-feed" },
  "li-vertical": { red: "linkedin", t: "LinkedIn · Video vertical", et: "Video", marco: "9:16", ui: "reels", zona: "li-916" },
  "tt": { red: "tiktok", t: "TikTok · Para ti", et: "Para ti", marco: "9:16", ui: "reels", zona: "tiktok" },
};
const num = (r) => { const [a, b] = String(r).split(":").map(Number); return a / b; };
export const proporcion = (w, h) => { if (!w || !h) return null; const r = w / h; const C = [["9:16", 9 / 16], ["4:5", 0.8], ["3:4", 0.75], ["1:1", 1], ["16:9", 16 / 9], ["1.91:1", 1.91]]; const b = C.reduce((m, c) => (Math.abs(c[1] - r) < Math.abs(m[1] - r) ? c : m)); return Math.abs(b[1] - r) < 0.03 ? b[0] : `${w}×${h}`; };

// Ubicaciones de Meta según el conjunto de anuncios (posiciones de Facebook e Instagram). Sin posiciones = automáticas.
export function ubicacionesMeta(conjunto) {
  const fb = String(conjunto?.fb || ""), ig = String(conjunto?.ig || "");
  if (!fb && !ig) return ["ig-feed", "ig-stories", "ig-reels", "fb-feed", "fb-stories", "fb-reels"];
  const u = [];
  if (/\bstream\b|explore/.test(ig)) u.push("ig-feed"); if (/\bstory\b/.test(ig)) u.push("ig-stories"); if (/\breels\b/.test(ig)) u.push("ig-reels");
  if (/\bfeed\b|marketplace|video_feeds/.test(fb)) u.push("fb-feed"); if (/\bstory\b/.test(fb)) u.push("fb-stories"); if (/facebook_reels/.test(fb)) u.push("fb-reels");
  return u;
}
// Ubicaciones de una publicación orgánica según su red y formato
export function ubicacionesOrganico(p) {
  if (p.red === "instagram") return p.tipo === "reel" ? ["ig-reels", "ig-feed", "ig-grilla"] : ["ig-feed", "ig-grilla"];
  if (p.red === "facebook") return ["fb-feed"];
  if (p.red === "youtube") return p.tipo === "short" ? ["yt-shorts"] : ["yt-video"];
  if (p.red === "linkedin") return ["li-feed"];
  if (p.red === "tiktok") return ["tt"];
  return [];
}

// Qué medio usa cada ubicación: la versión asignada por Meta a esa ubicación; si no, la de proporción más parecida.
function medioPara(pieza, k) {
  const u = UBIC[k], M = pieza.medios || [];
  const asignado = M.find((m) => (m.ubicaciones || []).some((x) => x === u.et || (u.et === "Feed" && /Feed/.test(x))));
  if (asignado) return asignado;
  const resto = M.filter((m) => !m.ubicaciones || m.ubicaciones.includes("Todas las demás"));
  const lista = resto.length ? resto : M;
  return lista.reduce((best, m) => { const r = m.w && m.h ? m.w / m.h : num(m.ratio || "9:16"); return !best || Math.abs(r - num(u.marco)) < Math.abs(best._r - num(u.marco)) ? { ...m, _r: r } : best; }, null);
}
const ratioMedio = (m) => (m?.w && m?.h ? proporcion(m.w, m.h) : m?.ratio || null);

function medioHTML(m, { autoplay = false } = {}) {
  if (!m?.src) return `<div class="af-vacio">Sin medio</div>`;
  return m.tipo === "video" ? `<video src="${esc(m.src)}" ${m.poster ? `poster="${esc(m.poster)}"` : ""} muted loop playsinline preload="metadata" ${autoplay ? "autoplay" : ""}></video>` : `<img src="${esc(m.src)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
}
function zonasHTML(id) {
  const z = id && Zid(id); if (!z) return "";
  return `<div class="af-zonas">${z.zonas.map((q) => `<div class="af-z ${q.y === 0 && q.h < 0.5 ? "arriba" : ""}" style="left:${q.x * 100}%;top:${q.y * 100}%;width:${q.w * 100}%;height:${q.h * 100}%">${q.t ? `<span>${esc(q.t)}</span>` : ""}</div>`).join("")}</div>`;
}
const cuenta = (pieza, u) => `<span class="af-av">${logo(u.red, 11, { blanco: u.red !== "instagram" })}</span><b>${esc(pieza.cuenta || "neisstech")}</b>${pieza.anuncio ? `<small>Publicidad</small>` : ""}`;
const corto = (s, k) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > k ? t.slice(0, k - 1) + "…" : t; };

// Un marco: la ubicación con su interfaz, el creativo y las zonas de riesgo
function marco(pieza, k, op) {
  const u = UBIC[k], m = medioPara(pieza, k), rm = ratioMedio(m), recorte = rm && rm !== u.marco && !/×/.test(rm) ? rm : null;
  const ui = op.ui, zon = op.zonas;
  const cta = pieza.cta || (pieza.anuncio ? "Más información" : "");
  const area = `<div class="af-media" style="aspect-ratio:${u.marco.replace(":", "/")}">${medioHTML(m, op)}${zon ? zonasHTML(u.ui === "feed" || u.ui === "grilla" || u.ui === "yt" ? u.zona : u.zona) : ""}</div>`;
  let cuerpo;
  if (u.ui === "feed") cuerpo = `${ui ? `<div class="af-head">${cuenta(pieza, u)}<i>···</i></div>${u.red === "linkedin" && pieza.texto ? `<p class="af-cap top">${esc(corto(pieza.texto, 120))}</p>` : ""}` : ""}${area}
      ${ui ? `${pieza.anuncio ? `<div class="af-ctabar"><span>${esc(corto(pieza.titular || pieza.texto, 38))}</span><b>${esc(cta)}</b></div>` : ""}<div class="af-acts">${icon("corazon", 16)}${icon("coment", 16)}${icon("compartir", 16)}<span></span>${icon("guardar", 16)}</div>${u.red !== "linkedin" && pieza.texto ? `<p class="af-cap"><b>${esc(pieza.cuenta || "neisstech")}</b> ${esc(corto(pieza.texto, 110))}</p>` : ""}` : ""}`;
  else if (u.ui === "grilla") cuerpo = `<div class="af-grilla">${[0, 1, 2, 3, 4, 5].map((i) => (i === 1 ? area : `<span></span>`)).join("")}</div>`;
  else if (u.ui === "yt") cuerpo = `${area}${ui ? `<div class="af-yt"><b>${esc(corto(pieza.titular || pieza.texto, 80))}</b><small>${esc(pieza.cuenta || "Neisstech")}</small></div>` : ""}`;
  else cuerpo = `<div class="af-full" style="aspect-ratio:9/16">${medioHTML(m, op)}${ui ? `<div class="af-ov"><div class="af-top">${u.ui === "stories" ? `<i class="af-prog"></i>` : ""}<div class="af-who">${cuenta(pieza, u)}</div></div>
      ${u.ui === "reels" ? `<div class="af-side">${icon("corazon", 20)}${icon("coment", 20)}${icon("compartir", 20)}</div>` : ""}
      <div class="af-bot">${u.ui !== "stories" && pieza.texto ? `<p>${esc(corto(pieza.texto, 90))}</p>` : ""}${cta ? `<b class="af-cta">${esc(cta)}</b>` : ""}</div></div>` : ""}${zon ? zonasHTML(u.zona) : ""}</div>`;
  return `<figure class="af-marco af-u-${u.ui}" data-k="${k}"><figcaption>${logo(u.red, 14)}<b>${esc(u.t)}</b><span>${u.marco}</span></figcaption>
    <div class="af-tel">${cuerpo}</div>
    <div class="af-nota">${recorte ? `<span class="af-warn">Recortado de ${recorte}</span>` : m ? `<span class="af-ok">Versión ${rm || "nativa"}</span>` : ""}${m?.w ? `<span>${m.w}×${m.h}</span>` : ""}</div></figure>`;
}

// Grilla de todas las ubicaciones + controles. Devuelve { html, wire }.
export function afiche(pieza, ubicaciones, op = {}) {
  const est = { ui: op.ui ?? true, zonas: op.zonas ?? true };
  const controles = () => `<div class="af-ctrl"><div class="seg"><button data-t="zonas" class="${est.zonas ? "on" : ""}">${est.zonas ? "Zonas de riesgo visibles" : "Mostrar zonas de riesgo"}</button><button data-t="ui" class="${est.ui ? "on" : ""}">${est.ui ? "Interfaz de la red visible" : "Mostrar interfaz"}</button></div>
    <span class="af-ley"><i></i>Zona donde la interfaz de la red tapa el creativo</span></div>`;
  const grilla = () => ubicaciones.length ? `<div class="af-grid">${ubicaciones.map((k) => marco(pieza, k, est)).join("")}</div>` : `<div class="empty">Sin ubicaciones para mostrar.</div>`;
  const html = `<div class="af" data-af>${controles()}${grilla()}</div>`;
  const wire = (el) => {
    const raiz = el.querySelector("[data-af]"); if (!raiz) return;
    const pinta = () => { raiz.innerHTML = controles() + grilla(); conecta(); };
    const conecta = () => {
      raiz.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { est[b.dataset.t] = !est[b.dataset.t]; pinta(); }));
      raiz.querySelectorAll(".af-marco").forEach((f) => {
        f.onclick = () => ampliar(pieza, f.dataset.k, ubicaciones, est);
        const v = f.querySelector("video"); if (v) { f.onmouseenter = () => v.play().catch(() => {}); f.onmouseleave = () => v.pause(); }
      });
    };
    conecta();
  };
  return { html, wire };
}

// Vista grande de una ubicación (ocupa casi toda la pantalla), con flechas para pasar a la siguiente
function ampliar(pieza, k, ubicaciones, est) {
  let i = ubicaciones.indexOf(k);
  const caja = document.createElement("div"); caja.className = "af-lb";
  const pinta = () => {
    const key = ubicaciones[i], u = UBIC[key], z = u.zona && Zid(u.zona), m = medioPara(pieza, key), rm = ratioMedio(m);
    const recorte = rm && rm !== u.marco && !/×/.test(rm);
    caja.innerHTML = `<div class="af-lbi"><button class="af-x" aria-label="Cerrar">${icon("cerrar", 20)}</button>
      ${ubicaciones.length > 1 ? `<button class="af-nav prev" aria-label="Anterior">${icon("atras", 20)}</button><button class="af-nav next" aria-label="Siguiente">${icon("flecha", 20)}</button>` : ""}
      <div class="af-lbm">${marco(pieza, key, { ...est, autoplay: true })}
        ${recorte && rm === "9:16" ? `<figure class="af-marco af-orig"><figcaption><b>Lo que se recorta</b><span>${rm}</span></figcaption><div class="af-tel"><div class="af-full" style="aspect-ratio:9/16">${medioHTML(m, { autoplay: true })}${zonasHTML("meta-feed-recorte")}</div></div><div class="af-nota"><span>Las franjas rojas no se ven en ${esc(u.t)}</span></div></figure>` : ""}</div>
      <div class="af-lbf"><b>${esc(u.t)}</b> · marco ${u.marco}${m?.w ? ` · medio ${m.w}×${m.h}` : ""}${z ? ` · zonas: confianza ${z.conf} — ${esc(z.fuente)}` : " · sin interfaz encima del creativo"}</div></div>`;
    caja.querySelector(".af-x").onclick = cerrar;
    caja.querySelector(".prev")?.addEventListener("click", (e) => { e.stopPropagation(); i = (i - 1 + ubicaciones.length) % ubicaciones.length; pinta(); });
    caja.querySelector(".next")?.addEventListener("click", (e) => { e.stopPropagation(); i = (i + 1) % ubicaciones.length; pinta(); });
  };
  const tecla = (e) => { if (e.key === "Escape") cerrar(); if (e.key === "ArrowRight") { i = (i + 1) % ubicaciones.length; pinta(); } if (e.key === "ArrowLeft") { i = (i - 1 + ubicaciones.length) % ubicaciones.length; pinta(); } };
  const cerrar = () => { caja.remove(); document.removeEventListener("keydown", tecla); };
  caja.addEventListener("mousedown", (e) => { if (e.target === caja) cerrar(); });
  document.addEventListener("keydown", tecla); document.body.append(caja); pinta();
}

// Escenario de la ficha: una ubicación en grande (un clic en el selector la cambia) o todas juntas,
// con las zonas de riesgo y la interfaz de la red prendibles. En Feed con un 9:16 se ve también lo que se recorta.
export function escenario(pieza, ubicaciones, op = {}) {
  const est = { sel: op.sel && ubicaciones.includes(op.sel) ? op.sel : ubicaciones[0], ui: true, zonas: true };
  const ancho = (k) => { const u = UBIC[k]; const r = num(u.marco); const extra = u.ui === "feed" ? 500 : u.ui === "grilla" ? 330 : u.ui === "yt" ? 330 : 300; return u.ui === "yt" ? "100%" : `min(100%, calc((100vh - ${extra}px) * ${(u.ui === "grilla" ? 2.2 : 1) * r}))`; };
  const selector = () => `<div class="fa-sel" role="tablist">${ubicaciones.map((k) => `<button role="tab" data-u="${k}" class="${est.sel === k ? "on" : ""}" title="${esc(UBIC[k].t)}">${logo(UBIC[k].red, 14)}<span>${esc(UBIC[k].t.replace(/^[^·]+· /, ""))}</span></button>`).join("")}${ubicaciones.length > 1 ? `<button data-u="*" class="${est.sel === "*" ? "on" : ""}">${icon("cuadricula", 14)}<span>Todas</span></button>` : ""}</div>`;
  const ctrl = () => `<div class="fa-ctrl"><label><input type="checkbox" data-t="zonas" ${est.zonas ? "checked" : ""}> Zonas de riesgo</label><label><input type="checkbox" data-t="ui" ${est.ui ? "checked" : ""}> Interfaz de la red</label><span class="af-ley"><i></i>la interfaz tapa esta zona</span></div>`;
  const vista = () => {
    if (est.sel === "*") return `<div class="af-grid fa-todas">${ubicaciones.map((k) => marco(pieza, k, est)).join("")}</div>`;
    const k = est.sel, u = UBIC[k], m = medioPara(pieza, k), rm = ratioMedio(m), z = u.zona && Zid(u.zona);
    const conRecorte = rm === "9:16" && u.marco !== "9:16" && u.ui !== "yt";
    return `<div class="fa-big"><div style="width:${ancho(k)}">${marco(pieza, k, { ...est, autoplay: true })}</div>
      ${conRecorte ? `<div style="width:${`min(42%, calc((100vh - 330px) * ${9 / 16}))`}"><figure class="af-marco af-orig"><figcaption><b>Lo que se recorta</b><span>9:16</span></figcaption><div class="af-tel"><div class="af-full" style="aspect-ratio:9/16">${medioHTML(m, { autoplay: true })}${zonasHTML("meta-feed-recorte")}</div></div><div class="af-nota"><span>Las franjas no se ven en ${esc(u.t)}</span></div></figure></div>` : ""}</div>
      <p class="fa-fuente">${z ? `Zonas: confianza ${z.conf}. ${esc(z.fuente)}` : "Sin interfaz encima del creativo en esta ubicación."}</p>`;
  };
  const html = `<div class="fa-esc" data-esc>${selector()}${ctrl()}<div class="fa-vista">${vista()}</div></div>`;
  const wire = (el) => {
    const raiz = el.querySelector("[data-esc]"); if (!raiz) return;
    const pinta = () => { raiz.innerHTML = selector() + ctrl() + `<div class="fa-vista">${vista()}</div>`; conecta(); };
    const conecta = () => {
      raiz.querySelectorAll("[data-u]").forEach((b) => (b.onclick = () => { est.sel = b.dataset.u; pinta(); }));
      raiz.querySelectorAll("[data-t]").forEach((c) => (c.onchange = () => { est[c.dataset.t] = c.checked; pinta(); }));
      raiz.querySelectorAll(".fa-todas .af-marco").forEach((f) => (f.onclick = () => { est.sel = f.dataset.k; pinta(); }));
      raiz.querySelectorAll(".fa-big video").forEach((v) => v.play().catch(() => {}));
      raiz.querySelectorAll(".fa-todas .af-marco").forEach((f) => { const v = f.querySelector("video"); if (v) { f.onmouseenter = () => v.play().catch(() => {}); f.onmouseleave = () => v.pause(); } });
    };
    conecta();
  };
  return { html, wire };
}
