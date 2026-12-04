// Sistema Orgánico · Neisstech — recolección diaria de redes (Instagram, Facebook, YouTube), bandeja de comentarios y
// mensajes, y respuestas escritas por una persona. Cerebro: ~/.claude/trabajo/30-clientes/neisstech/sistema-medicion/12-organico.md
//
// Rutas (todas con sesión, salvo el cron)
//   GET  /org                     todo lo que necesita la vista Orgánico
//   POST /org/actualizar          recoge ahora (lo pide una persona; máximo 1 vez cada 10 min)
//   POST /org/responder           { id, texto } → publica la respuesta en la red, con el nombre de quien la escribió
//   POST /org/msj/:id             { estado?, asignado?, nota? } → gestión de la bandeja
//   POST /org/sug/:id/estado      { estado } → usar o descartar una sugerencia de la IA
//
// Secreto: META_PAGE_TOKEN (token de la página Neisstech; solo esa página, sin permisos de anuncios).
// Lo que el token no permite queda en `permisos` y la interfaz lo muestra como «falta permiso», nunca como cero.

const G = "https://graph.facebook.com/v24.0";
export const CUENTAS = { pagina: "1297007613487777", instagram: "17841433216002168", youtube: "UCgAuK43pdL5hIVP1kiZjIWw", yt_handle: "@neisstech" };
const ahora = () => new Date().toISOString();
const hoyCL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
const txt = (v, n = 20000) => String(v ?? "").slice(0, n);
async function lote(db, stmts) { for (let i = 0; i < stmts.length; i += 80) await db.batch(stmts.slice(i, i + 80)); }

class FaltaPermiso extends Error {}
async function graph(env, ruta, params = {}) {
  const u = new URL(G + "/" + ruta.replace(/^\//, ""));
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set("access_token", env.META_PAGE_TOKEN || "");
  const r = await fetch(u); const d = await r.json().catch(() => ({}));
  if (d.error) { const e = d.error; if ([10, 200, 230, 190, 100].includes(e.code) && /permission|Permission|permiso|requires|Requires|valid insights metric|does not have/.test(e.message || "")) throw new FaltaPermiso(e.message); throw new Error(`Meta ${e.code}: ${e.message}`); }
  return d;
}
async function todasLasPaginas(env, ruta, params, max = 20) {
  let d = await graph(env, ruta, params), out = [...(d.data || [])], i = 0;
  while (d.paging?.next && i++ < max) { const r = await fetch(d.paging.next); d = await r.json(); if (d.error) break; out.push(...(d.data || [])); }
  return out;
}
// Ejecuta un bloque y anota si funcionó o si falta permiso (sin romper el resto de la recolección).
async function intento(permisos, clave, fn) {
  try { const r = await fn(); permisos[clave] = { ok: true }; return r; }
  catch (e) { permisos[clave] = { ok: false, falta: e instanceof FaltaPermiso, error: txt(e.message, 300) }; return null; }
}

// ── Recolección ───────────────────────────────────────────────────────────────
export async function recoger(env, por = "cron") {
  const db = env.DB, f = hoyCL(), st = [], permisos = {}, resumen = { pubs: 0, msjs: 0 };
  const cuenta = (red, d) => st.push(db.prepare("INSERT OR REPLACE INTO org_cuentas (red, fecha, seguidores, siguiendo, publicaciones, datos) VALUES (?,?,?,?,?,?)").bind(red, f, d.seguidores ?? null, d.siguiendo ?? null, d.publicaciones ?? null, JSON.stringify(d.extra || {})));
  const pub = (p) => { resumen.pubs++; st.push(db.prepare("INSERT OR REPLACE INTO org_pubs (id, red, fecha, tipo, texto, enlace, miniatura, datos) VALUES (?,?,?,?,?,?,?,?)").bind(p.id, p.red, p.fecha, p.tipo, txt(p.texto, 4000), p.enlace || "", p.miniatura || "", JSON.stringify(p.extra || {}))); };
  const pubDia = (id, m) => st.push(db.prepare("INSERT OR REPLACE INTO org_pub_dia (pub_id, fecha, likes, comentarios, compartidos, guardados, vistas, alcance, interacciones) VALUES (?,?,?,?,?,?,?,?,?)").bind(id, f, m.likes ?? null, m.comentarios ?? null, m.compartidos ?? null, m.guardados ?? null, m.vistas ?? null, m.alcance ?? null, m.interacciones ?? null));
  // Un mensaje nuevo entra como pendiente; uno que ya existe solo actualiza su texto y sus datos (nunca pisa la gestión del equipo).
  // Sin el permiso de comentarios Meta no dice quién comentó: un comentario con los datos de contacto de Neisstech es de la marca.
  const DE_MARCA = /sac@neisstech\.com|www\.neisstech\.com/i;
  const msj = (x) => { resumen.msjs++; if (DE_MARCA.test(x.texto || "")) x.de_marca = true; st.push(db.prepare(`INSERT INTO org_msjs (id, red, tipo, pub_id, hilo, padre, autor, autor_id, texto, en, de_marca, estado, datos) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET texto = excluded.texto, autor = COALESCE(excluded.autor, org_msjs.autor), datos = excluded.datos, de_marca = MAX(org_msjs.de_marca, excluded.de_marca)`).bind(x.id, x.red, x.tipo, x.pub_id || null, x.hilo || null, x.padre || null, x.autor || null, x.autor_id || null, txt(x.texto, 8000), x.en, x.de_marca ? 1 : 0, x.de_marca ? "marca" : "pendiente", JSON.stringify(x.extra || {}))); };

  // Instagram
  const IG = CUENTAS.instagram;
  const perfil = await intento(permisos, "ig_perfil", () => graph(env, IG, { fields: "username,followers_count,follows_count,media_count,profile_picture_url" }));
  if (perfil) cuenta("instagram", { seguidores: perfil.followers_count, siguiendo: perfil.follows_count, publicaciones: perfil.media_count, extra: { usuario: perfil.username, foto: perfil.profile_picture_url } });
  const medios = await intento(permisos, "ig_publicaciones", () => todasLasPaginas(env, `${IG}/media`, { fields: "id,caption,media_type,media_product_type,timestamp,like_count,comments_count,permalink,thumbnail_url,media_url", limit: "100" }));
  for (const m of medios || []) {
    const tipo = m.media_product_type === "REELS" ? "reel" : m.media_type === "CAROUSEL_ALBUM" ? "carrusel" : m.media_type === "VIDEO" ? "video" : "imagen";
    pub({ id: "ig_" + m.id, red: "instagram", fecha: m.timestamp, tipo, texto: m.caption, enlace: m.permalink, miniatura: m.thumbnail_url || (m.media_type !== "VIDEO" ? m.media_url : ""), extra: { media_id: m.id } });
    pubDia("ig_" + m.id, { likes: m.like_count, comentarios: m.comments_count });
  }
  // Métricas por publicación (alcance, guardados, compartidos, vistas): necesitan instagram_manage_insights.
  if (medios?.length) await intento(permisos, "ig_metricas_pub", async () => {
    for (const m of medios) {
      const met = m.media_product_type === "REELS" || m.media_type === "VIDEO" ? "reach,saved,shares,views,total_interactions" : "reach,saved,shares,total_interactions";
      const d = await graph(env, `${m.id}/insights`, { metric: met });
      const v = Object.fromEntries((d.data || []).map((x) => [x.name, x.values?.[0]?.value ?? x.total_value?.value]));
      pubDia("ig_" + m.id, { likes: m.like_count, comentarios: m.comments_count, alcance: v.reach, guardados: v.saved, compartidos: v.shares, vistas: v.views, interacciones: v.total_interactions });
    }
  });
  // Cuenta: alcance diario, visitas al perfil y público (necesitan instagram_manage_insights).
  await intento(permisos, "ig_metricas_cuenta", async () => {
    const d = await graph(env, `${IG}/insights`, { metric: "reach,profile_views,accounts_engaged,total_interactions,website_clicks", period: "day", metric_type: "total_value" });
    const v = Object.fromEntries((d.data || []).map((x) => [x.name, x.total_value?.value ?? x.values?.at(-1)?.value]));
    st.push(db.prepare("INSERT OR REPLACE INTO org_cuenta_dia (red, fecha, datos) VALUES ('instagram', ?, ?)").bind(f, JSON.stringify(v)));
    const pub = {};
    for (const b of ["city", "age", "gender"]) { const r = await graph(env, `${IG}/insights`, { metric: "follower_demographics", period: "lifetime", metric_type: "total_value", breakdown: b }).catch(() => null); pub[b] = (r?.data?.[0]?.total_value?.breakdowns?.[0]?.results || []).map((x) => ({ k: x.dimension_values?.[0], v: x.value })); }
    st.push(db.prepare("INSERT OR REPLACE INTO org_cuenta_dia (red, fecha, datos) VALUES ('instagram_publico', ?, ?)").bind(f, JSON.stringify(pub)));
  });
  // Comentarios de Instagram: el texto se lee con el permiso básico; el usuario y responder necesitan instagram_manage_comments.
  await intento(permisos, "ig_comentarios", async () => {
    for (const m of (medios || []).filter((x) => x.comments_count > 0)) {
      const cs = await todasLasPaginas(env, `${m.id}/comments`, { fields: "id,text,timestamp,username,from,like_count,replies{id,text,timestamp,username,from}", limit: "50" }, 5);
      for (const c of cs) {
        const marca = (c.username || c.from?.username) === perfil?.username;
        msj({ id: "igc_" + c.id, red: "instagram", tipo: "comentario", pub_id: "ig_" + m.id, autor: c.username || c.from?.username, autor_id: c.from?.id, texto: c.text, en: c.timestamp, de_marca: marca, extra: { comment_id: c.id, likes: c.like_count } });
        for (const r of c.replies?.data || []) msj({ id: "igc_" + r.id, red: "instagram", tipo: "comentario", pub_id: "ig_" + m.id, padre: "igc_" + c.id, autor: r.username || r.from?.username, autor_id: r.from?.id, texto: r.text, en: r.timestamp, de_marca: (r.username || r.from?.username) === perfil?.username, extra: { comment_id: r.id } });
      }
    }
  });
  permisos.ig_usuario_comentario = { ok: false, falta: true, nota: "Sin instagram_manage_comments Meta no entrega quién comentó ni deja responder." };

  // Facebook
  const PG = CUENTAS.pagina;
  const pag = await intento(permisos, "fb_pagina", () => graph(env, PG, { fields: "name,fan_count,followers_count,link" }));
  if (pag) cuenta("facebook", { seguidores: pag.followers_count ?? pag.fan_count, extra: { nombre: pag.name, me_gusta: pag.fan_count, enlace: pag.link } });
  const posts = await intento(permisos, "fb_publicaciones", () => todasLasPaginas(env, `${PG}/published_posts`, { fields: "id,created_time,message,story,full_picture,permalink_url,status_type", limit: "100" }));
  for (const p of posts || []) pub({ id: "fb_" + p.id, red: "facebook", fecha: p.created_time, tipo: /video/.test(p.status_type || "") ? "video" : /photo/.test(p.status_type || "") ? "imagen" : "texto", texto: p.message || p.story, enlace: p.permalink_url, miniatura: p.full_picture, extra: { post_id: p.id, status: p.status_type, es_cambio_perfil: !p.message && /updated their (cover|profile)/.test(p.story || "") } });
  await intento(permisos, "fb_metricas_pub", async () => {
    for (const p of posts || []) {
      const d = await graph(env, p.id, { fields: "reactions.summary(true).limit(0),comments.summary(true).limit(0),shares" });
      pubDia("fb_" + p.id, { likes: d.reactions?.summary?.total_count, comentarios: d.comments?.summary?.total_count, compartidos: d.shares?.count ?? 0 });
    }
  });
  await intento(permisos, "fb_comentarios", async () => {
    for (const p of posts || []) {
      const cs = await todasLasPaginas(env, `${p.id}/comments`, { fields: "id,message,created_time,from,comment_count,comments{id,message,created_time,from}", limit: "50", filter: "toplevel" }, 5);
      for (const c of cs) {
        msj({ id: "fbc_" + c.id, red: "facebook", tipo: "comentario", pub_id: "fb_" + p.id, autor: c.from?.name, autor_id: c.from?.id, texto: c.message, en: c.created_time, de_marca: c.from?.id === PG, extra: { comment_id: c.id } });
        for (const r of c.comments?.data || []) msj({ id: "fbc_" + r.id, red: "facebook", tipo: "comentario", pub_id: "fb_" + p.id, padre: "fbc_" + c.id, autor: r.from?.name, autor_id: r.from?.id, texto: r.message, en: r.created_time, de_marca: r.from?.id === PG, extra: { comment_id: r.id } });
      }
    }
  });
  // Mensajes privados (Messenger e Instagram Direct): pages_messaging / instagram_manage_messages.
  for (const [red, plat, clave] of [["facebook", "messenger", "fb_mensajes"], ["instagram", "instagram", "ig_mensajes"]]) {
    await intento(permisos, clave, async () => {
      const hilos = await todasLasPaginas(env, `${PG}/conversations`, { platform: plat, fields: "id,updated_time,participants,messages.limit(25){id,message,created_time,from,to}", limit: "50" }, 5);
      for (const h of hilos) for (const mm of h.messages?.data || []) {
        const marca = mm.from?.id === PG || mm.from?.id === CUENTAS.instagram;
        const otro = (h.participants?.data || []).find((x) => x.id !== PG && x.id !== CUENTAS.instagram);
        msj({ id: `${red === "facebook" ? "fbm" : "igm"}_${mm.id}`, red, tipo: "mensaje", hilo: h.id, autor: mm.from?.name || mm.from?.username, autor_id: mm.from?.id, texto: mm.message, en: mm.created_time, de_marca: marca, extra: { contacto_id: otro?.id, contacto: otro?.name || otro?.username } });
      }
    });
  }

  // YouTube: el feed público (últimos 15 videos, vistas y me gusta) y los suscriptores de la página del canal.
  // Comentarios, minutos vistos y responder necesitan conectar la cuenta de Google del canal (OAuth).
  await intento(permisos, "yt_videos", async () => {
    const x = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CUENTAS.youtube}`)).text();
    for (const e of x.split("<entry>").slice(1)) {
      const g = (re) => re.exec(e)?.[1];
      const id = g(/<yt:videoId>([^<]+)/), corto = /\/shorts\//.test(g(/<link rel="alternate" href="([^"]+)/) || "");
      pub({ id: "yt_" + id, red: "youtube", fecha: g(/<published>([^<]+)/), tipo: corto ? "short" : "video", texto: [g(/<title>([^<]*)/), g(/<media:description>([\s\S]*?)<\/media:description>/)].filter(Boolean).join("\n\n").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'"), enlace: g(/<link rel="alternate" href="([^"]+)/), miniatura: g(/<media:thumbnail url="([^"]+)/), extra: { video_id: id } });
      pubDia("yt_" + id, { vistas: +(g(/views="(\d+)"/) ?? 0), likes: g(/<media:starRating count="(\d+)"/) != null ? +g(/<media:starRating count="(\d+)"/) : null });
    }
  });
  await intento(permisos, "yt_canal", async () => {
    const h = await (await fetch(`https://www.youtube.com/channel/${CUENTAS.youtube}`, { headers: { "User-Agent": "Mozilla/5.0 (Macintosh)", "Accept-Language": "es", Cookie: "CONSENT=YES+1" } })).text();
    const s = /"([\d.,]+\s*(?:mil|k|M)?)\s*(?:suscriptores|subscribers)"/.exec(h)?.[1] || /([\d.,]+)\s*(?:suscriptores|subscribers)/.exec(h)?.[1];
    if (!s) throw new Error("La página del canal no mostró los suscriptores");
    const nn = /mil|k/i.test(s) ? Math.round(parseFloat(s.replace(",", ".")) * 1000) : +s.replace(/[.,\s]/g, "");
    cuenta("youtube", { seguidores: nn, extra: { canal: CUENTAS.yt_handle } });
  });
  permisos.yt_oauth = { ok: false, falta: true, nota: "Comentarios, minutos vistos, retención y responder en YouTube necesitan conectar la cuenta de Google del canal." };
  permisos.linkedin = { ok: false, falta: true, nota: "LinkedIn necesita la Community Management API aprobada para la página de Neisstech." };
  permisos.tiktok = { ok: false, falta: true, nota: "TikTok necesita conectar la cuenta @neisstechspa con TikTok for Developers (Display API)." };

  st.push(db.prepare("INSERT INTO org_corridas (en, por, resumen, permisos) VALUES (?,?,?,?)").bind(ahora(), por, JSON.stringify(resumen), JSON.stringify(permisos)));
  await lote(db, st);
  // Un comentario nuestro (respondido desde la red) cierra el pendiente al que responde.
  await db.prepare(`UPDATE org_msjs SET estado = 'respondido', respondido_en = COALESCE(respondido_en, (SELECT MIN(r.en) FROM org_msjs r WHERE r.padre = org_msjs.id AND r.de_marca = 1)), respondido_por = COALESCE(respondido_por, 'En la red')
    WHERE estado = 'pendiente' AND EXISTS (SELECT 1 FROM org_msjs r WHERE r.padre = org_msjs.id AND r.de_marca = 1)`).run();
  return { ...resumen, permisos };
}

// ── Lectura para la interfaz ──────────────────────────────────────────────────
export async function datos(env) {
  const db = env.DB;
  const [c, p, pd, cd, ms, rs, sg, co] = await db.batch([
    db.prepare("SELECT red, fecha, seguidores, siguiendo, publicaciones, datos FROM org_cuentas ORDER BY fecha"),
    db.prepare("SELECT * FROM org_pubs ORDER BY fecha DESC"),
    db.prepare("SELECT pub_id p, fecha f, likes, comentarios, compartidos, guardados, vistas, alcance, interacciones FROM org_pub_dia ORDER BY fecha"),
    db.prepare("SELECT red, fecha, datos FROM org_cuenta_dia ORDER BY fecha"),
    db.prepare("SELECT * FROM org_msjs ORDER BY en DESC"),
    db.prepare("SELECT * FROM org_resp ORDER BY en DESC"),
    db.prepare("SELECT * FROM org_sug WHERE estado = 'nueva' ORDER BY en DESC"),
    db.prepare("SELECT en, por, resumen, permisos FROM org_corridas ORDER BY id DESC LIMIT 1"),
  ]);
  const J = (s) => { try { return JSON.parse(s || "{}"); } catch { return {}; } };
  const u = co.results[0];
  return {
    cuentas: c.results.map((r) => ({ ...r, datos: J(r.datos) })), pubs: p.results.map((r) => ({ ...r, datos: J(r.datos) })), pub_dia: pd.results,
    cuenta_dia: cd.results.map((r) => ({ ...r, datos: J(r.datos) })), msjs: ms.results.map((r) => ({ ...r, datos: J(r.datos) })), respuestas: rs.results, sugerencias: sg.results,
    corrida: u ? { en: u.en, por: u.por, ...J(u.resumen), permisos: J(u.permisos) } : null, cuentas_ids: CUENTAS,
  };
}

// ── Responder (lo escribe una persona; se publica con su nombre en el registro) ──
export async function responder(env, b, por) {
  const texto = txt(b?.texto, 2000).trim();
  if (!texto) return { error: "Escribe la respuesta" };
  const m = await env.DB.prepare("SELECT * FROM org_msjs WHERE id = ?").bind(String(b.id || "")).first();
  if (!m) return { error: "Ese mensaje ya no existe" };
  if (m.de_marca) return { error: "Ese mensaje es nuestro" };
  const sug = b.sugerencia_id ? await env.DB.prepare("SELECT texto FROM org_sug WHERE id = ?").bind(String(b.sugerencia_id)).first() : null;
  if (sug && sug.texto.trim() === texto) return { error: "La sugerencia de la IA hay que editarla antes de enviarla." };
  const d = JSON.parse(m.datos || "{}");
  let ruta, cuerpo;
  if (m.tipo === "comentario" && m.red === "instagram") { ruta = `${d.comment_id}/replies`; cuerpo = { message: texto }; }
  else if (m.tipo === "comentario" && m.red === "facebook") { ruta = `${d.comment_id}/comments`; cuerpo = { message: texto }; }
  else if (m.tipo === "mensaje") {
    if (Date.now() - new Date(m.en) > 24 * 36e5) return { error: "Pasaron más de 24 horas desde su último mensaje: Meta no deja responder por la API fuera de esa ventana. Respóndele desde la app de Meta Business Suite." };
    ruta = `${CUENTAS.pagina}/messages`; cuerpo = { recipient: { id: d.contacto_id || m.autor_id }, messaging_type: "RESPONSE", message: { text: texto } };
  } else return { error: "Esta red todavía no permite responder desde aquí" };
  const r = await fetch(`${G}/${ruta}?access_token=${encodeURIComponent(env.META_PAGE_TOKEN || "")}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const out = await r.json().catch(() => ({}));
  const id = crypto.randomUUID(), en = ahora();
  if (out.error) {
    await env.DB.prepare("INSERT INTO org_resp (id, msj_id, texto, por, en, ok, error) VALUES (?,?,?,?,?,0,?)").bind(id, m.id, texto, por, en, txt(out.error.message, 500)).run();
    const falta = [10, 200, 230, 3, 190].includes(out.error.code);
    return { error: falta ? "Meta no dejó publicar: al token le falta el permiso para responder (" + (m.red === "instagram" ? (m.tipo === "mensaje" ? "instagram_manage_messages" : "instagram_manage_comments") : (m.tipo === "mensaje" ? "pages_messaging" : "pages_manage_engagement")) + "). Ver Conexiones." : "Meta respondió: " + out.error.message };
  }
  const ext = out.id || out.message_id || "";
  await env.DB.batch([
    env.DB.prepare("INSERT INTO org_resp (id, msj_id, texto, por, en, ok, externo) VALUES (?,?,?,?,?,1,?)").bind(id, m.id, texto, por, en, ext),
    env.DB.prepare("UPDATE org_msjs SET estado = 'respondido', respondido_en = ?, respondido_por = ? WHERE id = ?").bind(en, por, m.id),
    env.DB.prepare("INSERT OR IGNORE INTO org_msjs (id, red, tipo, pub_id, hilo, padre, autor, texto, en, de_marca, estado, datos) VALUES (?,?,?,?,?,?,?,?,?,1,'marca',?)").bind((m.tipo === "mensaje" ? (m.red === "instagram" ? "igm_" : "fbm_") : (m.red === "instagram" ? "igc_" : "fbc_")) + (ext || id), m.red, m.tipo, m.pub_id, m.hilo, m.id, "Neisstech · " + por, texto, en, JSON.stringify({ comment_id: ext })),
    ...(b.sugerencia_id ? [env.DB.prepare("UPDATE org_sug SET estado = 'usada' WHERE id = ?").bind(String(b.sugerencia_id))] : []),
  ]);
  return { ok: true, en, por };
}

export async function gestionar(env, id, b, por) {
  const m = await env.DB.prepare("SELECT id FROM org_msjs WHERE id = ?").bind(id).first();
  if (!m) return { error: "No existe" };
  const sets = [], vals = [];
  if (["pendiente", "respondido", "archivado"].includes(b?.estado)) { sets.push("estado = ?"); vals.push(b.estado); if (b.estado === "respondido") { sets.push("respondido_en = COALESCE(respondido_en, ?)", "respondido_por = COALESCE(respondido_por, ?)"); vals.push(ahora(), por + " (marcado a mano)"); } }
  if (b?.asignado !== undefined) { sets.push("asignado = ?"); vals.push(txt(b.asignado, 60) || null); }
  if (b?.nota !== undefined) { sets.push("nota = ?"); vals.push(txt(b.nota, 2000)); }
  if (!sets.length) return { error: "Nada que cambiar" };
  await env.DB.prepare(`UPDATE org_msjs SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, id).run();
  return { ok: true };
}

// ── MCP: la IA lee la bandeja y deja sugerencias de respuesta (nunca responde) ──
export const HERRAMIENTAS_ORG = [
  { name: "bandeja", description: "Comentarios y mensajes privados pendientes de las redes de Neisstech (Instagram, Facebook, YouTube), con la publicación a la que pertenecen.", inputSchema: { type: "object", properties: {} } },
  { name: "sugerir_respuesta", description: "Deja una SUGERENCIA de respuesta para un comentario o mensaje. No publica nada: una persona la ve en la bandeja, la edita y la envía.", inputSchema: { type: "object", properties: { msj_id: { type: "string" }, texto: { type: "string" }, por_que: { type: "string" } }, required: ["msj_id", "texto"] } },
];
export async function mcpOrg(env, name, a) {
  if (name === "bandeja") {
    const r = (await env.DB.prepare("SELECT m.id, m.red, m.tipo, m.autor, m.texto, m.en, m.estado, p.texto pub, p.enlace FROM org_msjs m LEFT JOIN org_pubs p ON p.id = m.pub_id WHERE m.estado = 'pendiente' AND m.de_marca = 0 ORDER BY m.en DESC LIMIT 100").all()).results;
    return r.map((x) => ({ ...x, pub: (x.pub || "").slice(0, 300) }));
  }
  if (name === "sugerir_respuesta") {
    const m = await env.DB.prepare("SELECT id FROM org_msjs WHERE id = ?").bind(String(a.msj_id)).first(); if (!m) return "No existe ese mensaje";
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO org_sug (id, msj_id, texto, fuente, en, estado) VALUES (?,?,?,?,?, 'nueva')").bind(id, m.id, txt(a.texto, 2000), txt(a.por_que || "Claude", 600), ahora()).run();
    return { ok: true, id, nota: "Quedó como sugerencia. Una persona la editará y la enviará." };
  }
  return null;
}
