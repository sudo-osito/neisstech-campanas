// Puerta de números: el motor tiene que cuadrar con lo que entregan Meta, el ARM y Zoho (datos reales vía la API).
// Uso: CLAVE="$(security find-generic-password -s neisstech-campanas-clave -w)" node pruebas/motor.test.mjs
import * as m from "../app/motor.js";
const API = "https://neisstech-campanas-api.maxpino.workers.dev", H = { "Content-Type": "application/json", Origin: "https://sudo-osito.github.io" };
const { token } = await (await fetch(API + "/auth", { method: "POST", headers: H, body: JSON.stringify({ clave: process.env.CLAVE, nombre: "Pruebas" }) })).json();
const d = await (await fetch(API + "/datos", { headers: { ...H, Authorization: "Bearer " + token } })).json();
const M = m.prepara(d); let fallas = 0;
const ok = (c, t) => { console.log(c ? "✔" : "✘", t); if (!c) fallas++; };
const T = { ...m.periodo("todo"), campanas: null, servicio: "" };
const mt = m.meta(M, T);
ok(Math.abs(mt.gasto - d.metricas.reduce((s, x) => s + x.g, 0)) < 1, `gasto total = suma diaria (${Math.round(mt.gasto)})`);
ok(mt.leadsMeta === d.metricas.reduce((s, x) => s + x.l, 0), `leads Meta ${mt.leadsMeta}`);
const pc = m.porCampana(M, T, {}); ok(Math.abs(pc.reduce((s, x) => s + x.meta.gasto, 0) - mt.gasto) < 1, "Σ campañas = total");
const pa = m.porAnuncio(M, T, {}); ok(Math.abs(pa.reduce((s, x) => s + x.m.gasto, 0) - mt.gasto) < 1, "Σ anuncios = total");
const N = m.negocio(M, T, {});
ok(N.leads === d.leads.filter((l) => l.de_campana && l.campana_id).length, `leads de campaña ${N.leads}`);
const E = N.embudo.etapas;
ok(E.every((e, i) => i === 0 || e.side || e.llegaron <= E[i - 1].llegaron), "embudo monótono: " + E.map((e) => e.llegaron).join(" → "));
for (const p of ["Spot", "Proyectos"]) { const c = m.embudoComercial(d.negocios, p); ok(c.etapas.reduce((s, e) => s + e.hoyN, 0) + c.perdidos.n + c.otras.reduce((s, o) => s + o.n, 0) === c.total, `${p}: etapas + perdidos + otras = ${c.total}`); }
// Reuniones (4-dic): todas entran con el período abierto, sin repetidas, y los grupos suman el total
const R = m.reunionesDe(M, T);
ok(R.length === d.reuniones.length, `reuniones: todas en el período abierto (${R.length})`);
ok(new Set(d.reuniones.map((r) => r.id)).size === d.reuniones.length && !d.reuniones.some((r) => r.origen === "nexor" && d.reuniones.some((x) => x.id === "arm_n:" + r.id.slice(3))), "reuniones: sin duplicados Nexor/ARM");
ok(m.agrupaReuniones(M, R, (r) => r.anfitrion).reduce((s, g) => s + g.total, 0) === R.length, "reuniones: Σ anfitriones = total");
for (const dim of Object.keys(m.ORIGENES)) ok(m.porOrigen(M, T, dim).reduce((s, x) => s + x.leads, 0) === m.leadsDe(M, T, { soloCampana: false }).length, `origen por ${dim}: Σ = total de leads`);
// Costos (5-dic): por unidad usa las unidades de la cotización, y las escritas a mano las pisan
const nu = { servicio: "safetygate", monto: 5e6, unidades: 10 };
ok(m.costoServicio({ safetygate: { tipo: "unidad", valor: 200000 } }, nu) === 2e6, "costo por unidad: 10 × $200.000");
ok(m.costoServicio({ safetygate: { tipo: "unidad", valor: 200000 } }, { ...nu, unidades_manual: 4 }) === 8e5, "costo por unidad: unidades a mano pisan las de Zoho");
ok(m.costoServicio({ safetygate: { tipo: "unidad", valor: 200000 } }, { ...nu, unidades: null }) === null, "costo por unidad sin unidades: falta dato, no cero");
ok(d.negocios.some((n) => n.unidades != null), `unidades desde Zoho en ${d.negocios.filter((n) => n.unidades != null).length} negocios`);
// Costo por venta (5-dic): a mano > por unidad > productos de Zoho > % del servicio
const base = { servicio: "x", monto: 1000000, lineas: [{ costo_u: 100000, cantidad: 2, total: 400000 }] };
ok(m.costoServicio({ x: { tipo: "pct", valor: 50 } }, base) === 500000, "costo: productos Zoho + % sobre lo que no cubren (200 mil + 300 mil)");
ok(m.costoServicio({ x: { tipo: "pct", valor: 50 } }, { ...base, costo_manual: 123 }) === 123, "costo: lo escrito a mano manda");
ok(m.costoServicio({}, base) === null && m.costoServicio({}, { ...base, monto: 400000 }) === 200000, "costo: sin % solo si Zoho cubre toda la venta");
// Origen asignado a mano y reversible
const M2 = m.prepara(structuredClone(d)), gx = M2.negocios.find((n) => n.grupo === "ganado" && !n.lead_ids.length), lx = M2.leads.find((l) => !l.de_campana), cx = M2.campanas[0].id;
const antes = m.negocio(M2, { ...T, campanas: new Set([cx]) }, {}).ganados;
m.aplicaAjustes(M2, { [gx.id]: { lead_id: String(lx.id), campana_id: cx } }); ok(m.negocio(M2, { ...T, campanas: new Set([cx]) }, {}).ganados === antes + 1, "origen a mano: la venta cuenta en la campaña");
m.aplicaAjustes(M2, {}); ok(m.negocio(M2, { ...T, campanas: new Set([cx]) }, {}).ganados === antes, "origen a mano: al quitarlo vuelve todo");
// ROAS real (5-dic): descuenta el costo de lo vendido; los costos salen solos de M.costos; costo por defecto
const V3 = (await (await fetch(API + "/doc/config/ventas", { headers: { ...H, Authorization: "Bearer " + token } })).json()).doc?.datos?.negocios || {};
const M3 = m.prepara(structuredClone(d)); M3.costos = { _defecto: { tipo: "pct", valor: 50 } }; m.aplicaAjustes(M3, V3);
const R3 = m.negocio(M3, T);
// 15-dic: ventas ganadas sin monto en Zoho dejan el ROAS en "falta dato" (null), nunca en un número inventado
const sinMonto = R3.negocios.filter((x) => x.grupo === "ganado" && x.monto == null);
if (sinMonto.length) { console.log(`  (${sinMonto.length} venta(s) ganada(s) sin monto en Zoho: ${sinMonto.map((x) => x.nombre).join(", ")})`); ok(R3.roas === null && R3.faltaCosto.length > 0, "ROAS real queda sin calcular mientras falte el monto de una venta"); }
else ok(R3.roas != null && Math.abs(R3.roas - (R3.venta - R3.costoServ) / R3.meta.costo) < 1e-9 && R3.roasVenta > R3.roas, "ROAS real = (venta − costo) ÷ publicidad, menor que el de venta");
ok(m.porAnuncio(M3, T).every((a) => !a.ganados || a.roas != null || (a.faltaCosto && sinMonto.length)), "ROAS real por anuncio con costos automáticos (sin pasarlos; sin ROAS solo si falta un monto)");
ok(m.costoServicio({ _defecto: { tipo: "pct", valor: 50 } }, { servicio: "nuevo", monto: 100 }) === 50, "costo por defecto para servicios sin costo propio");
const gan = d.negocios.filter((n) => n.grupo === "ganado" && n.lead_ids.length);
const f = (x) => "$" + Math.round(x || 0).toLocaleString("es-CL");
console.log(`\nResumen: costo real ${f(N.meta.costo)} · leads ${N.leads} · reuniones hechas ${E[3].llegaron} · negocio ${E[4].llegaron} · ganados ${N.ganados} · venta ${f(N.venta)} · ROAS ${N.roas?.toFixed(2)} · CPA real ${f(N.cpaReal)}`);
console.log("Ganados de campaña:", gan.map((n) => `${n.nombre} ${f(n.monto)}`).join(" | "));
const S = m.actividad(M, { ...m.periodo("sem-1"), campanas: null, servicio: "" });
console.log("Semana pasada:", { gasto: Math.round(S.meta.gasto), leads: S.leadsCampana, reunHechas: S.reunHechas, nuevos: S.nuevos.length, ganados: S.ganados.length, alcanceExacto: S.meta.alcanceExacto, alcance: S.meta.alcance });
process.exit(fallas ? 1 : 0);
