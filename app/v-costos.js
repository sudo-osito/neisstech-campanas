// Dashboard · Costos: el costo directo de cada servicio (por unidad, por negocio o % de la venta) y el margen de cada venta ganada.
import * as m from "./motor.js";
import { esc, $, $c, n, kpi, aviso, hace, fecha } from "./ui.js";

const TIPOS = [["unidad", "Por unidad"], ["negocio", "Por negocio"], ["pct", "% de la venta"]];
const tipoDe = (c) => (c?.tipo === "monto" ? "negocio" : c?.tipo || "unidad");
const miles = (v) => (v === "" || v == null ? "" : new Intl.NumberFormat("es-CL").format(v));
const numero = (t) => { const s = String(t).replace(/\./g, "").replace(",", ".").replace(/[^\d.]/g, ""); return s === "" ? "" : +s; };
let borrador = null;
// Por qué un negocio ganado todavía no tiene costo: sin costo del servicio, sin unidades o sin monto en Zoho
function faltan(B, gan) {
  const r = { costo: 0, unidades: 0, monto: 0 };
  for (const d of gan) { if (m.costoServicio(B.servicios, d) != null) continue; const c = B.servicios[d.servicio]; if (!c || c.valor === "" || c.valor == null) r.costo++; else if (tipoDe(c) === "unidad" && m.unidadesDe(d) == null) r.unidades++; else r.monto++; }
  return [r.costo && `${r.costo} sin costo del servicio`, r.unidades && `${r.unidades} sin unidades`, r.monto && `${r.monto} sin monto en Zoho`].filter(Boolean).join(" · ");
}   // { servicios, unidades } mientras se edita

export function costos({ S, M, filtro, api, render }) {
  if (!borrador) borrador = { servicios: structuredClone(S.costos || {}) };
  const B = borrador, sucio = JSON.stringify(B.servicios) !== JSON.stringify(S.costos || {});
  const f = filtro(), r = m.negocio(M, f, B.servicios), gan = r.negocios.filter((d) => d.grupo === "ganado");

  // Servicios agrupados por familia (orden del catálogo del ARM) y alfabéticos dentro de cada una.
  const cat = S.datos.catalogo || [], enCat = new Set(cat.map((c) => c.codigo));
  const extra = [...new Set([...M.negocios.map((d) => d.servicio), ...M.campanas.map((c) => c.servicio)].filter((s) => s && !enCat.has(s)))];
  const filas = [{ codigo: "_defecto", nombre: "Cualquier servicio sin costo propio", familia: "Por defecto" }, ...cat.map((c) => ({ codigo: c.codigo, nombre: c.nombre, familia: c.familia || "Otros" })), ...extra.map((s) => ({ codigo: s, nombre: m.nombreServicio(M, s), familia: "Otros" }))];
  const familias = [...new Set(filas.map((x) => x.familia))].sort((a, b) => (b === "Por defecto") - (a === "Por defecto") || (a === "Otros") - (b === "Otros") || a.localeCompare(b, "es"));
  const fila = (x) => {
    const c = B.servicios[x.codigo] || {}, t = tipoDe(c);
    return `<div class="cst" data-s="${x.codigo}"><span class="cn">${esc(x.nombre)}</span>
      <div class="seg sm">${TIPOS.map(([k, tt]) => `<button data-tipo="${k}" class="${t === k ? "on" : ""}">${tt}</button>`).join("")}</div>
      <label class="cv">${t === "pct" ? "" : "<i>$</i>"}<input inputmode="decimal" data-valor value="${esc(t === "pct" ? (c.valor ?? "") : miles(c.valor))}" placeholder="—" aria-label="Costo de ${esc(x.nombre)}">${t === "pct" ? "<i>%</i>" : `<i>${t === "unidad" ? "c/u" : "fijo"}</i>`}</label></div>`;
  };
  const html = `<div class="hero"><div><h1>Costos</h1><div class="sub">Costo directo de cada servicio (material, instalación, importación). Con él se calcula el margen real.</div></div>
      <div class="acts">${sucio ? `<button class="btn ghost" id="desc">Descartar</button>` : ""}<button class="btn pri" id="gc" ${sucio ? "" : "disabled"}>${sucio ? "Guardar cambios" : "Guardado"}</button></div></div>
    <div class="kpis k4">${kpi("Venta ganada", $c(r.venta), `<a href="#/ventas">${n(gan.length)} venta(s) de campañas</a>`)}${kpi("Costo de los servicios", $c(r.costoServ), r.faltaCosto.length ? `<span class="warn">⚠ incompleto</span> · ${faltan(B, gan)}` : "")}${kpi("Publicidad", $c(r.meta.costo), "con IVA")}${kpi("Margen real", $c(r.margen), "venta − servicios − publicidad" + (r.faltaCosto.length ? `<br><span class="warn" title="Se calculó sin descontar el costo que falta">⚠ falta cargar costos</span>` : ""), "big")}</div>
    <div class="grid-cost">
      <div class="card"><div class="cardhead"><h3>Costo por servicio</h3><span class="hint">${S.costosDoc ? `editado por ${esc(S.costosDoc.por)} ${hace(S.costosDoc.actualizado)}` : "sin costos guardados"}</span></div>
        <div class="cfams">${familias.map((fa) => `<div class="cfam-b"><div class="cfam">${esc(fa)}</div>${filas.filter((x) => x.familia === fa).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map(fila).join("")}</div>`).join("")}</div></div>
    </div>`;
  return { html, crumbs: "<b>Costos</b>", filtro: { servicio: false }, wire: (el) => {
    el.querySelectorAll(".cst").forEach((row) => {
      const s = row.dataset.s;
      row.querySelectorAll("[data-tipo]").forEach((b) => (b.onclick = () => { B.servicios[s] = { ...(B.servicios[s] || {}), tipo: b.dataset.tipo }; if (B.servicios[s].valor == null) B.servicios[s].valor = ""; render(); }));
      const inp = row.querySelector("[data-valor]");
      inp.addEventListener("input", () => { const v = numero(inp.value), t = tipoDe(B.servicios[s]); if (t !== "pct" && v !== "") inp.value = miles(v); });
      inp.addEventListener("change", () => { const v = numero(inp.value); if (v === "") delete B.servicios[s]; else B.servicios[s] = { tipo: tipoDe(B.servicios[s]), valor: v }; render(); });
    });
    el.querySelector("#desc")?.addEventListener("click", () => { borrador = null; render(); });
    el.querySelector("#gc").onclick = async () => {
      const servicios = Object.fromEntries(Object.entries(B.servicios).filter(([, c]) => c.valor !== "" && c.valor != null));
      try {
        const rr = await api("/doc/costos/servicios", { method: "PUT", body: { datos: { servicios, unidades: S.costosDoc?.datos?.unidades || {} }, estado: "ok", titulo: "Costos por servicio", version: S.costosDoc?.version } });
        if (rr._status === 409) return aviso("Alguien los editó recién: recarga la página.", true);
        S.costos = servicios; M.costos = servicios; S.costosDoc = { ...(S.costosDoc || {}), version: rr.version, por: rr.por, actualizado: rr.actualizado, datos: { servicios, unidades: S.costosDoc?.datos?.unidades || {} } };
        borrador = null; aviso("Costos guardados"); render();
      } catch (e) { aviso(e.message, true); }
    };
  } };
}
