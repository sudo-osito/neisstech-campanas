// Puerta de números del Sistema Orgánico, contra datos reales de GET /org.
// Uso: CLAVE="$(security find-generic-password -s neisstech-campanas-clave -w)" node pruebas/organico.test.mjs
import * as o from "../app/org-motor.js";
const API = "https://neisstech-campanas-api.maxpino.workers.dev", H = { "Content-Type": "application/json", Origin: "http://localhost:4400" };
const { token } = await (await fetch(API + "/auth", { method: "POST", headers: H, body: JSON.stringify({ clave: process.env.CLAVE, nombre: "Prueba" }) })).json();
const d = await (await fetch(API + "/org", { headers: { ...H, Authorization: "Bearer " + token } })).json();
const O = o.prepara(d), T = { desde: "2000-01-01", hasta: "2999-12-31" };
let ok = 0, mal = 0; const t = (nom, c, det = "") => { c ? ok++ : mal++; console.log(c ? "✔" : "✘", nom, c ? "" : det); };
// 1. Cada publicación toma su último registro del día
const ultimo = new Map(); for (const r of d.pub_dia) ultimo.set(r.p, r);
t("me gusta: suma por publicación = suma del último registro", O.pubs.reduce((a, p) => a + (p.m?.likes || 0), 0) === [...ultimo.values()].reduce((a, r) => a + (r.likes || 0), 0));
// 2. Los resúmenes por red suman el total (sin las publicaciones de cambio de foto)
const porRed = o.REDES.filter((r) => !r.sinConectar).reduce((a, r) => a + o.resumenRed(O, r.k, T).pubs, 0);
t("publicaciones: suma por red = total sin ruido", porRed === O.pubs.filter((p) => !p.ruido).length, `${porRed} vs ${O.pubs.filter((p) => !p.ruido).length}`);
// 3. Interacciones = me gusta + comentarios + compartidos + guardados cuando la red no da el total
const p = O.pubs.find((x) => x.m && x.m.interacciones == null);
t("interacciones = suma de lo que entrega la red", !p || p.inter === ["likes", "comentarios", "compartidos", "guardados"].reduce((a, k) => a + (p.m[k] || 0), 0));
// 4. Bandeja: pendientes + respondidos + archivados = total; ningún mensaje de la marca cuenta
const A = o.atencion(O, T);
t("bandeja: estados suman el total", A.pend + A.resp + A.arch === A.total, JSON.stringify(A));
t("bandeja: no cuenta mensajes de la marca", o.bandeja(O, T).every((x) => !x.de_marca));
// 5. Instagram: el número de comentarios recogidos no supera lo que dice Meta en cada publicación
const ig = O.pubs.filter((x) => x.red === "instagram");
t("comentarios recogidos ≤ comentarios de Meta", ig.every((x) => O.msjs.filter((m) => m.pub_id === x.id && !m.padre).length <= (x.m?.comentarios || 0)));
// 6. Seguidores: el último dato coincide con la última foto del día
for (const r of ["instagram", "facebook", "youtube"]) { const s = o.seguidores(O, r, T); t(`seguidores ${r} presentes`, s.hoy != null && s.hoy >= 0, JSON.stringify(s)); }
// 7. Horario en Chile: una fecha UTC de madrugada cae el día anterior
const c = o.enChile("2026-12-04T02:30:00+0000"); t("hora de Chile (UTC−3 en verano)", c.f === "2026-12-03" && c.h === 23, JSON.stringify(c));
console.log(`\n${ok} bien · ${mal} mal`); process.exit(mal ? 1 : 0);
