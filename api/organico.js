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
export const CUENTAS = { pagina: "1297007613487777", instagram: "17841433216002168", youtube: "UCgAuK43pdL5hIVP1kiZjIWw", yt_handle: "@neisstech", ads: "1032526776040145" };
const ahora = () => new Date().toISOString();
const hoyCL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
const txt = (v, n = 20000) => String(v ?? "").slice(0, n);
async function lote(db, stmts) { for (let i = 0; i < stmts.length; i += 80) await db.batch(stmts.slice(i, i + 80)); }

class FaltaPermiso extends Error {}
// Un mensaje nuevo entra como pendiente; uno que ya existe solo actualiza su texto y sus datos (nunca pisa la gestión del equipo).
// Sin el permiso de comentarios Meta no dice quién comentó: un comentario con los datos de contacto de Neisstech es de la marca.
const DE_MARCA = /sac@neisstech\.com|www\.neisstech\.com/i;
function sqlMsj(db, x) {
  if (DE_MARCA.test(x.texto || "")) x.de_marca = true;
  return db.prepare(`INSERT INTO org_msjs (id, red, tipo, pub_id, hilo, padre, autor, autor_id, texto, en, de_marca, estado, datos) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET texto = excluded.texto, autor = COALESCE(excluded.autor, org_msjs.autor), datos = excluded.datos, de_marca = MAX(org_msjs.de_marca, excluded.de_marca)`).bind(x.id, x.red, x.tipo, x.pub_id || null, x.hilo || null, x.padre || null, x.autor || null, x.autor_id || null, txt(x.texto, 8000), x.en, x.de_marca ? 1 : 0, x.de_marca ? "marca" : "pendiente", JSON.stringify(x.extra || {}));
}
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
// liviano: solo la bandeja (comentarios y privados), cada 30 min. Salta métricas, YouTube, LinkedIn y TikTok, y no vuelve a
// consultar lo que en la última corrida faltó por permiso (eso lo revisa la corrida completa diaria o «Actualizar ahora»).
export async function recoger(env, por = "cron", { liviano = false } = {}) {
  const db = env.DB, f = hoyCL(), st = [], permisos = {}, resumen = { pubs: 0, msjs: 0 }, vigentes = {};
  const previa = liviano ? await db.prepare("SELECT permisos FROM org_corridas WHERE por != 'bandeja' ORDER BY id DESC LIMIT 1").first() : null;
  const antes = previa ? JSON.parse(previa.permisos || "{}") : {};
  const saltar = (clave) => liviano && antes[clave]?.falta === true;
  const cuenta = (red, d) => st.push(db.prepare("INSERT OR REPLACE INTO org_cuentas (red, fecha, seguidores, siguiendo, publicaciones, datos) VALUES (?,?,?,?,?,?)").bind(red, f, d.seguidores ?? null, d.siguiendo ?? null, d.publicaciones ?? null, JSON.stringify(d.extra || {})));
  const pub = (p) => { resumen.pubs++; st.push(db.prepare("INSERT OR REPLACE INTO org_pubs (id, red, fecha, tipo, texto, enlace, miniatura, datos) VALUES (?,?,?,?,?,?,?,?)").bind(p.id, p.red, p.fecha, p.tipo, txt(p.texto, 4000), p.enlace || "", p.miniatura || "", JSON.stringify(p.extra || {}))); };
  const pubDia = (id, m) => st.push(db.prepare("INSERT OR REPLACE INTO org_pub_dia (pub_id, fecha, likes, comentarios, compartidos, guardados, vistas, alcance, interacciones) VALUES (?,?,?,?,?,?,?,?,?)").bind(id, f, m.likes ?? null, m.comentarios ?? null, m.compartidos ?? null, m.guardados ?? null, m.vistas ?? null, m.alcance ?? null, m.interacciones ?? null));
  // Un mensaje nuevo entra como pendiente; uno que ya existe solo actualiza su texto y sus datos (nunca pisa la gestión del equipo).
  // Sin el permiso de comentarios Meta no dice quién comentó: un comentario con los datos de contacto de Neisstech es de la marca.
  const msj = (x) => { resumen.msjs++; st.push(sqlMsj(db, x)); };

  // Instagram
  const IG = CUENTAS.instagram;
  const perfil = await intento(permisos, "ig_perfil", () => graph(env, IG, { fields: "username,followers_count,follows_count,media_count,profile_picture_url" }));
  if (perfil) cuenta("instagram", { seguidores: perfil.followers_count, siguiendo: perfil.follows_count, publicaciones: perfil.media_count, extra: { usuario: perfil.username, foto: perfil.profile_picture_url } });
  const medios = await intento(permisos, "ig_publicaciones", () => todasLasPaginas(env, `${IG}/media`, { fields: "id,caption,media_type,media_product_type,timestamp,like_count,comments_count,permalink,thumbnail_url,media_url", limit: "100" }));
  if (medios) vigentes.instagram = medios.map((m) => "ig_" + m.id);
  for (const m of medios || []) {
    const tipo = m.media_product_type === "REELS" ? "reel" : m.media_type === "CAROUSEL_ALBUM" ? "carrusel" : m.media_type === "VIDEO" ? "video" : "imagen";
    pub({ id: "ig_" + m.id, red: "instagram", fecha: m.timestamp, tipo, texto: m.caption, enlace: m.permalink, miniatura: m.thumbnail_url || (m.media_type !== "VIDEO" ? m.media_url : ""), extra: { media_id: m.id } });
    pubDia("ig_" + m.id, { likes: m.like_count, comentarios: m.comments_count });
  }
  // Métricas por publicación (alcance, guardados, compartidos, vistas): necesitan instagram_manage_insights.
  // Una sola consulta en lote a Meta (hasta 50 por lote): Cloudflare permite 50 consultas externas por ejecución y
  // una por publicación dejaba sin cupo a YouTube, LinkedIn y TikTok.
  if (medios?.length && !liviano) await intento(permisos, "ig_metricas_pub", async () => {
    for (let i = 0; i < medios.length; i += 50) {
      const grupo = medios.slice(i, i + 50);
      const batch = grupo.map((m) => ({ method: "GET", relative_url: `${m.id}/insights?metric=${m.media_product_type === "REELS" || m.media_type === "VIDEO" ? "reach,saved,shares,views,total_interactions" : "reach,saved,shares,total_interactions"}` }));
      const r = await fetch(G + "/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ access_token: env.META_PAGE_TOKEN || "", batch: JSON.stringify(batch) }) });
      const res = await r.json();
      if (!Array.isArray(res)) { const e = res.error || {}; if ([10, 200].includes(e.code)) throw new FaltaPermiso(e.message); throw new Error(`Meta ${e.code}: ${e.message}`); }
      let conPermiso = 0;
      res.forEach((x, k) => {
        const m = grupo[k], d = (() => { try { return JSON.parse(x?.body || "{}"); } catch { return {}; } })();
        // Las publicaciones de antes de que la cuenta fuera de empresa no tienen métricas (Meta 100, subcódigo 2108006): se saltan.
        if (d.error) { if (d.error.code === 10) conPermiso--; return; }
        conPermiso++;
        const v = Object.fromEntries((d.data || []).map((z) => [z.name, z.values?.[0]?.value ?? z.total_value?.value]));
        pubDia("ig_" + m.id, { likes: m.like_count, comentarios: m.comments_count, alcance: v.reach, guardados: v.saved, compartidos: v.shares, vistas: v.views, interacciones: v.total_interactions });
      });
      if (conPermiso < 0) throw new FaltaPermiso("Application does not have permission for this action");
    }
  });
  // Cuenta: alcance diario, visitas al perfil y público (necesitan instagram_manage_insights).
  if (!liviano) await intento(permisos, "ig_metricas_cuenta", async () => {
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
        if (c.username || c.from?.username) resumen.ig_con_usuario = true;
        msj({ id: "igc_" + c.id, red: "instagram", tipo: "comentario", pub_id: "ig_" + m.id, autor: c.username || c.from?.username, autor_id: c.from?.id, texto: c.text, en: c.timestamp, de_marca: marca, extra: { comment_id: c.id, likes: c.like_count } });
        for (const r of c.replies?.data || []) msj({ id: "igc_" + r.id, red: "instagram", tipo: "comentario", pub_id: "ig_" + m.id, padre: "igc_" + c.id, autor: r.username || r.from?.username, autor_id: r.from?.id, texto: r.text, en: r.timestamp, de_marca: (r.username || r.from?.username) === perfil?.username, extra: { comment_id: r.id } });
      }
    }
  });
  // Con instagram_manage_comments Meta entrega el usuario de cada comentario (y deja responder).
  permisos.ig_usuario_comentario = resumen.ig_con_usuario ? { ok: true } : { ok: false, falta: true, nota: "Sin instagram_manage_comments Meta no entrega quién comentó ni deja responder." };

  // Facebook
  const PG = CUENTAS.pagina;
  const pag = await intento(permisos, "fb_pagina", () => graph(env, PG, { fields: "name,fan_count,followers_count,link" }));
  if (pag) cuenta("facebook", { seguidores: pag.followers_count ?? pag.fan_count, extra: { nombre: pag.name, me_gusta: pag.fan_count, enlace: pag.link } });
  const posts = await intento(permisos, "fb_publicaciones", () => todasLasPaginas(env, `${PG}/published_posts`, { fields: "id,created_time,message,story,full_picture,permalink_url,status_type", limit: "100" }));
  if (posts) vigentes.facebook = posts.map((p) => "fb_" + p.id);
  for (const p of posts || []) pub({ id: "fb_" + p.id, red: "facebook", fecha: p.created_time, tipo: /video/.test(p.status_type || "") ? "video" : /photo/.test(p.status_type || "") ? "imagen" : "texto", texto: p.message || p.story, enlace: p.permalink_url, miniatura: p.full_picture, extra: { post_id: p.id, status: p.status_type, es_cambio_perfil: !p.message && /updated their (cover|profile)/.test(p.story || "") } });
  if (!liviano) await intento(permisos, "fb_metricas_pub", async () => {
    for (const p of posts || []) {
      const d = await graph(env, p.id, { fields: "reactions.summary(true).limit(0),comments.summary(true).limit(0),shares" });
      pubDia("fb_" + p.id, { likes: d.reactions?.summary?.total_count, comentarios: d.comments?.summary?.total_count, compartidos: d.shares?.count ?? 0 });
    }
  });
  if (!saltar("fb_comentarios")) await intento(permisos, "fb_comentarios", async () => {
    for (const p of posts || []) {
      const cs = await todasLasPaginas(env, `${p.id}/comments`, { fields: "id,message,created_time,from,comment_count,comments{id,message,created_time,from}", limit: "50", filter: "toplevel" }, 5);
      for (const c of cs) {
        msj({ id: "fbc_" + c.id, red: "facebook", tipo: "comentario", pub_id: "fb_" + p.id, autor: c.from?.name, autor_id: c.from?.id, texto: c.message, en: c.created_time, de_marca: c.from?.id === PG, extra: { comment_id: c.id } });
        for (const r of c.comments?.data || []) msj({ id: "fbc_" + r.id, red: "facebook", tipo: "comentario", pub_id: "fb_" + p.id, padre: "fbc_" + c.id, autor: r.from?.name, autor_id: r.from?.id, texto: r.message, en: r.created_time, de_marca: r.from?.id === PG, extra: { comment_id: r.id } });
      }
    }
  });
  // Comentarios de los anuncios (Meta Ads): sus posts no salen en el perfil ni en la página, así que se buscan desde la
  // cuenta publicitaria. Cada 30 min solo los anuncios encendidos; la corrida diaria, todos. Una consulta en lote por red.
  await intento(permisos, "ads_comentarios", async () => {
    const ads = await todasLasPaginas(env, `act_${CUENTAS.ads}/ads`, { fields: "id,name,effective_status,creative{effective_instagram_media_id,effective_object_story_id,instagram_permalink_url,thumbnail_url,image_url,body,title}", limit: "200",
      ...(liviano ? { effective_status: JSON.stringify(["ACTIVE", "PENDING_REVIEW", "IN_PROCESS", "WITH_ISSUES"]) } : {}) }, 5);
    const yaIg = new Set((medios || []).map((m) => m.id)), yaFb = new Set((posts || []).map((p) => p.id)), ig = new Map(), fb = new Map();
    for (const a of ads) {
      const c = a.creative || {}, info = { anuncio: a.name, ad_id: a.id, estado: a.effective_status, texto: c.body || c.title || "", miniatura: c.image_url || c.thumbnail_url || "", enlace: c.instagram_permalink_url || "" };
      // Un post orgánico promocionado ya se recoge como orgánico: aquí solo los posts propios del anuncio.
      if (c.effective_instagram_media_id && !yaIg.has(c.effective_instagram_media_id) && !ig.has(c.effective_instagram_media_id)) ig.set(c.effective_instagram_media_id, info);
      if (c.effective_object_story_id && !yaFb.has(c.effective_object_story_id) && !fb.has(c.effective_object_story_id)) fb.set(c.effective_object_story_id, info);
    }
    const enLote = async (rutas) => {
      const out = [];
      for (let i = 0; i < rutas.length; i += 50) {
        const r = await fetch(G + "/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ access_token: env.META_PAGE_TOKEN || "", batch: JSON.stringify(rutas.slice(i, i + 50).map((u) => ({ method: "GET", relative_url: u }))) }) });
        const res = await r.json(); if (!Array.isArray(res)) throw new Error(`Meta ${res.error?.code}: ${res.error?.message}`);
        out.push(...res.map((x) => { try { return JSON.parse(x?.body || "{}"); } catch { return {}; } }));
      }
      return out;
    };
    const pubAnuncio = (id, red, info) => pub({ id, red, fecha: info.fecha || null, tipo: "anuncio", texto: info.texto, enlace: info.enlace, miniatura: info.miniatura, extra: { anuncio: info.anuncio, ad_id: info.ad_id, estado: info.estado } });
    const igIds = [...ig.keys()], igRes = await enLote(igIds.map((m) => `${m}?fields=id,timestamp,permalink,media_type,media_url,thumbnail_url,comments_count,comments.limit(50){id,text,timestamp,username,from,like_count,replies{id,text,timestamp,username,from}}`));
    igRes.forEach((d, k) => {
      if (d.error) return;
      const info = ig.get(igIds[k]), pid = "ig_" + igIds[k];
      pubAnuncio(pid, "instagram", { ...info, fecha: d.timestamp, enlace: d.permalink || info.enlace, miniatura: d.thumbnail_url || (d.media_type !== "VIDEO" ? d.media_url : "") || info.miniatura });
      for (const c of d.comments?.data || []) {
        const u = c.username || c.from?.username;
        msj({ id: "igc_" + c.id, red: "instagram", tipo: "comentario", pub_id: pid, autor: u, autor_id: c.from?.id, texto: c.text, en: c.timestamp, de_marca: u === perfil?.username, extra: { comment_id: c.id, likes: c.like_count, anuncio: info.anuncio } });
        for (const r of c.replies?.data || []) msj({ id: "igc_" + r.id, red: "instagram", tipo: "comentario", pub_id: pid, padre: "igc_" + c.id, autor: r.username || r.from?.username, autor_id: r.from?.id, texto: r.text, en: r.timestamp, de_marca: (r.username || r.from?.username) === perfil?.username, extra: { comment_id: r.id, anuncio: info.anuncio } });
      }
    });
    resumen.ads = { anuncios: ads.length, ig: igIds.length, fb: fb.size };
    // Facebook: leer comentarios necesita pages_read_user_content (igual que los orgánicos). Sin él, queda anotado como falta de permiso.
    const fbIds = saltar("ads_comentarios_fb") ? [] : [...fb.keys()], fbRes = await enLote(fbIds.map((s) => `${s}/comments?fields=id,message,created_time,from,comments{id,message,created_time,from}&limit=50&filter=toplevel`));
    let fbFalta = null;
    fbRes.forEach((d, k) => {
      if (d.error) { if (d.error.code === 10 || d.error.code === 200) fbFalta = d.error.message; return; }
      const info = fb.get(fbIds[k]), pid = "fb_" + fbIds[k];
      pubAnuncio(pid, "facebook", { ...info, enlace: info.enlace || `https://www.facebook.com/${fbIds[k]}` });
      for (const c of d.data || []) {
        msj({ id: "fbc_" + c.id, red: "facebook", tipo: "comentario", pub_id: pid, autor: c.from?.name, autor_id: c.from?.id, texto: c.message, en: c.created_time, de_marca: c.from?.id === PG, extra: { comment_id: c.id, anuncio: info.anuncio } });
        for (const r of c.comments?.data || []) msj({ id: "fbc_" + r.id, red: "facebook", tipo: "comentario", pub_id: pid, padre: "fbc_" + c.id, autor: r.from?.name, autor_id: r.from?.id, texto: r.message, en: r.created_time, de_marca: r.from?.id === PG, extra: { comment_id: r.id, anuncio: info.anuncio } });
      }
    });
    if (fbIds.length) permisos.ads_comentarios_fb = fbFalta ? { ok: false, falta: true, error: txt(fbFalta, 300) } : { ok: true };
  });

  // Mensajes privados (Messenger e Instagram Direct): pages_messaging / instagram_manage_messages.
  for (const [red, plat, clave] of [["facebook", "messenger", "fb_mensajes"], ["instagram", "instagram", "ig_mensajes"]]) {
    if (!saltar(clave)) await intento(permisos, clave, async () => {
      const hilos = await todasLasPaginas(env, `${PG}/conversations`, { platform: plat, fields: "id,updated_time,participants,messages.limit(25){id,message,created_time,from,to}", limit: "50" }, 5);
      for (const h of hilos) for (const mm of h.messages?.data || []) {
        const marca = mm.from?.id === PG || mm.from?.id === CUENTAS.instagram;
        const otro = (h.participants?.data || []).find((x) => x.id !== PG && x.id !== CUENTAS.instagram);
        if (otro?.id) st.push(db.prepare("UPDATE org_msjs SET hilo = ? WHERE hilo = ?").bind(h.id, "c_" + otro.id));
        msj({ id: `${red === "facebook" ? "fbm" : "igm"}_${mm.id}`, red, tipo: "mensaje", hilo: h.id, autor: mm.from?.name || mm.from?.username, autor_id: mm.from?.id, texto: mm.message, en: mm.created_time, de_marca: marca, extra: { contacto_id: otro?.id, contacto: otro?.name || otro?.username } });
      }
    });
  }

  // YouTube conectado por OAuth: todo el canal, comentarios y métricas. Si no, el feed público.
  if (!liviano) {
  const ytOk = await intento(permisos, "yt_oauth", async () => { if (!(await recogerYoutube(env, { pub, pubDia, cuenta, msj, st, f }))) throw new FaltaPermiso("YouTube sin conectar"); return true; });
  if (!ytOk) {
  // YouTube sin credenciales: TODOS los videos y shorts del canal (listado de la página), con fecha exacta desde «player»
  // una sola vez por video. El feed RSS (últimos 15) solo aporta los me gusta, que el listado no trae.
  await intento(permisos, "yt_videos", async () => {
    const L = await listarYoutube(), conocidos = new Map((await db.prepare("SELECT id, fecha, tipo, texto, miniatura, datos FROM org_pubs WHERE red = 'youtube'").all()).results.map((r) => [r.id, r]));
    const megusta = {}, fechaRss = {}, vistasRss = {};   // el feed trae los últimos 15: todo video nuevo pasa por aquí con su fecha exacta
    try { const x = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CUENTAS.youtube}`)).text(); for (const e of x.split("<entry>").slice(1)) { const id = /<yt:videoId>([^<]+)/.exec(e)?.[1], c = /<media:starRating count="(\d+)"/.exec(e)?.[1]; if (id && c != null) megusta[id] = +c; if (id) { fechaRss[id] = /<published>([^<]+)/.exec(e)?.[1]; const vw = /<media:statistics views="(\d+)"/.exec(e)?.[1]; if (vw != null) vistasRss[id] = +vw; } } } catch {}
    let llamadas = 0;
    const previas = new Map((await db.prepare("SELECT pub_id, vistas FROM org_pub_dia WHERE pub_id LIKE 'yt_%' AND vistas IS NOT NULL ORDER BY fecha").all()).results.map((r) => [r.pub_id, r.vistas]));
    const player = async (id) => { for (let i = 0; i < 3; i++) { const x = await playerYoutube(L.key, L.ver, id).catch(() => null); if (x) return x; await new Promise((r) => setTimeout(r, 400)); } return null; };
    for (const v of L.videos) {
      const k = "yt_" + v.id, ya = conocidos.get(k), d = ya ? JSON.parse(ya.datos || "{}") : {};
      let info = null;
      if ((!ya?.fecha || !d.segundos || v.vistas == null) && llamadas < 25) { llamadas++; info = await player(v.id); if (!info) (resumen.yt_sin_detalle ||= []).push(v.id); }
      const seg = info?.segundos || d.segundos || null;
      const exactas = info?.vistas ?? v.vistas ?? vistasRss[v.id] ?? null, aprox = exactas == null && v.aprox != null;
      pub({ id: k, red: "youtube", fecha: ya?.fecha || info?.fecha || fechaRss[v.id] || null, tipo: v.corto ? "short" : "video",
        texto: info ? [info.titulo, info.descripcion].filter(Boolean).join("\n\n") : ya?.texto || v.titulo, enlace: v.corto ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`,
        miniatura: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, extra: { video_id: v.id, segundos: seg, vistas_aprox: aprox || undefined } });
      // Vistas: exactas (player, listado o RSS); si YouTube no responde, la cifra pública redondeada (marcada) o la última conocida
      pubDia(k, { vistas: exactas ?? (aprox ? v.aprox : previas.get(k) ?? null), likes: megusta[v.id] ?? null });
    }
    vigentes.youtube = L.videos.map((v) => "yt_" + v.id);
    resumen.youtube = { videos: L.videos.length, consultas: llamadas };
  });
  await intento(permisos, "yt_canal", async () => {
    const h = await (await fetch(`https://www.youtube.com/channel/${CUENTAS.youtube}`, { headers: { "User-Agent": "Mozilla/5.0 (Macintosh)", "Accept-Language": "es", Cookie: "CONSENT=YES+1" } })).text();
    const s = /"([\d.,]+\s*(?:mil|k|M)?)\s*(?:suscriptores|subscribers)"/.exec(h)?.[1] || /([\d.,]+)\s*(?:suscriptores|subscribers)/.exec(h)?.[1];
    if (!s) throw new Error("La página del canal no mostró los suscriptores");
    const nn = /mil|k/i.test(s) ? Math.round(parseFloat(s.replace(",", ".")) * 1000) : +s.replace(/[.,\s]/g, "");
    cuenta("youtube", { seguidores: nn, extra: { canal: CUENTAS.yt_handle } });
  });
  } else { permisos.yt_videos = { ok: true }; permisos.yt_canal = { ok: true }; }
  // LinkedIn (página pública): seguidores y publicaciones recientes. No se borra lo que ya no aparece: la vista pública muestra solo las últimas.
  await intento(permisos, "li_publico", async () => {
    const L = await leerLinkedIn();
    if (L.seguidores != null) cuenta("linkedin", { seguidores: L.seguidores, extra: { pagina: "neisstech-spa" } });
    for (const p of L.pubs) {
      pub({ id: "li_" + p.id, red: "linkedin", fecha: p.fecha, tipo: p.video ? "video" : p.miniatura ? "imagen" : "texto", texto: p.texto, enlace: `https://www.linkedin.com/feed/update/urn:li:activity:${p.id}/`, miniatura: p.miniatura, extra: { activity: p.id } });
      pubDia("li_" + p.id, { likes: p.reacciones, comentarios: p.comentarios });
    }
    resumen.linkedin = L.pubs.length;
  });
  // TikTok (perfil público): todos los videos con reproducciones.
  await intento(permisos, "tt_publico", async () => {
    const T = await leerTikTok();
    cuenta("tiktok", { seguidores: null, publicaciones: T.videos.length, extra: { usuario: "@neisstechspa", nota: "TikTok oculta los seguidores en lo público" } });
    for (const v of T.videos) { pub({ id: "tt_" + v.id, red: "tiktok", fecha: v.fecha, tipo: "video", texto: v.texto, enlace: `https://www.tiktok.com/@neisstechspa/video/${v.id}`, miniatura: v.miniatura, extra: { video_id: v.id } }); pubDia("tt_" + v.id, { vistas: v.vistas }); }
    vigentes.tiktok = T.videos.map((v) => "tt_" + v.id);
    resumen.tiktok = T.videos.length;
  });
  permisos.linkedin = { ok: false, falta: true, nota: "Historial completo, impresiones, comentarios y responder necesitan la Community Management API." };
  permisos.tiktok = { ok: false, falta: true, nota: "Seguidores, me gusta, comentarios y audiencia necesitan la Display API de TikTok." };
  }

  if (!liviano) for (const [red, ids] of Object.entries(vigentes)) if (ids.length) st.push(db.prepare("DELETE FROM org_pubs WHERE red = ? AND tipo != 'anuncio' AND id NOT IN (SELECT value FROM json_each(?))").bind(red, JSON.stringify(ids)));
  st.push(db.prepare("INSERT INTO org_corridas (en, por, resumen, permisos) VALUES (?,?,?,?)").bind(ahora(), liviano ? "bandeja" : por, JSON.stringify(resumen), JSON.stringify(liviano ? { ...antes, ...permisos } : permisos)));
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
    db.prepare("SELECT * FROM org_msjs WHERE estado IS NOT 'borrado' ORDER BY en DESC"),
    db.prepare("SELECT * FROM org_resp ORDER BY en DESC"),
    db.prepare("SELECT * FROM org_sug WHERE estado = 'nueva' ORDER BY en DESC"),
    db.prepare("SELECT en, por, resumen, permisos FROM org_corridas ORDER BY id DESC LIMIT 1"),
  ]);
  const J = (s) => { try { return JSON.parse(s || "{}"); } catch { return {}; } };
  const u = co.results[0];
  return {
    cuentas: c.results.map((r) => ({ ...r, datos: J(r.datos) })), pubs: p.results.map((r) => ({ ...r, datos: J(r.datos) })), pub_dia: pd.results,
    cuenta_dia: cd.results.map((r) => ({ ...r, datos: J(r.datos) })), msjs: ms.results.map((r) => ({ ...r, datos: J(r.datos) })), respuestas: rs.results, sugerencias: sg.results,
    corrida: u ? { en: u.en, por: u.por, ...J(u.resumen), permisos: J(u.permisos) } : null, cuentas_ids: CUENTAS, conexiones: await estadoConexiones(env),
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
    const ult = m.hilo ? await env.DB.prepare("SELECT MAX(en) en FROM org_msjs WHERE hilo = ? AND de_marca = 0").bind(m.hilo).first() : null;
    if (Date.now() - new Date(ult?.en || m.en) > 24 * 36e5) return { error: "Pasaron más de 24 horas desde su último mensaje: Meta no deja responder por la API fuera de esa ventana. Respóndele desde la app de Meta Business Suite." };
    ruta = `${CUENTAS.pagina}/messages`; cuerpo = { recipient: { id: d.contacto_id || m.autor_id }, messaging_type: "RESPONSE", message: { text: texto } };
  } else if (m.red === "youtube" && m.tipo === "comentario") {
    const y = await responderYoutube(env, m, texto);
    if (y.error) { await env.DB.prepare("INSERT INTO org_resp (id, msj_id, texto, por, en, ok, error) VALUES (?,?,?,?,?,0,?)").bind(crypto.randomUUID(), m.id, texto, por, ahora(), txt(y.error, 500)).run(); return y; }
    const en = ahora();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO org_resp (id, msj_id, texto, por, en, ok, externo) VALUES (?,?,?,?,?,1,?)").bind(crypto.randomUUID(), m.id, texto, por, en, y.id),
      env.DB.prepare("UPDATE org_msjs SET estado = 'respondido', respondido_en = ?, respondido_por = ? WHERE id = ?").bind(en, por, m.id),
      env.DB.prepare("INSERT OR IGNORE INTO org_msjs (id, red, tipo, pub_id, padre, autor, texto, en, de_marca, estado, datos) VALUES (?,?,?,?,?,?,?,?,1,'marca',?)").bind("ytc_" + y.id, "youtube", "comentario", m.pub_id, m.id, "Neisstech · " + por, texto, en, JSON.stringify({ comment_id: y.id })),
    ]);
    return { ok: true, en, por };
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

// ── Borrar lo nuestro ──
// Comentarios: se borran en la red (Instagram, Facebook o YouTube). Privados: Meta no permite borrarlos ni anularlos por API,
// así que solo se quitan de la plataforma si la persona lo confirma (b.solo_aqui), y siguen visibles para el cliente.
export async function borrar(env, b, por) {
  const m = await env.DB.prepare("SELECT * FROM org_msjs WHERE id = ?").bind(String(b?.id || "")).first();
  if (!m) return { error: "Ese mensaje ya no existe" };
  if (!m.de_marca) return { error: "Solo se pueden borrar los mensajes de Neisstech" };
  const d = JSON.parse(m.datos || "{}");
  if (m.tipo === "mensaje") {
    if (!b.solo_aqui) return { error: "Meta no permite borrar privados por API. Anúlalo desde Instagram o Messenger; aquí solo se puede quitar de la plataforma.", solo_aqui: true };
  } else if (m.red === "youtube") {
    const y = await borrarYoutube(env, d.comment_id); if (y.error) return y;
  } else if (m.red === "instagram" || m.red === "facebook") {
    if (!d.comment_id) return { error: "No se encontró el id del comentario en la red" };
    const r = await fetch(`${G}/${d.comment_id}?access_token=${encodeURIComponent(env.META_PAGE_TOKEN || "")}`, { method: "DELETE" });
    const out = await r.json().catch(() => ({}));
    // 100 con «does not exist»: ya no estaba en la red (borrado desde la app): igual se quita de aquí.
    if (out.error && !(out.error.code === 100 && /exist|not found/i.test(out.error.message || ""))) {
      const falta = [10, 200, 230].includes(out.error.code);
      return { error: falta ? `Meta no dejó borrar: al token le falta el permiso (${m.red === "instagram" ? "instagram_manage_comments" : "pages_manage_engagement"}).` : "Meta respondió: " + out.error.message };
    }
  } else return { error: "Esta red no permite borrar desde aquí" };
  const en = ahora();
  await env.DB.batch([
    env.DB.prepare("UPDATE org_msjs SET estado = 'borrado', nota = ? WHERE id = ?").bind(`Borrado por ${por} · ${en}${m.tipo === "mensaje" ? " (solo en la plataforma)" : ""}`, m.id),
    env.DB.prepare("INSERT INTO org_resp (id, msj_id, texto, por, en, ok, externo) VALUES (?,?,?,?,?,1,?)").bind(crypto.randomUUID(), m.id, "[borrado] " + txt(m.texto, 1900), por, en, "borrado"),
    // Si era la única respuesta nuestra a un comentario, ese comentario vuelve a quedar sin responder.
    ...(m.padre ? [env.DB.prepare(`UPDATE org_msjs SET estado = 'pendiente', respondido_en = NULL, respondido_por = NULL WHERE id = ? AND estado = 'respondido'
      AND NOT EXISTS (SELECT 1 FROM org_msjs r WHERE r.padre = ? AND r.de_marca = 1 AND r.estado IS NOT 'borrado')`).bind(m.padre, m.padre)] : []),
  ]);
  return { ok: true };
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

// ════════════════ Conexiones por OAuth (5-dic-2026) ════════════════
// Los tokens se guardan cifrados (AES-GCM, clave derivada de SESION_SECRETO) en org_tokens. Nunca salen al navegador.
const encU = new TextEncoder(), b64 = (u8) => btoa(String.fromCharCode(...u8)), deb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function claveTokens(env) { const h = await crypto.subtle.digest("SHA-256", encU.encode("org-tokens:" + env.SESION_SECRETO)); return crypto.subtle.importKey("raw", h, "AES-GCM", false, ["encrypt", "decrypt"]); }
async function guardarToken(env, red, datos) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await claveTokens(env), encU.encode(JSON.stringify(datos))));
  await env.DB.prepare("INSERT OR REPLACE INTO org_tokens (red, datos, en) VALUES (?, ?, ?)").bind(red, b64(iv) + "." + b64(c), ahora()).run();
}
async function leerToken(env, red) {
  const r = await env.DB.prepare("SELECT datos FROM org_tokens WHERE red = ?").bind(red).first(); if (!r) return null;
  const [iv, c] = r.datos.split(".");
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deb64(iv) }, await claveTokens(env), deb64(c)))); } catch { return null; }
}
async function firmaEstado(env, txt_) { const k = await crypto.subtle.importKey("raw", encU.encode(env.SESION_SECRETO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return b64(new Uint8Array(await crypto.subtle.sign("HMAC", k, encU.encode(txt_)))).replace(/[+/=]/g, ""); }
export async function estadoConexiones(env) {
  const yt = await env.DB.prepare("SELECT en FROM org_tokens WHERE red = 'youtube'").first().catch(() => null);
  return { youtube: { configurado: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), conectado: !!yt, desde: yt?.en || null }, meta_tiempo_real: { configurado: !!(env.META_APP_SECRET && env.META_WEBHOOK_TOKEN) } };
}

// ── YouTube (Google OAuth): comentarios, responder y métricas del canal ──
const G_AUTH = "https://accounts.google.com/o/oauth2/v2/auth", G_TOKEN = "https://oauth2.googleapis.com/token", YT = "https://www.googleapis.com/youtube/v3";
const G_SCOPES = "https://www.googleapis.com/auth/youtube.force-ssl https://www.googleapis.com/auth/yt-analytics.readonly";
export const RETORNO_GOOGLE = "https://neisstech-campanas-api.maxpino.workers.dev/org/oauth/google";
export const APP_URL = "https://sudo-osito.github.io/neisstech-campanas/";
export async function urlConectarYoutube(env, por) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return { error: "Falta crear el cliente de Google (ver Cuentas → YouTube)." };
  const est = b64(encU.encode(JSON.stringify({ n: por, e: Date.now() + 15 * 60e3 }))).replace(/=+$/, ""), st = est + "." + (await firmaEstado(env, est));
  const u = new URL(G_AUTH);
  for (const [k, v] of Object.entries({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: RETORNO_GOOGLE, response_type: "code", scope: G_SCOPES, access_type: "offline", prompt: "consent", include_granted_scopes: "true", state: st })) u.searchParams.set(k, v);
  return { url: u.toString() };
}
export async function retornoGoogle(env, url) {
  const vuelta = (q) => Response.redirect(APP_URL + "#/org/cuentas?" + q, 302);
  const [est, f] = (url.searchParams.get("state") || "").split(".");
  if (!est || f !== (await firmaEstado(env, est))) return vuelta("error=estado");
  const s = JSON.parse(new TextDecoder().decode(deb64(est + "=".repeat((4 - (est.length % 4)) % 4))));
  if (s.e < Date.now()) return vuelta("error=vencido");
  if (url.searchParams.get("error")) return vuelta("error=" + encodeURIComponent(url.searchParams.get("error")));
  const r = await fetch(G_TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: url.searchParams.get("code") || "", client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: RETORNO_GOOGLE, grant_type: "authorization_code" }) });
  const t = await r.json();
  if (!t.refresh_token) return vuelta("error=" + encodeURIComponent(t.error_description || t.error || "sin_refresh_token"));
  const ch = await (await fetch(`${YT}/channels?part=id,snippet&mine=true`, { headers: { Authorization: "Bearer " + t.access_token } })).json();
  const canal = ch.items?.[0];
  if (canal && canal.id !== CUENTAS.youtube) return vuelta("error=" + encodeURIComponent(`La cuenta autorizada es del canal ${canal.snippet?.title}, no de @neisstech`));
  await guardarToken(env, "youtube", { refresh: t.refresh_token, por: s.n, canal: canal?.id });
  return vuelta("conectado=youtube");
}
async function accesoYoutube(env) {
  const tk = await leerToken(env, "youtube"); if (!tk) return null;
  const r = await (await fetch(G_TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: tk.refresh, grant_type: "refresh_token" }) })).json();
  if (!r.access_token) throw new Error("Google no renovó el acceso: " + (r.error_description || r.error) + ". Hay que volver a conectar YouTube.");
  return r.access_token;
}
const ytGet = async (tok, ruta) => { const r = await (await fetch(ruta.startsWith("http") ? ruta : YT + ruta, { headers: { Authorization: "Bearer " + tok } })).json(); if (r.error) throw new Error("YouTube: " + r.error.message); return r; };
// Recolección con OAuth: todos los videos con estadísticas, comentarios (con respuestas) y métricas diarias del canal.
export async function recogerYoutube(env, { pub, pubDia, cuenta, msj, st, f }) {
  const tok = await accesoYoutube(env); if (!tok) return false;
  const ch = (await ytGet(tok, `/channels?part=statistics,contentDetails&id=${CUENTAS.youtube}`)).items[0];
  cuenta("youtube", { seguidores: +ch.statistics.subscriberCount, publicaciones: +ch.statistics.videoCount, extra: { canal: CUENTAS.yt_handle, vistas_totales: +ch.statistics.viewCount } });
  const ids = []; let pt = "";
  do { const p = await ytGet(tok, `/playlistItems?part=contentDetails&maxResults=50&playlistId=${ch.contentDetails.relatedPlaylists.uploads}${pt ? "&pageToken=" + pt : ""}`); ids.push(...p.items.map((x) => x.contentDetails.videoId)); pt = p.nextPageToken; } while (pt && ids.length < 500);
  for (let i = 0; i < ids.length; i += 50) {
    const v = await ytGet(tok, `/videos?part=snippet,statistics,contentDetails&id=${ids.slice(i, i + 50).join(",")}`);
    for (const x of v.items) {
      const dur = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(x.contentDetails.duration || "") || [], seg = (+dur[1] || 0) * 3600 + (+dur[2] || 0) * 60 + (+dur[3] || 0);
      pub({ id: "yt_" + x.id, red: "youtube", fecha: x.snippet.publishedAt, tipo: seg && seg <= 180 ? "short" : "video", texto: [x.snippet.title, x.snippet.description].filter(Boolean).join("\n\n"), enlace: `https://www.youtube.com/watch?v=${x.id}`, miniatura: x.snippet.thumbnails?.high?.url || x.snippet.thumbnails?.default?.url, extra: { video_id: x.id, segundos: seg } });
      pubDia("yt_" + x.id, { vistas: +x.statistics.viewCount || 0, likes: x.statistics.likeCount != null ? +x.statistics.likeCount : null, comentarios: x.statistics.commentCount != null ? +x.statistics.commentCount : null });
    }
  }
  pt = ""; let n = 0;
  do {
    const c = await ytGet(tok, `/commentThreads?part=snippet,replies&maxResults=100&allThreadsRelatedToChannelId=${CUENTAS.youtube}${pt ? "&pageToken=" + pt : ""}`);
    for (const th of c.items) {
      const tl = th.snippet.topLevelComment, s = tl.snippet, marca = s.authorChannelId?.value === CUENTAS.youtube;
      msj({ id: "ytc_" + tl.id, red: "youtube", tipo: "comentario", pub_id: s.videoId ? "yt_" + s.videoId : null, autor: s.authorDisplayName, autor_id: s.authorChannelId?.value, texto: s.textOriginal, en: s.publishedAt, de_marca: marca, extra: { comment_id: tl.id, likes: s.likeCount } });
      for (const r of th.replies?.comments || []) msj({ id: "ytc_" + r.id, red: "youtube", tipo: "comentario", pub_id: s.videoId ? "yt_" + s.videoId : null, padre: "ytc_" + tl.id, autor: r.snippet.authorDisplayName, autor_id: r.snippet.authorChannelId?.value, texto: r.snippet.textOriginal, en: r.snippet.publishedAt, de_marca: r.snippet.authorChannelId?.value === CUENTAS.youtube, extra: { comment_id: r.id } });
      n++;
    }
    pt = c.nextPageToken;
  } while (pt && n < 1000);
  const hasta = f, desde = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const a = await ytGet(tok, `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${desde}&endDate=${hasta}&metrics=views,estimatedMinutesWatched,averageViewDuration,subscribersGained,subscribersLost&dimensions=day&sort=day`);
  for (const row of a.rows || []) st.push(env.DB.prepare("INSERT OR REPLACE INTO org_cuenta_dia (red, fecha, datos) VALUES ('youtube', ?, ?)").bind(row[0], JSON.stringify({ vistas: row[1], minutos: row[2], duracion_media: row[3], ganados: row[4], perdidos: row[5] })));
  return true;
}
export async function borrarYoutube(env, id) {
  const tok = await accesoYoutube(env).catch(() => null); if (!tok) return { error: "YouTube no está conectado" };
  const r = await fetch(`${YT}/comments?id=${encodeURIComponent(id)}`, { method: "DELETE", headers: { Authorization: "Bearer " + tok } });
  return r.ok || r.status === 404 ? { ok: true } : { error: "YouTube respondió " + r.status };
}
export async function responderYoutube(env, m, texto) {
  const tok = await accesoYoutube(env); if (!tok) return { error: "YouTube no está conectado (ver Cuentas)." };
  const d = JSON.parse(m.datos || "{}");
  const r = await (await fetch(`${YT}/comments?part=snippet`, { method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify({ snippet: { parentId: d.comment_id, textOriginal: texto } }) })).json();
  return r.error ? { error: "YouTube respondió: " + r.error.message } : { id: r.id };
}

// ── Meta en tiempo real (webhooks): cada comentario o privado nuevo llega con su contenido y se guarda al instante ──
export async function webhookMeta(env, req, ctx) {
  const url = new URL(req.url);
  if (req.method === "GET") {   // verificación al suscribir
    if (env.META_WEBHOOK_TOKEN && url.searchParams.get("hub.verify_token") === env.META_WEBHOOK_TOKEN) return new Response(url.searchParams.get("hub.challenge") || "", { status: 200 });
    return new Response("No", { status: 403 });
  }
  if (!env.META_APP_SECRET) return new Response("Sin configurar", { status: 503 });
  const cuerpo = await req.text();
  const k = await crypto.subtle.importKey("raw", encU.encode(env.META_APP_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const esperado = "sha256=" + [...new Uint8Array(await crypto.subtle.sign("HMAC", k, encU.encode(cuerpo)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  if ((req.headers.get("X-Hub-Signature-256") || "") !== esperado) return new Response("Firma inválida", { status: 401 });
  let d; try { d = JSON.parse(cuerpo); } catch { return new Response("ok", { status: 200 }); }
  ctx.waitUntil(guardarAviso(env, d).catch((e) => console.log("webhook", e.message)));
  return new Response("ok", { status: 200 });
}

// Guarda lo que trae el aviso, sin consultar a Meta. Única consulta: el nombre de un contacto de privados que no conocemos.
// Los ids son los mismos que usa la recolección (igc_, fbc_, fbm_, igm_ + id de Meta), así que nada se duplica.
export async function guardarAviso(env, d) {
  const db = env.DB, st = [], PG = CUENTAS.pagina, IG = CUENTAS.instagram, plano = (t) => new Date(t > 1e12 ? t : t * 1000).toISOString();
  for (const e of d.entry || []) {
    // Comentarios: Instagram (field comments) y Facebook (field feed, item comment)
    for (const c of e.changes || []) {
      const v = c.value || {};
      if (d.object === "instagram" && c.field === "comments" && v.id) {
        const marca = v.from?.id === IG || v.from?.username === "neisstech";
        st.push(sqlMsj(db, { id: "igc_" + v.id, red: "instagram", tipo: "comentario", pub_id: v.media?.id ? "ig_" + v.media.id : null, padre: v.parent_id ? "igc_" + v.parent_id : null, autor: v.from?.username, autor_id: v.from?.id, texto: v.text, en: new Date().toISOString(), de_marca: marca, extra: { comment_id: v.id } }));
      }
      if (d.object === "page" && c.field === "feed" && v.item === "comment" && v.comment_id) {
        if (v.verb === "remove") { st.push(db.prepare("UPDATE org_msjs SET estado = 'archivado' WHERE id = ? AND estado = 'pendiente'").bind("fbc_" + v.comment_id)); continue; }
        if (v.verb !== "add" && v.verb !== "edited") continue;
        st.push(sqlMsj(db, { id: "fbc_" + v.comment_id, red: "facebook", tipo: "comentario", pub_id: v.post_id ? "fb_" + v.post_id : null, padre: v.parent_id && v.parent_id !== v.post_id ? "fbc_" + v.parent_id : null, autor: v.from?.name, autor_id: v.from?.id, texto: v.message, en: v.created_time ? plano(v.created_time) : new Date().toISOString(), de_marca: v.from?.id === PG, extra: { comment_id: v.comment_id } }));
      }
    }
    // Privados: Messenger (object page) e Instagram Direct (object instagram)
    for (const m of e.messaging || []) {
      if (!m.message?.mid) continue;
      const red = d.object === "instagram" ? "instagram" : "facebook", eco = !!m.message.is_echo;
      const contacto = eco ? m.recipient?.id : m.sender?.id;
      const prev = await db.prepare("SELECT hilo, autor FROM org_msjs WHERE tipo = 'mensaje' AND red = ? AND (autor_id = ? OR json_extract(datos, '$.contacto_id') = ?) AND hilo IS NOT NULL ORDER BY en DESC LIMIT 1").bind(red, contacto, contacto).first();
      let nombre = prev ? (await db.prepare("SELECT autor FROM org_msjs WHERE tipo = 'mensaje' AND red = ? AND autor_id = ? AND autor IS NOT NULL LIMIT 1").bind(red, contacto).first())?.autor || null : null;
      if (!prev && contacto) {   // contacto nuevo: una consulta para su nombre
        const r = await fetch(`${G}/${contacto}?fields=${red === "instagram" ? "username,name" : "name"}&access_token=${encodeURIComponent(env.META_PAGE_TOKEN || "")}`).then((x) => x.json()).catch(() => ({}));
        nombre = r.username || r.name || null;
      }
      const adj = (m.message.attachments || []).map((a) => a.type).join(", ");
      st.push(sqlMsj(db, { id: `${red === "facebook" ? "fbm" : "igm"}_${m.message.mid}`, red, tipo: "mensaje", hilo: prev?.hilo || "c_" + contacto, autor: eco ? "Neisstech" : nombre, autor_id: m.sender?.id, texto: m.message.text || (adj ? `[${adj}]` : ""), en: plano(m.timestamp || Date.now()), de_marca: eco, extra: { contacto_id: contacto, contacto: nombre } }));
    }
  }
  if (st.length) await db.batch(st);
  // Un comentario nuestro cierra el pendiente al que responde (igual que en la recolección).
  await db.prepare(`UPDATE org_msjs SET estado = 'respondido', respondido_en = COALESCE(respondido_en, (SELECT MIN(r.en) FROM org_msjs r WHERE r.padre = org_msjs.id AND r.de_marca = 1)), respondido_por = COALESCE(respondido_por, 'En la red')
    WHERE estado = 'pendiente' AND EXISTS (SELECT 1 FROM org_msjs r WHERE r.padre = org_msjs.id AND r.de_marca = 1)`).run();
  // Registro de los últimos 30 avisos tal como llegan (para diagnosticar lo que Meta manda y no se reconoce).
  const reg = JSON.parse((await db.prepare("SELECT datos FROM docs WHERE tipo = 'config' AND id = 'org_avisos'").first().catch(() => null))?.datos || "[]");
  reg.unshift({ en: new Date().toISOString(), n: st.length, aviso: txt(JSON.stringify(d), 3000) });
  await db.prepare("INSERT OR REPLACE INTO docs (tipo, id, datos) VALUES ('config', 'org_avisos', ?)").bind(JSON.stringify(reg.slice(0, 30))).run().catch(() => {});
  await db.prepare("INSERT OR REPLACE INTO docs (tipo, id, datos) VALUES ('config', 'org_ultimo_aviso', ?)").bind(JSON.stringify({ en: new Date().toISOString(), objeto: d.object, n: st.length })).run().catch(() => {});
  return st.length;
}

// ── YouTube sin credenciales: el listado completo del canal (videos y shorts) como lo carga la página de YouTube ──
// El feed RSS trae solo los últimos 15. La fecha exacta, la duración y las vistas exactas salen de «player», una vez por video nuevo.
const YT_H = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36", "Accept-Language": "es-CL,es;q=0.9", Cookie: "CONSENT=YES+1" };
const vistasAprox = (t) => { const m = /^([\d.,]+)\s*(K|M|mil)/i.exec(String(t || "").trim()); if (!m) return null; return Math.round(parseFloat(m[1].replace(",", ".")) * (/M/i.test(m[2]) ? 1e6 : 1e3)); };
const vistasTxt = (t) => { const s = String(t || ""); if (/sin vistas|no views/i.test(s)) return 0; const m = /^([\d.,]+)\s*(K|M|mil)?/i.exec(s.trim()); if (!m) return null; return m[2] ? null : +m[1].replace(/[.,]/g, ""); };   // abreviado (1,4 K) = no exacto
export async function listarYoutube(handle = CUENTAS.yt_handle) {
  const out = new Map(); let key, ver;
  const walk = (o, corto, sig) => {
    if (!o || typeof o !== "object") return;
    if (o.lockupViewModel?.contentId) { const l = o.lockupViewModel, md = l.metadata?.lockupMetadataViewModel; const filas = md?.metadata?.contentMetadataViewModel?.metadataRows || [];
      const vt = filas[0]?.metadataParts?.[0]?.text?.content; out.set(l.contentId, { id: l.contentId, titulo: md?.title?.content || "", vistas: vistasTxt(vt), aprox: vistasAprox(vt), corto: false }); }
    if (o.shortsLockupViewModel) { const s = o.shortsLockupViewModel, id = s.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId; const vt = s.overlayMetadata?.secondaryText?.content; if (id) out.set(id, { id, titulo: s.overlayMetadata?.primaryText?.content || "", vistas: vistasTxt(vt), aprox: vistasAprox(vt), corto: true }); }
    if (o.continuationItemRenderer) sig.push(o.continuationItemRenderer.continuationEndpoint?.continuationCommand?.token);
    for (const k in o) if (k !== "continuationItemRenderer") walk(o[k], corto, sig);
  };
  for (const tab of ["videos", "shorts"]) {
    const html = await (await fetch(`https://www.youtube.com/${handle}/${tab}`, { headers: YT_H })).text();
    const m = /var ytInitialData = (\{.*?\});<\/script>/s.exec(html); if (!m) throw new Error("YouTube cambió su página: no se pudo leer el listado");
    key ||= /"INNERTUBE_API_KEY":"([^"]+)"/.exec(html)?.[1]; ver ||= /"INNERTUBE_CLIENT_VERSION":"([^"]+)"/.exec(html)?.[1];
    let sig = []; walk(JSON.parse(m[1]), tab === "shorts", sig);
    for (let pagina = 0; sig[0] && pagina < 20; pagina++) {
      const c = sig[0]; sig = [];
      const r = await (await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${key}`, { method: "POST", headers: { ...YT_H, "Content-Type": "application/json" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: ver, hl: "es", gl: "CL" } }, continuation: c }) })).json();
      walk(r, tab === "shorts", sig);
    }
  }
  return { videos: [...out.values()], key, ver };
}
export async function playerYoutube(key, ver, id) {
  const r = await (await fetch(`https://www.youtube.com/youtubei/v1/player?key=${key}`, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: ver } }, videoId: id }) })).json();   // con hl/gl YouTube no entrega el detalle a Cloudflare
  const mf = r.microformat?.playerMicroformatRenderer, vd = r.videoDetails;
  if (!vd) return null;
  return { fecha: mf?.publishDate || mf?.uploadDate || null, vistas: vd.viewCount != null ? +vd.viewCount : null, segundos: +vd.lengthSeconds || null, titulo: vd.title, descripcion: vd.shortDescription || "", miniatura: vd.thumbnail?.thumbnails?.at(-1)?.url };
}

// ── LinkedIn y TikTok sin credenciales: lo que muestran sus páginas públicas ──
// LinkedIn: seguidores y publicaciones recientes de la página (la vista pública muestra solo las últimas; el historial se acumula día a día).
// TikTok: el perfil para insertar trae todos los videos con reproducciones. TikTok oculta los seguidores en lo público: quedan sin dato, nunca en 0.
const NAV = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36", "Accept-Language": "es-CL,es;q=0.9" };
const desHtml = (s) => String(s || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/[ \t]+/g, " ").replace(/\n\s+/g, "\n").trim();
export async function leerLinkedIn(slug = "neisstech-spa") {
  const r = await fetch(`https://www.linkedin.com/company/${slug}`, { headers: NAV, redirect: "follow" });
  const h = await r.text();
  if (!r.ok || !/data-activity-urn/.test(h)) throw new Error(`LinkedIn no mostró la página pública (${r.status})`);
  const seg = /([\d.,]+)\s*(?:seguidores|followers)/.exec(h)?.[1];
  const pubs = [], vistos = new Set();
  for (const [, urn, a] of h.matchAll(/<article[^>]*data-activity-urn="urn:li:activity:(\d+)"[^>]*>([\s\S]*?)<\/article>/g)) {
    const texto = desHtml(/data-test-id="main-feed-activity-card__commentary"[^>]*>([\s\S]*?)<\/p>/.exec(a)?.[1]);
    const fecha = new Date(Number(BigInt(urn) >> 22n)).toISOString(), clave = fecha.slice(0, 10) + texto.slice(0, 80);
    if (vistos.has(clave)) continue; vistos.add(clave);   // la misma publicación compartida dos veces
    const img = /<img[^>]+(?:data-delayed-url|src)="(https:\/\/media\.licdn\.com\/dms\/image\/[^"]+feedshare[^"]+)"/.exec(a)?.[1]?.replace(/&amp;/g, "&");
    pubs.push({ id: urn, fecha, texto, reacciones: /data-num-reactions="(\d+)"/.exec(a) ? +/data-num-reactions="(\d+)"/.exec(a)[1] : 0, comentarios: /data-num-comments="(\d+)"/.exec(a) ? +/data-num-comments="(\d+)"/.exec(a)[1] : null, miniatura: img || "", video: /<video/.test(a) });
  }
  return { seguidores: seg ? +seg.replace(/[.,]/g, "") : null, pubs };
}
export async function leerTikTok(usuario = "neisstechspa") {
  const h = await (await fetch(`https://www.tiktok.com/embed/@${usuario}`, { headers: NAV })).text();
  const m = /<script id="__FRONTITY_CONNECT_STATE__"[^>]*>([\s\S]*?)<\/script>/.exec(h); if (!m) throw new Error("TikTok no mostró el perfil público");
  const e = JSON.parse(m[1]).source?.data?.[`/embed/@${usuario}`]; if (!e?.videoList) throw new Error("TikTok no entregó la lista de videos");
  return { videos: e.videoList.filter((v) => !v.privateItem).map((v) => ({ id: v.id, fecha: new Date(Number(BigInt(v.id) >> 32n) * 1000).toISOString(), texto: v.desc || "", miniatura: v.originCoverUrl || v.coverUrl || "", vistas: v.playCount ?? null })) };
}
