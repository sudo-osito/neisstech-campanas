// Zonas de riesgo por plataforma y ubicación: dónde la interfaz de la red tapa el anuncio. Medidas en fracción del lienzo (x, y, ancho, alto).
// Fuentes y nivel de confianza: cerebro 30-clientes/neisstech/sistema-medicion/06-zonas-seguras.md
// A = oficial o regla de Max verificada en campañas reales · B = medida por terceros sobre la plantilla oficial · C = sin número oficial (marco conservador)
const Z = (x, y, w, h, t) => ({ x, y, w, h, t });
// Meta: medido sobre las vistas previas oficiales de Meta (API /previews, 5-dic-2026). Es lo que la interfaz realmente tapa.
const IG_REELS = [Z(0, 0, 1, 0.09, "Reels"), Z(0.04, 0.67, 0.79, 0.16, "Botón"), Z(0, 0.85, 0.84, 0.15, "Perfil y texto"), Z(0.86, 0.79, 0.14, 0.21, "Íconos")];
const IG_STORIES = [Z(0, 0, 1, 0.1, "Perfil"), Z(0.12, 0.9, 0.76, 0.09, "Botón")];
const FB_REELS = [Z(0, 0.75, 0.84, 0.25, "Perfil, texto y botón"), Z(0.86, 0.82, 0.14, 0.18, "Íconos")];
const FB_STORIES = [Z(0, 0, 1, 0.1, "Perfil"), Z(0.1, 0.86, 0.8, 0.13, "Botón")];
export const ZONAS = [
  { id: "ig-reels", plat: "Meta", t: "Instagram Reels", ratio: "9:16", conf: "A", fuente: "Vista previa oficial de Meta (5-dic-2026).", zonas: IG_REELS },
  { id: "ig-stories", plat: "Meta", t: "Instagram Stories", ratio: "9:16", conf: "A", fuente: "Vista previa oficial de Meta (5-dic-2026).", zonas: IG_STORIES },
  { id: "fb-reels", plat: "Meta", t: "Facebook Reels", ratio: "9:16", conf: "A", fuente: "Vista previa oficial de Meta (5-dic-2026).", zonas: FB_REELS },
  { id: "fb-stories", plat: "Meta", t: "Facebook Stories", ratio: "9:16", conf: "A", fuente: "Vista previa oficial de Meta (5-dic-2026).", zonas: FB_STORIES },
  { id: "meta-feed-recorte", plat: "Meta", t: "Feed (9:16 recortado a 4:5)", ratio: "9:16", conf: "A", fuente: "El Feed recorta el 9:16 al centro (y 285–1635).", zonas: [Z(0, 0, 1, 0.1484, "Se recorta en Feed"), Z(0, 0.8516, 1, 0.1484, "Se recorta en Feed")] },
  { id: "meta-feed-45", plat: "Meta", t: "Feed 4:5", ratio: "4:5", conf: "A", fuente: "En el Feed la interfaz va fuera de la imagen.", zonas: [] },
  { id: "tiktok", plat: "TikTok", t: "In-Feed", ratio: "9:16", conf: "B", fuente: "AdManage sobre la plantilla de TikTok.", zonas: [Z(0, 0, 1, 0.08, "Pestañas"), Z(0, 0.74, 0.84, 0.26, "Texto y botón"), Z(0.86, 0.45, 0.14, 0.42, "Íconos")] },
  { id: "yt-shorts", plat: "YouTube", t: "Shorts", ratio: "9:16", conf: "B", fuente: "Plantilla de Google Ads.", zonas: [Z(0, 0, 1, 0.07, "Barra"), Z(0, 0.76, 0.84, 0.24, "Título y canal"), Z(0.85, 0.46, 0.15, 0.42, "Íconos")] },
  { id: "li-916", plat: "LinkedIn", t: "Video vertical", ratio: "9:16", conf: "C", fuente: "LinkedIn no publica una zona.", zonas: [Z(0, 0, 1, 0.08, "Barra"), Z(0, 0.82, 1, 0.18, "Texto")] },
  { id: "li-feed", plat: "LinkedIn", t: "Feed", ratio: "4:5", conf: "B", fuente: "En el Feed el texto y el botón van fuera del creativo.", zonas: [] },
];
export const RATIOS = { "9:16": 9 / 16, "4:5": 4 / 5, "1:1": 1, "1.91:1": 1.91, "16:9": 16 / 9 };
export function ratioDe(w, h) { if (!w || !h) return ""; const r = w / h; let best = "", d = 9; for (const [k, v] of Object.entries(RATIOS)) if (Math.abs(v - r) < d) { d = Math.abs(v - r); best = k; } return d < 0.04 ? best : `${w}×${h}`; }
