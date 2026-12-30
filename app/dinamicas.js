// Ángulos, dinámicas principales y subdinámicas: catálogo oficial (28-dic-2026) y cómo se clasifica cada pieza.
// 30-dic (Max): la lámina "Dinámicas" muestra solo los creativos de su campaña, en una tabla simple (v-presentar.js). El mapa general de lo probado se sacó.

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
// Anuncios cuya pieza cambió en el plan después de correr: el gasto es del video antiguo, así que no toman la clase de la pieza nueva.
export const OTRA_PIEZA = new Set(["120251930524240342"]);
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
// "Demostración: cómo frena sola" → "Cómo frena sola", para no repetir la dinámica al lado de su columna
export const sinPrefijo = (t) => { const s = String(t || ""), i = s.indexOf(":"); if (i < 0 || !prefijo(s)) return s; const r = s.slice(i + 1).trim(); return r.replace(/[a-záéíóúñ]/i, (c) => c.toUpperCase()); };
