// Dashboard · Reuniones (a quién se asignaron, estado, no-show, de qué campaña y qué María) y Origen de leads (de dónde vienen y hasta dónde llegan).
import * as m from "./motor.js";
import { esc, $c, n, pct, fecha, fechaHora, tabla, conectarTablas, conectarTips, kpi, descargar, csv } from "./ui.js";

const RF = { anf: "", tipo: "", estado: "", agrupa: "anfitrion", soloCampana: false };
const OR = { dim: "campana", soloCampana: false };
const estPill = (e) => `<span class="pill ${e === "hecha" ? "ok" : e === "agendada" ? "blue" : e === "cancelada" || e === "pasada" ? "" : e === "no_show" ? "bad" : "yellow"}">${esc(m.EST_REU[e] || e || "—")}</span>`;
const nomCamp = (M, id) => (M.camp.get(id)?.nombre || "").replace(/ \| Leads/, "");
const AGRUPA = {
  anfitrion: { t: "Anfitrión", k: (r) => r.anfitrion },
  flujo: { t: "María / flujo", k: (r) => r.flujo || r.agente },
  campana: { t: "Campaña", k: (r, M) => (r.campana_id ? nomCamp(M, r.campana_id) : r.de_campana ? "Campaña sin identificar" : r.lead_id ? "Fuera de campañas" : "Sin lead en el ARM") },
  tipo: { t: "Tipo", k: (r) => (r.tipo === "presencial" ? "Visita presencial" : r.tipo === "online" ? "Online" : r.tipo || "Sin tipo") },
  servicio: { t: "Servicio", k: (r, M) => m.nombreServicio(M, r.servicio) },
};
function barras2(sem) {
  if (!sem.length) return `<div class="empty">Sin reuniones en el período.</div>`;
  const W = 1000, H = 200, pl = 34, pr = 12, pt = 14, pb = 26, iw = W - pl - pr, ih = H - pt - pb, mx = Math.max(1, ...sem.map((s) => s.agendadas)), bw = iw / sem.length;
  const paso = Math.max(1, Math.ceil(sem.length / 10));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Reuniones por semana"><g class="grid">${[0, 0.5, 1].map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${pt + ih * (1 - t)}" y2="${pt + ih * (1 - t)}"/>`).join("")}</g>
    ${[0, 0.5, 1].map((t) => `<text x="${pl - 8}" y="${pt + ih * (1 - t) + 4}" text-anchor="end">${Math.round(mx * t)}</text>`).join("")}
    ${sem.map((s, i) => { const x = pl + bw * i, ha = (s.agendadas / mx) * ih, hh = (s.hechas / mx) * ih; return `<rect x="${x + bw * 0.16}" y="${pt + ih - ha}" width="${bw * 0.68}" height="${ha}" rx="4" fill="#BFD7FB"/><rect x="${x + bw * 0.16}" y="${pt + ih - hh}" width="${bw * 0.68}" height="${hh}" rx="4" fill="#056CF2"/>${i % paso === 0 ? `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${fecha(s.s)}</text>` : ""}<rect x="${x}" y="${pt}" width="${bw}" height="${ih}" fill="transparent" data-tip="${esc(`Semana del ${fecha(s.s, true)} · ${s.agendadas} en agenda · ${s.hechas} hechas · ${s.canceladas} canceladas`)}"/>`; }).join("")}</svg>`;
}

// ════════════════ REUNIONES ════════════════
export function reuniones({ S, M, filtro, render }) {
  const f = filtro();
  if (!M.reuniones?.length) return { html: `<div class="hero"><div><h1>Reuniones</h1></div></div><div class="card"><div class="empty"><h3>Todavía no llegan las reuniones</h3><p>El recolector de las 07:30 las trae desde Nexor y el calendario del ARM.</p></div></div>`, crumbs: "<b>Reuniones</b>" };
  const base = m.reunionesDe(M, f, { soloCampana: RF.soloCampana });
  const R = base.filter((r) => (!RF.anf || r.anfitrion === RF.anf) && (!RF.tipo || r.tipo === RF.tipo) && (!RF.estado || r.estado === RF.estado));
  const T = m.resumenReuniones(M, R), A = AGRUPA[RF.agrupa];
  const grupos = m.agrupaReuniones(M, R, (r) => A.k(r, M));
  const anfs = [...new Set((M.reuniones || []).map((r) => r.anfitrion))].sort();
  const html = `<div class="hero"><div><h1>Reuniones</h1><div class="sub">${esc(m.periodo(S.fil.per).t)} · por fecha de la reunión · Nexor y calendario del ARM</div></div>
      <div class="acts"><div class="seg" id="rf-orig"><button data-v="0" class="${RF.soloCampana ? "" : "on"}">Todas</button><button data-v="1" class="${RF.soloCampana ? "on" : ""}">De campañas</button></div><button class="btn" id="csv">CSV</button></div></div>
    <div class="kpis k4">${kpi("En agenda", n(T.total), `${n(T.proximas)} próximas`)}${kpi("Hechas", n(T.hechas), `cumplimiento ${pct(T.cumplimiento, 0)}`, "big")}${kpi("Canceladas", n(T.canceladas), T.total ? pct(T.canceladas / T.total, 0) + " del total" : "")}${kpi("No asistió", n(T.noShow), T.asistencia == null ? "asistencia —" : `asistencia ${pct(T.asistencia, 0)}`)}
      ${kpi("Sin cerrar en Nexor", n(T.sinCerrar), T.pasadaSinEstado ? `+ ${n(T.pasadaSinEstado)} del calendario sin estado` : "agendadas ya pasadas sin marcar", T.sinCerrar ? "warnk" : "")}${kpi("Pasaron a negocio", n(T.aNegocio), `de ${n(T.leadsHechas)} leads con reunión hecha`)}${kpi("Ganados", n(T.ganados), $c(T.venta))}${kpi("Pipeline de esos leads", $c(T.monto), "monto en Zoho")}</div>
    <div class="card"><div class="cardhead"><h3>Por semana</h3><span class="hint"><span class="leyenda"><span><i style="background:#BFD7FB"></i>En agenda</span><span><i style="background:#056CF2"></i>Hechas</span></span></span></div><div class="chartw">${barras2(m.semanalReuniones(R))}</div></div>
    <div class="card"><div class="cardhead"><h3>Por ${esc(A.t.toLowerCase())}</h3><div class="right"><div class="seg wrap" id="rf-agr">${Object.entries(AGRUPA).map(([k, v]) => `<button data-k="${k}" class="${RF.agrupa === k ? "on" : ""}">${v.t}</button>`).join("")}</div></div></div>
      ${tabla({ id: "reu-grp-" + RF.agrupa, def: { k: "total", dir: -1 }, filas: grupos, clic: RF.agrupa === "anfitrion" ? (g) => { RF.anf = RF.anf === g.k ? "" : g.k; render(); } : null,
        cols: [{ k: "k", t: A.t, al: "l", w: "24%", r: (g) => `<b>${esc(g.k)}</b>` }, { k: "total", t: "En agenda", r: (g) => n(g.total) }, { k: "hechas", t: "Hechas", r: (g) => n(g.hechas) },
          { k: "cumplimiento", t: "Cumplimiento", ayuda: "hechas ÷ (agendadas ya pasadas, sin canceladas)", r: (g) => pct(g.cumplimiento, 0) }, { k: "canceladas", t: "Canceladas", r: (g) => n(g.canceladas) }, { k: "noShow", t: "No asistió", r: (g) => n(g.noShow) },
          { k: "proximas", t: "Próximas", r: (g) => n(g.proximas) }, { k: "aNegocio", t: "A negocio", r: (g) => n(g.aNegocio) }, { k: "ganados", t: "Ganados", r: (g) => (g.ganados ? `<span class="hl">${g.ganados}</span>` : `<span class="zero">0</span>`) }, { k: "monto", t: "Pipeline", r: (g) => $c(g.monto) }] })}</div>
    <div class="card"><div class="cardhead"><h3>Cada reunión</h3><span class="hint">${n(R.length)} · la más nueva primero</span></div>
      ${tabla({ id: "reu-lista", def: { k: "inicio", dir: -1 }, filas: R,
        cols: [{ k: "nombre", t: "Lead", al: "l", w: "22%", sort: (r) => r.nombre, r: (r) => { const l = r.lead_id && M.leads.find((x) => x.id === r.lead_id); return `<div class="nm"><div><b>${esc(r.nombre || l?.nombre || "Sin nombre")}</b><small>${esc(l?.empresa || (r.lead_id ? "" : "no está en el ARM"))}</small></div></div>`; } },
          { k: "inicio", t: "Fecha", w: "120px", r: (r) => fechaHora(r.inicio) }, { k: "origen", t: "Fuente", w: "74px", r: (r) => ({ nexor: "Nexor", google: "Google", crm: "ARM" })[r.origen] || esc(r.origen) }, { k: "estado", t: "Estado", r: (r) => estPill(r.estado) }, { k: "anfitrion", t: "Anfitrión", al: "l", r: (r) => esc(r.anfitrion) },
          { k: "tipo", t: "Tipo", r: (r) => (r.tipo === "presencial" ? "Presencial" : r.tipo === "online" ? "Online" : esc(r.tipo || "—")) }, { k: "flujo", t: "María / flujo", al: "l", w: "18%", r: (r) => `<span class="corta" title="${esc(r.flujo)}">${esc(r.flujo || r.agente || "—")}</span>` },
          { k: "campana_id", t: "Campaña", al: "l", w: "14%", sort: (r) => nomCamp(M, r.campana_id), r: (r) => (r.campana_id ? `<a class="el" href="#/c/${r.campana_id}/resumen">${esc(nomCamp(M, r.campana_id))}</a>` : `<span class="muted">${r.lead_id ? "fuera de campañas" : "—"}</span>`) }] })}</div>`;
  const tools = `${""}<select class="ctl" id="rf-anf" aria-label="Anfitrión"><option value="">Todos los anfitriones</option>${anfs.map((a) => `<option ${RF.anf === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>
    <select class="ctl" id="rf-est" aria-label="Estado"><option value="">Todos los estados</option>${Object.entries(m.EST_REU).map(([k, t]) => `<option value="${k}" ${RF.estado === k ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  return { html, crumbs: "<b>Reuniones</b>", filtro: {}, toolsExtra: tools, wire: (el, tl) => {
    conectarTablas(el, render); conectarTips(el);
    el.querySelectorAll("#rf-agr button").forEach((b) => (b.onclick = () => { RF.agrupa = b.dataset.k; render(); }));
    el.querySelectorAll("#rf-orig button").forEach((b) => (b.onclick = () => { RF.soloCampana = b.dataset.v === "1"; render(); }));
    tl.querySelector("#rf-anf")?.addEventListener("change", (e) => { RF.anf = e.target.value; render(); });
    tl.querySelector("#rf-est")?.addEventListener("change", (e) => { RF.estado = e.target.value; render(); });
    el.querySelector("#csv").onclick = () => descargar(`neisstech-reuniones-${f.desde}_${f.hasta}.csv`, csv([["fecha", "estado", "anfitrion", "tipo", "flujo", "campana", "servicio", "fuente", "lead_arm"], ...R.map((r) => [r.inicio, r.estado, r.anfitrion, r.tipo, r.flujo, nomCamp(M, r.campana_id), r.servicio, r.fuente, r.lead_id || ""])]));
  } };
}

// ════════════════ ORIGEN DE LEADS ════════════════
const COLORES = ["#056CF2", "#F5C400", "#22A35A", "#C13584", "#8DB8F7", "#A3ACB9"];
function apiladas(S) {
  if (!S.semanas.length) return `<div class="empty">Sin leads en el período.</div>`;
  const W = 1000, H = 210, pl = 34, pr = 12, pt = 14, pb = 26, iw = W - pl - pr, ih = H - pt - pb, bw = iw / S.semanas.length;
  const tot = (s) => S.grupos.reduce((a, g) => a + (s.v[g] || 0), 0), mx = Math.max(1, ...S.semanas.map(tot)), paso = Math.max(1, Math.ceil(S.semanas.length / 10));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Leads por semana y origen"><g class="grid">${[0, 0.5, 1].map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${pt + ih * (1 - t)}" y2="${pt + ih * (1 - t)}"/>`).join("")}</g>
    ${[0, 0.5, 1].map((t) => `<text x="${pl - 8}" y="${pt + ih * (1 - t) + 4}" text-anchor="end">${Math.round(mx * t)}</text>`).join("")}
    ${S.semanas.map((s, i) => { let y = pt + ih; const x = pl + bw * i; return S.grupos.map((g, j) => { const h = ((s.v[g] || 0) / mx) * ih; y -= h; return h ? `<rect x="${x + bw * 0.16}" y="${y}" width="${bw * 0.68}" height="${h}" fill="${COLORES[j % COLORES.length]}"/>` : ""; }).join("") + (i % paso === 0 ? `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${fecha(s.s)}</text>` : "") + `<rect x="${x}" y="${pt}" width="${bw}" height="${ih}" fill="transparent" data-tip="${esc(`Semana del ${fecha(s.s, true)} · ` + S.grupos.filter((g) => s.v[g]).map((g) => `${g}: ${s.v[g]}`).join(" · "))}"/>`; }).join("")}</svg>`;
}
export function origen({ S, M, filtro, render }) {
  const f = filtro(), D = m.ORIGENES[OR.dim];
  const filas = m.porOrigen(M, f, OR.dim, { soloCampana: OR.soloCampana }), tot = filas.reduce((a, x) => a + x.leads, 0);
  const sem = m.semanalOrigen(M, f, OR.dim, { soloCampana: OR.soloCampana });
  const html = `<div class="hero"><div><h1>Origen de leads</h1><div class="sub">${esc(m.periodo(S.fil.per).t)} · ${n(tot)} leads · de dónde vienen y hasta dónde llegan (cohorte)</div></div>
      <div class="acts"><div class="seg" id="or-orig"><button data-v="0" class="${OR.soloCampana ? "" : "on"}">Todos los leads</button><button data-v="1" class="${OR.soloCampana ? "on" : ""}">De campañas</button></div></div></div>
    <div class="card"><div class="cardhead"><h3>Agrupar por</h3><div class="right" style="margin-left:0"><div class="seg wrap" id="or-dim">${Object.entries(m.ORIGENES).map(([k, v]) => `<button data-k="${k}" class="${OR.dim === k ? "on" : ""}">${v.t}</button>`).join("")}</div></div></div>
      <div class="chartw" style="padding:0 var(--s4) var(--s3)">${apiladas(sem)}</div><div class="leyenda" style="padding:0 var(--s5) var(--s5)">${sem.grupos.map((g, j) => `<span><i style="background:${COLORES[j % COLORES.length]}"></i>${esc(g)}</span>`).join("")}</div></div>
    <div class="card"><div class="cardhead"><h3>Por ${esc(D.t.toLowerCase())}</h3><span class="hint">leads del período y lo que llegaron a ser hasta hoy</span></div>
      ${tabla({ id: "or-" + OR.dim, def: { k: "leads", dir: -1 }, filas,
        cols: [{ k: "k", t: D.t, al: "l", w: "26%", r: (x) => `<b title="${esc(x.k)}">${esc(x.k)}</b>` }, { k: "leads", t: "Leads", r: (x) => n(x.leads) }, { k: "p", t: "% del total", sort: (x) => x.leads, r: (x) => pct(tot ? x.leads / tot : null, 0) },
          { k: "programada", t: "Reunión agendada", r: (x) => n(x.programada) }, { k: "terminada", t: "Reunión hecha", r: (x) => n(x.terminada) }, { k: "tasa", t: "Lead → reunión", sort: (x) => (x.leads ? x.terminada / x.leads : null), r: (x) => pct(x.leads ? x.terminada / x.leads : null, 0) },
          { k: "negocio", t: "Negocio", r: (x) => n(x.negocio) }, { k: "ganados", t: "Ganados", r: (x) => (x.ganados ? `<span class="hl">${x.ganados}</span>` : `<span class="zero">0</span>`) }, { k: "venta", t: "Venta", r: (x) => $c(x.venta) }, { k: "pipeline", t: "Pipeline abierto", r: (x) => $c(x.pipeline) }] })}</div>`;
  return { html, crumbs: "<b>Origen de leads</b>", wire: (el) => {
    conectarTablas(el, render); conectarTips(el);
    el.querySelectorAll("#or-dim button").forEach((b) => (b.onclick = () => { OR.dim = b.dataset.k; render(); }));
    el.querySelectorAll("#or-orig button").forEach((b) => (b.onclick = () => { OR.soloCampana = b.dataset.v === "1"; render(); }));
  } };
}
