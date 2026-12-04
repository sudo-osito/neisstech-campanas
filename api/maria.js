// Prueba de María: llama a Max como si fuera un lead nuevo que llegó desde un anuncio elegido.
// Hace lo mismo que la landing (functions/api/llamada.ts de neisstech-landings): crea el lead en Nexor con los datos
// del anuncio y lo asigna al flujo del producto con force_touchpoint (llamada inmediata, fuera de horario incluso).
// «Como si nunca me hubiera llamado»: antes se archivan (no se borran: es reversible) los leads con ese teléfono,
// así María parte sin historial. El número está fijo aquí: esta ruta no puede llamar a nadie más.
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
  const lista = (r.d.workflows || r.d || []).filter((w) => /^María .+ - Prospección$/.test(w.name)).map((w) => ({ id: w.id, nombre: w.name.replace(/^María /, "").replace(/ - Prospección$/, ""), activo: w.is_active ?? w.active ?? null }));
  return { flujos: lista.sort((a, b) => a.nombre.localeCompare(b.nombre)) };
}

export async function probar(env, b, por) {
  if (!env.NEXOR_API_KEY) return { error: "Falta la clave de Nexor en el servidor" };
  const { flujo, servicio = "", campana = "", conjunto = "", anuncio = "", landing = "", ensayo = false } = b || {};
  if (!/^[0-9a-f-]{36}$/i.test(flujo || "")) return { error: "Elige el flujo de María" };
  const fl = (await flujos(env)).flujos || [];
  if (!fl.some((f) => f.id === flujo)) return { error: "Ese flujo no es una María de prospección" };
  // 1. Archivar los leads anteriores de este teléfono (reversible)
  const prev = await nx(env, `/leads?search=${encodeURIComponent(TEL_PRUEBA.slice(3))}`);
  const archivados = [];
  for (const l of prev.d.leads || []) { if (String(l.phone || "").replace(/\D/g, "") !== TEL_PRUEBA.slice(1)) continue; const a = await nx(env, `/leads/${l.id}`, "DELETE"); if (a.ok) archivados.push(l.id); }
  // 2. Lead nuevo con lo mismo que manda la landing
  const lead = await nx(env, "/leads", "POST", {
    first_name: "Max", last_name: "Prueba", phone: TEL_PRUEBA, company: "Neisstech (prueba de campaña)", title: "Jefe de mantención",
    source: `landing-${servicio || "neisstech"}`,
    metadata: { servicio, servicio_nombre: SERVICIOS[servicio] || servicio, canal_origen: "formulario_web", solicitud: "llamada_inmediata", landing_url: landing,
      utm_source: "meta", utm_medium: "paid_social", utm_campaign: campana, utm_content: anuncio, utm_term: conjunto, prueba_sistema: `Prueba de ${por} desde la presentación` },
  });
  const id = lead.d?.lead?.id;
  if (!lead.ok || !id) return { error: `Nexor no creó el lead (${lead.status})`, detalle: lead.d };
  const nuevo = !archivados.includes(id);
  if (ensayo) return { ok: true, ensayo: true, lead: id, nuevo, archivados: archivados.length };
  // 3. Asignar al flujo y pedir la llamada ya
  const as = await nx(env, `/leads/${id}/assign-workflow`, "POST", { workflow_id: flujo, force_touchpoint: true, ...(nuevo ? {} : { restart: true }) });
  const t = as.d?.force_touchpoint || {};
  if (!as.ok || t.applied !== true) return { error: `María no pudo llamar: ${t.code || t.reason || t.error || as.status}`, lead: id };
  return { ok: true, lead: id, nuevo, archivados: archivados.length };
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
