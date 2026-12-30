// Informes a gerencia: semanal y mensual. Al crearse se congela la foto de los números (no cambia aunque Zoho cambie);
// la lectura y las decisiones las escribe una persona en cada slide. Estructura: cerebro 08-presentaciones.md.
import * as m from "./motor.js";
import { esc, icon, fecha, hace, $, $c, n, pct, x, aviso, modal, debounce } from "./ui.js";
import { abrirDeck } from "./v-presentar.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const nomPer = (tipo, desde, hasta) => tipo === "mes" ? `${MESES[+desde.slice(5, 7) - 1]} ${desde.slice(0, 4)}` : `semana ${m.semanaISO(desde).split("-S")[1]} · ${fecha(desde)} al ${fecha(hasta, true)}`;

// ── La foto del período ──
export function foto(M, costos, tipo, desde, hasta) {
  const f = { desde, hasta, campanas: null, servicio: "" };
  const largo = m.dias(desde, hasta) + 1, pd = tipo === "mes" ? (() => { const d = new Date(desde + "T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() - 1); const a = d.toISOString().slice(0, 10); return { desde: a, hasta: m.sumaDias(desde, -1) }; })() : { desde: m.sumaDias(desde, -7), hasta: m.sumaDias(desde, -1) };
  const A = m.actividad(M, f, costos), Ap = m.actividad(M, { ...f, ...pd }, costos), C = m.negocio(M, f, costos);
  const kp = (a) => ({ gasto: a.meta.gasto, costo: a.meta.costo, imp: a.meta.imp, alcance: a.meta.alcance, alcanceExacto: a.meta.alcanceExacto, ctr: a.meta.ctr, cpm: a.meta.cpm, leads: a.leadsCampana, leadsTodos: a.leadsTodos, reunProg: a.reunProg, reunHechas: a.reunHechas, nuevos: a.nuevos.length, nuevosCamp: a.nuevosCamp, ganados: a.ganados.length, ganadosCamp: a.ganadosCamp, venta: a.ventaGanada, ventaCamp: a.ventaGanadaCamp, perdidos: a.perdidos.length, cpl: a.leadsCampana ? a.meta.costo / a.leadsCampana : null, cReunion: a.reunHechas ? a.meta.costo / a.reunHechas : null });
  const camps = m.porCampana(M, f, costos).filter((r) => r.meta.gasto > 0 || r.leads).map((r) => ({ nombre: r.c.nombre.replace(/ \| Leads/, ""), gasto: r.meta.gasto, costo: r.meta.costo, leads: r.leads, cpl: r.cpl, reuniones: r.embudo.etapas[3].llegaron, cReunion: r.cTerminada, negocios: r.embudo.etapas[4].llegaron, ganados: r.ganados }));
  const ads = m.porAnuncio(M, f, costos).filter((r) => r.m.gasto > 0);
  const conCosto = ads.filter((r) => r.terminadas > 0).sort((a, b) => a.cTerminada - b.cTerminada);
  const sinReu = ads.filter((r) => !r.terminadas).sort((a, b) => b.m.gasto - a.m.gasto);
  const cr = (r) => ({ id: r.a.id, nombre: r.a.nombre, campana: r.campana?.nombre.replace(/ \| Leads/, ""), gasto: r.m.gasto, leads: r.leads, reuniones: r.terminadas, cReunion: r.cTerminada, ctr: r.m.ctr, img: r.a.img });
  const com = (P) => { const N = M.negocios; const en = (d) => d >= desde && d <= hasta; return { nuevos: N.filter((d) => d.pipeline === P && en(d.creado)).length, ganados: N.filter((d) => d.pipeline === P && d.grupo === "ganado" && en(d.etapa_desde || d.cierre || "")), perdidos: N.filter((d) => d.pipeline === P && d.grupo === "perdido" && en(d.etapa_desde || d.modificado || "")).length, abierto: N.filter((d) => d.pipeline === P && d.grupo === "abierto").reduce((s, d) => s + (d.monto || 0), 0), embudo: m.embudoComercial(N, P).etapas.map((e) => ({ t: e.t, hoy: e.hoyN, monto: e.hoyMonto })) }; };
  const S = { Spot: com("Spot"), Proyectos: com("Proyectos") };
  for (const k in S) S[k].ganados = S[k].ganados.map((d) => ({ nombre: d.nombre, monto: d.monto, campana: !!d.lead_ids.length }));
  const out = { tipo, desde, hasta, largo, creado: new Date().toISOString(), act: kp(A), prev: { ...kp(Ap), desde: pd.desde, hasta: pd.hasta }, camps,
    embudo: C.embudo.etapas.map((e) => ({ t: e.t, llegaron: e.llegaron, hoy: e.hoyN, side: !!e.side })), leadsCohorte: C.leads, madurez: C.madurez,
    mejores: conCosto.slice(0, 3).map(cr), sinReunion: sinReu.slice(0, 3).map(cr), com: S };
  if (tipo === "mes") {
    out.cohortes = Array.from({ length: 6 }, (_, k) => { const d = new Date(desde + "T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() - (5 - k)); const a = d.toISOString().slice(0, 8) + "01"; const b = m.sumaDias(new Date(Date.UTC(+a.slice(0, 4), +a.slice(5, 7), 1)).toISOString().slice(0, 10), -1);
      const r = m.negocio(M, { desde: a, hasta: b > hasta ? hasta : b, campanas: null, servicio: "" }, costos); return { mes: a.slice(0, 7), costo: r.meta.costo, leads: r.leads, reuniones: r.embudo.etapas[3].llegaron, negocios: r.embudo.etapas[4].llegaron, ganados: r.ganados, venta: r.venta, roas: r.roas, madurez: r.madurez }; }).filter((c) => c.costo || c.leads);
    const servs = [...new Set(M.campanas.map((c) => c.servicio).filter(Boolean))];
    out.servicios = servs.map((s) => { const r = m.negocio(M, { ...m.periodo("todo"), campanas: null, servicio: s }, costos); return { servicio: m.nombreServicio(M, s), costo: r.meta.costo, leads: r.leads, ganados: r.ganados, venta: r.venta, roas: r.roas, margen: r.margen, falta: r.faltaCosto.length > 0, ponderado: r.ponderado }; });
  }
  return out;
}

// ── Slides ──
const hd = (t, r) => `<div class="hdr"><img src="logo.svg" alt="Neisstech"><span>${esc(t)}</span><span class="r">${esc(r)}</span></div>`;
const foot = (t) => `<div class="foot"><span>Neisstech · Marketing</span><span>${esc(t)}</span></div>`;
const dl = (a, b, inv) => { if (a == null || b == null || !b) return ""; const d = (a - b) / Math.abs(b); if (Math.abs(d) < 0.005) return `<span class="d">= que el período anterior</span>`; const ok = inv ? d < 0 : d > 0; return `<span class="d ${ok ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${Math.round(Math.abs(d) * 100)} % vs. anterior</span>`; };
const notaH = (doc, k) => { const t = doc.datos.notas?.[k]; return t?.trim() ? `<div class="nota-h"><b>Lectura del equipo</b>${esc(t)}</div>` : ""; };
export const SLIDES_INF = (tipo) => [["portada", "Portada"], ["resumen", "Resumen ejecutivo"], ["campanas", "Campañas"], ["embudo", "Embudo de marketing"], ["comercial", "Comercial"], ["creativos", "Creativos"], ...(tipo === "mes" ? [["cohortes", "Cohortes"], ["servicios", "Por servicio"]] : []), ["decisiones", "Lectura y decisiones"]];
export function slidesInforme(doc) {
  const F = doc.datos.foto, a = F.act, p = F.prev, per = nomPer(F.tipo, F.desde, F.hasta), tt = F.tipo === "mes" ? "Informe mensual" : "Informe semanal";
  const S = {
    portada: `<div class="sl cover">${hd(tt, "")}<div class="ttl"><div class="k">${tt} · Marketing</div><h1>${esc(per[0].toUpperCase() + per.slice(1))}</h1><p>Del anuncio al negocio: inversión, leads, reuniones, negocios y ventas.</p></div>${foot(`Datos al ${fecha(F.creado.slice(0, 10), true)}`)}</div>`,
    resumen: `<div class="sl">${hd(tt, per)}<div class="bodyy"><h2 class="st">Resumen ejecutivo</h2><p class="lead">Lo que pasó en el período, venga de donde venga. Costo real = gasto Meta × 1,19.</p>
      <div class="kg"><div><span>Inversión real</span><b>${$c(a.costo)}</b>${dl(a.costo, p.costo, true)}</div><div><span>Leads de campañas</span><b>${n(a.leads)}</b>${dl(a.leads, p.leads)}<small>${$(a.cpl)} c/u</small></div><div><span>Reuniones hechas</span><b>${n(a.reunHechas)}</b>${dl(a.reunHechas, p.reunHechas)}<small>${$(a.cReunion)} c/u</small></div><div><span>Negocios nuevos en Zoho</span><b>${n(a.nuevos)}</b>${dl(a.nuevos, p.nuevos)}<small>${n(a.nuevosCamp)} de campañas</small></div></div>
      <div class="kg"><div class="hl"><span>Negocios ganados</span><b>${n(a.ganados)}</b><small>${n(a.ganadosCamp)} de campañas</small></div><div class="hl"><span>Venta ganada</span><b>${$c(a.venta)}</b><small>${$c(a.ventaCamp)} de campañas</small></div><div><span>Impresiones</span><b>${$c(a.imp).replace("$", "")}</b><small>CTR ${pct(a.ctr, 2)}</small></div><div><span>Alcance${a.alcanceExacto ? "" : " ≈"}</span><b>${$c(a.alcance).replace("$", "")}</b><small>personas</small></div></div></div>${notaH(doc, "resumen")}${foot(per)}</div>`,
    campanas: `<div class="sl">${hd(tt, per)}<div class="bodyy"><h2 class="st">Campañas</h2><p class="lead">Leads del período y lo que llegaron a ser hasta hoy.</p>
      <table><colgroup><col style="width:28%"></colgroup><thead><tr><th>Campaña</th><th>Inversión</th><th>Leads</th><th>CPL</th><th>Reuniones</th><th>Costo/reunión</th><th>Negocios</th><th>Ganados</th></tr></thead><tbody>${F.camps.map((c) => `<tr><td>${esc(c.nombre)}</td><td>${$(c.costo)}</td><td>${n(c.leads)}</td><td>${$(c.cpl)}</td><td>${n(c.reuniones)}</td><td>${$(c.cReunion)}</td><td>${n(c.negocios)}</td><td>${n(c.ganados)}</td></tr>`).join("") || `<tr><td colspan="8">Sin campañas con gasto en el período.</td></tr>`}</tbody></table></div>${notaH(doc, "campanas")}${foot(per)}</div>`,
    embudo: (() => { const B = Math.max(1, F.embudo[0]?.llegaron || 0); return `<div class="sl">${hd(tt, per)}<div class="bodyy"><h2 class="st">Embudo de marketing</h2><p class="lead">${n(F.leadsCohorte)} leads entraron en el período. Cuántos llegaron a cada etapa hasta hoy${F.madurez != null && F.madurez < m.MADUREZ_DIAS ? " (cohorte joven: todavía se está moviendo)" : ""}.</p>
      <div class="fun">${F.embudo.map((e, i) => { const w = (e.llegaron / B) * 100; return `<div class="r"><span>${esc(e.t === "En María" ? "Leads recibidos" : e.t)}</span><div class="b"><i style="width:${w}%"></i><span class="${w < 12 ? "out" : ""}" style="${w < 12 ? `left:calc(${w}% + 12px)` : ""}">${n(e.llegaron)}</span></div><div class="v">${i && !(e.side || e.t === "Remarketing") && F.embudo[i - 1].llegaron ? pct(e.llegaron / F.embudo[i - 1].llegaron, 0) : pct(e.llegaron / B, 0)}<small>${i && !(e.side || e.t === "Remarketing") ? "de la etapa anterior" : "del total"}</small></div></div>`; }).join("")}</div></div>${notaH(doc, "embudo")}${foot(per)}</div>`; })(),
    comercial: `<div class="sl">${hd(tt, per)}<div class="bodyy"><h2 class="st">Comercial</h2><p class="lead">Zoho, toda la empresa. Movimiento del período y embudo de hoy.</p>
      <div class="kg"><div><span>Spot · nuevos</span><b>${n(F.com.Spot.nuevos)}</b><small>${n(F.com.Spot.ganados.length)} cerrados · ${n(F.com.Spot.perdidos)} perdidos</small></div><div><span>Spot · pipeline abierto</span><b>${$c(F.com.Spot.abierto)}</b></div><div><span>Proyectos · nuevos</span><b>${n(F.com.Proyectos.nuevos)}</b><small>${n(F.com.Proyectos.ganados.length)} ganados · ${n(F.com.Proyectos.perdidos)} perdidos</small></div><div><span>Proyectos · pipeline abierto</span><b>${$c(F.com.Proyectos.abierto)}</b></div></div>
      <table><thead><tr><th>Ganados en el período</th><th>Pipeline</th><th>Origen</th><th>Monto</th></tr></thead><tbody>${[...F.com.Spot.ganados.map((g) => ({ ...g, p: "Spot" })), ...F.com.Proyectos.ganados.map((g) => ({ ...g, p: "Proyectos" }))].sort((a2, b) => (b.monto || 0) - (a2.monto || 0)).slice(0, 6).map((g) => `<tr><td>${esc(g.nombre)}</td><td>${g.p}</td><td>${g.campana ? "Campaña" : "Otro"}</td><td>${g.monto == null ? "sin monto" : $(g.monto)}</td></tr>`).join("") || `<tr><td colspan="4">Sin negocios ganados en el período.</td></tr>`}</tbody></table></div>${notaH(doc, "comercial")}${foot(per)}</div>`,
    creativos: `<div class="sl">${hd(tt, per)}<div class="bodyy"><h2 class="st">Creativos</h2><p class="lead">Los que consiguieron reuniones más baratas, y los que gastaron sin conseguir ninguna.</p>
      <table><colgroup><col style="width:34%"><col style="width:22%"></colgroup><thead><tr><th>Mejores (costo por reunión)</th><th>Campaña</th><th>Inversión</th><th>Leads</th><th>Reuniones</th><th>Costo/reunión</th></tr></thead><tbody>${F.mejores.map((c) => `<tr><td>${esc(c.nombre)}</td><td style="text-align:left">${esc(c.campana || "")}</td><td>${$(c.gasto * m.IVA)}</td><td>${n(c.leads)}</td><td>${n(c.reuniones)}</td><td>${$(c.cReunion)}</td></tr>`).join("") || `<tr><td colspan="6">Ningún creativo consiguió reuniones con leads del período.</td></tr>`}</tbody></table>
      ${F.sinReunion.length ? `<table><colgroup><col style="width:34%"><col style="width:22%"></colgroup><thead><tr><th>Sin reuniones</th><th>Campaña</th><th>Inversión</th><th>Leads</th><th>CTR</th><th></th></tr></thead><tbody>${F.sinReunion.map((c) => `<tr><td>${esc(c.nombre)}</td><td style="text-align:left">${esc(c.campana || "")}</td><td>${$(c.gasto * m.IVA)}</td><td>${n(c.leads)}</td><td>${pct(c.ctr, 2)}</td><td></td></tr>`).join("")}</tbody></table>` : ""}</div>${notaH(doc, "creativos")}${foot(per)}</div>`,
    cohortes: F.cohortes ? `<div class="sl">${hd(tt, per)}<div class="bodyy"><h2 class="st">Cohortes: los leads de cada mes, hasta hoy</h2><p class="lead">El ciclo B2B es largo: los meses recientes todavía no muestran todas sus ventas.</p>
      <table><thead><tr><th>Mes de entrada</th><th>Inversión</th><th>Leads</th><th>Reuniones</th><th>Negocios</th><th>Ganados</th><th>Venta</th><th>ROAS real</th></tr></thead><tbody>${F.cohortes.map((c) => `<tr><td>${MESES[+c.mes.slice(5) - 1]} ${c.mes.slice(0, 4)}${c.madurez != null && c.madurez < m.MADUREZ_DIAS ? " · joven" : ""}</td><td>${$c(c.costo)}</td><td>${n(c.leads)}</td><td>${n(c.reuniones)}</td><td>${n(c.negocios)}</td><td>${n(c.ganados)}</td><td>${$c(c.venta)}</td><td>${x(c.roas)}</td></tr>`).join("")}</tbody></table></div>${notaH(doc, "cohortes")}${foot(per)}</div>` : "",
    servicios: F.servicios ? `<div class="sl">${hd(tt, per)}<div class="bodyy"><h2 class="st">Por servicio (historial completo)</h2><p class="lead">Margen real = venta − costo del servicio − publicidad con IVA.</p>
      <table><thead><tr><th>Servicio</th><th>Publicidad</th><th>Leads</th><th>Ganados</th><th>Venta</th><th>ROAS real</th><th>Margen real</th><th>Pipeline pond.</th></tr></thead><tbody>${F.servicios.map((s) => `<tr><td>${esc(s.servicio)}</td><td>${$c(s.costo)}</td><td>${n(s.leads)}</td><td>${n(s.ganados)}</td><td>${$c(s.venta)}</td><td>${x(s.roas)}</td><td>${s.falta ? "falta costo" : $c(s.margen)}</td><td>${s.ponderado == null ? "—" : $c(s.ponderado)}</td></tr>`).join("")}</tbody></table></div>${notaH(doc, "servicios")}${foot(per)}</div>` : "",
    decisiones: `<div class="sl">${hd(tt, per)}<div class="bodyy"><h2 class="st">Lectura y decisiones</h2><p class="lead" style="white-space:pre-wrap;font-size:24px;margin-top:28px">${esc(doc.datos.notas?.decisiones || "La lectura y las decisiones las escribe el equipo de marketing.")}</p></div>${foot(per)}</div>`,
  };
  return SLIDES_INF(F.tipo).filter(([k]) => S[k]).map(([k]) => ({ k, html: S[k] }));
}

// ════════════════ LISTA ════════════════
export async function lista({ api, nav, M, S }) {
  const { docs } = await api("/docs?tipo=informe");
  const card = (d) => `<button class="pcard" data-id="${d.id}"><div style="display:flex;gap:8px;align-items:center"><span class="pill ${d.datos.foto.tipo === "mes" ? "blue" : ""}">${d.datos.foto.tipo === "mes" ? "Mensual" : "Semanal"}</span>${d.estado === "publicado" ? `<span class="pill ok">Compartido</span>` : `<span class="pill">Borrador</span>`}</div>
    <h3>${esc(d.titulo)}</h3><div class="meta"><span>Inversión ${$c(d.datos.foto.act.costo)}</span><span>·</span><span>${n(d.datos.foto.act.leads)} leads</span><span>·</span><span>${n(d.datos.foto.act.reunHechas)} reuniones</span></div><div class="meta"><span>${esc(d.por)} ${hace(d.actualizado)}</span></div></button>`;
  return { crumbs: `<b>Informes a gerencia</b>`, tools: "",
    html: `<div class="hero"><div><h1>Informes a gerencia</h1><div class="sub">Semanal y mensual. Los números se congelan al crear el informe; la lectura la escribe el equipo.</div></div><div class="acts"><button class="btn" id="nsem">${icon("mas", 16)} Semanal</button><button class="btn pri" id="nmes">${icon("mas", 16)} Mensual</button></div></div>
      ${docs.length ? `<div class="plist">${docs.sort((a, b) => b.datos.foto.desde.localeCompare(a.datos.foto.desde)).map(card).join("")}</div>` : `<div class="card"><div class="empty"><h3>Todavía no hay informes</h3><p>Crea el de la semana pasada o el del mes: el sistema arma los slides con todas las métricas y tú escribes la lectura.</p></div></div>`}`,
    wire: (el) => { el.querySelectorAll(".pcard").forEach((b) => (b.onclick = () => nav(`#/informe/${b.dataset.id}`))); el.querySelector("#nsem").onclick = () => nuevo("sem", { api, nav, M, S }); el.querySelector("#nmes").onclick = () => nuevo("mes", { api, nav, M, S }); } };
}
function nuevo(tipo, { api, nav, M, S }) {
  const hoy = m.hoyISO(), ops = [];
  if (tipo === "sem") for (let k = 0; k < 12; k++) { const a = m.sumaDias(m.lunesDe(hoy), -7 * k), b = m.sumaDias(a, 6); ops.push([`${a}_${b > hoy ? hoy : b}`, (k === 0 ? "Esta semana (en curso) · " : k === 1 ? "Semana pasada · " : "") + nomPer("sem", a, b)]); }
  else for (let k = 0; k < 6; k++) { const d = new Date(hoy.slice(0, 8) + "01T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() - k); const a = d.toISOString().slice(0, 10); const b = m.sumaDias(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10), -1); ops.push([`${a}_${b > hoy ? hoy : b}`, (k === 0 ? "Este mes (en curso) · " : "") + nomPer("mes", a, b)]); }
  const { el, cerrar } = modal(`<h2>Nuevo informe ${tipo === "mes" ? "mensual" : "semanal"}</h2><div class="fl"><label>Período</label><select id="per">${ops.map(([v, t], i) => `<option value="${v}" ${i === (tipo === "sem" ? 1 : 0) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div><p class="small muted">Se congela la foto de los números de hoy. Si después quieres actualizarla, usa el botón Recalcular números.</p><div class="acts"><button class="btn" data-cerrar>Cancelar</button><button class="btn pri" id="ok">Crear</button></div>`);
  el.querySelector("#ok").onclick = async () => { const [a, b] = el.querySelector("#per").value.split("_"); const F = foto(M, S.costos, tipo, a, b); const id = `i-${tipo}-${a}`;
    const tit = (tipo === "mes" ? "Informe mensual · " : "Informe semanal · ") + nomPer(tipo, a, b);
    try { const ex = (await api(`/doc/informe/${id}`)).doc; await api(`/doc/informe/${id}`, { method: "PUT", body: { datos: { foto: F, notas: ex?.datos?.notas || {} }, estado: ex?.estado || "borrador", titulo: tit, version: ex?.version } }); cerrar(); nav(`#/informe/${id}`); } catch (e) { aviso(e.message, true); } };
}

// ════════════════ EDITOR ════════════════
const VERS = {}; let cola = Promise.resolve(), pendiente = null, alVaciar = null;
export async function vaciarInforme() { if (pendiente) { clearTimeout(pendiente); pendiente = null; await alVaciar?.(); } await cola; }
export async function editor({ S, M, args, api, nav, render }) {
  const id = args[0]; const [{ doc }, { enlaces }] = await Promise.all([api(`/doc/informe/${id}`), api(`/enlaces?ref=${id}`)]);
  if (!doc) return { tools: "", html: `<div class="empty"><h3>Este informe no existe</h3><a class="btn" href="#/informes">Volver</a></div>` };
  await vaciarInforme();
  VERS[id] = Math.max(VERS[id] || 0, doc.version); doc.datos.notas ||= {};
  const lst = SLIDES_INF(doc.datos.foto.tipo);
  const html = `<div class="hero"><div><h1>${esc(doc.titulo)}</h1><div class="sub">${doc.estado === "publicado" ? `<span class="pill ok">Compartido</span>` : `<span class="pill">Borrador</span>`} Foto del ${fecha(doc.datos.foto.creado.slice(0, 10), true)} · <span id="gi">${esc(doc.por)} ${hace(doc.actualizado)}</span></div></div>
      <div class="acts"><button class="btn" id="recalc">Recalcular números</button><button class="btn" id="full">${icon("presentar", 16)} Presentar</button><button class="btn pri" id="comp">${icon("enlace", 16)} Compartir con gerencia</button><button class="btn ghost ic" id="del" title="Eliminar">${icon("basura", 16)}</button></div></div>
    <div class="editor" style="grid-template-columns:minmax(0,1fr) 340px"><div id="dkw" style="display:grid"></div>
      <div class="stack" style="gap:var(--s3)"><div class="nota yellow"><span>La lectura de cada slide la escribe una persona. El sistema no escribe análisis.</span></div>
        ${lst.filter(([k]) => k !== "portada").map(([k, t]) => `<div class="fl"><label for="n-${k}">${t}</label><textarea id="n-${k}" data-n="${k}" rows="${k === "decisiones" ? 6 : 3}" placeholder="${k === "decisiones" ? "Qué decidimos y por qué" : "Qué significa esto (opcional)"}">${esc(doc.datos.notas[k] || "")}</textarea></div>`).join("")}</div></div>`;
  const wire = (el) => {
    let deck = abrirDeck(slidesInforme(doc), { inline: el.querySelector("#dkw") }); deck.el.style.minHeight = "560px";
    const hacer = async (estado = doc.estado) => { try { const r = await api(`/doc/informe/${id}`, { method: "PUT", body: { datos: doc.datos, estado, titulo: doc.titulo, version: VERS[id] } }); if (r._status === 409) { VERS[id] = r.version; aviso("Otra persona lo editó: recargo.", true); return setTimeout(render, 1000); } VERS[id] = r.version; doc.estado = estado; const g = el.querySelector("#gi"); if (g) g.textContent = "guardado recién"; } catch (e) { aviso(e.message, true); } };
    const ahora = (estado) => { clearTimeout(pendiente); pendiente = null; alVaciar = null; return (cola = cola.then(() => hacer(estado))); };
    const guardar = () => { clearTimeout(pendiente); alVaciar = () => ahora(); pendiente = setTimeout(() => ahora(), 900); };
    el.querySelectorAll("[data-n]").forEach((t) => t.addEventListener("input", () => { doc.datos.notas[t.dataset.n] = t.value; const pos = deck.actual(); deck.el.remove(); deck = abrirDeck(slidesInforme(doc), { inline: el.querySelector("#dkw") }); deck.el.style.minHeight = "560px"; deck.ir(lst.findIndex(([k]) => k === t.dataset.n) >= 0 ? slidesInforme(doc).findIndex((s) => s.k === t.dataset.n) : pos); el.querySelector("#gi").textContent = "guardando…"; guardar(); }));
    el.querySelector("#full").onclick = () => abrirDeck(slidesInforme(doc));
    el.querySelector("#recalc").onclick = async () => { if (!confirm("¿Recalcular con los datos de hoy? Las notas se mantienen.")) return; doc.datos.foto = foto(M, S.costos, doc.datos.foto.tipo, doc.datos.foto.desde, doc.datos.foto.hasta); await ahora(); aviso("Números actualizados"); render(); };
    el.querySelector("#comp").onclick = async () => { let t = enlaces.find((e) => e.activo)?.token; if (!t) t = (await api("/enlaces", { method: "POST", body: { tipo: "informe", ref: id } })).token;
      if (doc.estado !== "publicado") await ahora("publicado");
      const url = `${location.origin}${location.pathname}#/p/${t}`;
      modal(`<h2>Enlace para gerencia</h2><p class="muted">Abre el informe sin clave, en modo presentación, con comentarios. Se puede revocar.</p><div class="fl"><input readonly value="${esc(url)}"></div><div class="acts">${enlaces.find((e) => e.activo) ? `<button class="btn ghost danger" id="rv">Revocar</button>` : ""}<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Abrir</a><button class="btn pri" id="cp">${icon("copiar", 16)} Copiar</button></div>`, { alCerrar: render }).el.querySelector("#cp").onclick = () => navigator.clipboard.writeText(url).then(() => aviso("Enlace copiado"));
      document.querySelector("#rv")?.addEventListener("click", async () => { await api(`/enlaces/${t}/revocar`, { method: "POST" }); aviso("Enlace revocado"); document.querySelector(".modal")?.remove(); render(); }); };
    el.querySelector("#del").onclick = async () => { if (!confirm("¿Eliminar este informe?")) return; await api(`/doc/informe/${id}`, { method: "DELETE" }); nav("#/informes"); };
  };
  return { crumbs: `<a href="#/informes">Informes</a><span>/</span><b>${esc(doc.titulo)}</b>`, tools: "", html, wire };
}
