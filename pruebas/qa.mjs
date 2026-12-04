// Puerta de interfaz: cada vista en Chrome headless a 1440, 1280 y 390 px, con datos reales.
// Revisa: cero errores de consola, cero scroll horizontal (scrollWidth ≤ ancho), y deja una captura por vista.
// Uso: CLAVE="$(security find-generic-password -s neisstech-campanas-clave -w)" node pruebas/qa.mjs <carpeta-capturas> [solo-ruta]
import { createRequire } from "node:module"; import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || "/Users/osito/Proyectos/postulador/node_modules/playwright-core");
const OUT = process.argv[2] || "/tmp/qa"; fs.mkdirSync(OUT, { recursive: true });
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const srv = spawn("python3", ["-m", "http.server", "4400", "--bind", "127.0.0.1"], { cwd: RAIZ, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 900));
const API = "https://neisstech-campanas-api.maxpino.workers.dev", H = { "Content-Type": "application/json", Origin: "http://localhost:4400" };
const { token } = await (await fetch(API + "/auth", { method: "POST", headers: H, body: JSON.stringify({ clave: process.env.CLAVE, nombre: "QA" }) })).json();
const datos = await (await fetch(API + "/datos", { headers: { ...H, Authorization: "Bearer " + token } })).json();
const camp = [...datos.campanas].sort((a, b) => b.desde.localeCompare(a.desde))[0].id;
// Un plan y un informe de prueba (se borran al final)
const pid = "pqa" + Date.now().toString(36);
const put = (r, b) => fetch(API + r, { method: "PUT", headers: { ...H, Authorization: "Bearer " + token }, body: JSON.stringify(b) });
await put(`/doc/plan/${pid}`, { estado: "borrador", titulo: "QA · plan de prueba", datos: { titulo: "QA · plan de prueba", servicio: "pintura", lanzamiento: "2027-01-10", objetivo: "Prueba de interfaz", contexto: "Texto de contexto.", piezas: [{ id: "a1", nombre: "V1 · prueba", formato: "video", medios: [], estrategia: "Estrategia", angulo: "Ángulo", cargo: "Jefe de bodega", area: "Operaciones", caption: "Caption", guion: "Escena 1", hooks: [{ id: "h1", texto: "Hook uno", notas: { dolor: 5, espec: 4, interr: 3, claro: 4, voz: 5 } }, { id: "h2", texto: "Hook dos", notas: { dolor: 3, espec: 3, interr: 3, claro: 3, voz: 3 } }, { id: "h3", texto: "Hook tres", notas: {} }], autor: {} }], tecnica: {}, revisiones: [] } });
const ad = datos.anuncios.find((a) => a.campana_id === camp && a.video) || datos.anuncios.find((a) => a.campana_id === camp);
const org = await (await fetch(API + "/org", { headers: { ...H, Authorization: "Bearer " + token } })).json();
const pubIg = org.pubs.find((p) => p.red === "instagram" && p.miniatura), pubYt = org.pubs.find((p) => p.red === "youtube");
const rutas = [`#/c/${camp}/afiche/${ad.id}`, `#/org/publicacion/${encodeURIComponent(pubIg.id)}`, `#/org/publicacion/${encodeURIComponent(pubYt.id)}`, "#/panorama", "#/embudos/marketing", "#/embudos/spot", "#/embudos/proyectos", "#/campanas", `#/c/${camp}/resumen`, `#/c/${camp}/creativos`, `#/c/${camp}/metricas`, `#/c/${camp}/leads`, "#c-120251612548330342-metricas", "#/leads", "#/origen", "#/reuniones", "#/remarketing", "#/planes", `#/plan/${pid}`, "#/informes", "#/costos", "#/definiciones", "#/org/resumen", "#/org/mensajes", "#/org/publicaciones", "#/org/analisis/crecimiento", "#/org/analisis/interaccion", "#/org/analisis/formatos", "#/org/analisis/horarios", "#/org/analisis/audiencia", "#/org/cuentas"].filter((r) => !process.argv[3] || r.includes(process.argv[3]));
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
let fallas = 0;
for (const w of [1440, 1280, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(([t]) => { localStorage.setItem("nt-mk-token", t); localStorage.setItem("nt-mk-nombre", "QA"); }, [token]);
  const pg = await ctx.newPage(); const errores = [];
  pg.on("console", (m) => m.type() === "error" && errores.push(m.text())); pg.on("pageerror", (e) => errores.push(e.message));
  for (const r of rutas) {
    errores.length = 0;
    await pg.goto("http://localhost:4400/index.html" + r, { waitUntil: "networkidle" });
    const fin = r.startsWith("#c-") ? "#/c/" : r; await pg.waitForFunction((h) => (document.querySelector("#content")?.dataset.ruta || "").startsWith(h), fin, { timeout: 15000 }).catch(() => errores.push("no terminó de pintar")); await pg.waitForTimeout(400);
    const res = await pg.evaluate(() => { const main = document.querySelector(".main"); const c = document.querySelector("#content"); const anchos = [document.documentElement.scrollWidth - innerWidth, main ? main.scrollWidth - main.clientWidth : 0];
      const desbordes = [...document.querySelectorAll("#content *")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth + 1 && !e.closest(".seg,.tabs,.piezas,.rcards .vals"); }).slice(0, 3).map((e) => e.className || e.tagName);
      return { sobra: Math.max(...anchos), desbordes, vacio: !c || c.innerText.trim().length < 20, err: c?.innerText.includes("No se pudo cargar") ? c.innerText.slice(0, 200) : "" }; });
    const nombre = `${w}-${r.replace(/[#/]+/g, "_").replace(/^_/, "")}.png`;
    await pg.screenshot({ path: path.join(OUT, nombre), fullPage: false });
    const ok = res.sobra <= 0 && !res.desbordes.length && !res.vacio && !res.err && !errores.length;
    if (!ok) fallas++;
    console.log(ok ? "✔" : "✘", w, r, ok ? "" : JSON.stringify({ ...res, errores: errores.slice(0, 3) }));
  }
  await ctx.close();
}
await browser.close(); srv.kill();
await fetch(API + `/doc/plan/${pid}`, { method: "DELETE", headers: { ...H, Authorization: "Bearer " + token } });
console.log(fallas ? `\n${fallas} falla(s)` : "\nTodo en orden"); process.exit(fallas ? 1 : 0);
