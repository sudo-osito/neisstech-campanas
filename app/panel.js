// Barra lateral grande: se abre sobre la vista actual (Esc o clic afuera la cierra). Izquierda: la vista; derecha: los datos.
import { icon } from "./ui.js";
export function abrirPanel({ titulo, sub = "", izq, der, wire }) {
  const ov = document.createElement("div"); ov.className = "ov";
  ov.innerHTML = `<div class="pn pn2"><div class="pn-top"><div class="pn-t"><h2>${titulo}</h2>${sub ? `<div class="pn-sub">${sub}</div>` : ""}</div><div class="right"><button class="btn ic ghost" data-x aria-label="Cerrar">${icon("cerrar")}</button></div></div>
    <div class="pn-body"><div class="pn-izq">${izq}</div><div class="pn-der">${der}</div></div></div>`;
  document.body.append(ov);
  const cerrar = () => { ov.remove(); document.removeEventListener("keydown", k); };
  const k = (e) => { if (e.key === "Escape" && !e.target.closest("textarea,input,select")) cerrar(); };
  ov.addEventListener("mousedown", (e) => e.target === ov && cerrar()); ov.querySelector("[data-x]").onclick = cerrar; document.addEventListener("keydown", k);
  wire?.(ov, cerrar);
  return { el: ov, cerrar };
}
