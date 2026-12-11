// Reagendar con un toque (9-dic-2026, Max): antes de la reunión María le pregunta al lead si le sigue acomodando; si quiere cambiarla,
// recibe un link personal (firmado) a esta página. Ve los horarios de los próximos días (libres y ocupados), toca uno y listo:
// la reunión se mueve en Nexor (que avisa al calendario, al ARM y al ejecutivo). No tiene que llenar nada.
// Rutas públicas: GET /agenda/:token (página), GET /agenda/:token/horarios, POST /agenda/:token { starts_at }.
// Cron (cada 15 min): manda el WhatsApp de antes de la reunión a los leads de manipuladores con reunión agendada.
const NX = "https://api.getnexor.ai/api/public";
const HOV = ["40865267-5059-4880-9f0c-1c81f4982692", "9fead8f2-4d55-482c-841c-fb5547e304dd", "f1f364e1-553d-4eb1-8f4f-be7015e0a6a2"];
const PLANTILLA_ANTES_ID = "68842a4d-a8de-46e8-9f73-477ba1584588"; // maria_manipuladores_recordatorio_dia_antes_v1 (10-dic, gran flujo: solo recuerda, sin link ni preguntas)
const enc = new TextEncoder();
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function hmac(env, t) { const k = await crypto.subtle.importKey("raw", enc.encode("agenda:" + env.SESION_SECRETO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(t)))).slice(0, 22); }
export async function firmarAgenda(env, d) { const p = b64u(enc.encode(JSON.stringify(d))); return p + "." + (await hmac(env, p)); }
async function leerToken(env, t) {
  const [p, f] = String(t || "").split("."); if (!p || !f || f !== (await hmac(env, p))) return null;
  try { const d = JSON.parse(new TextDecoder().decode(deB64u(p))); return d.x > Date.now() ? d : null; } catch { return null; }
}
const nx = async (env, ruta, metodo = "GET", cuerpo) => { const r = await fetch(NX + ruta, { method: metodo, headers: { "content-type": "application/json", "x-api-key": env.NEXOR_API_KEY }, ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}) }); let d = {}; try { d = await r.json(); } catch {} return { ok: r.ok, status: r.status, d }; };
const tz = "America/Santiago";
const fmt = (iso, o) => new Intl.DateTimeFormat("es-CL", { timeZone: tz, ...o }).format(new Date(iso));
const cuando = (iso) => `${fmt(iso, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")} a las ${fmt(iso, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(/^0/, "")}`;
const ymd = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(t));
const jsonR = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });

async function reunion(env, tk) {
  const r = await nx(env, `/leads/${tk.l}/meetings`);
  const m = (r.d.meetings || []).find((x) => x.id === tk.m) || null;
  return m;
}

// Días hábiles de los próximos 14 días con su grilla de 9:00 a 16:00 (cada hora): libre si Nexor lo da como disponible, ocupado si no.
async function grilla(env, w) {
  const desde = ymd(Date.now() + 864e5), hasta = ymd(Date.now() + 14 * 864e5);
  const s = await nx(env, `/workflows/${w}/slots?from=${desde}&to=${hasta}`);
  const dias = [];
  for (let k = 1; k <= 14 && dias.length < 8; k++) {
    const t = Date.now() + k * 864e5, f = ymd(t), dow = new Date(f + "T12:00:00Z").getUTCDay();
    if (dow === 0 || dow === 6 || FERIADOS.includes(f)) continue;
    const dia = (s.d.days || []).find((x) => x.date === f);
    if (!dia) continue;
    const horas = [];
    for (let h = 9; h <= 16; h++) {
      const hh = String(h).padStart(2, "0") + ":00";
      const slot = (dia.slots || []).find((x) => x.time_local === hh);
      horas.push({ hora: hh, starts_at: slot ? slot.starts_at : null });
    }
    dias.push({ fecha: f, nombre: fmt(f + "T15:00:00Z", { weekday: "long", day: "numeric", month: "short" }), horas });
  }
  return dias;
}
// Link para AGENDAR (sin reunión): vale 30 días. Lo usa María por WhatsApp cuando no logra agendar en el chat o el cliente prefiere elegir él.
export async function linkAgendar(env, base, leadId, nombre, w = HOV[0]) {
  return linkCorto(env, { l: leadId, w, n: String(nombre || "").trim().split(/\s+/)[0], x: Date.now() + 30 * 864e5 });
}

// 9-dic (Max: "no podemos tener este link, debe ser bajo el dominio oficial de neisstech"): el lead recibe un link corto de neisstech.com
// (www.neisstech.com/pages/agenda?c=CODIGO, una página del tema de Shopify). El código de 8 letras apunta al token firmado, guardado en D1.
// 11-dic (Max: link para agendar en la campaña de pintura, para responder comentarios de Instagram): link ABIERTO, sin lead previo.
// La persona deja nombre, teléfono y correo, elige hora y se crea el lead (sin flujo, para que María no lo contacte encima) y la reunión real.
export const PINTURA_WF = "55bb896e-9334-4969-aa34-98227f182e13"; // María Pintura - Prospección (de ahí salen los horarios y el ejecutivo)
export async function linkAbierto(env, campana = "pintura", w = PINTURA_WF) {
  return linkCorto(env, { a: campana, w, x: Date.now() + 5 * 365 * 864e5 });
}
const SERVICIO_ABIERTO = { pintura: "Demarcación industrial con pintura" };
const limpiaTel = (t) => { const d = String(t || "").replace(/\D/g, ""); if (/^569\d{8}$/.test(d)) return "+" + d; if (/^9\d{8}$/.test(d)) return "+56" + d; if (/^\d{9,15}$/.test(d) && String(t).trim().startsWith("+")) return "+" + d; return ""; };

export const PAGINA_AGENDA = "https://www.neisstech.com/pages/nosotros?view=agenda&c="; // provisorio: pasa a /pages/agenda?c= apenas exista la página "Agenda" en Shopify
const ABC = "abcdefghjkmnpqrstuvwxyz23456789";
export async function codigoCorto(env, token) {
  for (let k = 0; k < 5; k++) {
    const r = crypto.getRandomValues(new Uint8Array(8)); const c = Array.from(r, (x) => ABC[x % ABC.length]).join("");
    const ya = await env.DB.prepare("SELECT id FROM docs WHERE tipo = 'agenda-corto' AND id = ?").bind(c).first();
    if (ya) continue;
    await env.DB.prepare("INSERT INTO docs (tipo, id, estado, titulo, datos, version, por, creado, actualizado) VALUES ('agenda-corto', ?, 'ok', 'Link de agenda', ?, 1, 'agenda', ?, ?)")
      .bind(c, JSON.stringify({ token }), new Date().toISOString(), new Date().toISOString()).run();
    return c;
  }
  throw new Error("sin_codigo");
}
export const linkCorto = async (env, datos) => PAGINA_AGENDA + (await codigoCorto(env, await firmarAgenda(env, datos)));
async function resolver(env, t) {
  if (String(t || "").includes(".")) return t;
  if (!/^[a-z0-9]{8}$/.test(String(t || ""))) return "";
  const r = await env.DB.prepare("SELECT datos FROM docs WHERE tipo = 'agenda-corto' AND id = ?").bind(t).first();
  try { return JSON.parse(r?.datos || "{}").token || ""; } catch { return ""; }
}

export async function ruta(env, req, seg) {
  const tk = await leerToken(env, await resolver(env, seg[1]));
  if (!tk) return seg[2] ? jsonR({ error: "Este link ya no está vigente. Escríbenos por WhatsApp y lo vemos." }, 404) : pagina(null);
  if (req.method === "GET" && !seg[2]) return pagina(seg[1]);
  // 9-dic (Max: "en el peor de los casos se debería poder agendar desde el chat con un link a un calendario"): un token sin reunión (tk.m vacío)
  // es para AGENDAR una reunión nueva. Si el lead ya tiene una reunión futura, la página se lo dice y le ofrece cambiarla.
  if (tk.a) {
    if (req.method === "GET" && seg[2] === "horarios") return jsonR({ modo: "abierto", nombre: "", pide_correo: true, dias: await grilla(env, tk.w) });
    if (req.method === "POST" && !seg[2]) {
      let b = {}; try { b = await req.json(); } catch {}
      if (!/^\d{4}-\d{2}-\d{2}T/.test(String(b.starts_at || ""))) return jsonR({ error: "Elige un horario" }, 400);
      const nombre = String(b.nombre || "").trim().replace(/\s+/g, " "), correo = String(b.correo || "").trim().toLowerCase(), tel = limpiaTel(b.tel);
      if (nombre.length < 2 || nombre.length > 80) return jsonR({ error: "Escribe tu nombre" }, 400);
      if (!tel) return jsonR({ error: "Escribe tu celular, por ejemplo +56 9 1234 5678" }, 400);
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(correo)) return jsonR({ error: "Escribe tu correo para mandarte la invitación" }, 400);
      const dia = ymd(b.starts_at), sl = await nx(env, `/workflows/${tk.w}/slots?from=${dia}&to=${ymd(Date.parse(b.starts_at) + 864e5)}`);
      const slot = (sl.d.days || []).flatMap((d) => d.slots || []).find((x) => Date.parse(x.starts_at) === Date.parse(b.starts_at));
      if (!slot) return jsonR({ error: "Ese horario se acaba de ocupar, elige otro." }, 409);
      const [pn, ...ap] = nombre.split(" ");
      const cr = await nx(env, "/leads", "POST", { first_name: pn, last_name: ap.join(" "), email: correo, phone: tel, source: "instagram", metadata: { servicio: SERVICIO_ABIERTO[tk.a] || tk.a, origen: "Comentario de Instagram · link de agenda", agendo_link_abierto: new Date().toISOString() + " " + slot.starts_at } });
      const lid = cr.d?.lead?.id || cr.d?.id || cr.d?.leads?.[0]?.id;
      if (!cr.ok || !lid) return jsonR({ error: "No pudimos guardar tus datos. Escríbenos por WhatsApp y te agendamos." }, 502);
      const rs = await nx(env, `/leads/${lid}/meetings`);
      const ya = (rs.d.meetings || []).find((x) => x.status === "scheduled" && Date.parse(x.starts_at) > Date.now());
      if (ya) return jsonR({ error: "Ya tienes una reunión agendada para el " + cuando(ya.starts_at) + ". Si necesitas cambiarla, respóndenos por WhatsApp." }, 409);
      const r = await mcp(env, "book_meeting", { workflow_id: tk.w, lead_id: lid, host_id: slot.host_id, starts_at: slot.starts_at, invite_lead: true, confirm: true, idempotency_key: `abierto:${tk.a}:${tel}:${slot.starts_at}` });
      let j = null; try { j = JSON.parse(r.texto || "null"); } catch {}
      if (r.error || !j || j.success === false || j.error || j.status === "needs_confirmation") return jsonR({ error: "Ese horario ya no está disponible, elige otro.", detalle: String(r.texto || JSON.stringify(r.error || "")).slice(0, 200) }, 409);
      return jsonR({ ok: true, txt: cuando(slot.starts_at) });
    }
  }
  if (req.method === "GET" && seg[2] === "horarios" && !tk.m) {
    const rs = await nx(env, `/leads/${tk.l}/meetings`);
    const ya = (rs.d.meetings || []).find((x) => x.status === "scheduled" && Date.parse(x.starts_at) > Date.now());
    if (ya) return jsonR({ ya: true, nombre: tk.n || "", actual_txt: cuando(ya.starts_at), cambiar: await linkCorto(env, { l: tk.l, m: ya.id, w: tk.w, n: tk.n, x: Date.parse(ya.starts_at) }) });
    const ld = await nx(env, `/leads/${tk.l}`); const L = ld.d.lead || {};
    return jsonR({ modo: "nueva", nombre: tk.n || "", pide_correo: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(L.email || "")), dias: await grilla(env, tk.w) });
  }
  if (req.method === "POST" && !seg[2] && !tk.m) {
    let b = {}; try { b = await req.json(); } catch {}
    if (!/^\d{4}-\d{2}-\d{2}T/.test(String(b.starts_at || ""))) return jsonR({ error: "Elige un horario" }, 400);
    const rs = await nx(env, `/leads/${tk.l}/meetings`);
    if ((rs.d.meetings || []).some((x) => x.status === "scheduled" && Date.parse(x.starts_at) > Date.now())) return jsonR({ error: "Ya tienes una reunión agendada. Recarga la página para verla." }, 409);
    const ld = await nx(env, `/leads/${tk.l}`); const L = ld.d.lead || {};
    let correo = String(L.email || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      correo = String(b.correo || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(correo)) return jsonR({ error: "Escribe tu correo para mandarte la invitación" }, 400);
      await nx(env, `/leads/${tk.l}`, "PATCH", { email: correo, metadata: { ...(L.metadata || {}), correo_corporativo: correo } });
    }
    const dia = ymd(b.starts_at), sl = await nx(env, `/workflows/${tk.w}/slots?from=${dia}&to=${ymd(Date.parse(b.starts_at) + 864e5)}`);
    const slot = (sl.d.days || []).flatMap((d) => d.slots || []).find((x) => Date.parse(x.starts_at) === Date.parse(b.starts_at));
    if (!slot) return jsonR({ error: "Ese horario se acaba de ocupar, elige otro." }, 409);
    const r = await mcp(env, "book_meeting", { workflow_id: tk.w, lead_id: tk.l, host_id: slot.host_id, starts_at: slot.starts_at, invite_lead: true, confirm: true, idempotency_key: `link:${tk.l}:${slot.starts_at}` });
    let j = null; try { j = JSON.parse(r.texto || "null"); } catch {}
    if (r.error || !j || j.success === false || j.error || j.status === "needs_confirmation") return jsonR({ error: "Ese horario ya no está disponible, elige otro.", detalle: String(r.texto || JSON.stringify(r.error || "")).slice(0, 200) }, 409);
    await nx(env, `/leads/${tk.l}`, "PATCH", { metadata: { ...(L.metadata || {}), maria_agendo_link: new Date().toISOString() + " " + slot.starts_at } }).catch(() => {});
    return jsonR({ ok: true, txt: cuando(slot.starts_at) });
  }
  if (req.method === "GET" && seg[2] === "horarios") {
    const m = await reunion(env, tk); if (!m || m.status !== "scheduled") return jsonR({ error: "Esta reunión ya no está agendada. Escríbenos por WhatsApp y la vemos." }, 404);
    return jsonR({ modo: "cambiar", nombre: tk.n || "", actual: m.starts_at, actual_txt: cuando(m.starts_at), dias: await grilla(env, tk.w) });
  }
  if (req.method === "POST" && !seg[2]) {
    let b = {}; try { b = await req.json(); } catch {}
    if (!/^\d{4}-\d{2}-\d{2}T/.test(String(b.starts_at || ""))) return jsonR({ error: "Elige un horario" }, 400);
    const m = await reunion(env, tk); if (!m || m.status !== "scheduled") return jsonR({ error: "Esta reunión ya no está agendada." }, 404);
    const r = await nx(env, `/meetings/${tk.m}/reschedule`, "PATCH", { starts_at: b.starts_at, confirm: true });
    if (!r.ok) return jsonR({ error: r.d?.message || "Ese horario ya no está disponible, elige otro." }, 409);
    await nx(env, `/leads/${tk.l}`, "PATCH", { metadata: { maria_reagendo_link: new Date().toISOString() + " " + b.starts_at } }).catch(() => {});
    return jsonR({ ok: true, txt: cuando(b.starts_at) });
  }
  return jsonR({ error: "Ruta no encontrada" }, 404);
}

function pagina(token) {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Tu reunión · Neisstech</title><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box}body{margin:0;font:15px/1.45 Poppins,system-ui,sans-serif;color:#181818;background:#f5f6f8}
.w{max-width:560px;margin:0 auto;padding:28px 18px 60px}.logo{height:30px;margin-bottom:26px}
h1{font-size:24px;line-height:1.2;margin:0 0 8px;font-weight:600}.sub{color:#6c6c6c;margin:0 0 22px}
.dia{background:#fff;border-radius:16px;padding:14px 14px 10px;margin-bottom:12px;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.dia b{display:block;text-transform:capitalize;font-weight:600;margin:0 0 10px}
.hs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.h{border:1.5px solid #056cf2;color:#056cf2;background:#fff;border-radius:999px;padding:9px 0;width:100%;font:500 15px Poppins,sans-serif;cursor:pointer}
.h[disabled]{border-color:#e6e8ec;color:#b8bcc4;background:#f5f6f8;text-decoration:line-through;cursor:default}.h.on{background:#056cf2;color:#fff}
.bar{position:fixed;left:0;right:0;bottom:0;background:#fff;box-shadow:0 -6px 24px rgba(0,0,0,.08);padding:14px 18px;display:none}.bar.on{display:block}
.go{display:block;width:100%;max-width:560px;margin:0 auto;border:0;border-radius:999px;background:#056cf2;color:#fff;font:600 16px Poppins,sans-serif;padding:15px}
.ok{background:#fff;border-radius:16px;padding:26px 20px;text-align:center}.ok i{display:inline-grid;place-items:center;width:56px;height:56px;border-radius:50%;background:#e6f0fe;color:#056cf2;font-style:normal;font-size:28px;margin-bottom:12px}
.err{color:#b42318;margin:10px 0}.ley{display:flex;gap:16px;color:#6c6c6c;font-size:13px;margin:-8px 0 16px}.ley span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;border:1.5px solid #056cf2}.ley span+span::before{border-color:#d9dce2;background:#f5f6f8}
</style></head><body><div class="w"><img class="logo" src="https://sudo-osito.github.io/maria-hovmand-mapa/logo.svg" alt="Neisstech"><div id="c"><p class="sub">Cargando…</p></div></div>
<div class="bar" id="bar"><input id="correo" type="email" placeholder="Tu correo, para mandarte la invitación" style="display:none;width:100%;max-width:560px;margin:0 auto 10px;padding:13px 16px;border:1.5px solid #d9dce2;border-radius:14px;font:15px Poppins,sans-serif"><button class="go" id="go"></button></div>
<script>(()=>{const T=${JSON.stringify(token)},c=document.getElementById("c"),bar=document.getElementById("bar"),go=document.getElementById("go");let elegido=null,pideCorreo=false,nueva=false;const correo=document.getElementById("correo");
if(!T){c.innerHTML='<h1>Este link ya no está vigente</h1><p class="sub">Escríbenos por WhatsApp y vemos otro horario.</p>';return}
const esc=s=>String(s).replace(/[&<>"]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[x]));
fetch(location.pathname.replace(/\\/$/,"")+"/horarios").then(r=>r.json()).then(d=>{if(d.error){c.innerHTML='<h1>'+esc(d.error)+'</h1>';return}
if(d.ya){c.innerHTML='<div class="ok"><i>✓</i><h1>Ya tienes tu reunión</h1><p class="sub">Está para el '+esc(d.actual_txt)+'.</p><p><a href="'+esc(d.cambiar)+'">Quiero cambiar la hora</a></p></div>';return}
const nueva=d.modo==="nueva";pideCorreo=!!d.pide_correo;
c.innerHTML='<h1>'+(d.nombre?esc(d.nombre)+', elige':'Elige')+(nueva?' un horario para tu reunión':' otro horario')+'</h1><p class="sub">'+(nueva?'Es una reunión cortita por Google Meet con uno de nuestros ejecutivos. Toca el horario que te acomode y listo.':'Tu reunión está para el '+esc(d.actual_txt)+'. Toca el horario que te acomode y listo.')+'</p><div class="ley"><span>Libre</span><span>Ocupado</span></div>'+
d.dias.map(x=>'<div class="dia"><b>'+esc(x.nombre)+'</b><div class="hs">'+x.horas.map(h=>'<button class="h" '+(h.starts_at?'data-s="'+h.starts_at+'" data-t="'+esc(x.nombre+' a las '+h.hora)+'"':'disabled')+'>'+h.hora+'</button>').join("")+'</div></div>').join("");
c.querySelectorAll(".h[data-s]").forEach(b=>b.onclick=()=>{c.querySelectorAll(".h.on").forEach(x=>x.classList.remove("on"));b.classList.add("on");elegido=b.dataset.s;go.textContent=(nueva?"Agendar el ":"Cambiar al ")+b.dataset.t;bar.classList.add("on");if(pideCorreo)correo.style.display="block"});});
go.onclick=()=>{if(!elegido)return;go.disabled=true;go.textContent=nueva?"Agendando…":"Cambiando…";fetch(location.pathname.replace(/\\/$/,""),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({starts_at:elegido,correo:correo.value})}).then(r=>r.json()).then(d=>{
if(d.ok){bar.classList.remove("on");c.innerHTML='<div class="ok"><i>✓</i><h1>Listo, quedó el '+esc(d.txt)+'</h1><p class="sub">'+(nueva?'Te llega la invitación al correo, con el link de la reunión.':'Te llega la invitación nueva al correo.')+'</p></div>'}else{go.disabled=false;go.textContent="Elegir otro";c.insertAdjacentHTML("afterbegin",'<p class="err">'+esc(d.error)+'</p>')}})}})();</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

// ── Cron (cada 30 min): todo lo que pasa entre agendar y la reunión, para manipuladores ──
// v2 (9-dic-2026, Max: "el flujo de Hovmand impecable, todos los casos"):
// 1) ENLACE: apenas aparece una reunión agendada, el lead queda con su link para reagendar (metadata link_reagendar y reunion_cuando), y se le
//    borra la "SITUACIÓN" vieja (no llegó / canceló) porque ya tiene reunión nueva.
// 2) AVISO DE ANTES: una vez por reunión (y por horario: si un ejecutivo la mueve, sale de nuevo), el día hábil anterior entre 10:00 y 17:00,
//    con el día dicho bien ("mañana", "el lunes 15"). Si se agendó hace menos de 3 horas, no sale (recién habló con María). El mismo día solo
//    sale si la reunión se agendó ese mismo día (si no, ya le llega el "buenos días" del servidor de reuniones). Si reagendó él con el link, no sale.
// 3) CANCELÓ: si un lead de manipuladores cancela y nadie retomó (sigue en reunion_agendada y sin otra reunión), María lo llama en 10 minutos
//    (de lunes a viernes de 9:00 a 17:00) para entender qué pasó y dejar otra fecha. Las limpiezas de las pruebas de Max no cuentan.
const FERIADOS = ["2026-12-08", "2026-12-25", "2027-01-01", "2027-03-26", "2027-03-27", "2027-05-01", "2027-05-21", "2027-06-20", "2027-06-28", "2027-07-16", "2027-08-15", "2027-09-18", "2027-09-19", "2027-10-11", "2027-10-31", "2027-11-01", "2027-12-08", "2027-12-25"];
const esHabil = (f) => { const d = new Date(f + "T12:00:00Z").getUTCDay(); return d > 0 && d < 6 && !FERIADOS.includes(f); };
const habilAnterior = (f) => { let t = Date.parse(f + "T12:00:00Z"); for (let k = 0; k < 10; k++) { t -= 864e5; const g = new Date(t).toISOString().slice(0, 10); if (esHabil(g)) return g; } return null; };
const hora = (iso) => fmt(iso, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(/^0/, "").replace(/:00$/, ""); // 9-dic (Max, menos IA): "a las 9", "a las 10:30"
function cuandoAviso(iso) {
  const hoy = ymd(Date.now()), dia = ymd(iso), man = ymd(Date.now() + 864e5);
  if (dia === hoy) return `hoy a las ${hora(iso)}`;
  if (dia === man) return `mañana a las ${hora(iso)}`;
  return `el ${fmt(iso, { weekday: "long", day: "numeric" })} a las ${hora(iso)}`;
}
const esManip = (L) => { const wf = L.active_workflow_run?.workflow?.id || "", md = L.metadata || {}; return HOV.includes(wf) || /hovmand|bobina|manipulador/i.test(`${md.campana_ficha || ""} ${md.servicio || ""}`); };
const sinSituacion = (t) => String(t || "").replace(/^SITUACIÓN DE ESTA LLAMADA:[^\n]*\n\n?/, "");
const chileTxt = (t) => { const p = {}; new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t)).forEach((x) => { p[x.type] = x.value; }); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`; };

// Herramientas de Nexor que la API pública no tiene (cambiar la etapa del lead): por su MCP, con la clave del servidor.
async function mcp(env, herramienta, args) {
  if (!env.NEXOR_MCP_KEY) return { error: "sin_clave_mcp" };
  const U = "https://mcp.getnexor.ai/mcp", H0 = { "X-API-Key": env.NEXOR_MCP_KEY, "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
  const r0 = await fetch(U, { method: "POST", headers: H0, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "neisstech-campanas", version: "1" } } }) });
  const sid = r0.headers.get("Mcp-Session-Id"); await r0.text();
  const H1 = { ...H0, ...(sid ? { "Mcp-Session-Id": sid } : {}) };
  await fetch(U, { method: "POST", headers: H1, body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) }).then((x) => x.text()).catch(() => {});
  const r = await fetch(U, { method: "POST", headers: H1, body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: herramienta, arguments: args } }) });
  let t = await r.text(); if (t.includes("data:")) t = t.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).pop();
  try { const d = JSON.parse(t); return d.error ? { error: d.error } : { ok: true, texto: (d.result?.content || []).map((c) => c.text || "").join("") }; } catch { return { error: "respuesta_rara" }; }
}

export async function avisosAntes(env, base) {
  if (!env.NEXOR_API_KEY) return { skipped: "sin_clave" };
  const hNow = +new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(new Date());
  const reg = await env.DB.prepare("SELECT datos FROM docs WHERE tipo = 'config' AND id = 'agenda-avisos'").first();
  const hechos = reg ? JSON.parse(reg.datos) : {};
  const out = { enlaces: [], enviados: [], cancelaciones: [] };
  const leads = {};
  const lead = async (id) => { if (!leads[id]) { const r = await nx(env, `/leads/${id}`); leads[id] = r.d.lead || {}; } return leads[id]; };
  const r = await nx(env, `/meetings?status=scheduled&limit=100`);
  const ms = (r.d.meetings || r.d.items || []).filter((m) => m.starts_at && Date.parse(m.starts_at) > Date.now());
  out.revisadas = ms.length;
  for (const m of ms) {
    const lid = m.lead_id || m.lead?.id; if (!lid) continue;
    const kv = "v:" + m.id; if (!hechos[kv]) hechos[kv] = Date.now();
    const kl = "l:" + m.id + "@" + m.starts_at, ka = "a:" + m.id + "@" + m.starts_at;
    if (hechos[m.id] === "no_manip" || hechos[kl] === "no_manip") continue;
    // 1) Enlace para reagendar, apenas aparece la reunión
    if (!hechos[kl]) {
      const L = await lead(lid), md = L.metadata || {};
      if (!esManip(L)) { hechos[kl] = "no_manip"; continue; }
      const link = await linkCorto(env, { l: lid, m: m.id, w: HOV[0], n: String(L.first_name || "").trim().split(/\s+/)[0], x: Date.parse(m.starts_at) });
      const up = await nx(env, `/leads/${lid}`, "PATCH", { metadata: { ...md, link_reagendar: link, reunion_cuando: cuando(m.starts_at), contexto_campana: sinSituacion(md.contexto_campana) } });
      hechos[kl] = up.ok ? "ok" : "error " + up.status; if (up.ok) { md.link_reagendar = link; out.enlaces.push(m.id); }
    }
    // 2) Aviso de antes
    if (hechos[ka] || String(hechos[m.id] || "").startsWith("enviado")) continue;
    if (hNow < 8 || hNow >= 21) continue;
    const dia = ymd(m.starts_at), hoy = ymd(Date.now()), falta = Date.parse(m.starts_at) - Date.now(), visto = Date.now() - hechos[kv];
    let toca = false;
    if (dia !== hoy) toca = habilAnterior(dia) === hoy && hNow >= 10 && hNow < 17 && visto > 3 * 36e5;
    else toca = ymd(hechos[kv]) === hoy && visto > 3 * 36e5 && falta < 2 * 36e5 && falta > 45 * 6e4;
    if (!toca) continue;
    const L = await lead(lid), md = L.metadata || {};
    if (!esManip(L)) { hechos[ka] = "no_manip"; continue; }
    if (L.do_not_contact || L.is_unsubscribed) { hechos[ka] = "no_contactar"; continue; }
    if (md.maria_reagendo_link && Date.now() - Date.parse(String(md.maria_reagendo_link).slice(0, 24)) < 48 * 36e5) { hechos[ka] = "reagendo_el"; continue; }
    const link = String(md.link_reagendar || "").startsWith(PAGINA_AGENDA) ? md.link_reagendar : await linkCorto(env, { l: lid, m: m.id, w: HOV[0], n: String(L.first_name || "").trim().split(/\s+/)[0], x: Date.parse(m.starts_at) });
    const nombre = String(L.first_name || "").trim().split(/\s+/)[0];
    const wf = L.active_workflow_run?.workflow?.id || "";
    const envio = await nx(env, "/messages", "POST", { lead_id: lid, ...(wf ? { workflow_id: wf } : {}), channel: "whatsapp", template_id: PLANTILLA_ANTES_ID,
      components: [{ type: "body", parameters: [{ type: "text", parameter_name: "nombre", text: nombre && !/^(cliente|desconocido)$/i.test(nombre) ? nombre : "qué tal" }, { type: "text", parameter_name: "cuando", text: cuandoAviso(m.starts_at) }] }] });
    hechos[ka] = envio.ok ? "enviado " + new Date().toISOString() : "error " + envio.status;
    out.enviados.push([m.id, envio.status, envio.ok ? "" : JSON.stringify(envio.d).slice(0, 160)]);
    if (envio.ok) await nx(env, `/leads/${lid}`, "PATCH", { metadata: { ...md, link_reagendar: link, maria_aviso_antes: new Date().toISOString() } });
  }
  // 3) Canceló la reunión
  try { out.cancelaciones = await cancelaciones(env, hechos, lead); } catch (e) { out.cancelaciones = ["error " + String(e).slice(0, 80)]; }
  await env.DB.prepare("INSERT OR REPLACE INTO docs (tipo, id, estado, titulo, datos, version, por, creado, actualizado) VALUES ('config', 'agenda-avisos', 'ok', 'Avisos antes de la reunión', ?, 1, 'cron', ?, ?)")
    .bind(JSON.stringify(hechos), new Date().toISOString(), new Date().toISOString()).run();
  return out;
}

async function cancelaciones(env, hechos, lead) {
  const r = await nx(env, `/meetings?status=cancelled&limit=100`);
  const ms = r.d.meetings || r.d.items || [];
  const out = [];
  const primera = !hechos.c_base;
  for (const m of ms) {
    const kc = "c:" + m.id; if (hechos[kc]) continue;
    if (primera) { hechos[kc] = "base"; continue; }
    hechos[kc] = "visto";
    if (!HOV.includes(m.workflow_id)) { hechos[kc] = "no_manip"; continue; }
    if (Date.parse(m.starts_at) < Date.now() - 36e5) { hechos[kc] = "ya_paso"; continue; }
    const lid = m.lead?.id || m.lead_id; if (!lid) continue;
    const L = await lead(lid), md = L.metadata || {};
    const st = L.active_workflow_run?.current_status?.key || "", wf = L.active_workflow_run?.workflow?.id || "";
    if (md.prueba_limpieza && Date.now() - Date.parse(md.prueba_limpieza) < 3 * 36e5) { hechos[kc] = "prueba"; continue; }
    if (L.do_not_contact || L.is_unsubscribed) { hechos[kc] = "no_contactar"; continue; }
    if (st !== "reunion_agendada" || !HOV.includes(wf)) { hechos[kc] = "ya_retomado:" + st; continue; }
    const otras = await nx(env, `/leads/${lid}/meetings`);
    if ((otras.d.meetings || []).some((x) => x.status === "scheduled" && Date.parse(x.starts_at) > Date.now())) { hechos[kc] = "tiene_otra"; continue; }
    const sit = `SITUACIÓN DE ESTA LLAMADA: CANCELÓ LA REUNIÓN del ${cuando(m.starts_at)}. Llámalo para saber qué pasó (sin reproches) y dejar otra fecha. Sigue la sección CANCELÓ LA REUNIÓN del guion.`;
    await nx(env, `/leads/${lid}`, "PATCH", { metadata: { ...md, contexto_campana: sit + "\n\n" + sinSituacion(md.contexto_campana), maria_cancelo: new Date().toISOString() + " " + m.starts_at,
      maria_seq: "", maria_hov_dia: 0, maria_wa_a: "", maria_wa_inicial: "", maria_llamada_ultima: "", maria_llamada_intentos: 0, maria_llamada_contestada: "", maria_llamadas_total: 0, maria_llamada_programada_meta: chileTxt(Date.now() + 1 * 6e4) } });   // 10-dic (gran flujo): si canceló, María lo llama al tiro; si no contesta, entra al "Se le vuelve a llamar"
    const s = await mcp(env, "set_lead_status", { lead_id: lid, workflow_id: wf, status_key: "llamada_programada", reason: "Canceló la reunión: María lo llama para reagendar" });
    hechos[kc] = s.ok ? "llamada " + new Date().toISOString() : "error_estado " + JSON.stringify(s.error).slice(0, 80);
    out.push([m.id, hechos[kc]]);
  }
  hechos.c_base = hechos.c_base || new Date().toISOString();
  return out;
}

// ── Recordatorios cortos (10-dic, gran flujo Hovmand, Max: "1 día antes, 30 minutos antes y 5 minutos antes; si ya respondió el de 30 no hace
// falta recordarle a los 5") ── corre cada 5 minutos. Solo reuniones de María Hovmand; solo recuerdan, sin preguntas ni instrucciones.
const PLANTILLA_30 = "5f08aceb-6d61-4ad6-be04-3f49caf83155"; // maria_manipuladores_recordatorio_30min_v1 {{nombre}}
const PLANTILLA_5 = "78bfd95f-55da-4eb2-96c7-3c21c588dbb8";  // maria_manipuladores_recordatorio_5min_v1 {{nombre}} {{link}}
export async function recordatoriosCortos(env) {
  if (!env.NEXOR_API_KEY) return { skipped: "sin_clave" };
  const reg = await env.DB.prepare("SELECT datos FROM docs WHERE tipo = 'config' AND id = 'agenda-recordatorios'").first();
  const hechos = reg ? JSON.parse(reg.datos) : {}, out = { enviados: [] };
  const r = await nx(env, `/meetings?status=scheduled&limit=100`);
  const ms = (r.d.meetings || r.d.items || []).filter((m) => HOV.includes(m.workflow_id) && m.starts_at && Date.parse(m.starts_at) - Date.now() > 0 && Date.parse(m.starts_at) - Date.now() < 36 * 6e4);
  for (const m of ms) {
    const falta = (Date.parse(m.starts_at) - Date.now()) / 6e4, lid = m.lead_id || m.lead?.id; if (!lid) continue;
    const k30 = "30:" + m.id + "@" + m.starts_at, k5 = "5:" + m.id + "@" + m.starts_at;
    const tipo = falta > 24 && !hechos[k30] ? 30 : falta <= 8 && !hechos[k5] ? 5 : 0; if (!tipo) continue;
    const L = (await nx(env, `/leads/${lid}`)).d.lead || {};
    if (L.do_not_contact || L.is_unsubscribed) { hechos[k30] = hechos[k5] = "no_contactar"; continue; }
    const nombre = String(L.first_name || "").trim().split(/\s+/)[0], nom = nombre && !/^(cliente|desconocido)$/i.test(nombre) ? nombre : "qué tal";
    if (tipo === 5 && hechos[k30] && String(hechos[k30]).startsWith("enviado")) {
      // Si respondió algo después del de 30 minutos, ya está al tanto: no se le escribe de nuevo
      const h = await nx(env, `/leads/${lid}/history?channel=whatsapp&type=message&limit=5`);
      const t30 = Date.parse(String(hechos[k30]).slice(8));
      if ((h.d.history || []).some((x) => x.direction === "inbound" && Date.parse(x.timestamp) > t30)) { hechos[k5] = "respondio_el_de_30"; continue; }
    }
    let link = "";
    if (tipo === 5) { const md = await nx(env, `/meetings/${m.id}`); link = (md.d.meeting || md.d).meeting_url || ""; if (!link) { hechos[k5] = "sin_link"; continue; } }
    const wf = L.active_workflow_run?.workflow?.id || m.workflow_id;
    const params = [{ type: "text", parameter_name: "nombre", text: nom }].concat(tipo === 5 ? [{ type: "text", parameter_name: "link", text: link }] : []);
    const envio = await nx(env, "/messages", "POST", { lead_id: lid, workflow_id: wf, channel: "whatsapp", template_id: tipo === 30 ? PLANTILLA_30 : PLANTILLA_5, components: [{ type: "body", parameters: params }] });
    hechos[tipo === 30 ? k30 : k5] = envio.ok ? "enviado " + new Date().toISOString() : "error " + envio.status;
    out.enviados.push([m.id, tipo, envio.status]);
  }
  for (const k of Object.keys(hechos)) { const t = Date.parse(k.split("@")[1]); if (t && Date.now() - t > 3 * 864e5) delete hechos[k]; }
  await env.DB.prepare("INSERT OR REPLACE INTO docs (tipo, id, estado, titulo, datos, version, por, creado, actualizado) VALUES ('config', 'agenda-recordatorios', 'ok', 'Recordatorios 30 y 5 min', ?, 1, 'cron', ?, ?)").bind(JSON.stringify(hechos), new Date().toISOString(), new Date().toISOString()).run();
  return out;
}
