// Genera app/flujo-diagrama-layout.js (respaldo estático) con el mismo cálculo que usa el navegador (app/flujo-layout.js).
//   cd herramientas/diagrama && node layout.mjs
import { writeFileSync } from "node:fs";
import * as D from "../../app/flujo-diagrama-datos.js";
import { calcularLayout } from "../../app/flujo-layout.js";
const t = Date.now(), SAL = calcularLayout(D);
writeFileSync(new URL("../../app/flujo-diagrama-layout.js", import.meta.url),
  `// Generado por herramientas/diagrama/layout.mjs a partir de flujo-diagrama-datos.js. No editar a mano.\nexport const LAYOUT = ${JSON.stringify(SAL)};\n`);
console.log("total", SAL.W, "×", SAL.H, "· flechas", SAL.flechas.length, "· cruces", SAL.flechas.reduce((s, f) => s + f.saltos.length, 0), "·", Date.now() - t, "ms");
