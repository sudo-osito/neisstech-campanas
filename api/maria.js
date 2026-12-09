// Prueba de María: llama a Max como si fuera un lead nuevo que llegó desde un anuncio elegido.
// Cada lead NUEVO en Nexor cuesta (≈ US$1), así que la prueba NUNCA crea ni archiva leads: usa siempre el mismo contacto de Max.
// Lo «nuevo» se logra así: se reemplaza su metadata por la que manda la landing (las claves viejas, incluido el contexto que
// arma la función de entrada, se vacían) y se reasigna a la María general con restart (corrida nueva desde el primer paso,
// sin las variables de la corrida anterior) y force_touchpoint. Es el mismo camino de la landing (llamada.ts).
// Solo si el contacto no existe aún en Nexor se crea una vez. Otro número que no sea el de Max solo si no es un lead real (ver probar).
const NEXOR = "https://api.getnexor.ai/api/public";
const TEL_PRUEBA = "+56998029260";
const SERVICIOS = { hovmand: "Manipuladores de bobinas Hovmand", safetygate: "Sistema anticolisión en altura Safetygate", pintura: "Demarcación industrial con pintura", hologramas: "Demarcación virtual de pisos (proyectores)" };

async function nx(env, ruta, metodo = "GET", cuerpo) {
  const r = await fetch(NEXOR + ruta, { method: metodo, headers: { "content-type": "application/json", "x-api-key": env.NEXOR_API_KEY }, ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}) });
  return { ok: r.ok, status: r.status, d: await r.json().catch(() => ({})) };
}

// Flujos de prospección de María (uno por producto), para elegir a cuál entra la prueba.
export async function flujos(env) {
  if (!env.NEXOR_API_KEY) return { error: "Falta la clave de Nexor en el servidor" };
  const r = await nx(env, "/workflows");
  const todos = r.d.workflows || r.d || [];
  // Primero la María general: es la que recibe a la landing (llamada.ts). Su función de entrada carga el contexto, deja al lead
  // en «llamada_ahora» y la llamada sale sola; si el lead es de otro producto, lo mueve a su flujo. Es el recorrido real.
  const general = todos.filter((w) => w.name === "María - Prospección").map((w) => ({ id: w.id, nombre: "Como llega desde la landing (María general)", activo: w.is_active ?? null, general: true }));
  const lista = todos.filter((w) => /^María .+ - Prospección$/.test(w.name)).map((w) => ({ id: w.id, nombre: "Directo a " + w.name.replace(/^María /, "").replace(/ - Prospección$/, ""), activo: w.is_active ?? w.active ?? null }));
  return { v: 3, flujos: [...general, ...lista.sort((a, b) => a.nombre.localeCompare(b.nombre))] };
}

// 9-dic (Mejora 2.0, Max): el número es configurable; por defecto, el de Max. Resguardos para otro número: solo celulares
// chilenos; si ese número ya es un lead REAL en Nexor (sin la marca prueba_sistema), no se toca; si no existe, se crea una vez
// como contacto de prueba solo con crear: true (cuesta ≈ US$1 y la pantalla lo avisa antes).
const normTel = (t) => { const d = String(t || "").replace(/\D/g, ""); const x = d.startsWith("569") ? d : d.startsWith("9") && d.length === 9 ? "56" + d : d; return /^569\d{8}$/.test(x) ? "+" + x : null; };
export async function probar(env, b, por) {
  if (!env.NEXOR_API_KEY) return { error: "Falta la clave de Nexor en el servidor" };
  const { flujo, servicio = "", campana = "", conjunto = "", anuncio = "", landing = "", ensayo = false, crear = false, caso = "formulario" } = b || {};
  const TEL = b?.tel ? normTel(b.tel) : TEL_PRUEBA;
  if (!TEL) return { error: "El número tiene que ser un celular de Chile (+56 9 y 8 dígitos)" };
  const esMax = TEL === TEL_PRUEBA;
  const [nom, ...ape] = String(b?.nombre || "").trim().split(/\s+/);
  const nombre = esMax ? { first_name: "Maximiliano", last_name: "Pino" } : { first_name: nom || "Contacto", last_name: ape.join(" ") || "de prueba" };
  if (!/^[0-9a-f-]{36}$/i.test(flujo || "")) return { error: "Elige el flujo de María" };
  const fl = (await flujos(env)).flujos || [];
  if (!fl.some((f) => f.id === flujo)) return { error: "Ese flujo no es una María de prospección" };
  const meta = { servicio, servicio_nombre: SERVICIOS[servicio] || servicio, canal_origen: "formulario_web", solicitud: "llamada_inmediata", landing_url: landing,
    utm_source: "meta", utm_medium: "paid_social", utm_campaign: campana, utm_content: anuncio, utm_term: conjunto, prueba_sistema: `Prueba de ${por} desde la presentación` };
  // 1. El contacto de Max (siempre el mismo)
  const prev = await nx(env, `/leads?search=${encodeURIComponent(TEL.slice(4))}`);
  const mio = (prev.d.leads || []).filter((l) => String(l.phone || "").replace(/\D/g, "") === TEL.slice(1)).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))[0];
  let id = mio?.id, creado = false;
  if (id) {
    const actual = await nx(env, `/leads/${id}`); const viejo = actual.d?.lead?.metadata || {};
    if (!esMax && !viejo.prueba_sistema) return { error: "Ese número es de un lead real en Nexor: la prueba no lo toca. Usa otro número." };
    const limpio = Object.fromEntries(Object.keys(viejo).filter((k) => !(k in meta)).map((k) => [k, ""]));
    // 7-dic (Max): se llama Maximiliano Pino (no "Max Prueba"). El contacto de prueba es prevencionista de riesgos en Farko (no Neisstech), para que María confirme el cargo de la ficha.
    const up = await nx(env, `/leads/${id}`, "PATCH", { ...nombre, company: "Farko", title: "Prevencionista de riesgos", source: `landing-${servicio || "neisstech"}`, metadata: { ...limpio, ...meta, cargo: "Prevencionista de riesgos" } });
    if (!up.ok) return { error: `Nexor no actualizó el contacto (${up.status})`, detalle: up.d };
  } else {
    if (ensayo) return { ok: true, ensayo: true, crearia: true };
    if (!esMax && !crear) return { crear: true, tel: TEL };
    const lead = await nx(env, "/leads", "POST", { ...nombre, phone: TEL, company: "Farko", title: "Prevencionista de riesgos", source: `landing-${servicio || "neisstech"}`, metadata: { ...meta, cargo: "Prevencionista de riesgos" } });
    id = lead.d?.lead?.id; creado = true;
    if (!lead.ok || !id) return { error: `Nexor no creó el contacto (${lead.status})`, detalle: lead.d };
  }
  if (ensayo) return { ok: true, ensayo: true, lead: id, creado };
  // 9-dic (Max): en las pruebas con su contacto, antes de cada llamada se cancelan sus reuniones agendadas, para que María parta limpia
  // (si ya hay una, la reserva responde "ya tiene cita" y no crea la nueva). Solo llegan aquí contactos de prueba (el de Max o uno marcado prueba_sistema).
  const rs = await nx(env, `/leads/${id}/meetings`);
  const vivas = (rs.d?.meetings || []).filter((m) => m.status === "scheduled" && Date.parse(m.starts_at) > Date.now());
  if (vivas.length) { const l0 = await nx(env, `/leads/${id}`); await nx(env, `/leads/${id}`, "PATCH", { metadata: { ...(l0.d?.lead?.metadata || {}), prueba_limpieza: new Date().toISOString() } }); } // así el aviso de "canceló" no la toma como cancelación real
  for (const m of vivas) await nx(env, `/meetings/${m.id}/cancel`, "POST", { reason: "Prueba de María: se limpia antes de una llamada nueva" });
  // 2. Corrida nueva en el flujo elegido (sin forzar todavía). La María general mueve sola al lead al flujo de su producto
  //    (función de contexto), y una llamada forzada en pleno traspaso se pierde (cadence_not_started, 7-dic).
  const asg = await nx(env, `/leads/${id}/assign-workflow`, "POST", { workflow_id: flujo, restart: true });
  if (!asg.ok) return { error: `Nexor no asignó el flujo (${asg.status})`, lead: id };
  // 3. Se espera a que el lead quede quieto en su flujo final y recién ahí se pide la llamada sobre esa asignación
  //    (así se le forzó la llamada a Oscar el 4-dic y funcionó).
  let destino = flujo, antes = null;
  for (let k = 0; k < 8; k++) {
    await new Promise((r) => setTimeout(r, 2500));
    const h = await nx(env, `/leads/${id}/history?limit=3&order_by=desc`); const act = h.d.current_stages?.[0]?.workflow_id;
    if (act) { destino = act; if (act === antes) break; antes = act; }
  }
  // 9-dic (Max): botones para probar a María en cada caso del recorrido. Solo cambia el flujo de destino y la "situación" que lee la voz.
  const HOV = { abandono: "9fead8f2-4d55-482c-841c-fb5547e304dd", remarketing: "f1f364e1-553d-4eb1-8f4f-be7015e0a6a2" };
  const SIT = {
    dias: "SITUACIÓN DE ESTA LLAMADA: LO LLAMASTE LOS DÍAS ANTERIORES Y NO CONTESTÓ. Sigue la sección LLAMADAS DE LOS DÍAS SIGUIENTES del guion.",
    cancelo: "SITUACIÓN DE ESTA LLAMADA: CANCELÓ LA REUNIÓN que tenía para mañana. Llámalo para saber qué pasó (sin reproches) y dejar otra fecha. Sigue la sección CANCELÓ LA REUNIÓN del guion.",
    no_show: "SITUACIÓN DE ESTA LLAMADA: NO LLEGÓ A LA REUNIÓN de hoy. Llámalo para saber qué pasó (sin reproches) y dejar una nueva reunión agendada. Sigue la sección NO LLEGÓ A LA REUNIÓN del guion.",
  };
  if (HOV[caso] && destino === "40865267-5059-4880-9f0c-1c81f4982692") {
    await nx(env, `/leads/${id}/assign-workflow`, "POST", { workflow_id: HOV[caso], restart: true });
    await new Promise((r) => setTimeout(r, 4000));
    destino = HOV[caso];
  }
  {
    const ld = await nx(env, `/leads/${id}`); const mm = ld.d?.lead?.metadata || {};
    const base = String(mm.contexto_campana || "").replace(/^SITUACIÓN DE ESTA LLAMADA:[^\n]*\n\n?/, "");
    const extra = caso === "abandono" ? { canal_origen: "abandono_formulario", datos_capturados: "nombre, teléfono, empresa", datos_faltantes: "correo, comuna" } : {};
    await nx(env, `/leads/${id}`, "PATCH", { metadata: { ...mm, ...extra, contexto_campana: SIT[caso] ? SIT[caso] + "\n\n" + base : base, prueba_caso: caso } });
  }
  const as = await nx(env, `/leads/${id}/assign-workflow`, "POST", { workflow_id: destino, force_touchpoint: true });
  const t = as.d?.force_touchpoint || {};
  if (as.ok && t.applied === true) return { ok: true, lead: id, creado, flujo: destino, caso };
  return { error: `María no pudo llamar (${t.code || t.reason || t.error || as.status}).`, lead: id, flujo: destino };
}

// Destino de la campaña para la presentación: la landing tal como es, pero sin medir nada. El Worker trae el HTML y antes de
// cualquier script inyecta un guardia: el píxel de Meta queda vacío (el snippet sale si fbq ya existe), las llamadas a /api/
// (visitas, abandono, formulario, llamada de María) no salen y sendBeacon no envía. Solo dominios de Neisstech.
const GUARDIA = `<script>(()=>{const n=function(){};n.loaded=!0;n.queue=[];n.push=n;n.callMethod=null;window.fbq=window._fbq=n;
const ok=()=>Promise.resolve(new Response('{"ok":true,"vista_previa":true}',{status:200,headers:{"content-type":"application/json"}}));
const f=window.fetch.bind(window);window.fetch=(u,o)=>{const s=String(u&&u.url||u);return /\\/api\\/|facebook\\.com|google-analytics|googletagmanager/.test(s)?ok():f(u,o)};
navigator.sendBeacon=()=>!0;const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}};for(const k of["localStorage","sessionStorage"]){try{Object.defineProperty(window,k,{value:mem(),configurable:!0})}catch(e){}}try{Object.defineProperty(document,"cookie",{get:()=>"",set:()=>{},configurable:!0})}catch(e){}document.addEventListener("submit",e=>{e.preventDefault()},!0);
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]");if(a&&!a.href.startsWith("javascript")&&!a.getAttribute("href").startsWith("#")){e.preventDefault()}},!0)})();</script>`;
export async function destino(url) {
  let u; try { u = new URL(url); } catch { return { error: "URL inválida" }; }
  if (u.protocol !== "https:" || !/(^|\.)neisstech\.com$/.test(u.hostname)) return { error: "Solo se muestran páginas de Neisstech" };
  const r = await fetch(u.toString(), { headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" }, redirect: "follow" });
  if (!r.ok) return { error: `La página respondió ${r.status}` };
  let html = await r.text();
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/gi, "");
  const cabeza = `<base href="${r.url}">${GUARDIA}`;
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + cabeza) : cabeza + html;
  return { html, url: r.url };
}
