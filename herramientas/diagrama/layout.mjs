// Calcula la posición de cada forma y el recorrido de cada flecha del diagrama de flujo (app/flujo-diagrama-datos.js) con ELK
// (layered, de arriba hacia abajo, flechas ortogonales) y escribe app/flujo-diagrama-layout.js. Correr después de cambiar los datos:
//   cd herramientas/diagrama && npm install && node layout.mjs
import ELK from "elkjs/lib/elk.bundled.js";
import { writeFileSync } from "node:fs";
import { EMBUDOS } from "../../app/flujo-diagrama-datos.js";

const elk = new ELK();
const mover = (p, dx, dy) => ({ x: p.x + dx, y: p.y + dy });
// Pedazos conectados del diagrama; el primero es el que contiene la primera forma (el camino principal)
function componentes(E) {
  const ady = new Map(E.nodos.map((n) => [n.id, new Set()])); for (const [a, b] of E.flechas) { ady.get(a).add(b); ady.get(b).add(a); }
  const visto = new Set(), out = [];
  for (const n of E.nodos) { if (visto.has(n.id)) continue; const c = new Set(), pila = [n.id]; while (pila.length) { const v = pila.pop(); if (visto.has(v)) continue; visto.add(v); c.add(v); ady.get(v).forEach((w) => pila.push(w)); } out.push(c); }
  return out;
}
// Ancho aproximado del texto (Inter): suficiente para que el navegador no corte; el navegador hace el salto de línea real.
const anchoTxt = (t, px) => HOLGURA * [...t].reduce((s, ch) => s + (/[mwMWÑ@]/.test(ch) ? 0.86 : /[A-ZÁÉÍÓÚ]/.test(ch) ? 0.68 : /[iljtf.,:;!¡'|ı]/.test(ch) ? 0.3 : ch === " " ? 0.28 : 0.56) * px, 0);
const lineas = (t, max, px) => { const out = []; let l = ""; for (const w of t.split(/\s+/)) { const c = l ? l + " " + w : w; if (l && anchoTxt(c, px) > max) { out.push(l); l = w; } else l = c; } if (l) out.push(l); return out; };
const HOLGURA = 1.12, TT = 15, TS = 12.5, LT = 20, LS = 17;   // tamaños del título y la bajada (deben calzar con el CSS .dg-n)

function medir(nd) {
  const k = nd.k;
  if (k === "dec") {
    const ls = lineas(nd.t, 160, TT), tw = Math.max(...ls.map((l) => anchoTxt(l, TT))), th = ls.length * LT;
    const w = Math.max(180, Math.ceil(tw / 0.54)), h = Math.max(96, Math.ceil(th / (1 - tw / w) + 28));
    return { w, h };
  }
  const W = { ini: 230, fin: 230, esp: 200, emb: 270, ir: 250, viene: 240, ev: 240 }[k] || 250;
  const lado = { ir: 34, esp: 40, ini: 34, fin: 34, ev: 30, wa: 24, mail: 24, llam: 24 }[k] || 24;
  const tl = lineas(nd.t, W - lado * 2, TT).length, sl = nd.s ? lineas(nd.s, W - lado * 2, TS).length : 0;
  const extra = { wa: 16, mail: 16, viene: 20, ir: 16, emb: 16 }[k] || 0;
  const cab = ["ir", "viene", "ev", "wa", "mail", "llam", "esp", "emb"].includes(k) ? 18 : 0;   // la etiqueta chica de arriba (Va a, WhatsApp…)
  return { w: W, h: Math.ceil(26 + cab + tl * LT + (sl ? 4 + sl * LS : 0) + extra) };
}

const OPC = {
  "elk.algorithm": "layered", "elk.direction": "DOWN", "elk.edgeRouting": "ORTHOGONAL",
  "elk.spacing.nodeNode": "44", "elk.layered.spacing.nodeNodeBetweenLayers": "54",
  "elk.spacing.edgeNode": "26", "elk.spacing.edgeEdge": "16", "elk.layered.spacing.edgeNodeBetweenLayers": "26", "elk.layered.spacing.edgeEdgeBetweenLayers": "14",
  "elk.spacing.edgeLabel": "6", "elk.spacing.labelNode": "8",
  "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
  "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES", "elk.layered.cycleBreaking.strategy": "MODEL_ORDER",
  "elk.layered.crossingMinimization.forceNodeModelOrder": "false",
  "elk.edgeLabels.placement": "TAIL", "elk.layered.edgeLabels.sideSelection": "SMART_DOWN",
  "elk.layered.mergeEdges": "false", "elk.padding": "[top=24,left=24,bottom=24,right=24]",
};
const etiq = (t) => ({ text: t, width: Math.ceil(anchoTxt(t, 12.5) + 18), height: 22 });

const SAL = { cols: [] };
let x0 = 0;
const SEP = 200, CAB = 150;   // separación entre embudos y alto de la cabecera de cada uno
for (const E of EMBUDOS) {
  const ids = new Set(E.nodos.map((n) => n.id));
  for (const [a, b] of E.flechas) if (!ids.has(a) || !ids.has(b)) throw new Error(`${E.id}: flecha ${a} → ${b} con un extremo que no existe`);
  const g = { id: E.id, layoutOptions: OPC,
    children: E.nodos.map((n) => { const m = medir(n); return { id: n.id, width: m.w, height: m.h }; }),
    edges: E.flechas.map(([a, b, t], i) => ({ id: `${E.id}#${i}`, sources: [a], targets: [b], labels: t ? [etiq(t)] : [] })) };
  // Los pedazos sueltos (eventos que pueden pasar en cualquier momento) van abajo, en su propia franja, para no ensanchar el diagrama
  const comp = componentes(E);
  const partes = [];
  for (const ids2 of comp) { const sub = { ...g, children: g.children.filter((c) => ids2.has(c.id)), edges: g.edges.filter((e) => ids2.has(e.sources[0])) };
    partes.push({ r: await elk.layout(sub), ids: ids2 }); }
  const prin = partes[0].r; let yEv = prin.height + (partes.length > 1 ? 90 : 0), xEv = 0, altoFila = 0; const ANCHO = Math.max(prin.width, 900);
  const desp = new Map([[partes[0], [0, 0]]]);
  for (const pt of partes.slice(1)) { if (xEv && xEv + pt.r.width > ANCHO) { xEv = 0; yEv += altoFila + 30; altoFila = 0; } desp.set(pt, [xEv, yEv]); xEv += pt.r.width + 30; altoFila = Math.max(altoFila, pt.r.height); }
  const r = { width: Math.max(prin.width, xEv - 30), height: partes.length > 1 ? yEv + altoFila : prin.height, children: [], edges: [], evY: partes.length > 1 ? prin.height + 40 : null };
  for (const pt of partes) { const [dx, dy] = desp.get(pt); for (const c of pt.r.children) r.children.push({ ...c, x: c.x + dx, y: c.y + dy });
    for (const e of pt.r.edges) r.edges.push({ ...e, sections: e.sections.map((s2) => ({ startPoint: mover(s2.startPoint, dx, dy), endPoint: mover(s2.endPoint, dx, dy), bendPoints: (s2.bendPoints || []).map((b) => mover(b, dx, dy)) })),
      labels: (e.labels || []).map((l) => ({ ...l, x: l.x + dx, y: l.y + dy })) }); }
  r.edges.sort((a, b) => +a.id.split("#")[1] - +b.id.split("#")[1]);
  const nodos = Object.fromEntries(r.children.map((c) => [c.id, { x: Math.round(c.x + x0), y: Math.round(c.y + CAB), w: c.width, h: c.height }]));
  const flechas = r.edges.map((e, i) => { const s = e.sections[0];
    const pts = [s.startPoint, ...(s.bendPoints || []), s.endPoint].map((p) => [Math.round(p.x + x0), Math.round(p.y + CAB)]);
    const l = e.labels?.[0]; return { i, pts, lab: l ? { x: Math.round(l.x + x0), y: Math.round(l.y + CAB), w: l.width, h: l.height } : null }; });
  SAL.cols.push({ id: E.id, x: x0, evY: r.evY == null ? null : Math.round(r.evY + CAB), w: Math.round(r.width), h: Math.round(r.height + CAB), nodos, flechas });
  x0 += Math.round(r.width) + SEP;
}
SAL.W = x0 - SEP; SAL.H = Math.max(...SAL.cols.map((c) => c.h)) + 40; SAL.CAB = CAB;
writeFileSync(new URL("../../app/flujo-diagrama-layout.js", import.meta.url),
  `// Generado por herramientas/diagrama/layout.mjs (ELK) a partir de flujo-diagrama-datos.js. No editar a mano.\nexport const LAYOUT = ${JSON.stringify(SAL)};\n`);
console.log(SAL.cols.map((c) => `${c.id}: ${c.w}×${c.h}`).join("  "), "· total", SAL.W, "×", SAL.H);
