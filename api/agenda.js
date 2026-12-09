// Reagendar con un toque (9-dic-2026, Max): antes de la reunión María le pregunta al lead si le sigue acomodando; si quiere cambiarla,
// recibe un link personal (firmado) a esta página. Ve los horarios de los próximos días (libres y ocupados), toca uno y listo:
// la reunión se mueve en Nexor (que avisa al calendario, al ARM y al ejecutivo). No tiene que llenar nada.
// Rutas públicas: GET /agenda/:token (página), GET /agenda/:token/horarios, POST /agenda/:token { starts_at }.
// Cron (cada 15 min): manda el WhatsApp de antes de la reunión a los leads de manipuladores con reunión agendada.
const NX = "https://api.getnexor.ai/api/public";
const HOV = ["40865267-5059-4880-9f0c-1c81f4982692", "9fead8f2-4d55-482c-841c-fb5547e304dd", "f1f364e1-553d-4eb1-8f4f-be7015e0a6a2"];
const PLANTILLA_ANTES_ID = "c8e7086d-2620-4f63-a7ce-fea10d878905"; // maria_manipuladores_antes_reunion_v1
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
const cuando = (iso) => `${fmt(iso, { weekday: "long", day: "numeric", month: "long" })} a las ${fmt(iso, { hour: "2-digit", minute: "2-digit", hour12: false })}`;
const ymd = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(t));
const jsonR = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });

async function reunion(env, tk) {
  const r = await nx(env, `/leads/${tk.l}/meetings`);
  const m = (r.d.meetings || []).find((x) => x.id === tk.m) || null;
  return m;
}

export async function ruta(env, req, seg) {
  const tk = await leerToken(env, seg[1]);
  if (!tk) return seg[2] ? jsonR({ error: "Este link ya no está vigente. Escríbenos por WhatsApp y lo vemos." }, 404) : pagina(null);
  if (req.method === "GET" && !seg[2]) return pagina(seg[1]);
  if (req.method === "GET" && seg[2] === "horarios") {
    const m = await reunion(env, tk); if (!m || m.status !== "scheduled") return jsonR({ error: "Esta reunión ya no está agendada. Escríbenos por WhatsApp y la vemos." }, 404);
    const desde = ymd(Date.now() + 864e5), hasta = ymd(Date.now() + 14 * 864e5);
    const s = await nx(env, `/workflows/${tk.w}/slots?from=${desde}&to=${hasta}`);
    const libres = new Set(); const dias = [];
    for (const d of s.d.days || []) { for (const x of d.slots || []) libres.add(x.starts_at); }
    // Días hábiles con su grilla de 9:00 a 16:00 (cada hora): libre si Nexor lo da como disponible, ocupado si no.
    for (let k = 1; k <= 14 && dias.length < 8; k++) {
      const t = Date.now() + k * 864e5, f = ymd(t), dow = new Date(f + "T12:00:00Z").getUTCDay();
      if (dow === 0 || dow === 6) continue;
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
    return jsonR({ nombre: tk.n || "", actual: m.starts_at, actual_txt: cuando(m.starts_at), dias });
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
<div class="bar" id="bar"><button class="go" id="go"></button></div>
<script>(()=>{const T=${JSON.stringify(token)},c=document.getElementById("c"),bar=document.getElementById("bar"),go=document.getElementById("go");let elegido=null;
if(!T){c.innerHTML='<h1>Este link ya no está vigente</h1><p class="sub">Escríbenos por WhatsApp y vemos otro horario.</p>';return}
const esc=s=>String(s).replace(/[&<>"]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[x]));
fetch(location.pathname.replace(/\\/$/,"")+"/horarios").then(r=>r.json()).then(d=>{if(d.error){c.innerHTML='<h1>'+esc(d.error)+'</h1>';return}
c.innerHTML='<h1>'+(d.nombre?esc(d.nombre)+', elige':'Elige')+' otro horario</h1><p class="sub">Tu reunión está para el '+esc(d.actual_txt)+'. Toca el horario que te acomode y listo.</p><div class="ley"><span>Libre</span><span>Ocupado</span></div>'+
d.dias.map(x=>'<div class="dia"><b>'+esc(x.nombre)+'</b><div class="hs">'+x.horas.map(h=>'<button class="h" '+(h.starts_at?'data-s="'+h.starts_at+'" data-t="'+esc(x.nombre+' a las '+h.hora)+'"':'disabled')+'>'+h.hora+'</button>').join("")+'</div></div>').join("");
c.querySelectorAll(".h[data-s]").forEach(b=>b.onclick=()=>{c.querySelectorAll(".h.on").forEach(x=>x.classList.remove("on"));b.classList.add("on");elegido=b.dataset.s;go.textContent="Cambiar al "+b.dataset.t;bar.classList.add("on")});});
go.onclick=()=>{if(!elegido)return;go.disabled=true;go.textContent="Cambiando…";fetch(location.pathname.replace(/\\/$/,""),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({starts_at:elegido})}).then(r=>r.json()).then(d=>{
if(d.ok){bar.classList.remove("on");c.innerHTML='<div class="ok"><i>✓</i><h1>Listo, quedó el '+esc(d.txt)+'</h1><p class="sub">Te llega la invitación nueva al correo.</p></div>'}else{go.disabled=false;go.textContent="Elegir otro";c.insertAdjacentHTML("afterbegin",'<p class="err">'+esc(d.error)+'</p>')}})}})();</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

// ── Cron: WhatsApp de antes de la reunión (manipuladores) ──
// Una vez por reunión: si la reunión es mañana o más adelante, sale el día hábil anterior entre 10:00 y 17:00; si se agendó para el mismo día
// o para muy pronto, sale 2 horas antes (nunca si faltan menos de 45 minutos). Nunca de 21:00 a 8:00.
export async function avisosAntes(env, base) {
  if (!env.NEXOR_API_KEY) return { skipped: "sin_clave" };
  const hNow = +new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(new Date());
  if (hNow < 8 || hNow >= 21) return { skipped: "noche" };
  const reg = await env.DB.prepare("SELECT datos FROM docs WHERE tipo = 'config' AND id = 'agenda-avisos'").first();
  const hechos = reg ? JSON.parse(reg.datos) : {};
  const r = await nx(env, `/meetings?status=scheduled&limit=100`);
  const ms = (r.d.meetings || r.d.items || []).filter((m) => m.starts_at && Date.parse(m.starts_at) > Date.now());
  const out = { revisadas: ms.length, enviados: [] };
  for (const m of ms) {
    if (hechos[m.id]) continue;
    const falta = Date.parse(m.starts_at) - Date.now();
    const mañana = ymd(m.starts_at) !== ymd(Date.now());
    const toca = mañana ? (falta < 30 * 36e5 && hNow >= 10 && hNow < 17) : (falta < 2 * 36e5 && falta > 45 * 6e4);
    if (!toca) continue;
    const lid = m.lead_id || m.lead?.id; if (!lid) continue;
    const ld = await nx(env, `/leads/${lid}`); const L = ld.d.lead || {}, md = L.metadata || {};
    const wf = L.active_workflow_run?.workflow?.id || "";
    if (!(HOV.includes(wf) || /hovmand|bobina|manipulador/i.test(`${md.campana_ficha || ""} ${md.servicio || ""}`))) { hechos[m.id] = "no_manip"; continue; }
    if (L.do_not_contact || L.is_unsubscribed) { hechos[m.id] = "no_contactar"; continue; }
    const tk = await firmarAgenda(env, { l: lid, m: m.id, w: HOV[0], n: String(L.first_name || "").trim().split(/\s+/)[0], x: Date.parse(m.starts_at) });
    const link = `${base}/agenda/${tk}`;
    const nombre = String(L.first_name || "").trim().split(/\s+/)[0];
    const cuandoTxt = mañana ? `mañana a las ${fmt(m.starts_at, { hour: "2-digit", minute: "2-digit", hour12: false })}` : `hoy a las ${fmt(m.starts_at, { hour: "2-digit", minute: "2-digit", hour12: false })}`;
    const envio = await nx(env, "/messages", "POST", { lead_id: lid, ...(wf ? { workflow_id: wf } : {}), channel: "whatsapp", template_id: PLANTILLA_ANTES_ID,
      components: [{ type: "body", parameters: [{ type: "text", parameter_name: "nombre", text: nombre || "qué tal" }, { type: "text", parameter_name: "cuando", text: cuandoTxt }, { type: "text", parameter_name: "link", text: link }] }] });
    hechos[m.id] = envio.ok ? "enviado " + new Date().toISOString() : "error " + envio.status;
    out.enviados.push([m.id, envio.status, envio.ok ? "" : JSON.stringify(envio.d).slice(0, 160)]);
    if (envio.ok) await nx(env, `/leads/${lid}`, "PATCH", { metadata: { ...md, link_reagendar: link, maria_aviso_antes: new Date().toISOString() } });
  }
  await env.DB.prepare("INSERT OR REPLACE INTO docs (tipo, id, estado, titulo, datos, version, por, creado, actualizado) VALUES ('config', 'agenda-avisos', 'ok', 'Avisos antes de la reunión', ?, 1, 'cron', ?, ?)")
    .bind(JSON.stringify(hechos), new Date().toISOString(), new Date().toISOString()).run();
  return out;
}
