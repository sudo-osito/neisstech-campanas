// Zonas de riesgo por plataforma y ubicación: dónde la interfaz de la red tapa el anuncio. Medidas en fracción del lienzo (x, y, ancho, alto).
// Fuentes y nivel de confianza: cerebro 30-clientes/neisstech/sistema-medicion/06-zonas-seguras.md
// A = oficial o regla de Max verificada en campañas reales · B = medida por terceros sobre la plantilla oficial · C = sin número oficial (marco conservador)
const Z = (x, y, w, h, t) => ({ x, y, w, h, t });
// Fuentes oficiales (investigadas el 5-dic-2026; detalle en el cerebro, 06-zonas-seguras):
// · Meta, Guía de anuncios (Reels de Instagram, Stories de Instagram y de Facebook): «deja un margen aproximado del 14 % en la
//   parte superior, del 35 % en la parte inferior y del 6 % a cada lado del activo».
// · TikTok, plantilla oficial In-Feed Standard (720×1280): 160 px arriba, 440 px abajo, 80 px a cada lado y una columna de
//   120 px a la derecha desde y = 560.
// · Google, plantilla oficial de anuncios verticales de YouTube (1080×1920): 289 px arriba, 673 abajo, 48 a la izquierda, 192 a la derecha.
// · LinkedIn no publica zona segura: no se dibuja nada.
const META = [Z(0, 0, 1, 0.14), Z(0, 0.65, 1, 0.35), Z(0, 0.14, 0.06, 0.51), Z(0.94, 0.14, 0.06, 0.51)];
const FUENTE_META = "Guía de anuncios de Meta: 14 % arriba, 35 % abajo y 6 % a cada lado.";
// Zona propia de cada ubicación: lo que tapa la interfaz, medido en la vista previa OFICIAL de Meta (GET /{ad}/previews,
// leyendo la posición de cada elemento en el DOM; 7-dic-2026, anuncio V4 de Hovmand). Fracciones del creativo 9:16; lo que
// Meta dibuja fuera del creativo (la barra «Anuncio» de IG Stories, el texto bajo el Reel) no cuenta.
export const ZONAS_UBIC = {
  "ig-reels": [Z(0, 0, 1, 0.101), Z(0.044, 0.747, 0.774, 0.161), Z(0.044, 0.942, 0.393, 0.058), Z(0.89, 0.896, 0.07, 0.104)],
  "ig-stories": [Z(0, 0, 1, 0.087), Z(0.135, 0.908, 0.73, 0.073)],
  "fb-reels": [Z(0.02, 0.749, 0.82, 0.233), Z(0.87, 0.855, 0.09, 0.125)],
  "fb-stories": [Z(0, 0, 1, 0.087), Z(0.088, 0.85, 0.824, 0.115)],
};
export const ZONAS = [
  { id: "ig-reels", plat: "Meta", t: "Instagram Reels", ratio: "9:16", conf: "A", fuente: FUENTE_META, zonas: META },
  { id: "ig-stories", plat: "Meta", t: "Instagram Stories", ratio: "9:16", conf: "A", fuente: FUENTE_META, zonas: META },
  { id: "fb-reels", plat: "Meta", t: "Facebook Reels", ratio: "9:16", conf: "A", fuente: FUENTE_META, zonas: META },
  { id: "fb-stories", plat: "Meta", t: "Facebook Stories", ratio: "9:16", conf: "A", fuente: FUENTE_META, zonas: META },
  { id: "meta-feed-recorte", plat: "Meta", t: "Feed (9:16 recortado a 4:5)", ratio: "9:16", conf: "A", fuente: "El Feed muestra el 9:16 recortado a 4:5 al centro.", zonas: [Z(0, 0, 1, 0.1484, "Se recorta en Feed"), Z(0, 0.8516, 1, 0.1484, "Se recorta en Feed")] },
  { id: "meta-feed-45", plat: "Meta", t: "Feed 4:5", ratio: "4:5", conf: "A", fuente: "En el Feed la interfaz va fuera de la imagen.", zonas: [] },
  { id: "tiktok", plat: "TikTok", t: "In-Feed", ratio: "9:16", conf: "A", fuente: "Plantilla oficial In-Feed Standard de TikTok (720×1280).", zonas: [Z(0, 0, 1, 0.125), Z(0, 0.65625, 1, 0.34375), Z(0, 0.125, 0.1111, 0.53125), Z(0.8889, 0.125, 0.1111, 0.53125), Z(0.7222, 0.4375, 0.1667, 0.21875)] },
  { id: "yt-shorts", plat: "YouTube", t: "Shorts", ratio: "9:16", conf: "A", fuente: "Plantilla oficial de Google para anuncios verticales en YouTube (1080×1920).", zonas: [Z(0, 0, 1, 0.1505), Z(0, 0.6495, 1, 0.3505), Z(0, 0.1505, 0.0444, 0.499), Z(0.8222, 0.1505, 0.1778, 0.499)] },
  { id: "li-916", plat: "LinkedIn", t: "Video vertical", ratio: "9:16", conf: "—", fuente: "LinkedIn no publica una zona segura.", zonas: [] },
  { id: "li-feed", plat: "LinkedIn", t: "Feed", ratio: "4:5", conf: "—", fuente: "LinkedIn no publica una zona segura.", zonas: [] },
];
export const RATIOS = { "9:16": 9 / 16, "4:5": 4 / 5, "1:1": 1, "1.91:1": 1.91, "16:9": 16 / 9 };
export function ratioDe(w, h) { if (!w || !h) return ""; const r = w / h; let best = "", d = 9; for (const [k, v] of Object.entries(RATIOS)) if (Math.abs(v - r) < d) { d = Math.abs(v - r); best = k; } return d < 0.04 ? best : `${w}×${h}`; }
