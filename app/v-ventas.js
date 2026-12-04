// Dashboard · Ventas: los negocios ganados de Zoho con lo que el equipo corrige aquí (monto y unidades) y los que
// se archivan porque no son reales. Todo vive solo en este sistema (doc config/ventas): Zoho no se toca.
// Un negocio archivado se ignora en todas las métricas y se puede reactivar en cualquier momento.
import * as m from "./motor.js";
import { esc, $c, n, fecha, kpi, aviso, icon } from "./ui.js";

const V = { tab: "campanas" };
const num = (t) => { const s = String(t).replace(/\./g, "").replace(",", ".").replace(/[^\d.]/g, ""); return s === "" ? null : +s; };
const miles = (v) => (v == null || v === "" ? "" : new Intl.NumberFormat("es-CL").format(v));

export function ventas({ S, M, api, render }) {
  const deCampana = new Set(M.leads.filter((l) => l.de_campana).map((l) => l.id));
  const esCamp = (d) => (d.lead_ids || []).some((id) => deCampana.has(id));
  const todos = M.negociosTodos || M.negocios;
  const ganados = todos.filter((d) => d.grupo === "ganado");
  const fechaDe = (d) => d.cierre || d.etapa_desde || d.creado || "";
  const L = { campanas: ganados.filter((d) => !d.archivado && esCamp(d)), todas: ganados.filter((d) => !d.archivado), archivadas: todos.filter((d) => d.archivado) }[V.tab].sort((a, b) => fechaDe(b).localeCompare(fechaDe(a)));
  const activos = ganados.filter((d) => !d.archivado && esCamp(d));
  const venta = activos.reduce((s, d) => s + (d.monto || 0), 0), corregidos = activos.filter((d) => d.monto_editado).length;
  const camps = [...M.campanas].sort((a, b) => (b.desde || "").localeCompare(a.desde || ""));
  const rotulo = (l) => `${l.nombre}${l.empresa ? " · " + l.empresa : ""} · ${fecha(l.creado)}`;
  const leads = [...M.leads].sort((a, b) => (b.creado || "").localeCompare(a.creado || ""));
  const porRotulo = new Map(leads.map((l) => [rotulo(l), String(l.id)]));
  const leadDe = (d) => leads.find((l) => (l.negocio_ids || []).includes(d.id));
  const fila = (d) => {
    const co = m.costoDe(S.costos, d), c = co.v, l = leadDe(d);
    return `<div class="vg ${d.archivado ? "arch" : ""}" data-n="${d.id}"><div class="vt"><b title="${esc(d.nombre)}">${esc(d.nombre)}</b><span>${esc(d.cuenta || "")} · ${esc(m.nombreServicio(M, d.servicio))} · ${fecha(fechaDe(d), true)}${esCamp(d) ? "" : " · fuera de campañas"}</span></div>
      <div class="vn"><span>Monto</span><label class="vin"><i>$</i><input inputmode="numeric" data-k="monto" value="${d.monto_editado ? miles(d.monto) : ""}" placeholder="${d.monto_zoho == null ? "sin monto" : miles(d.monto_zoho)}" ${d.archivado ? "disabled" : ""}></label>${d.monto_editado ? `<small title="Monto en Zoho">Zoho ${d.monto_zoho == null ? "sin monto" : $c(d.monto_zoho)}</small>` : ""}</div>
      <div class="vn"><span>Unidades</span><input class="vu" inputmode="numeric" data-k="unidades" value="${d.unidades_manual ?? ""}" placeholder="${d.unidades == null ? "—" : n(d.unidades)}" ${d.archivado ? "disabled" : ""}></div>
      <div class="vn"><span>Costo</span><label class="vin"><i>$</i><input inputmode="numeric" data-k="costo" value="${d.costo_manual == null ? "" : miles(d.costo_manual)}" placeholder="${c == null ? "falta " + co.falta : miles(Math.round(c))}" ${d.archivado ? "disabled" : ""}></label><small>${d.archivado || c == null ? "" : esc(co.fuente)}</small></div>
      <div class="vn"><span>Margen</span><b>${d.archivado || c == null || d.monto == null ? "—" : $c(d.monto - c)}</b>${c != null && d.monto ? `<small>${Math.round(((d.monto - c) / d.monto) * 100)} %</small>` : ""}</div>
      <button class="btn sm ${d.archivado ? "" : "ghost"}" data-arch title="${d.archivado ? "Vuelve a contar en las métricas" : "Deja de contar en las métricas. Zoho no se toca."}">${d.archivado ? "Reactivar" : icon("archivar", 15) + " Archivar"}</button>
      <div class="vo"><select class="ctl sm" data-camp aria-label="Campaña" ${d.archivado ? "disabled" : ""}><option value="">Sin campaña</option>${camps.map((x) => `<option value="${x.id}" ${l?.campana_id === x.id && l.de_campana ? "selected" : ""}>${esc(x.nombre.replace(/ \| Leads/, ""))}</option>`).join("")}</select>
        <input class="ctl sm" data-lead list="dl-leads" placeholder="Buscar el lead de origen" value="${l ? esc(rotulo(l)) : ""}" ${d.archivado ? "disabled" : ""} aria-label="Lead de origen">${d.origen_manual ? `<button class="lnk" data-auto>Volver al cruce automático</button>` : ""}</div></div>`;
  };
  const html = `<div class="hero"><div><h1>Ventas</h1><div class="sub">Negocios ganados en Zoho. Lo que se corrige o archiva aquí queda solo en este sistema.</div></div></div>
    <div class="kpis k4">${kpi("Ventas de campañas", n(activos.length))}${kpi("Monto", $c(venta))}${kpi("Con monto corregido", n(corregidos))}${kpi("Archivadas", n(todos.filter((d) => d.archivado).length), "no cuentan en las métricas")}</div>
    <div class="card"><div class="cardhead"><div class="seg">${[["campanas", "De campañas", ganados.filter((d) => !d.archivado && esCamp(d)).length], ["todas", "Todas las ganadas", ganados.filter((d) => !d.archivado).length], ["archivadas", "Archivadas", todos.filter((d) => d.archivado).length]].map(([k, t, c]) => `<button data-tab="${k}" class="${V.tab === k ? "on" : ""}">${t} · ${c}</button>`).join("")}</div></div>
      <datalist id="dl-leads">${leads.map((l) => `<option value="${esc(rotulo(l))}"></option>`).join("")}</datalist>
      ${L.length ? L.map(fila).join("") : `<div class="empty">${V.tab === "archivadas" ? "No hay ventas archivadas." : "Sin ventas ganadas."}</div>`}</div>`;
  return { html, crumbs: "<b>Ventas</b>", tools: "", wire: (el) => {
    el.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { V.tab = b.dataset.tab; render(); }));
    const guardar = async (id, cambio) => {
      const doc = S.ventasDoc, neg = structuredClone(doc?.datos?.negocios || {});
      neg[id] = { ...(neg[id] || {}), ...cambio, por: S.nombre, en: new Date().toISOString() };
      for (const k of Object.keys(neg[id])) if (neg[id][k] === null || neg[id][k] === "") delete neg[id][k];
      try {
        const r = await api("/doc/config/ventas", { method: "PUT", body: { datos: { negocios: neg }, estado: "ok", titulo: "Ajustes de ventas", version: doc?.version } });
        if (r._status === 409) { const v = await api("/doc/config/ventas"); S.ventasDoc = v.doc; aviso("Alguien la editó recién: vuelve a intentarlo.", true); }
        else S.ventasDoc = { ...(doc || {}), version: r.version, datos: { negocios: neg } };
        M.ajustes = S.ventasDoc?.datos?.negocios || {}; m.aplicaAjustes(M, M.ajustes, S.costosDoc?.datos?.unidades); render();
      } catch (e) { aviso(e.message, true); }
    };
    el.querySelectorAll(".vg").forEach((row) => {
      const id = row.dataset.n;
      row.querySelector('[data-k="monto"]').addEventListener("input", (e) => { const v = num(e.target.value); if (v != null) e.target.value = miles(v); });
      row.querySelector('[data-k="costo"]').addEventListener("input", (e) => { const v = num(e.target.value); if (v != null) e.target.value = miles(v); });
      row.querySelectorAll("[data-k]").forEach((i) => i.addEventListener("change", () => guardar(id, { [i.dataset.k]: num(i.value) })));
      const sc = row.querySelector("[data-camp]"), il = row.querySelector("[data-lead]");
      const origen = () => {
        const lead = porRotulo.get(il.value);
        if (!lead) { if (il.value) aviso("Elige un lead de la lista", true); else if (sc.value) aviso("Falta elegir el lead: la venta cuenta en la campaña a través de su lead", true); return; }
        const l = M.leads.find((x) => String(x.id) === lead);
        guardar(id, { lead_id: lead, campana_id: sc.value || (l.de_campana ? l.campana_id : null) }); aviso("Origen guardado");
      };
      sc.addEventListener("change", origen); il.addEventListener("change", origen);
      row.querySelector("[data-auto]")?.addEventListener("click", () => guardar(id, { lead_id: null, campana_id: null }));
      row.querySelector("[data-arch]").onclick = () => { const arch = !row.classList.contains("arch"); guardar(id, { archivado: arch || null }); aviso(arch ? "Archivada: ya no cuenta en las métricas" : "Reactivada"); };
    });
  } };
}
