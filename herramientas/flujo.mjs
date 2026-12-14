// Edita el gran flujo en vivo por el MCP de neisstech-marketing (mientras la sesión de Claude no vea las herramientas flujo_*).
//   node herramientas/flujo.mjs ver
//   node herramientas/flujo.mjs cambiar '[{"op":"nodo","id":"conv","t":"Conversa con María"}]' "nota"
// La clave se lee de la configuración local de Claude (~/.claude.json, servidor neisstech-marketing); nunca se guarda aquí.
import { readFileSync } from "node:fs"; import { homedir } from "node:os";
const buscar = (o) => { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k === "neisstech-marketing" && v?.headers) return v; const r = buscar(v); if (r) return r; } };
const srv = buscar(JSON.parse(readFileSync(homedir() + "/.claude.json", "utf8")));
const [cmd, arg, nota] = process.argv.slice(2);
const args = cmd === "ver" ? {} : cmd === "cambiar" ? { cambios: JSON.parse(arg), nota } : cmd === "reemplazar" ? { datos: JSON.parse(readFileSync(arg, "utf8")) } : null;
if (args && process.env.FLUJO) args.servicio = process.env.FLUJO; // otro flujo: FLUJO=reactivacion node herramientas/flujo.mjs …
if (!args) { console.log("Uso: ver | cambiar '<json>' [nota] | reemplazar archivo.json"); process.exit(1); }
const r = await fetch(srv.url, { method: "POST", headers: { "Content-Type": "application/json", ...srv.headers }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "flujo_" + cmd, arguments: args } }) });
console.log((await r.json()).result?.content?.[0]?.text);
