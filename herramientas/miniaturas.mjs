// Genera la miniatura (JPEG 480 px) de cada medio que aún no la tiene: baja el original, saca un cuadro con ffmpeg y la sube.
// Uso: CLAVE="$(security find-generic-password -s neisstech-campanas-clave -w)" node herramientas/miniaturas.mjs <carpeta-temporal>
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path";
const API = "https://neisstech-campanas-api.maxpino.workers.dev", H = { "Content-Type": "application/json", Origin: "https://sudo-osito.github.io" };
const { token } = await (await fetch(API + "/auth", { method: "POST", headers: H, body: JSON.stringify({ clave: process.env.CLAVE, nombre: "Miniaturas" }) })).json();
const dir = process.argv[2]; fs.mkdirSync(dir, { recursive: true });
const filas = JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "neisstech-marketing", "--remote", "--json", "--command", "SELECT clave, tipo FROM medios"], { cwd: new URL("../api", import.meta.url).pathname, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;
let hechas = 0, ya = 0, fallas = 0;
for (const { clave, tipo } of filas) {
  if ((await fetch(`${API}/m/${clave}/mini`, { method: "GET", headers: { Origin: H.Origin } })).ok) { ya++; continue; }
  try {
    const orig = path.join(dir, clave + (tipo.startsWith("video") ? ".mp4" : ".img")), sal = path.join(dir, clave + ".jpg");
    fs.writeFileSync(orig, Buffer.from(await (await fetch(`${API}/m/${clave}`, { headers: { Origin: H.Origin } })).arrayBuffer()));
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...(tipo.startsWith("video") ? ["-ss", "1"] : []), "-i", orig, "-frames:v", "1", "-vf", "scale='min(480,iw)':-2", "-q:v", "5", sal]);
    const r = await (await fetch(`${API}/medios/${clave}/mini`, { method: "POST", headers: { Origin: H.Origin, Authorization: "Bearer " + token, "Content-Type": "image/jpeg" }, body: fs.readFileSync(sal) })).json();
    if (r.error) throw new Error(r.error); hechas++; fs.rmSync(orig);
  } catch (e) { fallas++; console.log("✘", clave, e.message); }
}
console.log({ total: filas.length, hechas, ya, fallas });
