// Vistas de medición: Panorama, Embudos, Campañas (+ panel del creativo), Leads, Remarketing, Costos y margen, Definiciones.
import * as m from "./motor.js";
import { abrirDeck } from "./v-presentar.js";
import { slideFlujo, contarLeads } from "./flujo-mapa.js";
import { vistaPrevia, ubicacionesMeta, proporcion, UBIC } from "./afiche.js";
import { abrirPanel } from "./panel.js";
import { esc, $, $c, n, pct, x, dec, fecha, fechaHora, icon, info, tabla, conectarTablas, graficoDiario, conectarTips, embudo, kpi, aviso, descargar, csv, debounce, hace } from "./ui.js";

// ROAS real (descuenta el costo de lo vendido); si a una venta le falta costo, se dice
const falta = (r) => (Array.isArray(r?.faltaCosto) ? r.faltaCosto.length : r?.faltaCosto);
// 16-dic (Max): siempre el número; si falta un costo, va un aviso chico (las ventas sin costo se cuentan sin descontarlo)
const roasR = (r) => (r?.roas != null ? x(r.roas) + (falta(r) ? ` <span class="warn" title="Falta cargar el costo de alguna venta: se calculó sin descontarlo">⚠</span>` : "") : x(r?.roas));
const avisoCosto = (r) => (falta(r) ? `<a class="warn" href="#/costos" title="Falta el costo de ${Array.isArray(r.faltaCosto) ? r.faltaCosto.join(", ") : "alguna venta"}: se calculó sin descontarlo. Clic para cargarlo.">⚠ sin costo de ${Array.isArray(r.faltaCosto) ? r.faltaCosto.join(", ") : "una venta"}</a>` : "");
const nomCamp = (c) => (c?.nombre || "").replace(/ \| Leads/, "");
const thumb = (a) => (a?.img ? `mini/${a.id}.jpg` : "");
const estadoPill = (s) => (s === "ACTIVE" ? `<span class="pill on">Activa</span>` : `<span class="pill">${s === "PAUSED" ? "Pausada" : s === "CAMPAIGN_PAUSED" ? "Campaña pausada" : s === "ADSET_PAUSED" ? "Conjunto pausado" : esc((s || "").toLowerCase())}</span>`);
const madurezPill = (r) => (r.madurez == null ? "" : r.madurez < m.MADUREZ_DIAS ? `<span class="pill warn" title="La cohorte tiene menos de ${m.MADUREZ_DIAS} días: el ciclo B2B de Neisstech es largo y muchos negocios todavía no se cierran. El ROAS es un piso, no un veredicto.">Cohorte inmadura · ${r.madurez} días</span>` : `<span class="pill ok">Cohorte madura · ${r.madurez} días</span>`);
const COLS = { todo: "En María", gestion_reunion: "Gestión reunión", reunion: "Reunión programada", visado: "Reunión hecha · visado", negocio: "Negocio", remarketing: "Remarketing", retomar: "Standby con fecha", humano: "Necesita humano", sin_respuesta: "No contestaron", no_aplica: "No aplica", partner: "Partner", sin_estado: "Sin estado", archivado: "Archivado" };
const colPill = (c) => `<span class="pill ${["negocio"].includes(c) ? "ok" : ["visado", "reunion", "gestion_reunion"].includes(c) ? "blue" : ["remarketing", "retomar"].includes(c) ? "yellow" : ["no_aplica", "sin_respuesta"].includes(c) ? "" : c === "todo" ? "blue" : "warn"}">${esc(COLS[c] || c || "—")}</span>`;
const GRUPO = { ganado: "ok", perdido: "bad", pausa: "", abierto: "blue" };

// Base de negocio (15-dic, Max): lo cotizado y cuánto se convirtió. Mismo bloque en el Panorama y en cada campaña.
const kpisBase = (r) => `${kpi("Base de negocio", r.base.base == null ? "—" : $c(r.base.base), `${n(r.base.negocios)} negocio(s) con precio de lista o cotización`, "big")}${kpi("Base convertida", $c(r.base.convertida), r.base.conversion == null ? "venta ganada" : `${pct(r.base.conversion, 0)} de la base`, "big")}${kpi("Base abierta", r.base.abierta == null ? "—" : $c(r.base.abierta), `${pct(r.base.pAbierta, 0)} de la base · aún en juego`)}${kpi("Base perdida", r.base.perdida == null ? "—" : $c(r.base.perdida), `${pct(r.base.pPerdida, 0)} de la base`)}
    ${kpi("Valor promedio", r.base.promedio == null ? "—" : $c(r.base.promedio), "por negocio de la base")}${kpi("Base ÷ publicidad", r.base.sobrePublicidad == null ? "—" : x(r.base.sobrePublicidad), "pesos de base por peso en anuncios")}${kpi("Costo por cotización", $(r.base.costoCotizacion), `${n(r.base.cotizaciones)} cotizados · ${pct(r.base.tasaCotizacion, 0)} de los que pasan a negocio`)}${kpi("Cierre de cotizados", pct(r.base.cierreCotizados, 0), "negocios cotizados que se ganaron")}`;
// Columnas de base para las tablas por campaña
const colsBase = [{ k: "base", t: "Base de negocio", ayuda: "Suma del precio de lista de Zoho de cada negocio de estos leads (o su última cotización neta si no tiene)", sort: (r) => r.base.base ?? -1, r: (r) => (r.base.base == null ? `<span class="zero">—</span>` : $c(r.base.base)) },
  { k: "conv", t: "Base convertida", ayuda: "Venta ganada ÷ base de negocio", sort: (r) => r.base.conversion ?? -1, r: (r) => (r.base.conversion == null ? `<span class="zero">—</span>` : pct(r.base.conversion, 0)) }];
// ════════════════ PANORAMA ════════════════
export function panorama({ S, M, filtro, nav }) {
  const f = filtro(), r = m.negocio(M, f, S.costos), mt = r.meta, et = Object.fromEntries(r.embudo.etapas.map((e) => [e.k, e]));
  const filas = m.porCampana(M, f, S.costos);
  const spot = m.embudoComercial(r.negocios, "Spot"), proy = m.embudoComercial(r.negocios, "Proyectos");
  const html = `
  <div class="hero"><div><h1>Panorama</h1><div class="sub">${esc(m.periodo(S.fil.per).t)} · ${S.fil.servicio ? esc(m.nombreServicio(M, S.fil.servicio)) : "todos los servicios"} · Meta Ads ${madurezPill(r)}</div></div>
    <div class="acts"><a class="btn" href="#/informes">${icon("informe", 16)} Informes a gerencia</a><a class="btn pri" href="#/planes">${icon("plan", 16)} Planificar campaña</a></div></div>
  <section><div class="secthead"><h2>Del anuncio al negocio</h2><span class="hint">Leads del período y lo que llegaron a ser hasta hoy (cohorte). Costo real = gasto × 1,19.</span></div>
  <div class="kpis k4">${kpi("Costo real", $(mt.costo), `gasto neto ${$(mt.gasto)}`)}${kpi("Leads", n(r.leads), `CPL real ${$(r.cpl)}`)}${kpi("Reuniones hechas", n(et.terminada.llegaron), `${$(r.cTerminada)} c/u`)}${kpi("Pasaron a negocio", n(et.negocio.llegaron), `${$(r.cNegocio)} c/u`)}
    ${kpi("Ganados", n(r.ganados), `CPA real ${$(r.cpaReal)}`, "big")}${kpi("Venta ganada", $c(r.venta), r.sinMonto ? `${r.sinMonto} negocio(s) sin monto` : "neto, desde Zoho")}${kpi("ROAS real", roasR(r), `de venta ${x(r.roasVenta)}${falta(r) ? "<br>" + avisoCosto(r) : ""}`, "big")}${kpi("Margen real", $c(r.margen), pct(r.venta ? r.margen / r.venta : null) + (falta(r) ? "<br>" + avisoCosto(r) : ""))}</div></section>
  <section><div class="secthead"><h2>Base de negocio</h2><span class="hint">Valor de los negocios de estos leads (precio de lista de Zoho o, si no tiene, su última cotización neta) y cuánto se convirtió en venta.</span></div>
  <div class="kpis k4">${kpisBase(r)}</div></section>
  <section><div class="secthead"><h2>Campaña en Meta</h2><span class="hint">Lo que registra Meta, sin IVA (como en Ads Manager).</span></div>
  <div class="kpis k4">${kpi("Gasto", $(mt.gasto))}${kpi("Impresiones", n(mt.imp))}${kpi(`Alcance${mt.alcanceExacto ? "" : " ≈"}`, n(mt.alcance), mt.alcanceExacto ? "personas únicas" : "suma por día (aprox.)")}${kpi("Frecuencia", dec(mt.frec))}${kpi("CPM", $(mt.cpm))}${kpi("CTR enlace", pct(mt.ctr, 2))}${kpi("Visitas", n(mt.lpv), "a la landing")}${kpi("Leads Meta", n(mt.leadsMeta), `CPL ${$(mt.cplMeta)}`)}</div></section>
  <div class="card"><div class="cardhead"><h3>Gasto y leads por día</h3><span class="hint"><span class="leyenda"><span><i style="background:#BFD7FB"></i>Gasto</span><span><i style="background:#056CF2"></i>Leads del ARM</span></span></span></div><div class="chartw">${graficoDiario(m.serieDiaria(M, f))}</div></div>
  <div class="grid2">
    <div class="card"><div class="cardhead"><h3>Embudo de marketing</h3><div class="right"><a class="btn sm" href="#/embudos/marketing">Ver detalle</a></div></div>${embudo(r.embudo.etapas, { base: r.leads })}</div>
    <div class="card"><div class="cardhead"><h3>Embudo comercial</h3><span class="hint">negocios de estos leads en Zoho</span><div class="right"><a class="btn sm" href="#/embudos/spot">Spot</a><a class="btn sm" href="#/embudos/proyectos">Proyectos</a></div></div>
      <div class="kpis" style="box-shadow:none;margin:0 var(--s3)">${kpi("Spot", n(spot.total), `${spot.etapas.at(-1).hoyN} cerrados · ${spot.perdidos.n} perdidos`)}${kpi("Proyectos", n(proy.total), `${proy.etapas.at(-1).hoyN} ganados · ${proy.perdidos.n} perdidos`)}${kpi("Pipeline abierto", $c(r.pipeline), (r.ponderado == null ? "sin probabilidad en Zoho" : `ponderado ${$c(r.ponderado)}`))}${kpi("Win rate", pct(r.winRate, 0), "ganados ÷ resueltos")}</div>
      <div style="padding:var(--s4) var(--s5) var(--s5)" class="small muted">Tasa de agendamiento <b>${pct(r.tasaAgenda, 0)}</b> · asistencia a reunión <b>${pct(r.asistencia, 0)}</b> · reunión → negocio <b>${pct(r.pasoNegocio, 0)}</b></div></div>
  </div>
  <div class="card"><div class="cardhead"><h3>Por campaña</h3><span class="hint">clic para abrir</span></div>${tabla({ id: "pan-camp", def: { k: "desde", dir: -1 }, clic: (row) => nav(`#/c/${row.c.id}/resumen`), filas,
    cols: [{ k: "nombre", t: "Campaña", al: "l", w: "26%", sort: (r) => r.c.nombre, r: (r) => `<div class="nm"><div><b>${esc(nomCamp(r.c))}</b><small>${fecha(r.c.desde)} → ${fecha(r.c.hasta)} · ${r.c.estado === "ACTIVE" ? "activa" : "pausada"}</small></div></div>` },
      { k: "desde", t: "Inicio", sort: (r) => r.c.desde, r: (r) => fecha(r.c.desde), solotabla: true },
      { k: "costo", t: "Costo real", sort: (r) => r.meta.costo, r: (r) => $c(r.meta.costo) }, { k: "leads", t: "Leads", r: (r) => n(r.leads) }, { k: "cpl", t: "CPL real", r: (r) => $(r.cpl) },
      { k: "reu", t: "Reuniones hechas", sort: (r) => r.embudo.etapas[3].llegaron, r: (r) => n(r.embudo.etapas[3].llegaron) }, { k: "cTerminada", t: "Costo / reunión", r: (r) => $(r.cTerminada) },
      { k: "neg", t: "Negocios", sort: (r) => r.embudo.etapas[4].llegaron, r: (r) => n(r.embudo.etapas[4].llegaron) }, { k: "ganados", t: "Ganados", r: (r) => (r.ganados ? `<span class="hl">${r.ganados}</span>` : `<span class="zero">0</span>`) },
      { k: "venta", t: "Venta", r: (r) => $c(r.venta) }, ...colsBase, { k: "roas", t: "ROAS real", ayuda: "(venta − costo de lo vendido) ÷ costo real de publicidad", r: (r) => roasR(r) }] })}</div>`;
  return { html, crumbs: `<b>Panorama</b>`, wire: (el) => { conectarTablas(el, () => nav(location.hash)); conectarTips(el); } };
}

// ════════════════ EMBUDOS ════════════════
let origenEmb = "campanas", etapaSel = null;
export function embudos({ S, M, args, filtro, nav, render }) {
  const tab = args[0] || "marketing", f = filtro();
  const tabs = `<nav class="tabs">${[["marketing", "Marketing (ARM)"], ["spot", "Comercial · Spot"], ["proyectos", "Comercial · Proyectos"]].map(([k, t]) => `<a href="#/embudos/${k}" class="${tab === k ? "on" : ""}">${t}</a>`).join("")}</nav>`;
  const seg = `<div class="seg" id="origen"><button data-o="campanas" class="${origenEmb === "campanas" ? "on" : ""}">De campañas</button><button data-o="todos" class="${origenEmb === "todos" ? "on" : ""}">Todos los leads</button></div>`;
  let cuerpo = "";
  if (tab === "marketing") {
    const L = m.leadsDe(M, f, { soloCampana: origenEmb === "campanas" }), E = m.embudoMarketing(L), mt = m.meta(M, f);
    const costo = origenEmb === "campanas" ? mt.costo : null;
    const sel = etapaSel && [...m.MKT, ...m.MKT_FUERA].find((e) => e.k === etapaSel);
    const lista = sel ? L.filter((l) => sel.hoy.includes(l.columna)) : [];
    cuerpo = `<div class="card"><div class="cardhead"><h3>Embudo de marketing</h3><span class="hint">${n(E.total)} leads creados en el período</span><div class="right">${seg}</div></div>
      ${embudo(E.etapas.map((e) => ({ ...e, tip: e.d })), { base: E.total })}
</div>
    <div class="grid2">
      <div class="card"><div class="cardhead"><h3>Costo por etapa</h3><span class="hint">${costo == null ? "solo con leads de campañas" : "costo real ÷ llegaron"}</span></div>${tabla({ id: "emb-costo", filas: E.etapas.filter((e) => e.k !== "remarketing"),
        cols: [{ k: "t", t: "Etapa", al: "l", w: "40%" }, { k: "llegaron", t: "Llegaron", r: (e) => n(e.llegaron) }, { k: "c", t: "Costo por etapa", sort: (e) => (costo && e.llegaron ? costo / e.llegaron : null), r: (e) => (costo && e.llegaron ? $(costo / e.llegaron) : "—") }, { k: "hoyN", t: "Hoy", r: (e) => n(e.hoyN) }] })}</div>
      <div class="card"><div class="cardhead"><h3>Fuera del camino</h3><span class="hint">hoy · clic para ver quiénes</span></div>${tabla({ id: "emb-fuera", clic: (e) => { etapaSel = e.k; render(); }, filas: [...E.fuera, { k: "_arch", t: "Archivados (pasados a Zoho)", hoyN: E.archivados }],
        cols: [{ k: "t", t: "Estado", al: "l", w: "60%" }, { k: "hoyN", t: "Leads", r: (e) => n(e.hoyN) }, { k: "p", t: "% del total", sort: (e) => e.hoyN, r: (e) => pct(E.total ? e.hoyN / E.total : null, 0) }] })}</div></div>
    <div class="card"><div class="cardhead"><h3>${sel ? `Hoy en: ${esc(sel.t)}` : "Quiénes están en cada etapa"}</h3><div class="right"><div class="seg wrap">${[...m.MKT, ...m.MKT_FUERA].map((e) => `<button data-et="${e.k}" class="${etapaSel === e.k ? "on" : ""}">${esc(e.t)}</button>`).join("")}</div></div></div>
      ${sel ? tablaLeads(M, lista, "emb-leads") : `<div class="empty">Elige una etapa para ver los leads que están ahí hoy.</div>`}</div>`;
  } else {
    const P = tab === "spot" ? "Spot" : "Proyectos";
    const base = origenEmb === "campanas" ? m.negociosDe(M, m.leadsDe(M, f)) : M.negocios.filter((nn) => nn.creado >= f.desde && nn.creado <= f.hasta && (!f.servicio || nn.servicio === f.servicio));
    const C = m.embudoComercial(base, P);
    const sel = etapaSel && (C.etapas.find((e) => e.k === etapaSel) || (etapaSel === "_perd" ? { t: "Perdidos", negs: C.perdidos.negs } : C.otras.find((o) => "o:" + o.etapa === etapaSel) && { t: etapaSel.slice(2), negs: C.otras.find((o) => "o:" + o.etapa === etapaSel).negs }));
    cuerpo = `<div class="kpis">${kpi("Negocios", n(C.total), origenEmb === "campanas" ? "de leads de campañas" : "creados en el período")}${kpi(P === "Spot" ? "Cerrados" : "Ganados", n(C.etapas.at(-1).hoyN), $c(C.etapas.at(-1).hoyMonto))}${kpi("Perdidos", n(C.perdidos.n), $c(C.perdidos.monto))}${kpi("Win rate", pct(C.winRate, 0), "ganados ÷ resueltos")}${kpi("Ticket promedio", $c(C.ticket))}${kpi("Pipeline abierto", $c(C.abierto), (C.ponderado == null ? "sin probabilidad en Zoho" : `ponderado ${$c(C.ponderado)}`))}</div>
    <div class="card"><div class="cardhead"><h3>Embudo comercial · ${P}</h3><span class="hint">Zoho, por orden del pipeline</span><div class="right">${seg}</div></div>
      ${embudo([...C.etapas.map((e) => ({ ...e, sub: `${n(e.hoyN)} hoy · ${$c(e.hoyMonto)}${e.sub ? " · " + e.sub : ""}` })), { t: "Perdidos", llegaron: C.perdidos.n, hoyN: C.perdidos.n, lost: true, sub: $c(C.perdidos.monto) }], { base: C.total })}
      ${C.sinMonto ? `<div style="padding:0 var(--s5) var(--s4)" class="small muted">${C.sinMonto} negocio(s) sin monto en Zoho (sin precio de lista ni cotización): suman 0 en los montos.</div>` : ""}</div>
    ${C.otras.length ? `<div class="card"><div class="cardhead"><h3>Otras etapas</h3><span class="hint">fuera del orden del embudo</span></div>${tabla({ id: "com-otras-" + P, clic: (o) => { etapaSel = "o:" + o.etapa; render(); }, filas: C.otras, cols: [{ k: "etapa", t: "Etapa", al: "l", w: "50%" }, { k: "n", t: "Negocios", r: (o) => n(o.n) }, { k: "monto", t: "Monto", r: (o) => $c(o.monto) }] })}</div>` : ""}
    <div class="card"><div class="cardhead"><h3>${sel ? `Negocios en: ${esc(sel.t)}` : "Negocios por etapa"}</h3><div class="right"><div class="seg wrap">${C.etapas.map((e) => `<button data-et="${e.k}" class="${etapaSel === e.k ? "on" : ""}">${esc(e.t)} · ${e.hoyN}</button>`).join("")}<button data-et="_perd" class="${etapaSel === "_perd" ? "on" : ""}">Perdidos · ${C.perdidos.n}</button></div></div></div>
      ${sel ? tablaNegocios(M, sel.negs, "com-neg-" + P) : `<div class="empty">Elige una etapa para ver sus negocios.</div>`}</div>`;
  }
  return { html: `<div class="hero"><div><h1>Embudos</h1><div class="sub">${esc(m.periodo(S.fil.per).t)} · cohorte por fecha de creación</div></div></div>${tabs}${cuerpo}`, crumbs: `<b>Embudos</b>`,
    wire: (el) => { conectarTablas(el, render); el.querySelectorAll("#origen button").forEach((b) => (b.onclick = () => { origenEmb = b.dataset.o; render(); })); el.querySelectorAll("[data-et]").forEach((b) => (b.onclick = () => { etapaSel = etapaSel === b.dataset.et ? null : b.dataset.et; render(); })); } };
}
function tablaNegocios(M, negs, id) {
  return tabla({ id, filas: negs, def: { k: "monto", dir: -1 }, cols: [
    { k: "nombre", t: "Negocio", al: "l", w: "32%", r: (d) => `<div class="nm"><div><b>${esc(d.nombre)}</b><small>${esc(d.cuenta || "")} · ${esc(m.nombreServicio(M, d.servicio))}</small></div></div>` },
    { k: "etapa", t: "Etapa", al: "l", r: (d) => `<span class="pill ${GRUPO[d.grupo]}">${esc(d.etapa)}</span>` }, { k: "monto", t: "Monto", r: (d) => (d.monto == null ? `<span class="zero">sin monto</span>` : $(d.monto)) },
    { k: "prob", t: "Prob.", r: (d) => (d.prob == null ? "—" : d.prob + " %") }, { k: "creado", t: "Creado", r: (d) => fecha(d.creado) }, { k: "lead_ids", t: "Origen", sort: (d) => d.lead_ids.length, r: (d) => (d.lead_ids.length ? `<span class="pill blue">Campaña</span>` : `<span class="pill">Otro</span>`) }] });
}
function tablaLeads(M, L, id, { clic } = {}) {
  return tabla({ id, filas: L, def: { k: "creado", dir: -1 }, clic: clic || ((l) => panelLead(M, l)), cols: [
    { k: "nombre", t: "Lead", al: "l", w: "19%", r: (l) => `<div class="nm"><div><b>${esc(l.nombre)}</b><small>${esc(l.empresa || "")}${l.cargo ? " · " + esc(l.cargo) : ""}</small></div></div>` },
    { k: "campana", t: "Origen", al: "l", w: "18%", r: (l) => `<div class="nm"><div><b style="font-weight:500">${esc(l.de_campana ? nomCamp(M.camp.get(l.campana_id)) || l.campana : l.campana)}</b><small>${esc(l.anuncio || "")}</small></div></div>` },
    { k: "creado", t: "Entró", r: (l) => fecha(l.creado) }, { k: "columna", t: "Hoy", al: "l", w: "180px", r: (l) => colPill(l.columna) },
    { k: "rec", t: "Recorrido", al: "l", w: "150px", sort: (l) => ["gestion", "programada", "terminada", "negocio", "cotizado", "ganado"].filter((k) => l.llego?.[k]).length, r: (l) => recorrido(l) },
    { k: "neg", t: "Negocio", al: "l", sort: (l) => (l.negocio_ids || []).length, r: (l) => { const d = (l.negocio_ids || []).map((i) => M.neg.get(i)).filter(Boolean)[0]; return d ? `<span class="pill ${GRUPO[d.grupo]}" title="${esc(d.nombre)}">${esc(d.etapa)}</span>` : `<span class="zero">—</span>`; } },
    { k: "inv", t: "Inversión", sort: (l) => m.inversionLead(M, l), r: (l) => $(m.inversionLead(M, l)), ayuda: "Gasto real del anuncio de origen ÷ leads del ARM de ese anuncio" }] });
}
const recorrido = (l) => { const st = [["gestion", "G"], ["programada", "P"], ["terminada", "R"], ["negocio", "N"], ["cotizado", "C"], ["ganado", "$"]]; return `<span class="chip rec" title="Gestión · Programada · Reunión hecha · Negocio · Cotización enviada · Ganado">${st.map(([k, t]) => `<span style="width:18px;height:18px;border-radius:5px;display:inline-grid;place-items:center;font-size:10px;background:${l.llego?.[k] ? (k === "ganado" ? "var(--ok)" : "var(--blue)") : "var(--line-2)"};color:${l.llego?.[k] ? "#fff" : "var(--faint)"}">${t}</span>`).join("")}</span>`; };
function panelLead(M, l) {
  const negs = (l.negocio_ids || []).map((i) => M.neg.get(i)).filter(Boolean), a = M.ad.get(l.anuncio_id);
  const ov = document.createElement("div"); ov.className = "ov";
  ov.innerHTML = `<div class="pn" style="width:min(720px,100%)"><div class="pn-top"><h2>${esc(l.nombre)} · ${esc(l.empresa || "")}</h2><div class="right"><button class="btn ic ghost" data-x>${icon("cerrar")}</button></div></div>
    <div style="padding:var(--s5);display:grid;gap:var(--s4)">
      <div class="card"><dl class="defs"><dt>Cargo</dt><dd>${esc(l.cargo || "—")}</dd><dt>Contacto</dt><dd>${esc(l.correo || "—")} · ${esc(l.telefono || "—")}</dd><dt>Entró</dt><dd>${fechaHora(l.creado)} · ${esc(l.canal || l.fuente || "")}</dd>
        <dt>Origen</dt><dd>${esc(l.campana)}${l.anuncio ? ` · ${esc(l.anuncio)}` : ""}</dd><dt>Servicio</dt><dd>${esc(m.nombreServicio(M, l.servicio))}</dd><dt>Hoy</dt><dd>${colPill(l.columna)} ${l.estado_nexor ? `<span class="small muted">Nexor: ${esc(l.estado_nexor)}</span>` : ""}</dd>
        <dt>Recorrido</dt><dd>${recorrido(l)}</dd><dt>Reunión</dt><dd>${l.reunion_inicio ? fechaHora(l.reunion_inicio) + " · " + esc(l.reunion_estado || "") : "—"}</dd><dt>Conversación</dt><dd>${n(l.contactos?.enviados)} enviados · ${n(l.contactos?.recibidos)} recibidos · ${n(l.contactos?.llamadas)} llamadas</dd>
        <dt>Inversión atribuida</dt><dd>${$(m.inversionLead(M, l))} ${a ? `<span class="small muted">(${esc(a.nombre)})</span>` : ""}</dd></dl></div>
      ${negs.length ? `<div class="card"><div class="cardhead"><h3>Negocios en Zoho</h3></div>${tablaNegocios(M, negs, "lead-negs")}</div>` : `<div class="nota">Este lead todavía no tiene un negocio en Zoho cruzado por contacto o por código + empresa.</div>`}
    </div></div>`;
  const cerrar = () => { ov.remove(); document.removeEventListener("keydown", k); }; const k = (e) => e.key === "Escape" && cerrar();
  ov.addEventListener("mousedown", (e) => e.target === ov && cerrar()); ov.querySelector("[data-x]").onclick = cerrar; document.addEventListener("keydown", k); document.body.append(ov);
}

// ════════════════ CAMPAÑAS ════════════════
export function campanas({ S, M, filtro, nav }) {
  const filas = m.porCampana(M, { ...filtro(), servicio: S.fil.servicio });
  return { crumbs: `<b>Campañas</b>`, html: `<div class="hero"><div><h1>Campañas</h1><div class="sub">${filas.length} campañas con gasto · ${esc(m.periodo(S.fil.per).t)}</div></div><div class="acts"><a class="btn pri" href="#/planes">${icon("mas", 16)} Nueva campaña (planificar)</a></div></div>
    <div class="card">${tabla({ id: "camps", def: { k: "desde", dir: -1 }, clic: (r) => nav(`#/c/${r.c.id}/resumen`), filas, cols: [
      { k: "nombre", t: "Campaña", al: "l", w: "28%", sort: (r) => r.c.nombre, r: (r) => `<div class="nm"><div><b>${esc(nomCamp(r.c))}</b><small>${esc(m.nombreServicio(M, r.c.servicio))} · ${r.c.estado === "ACTIVE" ? "activa" : "pausada"}</small></div></div>` },
      { k: "desde", t: "Período", sort: (r) => r.c.desde, r: (r) => `${fecha(r.c.desde)} → ${fecha(r.c.hasta)}` }, { k: "gasto", t: "Gasto", sort: (r) => r.meta.gasto, r: (r) => $(r.meta.gasto) },
      { k: "imp", t: "Impresiones", sort: (r) => r.meta.imp, r: (r) => n(r.meta.imp) }, { k: "ctr", t: "CTR", sort: (r) => r.meta.ctr, r: (r) => pct(r.meta.ctr, 2) }, { k: "leads", t: "Leads", r: (r) => n(r.leads) },
      { k: "cpl", t: "CPL real", r: (r) => $(r.cpl) }, { k: "cTerminada", t: "Costo / reunión", r: (r) => $(r.cTerminada) }, { k: "ganados", t: "Ganados", r: (r) => n(r.ganados) }, ...colsBase, { k: "roas", t: "ROAS real", ayuda: "(venta − costo de lo vendido) ÷ costo real de publicidad", r: (r) => roasR(r) }] })}</div>`,
    wire: (el) => conectarTablas(el, () => nav(location.hash)) };
}
let filtroCr = { q: "", tipo: "", orden: "gasto" };
export function campana({ S, M, args, filtro, nav, render, api }) {
  const c = M.camp.get(args[0]); if (!c) return { html: `<div class="empty"><h3>Esta campaña no está en los datos</h3><a class="btn" href="#/campanas">Volver</a></div>` };
  if (args[1] === "afiche") { history.replaceState(null, "", `#/c/${c.id}/creativos`); const a = M.ad.get(args[2]); if (a) setTimeout(() => panelCreativo({ S, M, api }, a, { ...filtro(), servicio: "", campanas: new Set([c.id]) }), 50); return campana({ S, M, args: [c.id, "creativos"], filtro, nav, render, api }); }
  const tab = { metricas: "metricas", creativos: "creativos", leads: "leads", resumen: "resumen", flujo: "flujo" }[args[1]] || "resumen";
  const f = { ...filtro(), servicio: "", campanas: new Set([c.id]) }, r = m.negocio(M, f, S.costos), mt = r.meta, ads = m.porAnuncio(M, f, S.costos);
  const plan = null;
  const tabs = `<nav class="tabs">${[["resumen", "Resumen"], ["creativos", `Creativos<span class="c">${ads.length}</span>`], ["metricas", "Métricas por anuncio"], ["leads", `Leads<span class="c">${r.leads}</span>`], ["flujo", "Flujo"]].map(([k, t]) => `<a href="#/c/${c.id}/${k}" class="${tab === k ? "on" : ""}">${t}</a>`).join("")}</nav>`;
  let cuerpo = "";
  if (tab === "resumen") {
    cuerpo = `<div class="kpis">${kpi("Costo real", $(mt.costo), `neto ${$(mt.gasto)}`)}${kpi("Impresiones", n(mt.imp), `CPM ${$(mt.cpm)}`)}${kpi(`Alcance${mt.alcanceExacto ? "" : " ≈"}`, n(mt.alcance), `frecuencia ${dec(mt.frec)}`)}${kpi("Clics", n(mt.clics), `CTR ${pct(mt.ctr, 2)}`)}${kpi("Visitas", n(mt.lpv))}${kpi("Leads", n(r.leads), `Meta: ${n(mt.leadsMeta)}`)}</div>
    <div class="kpis">${kpi("CPL real", $(r.cpl))}${kpi("Costo / reunión hecha", $(r.cTerminada))}${kpi("Costo / negocio", $(r.cNegocio))}${kpi("Ganados", n(r.ganados), `CPA real ${$(r.cpaReal)}`, "big")}${kpi("Venta ganada", $c(r.venta))}${kpi("ROAS real", roasR(r), `de venta ${x(r.roasVenta)}${falta(r) ? "<br>" + avisoCosto(r) : ""}`, "big")}</div>
    <div class="secthead" style="margin-top:var(--s4)"><h2>Base de negocio</h2><span class="hint">Valor de los negocios de los leads de esta campaña (precio de lista o última cotización) y cuánto se convirtió en venta.</span></div><div class="kpis k4">${kpisBase(r)}</div>
    <div class="card"><div class="cardhead"><h3>Gasto y leads por día</h3></div><div class="chartw">${graficoDiario(m.serieDiaria(M, f))}</div></div>
    <div class="grid2"><div class="card"><div class="cardhead"><h3>Embudo de marketing</h3>${madurezPill(r)}</div>${embudo(r.embudo.etapas, { base: r.leads })}</div>
      <div class="card"><div class="cardhead"><h3>Configuración</h3><span class="hint">desde Meta</span></div><dl class="defs"><dt>Objetivo</dt><dd>${esc(c.objetivo || "—")}</dd><dt>Estado</dt><dd>${estadoPill(c.estado)}</dd><dt>Período</dt><dd>${fecha(c.desde, true)} → ${fecha(c.hasta, true)}</dd><dt>Servicio</dt><dd>${esc(m.nombreServicio(M, c.servicio))}</dd>
        ${(c.conjuntos || []).map((s) => `<dt>${esc(s.nombre)}</dt><dd>${s.presupuesto ? $(+s.presupuesto) + " diarios · " : ""}edad ${esc(s.edad)} · Advantage+ ${s.adv ? "sí" : "no"} · ${esc(s.plataformas)} · optimiza ${esc(s.opt)}${s.evento ? " · " + esc(s.evento) : ""}</dd>`).join("")}</dl></div></div>`;
  } else if (tab === "creativos") {
    let L = ads.filter((a) => (!filtroCr.q || (a.a.nombre + " " + (a.a.ficha_base?.angulo || "")).toLowerCase().includes(filtroCr.q.toLowerCase())) && (!filtroCr.tipo || a.a.tipo === filtroCr.tipo));
    const ord = { gasto: (a) => -a.m.gasto, leads: (a) => -a.leads, reunion: (a) => a.cTerminada ?? 1e15, nuevo: (a) => -new Date(a.a.creado) }[filtroCr.orden]; L = [...L].sort((p, q) => ord(p) - ord(q));
    cuerpo = `<div style="display:flex;gap:var(--s2);flex-wrap:wrap"><div class="search"><input class="ctl" id="crq" placeholder="Buscar creativo o ángulo" value="${esc(filtroCr.q)}">${icon("buscar", 16)}</div>
      <div class="seg" id="crt">${[["", "Todos"], ["Video", "Videos"], ["Estático", "Estáticos"]].map(([k, t]) => `<button data-t="${k}" class="${filtroCr.tipo === k ? "on" : ""}">${t}</button>`).join("")}</div>
      <select class="ctl" id="cro">${[["gasto", "Más gasto"], ["leads", "Más leads"], ["reunion", "Menor costo por reunión"], ["nuevo", "Más nuevos"]].map(([k, t]) => `<option value="${k}" ${filtroCr.orden === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      <div class="cgrid">${L.map((a) => `<button class="cr" data-ad="${a.a.id}"><div class="th">${a.a.img ? `<img loading="lazy" src="${thumb(a.a)}" alt="">` : ""}<div class="badges"><span>${a.a.tipo === "Video" ? icon("play", 11) + " Video" : "Estático"}</span>${a.a.estado === "ACTIVE" ? `<span class="on">Activo</span>` : ""}</div></div>
        <div class="bd"><div class="nm">${esc(a.a.nombre)}</div><div class="cmp">${esc(a.a.ficha_base?.angulo || a.a.conjunto || "")}</div></div><div class="ms"><div><b>${$c(a.m.gasto)}</b><span>gasto</span></div><div><b>${n(a.leads)}</b><span>leads</span></div><div><b>${n(a.terminadas)}</b><span>reuniones</span></div></div></button>`).join("") || `<div class="empty">No hay creativos con ese filtro.</div>`}</div>`;
  } else if (tab === "metricas") {
    const t = ads.reduce((s, a) => ({ g: s.g + a.m.gasto, i: s.i + a.m.imp, c: s.c + a.m.clics, v: s.v + a.m.lpv, l: s.l + a.leads, lm: s.lm + a.m.leadsMeta, p: s.p + a.programadas, r: s.r + a.terminadas, ne: s.ne + a.negocios, ga: s.ga + a.ganados, ve: s.ve + a.venta }), { g: 0, i: 0, c: 0, v: 0, l: 0, lm: 0, p: 0, r: 0, ne: 0, ga: 0, ve: 0 });
    cuerpo = `<div class="card">${tabla({ id: "met-" + c.id, def: { k: "gasto", dir: -1 }, clic: (a) => panelCreativo({ S, M, api }, a.a, f), filas: ads, cols: [
      { k: "nombre", t: "Anuncio", al: "l", w: "22%", sort: (a) => a.a.nombre, r: (a) => `<div class="nm">${a.a.img ? `<img loading="lazy" src="${thumb(a.a)}" alt="">` : `<span class="ph"></span>`}<div><b>${esc(a.a.nombre)}</b><small>${a.a.tipo} · ${a.a.estado === "ACTIVE" ? "activo" : "pausado"}</small></div></div>` },
      { k: "gasto", t: "Gasto", sort: (a) => a.m.gasto, r: (a) => $(a.m.gasto) }, { k: "imp", t: "Impr.", sort: (a) => a.m.imp, r: (a) => n(a.m.imp) }, { k: "cpm", t: "CPM", sort: (a) => a.m.cpm, r: (a) => $(a.m.cpm) },
      { k: "ctr", t: "CTR", sort: (a) => a.m.ctr, r: (a) => pct(a.m.ctr, 2) }, { k: "hook", t: "Hook rate", sort: (a) => a.m.hookRate, r: (a) => pct(a.m.hookRate, 0), ayuda: "Reproducciones de 3 s ÷ impresiones (solo video)" }, { k: "lpv", t: "Visitas", sort: (a) => a.m.lpv, r: (a) => n(a.m.lpv) },
      { k: "leads", t: "Leads", r: (a) => n(a.leads) }, { k: "cpl", t: "CPL real", r: (a) => $(a.cpl) }, { k: "terminadas", t: "Reun. hechas", r: (a) => n(a.terminadas) }, { k: "cTerminada", t: "Costo / reunión", r: (a) => $(a.cTerminada) },
      { k: "negocios", t: "Negocios", r: (a) => n(a.negocios) }, { k: "ganados", t: "Ganados", r: (a) => (a.ganados ? `<span class="hl">${a.ganados}</span>` : `<span class="zero">0</span>`) }, { k: "roas", t: "ROAS", r: (a) => x(a.roas) }],
      pie: { nombre: "Total", gasto: $(t.g), imp: n(t.i), cpm: $(t.i ? (t.g / t.i) * 1000 : null), ctr: pct(t.i ? t.c / t.i : null, 2), lpv: n(t.v), leads: n(t.l), cpl: $(t.l ? (t.g * m.IVA) / t.l : null), terminadas: n(t.r), cTerminada: $(t.r ? (t.g * m.IVA) / t.r : null), negocios: n(t.ne), ganados: n(t.ga), roas: x(t.g ? t.ve / (t.g * m.IVA) : null) } })}</div>
      ${r.embudo.total - ads.reduce((s, a) => s + a.leads, 0) > 0 ? `<div class="nota">${r.embudo.total - ads.reduce((s, a) => s + a.leads, 0)} lead(s) de esta campaña no tienen el anuncio identificado (llegaron sin utm_content o con un nombre que ya no existe en Meta).</div>` : ""}`;
  } else if (tab === "flujo") {
    // 9-dic (Max): el mismo flujo de la presentación, pero con los leads de ESTA campaña ubicados en cada paso.
    cuerpo = `<p class="hint" style="margin:0 0 var(--s3)">Dónde está hoy cada lead de esta campaña (${n(r.leads)} en el período elegido), según la última actualización de los datos.</p><div id="flw" class="flw"></div>`;
  } else {
    cuerpo = `<div class="card">${tablaLeads(M, r.leadsL, "cl-" + c.id)}</div>`;
  }
  return { crumbs: `<a href="#/campanas">Campañas</a><span>/</span><b>${esc(nomCamp(c))}</b>`,
    html: `<div class="hero"><div><h1>${esc(nomCamp(c))}</h1><div class="sub">${estadoPill(c.estado)} ${fecha(c.desde, true)} → ${fecha(c.hasta, true)} · ${esc(m.nombreServicio(M, c.servicio))} · ${esc(m.periodo(S.fil.per).t)}</div></div></div>${tabs}${cuerpo}`,
    filtro: { servicio: false },
    wire: (el) => {
      conectarTablas(el, render); conectarTips(el);
      if (tab === "flujo") abrirDeck([slideFlujo({ servicio: c.servicio, titulo: nomCamp(c) }, { api, conteo: contarLeads(r.leadsL), anuncios: ads.map((x) => ({ nombre: x.a.nombre, img: x.a.img ? `img/${x.a.id}.jpg` : "", video: x.a.video ? `vid/${x.a.video}.mp4` : "", tipo: x.a.tipo, activo: x.a.estado === "ACTIVE", leads: x.leads })) })], { inline: el.querySelector("#flw") });
      el.querySelectorAll("[data-ad]").forEach((b) => (b.onclick = () => panelCreativo({ S, M, api }, M.ad.get(b.dataset.ad), f)));
      el.querySelector("#crq")?.addEventListener("input", debounce((e) => { filtroCr.q = e.target.value; render().then(() => { const i = document.getElementById("crq"); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }); }, 250));
      el.querySelectorAll("#crt button").forEach((b) => (b.onclick = () => { filtroCr.tipo = b.dataset.t; render(); }));
      el.querySelector("#cro")?.addEventListener("change", (e) => { filtroCr.orden = e.target.value; render(); });
    } };
}

// ════════════════ LEADS ════════════════
let fLeads = { q: "", col: "", origen: "campanas" };
export function leads({ S, M, filtro, render }) {
  const f = filtro(); let L = m.leadsDe(M, f, { soloCampana: fLeads.origen === "campanas" });
  const q = fLeads.q.toLowerCase(); if (q) L = L.filter((l) => [l.nombre, l.empresa, l.cargo, l.correo, l.anuncio, l.campana].join(" ").toLowerCase().includes(q));
  if (fLeads.col) L = L.filter((l) => l.columna === fLeads.col);
  const cols = [...new Set(M.leads.map((l) => l.columna))];
  return { crumbs: `<b>Leads</b>`, html: `<div class="hero"><div><h1>Leads</h1><div class="sub">${n(L.length)} leads · cada uno con su anuncio de origen, su recorrido y su negocio en Zoho</div></div></div>
    <div style="display:flex;gap:var(--s2);flex-wrap:wrap"><div class="search"><input class="ctl" id="lq" placeholder="Nombre, empresa, cargo, correo…" value="${esc(fLeads.q)}">${icon("buscar", 16)}</div>
      <div class="seg" id="lo"><button data-o="campanas" class="${fLeads.origen === "campanas" ? "on" : ""}">De campañas</button><button data-o="todos" class="${fLeads.origen === "todos" ? "on" : ""}">Todos</button></div>
      <select class="ctl" id="lc"><option value="">Todas las etapas</option>${cols.map((c) => `<option value="${c}" ${fLeads.col === c ? "selected" : ""}>${esc(COLS[c] || c)}</option>`).join("")}</select></div>
    <div class="card">${tablaLeads(M, L, "leads")}</div>`,
    wire: (el) => { conectarTablas(el, render);
      el.querySelector("#lq").addEventListener("input", debounce((e) => { fLeads.q = e.target.value; render().then(() => { const i = document.getElementById("lq"); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }); }, 250));
      el.querySelectorAll("#lo button").forEach((b) => (b.onclick = () => { fLeads.origen = b.dataset.o; render(); })); el.querySelector("#lc").onchange = (e) => { fLeads.col = e.target.value; render(); }; } };
}

// ════════════════ REMARKETING ════════════════
let fRem = "remarketing";
export function remarketing({ S, M, render }) {
  const G = { remarketing: ["remarketing"], retomar: ["retomar"], sin_respuesta: ["sin_respuesta"], todos: ["remarketing", "retomar", "sin_respuesta"] };
  const L = M.leads.filter((l) => G[fRem].includes(l.columna) && (!S.fil.servicio || l.servicio === S.fil.servicio));
  const partes = (nm) => { const p = String(nm || "").trim().split(/\s+/); return [p[0] || "", p.slice(1).join(" ")]; };
  const tel = (t) => String(t || "").replace(/\D/g, "").replace(/^(?!56)(\d{9})$/, "56$1");
  return { crumbs: `<b>Remarketing</b>`, filtro: {}, html: `<div class="hero"><div><h1>Remarketing</h1><div class="sub">Leads que no compraron hoy pero se pueden volver a trabajar · con todos los datos para un público personalizado</div></div>
      <div class="acts"><button class="btn" id="xfull">${icon("descargar", 16)} CSV completo</button><button class="btn pri" id="xmeta">${icon("descargar", 16)} Público para Meta</button></div></div>
    <div class="seg" id="rg">${[["remarketing", "Remarketing"], ["retomar", "Standby con fecha"], ["sin_respuesta", "No contestaron"], ["todos", "Todos"]].map(([k, t]) => `<button data-g="${k}" class="${fRem === k ? "on" : ""}">${t} · ${M.leads.filter((l) => G[k].includes(l.columna)).length}</button>`).join("")}</div>
    <div class="nota">El CSV para Meta va en el formato de públicos personalizados (email, phone, fn, ln, country). Meta lo cifra al subirlo; no se comparte con nadie más. Úsalo para excluir o para volver a impactar.</div>
    <div class="card">${tabla({ id: "rem", filas: L, def: { k: "creado", dir: -1 }, clic: (l) => panelLead(M, l), cols: [
      { k: "nombre", t: "Lead", al: "l", w: "22%", r: (l) => `<div class="nm"><div><b>${esc(l.nombre)}</b><small>${esc(l.empresa || "")}</small></div></div>` }, { k: "cargo", t: "Cargo", al: "l", r: (l) => esc(l.cargo || "—") },
      { k: "correo", t: "Correo", al: "l", r: (l) => esc(l.correo || "—") }, { k: "telefono", t: "Teléfono", al: "l", r: (l) => esc(l.telefono || "—") },
      { k: "servicio", t: "Servicio", al: "l", r: (l) => esc(m.nombreServicio(M, l.servicio)) }, { k: "columna", t: "Estado", al: "l", r: (l) => colPill(l.columna) },
      { k: "motivo", t: "Motivo / retomar", al: "l", sort: (l) => l.recontacto || l.motivo, r: (l) => esc(l.recontacto ? "Retomar " + fecha(l.recontacto) : l.motivo || l.substandby || "—") }, { k: "creado", t: "Entró", r: (l) => fecha(l.creado) }] })}</div>`,
    wire: (el, tools) => { conectarTablas(el, render); el.querySelectorAll("#rg button").forEach((b) => (b.onclick = () => { fRem = b.dataset.g; render(); }));
      el.querySelector("#xmeta").onclick = () => descargar(`publico-meta-${fRem}.csv`, csv([["email", "phone", "fn", "ln", "country"], ...L.map((l) => { const [fn, ln] = partes(l.nombre); return [l.correo, tel(l.telefono), fn, ln, "CL"]; })]));
      el.querySelector("#xfull").onclick = () => descargar(`remarketing-${fRem}.csv`, csv([["Nombre", "Empresa", "Cargo", "Correo", "Teléfono", "Servicio", "Estado", "Motivo", "Retomar", "Campaña", "Anuncio", "Entró"], ...L.map((l) => [l.nombre, l.empresa, l.cargo, l.correo, l.telefono, m.nombreServicio(M, l.servicio), COLS[l.columna] || l.columna, l.motivo || l.substandby, l.recontacto, l.campana, l.anuncio, (l.creado || "").slice(0, 10)])])); } };
}

// ════════════════ COSTOS Y MARGEN ════════════════
export function costos({ S, M, filtro, api, render }) {
  const f = filtro(), r = m.negocio(M, f, S.costos), gan = r.negocios.filter((d) => d.grupo === "ganado");
  const servs = [...new Set([...M.negocios.map((d) => d.servicio), ...M.campanas.map((c) => c.servicio)].filter(Boolean))].sort((a, b) => M.negocios.filter((d) => d.servicio === b).length - M.negocios.filter((d) => d.servicio === a).length);
  const todos = [...servs, ...(S.datos.catalogo || []).map((s) => s.codigo).filter((c) => !servs.includes(c))];
  const fila = (s) => { const c = S.costos[s] || {}; const G = gan.filter((d) => d.servicio === s); const venta = G.reduce((t, d) => t + (d.monto || 0), 0); const cs = G.reduce((t, d) => t + (m.costoServicio(S.costos, d) || 0), 0);
    const pub = m.meta(M, { ...f, servicio: s }).costo; const falta = G.length && (c.valor === "" || c.valor == null);
    return `<div class="costrow" data-s="${s}"><div><b style="font-weight:600">${esc(m.nombreServicio(M, s))}</b><div class="small muted">${M.negocios.filter((d) => d.servicio === s).length} negocios en Zoho · ${G.length} ganados de campañas</div></div>
      <select class="ctl" data-k="tipo"><option value="pct" ${c.tipo !== "monto" ? "selected" : ""}>% de la venta</option><option value="monto" ${c.tipo === "monto" ? "selected" : ""}>$ por negocio</option></select>
      <input class="ctl" data-k="valor" type="number" min="0" step="any" value="${esc(c.valor ?? "")}" placeholder="${c.tipo === "monto" ? "$" : "%"}">
      <div class="r">${G.length ? $c(venta) : "—"}</div><div class="r">${G.length ? (falta ? `<span class="warn">falta costo</span>` : $c(cs)) : "—"}</div><div class="r">${pub ? $c(pub) : "—"}</div></div>`; };
  return { crumbs: `<b>Costos y margen</b>`, html: `<div class="hero"><div><h1>Costos y margen</h1><div class="sub">El costo directo de cada servicio (materiales, instalación, importación) para calcular el margen real. Se edita aquí; nada viene inventado.</div></div><div class="acts"><button class="btn pri" id="gc">Guardar costos</button></div></div>
    <div class="kpis k4">${kpi("Venta ganada (campañas)", $c(r.venta))}${kpi("Costo de servicios", $c(r.costoServ), r.faltaCosto.length ? `<span class="warn">⚠ sin costo: ${r.faltaCosto.map((s) => m.nombreServicio(M, s)).join(", ")}</span>` : "")}${kpi("Costo publicidad", $c(r.meta.costo), "con IVA")}${kpi("Margen real", $c(r.margen), pct(r.venta ? r.margen / r.venta : null) + (falta(r) ? `<br><a class="warn" href="#/costos" title="Se calculó sin descontar el costo que falta">⚠ falta cargar costos</a>` : ""), "big")}</div>
    <div class="card"><div class="cardhead"><h3>Costo por servicio</h3><span class="hint">${S.costosDoc ? `Última edición: ${esc(S.costosDoc.por)} ${hace(S.costosDoc.actualizado)}` : "Sin costos cargados todavía"}</span></div>
      <div class="costrow h"><div>Servicio</div><div>Tipo de costo</div><div>Valor</div><div class="r">Venta ganada</div><div class="r">Costo servicio</div><div class="r">Publicidad</div></div>${todos.map(fila).join("")}</div>`,
    wire: (el) => { el.querySelector("#gc").onclick = async () => {
      const servicios = {}; el.querySelectorAll(".costrow[data-s]").forEach((row) => { const v = row.querySelector('[data-k="valor"]').value; if (v !== "") servicios[row.dataset.s] = { tipo: row.querySelector('[data-k="tipo"]').value, valor: +v }; });
      try { const rr = await api("/doc/costos/servicios", { method: "PUT", body: { datos: { servicios }, estado: "ok", titulo: "Costos por servicio", version: S.costosDoc?.version } }); if (rr._status === 409) return aviso("Alguien los editó recién: recarga la página.", true);
        S.costos = servicios; S.costosDoc = { ...(S.costosDoc || {}), version: rr.version, por: rr.por, actualizado: rr.actualizado }; aviso("Costos guardados"); render(); } catch (e) { aviso(e.message, true); } }; } };
}

// ════════════════ DEFINICIONES ════════════════
export function definiciones({ S, M }) {
  const ing = S.datos.ingesta || {};
  const D = [["Costo real", "Gasto de Meta × 1,19 (IVA). Es la base de todo costo de negocio: CPL real, costo por reunión, CPA real, ROAS real y margen."], ["Gasto, CPM, CTR, CPL Meta", "Tal como los entrega Meta, netos y sin IVA. CTR es de clics en el enlace."],
    ["Alcance", "Personas únicas. No se suma por día: para semanas ISO y meses completos se usa el alcance exacto que entrega Meta; en otros rangos se muestra la suma diaria con ≈."],
    ["Lead", "Persona registrada en el ARM (formulario, landing o WhatsApp). De campañas = con campaña de Meta identificada. Se cuenta en el período según su fecha de entrada (cohorte)."],
    ["Llegaron / Hoy", "Llegaron: alcanzó la etapa alguna vez (mide conversión). Hoy: está ahí ahora (mide carga de trabajo)."],
    ["En María", "Columna María cocinando del ARM. Todo lead entra por María."], ["Gestión reunión online", "Aceptó reunión y una persona coordina la fecha (o ya avanzó más)."],
    ["Reunión programada", "Tiene reunión online en Nexor (programada o hecha), o ya está en visado o negocio."], ["Reunión terminada", "Reunión con estado completed, minuta o visita registrada, o el lead ya está en visado o negocio."],
    ["Pasó a negocio", "Columna Negocio del ARM o tiene un negocio en Zoho creado después del lead. Los archivados como ganado en el ARM cuentan aquí, nunca como venta."],
    ["Cotización enviada", "Algún negocio del lead tiene cotización enviada: en el módulo Cotizaciones de Zoho, como PDF adjunto al negocio (cotización, propuesta o presupuesto) o en un correo ligado al negocio con la cotización (o ya se ganó). Es la gestión formal después de pasar a negocio, y ahí también se puede caer. Hoy: el negocio cotizado sigue abierto."],
    ["Ganado (vendido)", "Algún negocio del lead en Zoho está ganado (Ganada o Preparación NV). Es el final del embudo."],
    ["Base de negocio", "Valor de los negocios de los leads del período: el precio de lista de cada negocio en Zoho; si no tiene, su última cotización neta (Sub_Total). Las revisiones de una misma cotización no se suman. Negocios sin ninguno de los dos no entran (falta dato)."],
    ["Base convertida", "Venta ganada de esos negocios. % de la base = base convertida ÷ base de negocio. Base abierta y perdida: lo cotizado a negocios aún abiertos o perdidos. Base ÷ publicidad = base ÷ costo real. Costo por cotización = costo real ÷ leads con cotización enviada."],
    ["Remarketing", "Columnas Remarketing y Standby con fecha de retomar."],
    ["Reuniones", "Las de Nexor (anfitrión, flujo de María que la agendó, estado y no-show) más las del calendario del ARM que no vienen de Nexor (visitas presenciales y reuniones de Google o del CRM, con su responsable). Se cuentan por la fecha de la reunión; si el período llega a hoy, suman también las agendadas a futuro."],
    ["Cumplimiento de reuniones", "Hechas ÷ reuniones ya pasadas (sin canceladas ni eventos del calendario sin estado). Sin cerrar en Nexor: agendadas cuya fecha ya pasó y que nadie marcó como hecha, cancelada o no-show."],
    ["Reunión → lead", "Por el id de Nexor del lead en el ARM; si no hay, por correo o teléfono. Una reunión sin lead en el ARM (prueba interna o evento personal) cuenta en la agenda, nunca en el embudo."],
    ["Origen de leads", "Cada lead del período agrupado por campaña, anuncio (UTM o el que registra el ARM), fuente, canal, María que lo atendió, servicio, familia o quién del equipo lo trabajó, con lo que llegó a ser hasta hoy."], ["Cruce lead → negocio", "Por contacto (correo o teléfono) o por código del negocio + empresa; solo negocios creados después del lead. Por nombre de empresa solo daba falsos positivos."],
    ["Monto del negocio", "Precio_Lista de Zoho; si viene vacío, el Sub_Total de la última cotización (neto). Sin ninguno: sin monto, no cero."],
    ["Ganado / Perdido", "Ganada y Preparación NV = ganado. Negocio Perdido = perdido. Standby y UTI = pausa."],
    ["CPA real", "Costo real ÷ negocios ganados de los leads del período."], ["ROAS real", "(Venta ganada − costo de lo vendido) ÷ costo real de publicidad. El costo de cada venta sale solo (ver Ventas): el escrito a mano, el costo por unidad o por negocio del servicio, el costo de los productos en Zoho o el % del servicio. ROAS de venta: venta ganada ÷ costo real, sin descontar costos."],
    ["Margen real", "Venta ganada − costo directo del servicio (Costos y margen) − costo real de publicidad. Si a una venta le falta el costo, igual se muestra el número (esa venta se cuenta sin descontar costo) con un aviso ⚠ para cargarlo."],
    ["Madurez", `Días desde el primer lead de la cohorte. Bajo ${m.MADUREZ_DIAS} días la cohorte es inmadura: el ciclo B2B es largo y el ROAS es un piso.`],
    ["Inversión por lead", "Gasto real del anuncio de origen ÷ leads del ARM de ese anuncio."], ["Hook rate", "Reproducciones de 3 segundos ÷ impresiones (solo videos)."],
    ["Atribución", "Último anuncio: el utm_content del lead o, si falta, el anuncio que registra el ARM."]];
  return { crumbs: `<b>Definiciones</b>`, tools: "", html: `<div class="hero"><div><h1>Definiciones</h1><div class="sub">Cómo se calcula cada número. Si cambia una regla, cambia aquí primero.</div></div></div>
    <div class="card"><div class="cardhead"><h3>Datos</h3></div><dl class="defs"><dt>Última carga</dt><dd>${fechaHora(ing.en)} · Meta ${esc(ing.fuente?.meta || "")} · ARM ${fechaHora(ing.fuente?.arm)} · Zoho ${esc(ing.fuente?.zoho || "")}</dd>
      <dt>Volumen</dt><dd>${n(ing.campanas)} campañas · ${n(ing.anuncios)} anuncios · ${n(ing.metricas)} filas diarias · ${n(ing.leads)} leads · ${n(ing.negocios)} negocios (Zoho desde sep-2026)</dd>
      <dt>Frecuencia</dt><dd>Una vez al día, 07:30, solo lectura en Meta, ARM y Zoho. El historial de etapas de leads y negocios se guarda cada día desde el 3-dic-2026.</dd><dt>Plataformas</dt><dd>Meta Ads conectado. Google Ads, TikTok Ads y LinkedIn Ads entran con el mismo modelo (campaña, anuncio, métrica diaria con <code>plataforma</code>).</dd></dl></div>
    <div class="card"><div class="cardhead"><h3>Métricas y reglas</h3></div><dl class="defs">${D.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join("")}</dl></div>
    <div class="card"><div class="cardhead"><h3>Embudos comerciales (Zoho)</h3></div><dl class="defs">${Object.entries(m.COM).map(([p, P]) => `<dt>${p}</dt><dd>${P.etapas.map((e) => `<b>${esc(e.t)}</b> (${e.e.join(", ")})`).join(" → ")} · más <b>Perdidos</b> (Negocio Perdido)</dd>`).join("")}</dl></div>`, wire: () => {} };
}

// ════════════════ FICHA DEL CREATIVO (barra lateral) ════════════════
// Izquierda: la vista previa real de Meta por ubicación (selector de Instagram y de Facebook) con las zonas de riesgo.
// Derecha: resultado, ficha editable, y textos, versiones y leads plegados.
const CAMPOS = [["idea", "Idea"], ["angulo", "Ángulo"], ["quien", "A quién le habla"], ["dolor", "Dolor"], ["guion", "Guion"], ["nota", "Nota del equipo"]];
async function panelCreativo({ S, M, api }, a, f) {
  if (!a) return;
  const c = M.camp.get(a.campana_id), conj = (c?.conjuntos || []).find((s) => s.nombre === a.conjunto) || (c?.conjuntos || [])[0];
  const ubic = ubicacionesMeta(conj);
  const vers = (a.versiones || []).map((v) => v.tipo === "video" ? { ...v, src: a.video ? `vid/${a.video}.mp4` : null, poster: a.img ? `img/${a.id}.jpg` : "" } : { ...v, src: v.src || (a.img ? `img/${a.id}.jpg` : null) }).filter((v) => v.src);
  const medios = vers.length ? vers : [a.video ? { tipo: "video", src: `vid/${a.video}.mp4`, poster: a.img ? `img/${a.id}.jpg` : "" } : a.img ? { tipo: "imagen", src: `img/${a.id}.jpg` } : null].filter(Boolean);
  const pieza = { anuncio: true, cuenta: "neisstech", medios, texto: a.bodies?.[0] || "", titular: a.titles?.[0] || "", cta: "Más información" };
  const PV = vistaPrevia(pieza, ubic, { adId: a.id, api });
  const row = m.porAnuncio(M, f).find((r) => r.a.id === a.id), L = [...(M.leadsPorAd.get(a.id) || [])].sort((p, q) => (q.creado || "").localeCompare(p.creado || ""));
  const kp = (t, v) => `<div><b>${v}</b><span>${t}</span></div>`;
  const der = `<div class="mini-kpis">${kp("gasto", $c(row?.m.gasto))}${kp("leads", n(row?.leads))}${kp("CPL real", $c(row?.cpl))}${kp("reuniones", n(row?.terminadas))}${kp("negocios", n(row?.negocios))}${kp("ganados", n(row?.ganados))}${kp("CTR", pct(row?.m.ctr, 2))}${kp(a.tipo === "Video" ? "hook rate" : "CPM", a.tipo === "Video" ? pct(row?.m.hookRate, 0) : $c(row?.m.cpm))}${kp("ROAS real", roasR(row))}</div>
    <div class="form" id="ficha"><div class="nota">Cargando la ficha…</div></div>
    <details class="sec"><summary>Textos en Meta</summary><div class="in copy">${(a.bodies || []).map((b) => `<p>${esc(b)}</p>`).join("")}${(a.titles || []).map((b) => `<p><b>${esc(b)}</b></p>`).join("")}${(a.descs || []).map((b) => `<p>${esc(b)}</p>`).join("")}${a.destino ? `<p class="small muted" style="overflow-wrap:anywhere">${esc(a.destino)}</p>` : ""}</div></details>
    <details class="sec"><summary>Versiones · ${medios.length}</summary><div class="in">${medios.map((md, i) => `<div class="vrow"><span>${md.tipo === "video" ? "Video" : "Imagen"}${medios.length > 1 ? " " + (i + 1) : ""}</span><b>${md.w ? `${md.w}×${md.h} · ${proporcion(md.w, md.h)}` : "—"}</b><small>${esc((md.ubicaciones || ["Todas las ubicaciones"]).join(", "))}</small></div>`).join("")}</div></details>
    <details class="sec" ${L.length && L.length <= 6 ? "open" : ""}><summary>Leads · ${L.length}</summary><div class="in">${L.length ? L.map((l) => `<button class="lrow" data-l="${esc(l.id)}"><span><b>${esc(l.nombre)}</b><small>${esc(l.empresa || "")} · ${fecha(l.creado)}</small></span>${recorrido(l)}</button>`).join("") : `<p class="muted small">Ninguno identificado.</p>`}</div></details>`;
  abrirPanel({ titulo: esc(a.nombre), sub: `${a.estado === "ACTIVE" ? `<span class="pill on">Activo</span>` : `<span class="pill">${a.estado === "PAUSED" ? "Pausado" : "Apagado"}</span>`} ${esc(a.tipo)} · ${esc(nomCamp(c))}`, izq: PV.html, der, wire: async (ov) => {
    PV.wire(ov);
    ov.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => panelLead(M, L.find((l) => l.id === b.dataset.l))));
    let doc = null; try { doc = (await api(`/doc/ficha/${a.id}`)).doc; } catch {}
    const F = { ...a.ficha_base, ...(doc?.datos || {}) }, box = ov.querySelector("#ficha");
    box.innerHTML = `${CAMPOS.map(([k2, t]) => `<div class="fl"><label for="f-${k2}">${t}</label><textarea id="f-${k2}" rows="${k2 === "guion" ? 6 : 2}">${esc(F[k2] || "")}</textarea></div>`).join("")}
      <div class="savebar"><button class="btn pri" id="gf" disabled>Guardado</button><span class="st" id="stf">${doc ? `Editada por ${esc(doc.por)} ${hace(doc.actualizado)}` : ""}</span></div>`;
    const gf = box.querySelector("#gf");
    box.querySelectorAll("textarea").forEach((t) => t.addEventListener("input", () => { gf.disabled = false; gf.textContent = "Guardar ficha"; }));
    gf.onclick = async () => {
      const datos = Object.fromEntries(CAMPOS.map(([k2]) => [k2, box.querySelector("#f-" + k2).value]));
      try { const r = await api(`/doc/ficha/${a.id}`, { method: "PUT", body: { datos, estado: "ok", titulo: a.nombre, version: doc?.version } }); if (r._status === 409) return aviso("Alguien la editó recién: cierra y vuelve a abrir.", true); doc = { ...(doc || {}), version: r.version, por: r.por, actualizado: r.actualizado }; box.querySelector("#stf").textContent = `Guardada por ${r.por} recién`; gf.disabled = true; gf.textContent = "Guardado"; aviso("Ficha guardada"); } catch (e) { aviso(e.message, true); }
    };
  } });
}
