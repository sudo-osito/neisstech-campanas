// API del Sistema de Medición y Presentación de Marketing · Neisstech (sudo-osito.github.io/neisstech-campanas).
// Cerebro: ~/.claude/trabajo/30-clientes/neisstech/sistema-medicion/05-arquitectura.md
//
// Rutas
//   POST /auth                       clave del equipo + nombre → sesión firmada (30 días)
//   POST /ingest                     recolector diario (Bearer INGEST_TOKEN): Meta + ARM + Zoho ya cruzados
//   GET  /datos                      todo lo que necesita el motor de métricas (con sesión)
//   GET|PUT|DELETE /doc/:tipo/:id    planes, informes, costos, fichas (con sesión; PUT con versión para no pisar ediciones)
//   GET  /docs?tipo=plan             lista de documentos
//   POST /enlaces · /enlaces/:t/revocar · GET /enlaces?ref=   enlaces de gerencia
//   GET  /comentarios?tipo=&ref= · POST /comentarios · POST /comentarios/:id/resolver
//   GET  /sugerencias?plan= · POST /sugerencias/:id/estado     carril de la IA (nunca escribe en los campos)
//   POST /medios (cuerpo crudo) · GET /m/:clave (público por clave aleatoria, con Range)
//   GET  /p/:token · POST /p/:token/comentar · POST /p/:token/decision   vista de gerencia, sin clave
//   POST /mcp                        servidor MCP para Claude (Bearer IA_TOKEN): leer planes y métricas, dejar sugerencias
//   /org/*                           Sistema Orgánico (redes, bandeja y respuestas): ver organico.js
//   cron 10:40 UTC                   recolección diaria de redes; cada 30 min solo la bandeja
import * as ORG from "./organico.js";
import * as MARIA from "./maria.js";
import * as FLUJO from "./flujo.js";
import * as AGENDA from "./agenda.js";
const ORIGENES = ["https://sudo-osito.github.io", "http://localhost:4400"];
const TIPOS = new Set(["plan", "informe", "costos", "ficha", "config"]);
const TROZO = 20 * 1024 * 1024;
const cors = (o) => ({ "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0], "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Nombre", "Access-Control-Expose-Headers": "Content-Range, Accept-Ranges", "Access-Control-Max-Age": "86400", "Vary": "Origin" });
const json = (d, s = 200, o = "") => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", ...cors(o) } });
const enc = new TextEncoder();
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function sha(t) { const b = await crypto.subtle.digest("SHA-256", enc.encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
function igual(a, b) { if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function hmac(env, t) { const k = await crypto.subtle.importKey("raw", enc.encode(env.SESION_SECRETO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(t)))); }
async function firmar(env, datos) { const p = b64u(enc.encode(JSON.stringify(datos))); return p + "." + (await hmac(env, p)); }
async function sesion(env, req) {
  const t = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const [p, f] = t.split(".");
  if (!p || !f || !igual(f, await hmac(env, p))) return null;
  try { const d = JSON.parse(new TextDecoder().decode(deB64u(p))); return d.e > Date.now() ? d : null; } catch { return null; }
}
const ahora = () => new Date().toISOString();
const hoyCL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
const uid = () => crypto.randomUUID();
const txt = (v, n = 20000) => String(v ?? "").slice(0, n);
async function lote(db, stmts) { for (let i = 0; i < stmts.length; i += 80) await db.batch(stmts.slice(i, i + 80)); }
const parse = (r) => (r ? { ...r, datos: JSON.parse(r.datos) } : null);

// ── Ingesta diaria ────────────────────────────────────────────────────────────
async function ingestar(env, b) {
  const db = env.DB, f = hoyCL(), st = [];
  const plat = b.plataforma || "meta";
  st.push(db.prepare("DELETE FROM campanas WHERE plataforma = ?").bind(plat), db.prepare("DELETE FROM anuncios WHERE plataforma = ?").bind(plat));
  for (const c of b.campanas || []) st.push(db.prepare("INSERT OR REPLACE INTO campanas (id, plataforma, datos) VALUES (?, ?, ?)").bind(String(c.id), plat, JSON.stringify(c)));
  for (const a of b.anuncios || []) st.push(db.prepare("INSERT OR REPLACE INTO anuncios (id, plataforma, campana_id, datos) VALUES (?, ?, ?, ?)").bind(String(a.id), plat, String(a.campana_id), JSON.stringify(a)));
  for (const m of b.metricas || []) st.push(db.prepare("INSERT OR REPLACE INTO metricas_dia (fecha, anuncio_id, gasto, imp, alcance, clics, lpv, leads, v3s, thru) VALUES (?,?,?,?,?,?,?,?,?,?)").bind(m.f, String(m.a), +m.g || 0, +m.i || 0, +m.r || 0, +m.c || 0, +m.v || 0, +m.l || 0, +m.h || 0, +m.t || 0));
  for (const p of b.alcance || []) st.push(db.prepare("INSERT OR REPLACE INTO alcance_periodo (periodo, nivel, ref, alcance, imp) VALUES (?,?,?,?,?)").bind(p.periodo, p.nivel, String(p.ref), +p.alcance || 0, +p.imp || 0));
  if (b.leads) {
    const prev = new Map((await db.prepare("SELECT id, columna FROM leads").all()).results.map((r) => [r.id, r.columna]));
    st.push(db.prepare("DELETE FROM leads"));
    for (const l of b.leads) {
      st.push(db.prepare("INSERT OR REPLACE INTO leads (id, columna, datos) VALUES (?, ?, ?)").bind(String(l.id), l.columna || "", JSON.stringify(l)));
      if (prev.get(String(l.id)) !== (l.columna || "")) st.push(db.prepare("INSERT OR REPLACE INTO lead_hist (lead_id, fecha, columna) VALUES (?, ?, ?)").bind(String(l.id), f, l.columna || ""));
    }
  }
  if (b.negocios) {
    const prev = new Map((await db.prepare("SELECT id, etapa FROM negocios").all()).results.map((r) => [r.id, r.etapa]));
    st.push(db.prepare("DELETE FROM negocios"));
    for (const n of b.negocios) {
      st.push(db.prepare("INSERT OR REPLACE INTO negocios (id, etapa, datos) VALUES (?, ?, ?)").bind(String(n.id), n.etapa || "", JSON.stringify(n)));
      if (prev.get(String(n.id)) !== (n.etapa || "")) st.push(db.prepare("INSERT OR REPLACE INTO negocio_hist (negocio_id, fecha, etapa) VALUES (?, ?, ?)").bind(String(n.id), f, n.etapa || ""));
    }
  }
  if (b.reuniones) {   // reuniones de Nexor + calendario del ARM; el estado se guarda en el historial solo cuando cambia
    const prev = new Map((await db.prepare("SELECT id, estado FROM reuniones").all()).results.map((r) => [r.id, r.estado]));
    st.push(db.prepare("DELETE FROM reuniones"));
    for (const r of b.reuniones) {
      st.push(db.prepare("INSERT OR REPLACE INTO reuniones (id, estado, datos) VALUES (?, ?, ?)").bind(String(r.id), r.estado || "", JSON.stringify(r)));
      if (prev.get(String(r.id)) !== (r.estado || "")) st.push(db.prepare("INSERT OR REPLACE INTO reunion_hist (reunion_id, fecha, estado) VALUES (?, ?, ?)").bind(String(r.id), f, r.estado || ""));
    }
  }
  if (b.catalogo) st.push(db.prepare("INSERT OR REPLACE INTO docs (tipo, id, estado, titulo, datos, version, por, creado, actualizado) VALUES ('config', 'catalogo', 'ok', 'Catálogo de servicios (ARM)', ?, 1, 'recolector', ?, ?)").bind(JSON.stringify(b.catalogo), ahora(), ahora()));
  const resumen = { campanas: (b.campanas || []).length, anuncios: (b.anuncios || []).length, metricas: (b.metricas || []).length, leads: (b.leads || []).length, negocios: (b.negocios || []).length, reuniones: (b.reuniones || []).length, fuente: b.fuente || {} };
  st.push(db.prepare("INSERT INTO ingestas (en, resumen) VALUES (?, ?)").bind(ahora(), JSON.stringify(resumen)));
  await lote(db, st);
  // Fichas antiguas del KV → documentos (una sola vez)
  const hay = await db.prepare("SELECT COUNT(*) n FROM docs WHERE tipo = 'ficha'").first();
  if (!hay.n) {
    const viejas = (await env.FICHAS.get("fichas", "json")) || {};
    await lote(db, Object.entries(viejas).map(([id, d]) => db.prepare("INSERT OR IGNORE INTO docs (tipo, id, estado, titulo, datos, version, por, creado, actualizado) VALUES ('ficha', ?, 'ok', '', ?, 1, ?, ?, ?)").bind(id, JSON.stringify(d), d.por || "", d.en || ahora(), d.en || ahora())));
  }
  return resumen;
}

async function todo(env) {
  const db = env.DB;
  const [c, a, m, al, l, n, lh, nh, ing, cat, re] = await db.batch([
    db.prepare("SELECT datos FROM campanas"), db.prepare("SELECT datos FROM anuncios"),
    db.prepare("SELECT fecha f, anuncio_id a, gasto g, imp i, alcance r, clics c, lpv v, leads l, v3s h, thru t FROM metricas_dia ORDER BY fecha"),
    db.prepare("SELECT * FROM alcance_periodo"), db.prepare("SELECT datos FROM leads"), db.prepare("SELECT datos FROM negocios"),
    db.prepare("SELECT lead_id l, fecha f, columna c FROM lead_hist ORDER BY fecha"), db.prepare("SELECT negocio_id n, fecha f, etapa e FROM negocio_hist ORDER BY fecha"),
    db.prepare("SELECT en, resumen FROM ingestas ORDER BY id DESC LIMIT 1"), db.prepare("SELECT datos FROM docs WHERE tipo = 'config' AND id = 'catalogo'"),
    db.prepare("SELECT datos FROM reuniones"),
  ]);
  const p = (r) => r.results.map((x) => JSON.parse(x.datos));
  return { campanas: p(c), anuncios: p(a), metricas: m.results, alcance: al.results, leads: p(l), negocios: p(n), lead_hist: lh.results, negocio_hist: nh.results,
    ingesta: ing.results[0] ? { en: ing.results[0].en, ...JSON.parse(ing.results[0].resumen) } : null, catalogo: cat.results[0] ? JSON.parse(cat.results[0].datos) : [], reuniones: p(re) };
}

// ── Documentos ────────────────────────────────────────────────────────────────
async function leerDoc(env, tipo, id) { return parse(await env.DB.prepare("SELECT * FROM docs WHERE tipo = ? AND id = ?").bind(tipo, id).first()); }
async function guardarDoc(env, tipo, id, b, por) {
  const act = await env.DB.prepare("SELECT version FROM docs WHERE tipo = ? AND id = ?").bind(tipo, id).first();
  if (act && b.version != null && +b.version !== act.version) return { conflicto: true, version: act.version };
  const datos = JSON.stringify(b.datos ?? {});
  if (datos.length > 1_800_000) return { error: "Documento demasiado grande" };
  const v = act ? act.version + 1 : 1, t = ahora();
  if (act) await env.DB.prepare("UPDATE docs SET estado = ?, titulo = ?, datos = ?, version = ?, por = ?, actualizado = ? WHERE tipo = ? AND id = ?").bind(txt(b.estado, 40), txt(b.titulo, 200), datos, v, por, t, tipo, id).run();
  else await env.DB.prepare("INSERT INTO docs (tipo, id, estado, titulo, datos, version, por, creado, actualizado) VALUES (?,?,?,?,?,?,?,?,?)").bind(tipo, id, txt(b.estado, 40), txt(b.titulo, 200), datos, v, por, t, t).run();
  return { ok: true, version: v, actualizado: t, por };
}
// Lo que ve gerencia: sin configuración técnica.
function vistaPublica(doc) {
  if (doc.tipo !== "plan") return doc;
  const d = structuredClone(doc.datos); delete d.tecnica; delete d.notas_presentacion;   // las notas del presentador son del equipo
  for (const p of d.piezas || []) { delete p.tecnica; for (const k of Object.keys(p.autor || {})) if (p.autor[k]?.ia) delete p.autor[k].ia; }
  return { ...doc, datos: d };
}

// ── Medios (KV en trozos, Range para video) ───────────────────────────────────
async function subirMedio(env, req, por) {
  const tipo = (req.headers.get("Content-Type") || "").split(";")[0];
  if (!/^(image|video)\//.test(tipo)) return { error: "Solo imágenes o videos" };
  const buf = new Uint8Array(await req.arrayBuffer());
  if (!buf.length) return { error: "Archivo vacío" };
  if (buf.length > 95 * 1024 * 1024) return { error: "Máximo 95 MB por archivo" };
  const clave = uid(), partes = Math.ceil(buf.length / TROZO);
  for (let i = 0; i < partes; i++) await env.MEDIOS.put(`${clave}:${i}`, buf.subarray(i * TROZO, (i + 1) * TROZO));
  const nombre = txt(decodeURIComponent(req.headers.get("X-Nombre") || "archivo"), 200);
  await env.DB.prepare("INSERT INTO medios (clave, nombre, tipo, bytes, partes, por, en) VALUES (?,?,?,?,?,?,?)").bind(clave, nombre, tipo, buf.length, partes, por, ahora()).run();
  return { clave, tipo, bytes: buf.length, nombre };
}
// Miniatura de un medio (JPEG de ~480 px): la generan el navegador al subir o herramientas/miniaturas.mjs para lo antiguo.
// Las listas y grillas usan esto en vez del archivo original (que puede pesar 15 MB).
async function servirMini(env, clave, o) {
  const b = await env.MEDIOS.get(`mini:${clave}`, "arrayBuffer");
  if (!b) return new Response("Sin miniatura", { status: 404, headers: cors(o) });
  return new Response(b, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable", ...cors(o) } });
}
async function subirMini(env, req, clave) {
  if (!/^[0-9a-f-]{36}$/i.test(clave)) return { error: "Clave inválida" };
  if (!(await env.DB.prepare("SELECT 1 FROM medios WHERE clave = ?").bind(clave).first())) return { error: "Ese medio no existe" };
  const b = await req.arrayBuffer(); if (!b.byteLength || b.byteLength > 600 * 1024) return { error: "La miniatura debe pesar menos de 600 KB" };
  await env.MEDIOS.put(`mini:${clave}`, b); return { ok: true };
}
// /datos armado una sola vez por actualización: la clave lleva el id de la última ingesta y la versión del catálogo,
// así que cambia sola cuando entran datos nuevos (nunca sirve datos viejos).
async function datosCache(env) {
  const [ing, cat] = await env.DB.batch([env.DB.prepare("SELECT MAX(id) id FROM ingestas"), env.DB.prepare("SELECT version FROM docs WHERE tipo = 'config' AND id = 'catalogo'")]);
  const k = `datos:${ing.results[0]?.id || 0}:${cat.results[0]?.version || 0}`;
  const hit = await env.MEDIOS.get(k); if (hit) return hit;
  const txt = JSON.stringify(await todo(env)); await env.MEDIOS.put(k, txt, { expirationTtl: 3 * 86400 }); return txt;
}
async function servirMedio(env, req, clave, o) {
  const m = await env.DB.prepare("SELECT * FROM medios WHERE clave = ?").bind(clave).first();
  if (!m) return new Response("No existe", { status: 404, headers: cors(o) });
  const total = m.bytes; let ini = 0, fin = total - 1, parcial = false;
  const r = /bytes=(\d*)-(\d*)/.exec(req.headers.get("Range") || "");
  if (r) { parcial = true; if (r[1] === "") { ini = Math.max(0, total - +r[2]); } else { ini = +r[1]; if (r[2] !== "") fin = Math.min(+r[2], total - 1); } if (ini > fin || ini >= total) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}`, ...cors(o) } }); }
  const out = new Uint8Array(fin - ini + 1); let pos = 0;
  for (let i = Math.floor(ini / TROZO); i <= Math.floor(fin / TROZO); i++) {
    const t = new Uint8Array(await env.MEDIOS.get(`${clave}:${i}`, "arrayBuffer")); const base = i * TROZO;
    const a = Math.max(ini, base) - base, b = Math.min(fin, base + t.length - 1) - base; out.set(t.subarray(a, b + 1), pos); pos += b - a + 1;
  }
  const h = { "Content-Type": m.tipo, "Accept-Ranges": "bytes", "Content-Length": String(out.length), "Cache-Control": "private, max-age=31536000, immutable", "X-Robots-Tag": "noindex", ...cors(o) };   // la clave es única y el archivo nunca cambia
  if (parcial) h["Content-Range"] = `bytes ${ini}-${fin}/${total}`;
  return new Response(out, { status: parcial ? 206 : 200, headers: h });
}

// ── MCP (Claude asiste: lee y sugiere, nunca escribe en los campos) ───────────
const HERRAMIENTAS = [
  { name: "planes", description: "Lista los planes de campaña (id, título, estado, servicio y número de piezas).", inputSchema: { type: "object", properties: {} } },
  { name: "plan", description: "Lee un plan completo con sus piezas (estrategia, ángulo, cargo, área, hooks, caption, guion) y las sugerencias ya hechas.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "sugerir", description: "Deja una SUGERENCIA para un campo de una pieza. No escribe en la pieza: una persona la ve en el editor, la toma y la edita. Campos: estrategia, angulo, cargo, area, hook, caption, guion.", inputSchema: { type: "object", properties: { plan_id: { type: "string" }, pieza_id: { type: "string" }, campo: { type: "string", enum: ["estrategia", "angulo", "cargo", "area", "hook", "caption", "guion"] }, texto: { type: "string" }, por_que: { type: "string" } }, required: ["plan_id", "pieza_id", "campo", "texto"] } },
  { name: "resumen_metricas", description: "Resumen por campaña y anuncio: gasto, impresiones, clics, leads y lo que llegaron a ser en el ARM y en Zoho (reunión hecha, negocio, ganado y venta).", inputSchema: { type: "object", properties: {} } },
];
// ── El gran flujo del lead, editable en vivo (10-dic, Max: "conectarte con MCP y modificar en tiempo real") ──
// Documento config/flujo-diagrama-<servicio> con { NODOS, FLECHAS, ETAPAS, BLOQUES } (mismo formato que app/flujo-diagrama-datos.js).
// La página del flujo lo consulta cada 3 s y se redibuja sola.
const FLUJO_TOOLS = [
  { name: "flujo_ver", description: "Lee el gran flujo del lead (diagrama de la página Flujo): NODOS {id, c columna (0 = camino central), r fila, k forma: ini|fin|acc|llam|dec|esp|wa|mail|ev, t título, s bajada, logos, ic, ref, est, tono, notas}, FLECHAS [desde, hasta, etiqueta, {s,e lados r|l|t|b}], ETAPAS (franjas por filas) y BLOQUES (recuadros de rodeos).", inputSchema: { type: "object", properties: { servicio: { type: "string", description: "hovmand por defecto" } } } },
  { name: "flujo_cambiar", description: "Cambia el gran flujo EN VIVO (la página se redibuja sola en segundos). cambios = lista en orden de: {op:'nodo', id, ...campos} crea o actualiza (campo null = se borra) · {op:'quitar_nodo', id} (también sus flechas) · {op:'flecha', de, a, t?, s?, e?} crea o actualiza la flecha de→a · {op:'quitar_flecha', de, a} · {op:'mover', ids:[...]|'todos', dr, dc, desde_fila?} corre formas · {op:'etapa', t, ...campos} / {op:'bloque', t, ...campos} crea o actualiza por título · {op:'quitar_etapa'|'quitar_bloque', t}. Avisa si dos formas quedan en la misma celda o si una flecha apunta a algo que no existe.", inputSchema: { type: "object", properties: { servicio: { type: "string" }, cambios: { type: "array", items: { type: "object" } }, nota: { type: "string" } }, required: ["cambios"] } },
  { name: "flujo_reemplazar", description: "Reemplaza el gran flujo completo con { NODOS, FLECHAS, ETAPAS, BLOQUES }. Para cambios chicos usa flujo_cambiar.", inputSchema: { type: "object", properties: { servicio: { type: "string" }, datos: { type: "object" } }, required: ["datos"] } },
];
const flujoId = (a) => "flujo-diagrama-" + String(a.servicio || "hovmand").replace(/[^\w-]/g, "");
function revisarFlujo(D) {
  const av = [], ids = new Set(), celda = {};
  for (const n of D.NODOS || []) { if (ids.has(n.id)) av.push(`id repetido: ${n.id}`); ids.add(n.id); const k = n.c + "," + n.r; if (celda[k]) av.push(`${n.id} y ${celda[k]} quedan en la misma celda (c ${n.c}, r ${n.r})`); celda[k] = n.id; }
  for (const f of D.FLECHAS || []) for (const x of [f[0], f[1]]) if (!ids.has(x)) av.push(`la flecha ${f[0]} → ${f[1]} apunta a ${x}, que no existe`);
  return av;
}
function aplicarCambios(D, cambios) {
  D.NODOS ||= []; D.FLECHAS ||= []; D.ETAPAS ||= []; D.BLOQUES ||= [];
  const limpia = (o) => { for (const k of Object.keys(o)) if (o[k] === null) delete o[k]; return o; };
  for (const c of cambios || []) { const { op, ...x } = c;
    if (op === "nodo") { const n = D.NODOS.find((y) => y.id === x.id); if (n) limpia(Object.assign(n, x)); else D.NODOS.push(limpia({ c: 0, r: 0, k: "acc", t: "", ...x })); }
    else if (op === "quitar_nodo") { D.NODOS = D.NODOS.filter((y) => y.id !== x.id); D.FLECHAS = D.FLECHAS.filter((f) => f[0] !== x.id && f[1] !== x.id); }
    else if (op === "flecha") { const i = D.FLECHAS.findIndex((f) => f[0] === x.de && f[1] === x.a); const pista = x.s || x.e ? { ...(x.s ? { s: x.s } : {}), ...(x.e ? { e: x.e } : {}) } : null;
      const f = [x.de, x.a, x.t ?? (i >= 0 ? D.FLECHAS[i][2] : ""), ...(pista ? [pista] : i >= 0 && D.FLECHAS[i][3] && x.s !== null ? [D.FLECHAS[i][3]] : [])]; if (i >= 0) D.FLECHAS[i] = f; else D.FLECHAS.push(f); }
    else if (op === "quitar_flecha") D.FLECHAS = D.FLECHAS.filter((f) => !(f[0] === x.de && f[1] === x.a));
    else if (op === "mover") { for (const n of D.NODOS) if ((x.ids === "todos" || (x.ids || []).includes(n.id)) && (x.desde_fila == null || n.r >= x.desde_fila)) { n.r += +x.dr || 0; n.c += +x.dc || 0; } }
    else if (op === "etapa" || op === "bloque") { const L = op === "etapa" ? D.ETAPAS : D.BLOQUES, e = L.find((y) => y.t === x.t); if (e) limpia(Object.assign(e, x.nuevo_t ? { ...x, t: x.nuevo_t } : x)); else L.push(limpia(x)); }
    else if (op === "quitar_etapa") D.ETAPAS = D.ETAPAS.filter((y) => y.t !== x.t);
    else if (op === "quitar_bloque") D.BLOQUES = D.BLOQUES.filter((y) => y.t !== x.t);
    else throw new Error("Operación desconocida: " + op);
  }
  return D;
}
async function mcpFlujo(env, name, a) {
  if (!["flujo_ver", "flujo_cambiar", "flujo_reemplazar"].includes(name)) return null;
  const id = flujoId(a), doc = await leerDoc(env, "config", id);
  if (name === "flujo_ver") return doc ? { version: doc.version, actualizado: doc.actualizado, por: doc.por, ...doc.datos } : "Todavía no hay flujo guardado para este servicio.";
  const D = name === "flujo_reemplazar" ? a.datos : aplicarCambios(JSON.parse(JSON.stringify(doc?.datos || {})), a.cambios);
  const avisos = revisarFlujo(D);
  const r = await guardarDoc(env, "config", id, { datos: D, titulo: "Flujo del lead · " + (a.servicio || "hovmand"), estado: "vigente", version: doc?.version }, "Claude" + (a.nota ? " · " + txt(a.nota, 80) : ""));
  return { ...r, nodos: D.NODOS.length, flechas: D.FLECHAS.length, avisos };
}
async function mcp(env, b) {
  const r = (result) => ({ jsonrpc: "2.0", id: b.id, result });
  if (b.method === "initialize") return r({ protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "neisstech-marketing", version: "1.0.0" }, instructions: "Sistema de Medición y Presentación de Neisstech (Marketing) y Sistema Orgánico (redes). La IA solo SUGIERE: los textos de campaña y las respuestas a comentarios o mensajes los escribe una persona. Antes de sugerir, lee el plan y el cerebro de Neisstech Content (voz de Bastián, escena de terreno, nada de hooks de anuncio)." });
  if (b.method === "notifications/initialized") return null;
  if (b.method === "tools/list") return r({ tools: [...HERRAMIENTAS, ...FLUJO_TOOLS, ...ORG.HERRAMIENTAS_ORG] });
  if (b.method !== "tools/call") return { jsonrpc: "2.0", id: b.id, error: { code: -32601, message: "Método no soportado" } };
  const { name, arguments: a = {} } = b.params || {};
  const out = (x) => r({ content: [{ type: "text", text: typeof x === "string" ? x : JSON.stringify(x, null, 1) }] });
  if (name === "planes") return out((await env.DB.prepare("SELECT id, titulo, estado, actualizado, datos FROM docs WHERE tipo = 'plan' ORDER BY actualizado DESC").all()).results.map((p) => { const d = JSON.parse(p.datos); return { id: p.id, titulo: p.titulo, estado: p.estado, servicio: d.servicio, piezas: (d.piezas || []).length, actualizado: p.actualizado }; }));
  if (name === "plan") { const d = await leerDoc(env, "plan", String(a.id)); if (!d) return out("No existe ese plan"); const s = (await env.DB.prepare("SELECT * FROM sugerencias WHERE plan_id = ?").bind(String(a.id)).all()).results; return out({ ...d, sugerencias: s }); }
  if (name === "sugerir") {
    const d = await leerDoc(env, "plan", String(a.plan_id)); if (!d) return out("No existe ese plan");
    if (!(d.datos.piezas || []).some((p) => p.id === a.pieza_id)) return out("No existe esa pieza en el plan");
    const id = uid(); await env.DB.prepare("INSERT INTO sugerencias (id, plan_id, pieza_id, campo, texto, fuente, en, estado) VALUES (?,?,?,?,?,?,?, 'nueva')").bind(id, String(a.plan_id), String(a.pieza_id), String(a.campo), txt(a.texto, 8000), txt(a.por_que || "Claude", 600), ahora()).run();
    return out({ ok: true, id, nota: "Quedó como sugerencia. Una persona la verá en el editor." });
  }
  if (name === "resumen_metricas") {
    const d = await todo(env); const por = {};
    for (const m of d.metricas) { const x = (por[m.a] ||= { gasto: 0, imp: 0, clics: 0, leads_meta: 0 }); x.gasto += m.g; x.imp += m.i; x.clics += m.c; x.leads_meta += m.l; }
    return out(d.anuncios.map((a) => { const L = d.leads.filter((l) => l.anuncio_id === a.id); return { campana: d.campanas.find((c) => c.id === a.campana_id)?.nombre, anuncio: a.nombre, tipo: a.tipo, ...por[a.id], leads_arm: L.length, reunion_hecha: L.filter((l) => l.llego?.terminada).length, negocio: L.filter((l) => l.llego?.negocio).length, ganados: L.filter((l) => l.llego?.ganado).length }; }));
  }
  try { const fl = await mcpFlujo(env, name, a); if (fl != null) return out(fl); } catch (e) { return out("No se pudo: " + e.message); }
  const org = await ORG.mcpOrg(env, name, a); if (org != null) return out(org);
  return out("Herramienta desconocida");
}

export default {
  async fetch(req, env, ctx) {
    const o = req.headers.get("Origin") || "";
    // 9-dic: la página de agenda vive en neisstech.com (tema de Shopify) y llama a /agenda/* desde ahí.
    const NEISS = ["https://www.neisstech.com", "https://neisstech.com"];
    const corsAgenda = { "Access-Control-Allow-Origin": NEISS.includes(o) ? o : NEISS[0], "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
    if (req.method === "OPTIONS" && new URL(req.url).pathname.startsWith("/agenda/")) return new Response(null, { headers: corsAgenda });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(o) });
    const url = new URL(req.url), p = url.pathname.replace(/\/+$/, "") || "/", seg = p.split("/").filter(Boolean);
    const cuerpo = async () => { try { return await req.json(); } catch { return null; } };
    try {
      // ── Público ──
      if (req.method === "GET" && seg[0] === "m" && seg[1] && seg[2] === "mini") return servirMini(env, seg[1], o);
      if (req.method === "GET" && seg[0] === "m" && seg[1]) return servirMedio(env, req, seg[1], o);
      if (seg[0] === "p" && seg[1]) {
        const e = await env.DB.prepare("SELECT * FROM enlaces WHERE token = ? AND activo = 1").bind(seg[1]).first();
        if (!e) return json({ error: "Este enlace no existe o fue revocado" }, 404, o);
        if (req.method === "GET" && !seg[2]) {
          const d = await leerDoc(env, e.tipo, e.ref); if (!d) return json({ error: "El documento ya no existe" }, 404, o);
          const com = (await env.DB.prepare("SELECT id, pieza, texto, por, rol, en, resuelto FROM comentarios WHERE tipo = ? AND ref = ? ORDER BY en").bind(e.tipo, e.ref).all()).results;
          return json({ tipo: e.tipo, doc: vistaPublica(d), comentarios: com }, 200, o);
        }
        if (req.method === "POST" && seg[2] === "comentar") {
          const b = await cuerpo(); if (!b?.texto?.trim() || !b?.nombre?.trim()) return json({ error: "Falta nombre o comentario" }, 400, o);
          const c = { id: uid(), pieza: txt(b.pieza, 80), texto: txt(b.texto, 4000), por: txt(b.nombre, 80), rol: "gerencia", en: ahora() };
          await env.DB.prepare("INSERT INTO comentarios (id, tipo, ref, pieza, texto, por, rol, en) VALUES (?,?,?,?,?,?,?,?)").bind(c.id, e.tipo, e.ref, c.pieza, c.texto, c.por, c.rol, c.en).run();
          return json({ ok: true, comentario: c }, 200, o);
        }
        if (req.method === "POST" && seg[2] === "decision" && e.tipo === "plan") {
          const b = await cuerpo(); const dec = b?.decision === "aprobado" ? "aprobado" : b?.decision === "cambios" ? "cambios" : null;
          if (!dec || !b?.nombre?.trim()) return json({ error: "Falta nombre o decisión" }, 400, o);
          const d = await leerDoc(env, "plan", e.ref); if (!d) return json({ error: "El plan ya no existe" }, 404, o);
          const rev = { decision: dec, por: txt(b.nombre, 80), nota: txt(b.nota, 4000), en: ahora() };
          d.datos.revisiones = [...(d.datos.revisiones || []), rev];
          await env.DB.prepare("UPDATE docs SET datos = ?, estado = ?, version = version + 1, actualizado = ? WHERE tipo = 'plan' AND id = ?").bind(JSON.stringify(d.datos), dec, ahora(), e.ref).run();
          if (rev.nota) await env.DB.prepare("INSERT INTO comentarios (id, tipo, ref, pieza, texto, por, rol, en) VALUES (?,?,?,?,?,?,?,?)").bind(uid(), "plan", e.ref, "", (dec === "aprobado" ? "Aprobado: " : "Pide cambios: ") + rev.nota, rev.por, "gerencia", rev.en).run();
          return json({ ok: true, revision: rev }, 200, o);
        }
        return json({ error: "Ruta no encontrada" }, 404, o);
      }
      if (seg[0] === "agenda" && seg[1]) { const r = await AGENDA.ruta(env, req, seg); const h = new Headers(r.headers); for (const [k, v] of Object.entries(corsAgenda)) h.set(k, v); return new Response(r.body, { status: r.status, headers: h }); } // 9-dic: agendar o reagendar con un toque (link corto de neisstech.com)
      if (p === "/org/oauth/google" && req.method === "GET") return ORG.retornoGoogle(env, url);
      if (p === "/org/webhook/meta") return ORG.webhookMeta(env, req, ctx);
      if (req.method === "POST" && p === "/auth") {
        const b = await cuerpo();
        if (!b || typeof b.clave !== "string" || !igual(await sha(b.clave), env.CLAVE_HASH || "")) { await new Promise((r) => setTimeout(r, 700)); return json({ error: "Clave incorrecta" }, 401, o); }
        const nombre = txt(b.nombre, 60).trim() || "Equipo", e = Date.now() + 30 * 864e5;
        return json({ token: await firmar(env, { n: nombre, r: "equipo", e }), nombre, e }, 200, o);
      }
      if (p === "/pedido" && (req.method === "GET" || req.method === "POST")) {
        if (!igual(req.headers.get("Authorization") || "", "Bearer " + (env.INGEST_TOKEN || "x"))) return json({ error: "No autorizado" }, 401, o);
        const pe = await env.DB.prepare("SELECT datos FROM docs WHERE tipo = 'config' AND id = 'pedido'").first(); const d = pe ? JSON.parse(pe.datos) : null;
        if (req.method === "GET") return json({ pendiente: !!(d && d.estado === "esperando") }, 200, o);
        const b = await cuerpo(); if (!d) return json({ ok: true }, 200, o);
        const n = { ...d, estado: b?.estado || "corriendo", [b?.estado === "listo" || b?.estado === "error" ? "terminado" : "tomado"]: ahora(), error: b?.error || undefined };
        await env.DB.prepare("UPDATE docs SET datos = ?, estado = ?, actualizado = ? WHERE tipo = 'config' AND id = 'pedido'").bind(JSON.stringify(n), n.estado, ahora()).run();
        return json({ ok: true }, 200, o);
      }
      if (req.method === "POST" && p === "/ingest") {
        if (!igual(req.headers.get("Authorization") || "", "Bearer " + (env.INGEST_TOKEN || "x"))) return json({ error: "No autorizado" }, 401, o);
        const b = await cuerpo(); if (!b) return json({ error: "Formato inválido" }, 400, o);
        return json({ ok: true, ...(await ingestar(env, b)) }, 200, o);
      }
      if (req.method === "POST" && p === "/mcp") {
        if (!env.IA_TOKEN || !igual(req.headers.get("Authorization") || "", "Bearer " + env.IA_TOKEN)) return json({ error: "No autorizado" }, 401, o);
        const b = await cuerpo(); if (!b) return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } }, 400, o);
        const r = await mcp(env, b); return r ? json(r, 200, o) : new Response(null, { status: 202, headers: cors(o) });
      }
      // ── Con sesión ──
      const s = await sesion(env, req);
      if (!s) return json({ error: "Sesión vencida" }, 401, o);
      const por = s.n;
      if (req.method === "GET" && p === "/datos") return new Response(await datosCache(env), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(o) } });
      if (req.method === "GET" && p === "/docs") {
        const tipo = url.searchParams.get("tipo"); if (!TIPOS.has(tipo)) return json({ error: "Tipo inválido" }, 400, o);
        return json({ docs: (await env.DB.prepare("SELECT * FROM docs WHERE tipo = ? ORDER BY actualizado DESC").bind(tipo).all()).results.map(parse) }, 200, o);
      }
      if (seg[0] === "doc" && TIPOS.has(seg[1]) && seg[2]) {
        const [, tipo, id] = seg;
        if (!/^[\w.-]{1,80}$/.test(id)) return json({ error: "Id inválido" }, 400, o);
        if (req.method === "GET") return json({ doc: await leerDoc(env, tipo, id) }, 200, o);
        if (req.method === "PUT") { const b = await cuerpo(); if (!b) return json({ error: "Formato inválido" }, 400, o); const r = await guardarDoc(env, tipo, id, b, por); return json(r, r.conflicto ? 409 : r.error ? 400 : 200, o); }
        if (req.method === "DELETE") { await env.DB.batch([env.DB.prepare("DELETE FROM docs WHERE tipo = ? AND id = ?").bind(tipo, id), env.DB.prepare("UPDATE enlaces SET activo = 0 WHERE tipo = ? AND ref = ?").bind(tipo, id)]); return json({ ok: true }, 200, o); }
      }
      if (p === "/enlaces" && req.method === "GET") return json({ enlaces: (await env.DB.prepare("SELECT * FROM enlaces WHERE ref = ? ORDER BY creado DESC").bind(url.searchParams.get("ref") || "").all()).results }, 200, o);
      if (p === "/enlaces" && req.method === "POST") {
        const b = await cuerpo(); if (!b || !TIPOS.has(b.tipo) || !(await leerDoc(env, b.tipo, String(b.ref)))) return json({ error: "Documento inválido" }, 400, o);
        const token = b64u(crypto.getRandomValues(new Uint8Array(18)));
        await env.DB.prepare("INSERT INTO enlaces (token, tipo, ref, por, creado, activo) VALUES (?,?,?,?,?,1)").bind(token, b.tipo, String(b.ref), por, ahora()).run();
        return json({ token }, 200, o);
      }
      if (seg[0] === "enlaces" && seg[2] === "revocar" && req.method === "POST") { await env.DB.prepare("UPDATE enlaces SET activo = 0 WHERE token = ?").bind(seg[1]).run(); return json({ ok: true }, 200, o); }
      if (p === "/comentarios" && req.method === "GET") return json({ comentarios: (await env.DB.prepare("SELECT * FROM comentarios WHERE tipo = ? AND ref = ? ORDER BY en").bind(url.searchParams.get("tipo") || "", url.searchParams.get("ref") || "").all()).results }, 200, o);
      if (p === "/comentarios" && req.method === "POST") {
        const b = await cuerpo(); if (!b?.texto?.trim() || !TIPOS.has(b.tipo)) return json({ error: "Falta el comentario" }, 400, o);
        const c = { id: uid(), tipo: b.tipo, ref: txt(b.ref, 80), pieza: txt(b.pieza, 80), texto: txt(b.texto, 4000), por, rol: "equipo", en: ahora(), resuelto: 0 };
        await env.DB.prepare("INSERT INTO comentarios (id, tipo, ref, pieza, texto, por, rol, en) VALUES (?,?,?,?,?,?,?,?)").bind(c.id, c.tipo, c.ref, c.pieza, c.texto, c.por, c.rol, c.en).run();
        return json({ ok: true, comentario: c }, 200, o);
      }
      if (seg[0] === "comentarios" && seg[2] === "resolver" && req.method === "POST") { await env.DB.prepare("UPDATE comentarios SET resuelto = 1 - resuelto WHERE id = ?").bind(seg[1]).run(); return json({ ok: true }, 200, o); }
      if (p === "/sugerencias" && req.method === "GET") return json({ sugerencias: (await env.DB.prepare("SELECT * FROM sugerencias WHERE plan_id = ? ORDER BY en DESC").bind(url.searchParams.get("plan") || "").all()).results }, 200, o);
      if (seg[0] === "sugerencias" && seg[2] === "estado" && req.method === "POST") { const b = await cuerpo(); await env.DB.prepare("UPDATE sugerencias SET estado = ? WHERE id = ?").bind(["usada", "descartada", "nueva"].includes(b?.estado) ? b.estado : "nueva", seg[1]).run(); return json({ ok: true }, 200, o); }
      // Vista previa oficial de Meta de un anuncio en una ubicación (la interfaz real), guardada 6 horas
      if (seg[0] === "vista" && seg[1] && req.method === "GET") {
        const F = { "ig-feed": "INSTAGRAM_STANDARD", "ig-stories": "INSTAGRAM_STORY", "ig-reels": "INSTAGRAM_REELS", "fb-feed": "MOBILE_FEED_STANDARD", "fb-stories": "FACEBOOK_STORY_MOBILE", "fb-reels": "FACEBOOK_REELS_MOBILE" }[url.searchParams.get("u")];
        if (!F || !/^\d+$/.test(seg[1])) return json({ error: "Ubicación inválida" }, 400, o);
        const c = await env.DB.prepare("SELECT src, en FROM vista_cache WHERE ad = ? AND formato = ?").bind(seg[1], F).first();
        if (c && Date.now() - new Date(c.en) < 6 * 36e5) return json({ src: c.src }, 200, o);
        if (!env.META_ADS_TOKEN) return json({ error: "Falta el token de anuncios en el servidor" }, 503, o);
        const r = await (await fetch(`https://graph.facebook.com/v24.0/${seg[1]}/previews?ad_format=${F}&access_token=${encodeURIComponent(env.META_ADS_TOKEN)}`)).json();
        const src = /src="([^"]+)"/.exec(r.data?.[0]?.body || "")?.[1]?.replace(/&amp;/g, "&");
        if (!src) return json({ error: r.error?.message || "Meta no entregó la vista previa" }, 502, o);
        await env.DB.prepare("INSERT OR REPLACE INTO vista_cache (ad, formato, src, en) VALUES (?,?,?,?)").bind(seg[1], F, src, ahora()).run();
        return json({ src }, 200, o);
      }
      // Formulario instantáneo de un anuncio (solo lectura): preguntas, intro y pantalla de gracias, tal como los configuró Meta
      if (seg[0] === "formulario" && /^\d+$/.test(seg[1] || "") && req.method === "GET") {
        const g = (ruta, tk) => fetch(`https://graph.facebook.com/v24.0/${ruta}${ruta.includes("?") ? "&" : "?"}access_token=${encodeURIComponent(tk)}`).then((r) => r.json());
        const ad = await g(`${seg[1]}?fields=creative{object_story_spec,asset_feed_spec}`, env.META_ADS_TOKEN);
        const cr = ad.creative || {}, ov = cr.object_story_spec || {};
        const fid = ov.link_data?.call_to_action?.value?.lead_gen_form_id || ov.video_data?.call_to_action?.value?.lead_gen_form_id || (cr.asset_feed_spec?.call_to_actions || []).map((c) => c.value?.lead_gen_form_id).find(Boolean) || /"lead_gen_form_id":"(\d+)"/.exec(JSON.stringify(cr))?.[1];
        if (!fid) return json({ error: ad.error?.message || "Este anuncio no lleva a un formulario instantáneo" }, 404, o);
        let f = await g(`${fid}?fields=name,questions,context_card,thank_you_page`, env.META_PAGE_TOKEN || env.META_ADS_TOKEN);
        if (f.error && env.META_PAGE_TOKEN) f = await g(`${fid}?fields=name,questions,context_card,thank_you_page`, env.META_ADS_TOKEN);
        if (f.error) return json({ error: f.error.message }, 502, o);
        return json({ nombre: f.name, intro: f.context_card ? { titulo: f.context_card.title, texto: (f.context_card.content || []).join(" ") } : null,
          preguntas: (f.questions || []).map((q) => ({ label: q.label || q.key, tipo: q.type, opciones: (q.options || []).map((x) => x.value) })),
          gracias: f.thank_you_page ? { titulo: f.thank_you_page.title, texto: f.thank_you_page.body } : null }, 200, o);
      }
      if (p === "/destino" && req.method === "GET") { const r = await MARIA.destino(url.searchParams.get("u") || ""); return json(r, r.error ? 400 : 200, o); }
      if (p === "/maria/flujos" && req.method === "GET") { const r = await MARIA.flujos(env); return json(r, r.error ? 503 : 200, o); }
      if (p === "/flujo/estado" && req.method === "GET") { const r = await FLUJO.estado(env, url.searchParams.get("servicio") || ""); return json(r, r.error ? 400 : 200, o); }
      if (p === "/maria/probar" && req.method === "POST") { const r = await MARIA.probar(env, await cuerpo(), por); return json(r, r.error ? 400 : 200, o); }
      // Actualizar las métricas a mano: se deja un pedido y el recolector del Mac lo toma (revisa cada 2 minutos)
      if (p === "/actualizar" && req.method === "POST") {
        const pe = await env.DB.prepare("SELECT datos FROM docs WHERE tipo = 'config' AND id = 'pedido'").first(), d = pe ? JSON.parse(pe.datos) : null;
        if (d && !d.terminado && Date.now() - new Date(d.en) < 30 * 60e3) return json({ ok: true, pedido: d }, 200, o);
        const n = { por, en: ahora(), estado: "esperando" };
        await env.DB.prepare("INSERT OR REPLACE INTO docs (tipo, id, estado, titulo, datos, version, por, creado, actualizado) VALUES ('config', 'pedido', 'esperando', 'Pedido de actualización', ?, 1, ?, ?, ?)").bind(JSON.stringify(n), por, n.en, n.en).run();
        return json({ ok: true, pedido: n }, 200, o);
      }
      if (p === "/actualizar" && req.method === "GET") { const pe = await env.DB.prepare("SELECT datos FROM docs WHERE tipo = 'config' AND id = 'pedido'").first(); const ing = await env.DB.prepare("SELECT en FROM ingestas ORDER BY id DESC LIMIT 1").first(); return json({ pedido: pe ? JSON.parse(pe.datos) : null, ultima: ing?.en || null }, 200, o); }
      if (p === "/org" && req.method === "GET") return json(await ORG.datos(env), 200, o);
      if (p === "/org/actualizar" && req.method === "POST") {
        const u = await env.DB.prepare("SELECT en FROM org_corridas WHERE por != 'bandeja' ORDER BY id DESC LIMIT 1").first();
        // Si la completa corrió hace menos de 10 min, el botón trae igual los comentarios y privados nuevos (versión liviana, pocas consultas).
        if (u && Date.now() - new Date(u.en) < 10 * 60e3) return json({ ok: true, liviano: true, ...(await ORG.recoger(env, por, { liviano: true })) }, 200, o);
        return json({ ok: true, ...(await ORG.recoger(env, por)) }, 200, o);
      }
      if (p === "/org/conectar/youtube" && req.method === "POST") { const r = await ORG.urlConectarYoutube(env, por); return json(r, r.error ? 400 : 200, o); }
      if (p === "/org/desconectar/youtube" && req.method === "POST") { await env.DB.prepare("DELETE FROM org_tokens WHERE red = 'youtube'").run(); return json({ ok: true }, 200, o); }
      if (p === "/org/borrar" && req.method === "POST") { const r = await ORG.borrar(env, await cuerpo(), por); return json(r, r.error ? 400 : 200, o); }
      if (p === "/org/responder" && req.method === "POST") { const r = await ORG.responder(env, await cuerpo(), por); return json(r, r.error ? 400 : 200, o); }
      if (seg[0] === "org" && seg[1] === "msj" && seg[2] && req.method === "POST") { const r = await ORG.gestionar(env, seg[2], await cuerpo(), por); return json(r, r.error ? 400 : 200, o); }
      if (seg[0] === "org" && seg[1] === "sug" && seg[3] === "estado" && req.method === "POST") { const b = await cuerpo(); await env.DB.prepare("UPDATE org_sug SET estado = ? WHERE id = ?").bind(["usada", "descartada"].includes(b?.estado) ? b.estado : "nueva", seg[2]).run(); return json({ ok: true }, 200, o); }
      if (seg[0] === "medios" && seg[2] === "mini" && req.method === "POST") { const r = await subirMini(env, req, seg[1]); return json(r, r.error ? 400 : 200, o); }
      if (p === "/medios" && req.method === "POST") { const r = await subirMedio(env, req, por); return json(r, r.error ? 400 : 200, o); }
      return json({ error: "Ruta no encontrada" }, 404, o);
    } catch (e) {
      return json({ error: "Error interno", detalle: String(e?.message || e).slice(0, 300) }, 500, o);
    }
  },
  // 10:40 UTC: recolección completa. Cada 30 min: solo la bandeja (los privados se responden dentro de 24 h).
  async scheduled(ev, env, ctx) {
    // 21-dic (Max): la app de Meta queda solo para campañas; la bandeja orgánica cada 30 min se apaga (vuelve con la variable ORG_BANDEJA_30 = "1").
    if (ev.cron === "40 10 * * *") ctx.waitUntil(ORG.recoger(env, "cron"));
    else if (ev.cron === "*/30 * * * *" && env.ORG_BANDEJA_30 === "1") ctx.waitUntil(ORG.recoger(env, "cron", { liviano: true }));
    // 9-dic: WhatsApp de antes de la reunión (manipuladores) con el link para reagendar con un toque.
    if (ev.cron === "*/30 * * * *") ctx.waitUntil(AGENDA.avisosAntes(env, "https://neisstech-campanas-api.maxpino.workers.dev").catch(() => {}));
    // 10-dic: recordatorios de 30 y 5 minutos antes de la reunión (Hovmand)
    if (ev.cron === "*/5 * * * *") { ctx.waitUntil(AGENDA.recordatoriosCortos(env).catch(() => {})); return; }
  },
};
