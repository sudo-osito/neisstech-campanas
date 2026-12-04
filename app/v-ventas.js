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
  const fila = (d) => {
    const c = m.costoServicio(S.costos, d), u = m.unidadesDe(d);
    return `<div class="vg ${d.archivado ? "arch" : ""}" data-n="${d.id}"><div class="vt"><b title="${esc(d.nombre)}">${esc(d.nombre)}</b><span>${esc(d.cuenta || "")} · ${esc(m.nombreServicio(M, d.servicio))} · ${fecha(fechaDe(d), true)}${esCamp(d) ? "" : " · fuera de campañas"}</span></div>
      <div class="vn"><span>Monto</span><label class="vin"><i>$</i><input inputmode="numeric" data-k="monto" value="${d.monto_editado ? miles(d.monto) : ""}" placeholder="${d.monto_zoho == null ? "sin monto" : miles(d.monto_zoho)}" ${d.archivado ? "disabled" : ""}></label>${d.monto_editado ? `<small title="Monto en Zoho">Zoho ${d.monto_zoho == null ? "sin monto" : $c(d.monto_zoho)}</small>` : ""}</div>
      <div class="vn"><span>Unidades</span><input class="vu" inputmode="numeric" data-k="unidades" value="${d.unidades_manual ?? ""}" placeholder="${d.unidades == null ? "—" : n(d.unidades)}" ${d.archivado ? "disabled" : ""}></div>
      <div class="vn"><span>Costo</span><b>${d.archivado ? "—" : c == null ? `<em class="falta">${d.monto == null ? "falta monto" : "falta costo"}</em>` : $c(c)}</b></div>
      <div class="vn"><span>Margen</span><b>${d.archivado || c == null || d.monto == null ? "—" : $c(d.monto - c)}</b></div>
      <button class="btn sm ${d.archivado ? "" : "ghost"}" data-arch title="${d.archivado ? "Vuelve a contar en las métricas" : "Deja de contar en las métricas. Zoho no se toca."}">${d.archivado ? "Reactivar" : icon("archivar", 15) + " Archivar"}</button></div>`;
  };
  const html = `<div class="hero"><div><h1>Ventas</h1><div class="sub">Negocios ganados en Zoho. Lo que se corrige o archiva aquí queda solo en este sistema.</div></div></div>
    <div class="kpis k4">${kpi("Ventas de campañas", n(activos.length))}${kpi("Monto", $c(venta))}${kpi("Con monto corregido", n(corregidos))}${kpi("Archivadas", n(todos.filter((d) => d.archivado).length), "no cuentan en las métricas")}</div>
    <div class="card"><div class="cardhead"><div class="seg">${[["campanas", "De campañas", ganados.filter((d) => !d.archivado && esCamp(d)).length], ["todas", "Todas las ganadas", ganados.filter((d) => !d.archivado).length], ["archivadas", "Archivadas", todos.filter((d) => d.archivado).length]].map(([k, t, c]) => `<button data-tab="${k}" class="${V.tab === k ? "on" : ""}">${t} · ${c}</button>`).join("")}</div></div>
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
      row.querySelectorAll("[data-k]").forEach((i) => i.addEventListener("change", () => guardar(id, { [i.dataset.k]: num(i.value) })));
      row.querySelector("[data-arch]").onclick = () => { const arch = !row.classList.contains("arch"); guardar(id, { archivado: arch || null }); aviso(arch ? "Archivada: ya no cuenta en las métricas" : "Reactivada"); };
    });
  } };
}
