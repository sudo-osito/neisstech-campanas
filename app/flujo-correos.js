// Plantilla de los correos de María (misma que herramientas/correos-hovmand.py), para dibujarlos en el flujo con los textos que Max edita
// desde el panel (10-dic, Max: "quiero poder modificar el texto de los correos también"). Contenido base: flujo-correos-datos.js.
import { CORREOS } from "./flujo-correos-datos.js";
export { CORREOS };
const IMG = "https://soluciones.neisstech.com", CDN = "https://www.neisstech.com/cdn/shop/t/34/assets/";
// Fotos que se pueden elegir para un correo (biblioteca aprobada de Hovmand en neisstech.com)
export const FOTOS_CORREO = [
  [CDN + "rmk-equipo-real.jpg?v=1", "El manipulador llevando un rollo en una planta en Chile (foto real)"],
  [CDN + "rmk-caso-real.jpg?v=2", "Planta de bebidas: el operador lleva el rollo con el equipo (foto real)"],
  [CDN + "rmk-caso-real-2.jpg?v=2", "El equipo junto a la máquina (foto real)"],
  [CDN + "rmk-split.jpg?v=2", "Antes y después: a mano y con el equipo"],
  [CDN + "rmk-antes-despues.jpg?v=2", "El mismo operador: a mano y con el equipo"],
  [CDN + "rmk-a-mano.jpg?v=2", "Operador levantando a mano"],
  [CDN + "rmk-puesto-vacio.jpg?v=2", "Un puesto vacío en la línea"],
  [CDN + "rmk-con-equipo.jpg?v=2", "El operador transporta la bobina con el equipo"],
  [CDN + "rmk-alimentos.jpg?v=2", "Planta de alimentos"],
  [CDN + "rmk-papel.jpg?v=2", "Planta de papel"],
  [IMG + "/correo/safetygate-1.jpg", "Safety Gate en un portón"],
];
const e = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// El cuerpo admite <b> y <br> (lo demás se escapa)
const rico = (s) => e(s).replace(/&lt;(\/?)(b|br)&gt;/g, "<$1$2>");
const F = "font-family:Arial,Helvetica,sans-serif";
export const claveCorreo = (url = "") => (url.split("/").pop() || "").replace(/\.html$/, "");
export function correoHTML(c) {
  const redes = [["linkedin", "https://www.linkedin.com/company/neisstech-spa"], ["youtube", "https://www.youtube.com/@neisstech"], ["instagram", "https://www.instagram.com/neisstech/"], ["facebook", "https://www.facebook.com/Neisstech.Chile/"]]
    .map(([r, u]) => `<a href="${u}" style="text-decoration:none"><img src="${IMG}/correo/red-${r}.png" width="24" height="24" alt="${r}" style="border:0;display:inline-block;margin-right:6px"></a>`).join("");
  const p = (c.cuerpo || []).map((x) => `<p style="margin:0 0 16px">${rico(x)}</p>`).join("");
  const f2 = c.foto2 ? `<tr><td style="padding:0 32px 22px"><img src="${e(c.foto2)}" width="536" alt="${e(c.foto2_alt)}" style="display:block;width:100%;height:auto;border-radius:12px;border:0"><p style="${F};font-size:12px;color:#888;margin:6px 0 0">${e(c.foto2_alt)}</p></td></tr>` : "";
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(c.asunto)}</title></head>
<body style="margin:0;padding:0;background:#eef1f5"><div style="display:none;max-height:0;overflow:hidden">${e(c.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f5"><tr><td align="center" style="padding:20px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td><img src="${IMG}/correo/cabecera.png" width="600" alt="Neisstech" style="display:block;width:100%;height:auto;border:0"></td></tr>
${c.foto ? `<tr><td><img src="${e(c.foto)}" width="600" alt="${e(c.foto_alt)}" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ""}
<tr><td style="padding:26px 32px 6px;${F};font-size:16px;line-height:25px;color:#1d1d1f">
<h1 style="${F};font-size:27px;line-height:32px;margin:0 0 16px;color:#0b1b33">${rico(c.titular)}</h1>${p}</td></tr>
${c.boton ? `<tr><td style="padding:4px 32px 24px"><a href="${e(c.url)}" style="display:inline-block;background:#056cf2;color:#ffffff;${F};font-size:16px;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:24px">${e(c.boton)}</a></td></tr>` : ""}
${f2}
<tr><td style="padding:0 32px 26px;${F};font-size:15px;line-height:23px;color:#1d1d1f"><p style="margin:0 0 2px;font-weight:bold">María</p><p style="margin:0;color:#667085">Equipo comercial · Neisstech</p>${c.pd ? `<p style="margin:18px 0 0;color:#475467">${rico(c.pd)}</p>` : ""}</td></tr>
<tr><td style="background:#0b1b33;padding:16px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="left" style="line-height:0">${redes}</td>
<td align="right" style="${F};font-size:12px;color:#9fb0c8">neisstech.com</td></tr></table></td></tr>
</table><p style="${F};font-size:11px;color:#98a2b3;margin:12px 0 0">Te escribimos porque consultaste por los manipuladores de carga en Neisstech.</p></td></tr></table></body></html>`;
}
