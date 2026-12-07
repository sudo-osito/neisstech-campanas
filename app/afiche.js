// Vista previa de un creativo por ubicación: un selector por red (logo + formato) y la vista.
// Anuncios publicados: la vista previa oficial de Meta (interfaz real). Planificación y orgánico: marco simulado
// con la misma disposición de la app. En los formatos 9:16, las zonas de riesgo (lo que la interfaz tapa) van encima.
import { ZONAS, ZONAS_UBIC } from "./zonas.js";
import { logo } from "./logos-redes.js";
import { esc, icon } from "./ui.js";

const Zid = (id) => ZONAS.find((z) => z.id === id);
export const UBIC = {
  "ig-reels": { red: "instagram", t: "Reels", marco: "9:16", ui: "reels", zona: "ig-reels", meta: [320, 622] },
  "ig-stories": { red: "instagram", t: "Stories", marco: "9:16", ui: "stories", zona: "ig-stories", meta: [320, 567] },
  "ig-feed": { red: "instagram", t: "Feed", marco: "4:5", ui: "feed", zona: null, meta: [320, 600] },
  "ig-grilla": { red: "instagram", t: "Grilla del perfil", marco: "3:4", ui: "grilla", zona: null },
  "fb-reels": { red: "facebook", t: "Reels", marco: "9:16", ui: "reels", zona: "fb-reels", meta: [320, 568] },
  "fb-stories": { red: "facebook", t: "Stories", marco: "9:16", ui: "stories", zona: "fb-stories", meta: [320, 567] },
  "fb-feed": { red: "facebook", t: "Feed", marco: "4:5", ui: "feed", zona: null, meta: [335, 640] },
  "yt-video": { red: "youtube", t: "Video", marco: "16:9", ui: "yt", zona: null },
  "yt-shorts": { red: "youtube", t: "Shorts", marco: "9:16", ui: "reels", zona: "yt-shorts" },
  "li-feed": { red: "linkedin", t: "Feed", marco: "4:5", ui: "feed", zona: null },
  "li-vertical": { red: "linkedin", t: "Video vertical", marco: "9:16", ui: "reels", zona: "li-916" },
  "tt": { red: "tiktok", t: "Para ti", marco: "9:16", ui: "reels", zona: "tiktok" },
};
const NOMBRE_RED = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", linkedin: "LinkedIn", tiktok: "TikTok" };
const num = (r) => { const [a, b] = String(r).split(":").map(Number); return a / b; };
export const proporcion = (w, h) => { if (!w || !h) return null; const r = w / h; const C = [["9:16", 9 / 16], ["4:5", 0.8], ["3:4", 0.75], ["1:1", 1], ["16:9", 16 / 9], ["1.91:1", 1.91]]; const b = C.reduce((m, c) => (Math.abs(c[1] - r) < Math.abs(m[1] - r) ? c : m)); return Math.abs(b[1] - r) < 0.03 ? b[0] : `${w}×${h}`; };

// Ubicaciones de Meta según el conjunto (posiciones de Facebook e Instagram). Sin posiciones = automáticas.
export function ubicacionesMeta(conjunto) {
  const fb = String(conjunto?.fb || ""), ig = String(conjunto?.ig || "");
  if (!fb && !ig) return ["ig-reels", "ig-stories", "ig-feed", "fb-reels", "fb-stories", "fb-feed"];
  const u = [];
  if (/\breels\b/.test(ig)) u.push("ig-reels"); if (/\bstory\b/.test(ig)) u.push("ig-stories"); if (/\bstream\b|explore/.test(ig)) u.push("ig-feed");
  if (/facebook_reels/.test(fb)) u.push("fb-reels"); if (/\bstory\b/.test(fb)) u.push("fb-stories"); if (/\bfeed\b|marketplace|video_feeds/.test(fb)) u.push("fb-feed");
  return u;
}
export function ubicacionesOrganico(p) {
  if (p.red === "instagram") return p.tipo === "reel" ? ["ig-reels", "ig-feed", "ig-grilla"] : ["ig-feed", "ig-grilla"];
  if (p.red === "facebook") return ["fb-feed"];
  if (p.red === "youtube") return p.tipo === "short" ? ["yt-shorts"] : ["yt-video"];
  if (p.red === "linkedin") return ["li-feed"];
  if (p.red === "tiktok") return ["tt"];
  return [];
}

// Qué medio usa cada ubicación: la versión que Meta le asigna; si no, la de proporción más parecida.
function medioPara(pieza, k) {
  const u = UBIC[k], M = pieza.medios || [];
  const asignado = M.find((m) => (m.ubicaciones || []).some((x) => x === u.t || (u.t === "Feed" && /Feed/.test(x))));
  if (asignado) return asignado;
  const resto = M.filter((m) => !m.ubicaciones || m.ubicaciones.includes("Todas las demás")), lista = resto.length ? resto : M;
  return lista.reduce((best, m) => { const r = m.w && m.h ? m.w / m.h : num(m.ratio || "9:16"); return !best || Math.abs(r - num(u.marco)) < Math.abs(best._r - num(u.marco)) ? { ...m, _r: r } : best; }, null);
}
// Los videos no parten solos: se ven con su primer cuadro y se reproducen con el botón y la línea de tiempo (conectarVideos).
export const medioHTML = (m) => (!m?.src ? `<div class="af-vacio">Sin medio</div>` : m.tipo === "video" ? `<video src="${esc(m.src)}${m.poster ? "" : "#t=0.1"}" ${m.poster ? `poster="${esc(m.poster)}"` : ""} playsinline preload="metadata"></video><button class="vplay" aria-label="Reproducir">${icon("play", 26)}</button>` : `<img src="${esc(m.src)}" alt="" referrerpolicy="no-referrer">`);
const mmss = (t) => (Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : "0:00");
// Reproductor para cada video dentro de un marco: botón grande sobre el video y, debajo del teléfono, play/pausa, tiempo, línea de tiempo y sonido.
export function conectarVideos(raiz) {
  raiz.querySelectorAll(".af-tel").forEach((tel) => {
    const v = tel.querySelector("video"); if (!v || tel.dataset.vok) return; tel.dataset.vok = "1"; v.muted = false; v.loop = false;
    const big = tel.querySelector(".vplay"), barra = document.createElement("div"); barra.className = "vctl";
    barra.innerHTML = `<button data-pp aria-label="Reproducir">${icon("play", 14)}</button><span class="vt">0:00 / 0:00</span><input type="range" min="0" max="1000" value="0" aria-label="Línea de tiempo"><button data-mu class="vmu">Sonido</button>`;
    tel.after(barra);
    const pp = barra.querySelector("[data-pp]"), rg = barra.querySelector("input"), vt = barra.querySelector(".vt"), mu = barra.querySelector("[data-mu]");
    const estado = () => { const p = !v.paused; tel.classList.toggle("reproduciendo", p); pp.innerHTML = p ? "❚❚" : icon("play", 14); vt.textContent = `${mmss(v.currentTime)} / ${mmss(v.duration)}`; if (!rg.matches(":active")) rg.value = v.duration ? Math.round((v.currentTime / v.duration) * 1000) : 0; mu.classList.toggle("off", v.muted); mu.textContent = v.muted ? "Sin sonido" : "Sonido"; };
    const alternar = (e) => { e?.stopPropagation(); v.paused ? v.play().catch(() => {}) : v.pause(); };
    big?.addEventListener("click", alternar); pp.addEventListener("click", alternar); v.addEventListener("click", alternar);
    rg.addEventListener("input", (e) => { e.stopPropagation(); if (v.duration) v.currentTime = (rg.value / 1000) * v.duration; estado(); });
    rg.addEventListener("click", (e) => e.stopPropagation()); mu.addEventListener("click", (e) => { e.stopPropagation(); v.muted = !v.muted; estado(); });
    ["play", "pause", "timeupdate", "loadedmetadata", "ended", "volumechange"].forEach((ev) => v.addEventListener(ev, estado)); estado();
  });
}
// modo "ubic" (por defecto): la zona propia de la ubicación si está medida; "meta": la regla general de la plataforma
// Las dos capas: la zona de la ubicación (visible) y la regla general de Meta (oculta hasta que se pide con .ver-meta)
export const zonasDoble = (id) => zonasHTML(id, "ubic") + (ZONAS_UBIC[id] ? zonasHTML(id, "meta") : "");
export const zonasHTML = (id, modo = "ubic") => { const z = id && Zid(id); const lista = modo === "ubic" && ZONAS_UBIC[id] ? ZONAS_UBIC[id] : z?.zonas; return lista ? `<div class="af-zonas ${modo === "meta" ? "z-meta" : "z-ubic"}">${lista.map((q) => `<div class="af-z" style="left:${q.x * 100}%;top:${q.y * 100}%;width:${q.w * 100}%;height:${q.h * 100}%"></div>`).join("")}</div>` : ""; };
const corto = (s, k) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > k ? t.slice(0, k - 1) + "…" : t; };
const av = (u) => `<span class="af-av">${logo(u.red, 11, { blanco: u.red !== "instagram" })}</span>`;

// Marco simulado con la disposición de la app (para lo que no tiene vista previa de Meta)
export function simulado(pieza, k) {
  const u = UBIC[k], m = medioHTML(medioPara(pieza, k)), cta = pieza.anuncio ? pieza.cta || "Más información" : "", cuenta = esc(pieza.cuenta || "neisstech");
  const quien = `<div class="af-who">${av(u)}<b>${cuenta}</b>${pieza.anuncio ? "<small>Publicidad</small>" : ""}</div>`;
  if (u.ui === "feed") return `<div class="af-tel"><div class="af-head">${av(u)}<b>${cuenta}</b>${pieza.anuncio ? "<small>Publicidad</small>" : ""}</div>
    ${u.red !== "instagram" && pieza.texto ? `<p class="af-cap top">${esc(corto(pieza.texto, 120))}</p>` : ""}<div class="af-media" style="aspect-ratio:${u.marco.replace(":", "/")}">${m}</div>
    ${cta ? `<div class="af-ctabar"><span>${esc(corto(pieza.titular || "", 34))}</span><b>${esc(cta)}</b></div>` : ""}<div class="af-acts">${icon("corazon", 17)}${icon("coment", 17)}${icon("compartir", 17)}<span></span>${icon("guardar", 17)}</div>
    ${u.red === "instagram" && pieza.texto ? `<p class="af-cap"><b>${cuenta}</b> ${esc(corto(pieza.texto, 110))}</p>` : ""}</div>`;
  if (u.ui === "grilla") return `<div class="af-tel"><div class="af-grilla">${[0, 1, 2, 3, 4, 5].map((i) => (i === 1 ? `<div class="af-media" style="aspect-ratio:3/4">${m}</div>` : "<span></span>")).join("")}</div></div>`;
  if (u.ui === "yt") return `<div class="af-tel"><div class="af-media" style="aspect-ratio:16/9">${m}</div><div class="af-yt"><b>${esc(corto(pieza.titular || pieza.texto, 80))}</b><small>${cuenta}</small></div></div>`;
  // Disposición copiada de las vistas previas oficiales de Meta (GET /{ad}/previews), dic-2026
  const tit = esc(corto(pieza.titular || pieza.texto, 40)), txt = pieza.texto ? esc(corto(pieza.texto, 44)) : "";
  const foto = `<img class="af-pf" src="isotipo.svg" alt="">`, md0 = medioPara(pieza, k);
  const mini = md0?.src ? (md0.tipo === "video" ? `<video src="${esc(md0.src)}#t=1" muted playsinline preload="metadata"></video>` : `<img src="${esc(md0.src)}" alt="">`) : "";
  const av2 = u.red === "tiktok" || u.red === "youtube" ? foto : foto;
  let ov;
  if (u.ui === "stories" && u.red === "instagram") ov = `<div class="af-ov m-igs"><i class="m-prog"></i><div class="m-top">${foto}<div><b>${cuenta}</b><small>${pieza.anuncio ? "Publicidad" : "2 h"}</small></div><span class="m-x">•••</span><span class="m-x">✕</span></div>${cta ? `<div class="m-pill">${icon("enlace", 15)}<span>${esc(cta)}</span></div>` : ""}</div>`;
  else if (u.ui === "stories") ov = `<div class="af-ov m-fbs"><i class="m-prog"></i><div class="m-top">${foto}<div><b>Neisstech</b><small>${pieza.anuncio ? "Anuncio" : "2 h"}</small></div><span class="m-x">•••</span><span class="m-x">✕</span></div>${cta ? `<div class="m-up">⌃</div><div class="m-pill fb">${icon("enlace", 15)}<span>${esc(cta)}</span></div>` : ""}</div>`;
  else if (u.red === "facebook") ov = `<div class="af-ov m-fbr"><div class="m-bot"><div class="m-who">${foto}<b>Neisstech</b></div>${txt ? `<p>${txt} <i>… Más</i></p>` : ""}${cta ? `<div class="m-row"><b class="m-azul">${esc(cta)}</b>${icon("compartir", 22)}</div>` : ""}<div class="m-row"><small class="m-tag">${pieza.anuncio ? "Anuncio" : ""}</small><span>•••</span></div></div></div>`;
  else if (u.red === "tiktok") ov = `<div class="af-ov tt"><div class="af-tabs"><span>Siguiendo</span><b>Para ti</b></div><div class="af-side">${foto}${icon("corazon", 24)}${icon("coment", 24)}${icon("guardar", 24)}${icon("compartir", 24)}</div><div class="af-bot"><b>@${cuenta}</b>${txt ? `<p>${txt}</p>` : ""}${pieza.anuncio ? `<small>Patrocinado</small>` : ""}${cta ? `<b class="af-ttcta">${esc(cta)}</b>` : ""}</div></div>`;
  else if (u.red === "youtube") ov = `<div class="af-ov yts"><div class="af-side">${icon("corazon", 22)}${icon("coment", 22)}${icon("compartir", 22)}</div><div class="af-bot"><div class="af-who">${foto}<b>@${cuenta}</b><span class="af-seg">Suscribirse</span></div>${tit ? `<p>${tit}</p>` : ""}${cta ? `<b class="af-ytcta">${esc(cta)}</b>` : ""}</div></div>`;
  else ov = `<div class="af-ov m-igr"><div class="m-top"><b>Reels</b>${icon("camara", 20)}</div><div class="m-bot">${cta ? `<div class="m-card"><div class="m-card-t"><span class="m-mini">${mini}</span><span>${tit}</span></div><b>${esc(cta)}<i>›</i></b></div>` : ""}<div class="m-who">${foto}<b>${cuenta}</b><span class="m-seg">Seguir</span></div>${txt ? `<p>${txt}</p>` : ""}${pieza.anuncio ? `<small>Anuncio</small>` : ""}</div><div class="m-side">${icon("corazon", 22)}${icon("coment", 22)}${icon("remarketing", 22)}${icon("enviar", 22)}<span>•••</span></div></div>`;
  if (u.ui === "stories" && u.red === "instagram" && pieza.anuncio) return `<div class="af-tel"><div class="af-full igs" style="aspect-ratio:9/16"><div class="igs-m">${m}${zonasDoble(u.zona)}</div>${ov}<div class="m-igs-bar"><span>Anuncio</span>${icon("corazon", 22)}${icon("coment", 22)}${icon("enviar", 22)}</div></div></div>`;
  return `<div class="af-tel"><div class="af-full" style="aspect-ratio:9/16">${m}${zonasDoble(u.zona)}${ov}</div></div>`;
}

// Selector por red (logo + formato) y la vista. adId = vista previa oficial de Meta en las ubicaciones de Meta.
export function vistaPrevia(pieza, ubicaciones, { adId = null, api = null } = {}) {
  const redes = [...new Set(ubicaciones.map((k) => UBIC[k].red))];
  const sel = Object.fromEntries(redes.map((r) => [r, ubicaciones.find((k) => UBIC[k].red === r)]));
  let activa = redes[0];
  const selector = () => `<div class="pv-sel">${redes.map((r) => { const ks = ubicaciones.filter((k) => UBIC[k].red === r);
    return `<label class="pvs ${activa === r ? "on" : ""}" data-r="${r}" title="${NOMBRE_RED[r]}">${logo(r, 18)}${ks.length > 1 ? `<select data-r="${r}" aria-label="Formato en ${NOMBRE_RED[r]}">${ks.map((k) => `<option value="${k}" ${sel[r] === k ? "selected" : ""}>${UBIC[k].t}</option>`).join("")}</select>` : `<span>${UBIC[ks[0]].t}</span>`}</label>`; }).join("")}</div>`;
  const html = `<div class="vprev" data-pv>${selector()}<div class="pv-vista"></div></div>`;
  const wire = (el) => {
    const raiz = el.querySelector("[data-pv]"); if (!raiz) return;
    const vista = raiz.querySelector(".pv-vista");
    const pinta = async () => {
      const k = sel[activa], u = UBIC[k];
      if (adId && api && u.meta) {
        const [w, h] = u.meta;
        vista.innerHTML = `<div class="pv-meta" style="width:${w}px;height:${h}px"><div class="pv-carga">Cargando…</div></div>`;
        try { const r = await api(`/vista/${adId}?u=${k}`); if (sel[activa] !== k) return;
          vista.innerHTML = `<div class="pv-meta" style="width:${w}px;height:${h}px"><iframe src="${esc(r.src)}" width="${w}" height="${h}" scrolling="no" title="Vista previa de Meta"></iframe>${u.marco === "9:16" ? zonasDoble(u.zona) : ""}</div>`; }
        catch { vista.innerHTML = simulado(pieza, k); conectarVideos(vista); }
      } else { vista.innerHTML = simulado(pieza, k); conectarVideos(vista); }
    };
    const cambia = (r) => { activa = r; raiz.querySelector(".pv-sel").outerHTML = selector(); conecta(); pinta(); };
    const conecta = () => {
      raiz.querySelectorAll("label.pvs").forEach((l) => l.addEventListener("click", (e) => { if (e.target.tagName !== "SELECT" && activa !== l.dataset.r) cambia(l.dataset.r); }));
      raiz.querySelectorAll("select[data-r]").forEach((s) => s.addEventListener("change", () => { sel[s.dataset.r] = s.value; cambia(s.dataset.r); }));
    };
    conecta(); pinta();
  };
  return { html, wire };
}
