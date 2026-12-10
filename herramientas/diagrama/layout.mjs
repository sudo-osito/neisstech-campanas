// Calcula la posición de cada forma y el recorrido de cada flecha del diagrama (app/flujo-diagrama-datos.js) y escribe
// app/flujo-diagrama-layout.js. Es UN solo diagrama (Max, 9-dic): los embudos son zonas y las flechas cruzan entre ellas.
//  1. Cada zona se ordena sola con ELK (layered, de arriba hacia abajo, flechas ortogonales): así cada embudo se lee limpio.
//  2. Las zonas se ubican al lado de donde nacen: WhatsApp directo → Campaña → Si no contesta / Reagendar → Remarketing.
//  3. Las flechas que cruzan de una zona a otra se trazan con un enrutador propio (A* en grilla, ángulos rectos, esquiva las formas);
//     las que van al mismo destino comparten camino, como un haz, para que no se vuelva una maraña.
// Correr después de cambiar los datos:  cd herramientas/diagrama && npm install && node layout.mjs
import ELK from "elkjs/lib/elk.bundled.js";
import { writeFileSync } from "node:fs";
import { GRUPOS, NODOS, FLECHAS } from "../../app/flujo-diagrama-datos.js";

const elk = new ELK();
const HOLGURA = 1.12, TT = 15, TS = 12.5, LT = 20, LS = 17;   // tamaños del título y la bajada (deben calzar con el CSS .dg-n)
const anchoTxt = (t, px) => HOLGURA * [...t].reduce((s, ch) => s + (/[mwMWÑ@]/.test(ch) ? 0.86 : /[A-ZÁÉÍÓÚ]/.test(ch) ? 0.68 : /[iljtf.,:;!¡'|ı]/.test(ch) ? 0.3 : ch === " " ? 0.28 : 0.56) * px, 0);
const lineas = (t, max, px) => { const out = []; let l = ""; for (const w of t.split(/\s+/)) { const c = l ? l + " " + w : w; if (l && anchoTxt(c, px) > max) { out.push(l); l = w; } else l = c; } if (l) out.push(l); return out; };
function medir(nd) {
  const k = nd.k;
  if (k === "dec") {
    const ls = lineas(nd.t, 160, TT), tw = Math.max(...ls.map((l) => anchoTxt(l, TT))), th = ls.length * LT;
    const w = Math.max(180, Math.ceil(tw / 0.54)), h = Math.max(96, Math.ceil(th / (1 - tw / w) + 28));
    return { w, h };
  }
  const W = { ini: 230, fin: 230, esp: 200, ev: 240 }[k] || 250;
  const lado = { esp: 40, ini: 34, fin: 34, ev: 30 }[k] || 24;
  const tl = lineas(nd.t, W - lado * 2, TT).length, sl = nd.s ? lineas(nd.s, W - lado * 2, TS).length : 0;
  const extra = { wa: 16, mail: 16 }[k] || 0;
  const cab = ["ev", "wa", "mail", "llam", "esp"].includes(k) ? 18 : 0;
  return { w: W, h: Math.ceil(26 + cab + tl * LT + (sl ? 4 + sl * LS : 0) + extra) };
}
const etiq = (t) => ({ text: t, width: Math.ceil(anchoTxt(t, 12.5) + 18), height: 22 });

const ND = Object.fromEntries(NODOS.map((n) => [n.id, n]));
FLECHAS.forEach(([a, b]) => { if (!ND[a] || !ND[b]) throw new Error(`flecha ${a} → ${b} con un extremo que no existe`); });
const OPC = {
  "elk.algorithm": "layered", "elk.direction": "DOWN", "elk.edgeRouting": "ORTHOGONAL",
  "elk.spacing.nodeNode": "44", "elk.layered.spacing.nodeNodeBetweenLayers": "54",
  "elk.spacing.edgeNode": "26", "elk.spacing.edgeEdge": "16", "elk.layered.spacing.edgeNodeBetweenLayers": "26", "elk.layered.spacing.edgeEdgeBetweenLayers": "14",
  "elk.spacing.edgeLabel": "6", "elk.spacing.labelNode": "8", "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
  "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES", "elk.layered.cycleBreaking.strategy": "MODEL_ORDER",
  "elk.edgeLabels.placement": "TAIL", "elk.layered.edgeLabels.sideSelection": "SMART_DOWN", "elk.padding": "[top=0,left=0,bottom=0,right=0]",
};
const mover = (p, dx, dy) => ({ x: p.x + dx, y: p.y + dy });

// ── 1. Cada zona por separado (los pedazos sueltos, como "en cualquier momento", van abajo) ──
const CABZ = 130, PADZ = 60;
const Z = {};
for (const G of GRUPOS) {
  const nodos = NODOS.filter((n) => n.g === G.id), ids = new Set(nodos.map((n) => n.id));
  const internas = FLECHAS.map((f, i) => ({ f, i })).filter(({ f }) => ids.has(f[0]) && ids.has(f[1]));
  // pedazos conectados (por flechas internas)
  const ady = new Map(nodos.map((n) => [n.id, new Set()])); internas.forEach(({ f }) => { ady.get(f[0]).add(f[1]); ady.get(f[1]).add(f[0]); });
  const visto = new Set(), comps = [];
  for (const n of nodos) { if (visto.has(n.id)) continue; const c = new Set(), pila = [n.id]; while (pila.length) { const v = pila.pop(); if (visto.has(v)) continue; visto.add(v); c.add(v); ady.get(v).forEach((w) => pila.push(w)); } comps.push(c); }
  // el pedazo principal es el más grande; los otros van abajo
  comps.sort((a, b) => b.size - a.size);
  const piezas = [];
  for (const c of comps) piezas.push(await elk.layout({ id: G.id, layoutOptions: OPC,
    children: nodos.filter((n) => c.has(n.id)).map((n) => { const m = medir(n); return { id: n.id, width: m.w, height: m.h }; }),
    edges: internas.filter(({ f }) => c.has(f[0])).map(({ f, i }) => ({ id: "e" + i, sources: [f[0]], targets: [f[1]], labels: f[2] ? [etiq(f[2])] : [] })) }));
  const prin = piezas[0]; let y = prin.height + (piezas.length > 1 ? 120 : 0), x = 0, alto = 0; const ANCHO = Math.max(prin.width, 700);
  const nod = {}, fle = {}; let w = prin.width, h = prin.height, evY = piezas.length > 1 ? prin.height + 50 : null;
  piezas.forEach((r, k) => { let dx = 0, dy = 0; if (k) { if (x && x + r.width > ANCHO) { x = 0; y += alto + 40; alto = 0; } dx = x; dy = y; x += r.width + 40; alto = Math.max(alto, r.height); w = Math.max(w, x - 40); h = Math.max(h, y + r.height); }
    for (const c of r.children) nod[c.id] = { x: c.x + dx, y: c.y + dy, w: c.width, h: c.height };
    for (const e of r.edges || []) { const s = e.sections[0], l = e.labels?.[0];
      fle[+e.id.slice(1)] = { pts: [s.startPoint, ...(s.bendPoints || []), s.endPoint].map((p) => mover(p, dx, dy)), lab: l ? { x: l.x + dx, y: l.y + dy, w: l.width, h: l.height } : null }; } });
  Z[G.id] = { w: w + PADZ * 2, h: h + CABZ + PADZ, nod, fle, evY };
}

// ── 2. Ubicar las zonas: cada una al lado de donde nace ──
const GAP = 320;
const pos = {};
const absY = (g, id) => pos[g].y + CABZ + Z[g].nod[id].y;   // y absoluta de una forma, ya ubicada su zona
pos.w = { x: 0, y: 0 };
pos.c = { x: Z.w.w + GAP, y: 0 };
const colSR = pos.c.x + Z.c.w + GAP;
pos.s = { x: colSR, y: Math.max(0, absY("c", "c_dcont") - CABZ - Z.s.nod.s_wa.y - 40) };
pos.r = { x: colSR, y: Math.max(pos.s.y + Z.s.h + GAP, absY("c", "c_delige") - CABZ - 40) };
const colK = colSR + Math.max(Z.s.w, Z.r.w) + GAP;
pos.k = { x: colK, y: pos.s.y + Z.s.h - 200 };
pos.m = { x: colK + Z.k.w + GAP, y: pos.k.y + 200 };

const zonas = {}, nodos = {}, flechas = [];
for (const G of GRUPOS) { const p = pos[G.id], z = Z[G.id], ox = p.x + PADZ, oy = p.y + CABZ;
  zonas[G.id] = { x: p.x, y: p.y, w: Math.round(z.w), h: Math.round(z.h), evY: z.evY == null ? null : Math.round(oy + z.evY) };
  for (const [id, q] of Object.entries(z.nod)) nodos[id] = { x: Math.round(q.x + ox), y: Math.round(q.y + oy), w: q.w, h: q.h };
  for (const [i, f] of Object.entries(z.fle)) flechas[i] = { pts: f.pts.map((p2) => [Math.round(p2.x + ox), Math.round(p2.y + oy)]), lab: f.lab ? { x: Math.round(f.lab.x + ox), y: Math.round(f.lab.y + oy), w: f.lab.w, h: f.lab.h } : null }; }
const W = Math.max(...Object.values(zonas).map((z) => z.x + z.w)) + 200, H = Math.max(...Object.values(zonas).map((z) => z.y + z.h)) + 200;

// ── 3. Enrutador de las flechas entre zonas ──
const C = 16, GW = Math.ceil(W / C), GH = Math.ceil(H / C);
const bloq = new Uint8Array(GW * GH), uso = new Float32Array(GW * GH), dueno = new Array(GW * GH);
const marcarRect = (x, y, w, h, m) => { for (let j = Math.max(0, Math.floor(y / C)); j <= Math.min(GH - 1, Math.floor((y + h) / C)); j++) for (let i = Math.max(0, Math.floor(x / C)); i <= Math.min(GW - 1, Math.floor((x + w) / C)); i++) bloq[j * GW + i] = m; };
for (const q of Object.values(nodos)) marcarRect(q.x - 18, q.y - 18, q.w + 36, q.h + 36, 1);
// las flechas internas y sus etiquetas se pueden cruzar, pero no recorrer
const pintarTrazo = (pts, costo, quien) => { for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
  const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / (C / 2); for (let t = 0; t <= n; t++) { const x = ax + ((bx - ax) * t) / (n || 1), y = ay + ((by - ay) * t) / (n || 1), c = Math.floor(y / C) * GW + Math.floor(x / C); uso[c] += costo; if (quien) (dueno[c] ||= new Set()).add(quien); } } };
flechas.forEach((f) => f && pintarTrazo(f.pts, 4));
flechas.forEach((f) => f?.lab && marcarRect(f.lab.x - 4, f.lab.y - 4, f.lab.w + 8, f.lab.h + 8, 1));

class Monticulo { constructor() { this.a = []; } push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { const L = 2 * i + 1, R = L + 1; let m = i; if (L < a.length && a[L][0] < a[m][0]) m = L; if (R < a.length && a[R][0] < a[m][0]) m = R; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; } get n() { return this.a.length; } }
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];   // derecha, abajo, izquierda, arriba
// Puerto de salida / llegada: el lado de la forma que mira al otro extremo
function puerto(q, haciaX, haciaY, llegada) {
  const cx = q.x + q.w / 2, cy = q.y + q.h / 2, dx = haciaX - cx, dy = haciaY - cy;
  let lado; if (llegada) lado = Math.abs(dx) > q.w / 2 + 40 ? (dx > 0 ? 0 : 2) : dy < 0 ? 3 : 1; else lado = Math.abs(dx) > q.w / 2 + 40 ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
  const borde = [[q.x + q.w, cy], [cx, q.y + q.h], [q.x, cy], [cx, q.y]][lado];
  const fuera = [borde[0] + DX[lado] * 40, borde[1] + DY[lado] * 40];
  return { lado, borde, fuera };
}
function ruta(a, b, destino) {
  const s = [Math.floor(a.fuera[0] / C), Math.floor(a.fuera[1] / C)], t = [Math.floor(b.fuera[0] / C), Math.floor(b.fuera[1] / C)];
  const idx = (i, j, d) => ((j * GW + i) << 2) | d, G = new Float32Array(GW * GH * 4).fill(Infinity), de = new Int32Array(GW * GH * 4).fill(-1);
  const h = (i, j) => Math.abs(i - t[0]) + Math.abs(j - t[1]), H2 = new Monticulo(), d0 = a.lado;
  G[idx(s[0], s[1], d0)] = 0; H2.push([h(s[0], s[1]), s[0], s[1], d0]);
  const dFin = (b.lado + 2) % 4;   // dirección con la que hay que llegar
  while (H2.n) { const [, i, j, d] = H2.pop(), k = idx(i, j, d), g0 = G[k];
    if (i === t[0] && j === t[1]) { const out = []; let c = k; while (c >= 0) { const cell = c >> 2; out.push([cell % GW, Math.floor(cell / GW)]); c = de[c]; } return out.reverse(); }
    for (let nd = 0; nd < 4; nd++) { if (nd === (d + 2) % 4) continue; const i2 = i + DX[nd], j2 = j + DY[nd]; if (i2 < 0 || j2 < 0 || i2 >= GW || j2 >= GH) continue;
      const c2 = j2 * GW + i2; const fin = i2 === t[0] && j2 === t[1]; const cerca = Math.abs(i2 - s[0]) + Math.abs(j2 - s[1]) < 3 || Math.abs(i2 - t[0]) + Math.abs(j2 - t[1]) < 3; if (bloq[c2] && !cerca) continue;
      const mismo = dueno[c2]?.has(destino), otros = dueno[c2] && (dueno[c2].size > (mismo ? 1 : 0));
      let paso = 1 + (mismo ? -0.7 : 0) + (otros ? 5 : 0) + uso[c2] * (mismo ? 0 : 1) + (nd !== d ? 10 : 0) + (fin && nd !== dFin ? 30 : 0);
      const k2 = idx(i2, j2, nd), g2 = g0 + paso; if (g2 < G[k2]) { G[k2] = g2; de[k2] = k; H2.push([g2 + h(i2, j2) * 0.3, i2, j2, nd]); } } }
  return null;
}
// Simplificar la cadena de celdas a esquinas
const esquinas = (celdas) => { const pts = celdas.map(([i, j]) => [i * C + C / 2, j * C + C / 2]); const out = [pts[0]];
  for (let k = 1; k < pts.length - 1; k++) { const [a, b, c] = [pts[k - 1], pts[k], pts[k + 1]]; if ((a[0] === b[0]) !== (b[0] === c[0])) out.push(b); } out.push(pts[pts.length - 1]); return out; };
const cruzan = FLECHAS.map((f, i) => ({ f, i })).filter(({ f }) => ND[f[0]].g !== ND[f[1]].g);
// las más largas primero dejan el haz armado para las que llegan al mismo destino
cruzan.sort((A, B) => { const d = (x) => Math.hypot(nodos[x.f[0]].x - nodos[x.f[1]].x, nodos[x.f[0]].y - nodos[x.f[1]].y); return d(B) - d(A); });
let fallas = 0;
for (const { f, i } of cruzan) {
  const qa = nodos[f[0]], qb = nodos[f[1]];
  const a = puerto(qa, qb.x + qb.w / 2, qb.y + qb.h / 2, false), b = puerto(qb, qa.x + qa.w / 2, qa.y + qa.h / 2, true);
  const celdas = ruta(a, b, f[1]);
  let pts;
  if (!celdas) { fallas++; pts = [a.borde, a.fuera, [a.fuera[0], b.fuera[1]], b.fuera, b.borde]; }
  else { const m = esquinas(celdas); m[0] = [m[0][0], m[0][1]]; pts = [a.borde, ...ajustar(a, m), b.borde]; }
  pts = limpiar(pts);
  pintarTrazo(pts, 0, f[1]); flechas[i] = { pts: pts.map(([x, y]) => [Math.round(x), Math.round(y)]), lab: null, cruza: true };
  if (f[2]) { const l = etiq(f[2]), [p0, p1] = pts; const hor = p0[1] === p1[1];
    flechas[i].lab = hor ? { x: Math.round(Math.min(p0[0], p1[0]) + (p1[0] > p0[0] ? 14 : -l.width - 14 + Math.abs(p1[0] - p0[0]))), y: Math.round(p0[1] - 30), w: l.width, h: l.height }
      : { x: Math.round(p0[0] + 10), y: Math.round(p0[1] + (p1[1] > p0[1] ? 10 : -32)), w: l.width, h: l.height }; }
}
// Une el borde de la forma con la ruta de la grilla sin perder los ángulos rectos
function ajustar(a, m) { const out = m.slice(); const [bx, by] = a.borde; if (a.lado % 2 === 0) out[0] = [out[0][0], by]; else out[0] = [bx, out[0][1]];
  if (out.length > 1) { const [x1, y1] = out[1]; if (a.lado % 2 === 0) { if (out.length > 2 || true) out[1] = [x1, out[1][1]]; } } return out; }
function limpiar(pts) { // fuerza ortogonalidad y quita puntos repetidos o en línea
  const o = [pts[0]]; for (let k = 1; k < pts.length; k++) { const p = o[o.length - 1], q = pts[k]; if (p[0] !== q[0] && p[1] !== q[1]) o.push([q[0], p[1]]); o.push(q); }
  const r = [o[0]]; for (let k = 1; k < o.length; k++) { const p = r[r.length - 1], q = o[k]; if (p[0] === q[0] && p[1] === q[1]) continue; if (r.length > 1) { const z = r[r.length - 2]; if ((z[0] === p[0] && p[0] === q[0]) || (z[1] === p[1] && p[1] === q[1])) { r[r.length - 1] = q; continue; } } r.push(q); }
  return r; }

const SAL = { W, H, zonas, nodos, flechas };
writeFileSync(new URL("../../app/flujo-diagrama-layout.js", import.meta.url),
  `// Generado por herramientas/diagrama/layout.mjs (ELK por zona + enrutador propio entre zonas) a partir de flujo-diagrama-datos.js. No editar a mano.\nexport const LAYOUT = ${JSON.stringify(SAL)};\n`);
console.log(Object.entries(zonas).map(([k, z]) => `${k}: ${z.x},${z.y} ${z.w}×${z.h}`).join("  "), "· total", W, "×", H, "· entre zonas:", cruzan.length, "· sin ruta:", fallas);
