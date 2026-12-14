// Posición de cada forma y recorrido de cada flecha del gran flujo. Corre en el navegador (el flujo se edita en vivo por MCP y se
// redibuja al tiro) y en Node (herramientas/diagrama/layout.mjs). Posiciones a mano en los datos (c = columna, r = fila); las flechas
// se trazan con A* en una grilla: ángulos rectos, esquivan formas y etiquetas, las que van al mismo destino se juntan y donde dos se cruzan
// queda un salto.
const HOLGURA = 1.12, TT = 15, TS = 12.5, LT = 20, LS = 17;   // deben calzar con el CSS .dg-n
const anchoTxt = (t, px) => HOLGURA * [...t].reduce((s, ch) => s + (/[mwMWÑ@]/.test(ch) ? 0.86 : /[A-ZÁÉÍÓÚ]/.test(ch) ? 0.68 : /[iljtf.,:;!¡'|ı]/.test(ch) ? 0.3 : ch === " " ? 0.28 : 0.56) * px, 0);
const lineas = (t, max, px) => { const out = []; let l = ""; for (const w of t.split(/\s+/)) { const c = l ? l + " " + w : w; if (l && anchoTxt(c, px) > max) { out.push(l); l = w; } else l = c; } if (l) out.push(l); return out; };
function medir(nd) {
  const k = nd.k;
  // 10-dic (Max: "cartas mucho más visuales y representativas"): llamada = pantalla de llamada, WhatsApp = chat, correo = bandeja,
  // decisión con signo de pregunta. Las cartas ricas son más anchas y llevan su cabecera: aquí se reserva ese alto.
  if (k === "dec") { const ls = lineas(nd.t, 170, TT), tw = Math.max(...ls.map((l) => anchoTxt(l, TT))), th = ls.length * LT + 34;
    const w = Math.max(210, Math.ceil(tw / 0.54)), h = Math.max(130, Math.ceil(th / (1 - tw / w) + 28)); return { w, h }; }
  // vista: llamada_wa (mitad llamada, mitad chat), calendario (agenda), reserva (invitación confirmada); wa y mail llevan una vista previa
  const RICA = nd.vista === "meta" ? [380, 190] : nd.vista === "llamada_wa" ? [340, 118] : nd.vista === "calendario" ? [300, 112] : nd.vista === "reserva" ? [300, 92]
    : { llam: [300, 74], wa: [300, 110], mail: [300, 96] }[k];
  if (RICA) { const W = RICA[0], tl = lineas(nd.t, W - 64, TT).length, sl = nd.s ? lineas(nd.s, W - 64, TS).length : 0;
    return { w: W, h: Math.ceil(RICA[1] + 34 + tl * LT + (sl ? 4 + sl * LS : 0)) }; }
  const W = nd.grande ? 300 : { ini: 260, fin: 250, esp: 240, ev: 250 }[k] || 270;
  const lado = { esp: 40, ini: 34, fin: 34, ev: 30 }[k] || 24;
  const tl = lineas(nd.t, W - lado * 2, nd.grande ? 18 : TT).length, sl = nd.s ? lineas(nd.s, W - lado * 2, TS).length : 0;
  const logos = nd.logos?.length ? (nd.grande ? 44 : 30) : 0;
  const cab = ["ev", "esp", "fin"].includes(k) || nd.ic ? 30 : 0;
  return { w: W, h: Math.ceil(28 + Math.max(cab, logos) + tl * (nd.grande ? 24 : LT) + (sl ? 4 + sl * LS : 0)) };
}
const etiq = (t) => ({ w: Math.ceil(anchoTxt(t, 12.5) + 18), h: 22 });


export function calcularLayout({ NODOS, FLECHAS, ETAPAS, BLOQUES }) {
  const COLW = 432, FILA = 216, IZQ = 432, TOPE_ADS = NODOS.some((n) => n.id === "e_ads") ? 576 : 96, ARR = 72 + TOPE_ADS;   // arriba queda la franja de los anuncios de la campaña   // múltiplos de la grilla (12): los centros caen justo en una celda y las rectas salen rectas   // IZQ: espacio a la izquierda para los nombres de las etapas
  const cMin = Math.min(...NODOS.map((n) => n.c)), cMax = Math.max(...NODOS.map((n) => n.c)), rMax = Math.max(...NODOS.map((n) => n.r));
  // Cada fila mide lo que necesita su carta más alta (múltiplo de 12, para que los centros caigan en la grilla): las cartas con mucha
    // descripción no se montan sobre la fila de abajo
    const ALTO = Array.from({ length: rMax + 2 }, () => FILA), MED = {};
    for (const n of NODOS) { const m = (MED[n.id] = medir(n)); ALTO[n.r] = Math.max(ALTO[n.r], Math.ceil((m.h + 96) / 24) * 24); }
    const INI = [ARR]; for (let r = 0; r <= rMax + 1; r++) INI.push(INI[r] + ALTO[r]);
    const X = (c) => IZQ + (c - cMin) * COLW, Y = (r) => INI[Math.max(0, Math.min(r, rMax + 1))], FY = (r) => ALTO[r] ?? FILA;
  const nodos = {};
  for (const n of NODOS) { const m = MED[n.id]; nodos[n.id] = { x: Math.round(X(n.c) + (COLW - m.w) / 2), y: Math.round(Y(n.r) + (FY(n.r) - m.h) / 2), w: m.w, h: m.h }; }
  const W = X(cMax + 1) + 120, H = Y(rMax + 1) + 80;
  const etapas = ETAPAS.map((e) => ({ ...e, y: Y(e.r0), h: Y(e.r1 + 1) - Y(e.r0) }));
  const bloques = BLOQUES.map((b) => ({ ...b, x: X(b.c0) + 12, y: Y(b.r0) + 8, w: (b.c1 - b.c0 + 1) * COLW - 24, h: Y(b.r1 + 1) - Y(b.r0) - 16 }));

  // ── Grilla del enrutador ──
  const C = 12, GW = Math.ceil(W / C), GH = Math.ceil(H / C);
  const bloq = new Uint8Array(GW * GH), oc = new Uint8Array(GW * GH);   // oc: bit 1 = ocupado en horizontal, bit 2 = en vertical
  const destino = new Array(GW * GH);
  const marcar = (x, y, w, h) => { for (let j = Math.max(0, Math.floor(y / C)); j <= Math.min(GH - 1, Math.floor((y + h) / C)); j++) for (let i = Math.max(0, Math.floor(x / C)); i <= Math.min(GW - 1, Math.floor((x + w) / C)); i++) bloq[j * GW + i] = 1; };
  for (const q of Object.values(nodos)) marcar(q.x - 14, q.y - 14, q.w + 28, q.h + 28);
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], LADO = { r: 0, b: 1, l: 2, t: 3 };
  class Mont { constructor() { this.a = []; } push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
    pop() { const a = this.a, top = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { const L = 2 * i + 1, R = L + 1; let m = i; if (L < a.length && a[L][0] < a[m][0]) m = L; if (R < a.length && a[R][0] < a[m][0]) m = R; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; } get n() { return this.a.length; } }

  const ND = Object.fromEntries(NODOS.map((n) => [n.id, n]));
  function lados(a, b, pista = {}) {
    const A = ND[a], B = ND[b]; let s, e;
    if (A.c === B.c) { s = B.r > A.r ? 1 : 2; e = B.r > A.r ? 3 : 2; }
    else if (A.r === B.r) { s = B.c > A.c ? 0 : 2; e = B.c > A.c ? 2 : 0; }
    else if (B.r > A.r) { s = A.k === "dec" || A.k === "ini" ? (B.c > A.c ? 0 : 2) : 1; e = A.k === "dec" || A.k === "ini" ? 3 : B.c > A.c ? 2 : 0; if (s === 1) e = 3; }
    else { s = B.c > A.c ? 0 : 2; e = B.c > A.c ? 2 : 0; }
    if (pista.s) s = LADO[pista.s]; if (pista.e) e = LADO[pista.e];
    return [s, e];
  }
  const punto = (q, lado) => [[q.x + q.w, q.y + q.h / 2], [q.x + q.w / 2, q.y + q.h], [q.x, q.y + q.h / 2], [q.x + q.w / 2, q.y]][lado];
  // El puerto se corre al centro exacto de la celda de la forma (columna y fila), para que las flechas del camino sean rectas
  const alinear = ([x, y], id) => { const n = ND[id], cx = X(n.c) + COLW / 2, cy = Y(n.r) + FY(n.r) / 2; return [Math.abs(x - cx) < 2 ? cx : x, Math.abs(y - cy) < 2 ? cy : y]; };
  function ruta(pa, la, pb, lb, dest) {
    const fa = [pa[0] + DX[la] * 24, pa[1] + DY[la] * 24], fb = [pb[0] + DX[lb] * 24, pb[1] + DY[lb] * 24];
    const s = [Math.round(fa[0] / C), Math.round(fa[1] / C)], t = [Math.round(fb[0] / C), Math.round(fb[1] / C)], dFin = (lb + 2) % 4;
    const N4 = GW * GH * 4, G = new Float32Array(N4).fill(Infinity), de = new Int32Array(N4).fill(-1), Q = new Mont();
    const k0 = ((s[1] * GW + s[0]) << 2) | la; G[k0] = 0; Q.push([0, s[0], s[1], la]);
    while (Q.n) { const [, i, j, d] = Q.pop(), k = ((j * GW + i) << 2) | d, g0 = G[k];
      if (i === t[0] && j === t[1] && d === dFin) { const out = []; let c = k; while (c >= 0) { const cell = c >> 2; out.push([(cell % GW) * C, Math.floor(cell / GW) * C]); c = de[c]; } return { celdas: out.reverse(), fa, fb }; }
      for (let nd = 0; nd < 4; nd++) { if (nd === (d + 2) % 4) continue; const i2 = i + DX[nd], j2 = j + DY[nd]; if (i2 < 0 || j2 < 0 || i2 >= GW || j2 >= GH) continue;
        const c2 = j2 * GW + i2, cerca = Math.abs(i2 - s[0]) + Math.abs(j2 - s[1]) < 2 || Math.abs(i2 - t[0]) + Math.abs(j2 - t[1]) < 2;
        if (bloq[c2] && !cerca) continue;
        const hor = nd % 2 === 0, o = oc[c2], mismo = destino[c2]?.has(dest);
        let p = 1 + (nd !== d ? 6 : 0);
        const tronco = Math.abs(i2 - s[0]) + Math.abs(j2 - s[1]) < 4;
        if (o && !tronco) { if (mismo) p -= 0.8; else if ((hor && o & 1) || (!hor && o & 2)) p += 80; else p += 14; }   // recorrer otra flecha: casi prohibido; cruzarla: caro
        const k2 = ((c2) << 2) | nd, g2 = g0 + p; if (g2 < G[k2]) { G[k2] = g2; de[k2] = k; Q.push([g2 + (Math.abs(i2 - t[0]) + Math.abs(j2 - t[1])) * 0.9, i2, j2, nd]); } } }
    return null;
  }
  const limpiar = (pts) => { const o = [pts[0]]; for (let k = 1; k < pts.length; k++) { const p = o[o.length - 1], q = pts[k]; if (Math.abs(p[0] - q[0]) > 0.5 && Math.abs(p[1] - q[1]) > 0.5) o.push([q[0], p[1]]); o.push(q); }
    const r = [o[0]]; for (let k = 1; k < o.length; k++) { const p = r[r.length - 1], q = o[k]; if (Math.abs(p[0] - q[0]) < 0.5 && Math.abs(p[1] - q[1]) < 0.5) continue;
      if (r.length > 1) { const z = r[r.length - 2]; if ((Math.abs(z[0] - p[0]) < 0.5 && Math.abs(p[0] - q[0]) < 0.5) || (Math.abs(z[1] - p[1]) < 0.5 && Math.abs(p[1] - q[1]) < 0.5)) { r[r.length - 1] = q; continue; } } r.push(q); } return r; };
  // Quita los quiebres chicos (un escalón de una o dos celdas entre dos tramos paralelos): alinea un tramo con el otro
  function enderezar(pts) {
    for (let vuelta = 0; vuelta < 6; vuelta++) { let cambio = false;
      for (let i = 1; i + 2 < pts.length; i++) { const A = pts[i - 1], B = pts[i], Cc = pts[i + 1], D = pts[i + 2];
        const corto = Math.abs(B[0] - Cc[0]) + Math.abs(B[1] - Cc[1]); if (corto > 30 || corto === 0) continue;
        const bcVert = B[0] === Cc[0];   // escalón vertical entre dos tramos horizontales (o al revés)
        if (i - 1 > 0) { if (bcVert) { A[1] = Cc[1]; B[1] = Cc[1]; } else { A[0] = Cc[0]; B[0] = Cc[0]; } cambio = true; }
        else if (i + 2 < pts.length - 1) { if (bcVert) { Cc[1] = B[1]; D[1] = B[1]; } else { Cc[0] = B[0]; D[0] = B[0]; } cambio = true; }
        if (cambio) { pts = limpiar(pts); break; } }
      if (!cambio) break; }
    return pts;
  }
  const ocupar = (pts, dest) => { for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k], hor = Math.abs(ay - by) < 0.5, n = Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / C);
    for (let t = 0; t <= n; t++) { const x = ax + ((bx - ax) * t) / (n || 1), y = ay + ((by - ay) * t) / (n || 1), c = Math.round(y / C) * GW + Math.round(x / C); if (c < 0 || c >= GW * GH) continue; oc[c] |= hor ? 1 : 2; (destino[c] ||= new Set()).add(dest); } } };

  // Orden: primero las cortas del camino (quedan rectas), después las largas que rodean
  const orden = FLECHAS.map((f, i) => i).sort((a, b) => { const L = (i) => { const [x, y] = FLECHAS[i]; return Math.abs(ND[x].r - ND[y].r) + Math.abs(ND[x].c - ND[y].c); }; return L(a) - L(b); });
  const flechas = []; let fallas = 0;
  for (const i of orden) {
    const [a, b, t, pista] = FLECHAS[i], [la, lb] = lados(a, b, pista || {});
    const pa = alinear(punto(nodos[a], la), a), pb = alinear(punto(nodos[b], lb), b), r = ruta(pa, la, pb, lb, b);
    let pts;
    if (!r) { fallas++; pts = [pa, [pa[0], pb[1]], pb]; }
    else { const m = r.celdas; pts = [pa, la % 2 === 0 ? [m[0][0], pa[1]] : [pa[0], m[0][1]], ...m.slice(1, -1), lb % 2 === 0 ? [m[m.length - 1][0], pb[1]] : [pb[0], m[m.length - 1][1]], pb]; }
    pts = enderezar(limpiar(pts.map(([x, y]) => [Math.round(x), Math.round(y)])));
    ocupar(pts, b);
    let lab = null;
    const salidas = FLECHAS.filter((f) => f[0] === a).length, alFinal = t && !/^(Sí|No)(,|$)/.test(t) && salidas >= 3;
    if (t && alFinal) { const e = etiq(t), q = pts[pts.length - 1], p = pts[pts.length - 2], hor = Math.abs(p[1] - q[1]) < 0.5;
      lab = hor ? { x: Math.round(q[0] > p[0] ? q[0] - 26 - e.w : q[0] + 26), y: Math.round(q[1] - 30), w: e.w, h: e.h }
        : { x: Math.round(q[0] + 10), y: Math.round(q[1] > p[1] ? q[1] - 50 : q[1] + 26), w: e.w, h: e.h };
      marcar(lab.x - 4, lab.y - 4, lab.w + 8, lab.h + 8); }
    else if (t) { const e = etiq(t), [p0, p1] = pts, hor = Math.abs(p0[1] - p1[1]) < 0.5;
      lab = hor ? { x: Math.round(p1[0] > p0[0] ? p0[0] + 16 : p0[0] - 16 - e.w), y: Math.round(p0[1] - 30), w: e.w, h: e.h }
        : { x: Math.round(p0[0] + 10), y: Math.round(p1[1] > p0[1] ? p0[1] + 14 : p0[1] - 36), w: e.w, h: e.h };
      marcar(lab.x - 4, lab.y - 4, lab.w + 8, lab.h + 8); }
    flechas[i] = { pts, lab };
  }
  // Saltos: donde un tramo horizontal cruza uno vertical de otra flecha, el horizontal salta
  for (const [i, f] of flechas.entries()) { f.saltos = [];
    for (let k = 1; k < f.pts.length; k++) { const [ax, ay] = f.pts[k - 1], [bx, by] = f.pts[k]; if (Math.abs(ay - by) > 0.5) continue;
      for (const [j, g] of flechas.entries()) { if (j === i || FLECHAS[j][1] === FLECHAS[i][1]) continue;
        for (let m = 1; m < g.pts.length; m++) { const [cx, cy] = g.pts[m - 1], [dx, dy] = g.pts[m]; if (Math.abs(cx - dx) > 0.5) continue;
          if (cx > Math.min(ax, bx) + 8 && cx < Math.max(ax, bx) - 8 && ay > Math.min(cy, dy) + 8 && ay < Math.max(cy, dy) - 8) f.saltos.push([k, cx]); } } } }

  const eAds = NODOS.find((n) => n.id === "e_ads") || NODOS.find((n) => n.k === "ini") || NODOS[0]; // 14-dic: flujos sin anuncios (reactivacion)
  const anuncios = { cx: X(eAds.c) + COLW / 2, y: 72, h: TOPE_ADS - 60 };
  etapas[0].y -= TOPE_ADS; etapas[0].h += TOPE_ADS;   // la franja Entradas incluye los anuncios

  return { W, H, IZQ, nodos, flechas, etapas, bloques, anuncios };
}
