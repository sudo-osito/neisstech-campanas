// Flujo del lead como diagrama de flujo tradicional (9-dic-2026, Max). Datos: flujo-diagrama-datos.js · posiciones: flujo-diagrama-layout.js
// (ELK, herramientas/diagrama/layout.mjs) · detalle de cada paso (mensajes, correos, guiones): flujo-casos.js (ref).
// Se lee de arriba hacia abajo: rombos con Sí / No, flechas naranjas = ciclos que vuelven atrás, conectores para saltar entre embudos.
import { esc, icon } from "./ui.js";
import { EMBUDOS, FORMAS } from "./flujo-diagrama-datos.js";
import { LAYOUT } from "./flujo-diagrama-layout.js";
import { CASOS } from "./flujo-casos.js";

const ESTADO = { activo: ["Funcionando hoy", "ok"], propuesta: ["Propuesta: aún no está en el flujo real", "plan"], meta: ["Listo, esperando la aprobación de Meta", "pau"], joaco: ["Listo, esperando a Joaquín", "pau"] };
const ETQ = { propuesta: "Propuesta", meta: "Espera a Meta", joaco: "Espera a Joaquín" };
const CAB = { llam: "Llamada", wa: "WhatsApp", mail: "Correo", esp: "Espera", ir: "Va a", viene: "Viene de", ev: "En cualquier momento", emb: "Embudo" };
// Colores por forma (no por embudo): así una decisión se reconoce igual en todos lados
const TINTA = { ini: ["#DCFCE7", "#16A34A"], acc: ["#FFFFFF", "#7B8797"], llam: ["#EAF2FF", "#2563EB"], dec: ["#FEF3C7", "#D97706"], esp: ["#F1F5F9", "#64748B"],
  wa: ["#E3F7EA", "#1E9E4E"], mail: ["#F4EBFF", "#9333EA"], ev: ["#FFF1F2", "#E11D48"] };
const FIN = { ok: ["#DCFCE7", "#15803D"], x: ["#FEE4E2", "#B42318"], n: ["#F1F5F9", "#64748B"] };
const tinta = (n, col) => n.k === "fin" ? FIN[n.tono || "n"] : n.k === "ir" ? ["#FFFFFF", col(n)] : n.k === "viene" ? ["#FFFFFF", n.color || n._E.color] : n.k === "emb" ? [n.color + "14", n.color] : TINTA[n.k];

// Formas en SVG (norma de diagramas de flujo)
function forma(n, q, f, s) {
  const { x, y, w, h } = q, r = h / 2, st = `fill="${f}" stroke="${s}"`;
  switch (n.k) {
    case "ini": case "fin": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${st}/>`;
    case "dec": return `<path d="M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}Z" ${st}/>`;
    case "esp": return `<path d="M${x} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x}Z" ${st}/>`;
    case "wa": case "mail": return `<path d="M${x} ${y + 8}Q${x} ${y} ${x + 8} ${y}H${x + w - 8}Q${x + w} ${y} ${x + w} ${y + 8}V${y + h - 12}C${x + w * 0.72} ${y + h - 30} ${x + w * 0.3} ${y + h + 8} ${x} ${y + h - 10}Z" ${st}/>`;
    case "ir": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" ${st} stroke-width="3"/><path d="M${x + 13} ${y}V${y + h}M${x + w - 13} ${y}V${y + h}" stroke="${s}" stroke-width="2"/>`;
    case "viene": return `<path d="M${x} ${y + 4}Q${x} ${y} ${x + 4} ${y}H${x + w - 4}Q${x + w} ${y} ${x + w} ${y + 4}V${y + h - 22}L${x + w / 2} ${y + h}L${x} ${y + h - 22}Z" ${st} stroke-width="3"/>`;
    case "ev": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" ${st}/><rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="14" fill="none" stroke="${s}" stroke-dasharray="5 4"/>`;
    case "emb": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" ${st} stroke-width="3.5"/>`;
    default: return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" ${st}/>`;
  }
}

// La flecha toca el borde real de la forma (rombo, terminal): se desliza a lo largo de su primer o último tramo, sin perder el ángulo recto
function alBorde(p, nq, k) {
  if (!["dec", "ini", "fin"].includes(k)) return p;
  const cx = nq.x + nq.w / 2, cy = nq.y + nq.h / 2, [x, y] = p, hw = nq.w / 2, hh = nq.h / 2;
  const abajo = Math.abs(y - (nq.y + nq.h)) < 2, arriba = Math.abs(y - nq.y) < 2, izq = Math.abs(x - nq.x) < 2, der = Math.abs(x - (nq.x + nq.w)) < 2;
  if (k === "dec") {
    if (abajo || arriba) { const d = hh * Math.max(0, 1 - Math.abs(x - cx) / hw); return [x, abajo ? cy + d : cy - d]; }
    if (izq || der) { const d = hw * Math.max(0, 1 - Math.abs(y - cy) / hh); return [der ? cx + d : cx - d, y]; }
  } else if (izq || der) { const r = hh, dy = Math.min(r, Math.abs(y - cy)), d = hw - r + Math.sqrt(r * r - dy * dy); return [der ? cx + d : cx - d, y]; }
  return p;
}
// Recorrido ortogonal con esquinas redondeadas
function trazo(pts, R = 12) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), r = Math.min(R, l1 / 2, l2 / 2);
    if (r < 1) { d += `L${bx} ${by}`; continue; }
    d += `L${bx - ((bx - ax) / l1) * r} ${by - ((by - ay) / l1) * r}Q${bx} ${by} ${bx + ((cx - bx) / l2) * r} ${by + ((cy - by) / l2) * r}`;
  }
  const z = pts[pts.length - 1]; return d + `L${z[0]} ${z[1]}`;
}

export function slideDiagrama(P, opts = {}) {
  const { llamar = null, alternar = null } = opts;
  const CA = CASOS[P.servicio] || CASOS.hovmand, REF = Object.fromEntries(CA.pasos.map((p) => [p.id, p]));
  const L = LAYOUT, COLS = Object.fromEntries(L.cols.map((c) => [c.id, c]));
  // Todo en un índice: nodo → embudo, caja, flechas que salen y entran
  const N = {}, FL = [];
  for (const E of EMBUDOS) for (const nd of E.nodos) N[nd.id] = { ...nd, _E: E, q: COLS[E.id].nodos[nd.id], sal: [], ent: [], desde: [] };
  for (const E of EMBUDOS) E.flechas.forEach(([a, b, t], i) => { const g = COLS[E.id].flechas[i], f = { j: FL.length, a, b, t: t || "", E, ...g }; FL.push(f); N[a].sal.push(f); N[b].ent.push(f); });
  for (const nd of Object.values(N)) for (const a of [].concat(nd.a || [])) N[a]?.desde.push(nd.id);   // "Viene de": qué conectores apuntan aquí
  const destinos = (nd) => [].concat(nd.a || []).map((id) => N[id]).filter(Boolean);
  const colDe = (nd) => destinos(nd)[0]?._E.color || nd._E.color;
  const estDe = (nd) => nd.est || (nd.k === "dec" ? "activo" : REF[nd.ref]?.est) || "activo";
  // Ciclo = la flecha termina más arriba de donde salió (vuelve atrás en el flujo)
  for (const f of FL) { f.pts = f.pts.map((p) => p.slice()); f.pts[0] = alBorde(f.pts[0], N[f.a].q, N[f.a].k); f.pts[f.pts.length - 1] = alBorde(f.pts[f.pts.length - 1], N[f.b].q, N[f.b].k);
    f.ciclo = N[f.b].q.y + N[f.b].q.h / 2 < N[f.a].q.y; f.cls = /^Sí(,|$)/.test(f.t) ? "si" : /^No(,|$)/.test(f.t) ? "no" : ""; }

  const est = { sel: null, x: 0, y: 0, k: 0.3, ley: false };
  const nodoHTML = (nd) => { const q = nd.q, e = estDe(nd), [f, s] = tinta(nd, colDe), lbl = nd.k === "ir" ? "Va a otro embudo" : CAB[nd.k];
    const ancho = nd.k === "dec" ? q.w * 0.6 : nd.k === "ir" ? q.w - 40 : q.w - 28;
    return `<button class="dg-n k-${nd.k}${e !== "activo" ? " prop" : ""}" data-n="${nd.id}" style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--s:${s}">
      <span class="dg-in" style="max-width:${ancho}px">${lbl ? `<i class="dg-k">${nd.k === "llam" ? icon("fono", 12) + " " : ""}${esc(lbl)}</i>` : ""}<b>${esc(nd.t)}</b>${nd.s ? `<span>${esc(nd.s)}</span>` : ""}</span>
      ${ETQ[e] ? `<em class="dg-e ${e}">${ETQ[e]}</em>` : ""}</button>`; };
  const svg = () => `<svg class="dg-s" width="${L.W}" height="${L.H}"><defs>${["n", "si", "no", "ci"].map((k) => `<marker id="dg-m-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>`).join("")}</defs>
    <g class="dg-formas">${Object.values(N).map((nd) => { const e = estDe(nd), [f, s] = tinta(nd, colDe); return `<g class="dg-f${e !== "activo" ? " prop" : ""}" data-f="${nd.id}">${forma(nd, nd.q, f, s)}</g>`; }).join("")}</g>
    <g class="dg-fl">${FL.map((f) => `<path class="dg-a ${f.cls}${f.ciclo ? " ciclo" : ""}" data-j="${f.j}" data-a="${f.a}" data-b="${f.b}" d="${trazo(f.pts)}" marker-end="url(#dg-m-${f.ciclo ? "ci" : f.cls || "n"})"/>`).join("")}</g></svg>`;
  const etiquetas = () => FL.filter((f) => f.t && f.lab).map((f) => `<span class="dg-et ${f.cls}${f.ciclo ? " ciclo" : ""}" data-j="${f.j}" style="left:${f.lab.x}px;top:${f.lab.y}px;min-width:${f.lab.w}px">${esc(f.t)}</span>`).join("");
  const cabeceras = () => EMBUDOS.map((E) => { const c = COLS[E.id]; return `<div class="dg-col" style="left:${c.x - 40}px;width:${c.w + 80}px;height:${c.h + 20}px;--c:${E.color}" data-col="${E.id}"><div class="dg-col-t"><b>${esc(E.t)}</b><span>${esc(E.s)}</span></div></div>${c.evY ? `<div class="dg-ev-t" style="left:${c.x}px;top:${c.evY}px;width:${c.w}px;--c:${E.color}"><b>En cualquier momento</b><span>Cosas que el lead puede hacer fuera del camino de arriba</span></div>` : ""}`; }).join("");

  const ley = `<div class="dg-ley-g">${["ini", "fin", "acc", "llam", "dec", "esp", "wa", "mail", "ev", "viene", "ir"].map((k) => { const nd = { k, tono: k === "fin" ? "x" : undefined, color: "#056CF2", _E: { color: "#056CF2" } };
      const [f, s] = tinta(nd, () => "#056CF2"), q = { x: 2, y: 2, w: 52, h: k === "dec" ? 34 : 30 }; return `<div><svg width="56" height="38">${forma(nd, q, f, s)}</svg>${esc(FORMAS[k])}</div>`; }).join("")}</div>
    <hr><div class="dg-ley-f"><i class="si"></i>Sí</div><div class="dg-ley-f"><i class="no"></i>No</div><div class="dg-ley-f"><i class="ci"></i>Ciclo: vuelve atrás en el flujo</div>
    <hr><div class="dg-ley-f"><i class="pr"></i>Borde punteado: propuesta, aún no está en el flujo real</div>
    <p>Sigue una flecha desde Inicio. En cada rombo elige Sí o No. Toca cualquier forma para ver qué pasa ahí y adónde puede seguir; los conectores te llevan al otro embudo.</p>`;

  const html = `<div class="sl fl dg"><div class="fl-v" tabindex="0" aria-label="Diagrama de flujo: arrastra para moverte, pellizca o usa + y − para acercar"><div class="fl-w" style="width:${L.W}px;height:${L.H}px"></div></div>
    <div class="fl-hud"><div class="fl-tit"><b>Flujo del lead · Hovmand</b></div>
      ${alternar ? `<div class="fl-vis"><button data-vista="diagrama" class="on">Diagrama</button><button data-vista="resumen">Resumen</button><button data-vista="casos">Todos los casos</button></div>` : ""}
      <button class="fl-lb" data-ley aria-expanded="false">Cómo leerlo</button></div>
    <nav class="dg-ir">${EMBUDOS.map((E) => `<button data-ir-col="${E.id}" style="--c:${E.color}">${esc(E.t)}</button>`).join("")}</nav>
    <div class="fl-ley dg-ley" hidden>${ley}</div>
    <div class="fl-mini"><div class="fl-mini-w"></div><div class="fl-mini-v"></div></div>
    <div class="fl-z"><button data-z="menos" aria-label="Alejar">−</button><button data-z="mas" aria-label="Acercar">+</button><button data-z="ajustar">Ver todo</button></div>
    <aside class="fl-p" hidden></aside></div>`;

  const wire = (sl) => {
    const V = sl.querySelector(".fl-v"), W = sl.querySelector(".fl-w"), Pn = sl.querySelector(".fl-p"), MI = sl.querySelector(".fl-mini"), MV = sl.querySelector(".fl-mini-v");
    const MS = 200 / L.W;
    W.innerHTML = cabeceras() + svg() + etiquetas() + Object.values(N).map(nodoHTML).join("");
    MI.style.height = L.H * MS + "px";
    MI.querySelector(".fl-mini-w").innerHTML = EMBUDOS.map((E) => { const c = COLS[E.id]; return `<i style="left:${c.x * MS}px;width:${c.w * MS}px;top:0;height:${c.h * MS}px;background:${E.color}"></i>`; }).join("")
      + Object.values(N).map((nd) => `<b style="left:${nd.q.x * MS}px;top:${nd.q.y * MS}px;width:${nd.q.w * MS}px;height:${nd.q.h * MS}px;--c:${nd._E.color}"></b>`).join("");
    const escalaDeck = () => sl.getBoundingClientRect().width / sl.offsetWidth || 1;
    const libre = () => V.clientWidth - (Pn.hidden ? 0 : 520);
    const aplicar = (suave) => { W.style.transition = suave ? "transform .5s cubic-bezier(.2,.7,.2,1)" : "none"; W.style.transform = `translate(${est.x}px,${est.y}px) scale(${est.k})`;
      W.classList.toggle("lejos", est.k < 0.42);
      // La cabecera de cada embudo acompaña al bajar: queda pegada arriba de la pantalla
      const arriba = Math.max(0, (-est.y + 150) / est.k - 10); W.querySelectorAll(".dg-col-t").forEach((t) => (t.style.transform = `translateY(${arriba}px)`));
      MV.style.cssText = `left:${-est.x / est.k * MS}px;top:${-est.y / est.k * MS}px;width:${V.clientWidth / est.k * MS}px;height:${V.clientHeight / est.k * MS}px`; };
    const ARR = 136, ABA = 20;
    const encuadrar = (x0, y0, w, h, suave = true, kMax = 1.1) => { const vw = libre() - 40, vh = V.clientHeight - ARR - ABA; est.k = Math.min(kMax, vw / w, vh / h); est.x = 20 + (vw - w * est.k) / 2 - x0 * est.k; est.y = ARR + (vh - h * est.k) / 2 - y0 * est.k; aplicar(suave); };
    const todo = (s) => encuadrar(0, 0, L.W, L.H, s);
    // Ir a un embudo: se ve entero a lo ancho, desde arriba
    // Ir a un embudo: si cabe entero a lo ancho se ve completo desde arriba; si no, se parte legible desde su primera forma (el Inicio)
    const irCol = (id) => { const c = COLS[id], vw = libre() - 40, k = Math.min(1, vw / (c.w + 120));
      if (k >= 0.55) { est.k = k; est.x = 20 + (vw - c.w * k) / 2 - c.x * k; }
      else { const E = EMBUDOS.find((e) => e.id === id), q = N[E.nodos[0].id].q; est.k = 0.75; est.x = 20 + vw / 2 - (q.x + q.w / 2) * est.k; }
      est.y = ARR - 40 * est.k; aplicar(true); };
    const zoom = (f, cx = V.clientWidth / 2, cy = V.clientHeight / 2) => { const k2 = Math.max(0.08, Math.min(2, est.k * f)); est.x = cx - (cx - est.x) * (k2 / est.k); est.y = cy - (cy - est.y) * (k2 / est.k); est.k = k2; aplicar(false); };
    const enfocar = (nd) => { const q = nd.q; est.k = Math.min(1.05, Math.max(est.k, 0.8)); est.x = libre() / 2 - (q.x + q.w / 2) * est.k; est.y = (V.clientHeight + ARR) / 2 - (q.y + q.h / 2) * est.k; aplicar(true); };

    // Seguir el camino: al tocar una forma se iluminan las flechas que entran y salen, y el resto se apaga
    const resaltar = (id) => { W.classList.toggle("foco", !!id); W.querySelectorAll(".on").forEach((e) => e.classList.remove("on")); if (!id) return;
      const nd = N[id], vec = new Set([id]); for (const f of [...nd.sal, ...nd.ent]) { vec.add(f.a); vec.add(f.b); W.querySelector(`.dg-a[data-j="${f.j}"]`)?.classList.add("on"); W.querySelector(`.dg-et[data-j="${f.j}"]`)?.classList.add("on"); }
      vec.forEach((v) => { W.querySelector(`.dg-n[data-n="${v}"]`)?.classList.add("on"); W.querySelector(`.dg-f[data-f="${v}"]`)?.classList.add("on"); }); };
    const fila = (f, haciaAdelante) => { const o = N[haciaAdelante ? f.b : f.a]; return `<button class="dg-paso${f.ciclo ? " ciclo" : ""}" data-sel="${o.id}">${f.t ? `<em class="${f.cls}">${esc(f.t)}</em>` : ""}<span><i>${esc(FORMAS[o.k])}</i>${esc(o.t)}</span>${f.ciclo ? `<small>vuelve atrás</small>` : ""}</button>`; };
    const panel = () => {
      const nd = N[est.sel]; if (!nd) { Pn.hidden = true; return; }
      const p = nd.ref ? REF[nd.ref] : null, e = estDe(nd), [eT, eC] = ESTADO[e] || ESTADO.activo;
      Pn.hidden = false; Pn.style.setProperty("--c", nd._E.color);
      const msg = nd.msg || (p && !nd.ref?.startsWith("porwa") ? p.msg : null);
      const variante = nd.ref === "porwa" && p?.variantes ? p.variantes.find((v) => v.texto.includes(nd.t.replace(/[?.]$/, "").slice(0, 18))) : null;
      Pn.innerHTML = `<button class="fl-x" aria-label="Cerrar">${icon("cerrar", 16)}</button>
        <div class="fl-pk">${esc(nd._E.t)} · ${esc(FORMAS[nd.k])}</div><h3>${esc(nd.t)}</h3>${nd.s ? `<p class="dg-ps">${esc(nd.s)}</p>` : ""}
        ${["dec", "ir", "viene", "emb", "esp"].includes(nd.k) && !p ? "" : `<div class="fl-pe ${eC}">${eT}</div>`}
        ${destinos(nd).length ? `<h4>${nd.k === "emb" ? "Ver este embudo" : "Sigue en"}</h4>${destinos(nd).map((o) => `<button class="dg-paso ir" data-sel="${o.id}"><span><i>${esc(o._E.t)}</i>${esc(o.t)}</span><b>Ir ahí →</b></button>`).join("")}` : ""}
        ${nd.desde.length ? `<h4>Llegan aquí desde</h4>${nd.desde.map((id) => `<button class="dg-paso ir" data-sel="${id}"><span><i>${esc(N[id]._E.t)}</i>${esc(N[id].t)}</span><b>← Ver</b></button>`).join("")}` : ""}
        ${nd.sal.length ? `<h4>${nd.k === "dec" ? "Respuestas posibles" : "Después"}</h4>${nd.sal.map((f) => fila(f, true)).join("")}` : ""}
        ${nd.ent.length ? `<h4>Llega desde</h4>${nd.ent.map((f) => fila(f, false)).join("")}` : ""}
        ${p ? `<h4>Qué pasa aquí</h4><ul class="fl-q">${p.d.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        ${[p?.guion, p?.guion2].filter(Boolean).map((g, k) => `<h4>${k ? "Y la llamada siguiente" : "Guion de esta llamada"} · ${esc(g.t)}</h4><ol class="fl-guion">${g.pasos.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ol>`).join("")}
        ${p?.llega ? `<h4>Con qué llega María</h4><div class="fl-llega">${esc(p.llega)}</div>` : ""}
        ${variante ? `<h4>WhatsApp que sale${variante.plantilla ? ` · <code>${esc(variante.plantilla)}</code>` : ""}</h4><div class="fl-wa"><p>${esc(variante.texto)}</p></div>`
          : msg ? `<h4>${nd.k === "llam" ? "Cómo parte" : "Mensaje que sale"}</h4><div class="${nd.k === "wa" ? "fl-wa" : "fl-msg"}">${nd.k === "wa" ? `<p>${esc(msg)}</p>` : esc(msg)}</div>` : ""}
        ${p?.wa ? `<h4>WhatsApp que sale${p.wa.plantilla ? ` · <code>${esc(p.wa.plantilla)}</code>` : ""}</h4><div class="fl-wa">${p.wa.media ? `<div class="fl-wa-m${p.wa.media.tipo === "video" ? " vid" : ""}"><img src="${esc(p.wa.media.src)}" alt=""></div>` : ""}<p>${esc(p.wa.texto)}</p></div>` : ""}
        ${p?.correo ? `<h4>Correo que sale</h4><div class="fl-mail-a">Asunto: <b>${esc(p.correo.asunto)}</b></div><div class="fl-mail"><iframe src="${esc(p.correo.url)}" loading="lazy" title="${esc(p.correo.asunto)}"></iframe></div><a class="fl-mail-l" href="${esc(p.correo.url)}" target="_blank" rel="noopener">Abrir el correo completo</a>` : ""}
        ${p?.prueba?.caso && llamar ? `<h4>¿Lo probamos?</h4><button class="fl-go" data-llamar="${p.prueba.caso}">${icon("fono", 18)} Que María me llame</button><div class="fl-res2"></div>` : ""}`;
      Pn.querySelector(".fl-x").onclick = (ev) => { ev.stopPropagation(); seleccionar(null); };
      Pn.querySelectorAll("[data-sel]").forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); seleccionar(b.dataset.sel, true); }));
      Pn.querySelector("[data-llamar]")?.addEventListener("click", async (ev) => { ev.stopPropagation(); const b = ev.currentTarget, out = Pn.querySelector(".fl-res2");
        b.disabled = true; out.className = "fl-res2"; out.textContent = "Pidiendo la llamada…"; const r = await llamar(b.dataset.llamar).catch((er) => ({ error: er.message }));
        b.disabled = false; out.className = "fl-res2 " + (r?.ok ? "ok" : r?.cancelado ? "" : "mal"); out.textContent = r?.cancelado ? "" : r?.ok ? "María está llamando." : r?.error || "No se pudo pedir la llamada."; });
    };
    const seleccionar = (id, mover = false) => { est.sel = id; W.querySelectorAll(".dg-n").forEach((x) => x.classList.toggle("sel", x.dataset.n === id)); resaltar(id);
      if (!id) { Pn.hidden = true; return; } panel(); if (mover) enfocar(N[id]); };

    let arr = null;
    V.addEventListener("pointerdown", (ev) => { if (ev.target.closest(".dg-n,button,input")) return; arr = { x: ev.clientX, y: ev.clientY, x0: est.x, y0: est.y, mov: false }; V.setPointerCapture(ev.pointerId); V.classList.add("mueve"); });
    V.addEventListener("pointermove", (ev) => { if (!arr) return; const s = escalaDeck(); est.x = arr.x0 + (ev.clientX - arr.x) / s; est.y = arr.y0 + (ev.clientY - arr.y) / s; arr.mov ||= Math.hypot(ev.clientX - arr.x, ev.clientY - arr.y) > 4; aplicar(false); });
    const soltar = () => { if (arr && !arr.mov && est.sel) seleccionar(null); arr = null; V.classList.remove("mueve"); }; V.addEventListener("pointerup", soltar); V.addEventListener("pointercancel", () => { arr = null; V.classList.remove("mueve"); });
    V.addEventListener("wheel", (ev) => { ev.preventDefault(); const s = escalaDeck(), r = V.getBoundingClientRect(), cx = (ev.clientX - r.left) / s, cy = (ev.clientY - r.top) / s;
      if (ev.ctrlKey || ev.metaKey) zoom(Math.exp(-ev.deltaY * 0.012), cx, cy); else { est.x -= ev.deltaX / s; est.y -= ev.deltaY / s; aplicar(false); } }, { passive: false });
    V.addEventListener("dblclick", (ev) => { if (ev.target.closest(".dg-n")) return; const s = escalaDeck(), r = V.getBoundingClientRect(); zoom(1.6, (ev.clientX - r.left) / s, (ev.clientY - r.top) / s); });
    ["touchstart", "touchend"].forEach((t) => sl.addEventListener(t, (ev) => ev.stopPropagation(), { passive: true }));
    V.addEventListener("keydown", (ev) => { if (ev.key === "+" || ev.key === "=") { zoom(1.25); ev.stopPropagation(); } if (ev.key === "-") { zoom(0.8); ev.stopPropagation(); } if (ev.key === "0") { todo(true); ev.stopPropagation(); } if (ev.key === "Escape") seleccionar(null); });
    W.addEventListener("click", (ev) => { const n2 = ev.target.closest(".dg-n"); if (!n2) return; ev.stopPropagation(); const nd = N[n2.dataset.n];
      // Tocar un conector ya seleccionado salta al otro embudo
      if (est.sel === nd.id && ["ir", "emb"].includes(nd.k) && destinos(nd)[0]) { seleccionar(destinos(nd)[0].id, true); return; }
      seleccionar(nd.id, false); });
    W.addEventListener("pointerover", (ev) => { if (est.sel) return; const n2 = ev.target.closest(".dg-n"); if (n2) resaltar(n2.dataset.n); });
    W.addEventListener("pointerout", (ev) => { if (est.sel) return; const n2 = ev.target.closest(".dg-n"); if (n2 && !n2.contains(ev.relatedTarget)) resaltar(null); });
    let mArr = false; const irMini = (ev) => { const r = MI.getBoundingClientRect(), s = r.width / 200; const wx = (ev.clientX - r.left) / s / MS, wy = (ev.clientY - r.top) / s / MS;
      est.x = V.clientWidth / 2 - wx * est.k; est.y = V.clientHeight / 2 - wy * est.k; aplicar(false); };
    MI.addEventListener("pointerdown", (ev) => { ev.stopPropagation(); mArr = true; MI.setPointerCapture(ev.pointerId); irMini(ev); });
    MI.addEventListener("pointermove", (ev) => mArr && irMini(ev)); MI.addEventListener("pointerup", () => (mArr = false));
    sl.querySelector(".fl-z").addEventListener("click", (ev) => { const b = ev.target.closest("[data-z]"); if (!b) return; ev.stopPropagation();
      if (b.dataset.z === "mas") zoom(1.3); if (b.dataset.z === "menos") zoom(1 / 1.3); if (b.dataset.z === "ajustar") todo(true); });
    sl.querySelector(".dg-ir").addEventListener("click", (ev) => { const b = ev.target.closest("[data-ir-col]"); if (!b) return; ev.stopPropagation(); seleccionar(null); irCol(b.dataset.irCol); });
    sl.querySelector("[data-ley]").addEventListener("click", (ev) => { ev.stopPropagation(); est.ley = !est.ley; sl.querySelector(".fl-ley").hidden = !est.ley; ev.currentTarget.setAttribute("aria-expanded", est.ley); });
    sl.querySelector(".fl-vis")?.addEventListener("click", (ev) => { const bt = ev.target.closest("[data-vista]"); if (!bt || bt.dataset.vista === "diagrama") return; ev.stopPropagation();
      const nuevo = alternar(bt.dataset.vista), t = document.createElement("div"); t.innerHTML = nuevo.html; const n = t.firstElementChild; sl.replaceWith(n); nuevo.wire(n); });
    irCol("mg");
    return true;
  };
  return { html, wire };
}
