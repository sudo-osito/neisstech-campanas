// Zonas de riesgo por plataforma y ubicación: dónde la interfaz de la red tapa el anuncio. Medidas en fracción del lienzo (x, y, ancho, alto).
// Fuentes y nivel de confianza: cerebro 30-clientes/neisstech/sistema-medicion/06-zonas-seguras.md
// A = oficial o regla de Max verificada en campañas reales · B = medida por terceros sobre la plantilla oficial · C = sin número oficial (marco conservador)
const Z = (x, y, w, h, t) => ({ x, y, w, h, t });
const META_916 = [Z(0, 0, 1, 0.14, "Perfil y Publicidad"), Z(0, 0.65, 1, 0.35, "Texto, botón de Meta y reacciones"), Z(0, 0.14, 0.06, 0.51, ""), Z(0.94, 0.14, 0.06, 0.51, "")];
export const ZONAS = [
  { id: "meta-reels", plat: "Meta", t: "Reels y Stories", ratio: "9:16", conf: "A", fuente: "Zona unificada de Meta (mar-2026): 14 % arriba, 35 % abajo, 6 % a los lados. Coincide con la regla de Max: y 270–1250.", zonas: META_916 },
  { id: "meta-reels-btn", plat: "Meta", t: "Reels con botones", ratio: "9:16", conf: "A", fuente: "Regla de Max: los botones de Reels ocupan x 960–1080 desde y 900.", zonas: [...META_916, Z(0.889, 0.469, 0.111, 0.181, "Botones")] },
  { id: "meta-feed-recorte", plat: "Meta", t: "Feed (9:16 recortado a 4:5)", ratio: "9:16", conf: "A", fuente: "Por API se sube solo el 9:16 con 5/5/5 y el Feed lo recorta al centro (y 285–1635). Max, 1-dic-2026.", zonas: [Z(0, 0, 1, 0.1484, "Se recorta en Feed"), Z(0, 0.8516, 1, 0.1484, "Se recorta en Feed")] },
  { id: "meta-feed-45", plat: "Meta", t: "Feed 4:5", ratio: "4:5", conf: "A", fuente: "El botón va debajo de la imagen. Margen de 54 px (regla de Max).", zonas: [Z(0, 0, 1, 0.04, ""), Z(0, 0.96, 1, 0.04, ""), Z(0, 0.04, 0.05, 0.92, ""), Z(0.95, 0.04, 0.05, 0.92, "")] },
  { id: "ig-grilla", plat: "Meta", t: "Instagram · grilla del perfil", ratio: "4:5", conf: "B", fuente: "La grilla del perfil muestra 3:4 al centro desde 2025 (linearity, oktopost).", zonas: [Z(0, 0, 0.031, 1, ""), Z(0.969, 0, 0.031, 1, "")] },
  { id: "meta-feed-11", plat: "Meta", t: "Feed 1:1", ratio: "1:1", conf: "A", fuente: "Sin interfaz encima: el texto y el botón van fuera de la imagen.", zonas: [] },
  { id: "tiktok", plat: "TikTok", t: "In-Feed", ratio: "9:16", conf: "B", fuente: "AdManage sobre la plantilla de TikTok: 192 / 538 / 65 / 151 px. TikTok no publica números y la zona cambia con el largo del caption.", zonas: [Z(0, 0, 1, 0.1, "Pestañas y búsqueda"), Z(0, 0.72, 1, 0.28, "Caption, cuenta y CTA"), Z(0, 0.1, 0.06, 0.62, ""), Z(0.86, 0.1, 0.14, 0.62, "Íconos")] },
  { id: "yt-shorts", plat: "YouTube", t: "Shorts (anuncio)", ratio: "9:16", conf: "B", fuente: "Plantilla de Google Ads About video ad specs, medida: 288 / 672 / 48 / 192 px.", zonas: [Z(0, 0, 1, 0.15, "Barra superior"), Z(0, 0.65, 1, 0.35, "Título, CTA y canal"), Z(0, 0.15, 0.044, 0.5, ""), Z(0.822, 0.15, 0.178, 0.5, "Botones")] },
  { id: "li-916", plat: "LinkedIn", t: "Video 9:16 (solo móvil)", ratio: "9:16", conf: "C", fuente: "LinkedIn no publica una zona segura. Marco conservador: 10 % arriba y 20 % abajo. Verificar en Campaign Manager.", zonas: [Z(0, 0, 1, 0.1, "Por verificar"), Z(0, 0.8, 1, 0.2, "Por verificar")] },
  { id: "li-feed", plat: "LinkedIn", t: "Feed 1:1 y 4:5", ratio: "4:5", conf: "B", fuente: "En el Feed el texto y el botón van fuera del creativo.", zonas: [] },
];
export const RATIOS = { "9:16": 9 / 16, "4:5": 4 / 5, "1:1": 1, "1.91:1": 1.91, "16:9": 16 / 9 };
export function ratioDe(w, h) { if (!w || !h) return ""; const r = w / h; let best = "", d = 9; for (const [k, v] of Object.entries(RATIOS)) if (Math.abs(v - r) < d) { d = Math.abs(v - r); best = k; } return d < 0.04 ? best : `${w}×${h}`; }
