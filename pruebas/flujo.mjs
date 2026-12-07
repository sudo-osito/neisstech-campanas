// Prueba de flujo completo: plan → subir creativo → zonas → presentación → enlace de gerencia (comentar + aprobar) → informe semanal.
// Todo lo que crea lo borra al final. Uso: CLAVE=… node pruebas/flujo.mjs <carpeta-capturas>
import { createRequire } from "node:module"; import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || "/Users/osito/Proyectos/postulador/node_modules/playwright-core");
const OUT = process.argv[2] || "/tmp/qa"; fs.mkdirSync(OUT, { recursive: true });
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const srv = spawn("python3", ["-m", "http.server", "4400", "--bind", "127.0.0.1"], { cwd: RAIZ, stdio: "ignore" }); await new Promise((r) => setTimeout(r, 900));
const API = "https://neisstech-campanas-api.maxpino.workers.dev", H = { "Content-Type": "application/json", Origin: "http://localhost:4400" };
const { token } = await (await fetch(API + "/auth", { method: "POST", headers: H, body: JSON.stringify({ clave: process.env.CLAVE, nombre: "QA" }) })).json();
const A = { ...H, Authorization: "Bearer " + token };
const pid = "pqa" + Date.now().toString(36);
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(([t]) => { localStorage.setItem("nt-mk-token", t); localStorage.setItem("nt-mk-nombre", "QA"); }, [token]);
const pg = await ctx.newPage(); const errores = []; pg.on("pageerror", (e) => errores.push(e.message)); pg.on("console", (m) => m.type() === "error" && errores.push(m.text()));
pg.on("dialog", (d) => d.accept(d.type() === "prompt" ? "QA Gerencia" : undefined));
const foto = (n) => pg.screenshot({ path: path.join(OUT, `flujo-${n}.png`) });
const paso = (t) => console.log("→", t);
try {
  // 1. Plan nuevo desde la interfaz
  await pg.goto("http://localhost:4400/index.html#/planes", { waitUntil: "networkidle" });
  await pg.click("#nuevo, #nuevo2"); await pg.fill('[name="t"]', "QA · Pintura | Leads | Ene 2027"); await pg.fill('[name="f"]', "2027-01-12"); await pg.fill('[name="o"]', "20 reuniones con jefes de bodega en enero");
  await pg.click("#np .btn.pri"); await pg.waitForSelector(".secc"); await pg.click('[data-tab="piezas"]'); await pg.waitForSelector("#addpz"); paso("plan creado");
  const id = (await pg.evaluate(() => location.hash)).split("/")[2];
  await pg.click("#addpz"); await pg.waitForSelector("#drop");
  // 2. Subir un creativo real (imagen de un anuncio ya publicado)
  await pg.setInputFiles("#file", path.join(RAIZ, "img/120251615809710342.jpg")); await pg.waitForSelector(".mitem .tn", { timeout: 60000 }); paso("creativo subido");
  await pg.selectOption("[data-ratio='0']", "9:16");
  const sub = async (k, sel) => { await pg.click(`[data-sub="${k}"]`); await pg.waitForSelector(sel); };   // la pieza va por sub-secciones (7-dic)
  await sub("narrativa", "#c-estrategia");
  for (const [k, v] of [["estrategia", "Mostrar el costo escondido del repintado."], ["angulo", "El repintado eterno."], ["cargo", "Jefe de bodega"], ["area", "Operaciones"]]) await pg.fill(`#c-${k}`, v);
  await sub("textos", "#c-guion"); await pg.fill('[data-ml="textos_principales|0"]', "Antes de otra mano, revisemos la causa.");
  for (const [k, v] of [["guion", "Escena 1: operario repintando.\nEscena 2: la línea se borra otra vez."]]) await pg.fill(`#c-${k}`, v);
  await sub("hooks", "[data-hooktxt]");
  const hooks = await pg.$$("[data-hooktxt]"); for (const [i, h] of hooks.entries()) await h.fill(["¿Cuántas veces vas a pintar la misma línea?", "Tu piso no necesita otra mano", "La secuela que nadie pidió"][i]);
  await pg.waitForTimeout(1600);
  for (const k of ["dolor", "espec", "interr", "claro", "voz"]) for (let h = 0; h < 3; h++) {   // cada nota guarda y repinta: se espera a que quede marcada antes de la siguiente
    const sel = `[data-nota$="|${k}|${5 - h}"]`; const b = await pg.$$(sel); await b[h]?.click();
    await pg.waitForFunction(([s, i]) => document.querySelectorAll(s)[i]?.classList.contains("on"), [sel, h], { timeout: 10000 }).catch(() => {}); }
  await pg.waitForTimeout(1500); await foto("1-editor"); paso("pieza completa");
  // 3. Zonas
  // 3. Vista por ubicación en la barra lateral: Instagram Reels, cambiar a Stories y a Facebook
  await sub("creativo", "#verzonas"); await pg.click("#verzonas"); await pg.waitForSelector(".pn2 .pv-vista .af-tel"); await pg.waitForTimeout(600); await foto("2-vista-ig");
  await pg.selectOption('.pn2 select[data-r="instagram"]', "ig-stories"); await pg.waitForTimeout(400); await foto("3-vista-ig-stories");
  await pg.selectOption('.pn2 select[data-r="facebook"]', "fb-feed"); await pg.waitForTimeout(400); await foto("4-vista-fb-feed");
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(300); paso("zonas");
  // 4. Presentación interna
  await pg.click("#ver"); await pg.waitForSelector(".deck .slide"); await pg.waitForTimeout(900); await foto("5-slide-portada");
  await pg.keyboard.press("ArrowRight"); await pg.waitForTimeout(500); await foto("6-slide-contexto"); await pg.keyboard.press("ArrowRight"); await pg.waitForTimeout(900); await foto("7-slide-pieza"); await pg.keyboard.press("ArrowRight"); await pg.waitForTimeout(400); await foto("8-slide-cierre");
  await pg.keyboard.press("Escape"); paso("presentación");
  // 5. Enviar a gerencia
  await pg.click("#enviar"); await pg.waitForSelector("#lk", { timeout: 15000 }); const url = await pg.inputValue("#lk"); await foto("9-enlace"); paso("enlace " + url.split("#")[1]);
  const pub = await ctx.newPage(); pub.on("pageerror", (e) => errores.push("pub: " + e.message)); pub.on("dialog", (d) => d.accept(d.type() === "prompt" ? (d.message().includes("nombre") ? "QA Gerencia" : "Se ve bien") : undefined));
  await pub.goto(url.replace(/^https?:\/\/[^/]+\/[^#]*/, "http://localhost:4400/index.html")); await pub.waitForSelector(".deck .slide"); await pub.waitForTimeout(900);
  await pub.screenshot({ path: path.join(OUT, "flujo-10-gerencia.png") });
  await pub.keyboard.press("ArrowRight"); await pub.keyboard.press("ArrowRight"); await pub.waitForTimeout(500); await pub.click("#vcom"); await pub.fill("#tc", "¿Podemos probar un hook con el costo en pesos?"); await pub.click("#env"); await pub.waitForTimeout(1500);
  await pub.screenshot({ path: path.join(OUT, "flujo-11-comentario.png") }); await pub.click(".pubside [data-x]"); await pub.click("#aprobar"); await pub.waitForTimeout(2000); await pub.screenshot({ path: path.join(OUT, "flujo-12-aprobado.png") }); paso("gerencia comentó y aprobó");
  // 6. De vuelta en el editor: revisión
  await pg.goto(`http://localhost:4400/index.html#/plan/${id}`); await pg.reload({ waitUntil: "networkidle" }); await pg.waitForSelector("[data-tab]"); await pg.click('[data-tab="revision"]'); await pg.waitForTimeout(1200); await foto("13-revision");
  const est = await (await fetch(`${API}/doc/plan/${id}`, { headers: A })).json(); console.log("estado del plan:", est.doc.estado, "· revisiones:", est.doc.datos.revisiones.length);
  // 7. Informe semanal (de la semana pasada). Si el equipo ya tiene el real, no se toca: se salta el paso.
  const { docs: infs } = await (await fetch(`${API}/docs?tipo=informe`, { headers: A })).json(); const lunesPasado = (() => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - 7); return d.toISOString().slice(0, 10); })();
  if (infs.some((x) => x.id === `i-sem-${lunesPasado}`)) { paso("informe semanal real ya existe: se salta"); await fetch(`${API}/doc/plan/${id}`, { method: "DELETE", headers: A }); paso("limpieza (plan " + id + ")"); throw null; }
  await pg.goto("http://localhost:4400/index.html#/informes"); await pg.waitForSelector("#nsem"); await pg.click("#nsem"); await pg.click("#ok"); await pg.waitForSelector(".deck .slide", { timeout: 20000 }); await pg.waitForTimeout(800);
  await pg.fill("#n-resumen", "Semana de prueba: la lectura la escribe una persona."); await pg.waitForTimeout(1500);
  const iid = (await pg.evaluate(() => location.hash)).split("/")[2]; await foto("14-informe");
  for (let k = 1; k < 7; k++) { await pg.keyboard.press("ArrowRight"); await pg.waitForTimeout(250); if (k === 1 || k === 3 || k === 4) await foto(`15-informe-slide${k}`); }
  // limpieza
  await fetch(`${API}/doc/plan/${id}`, { method: "DELETE", headers: A }); await fetch(`${API}/doc/informe/${iid}`, { method: "DELETE", headers: A }); paso("limpieza (plan " + id + ", informe " + iid + ")");
} catch (e) { if (e !== null) { console.log("✘", e.message); errores.push(e.message); await foto("error"); } }
await browser.close(); srv.kill();
console.log(errores.length ? "Errores: " + JSON.stringify(errores.slice(0, 5)) : "Flujo completo sin errores");
