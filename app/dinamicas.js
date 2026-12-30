// Ángulos, dinámicas principales y subdinámicas (catálogo oficial, 28-dic-2026) + el mapa de lo probado y lo que falta.
// 30-dic (Max): "un checklist cuadriculado con todos los ángulos, dinámicas principales y subdinámicas… las que hemos probado y las que
// no… deben traer sus métricas". Vale para todas las campañas: se arma solo con los anuncios que ya corrieron y los planes guardados.
import * as m from "./motor.js";
import { esc, icon, $, $c, n, fecha } from "./ui.js";

export const ANGULOS = ["Educación", "Entretención", "Inspiración"];
export const PRINCIPALES = [
  ["Mostrar", "Se ve el problema, el producto o el resultado.", [["problema-solucion", "Problema y solución", "Se muestra el dolor, después lo que lo resuelve y qué hacer ahora."], ["demostracion", "Demostración", "El producto funcionando ante el problema, con el resultado a la vista."], ["antes-despues", "Antes y después", "El mismo lugar antes y después, con el mismo encuadre."], ["lado-a-lado", "Comparación", "Dos opciones al mismo tiempo, y se ve cuál gana."], ["unboxing", "Unboxing", "Se abre la caja y se muestra todo lo que trae, pieza por pieza."], ["recorrido", "Recorrido", "Alguien te invita a pasar y te muestra por dentro, parada por parada."], ["detras-de-camaras", "Detrás de cámaras", "Cómo se hace lo que el cliente nunca ve: fabricar, instalar o preparar."]]],
  ["Enseñar", "La persona aprende algo que le sirve para decidir.", [["falso", "Mito o verdad", "Se dice la idea equivocada tal como la dice la gente, y se corrige con una prueba."], ["error-y-arreglo", "Error común", "Se ve el error, lo que provoca y la forma correcta."], ["pregunta-respuesta", "Pregunta y respuesta", "La duda de la persona y una respuesta corta."], ["lista", "Lista", "Se anuncia cuántas cosas son y se cumplen una por una."], ["camino", "Paso a paso", "Los pasos, desde el primero hasta el último."], ["experto-responde", "Experto responde", "Un experto contesta a cámara la duda real de un cliente."], ["estadistica", "Estadística", "Un solo número grande, con su fuente, que muestra el tamaño del problema."], ["quiz", "Quiz", "Una pregunta con opciones, un momento para pensar y la respuesta."], ["respuesta-comentario", "Respuesta a un comentario", "Se contesta un comentario real mostrando la prueba."]]],
  ["Dar confianza", "Alguien o algo comprobable lo respalda.", [["testimonio", "Testimonio", "Un cliente real lo cuenta con sus palabras."], ["resena", "Reseña", "Quien lo usó dice lo bueno, lo que no le gustó y para quién sirve."], ["caso-de-exito", "Caso de éxito", "Un cliente concreto: cómo estaba, qué se hizo y qué cambió."], ["cifras", "Resultados", "Cada cifra junto a lo que mide, sobre un trabajo real."], ["esceptico", "De escéptico a convencido", "Alguien dice por qué no creía, lo prueba y cambia de opinión."], ["cofundador", "Cofundador habla", "Quien fundó la empresa cuenta a cámara por qué la hizo o contesta algo difícil."]]],
  ["Entretener", "La persona se queda por la historia, el humor o la sorpresa.", [["historia", "Historia", "Alguien cuenta qué le pasó: qué quería, qué salió mal y cómo terminó."], ["un-dia", "Un día en la vida", "Se avanza por momentos en orden, de la llegada a la salida."], ["pov", "POV", "La cámara es quien mira y vive la situación."], ["sketch", "Sketch", "Una escena corta con personajes: pasa algo reconocible, se complica y remata."], ["meme", "Meme o parodia", "Una escena que la persona ya conoce, usada para decir lo de la marca."], ["entrevista-calle", "Entrevista en la calle", "La misma pregunta a desconocidos: sus respuestas dejan ver el problema."], ["reaccion", "Reacción", "Alguien lo ve por primera vez y su cara cuenta lo que pasa."], ["reto", "Reto", "Se pone a prueba, y uno espera ver si lo logra o falla."]]],
  ["Vender directo", "Le habla a quien ya quiere: qué trae y cuánto cuesta.", [["producto-precio", "Producto y precio", "El producto grande, qué trae y cuánto cuesta."], ["oferta", "Oferta", "Qué se lleva, cuánto cuesta, hasta cuándo y cómo se pide."], ["lanzamiento", "Lanzamiento", "Qué es nuevo, qué se puede hacer ahora y desde cuándo."]]],
];
export const DIN = new Map(PRINCIPALES.flatMap(([pr, , L]) => L.map(([id, nombre, mec]) => [id, { id, nombre, mec, principal: pr }])));
const norma = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const POR_NOMBRE = new Map([...DIN.values()].map((d) => [norma(d.nombre), d.id]));
const E = "Educación", T = "Entretención", I = "Inspiración";
// Lo que se hizo antes de tener el catálogo se clasificó por lo que muestra la pieza (30-dic). En lo nuevo manda lo elegido en el plan.
const ANUNCIOS = {
  "120250702694200342": [T, "meme"], "120250702410940342": [T, "meme"], "120250702850260342": [T, "meme"], "120250702736440342": [T, "meme"],
  "120251071532270342": [E, "problema-solucion"], "120251071322430342": [E, "demostracion"], "120251071950950342": [E, "demostracion"], "120251072249620342": [E, "oferta"], "120251071588880342": [E, "lado-a-lado"],
  "120251276209500342": [E, "problema-solucion"], "120251276430320342": [E, "lista"], "120251276486950342": [E, "lista"], "120251276550660342": [I, "antes-despues"], "120251072714170342": [T, "meme"], "120251072714190342": [T, "meme"],
  "120251615808980342": [I, "antes-despues"], "120251615809710342": [I, "antes-despues"], "120251612549270342": [I, "antes-despues"], "120251615811550342": [E, "lista"], "120251615809960342": [E, "problema-solucion"], "120251615810780342": [E, "problema-solucion"],
  "120251638836750342": [E, "problema-solucion"], "120251638835110342": [T, "lado-a-lado"], "120251638835430342": [E, "lado-a-lado"], "120251638835830342": [E, "lado-a-lado"], "120251638836490342": [T, "problema-solucion"], "120251638837380342": [E, "historia"],
  "120251930526310342": [T, "meme"], "120251930521190342": [E, "problema-solucion"], "120251930524240342": [I, "antes-despues"],
};
// Anuncios cuya pieza cambió en el plan después de correr: el gasto es del video antiguo, así que no toman la clase de la pieza nueva.
const OTRA_PIEZA = new Set(["120251930524240342"]);
const PIEZAS = {
  jfjrhv4s: [E, "problema-solucion"], mq3tag3l: [E, "cifras"], a57u1leo: [E, "lista"], b1bastian: [E, "cofundador"], ndv9ucsv: [E, "lista"],
  "4zfn0jq1": [I, "antes-despues"], "1wy26r75": [I, "antes-despues"], vrq46aeh: [E, "error-y-arreglo"], msjbq9bq: [E, "cifras"], l515egsq: [E, "problema-solucion"],
  "10751cz1": [E, "problema-solucion"], d2mpa1l6: [E, "lado-a-lado"], y7zu6r1r: [T, "problema-solucion"], tbyqyuqz: [E, "historia"], z96whknx: [T, "lado-a-lado"], lc64jt01: [E, "lado-a-lado"],
  hv28h2: [T, "demostracion"], hv28h3: [T, "demostracion"], hv28h5: [I, "lista"], hv28h6: [T, "problema-solucion"], hv28h7: [E, "demostracion"], hv28h8: [E, "estadistica"],
  rmr6: [T, "pov"], rmr7: [E, "cifras"], pt28p1: [E, "lista"], pt28p3: [T, "demostracion"], pt28p5: [T, "problema-solucion"], pt28p6: [T, "problema-solucion"], pt28p7: [E, "error-y-arreglo"],
  rcc4: [T, "lista"], rcc5: [E, "problema-solucion"], rcc7: [T, "pov"], viv1: [T, "demostracion"], viv6: [E, "problema-solucion"],
  sds4: [T, "meme"], sds5: [E, "demostracion"], sds6: [E, "problema-solucion"], sds7: [E, "problema-solucion"], ci28c1: [T, "demostracion"], ci28c4: [E, "producto-precio"],
  pff4: [E, "lista"], pff6: [I, "lado-a-lado"], pff7: [E, "problema-solucion"], ngg1: [E, "problema-solucion"], ngg5: [I, "historia"], ngg6: [E, "problema-solucion"], ngg7: [T, "problema-solucion"],
  tl28t2: [T, "problema-solucion"], tl28t4: [E, "problema-solucion"], tl28t5: [E, "producto-precio"],
};
const ang3 = (v) => ANGULOS.find((a) => norma(a) === norma(v)) || null;
const prefijo = (t) => POR_NOMBRE.get(norma(String(t || "").split(":")[0])) || null;
// [ángulo, subdinámica] de una pieza: lo elegido en el plan → lo que dice su nombre ("Lista: tres momentos") → la clasificación inicial
export function clasePieza(p) {
  const c = PIEZAS[p.id] || [];
  return { ang: ang3(p.angulo_tipo) || ang3(p.angulo) || c[0] || null, din: (DIN.has(p.dinamica) && p.dinamica) || prefijo(p.nombre) || c[1] || null };
}

// ── Datos del mapa ──
// Se guardan también en el plan (mapa_prev) al enviar a gerencia, porque ese enlace no recibe las métricas del sistema.
export function mapaDatos(M, planes = []) {
  const T0 = { ...m.periodo("todo"), campanas: null, servicio: "" }, A = m.porAnuncio(M, T0).filter((r) => r.m.costo > 0);
  const deAnuncio = new Map(), porNombre = new Map();
  for (const d of planes) for (const p of d.datos?.piezas || []) { for (const id of [p.anuncio_id, ...(p.anuncio_ids || [])]) if (id && !OTRA_PIEZA.has(String(id))) deAnuncio.set(String(id), p); if (d.datos.tecnica?.meta_campana_id) porNombre.set(d.datos.tecnica.meta_campana_id + "|" + norma(p.nombre), p); }
  const cplServ = new Map(), acum = {};
  for (const r of A) { const s = r.campana?.servicio || "", o = (acum[s] ||= { c: 0, l: 0 }); o.c += r.m.costo; o.l += r.leads; }
  for (const s in acum) if (acum[s].l) cplServ.set(s, acum[s].c / acum[s].l);
  const filas = A.map((r) => { const s = r.campana?.servicio || "", id = String(r.a.id), p = deAnuncio.get(id) || porNombre.get(r.a.campana_id + "|" + norma(r.a.nombre));
    const c = p ? clasePieza(p) : {}, f = ANUNCIOS[id] || [];
    return { id, nombre: r.a.nombre, camp: (r.campana?.nombre || "").replace(/\s*\|\s*Leads/i, "").replace(/\s*\|\s*/g, " · "), serv: s, servN: m.nombreServicio(M, s), ang: c.ang || f[0] || null, din: c.din || f[1] || prefijo(r.a.nombre),
      costo: Math.round(r.m.costo), leads: r.leads, reu: r.terminadas, neg: r.negocios, esp: cplServ.has(s) ? +(r.m.costo / cplServ.get(s)).toFixed(2) : 0 }; });
  const conDatos = new Set(filas.map((x) => x.id));
  const plan = planes.filter((d) => d.estado !== "descartado").flatMap((d) => (d.datos.piezas || []).filter((p) => ![p.anuncio_id, ...(p.anuncio_ids || [])].some((id) => conDatos.has(String(id)) && !OTRA_PIEZA.has(String(id))) && d.estado !== "campana")
    .map((p) => { const c = clasePieza(p); return { plan: d.id, pz: p.id, nombre: p.nombre || "", camp: String(d.titulo || "").replace(/\s*\|\s*/g, " · "), serv: d.datos.servicio || "", ang: c.ang, din: c.din }; })).filter((x) => x.din && x.ang);
  return { v: 1, hasta: M.metricas?.at(-1)?.f || null, filas, plan };
}
const suma = (L) => L.reduce((s, x) => ({ costo: s.costo + x.costo, leads: s.leads + x.leads, reu: s.reu + x.reu, neg: s.neg + x.neg, esp: s.esp + x.esp }), { costo: 0, leads: 0, reu: 0, neg: 0, esp: 0 });
// Se compara con lo que cuesta un lead del mismo producto (un lead de Safetygate siempre cuesta más que uno de pintura).
// Con menos de 4 leads esperados por lo gastado, no se concluye nada.
function juicio(L) { const s = suma(L); if (!L.length) return ""; if (s.esp < 4) return "poco"; const r = s.leads / s.esp; return r >= 1.15 ? "bien" : r <= 0.75 ? "mal" : "parejo"; }
const JUICIO = { bien: "Rinde mejor", parejo: "Rinde parejo", mal: "Rinde peor", poco: "Pocos datos" };

// ── Lámina: se abre desde el resumen de creativos ──
export function slideMapa(P, hdr, datos0, cargar) {
  const html = `<div class="sl dn">${hdr}<button class="volver-cr" data-al-resumen>${icon("atras", 16)} Volver a los creativos</button><div class="dn-g"></div></div>`;
  const wire = (el, { ir }) => {
    let D = datos0, serv = null, sel = null; const caja = el.querySelector(".dn-g");
    el.querySelector("[data-al-resumen]").onclick = (e) => { e.stopPropagation(); ir(); };
    const esta = (P.piezas || []).map((p) => ({ ...clasePieza(p), nombre: p.nombre || "" })), ids = new Set((P.piezas || []).map((p) => String(p.id)));
    const pinta = () => {
      const servs = [...new Map(D.filas.map((f) => [f.serv, f.servN.replace(/\s*\(.*\)/, "")])).entries()];
      if (serv === null) serv = servs.some(([k]) => k === P.servicio) ? P.servicio : "";
      const F = D.filas.filter((f) => !serv || f.serv === serv), PL = D.plan.filter((x) => !ids.has(String(x.pz)) && (!serv || x.serv === serv));
      const de = (L, din, ang) => L.filter((x) => (!din || x.din === din) && (!ang || x.ang === ang));
      const celda = (din, ang) => { const L = de(F, din, ang), s = suma(L), j = juicio(L), hoy = de(esta, din, ang).length, pl = de(PL, din, ang).length;
        const t = L.length ? (s.leads ? $c(s.costo / s.leads) : "0 leads") : hoy ? icon("check", 20) : pl ? "Planificada" : "";
        return `<button class="dn-c ${L.length ? "si " + j : hoy ? "hoy" : pl ? "plan" : ""} ${L.length && hoy ? "y-hoy" : ""} ${sel?.din === din && sel?.ang === ang ? "sel" : ""}" data-c="${din}|${ang}" aria-label="${esc(DIN.get(din).nombre)}, ${ang}: ${L.length ? `${JUICIO[j]}, ${n(s.leads)} leads` : hoy ? "en esta campaña" : pl ? "planificada" : "sin probar"}">${t}</button>`; };
      const bloque = (nom) => { const [pr, , L] = PRINCIPALES.find((x) => x[0] === nom); const ok = L.filter(([id]) => de(F, id).length).length;
        return `<section><header><b>${pr}</b><span>${ok} de ${L.length} probadas</span></header>${L.map(([id, t]) => `<div class="dn-f ${sel?.din === id && !sel.ang ? "sel" : ""}"><button data-c="${id}|">${t}</button>${ANGULOS.map((a) => celda(id, a)).join("")}</div>`).join("")}</section>`; };
      const cab = `<div class="dn-f dn-cab"><span></span>${ANGULOS.map((a) => `<span>${a}</span>`).join("")}</div>`;
      const probadas = new Set(F.map((f) => f.din).filter(Boolean)).size;
      const filaM = (t, L, extra = "") => { const s = suma(L), j = juicio(L); return `<div class="dn-m"><div><b>${t}</b>${L.length ? `<i class="${j}">${JUICIO[j]}</i>` : `<i class="no">Sin probar</i>`}</div>${L.length ? `<dl><div><dt>Invertido</dt><dd>${$c(s.costo)}</dd></div><div><dt>Leads</dt><dd>${n(s.leads)}</dd></div><div><dt>Costo por lead</dt><dd>${s.leads ? $(s.costo / s.leads) : "—"}</dd></div><div><dt>Reuniones</dt><dd>${n(s.reu)}</dd></div></dl>` : ""}${extra}</div>`; };
      let lado;
      if (sel) { const d = DIN.get(sel.din), L = de(F, sel.din, sel.ang).sort((a, b) => b.costo - a.costo), H = de(esta, sel.din, sel.ang), Q = de(PL, sel.din, sel.ang);
        const lista = (t, X, f) => X.length ? `<h4>${t}</h4><ul>${X.slice(0, 4).map(f).join("")}${X.length > 4 ? `<li><span>y ${X.length - 4} más</span></li>` : ""}</ul>` : "";
        lado = `<div class="dn-d"><div class="dn-dh"><span>${d.principal}${sel.ang ? ` · ${sel.ang}` : ""}</span><button data-cerrar aria-label="Cerrar detalle">${icon("cerrar", 16)}</button></div><h3>${d.nombre}</h3><p>${d.mec}</p>${filaM("Resultado", L)}
          ${lista("Ya corrió", L, (x) => `<li><b>${esc(x.nombre)}</b><span>${esc(x.camp)} · ${n(x.leads)} leads · ${$c(x.costo)}</span></li>`)}${lista("En esta campaña", H, (x) => `<li><b>${esc(x.nombre)}</b></li>`)}${lista("Planificada en otras", Q, (x) => `<li><b>${esc(x.nombre)}</b><span>${esc(x.camp)}</span></li>`)}</div>`; }
      else lado = `<div class="dn-d dn-a"><h3>Los tres ángulos</h3>${ANGULOS.map((a) => filaM(a, de(F, "", a))).join("")}</div>`;
      const sinClase = F.filter((f) => !f.din || !f.ang).length;
      caja.innerHTML = `<div class="dn-h"><h2>Qué hemos probado <small>${probadas} de ${DIN.size} subdinámicas</small></h2><div class="dn-s" role="group" aria-label="Producto">${[["", "Todos los productos"], ...servs].map(([k, t]) => `<button data-serv="${esc(k)}" class="${serv === k ? "on" : ""}">${esc(t)}</button>`).join("")}</div></div>
        <div class="dn-col">${cab}${bloque("Mostrar")}${bloque("Dar confianza")}</div><div class="dn-col">${cab}${bloque("Enseñar")}${bloque("Vender directo")}</div><div class="dn-col">${cab}${bloque("Entretener")}${lado}</div>
        <div class="dn-l"><span class="bien">Rinde mejor</span><span class="parejo">Parejo</span><span class="mal">Rinde peor</span><span class="poco">Pocos datos</span><span class="hoy">En esta campaña</span><span class="plan">Planificada</span><span class="no">Sin probar</span><em>El monto es el costo por lead, comparado con el mismo producto.${D.hasta ? ` Datos hasta el ${fecha(D.hasta)}.` : ""}${sinClase ? ` ${sinClase} sin clasificar.` : ""}</em></div>`;
      caja.querySelectorAll("[data-c]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const [din, ang] = b.dataset.c.split("|"); sel = sel?.din === din && sel?.ang === ang ? null : { din, ang }; pinta(); }));
      caja.querySelectorAll("[data-serv]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); serv = b.dataset.serv; pinta(); }));
      caja.querySelector("[data-cerrar]")?.addEventListener("click", (e) => { e.stopPropagation(); sel = null; pinta(); });
    };
    pinta();
    cargar?.().then((d) => { if (d && el.isConnected) { D = d; pinta(); } }).catch(() => {});
  };
  return { html, wire };
}
