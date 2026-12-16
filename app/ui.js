// Piezas de interfaz compartidas: formato, íconos, tablas ordenables que caben, gráficos SVG, embudos, modal y avisos.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const nf0 = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 }), nf1 = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1, minimumFractionDigits: 1 }), nf2 = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
export const vacio = (v) => v == null || Number.isNaN(v) || !Number.isFinite(v);
export const $ = (v) => (vacio(v) ? "—" : "$" + nf0.format(Math.round(v)));
export const $c = (v) => { if (vacio(v)) return "—"; const a = Math.abs(v); if (a >= 1e9) return "$" + nf1.format(v / 1e9) + " mil M"; if (a >= 1e6) return "$" + nf1.format(v / 1e6) + " M"; if (a >= 1e4) return "$" + nf0.format(v / 1e3) + " mil"; return $(v); };
export const n = (v) => (vacio(v) ? "—" : nf0.format(v));
export const pct = (v, d = 1) => (vacio(v) ? "—" : (d ? nf1 : nf0).format(v * 100) + " %");
export const x = (v) => (vacio(v) ? "—" : nf2.format(v) + "×");
export const dec = (v) => (vacio(v) ? "—" : nf2.format(v));
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const fecha = (iso, anio = false) => { if (!iso) return "—"; const [y, m, d] = iso.slice(0, 10).split("-"); return `${+d} ${MES[+m - 1]}${anio ? " " + y : ""}`; };
export const fechaHora = (iso) => { if (!iso) return "—"; const d = new Date(iso); return d.toLocaleString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Santiago" }); };
export const hace = (iso) => { if (!iso) return ""; const s = (Date.now() - new Date(iso)) / 1000; if (s < 60) return "recién"; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`; return `hace ${Math.round(s / 86400)} d`; };
export const delta = (a, b, inverso = false) => { if (vacio(a) || vacio(b) || !b) return ""; const d = (a - b) / Math.abs(b); if (Math.abs(d) < 0.005) return `<span class="d">=</span>`; const bueno = inverso ? d < 0 : d > 0; return `<span class="d ${bueno ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${nf0.format(Math.abs(d * 100))} %</span>`; };

const P = {
  panorama: '<path d="M3 13h4v8H3zM10 8h4v13h-4zM17 3h4v18h-4z"/>', embudo: '<path d="M3 4h18l-7 9v6l-4 2v-8z"/>', campana: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>',
  leads: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6"/>', remarketing: '<path d="M4 4v6h6M20 20v-6h-6"/><path d="M5.5 15a8 8 0 0 0 13.4 2.5M18.5 9A8 8 0 0 0 5.1 6.5"/>',
  plan: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 13h4M7 17h7"/>', informe: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 13l3-3 3 2 4-4"/>',
  costos: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.5 0-2.6-.6-3-1.6M12 6v2M12 16v2"/>',
  libro: '<path d="M4 4a2 2 0 0 1 2-2h14v17H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 0 2 1h14"/>', buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>', mas: '<path d="M12 5v14M5 12h14"/>', flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>', atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>', enlace: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  ojo: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', descargar: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', fono: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', subir: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  subir: '<path d="M6 15l6-6 6 6"/>', bajar: '<path d="M6 9l6 6 6-6"/>', basura: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', check: '<path d="M5 12l5 5 9-10"/>', play: '<path d="M7 4v16l13-8z"/>', zonas: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M6 6h12M6 16h12"/>',
  puntos: '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
  coment: '<path d="M4 5h16v11H9l-5 4z"/>', ia: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>', copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  origen: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="12" r="2.5"/><path d="M8.5 6.5 15.6 11M8.5 17.5l7.1-4.5"/>', reunion: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  corazon: '<path d="M12 20s-7-4.4-9.3-8.6C1.2 8.6 2.8 5 6.3 5c2 0 3.3 1.1 4 2.3h3.4C14.4 6.1 15.7 5 17.7 5c3.5 0 5.1 3.6 3.6 6.4C19 15.6 12 20 12 20z"/>', compartir: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"/>', guardar: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  cuadricula: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', lista: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  editar: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', archivar: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>', persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', enviar: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>', camara: '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2l1.5-2h6l1.5 2h2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="3.6"/>',
  bandeja: '<path d="M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z"/>', analisis: '<path d="M3 3v18h18M7 15l4-4 3 3 6-6"/>', cuentas: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  presentar: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M8 21h8"/>', salir: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>', ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.2 19.8l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.3 14H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.2 7.2l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 3.3V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.6 1.6 0 0 0 20.7 10H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
};
export const icon = (k, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || ""}</svg>`;
export const info = (t) => `<span class="info" title="${esc(t)}">?</span>`;

// ── Tabla ordenable que nunca se sale del ancho (bajo 1100 px pasa a tarjetas) ──
const orden = new Map();   // id → { k, dir }
export function tabla({ id, cols, filas, clic, pie, vacia = "Sin datos para este filtro.", def }) {
  const o = orden.get(id) || def || null;
  let F = filas;
  if (o) { const c = cols.find((c) => c.k === o.k); if (c) { const v = c.sort || ((r) => r[c.k]); F = [...filas].sort((a, b) => { const A = v(a), B = v(b); const na = A == null || A === "" || (typeof A === "number" && !Number.isFinite(A)), nb = B == null || B === "" || (typeof B === "number" && !Number.isFinite(B)); if (na && nb) return 0; if (na) return 1; if (nb) return -1; return (typeof A === "string" ? A.localeCompare(B, "es") : A - B) * o.dir; }); } }
  if (!F.length) return `<div class="empty">${esc(vacia)}</div>`;
  const colg = cols.map((c) => `<col style="width:${c.w || "auto"}">`).join("");
  const th = cols.map((c) => `<th class="${c.al || ""} ${c.k ? "s" : ""}" data-k="${c.k || ""}" title="${esc(c.ayuda || "")}">${esc(c.t)}${o?.k === c.k ? `<span class="ar">${o.dir > 0 ? "↑" : "↓"}</span>` : ""}</th>`).join("");
  const td = (c, r) => `<td class="${c.al || ""}">${c.r ? c.r(r) : esc(r[c.k])}</td>`;
  const tr = F.map((r, i) => `<tr class="${clic ? "click" : ""}" data-i="${i}">${cols.map((c) => td(c, r)).join("")}</tr>`).join("");
  const tf = pie ? `<tfoot><tr>${cols.map((c) => `<td class="${c.al || ""}">${pie[c.k] ?? ""}</td>`).join("")}</tr></tfoot>` : "";
  const cards = F.map((r, i) => `<div class="rcard ${clic ? "click" : ""}" data-i="${i}">${cols[0].r ? cols[0].r(r) : esc(r[cols[0].k])}<div class="vals">${cols.slice(1).filter((c) => !c.solotabla).map((c) => `<div><span>${esc(c.t)}</span><b>${c.r ? c.r(r) : esc(r[c.k])}</b></div>`).join("")}</div></div>`).join("");
  tablas.set(id, { F, clic });
  return `<div class="tblw" data-tabla="${id}"><table class="tbl resp"><colgroup>${colg}</colgroup><thead><tr>${th}</tr></thead><tbody>${tr}</tbody>${tf}</table><div class="rcards">${cards}</div></div>`;
}
const tablas = new Map();
export function conectarTablas(raiz, rehacer) {
  raiz.querySelectorAll("[data-tabla]").forEach((w) => {
    const id = w.dataset.tabla, t = tablas.get(id);
    w.querySelectorAll("th.s").forEach((th) => th.addEventListener("click", () => { const k = th.dataset.k, o = orden.get(id); orden.set(id, { k, dir: o?.k === k ? -o.dir : -1 }); rehacer(); }));
    if (t?.clic) w.querySelectorAll("[data-i]").forEach((el) => el.addEventListener("click", (e) => { if (e.target.closest("a,button,input,select")) return; t.clic(t.F[+el.dataset.i]); }));
  });
}

// ── Gráfico de barras (gasto) + línea (leads) ──
export function graficoDiario(serie, { alto = 210 } = {}) {
  if (!serie.length) return `<div class="empty">Sin días en el período.</div>`;
  const W = 1000, H = alto, pl = 46, pr = 40, pt = 14, pb = 26, iw = W - pl - pr, ih = H - pt - pb;
  const mg = Math.max(1, ...serie.map((d) => d.gasto)), ml = Math.max(1, ...serie.map((d) => d.leads));
  const bw = iw / serie.length, X = (i) => pl + bw * i + bw / 2;
  const ticks = [0, 0.5, 1].map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${pt + ih * (1 - t)}" y2="${pt + ih * (1 - t)}"/>`).join("");
  const lab = [0, 0.5, 1].map((t) => `<text x="${pl - 8}" y="${pt + ih * (1 - t) + 4}" text-anchor="end">${$c(mg * t).replace(" mil", "k")}</text><text x="${W - pr + 8}" y="${pt + ih * (1 - t) + 4}">${Math.round(ml * t)}</text>`).join("");
  const barras = serie.map((d, i) => { const h = (d.gasto / mg) * ih; return `<rect x="${pl + bw * i + bw * 0.18}" y="${pt + ih - h}" width="${Math.max(1, bw * 0.64)}" height="${h}" rx="${Math.min(3, bw * 0.2)}" fill="#BFD7FB"/>`; }).join("");
  const linea = serie.map((d, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${(pt + ih - (d.leads / ml) * ih).toFixed(1)}`).join("");
  const paso = Math.max(1, Math.ceil(serie.length / 10));
  const xl = serie.map((d, i) => (i % paso === 0 ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${fecha(d.f)}</text>` : "")).join("");
  const hit = serie.map((d, i) => `<rect x="${pl + bw * i}" y="${pt}" width="${bw}" height="${ih}" fill="transparent" data-tip="${esc(`${fecha(d.f, true)} · gasto ${$(d.gasto)} · ${d.leads} lead${d.leads === 1 ? "" : "s"}`)}"/>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gasto diario y leads"><g class="grid">${ticks}</g>${lab}${barras}<path d="${linea}" fill="none" stroke="#056CF2" stroke-width="2.2" stroke-linejoin="round"/>${serie.map((d, i) => (d.leads ? `<circle cx="${X(i)}" cy="${pt + ih - (d.leads / ml) * ih}" r="3" fill="#056CF2"/>` : "")).join("")}${xl}${hit}</svg>`;
}
export function graficoBarras(items, { fmt = n, alto = 220, color = "#056CF2" } = {}) {
  if (!items.length) return "";
  const W = 1000, H = alto, pl = 10, pr = 10, pt = 24, pb = 30, iw = W - pl - pr, ih = H - pt - pb, m = Math.max(1, ...items.map((d) => d.v || 0)), bw = iw / items.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${items.map((d, i) => { const h = ((d.v || 0) / m) * ih; const xx = pl + bw * i; return `<rect x="${xx + bw * 0.2}" y="${pt + ih - h}" width="${bw * 0.6}" height="${h}" rx="6" fill="${d.c || color}"/><text x="${xx + bw / 2}" y="${pt + ih - h - 7}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${esc(fmt(d.v))}</text><text x="${xx + bw / 2}" y="${H - 8}" text-anchor="middle">${esc(d.t)}</text>`; }).join("")}</svg>`;
}
export function conectarTips(raiz) {
  raiz.querySelectorAll(".chartw").forEach((w) => {
    let tip; w.addEventListener("mousemove", (e) => { const r = e.target.closest("[data-tip]"); if (!r) { tip?.remove(); tip = null; return; } if (!tip) { tip = document.createElement("div"); tip.className = "tip"; w.append(tip); } tip.textContent = r.dataset.tip; const b = w.getBoundingClientRect(); tip.style.left = Math.min(b.width - 90, Math.max(90, e.clientX - b.left)) + "px"; tip.style.top = e.clientY - b.top + "px"; });
    w.addEventListener("mouseleave", () => { tip?.remove(); tip = null; });
  });
}

// ── Embudo horizontal: hoy en amarillo dentro de llegaron en azul ──
export function embudo(etapas, { base, conHoy = true, monto = false } = {}) {
  // Cada número va sobre su propia barra: amarillo = hoy en la etapa, azul = llegaron (alguna vez). Si son iguales, un solo número.
  const B = Math.max(1, base ?? Math.max(...etapas.map((e) => e.llegaron ?? e.hoyN)));
  const ley = conHoy && etapas.some((e) => !e.lost && !e.side) ? `<div class="fley"><span><i class="a"></i>actual</span><span><i class="t"></i>total</span></div>` : "";
  return `<div class="funnel">${ley}${etapas.map((e, i) => {
    const ll = e.llegaron ?? e.hoyN, hoy = e.hoyN || 0, w = (ll / B) * 100, wh = (hoy / B) * 100, prev = i ? etapas[i - 1].llegaron : null;
    const conv = prev && e.conv !== false && !e.lost && !e.side ? `<span class="conv">${pct(ll / prev, 0)}</span>` : "";
    const conAmarillo = conHoy && !e.lost && !e.side && hoy > 0, solo = !conAmarillo || hoy === ll;
    const fuera = w < 12 || (conAmarillo && hoy !== ll && (w - wh < 10 || w < 60));   // 15-dic: en barras cortas los dos números se pisaban (45 sobre 68)   // si no hay espacio para los dos números, el total va afuera
    const lblTotal = solo && conAmarillo ? "" : `<span class="tot ${fuera ? "out" : ""}" style="left:${fuera ? (conAmarillo && hoy !== ll ? `max(calc(${w}% + 10px), ${28 + 9 * String(n(hoy)).length}px)` : `calc(${w}% + 10px)`) : `calc(${w}% - 10px)`}" title="Llegaron a la etapa">${n(ll)}</span>`;
    const lblHoy = conAmarillo ? `<span class="hoy ${wh < 20 ? "chip" : ""}" style="${solo && !fuera ? "" : ""}" title="Hoy en la etapa">${n(hoy)}</span>` : "";
    const cero = !ll ? `<span class="tot out" style="left:10px">0</span>` : "";
    return `<div class="frow ${e.lost ? "lost" : ""} ${e.side ? "lat" : ""}" ${e.tip ? `title="${esc(e.tip)}"` : ""}><div class="lab"><b>${esc(e.t)}${conv}</b>${e.sub ? `<small>${esc(e.sub)}</small>` : ""}</div>
      <div class="bar"><i style="width:${w}%"></i>${conAmarillo ? `<em style="width:${wh}%"></em>` : ""}${ll ? lblHoy + lblTotal : cero}</div>
      <div class="val"><b>${monto ? $c(e.monto) : pct(ll / B, 0)}</b><small>${monto ? `${n(ll)} negocios` : "del total"}</small></div></div>`;
  }).join("")}</div>`;
}

// ── Modal, aviso, descarga ──
export function modal(html, { ancho = "", alCerrar } = {}) {
  const m = document.createElement("div"); m.className = "modal"; m.innerHTML = `<div class="mbox ${ancho}" role="dialog" aria-modal="true">${html}</div>`;
  const cerrar = () => { m.remove(); document.removeEventListener("keydown", k); alCerrar?.(); };
  const k = (e) => { if (e.key === "Escape") cerrar(); };
  m.addEventListener("mousedown", (e) => { if (e.target === m) cerrar(); }); document.addEventListener("keydown", k);
  m.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", cerrar));
  document.body.append(m); return { el: m.firstElementChild, cerrar };
}
export function aviso(t, mal = false) { document.querySelectorAll(".toast").forEach((x) => x.remove()); const d = document.createElement("div"); d.className = "toast" + (mal ? " bad" : ""); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), mal ? 5000 : 2600); }
export function descargar(nombre, texto, tipo = "text/csv;charset=utf-8") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + texto], { type: tipo })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
export const csv = (filas) => filas.map((f) => f.map((v) => { const s = String(v ?? ""); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\n");
export const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const kpi = (t, v, s = "", cls = "") => `<div class="kpi ${cls}"><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
