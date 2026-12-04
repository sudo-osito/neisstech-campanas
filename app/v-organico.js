// Sistema Orgánico · vistas: Panorama, Bandeja, Publicaciones, Por red, Qué funciona y Conexiones.
import * as o from "./org-motor.js";
import * as m from "./motor.js";
import { esc, n, pct, dec, fecha, fechaHora, hace, icon, tabla, conectarTablas, conectarTips, kpi, aviso, modal, delta, descargar, csv } from "./ui.js";

export const OF = { red: "", tipo: "", estado: "pendiente", tipoMsj: "" };   // filtros propios del sistema orgánico
const redPill = (k) => { const r = o.red(k); return `<span class="rpill" style="--rc:${r.c}"><i></i>${esc(r.t)}</span>`; };
const tipoT = (t) => o.TIPOS[t] || t || "—";
const corto = (s, k = 90) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > k ? t.slice(0, k - 1) + "…" : t; };
const mini = (p, cls = "") => (p?.miniatura ? `<img class="${cls}" src="${esc(p.miniatura)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ph ${cls}'}))">` : `<span class="ph ${cls}"></span>`);
const falta = (t = "falta permiso") => `<span class="falta${t === "—" ? " nb" : ""}" title="Meta todavía no entrega este dato con el token actual. Ver Conexiones.">${t}</span>`;
const horas = (h) => (h == null ? "—" : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${dec(h).replace(/,00$/, "")} h` : `${Math.round(h / 24)} d`);
const ok = (O, k) => O.permisos[k]?.ok;
const metr = (O, p, k, permiso) => (p.m?.[k] != null ? n(p.m[k]) : permiso && !ok(O, permiso) ? falta("—") : "—");
const PERM_PUB = { instagram: "ig_metricas_pub", facebook: "fb_metricas_pub", youtube: "yt_oauth" };

// Herramientas de arriba: período + red
function filtros(S, { redes = true, extra = "" } = {}) {
  const P = [["todo", "Todo el historial"], ["7d", "Últimos 7 días"], ["30d", "Últimos 30 días"], ["90d", "Últimos 90 días"], ["sem", "Esta semana"], ["sem-1", "Semana pasada"], ["mes", "Este mes"], ["mes-1", "Mes pasado"]];
  const custom = /_/.test(S.fil.per);
  return `<select class="ctl" id="f-per" aria-label="Período">${P.map(([k, t]) => `<option value="${k}" ${S.fil.per === k ? "selected" : ""}>${t}</option>`).join("")}<option value="custom" ${custom ? "selected" : ""}>Rango…</option></select>
    ${custom ? `<input class="ctl" type="date" id="f-d" value="${S.fil.per.split("_")[0]}"><input class="ctl" type="date" id="f-h" value="${S.fil.per.split("_")[1]}">` : ""}
    ${redes ? `<select class="ctl" id="f-red" aria-label="Red"><option value="">Todas las redes</option>${o.REDES.filter((r) => !r.sinConectar).map((r) => `<option value="${r.k}" ${OF.red === r.k ? "selected" : ""}>${r.t}</option>`).join("")}</select>` : ""}${extra}`;
}
const fl = (S) => m.periodo(S.fil.per);

// ── Gráficos propios ──
function barrasLinea(serie, { alto = 200, tB = "Publicaciones", tL = "Interacciones" } = {}) {
  if (!serie.length) return `<div class="empty">Sin publicaciones en el período.</div>`;
  const W = 1000, H = alto, pl = 40, pr = 44, pt = 14, pb = 26, iw = W - pl - pr, ih = H - pt - pb;
  const mb = Math.max(1, ...serie.map((d) => d.b)), ml = Math.max(1, ...serie.map((d) => d.l)), bw = iw / serie.length, X = (i) => pl + bw * i + bw / 2;
  const grid = [0, 0.5, 1].map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${pt + ih * (1 - t)}" y2="${pt + ih * (1 - t)}"/>`).join("");
  const lab = [0, 0.5, 1].map((t) => `<text x="${pl - 8}" y="${pt + ih * (1 - t) + 4}" text-anchor="end">${Math.round(mb * t)}</text><text x="${W - pr + 8}" y="${pt + ih * (1 - t) + 4}">${Math.round(ml * t)}</text>`).join("");
  const bars = serie.map((d, i) => { const h = (d.b / mb) * ih; return `<rect x="${pl + bw * i + bw * 0.2}" y="${pt + ih - h}" width="${Math.max(1, bw * 0.6)}" height="${h}" rx="${Math.min(4, bw * 0.2)}" fill="#BFD7FB"/>`; }).join("");
  const line = serie.map((d, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${(pt + ih - (d.l / ml) * ih).toFixed(1)}`).join("");
  const paso = Math.max(1, Math.ceil(serie.length / 9));
  const xl = serie.map((d, i) => (i % paso === 0 ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(d.t)}</text>` : "")).join("");
  const hit = serie.map((d, i) => `<rect x="${pl + bw * i}" y="${pt}" width="${bw}" height="${ih}" fill="transparent" data-tip="${esc(`${d.tt || d.t} · ${d.b} ${tB.toLowerCase()} · ${d.l} ${tL.toLowerCase()}`)}"/>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tB} y ${tL}"><g class="grid">${grid}</g>${lab}${bars}<path d="${line}" fill="none" stroke="#056CF2" stroke-width="2.2" stroke-linejoin="round"/>${serie.map((d, i) => `<circle cx="${X(i)}" cy="${pt + ih - (d.l / ml) * ih}" r="3" fill="#056CF2"/>`).join("")}${xl}${hit}</svg>`;
}
function lineaSeguidores(serie, color) {
  if (serie.length < 2) return `<div class="empty small">El historial de seguidores empezó ${serie[0] ? "el " + fecha(serie[0].f, true) : "hoy"}: la curva aparece desde el segundo día.</div>`;
  const W = 1000, H = 170, pl = 44, pr = 14, pt = 12, pb = 24, iw = W - pl - pr, ih = H - pt - pb;
  const mn = Math.min(...serie.map((d) => d.v)), mx = Math.max(...serie.map((d) => d.v)), r = Math.max(1, mx - mn), X = (i) => pl + (iw * i) / (serie.length - 1), Y = (v) => pt + ih - ((v - mn) / r) * ih;
  const d = serie.map((s, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(s.v).toFixed(1)}`).join("");
  const paso = Math.max(1, Math.ceil(serie.length / 8));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Seguidores por día"><g class="grid"><line x1="${pl}" x2="${W - pr}" y1="${pt}" y2="${pt}"/><line x1="${pl}" x2="${W - pr}" y1="${pt + ih}" y2="${pt + ih}"/></g><text x="${pl - 8}" y="${pt + 4}" text-anchor="end">${n(mx)}</text><text x="${pl - 8}" y="${pt + ih + 4}" text-anchor="end">${n(mn)}</text>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>${serie.map((s, i) => (i % paso === 0 ? `<text x="${X(i)}" y="${H - 5}" text-anchor="middle">${fecha(s.f)}</text>` : "")).join("")}
    ${serie.map((s, i) => `<rect x="${X(i) - iw / serie.length / 2}" y="${pt}" width="${iw / serie.length}" height="${ih}" fill="transparent" data-tip="${esc(`${fecha(s.f, true)} · ${n(s.v)} seguidores`)}"/>`).join("")}</svg>`;
}
const serieSemanal = (S) => S.map((w) => ({ t: fecha(w.s), tt: `Semana del ${fecha(w.s, true)}`, b: w.pubs, l: w.inter }));

// Aviso de permisos que faltan
function avisoPermisos(O) {
  const faltan = Object.entries(O.permisos).filter(([k, v]) => !v.ok && v.falta && !["linkedin", "tiktok", "yt_oauth", "ig_usuario_comentario"].includes(k)).length;
  return faltan ? `<a class="banner" href="#/org/conexiones">${icon("ajustes", 16)}<span><b>Meta entrega solo una parte.</b> Faltan permisos en el token de la página: alcance, guardados, mensajes privados y responder. Ver qué falta y cómo darlo.</span>${icon("flecha", 16)}</a>` : "";
}

// ════════════════ PANORAMA ════════════════
export function panorama({ S, O }) {
  const f = fl(S), A = o.atencion(O, f), redes = o.REDES.map((r) => ({ r, x: r.sinConectar ? null : o.resumenRed(O, r.k, f) }));
  const top = o.pubsDe(O, f, { red: OF.red }).filter((p) => p.inter != null).sort((a, b) => b.inter - a.inter || b.f.localeCompare(a.f)).slice(0, 6);
  const LO = o.leadsOrganicos(S.datos?.leads, f);
  const tarjeta = ({ r, x }) => x ? `<a class="redcard" href="#/org/red/${r.k}" style="--rc:${r.c}"><div class="rh"><i></i><b>${r.t}</b><small>${esc(r.usuario)}</small></div>
      <div class="rbig">${n(x.seg.hoy)}<small>seguidores ${x.seg.delta != null ? delta(x.seg.hoy, x.seg.antes) : ""}</small></div>
      <div class="rrow"><span>Publicaciones<b>${n(x.pubs)}</b></span><span>${r.k === "youtube" ? "Vistas" : "Interacciones"}<b>${r.k === "youtube" ? n(x.vistas) : n(x.inter)}</b></span><span>${r.k === "youtube" ? "Vistas / video" : "Tasa"}<b>${r.k === "youtube" ? n(x.pubs ? x.vistas / x.pubs : null) : pct(x.tasa, 1)}</b></span></div></a>`
    : `<a class="redcard off" href="#/org/red/${r.k}" style="--rc:${r.c}"><div class="rh"><i></i><b>${r.t}</b><small>${esc(r.usuario)}</small></div><div class="rbig sm">Sin conectar</div><div class="rrow"><span>Ver qué hace falta</span></div></a>`;
  const html = `
  <div class="hero"><div><h1>Orgánico</h1><div class="sub">${esc(f.t)} · ${OF.red ? esc(o.red(OF.red).t) : "todas las redes"} · publicaciones del período y lo que juntaron hasta hoy</div></div>
    <div class="acts"><a class="btn" href="#/org/bandeja">${icon("coment", 16)} Bandeja${A.pend ? ` <span class="badge">${A.pend}</span>` : ""}</a><button class="btn" id="actualizar">${icon("remarketing", 16)} Actualizar ahora</button></div></div>
  ${avisoPermisos(O)}
  <div class="redes">${redes.map(tarjeta).join("")}</div>
  <section><div class="secthead"><h2>Conversación</h2><span class="hint">comentarios y mensajes privados de otras personas, en el período</span></div>
  <div class="kpis k4">${kpi("Recibidos", n(A.total), `${n(A.comentarios)} comentarios · ${n(A.mensajes)} privados`)}${kpi("Pendientes", n(A.pend), A.pendMasViejo ? `el más antiguo ${hace(A.pendMasViejo)}` : "nada esperando", A.pend ? "warnk" : "")}${kpi("Tasa de respuesta", pct(A.tasa, 0), "respondidos ÷ (recibidos − archivados)")}${kpi("Tiempo de respuesta", horas(A.medianaH), A.dentro24 != null ? `${pct(A.dentro24, 0)} dentro de 24 h · mediana` : "mediana · sin respuestas aún")}
    ${kpi("Publicaciones", n(o.pubsDe(O, f, { red: OF.red }).length), "en el período")}${kpi("Interacciones", n(redes.reduce((a, { x, r }) => a + (x && (!OF.red || OF.red === r.k) ? x.inter || 0 : 0), 0)), "me gusta + comentarios + compartidos + guardados")}${kpi("Vistas en YouTube", n(redes.find((z) => z.r.k === "youtube").x?.vistas), "de los videos del período")}${kpi("Leads desde redes", n(LO.length), LO.length ? "según el ARM" : "el ARM aún no marca ninguno")}</div></section>
  <div class="card"><div class="cardhead"><h3>Publicaciones e interacciones por semana</h3><span class="hint"><span class="leyenda"><span><i style="background:#BFD7FB"></i>Publicaciones</span><span><i style="background:#056CF2"></i>Interacciones que juntaron</span></span></span></div><div class="chartw">${barrasLinea(serieSemanal(o.semanal(O, f, OF.red)))}</div></div>
  <div class="card"><div class="cardhead"><h3>Lo que más movió</h3><span class="hint">por interacciones · clic para ver el detalle</span><div class="right"><a class="btn sm" href="#/org/publicaciones">Todas las publicaciones</a></div></div>
    ${top.length ? `<div class="topgrid">${top.map((p) => `<button class="topp" data-pub="${esc(p.id)}">${mini(p)}<div><div class="tl">${redPill(p.red)}<span class="muted small">${tipoT(p.tipo)} · ${fecha(p.f, true)}</span></div><p>${esc(corto(p.texto, 110)) || "<span class='muted'>Sin texto</span>"}</p><div class="tn"><b>${n(p.inter)}</b> interacciones${p.m?.vistas != null ? ` · <b>${n(p.m.vistas)}</b> vistas` : ""}</div></div></button>`).join("")}</div>` : `<div class="empty">Sin publicaciones con datos en el período.</div>`}</div>`;
  return { html, crumbs: `<b>Panorama orgánico</b>`, tools: filtros(S), wire: (el, tools, ctx) => { conectarTips(el); conectarPubs(el, O); conectarActualizar(el, ctx); } };
}
function conectarActualizar(el, { api, recargarOrg, render }) {
  el.querySelector("#actualizar")?.addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true; b.textContent = "Actualizando…";
    try { await api("/org/actualizar", { method: "POST" }); await recargarOrg(); aviso("Redes actualizadas"); render(); }
    catch (err) { aviso(err.message, true); b.disabled = false; b.textContent = "Actualizar ahora"; }
  });
}

// ════════════════ BANDEJA ════════════════
export function bandeja({ S, O, api, render, recargarOrg }) {
  const f = fl(S), A = o.atencion(O, f, { red: OF.red, tipo: OF.tipoMsj });
  const L = o.bandeja(O, f, { red: OF.red, tipo: OF.tipoMsj, estado: OF.estado }).sort((a, b) => b.en.localeCompare(a.en));
  const est = [["pendiente", "Pendientes", A.pend], ["respondido", "Respondidos", A.resp], ["archivado", "Archivados", A.arch], ["", "Todos", A.total]];
  const nombres = [...new Set([S.nombre, ...O.msjs.map((x) => x.asignado), ...O.respuestas.map((r) => r.por)].filter(Boolean))];
  const item = (x) => {
    const sinUser = !x.autor;
    return `<article class="msj ${x.estado}" data-id="${esc(x.id)}"><div class="mh"><span class="av" style="--rc:${o.red(x.red).c}">${esc((x.autor || "?").replace(/^@/, "")[0].toUpperCase())}</span>
      <div class="mt"><b>${sinUser ? `<span class="muted" title="Meta no entrega el usuario sin el permiso instagram_manage_comments">Usuario de ${esc(o.red(x.red).t)}</span>` : esc(x.autor)}</b><small>${redPill(x.red)} ${x.tipo === "mensaje" ? "Mensaje privado" : "Comentario"} · ${fechaHora(x.en)} · ${hace(x.en)}</small></div>
      <div class="ms">${x.estado === "pendiente" ? `<span class="pill warn">Pendiente</span>` : x.estado === "respondido" ? `<span class="pill ok" title="${esc(x.respondido_por || "")}">Respondido${x.respondido_en ? " · " + horas((new Date(x.respondido_en) - new Date(x.en)) / 36e5) : ""}</span>` : `<span class="pill">Archivado</span>`}</div></div>
      <p class="mx">${esc(x.texto) || "<span class='muted'>(sin texto: puede ser un sticker, imagen o reacción)</span>"}</p>
      ${x.pub ? `<a class="mctx" href="${esc(x.pub.enlace)}" target="_blank" rel="noopener">${mini(x.pub)}<span>En: ${esc(corto(x.pub.texto, 80)) || tipoT(x.pub.tipo)}</span>${icon("enlace", 14)}</a>` : ""}
      ${x.respuestas.length ? `<div class="hilo">${x.respuestas.map((r) => `<div class="${r.de_marca ? "nos" : ""}"><b>${r.de_marca ? "Neisstech" : esc(r.autor || "Usuario")}</b> ${esc(r.texto)} <small>${fechaHora(r.en)}</small></div>`).join("")}</div>` : ""}
      ${x.sugerencia ? `<div class="sug">${icon("ia", 14)}<div><small>Sugerencia de la IA · hay que editarla antes de enviar</small><p>${esc(x.sugerencia.texto)}</p></div><div class="sa"><button class="btn sm" data-usar="${esc(x.sugerencia.id)}">Usar y editar</button><button class="btn sm ghost" data-desc="${esc(x.sugerencia.id)}">Descartar</button></div></div>` : ""}
      <div class="ma">${x.estado !== "respondido" ? `<div class="respbox"><textarea class="ctl" rows="2" placeholder="Escribe la respuesta (sale con la cuenta de Neisstech; queda registrado que la escribiste tú)" aria-label="Respuesta"></textarea><button class="btn pri sm" data-enviar>Responder</button></div>` : ""}
        <div class="mb">${x.estado !== "respondido" ? `<button class="btn sm ghost" data-est="respondido" title="Ya se respondió por otro lado (app de Meta, WhatsApp o en persona)">Marcar respondido</button>` : `<button class="btn sm ghost" data-est="pendiente">Volver a pendiente</button>`}
          ${x.estado !== "archivado" ? `<button class="btn sm ghost" data-est="archivado" title="Spam, emoji suelto o nada que responder">Archivar</button>` : ""}
          <select class="ctl sm" data-asig aria-label="Asignar"><option value="">Sin asignar</option>${nombres.map((nn) => `<option ${x.asignado === nn ? "selected" : ""}>${esc(nn)}</option>`).join("")}</select></div></div></article>`;
  };
  const html = `<div class="hero"><div><h1>Bandeja</h1><div class="sub">Comentarios y mensajes privados de todas las redes · ${esc(f.t)}</div></div><div class="acts"><button class="btn" id="actualizar">${icon("remarketing", 16)} Actualizar ahora</button></div></div>
    ${avisoPermisos(O)}
    <div class="kpis k4">${kpi("Pendientes", n(A.pend), A.pendMasViejo ? `el más antiguo ${hace(A.pendMasViejo)}` : "al día", A.pend ? "warnk" : "")}${kpi("Tasa de respuesta", pct(A.tasa, 0))}${kpi("Tiempo de respuesta", horas(A.medianaH), "mediana")}${kpi("Dentro de 24 h", pct(A.dentro24, 0), "de los respondidos")}</div>
    <div class="bandeja"><div class="bl"><nav class="tabs">${est.map(([k, t, c]) => `<a href="#" data-estado="${k}" class="${OF.estado === k ? "on" : ""}">${t}<span class="c">${c}</span></a>`).join("")}</nav>
      ${L.length ? L.map(item).join("") : `<div class="empty"><h3>${OF.estado === "pendiente" ? "Nada pendiente" : "Sin mensajes"}</h3><p>${OF.estado === "pendiente" ? "Todo lo que llegó en el período está respondido o archivado." : "No hay mensajes con este filtro."}</p></div>`}</div>
    <aside class="br"><div class="card pad"><h3>Quién responde</h3>${Object.keys(A.porPersona).length ? `<div class="lst">${Object.entries(A.porPersona).sort((a, b) => b[1].n - a[1].n).map(([p, v]) => `<div><span>${esc(p)}</span><b>${v.n}</b><small>${horas(o.mediana(v.h))}</small></div>`).join("")}</div>` : `<p class="muted small">Todavía nadie respondió desde aquí.</p>`}</div>
      <div class="card pad"><h3>Por red</h3><div class="lst">${Object.entries(A.porRed).map(([r, v]) => `<div><span>${redPill(r)}</span><b>${v.total}</b><small>${v.pend} pend.</small></div>`).join("") || `<p class="muted small">Sin mensajes.</p>`}</div></div></aside></div>`;
  const tools = filtros(S, { extra: `<select class="ctl" id="f-tm" aria-label="Tipo"><option value="">Comentarios y privados</option><option value="comentario" ${OF.tipoMsj === "comentario" ? "selected" : ""}>Solo comentarios</option><option value="mensaje" ${OF.tipoMsj === "mensaje" ? "selected" : ""}>Solo privados</option></select>` });
  return { html, crumbs: `<b>Bandeja</b>`, tools, wire: (el, tl, ctx) => {
    conectarActualizar(el, ctx);
    tl.querySelector("#f-tm")?.addEventListener("change", (e) => { OF.tipoMsj = e.target.value; render(); });
    el.querySelectorAll("[data-estado]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); OF.estado = a.dataset.estado; render(); }));
    const refrescar = async () => { await recargarOrg(); render(); };
    el.querySelectorAll(".msj").forEach((art) => {
      const id = art.dataset.id, ta = art.querySelector("textarea");
      let sugId = null;
      art.querySelector("[data-usar]")?.addEventListener("click", (e) => { sugId = e.currentTarget.dataset.usar; ta.value = O.msjs.find((x) => x.id === id).sugerencia.texto; ta.focus(); ta.rows = 4; });
      art.querySelector("[data-desc]")?.addEventListener("click", async (e) => { await api(`/org/sug/${e.currentTarget.dataset.desc}/estado`, { method: "POST", body: { estado: "descartada" } }); refrescar(); });
      art.querySelector("[data-enviar]")?.addEventListener("click", async (e) => {
        const b = e.currentTarget, t = ta.value.trim(); if (!t) return ta.focus();
        b.disabled = true; b.textContent = "Enviando…";
        try { await api("/org/responder", { method: "POST", body: { id, texto: t, sugerencia_id: sugId } }); aviso("Respuesta publicada"); refrescar(); }
        catch (err) { aviso(err.message, true); b.disabled = false; b.textContent = "Responder"; }
      });
      art.querySelectorAll("[data-est]").forEach((b) => b.addEventListener("click", async () => { try { await api(`/org/msj/${encodeURIComponent(id)}`, { method: "POST", body: { estado: b.dataset.est } }); refrescar(); } catch (err) { aviso(err.message, true); } }));
      art.querySelector("[data-asig]")?.addEventListener("change", async (e) => { try { await api(`/org/msj/${encodeURIComponent(id)}`, { method: "POST", body: { asignado: e.target.value } }); aviso(e.target.value ? `Asignado a ${e.target.value}` : "Sin asignar"); await recargarOrg(); } catch (err) { aviso(err.message, true); } });
    });
  } };
}

// ════════════════ PUBLICACIONES ════════════════
export function publicaciones({ S, O, render }) {
  const f = fl(S), P = o.pubsDe(O, f, { red: OF.red, tipo: OF.tipo });
  const tipos = [...new Set(O.pubs.filter((p) => !OF.red || p.red === OF.red).map((p) => p.tipo))];
  const html = `<div class="hero"><div><h1>Publicaciones</h1><div class="sub">${n(P.length)} publicaciones · ${esc(f.t)} · números acumulados hasta hoy</div></div><div class="acts"><button class="btn" id="csv">${icon("descargar", 16)} CSV</button></div></div>
    <div class="card">${tabla({ id: "org-pubs", def: { k: "f", dir: -1 }, filas: P, clic: (p) => detallePub(O, p),
      cols: [{ k: "texto", t: "Publicación", al: "l", w: "34%", sort: (p) => p.texto || "", r: (p) => `<div class="nm">${mini(p)}<div><b>${esc(corto(p.texto, 70)) || tipoT(p.tipo)}</b><small>${o.red(p.red).t} · ${tipoT(p.tipo)}</small></div></div>` },
        { k: "f", t: "Fecha", w: "104px", r: (p) => fecha(p.f, true) },
        { k: "likes", t: "Me gusta", sort: (p) => p.m?.likes, r: (p) => metr(O, p, "likes") },
        { k: "comentarios", t: "Coment.", sort: (p) => p.m?.comentarios, r: (p) => metr(O, p, "comentarios", p.red === "facebook" ? "fb_metricas_pub" : null) },
        { k: "compartidos", t: "Compart.", sort: (p) => p.m?.compartidos, r: (p) => metr(O, p, "compartidos", PERM_PUB[p.red]) },
        { k: "guardados", t: "Guard.", sort: (p) => p.m?.guardados, r: (p) => (p.red === "instagram" ? metr(O, p, "guardados", "ig_metricas_pub") : "—") },
        { k: "vistas", t: "Vistas", sort: (p) => p.m?.vistas, r: (p) => metr(O, p, "vistas", p.red === "instagram" && ["reel", "video"].includes(p.tipo) ? "ig_metricas_pub" : null) },
        { k: "alcance", t: "Alcance", sort: (p) => p.m?.alcance, r: (p) => metr(O, p, "alcance", PERM_PUB[p.red]) },
        { k: "inter", t: "Interacc.", ayuda: "Me gusta + comentarios + compartidos + guardados (lo que la red entregue)", r: (p) => (p.inter ? `<b>${n(p.inter)}</b>` : p.inter === 0 ? `<span class="zero">0</span>` : "—") }] })}</div>`;
  const tools = filtros(S, { extra: `<select class="ctl" id="f-tipo" aria-label="Formato"><option value="">Todos los formatos</option>${tipos.map((t) => `<option value="${t}" ${OF.tipo === t ? "selected" : ""}>${tipoT(t)}</option>`).join("")}</select>` });
  return { html, crumbs: `<b>Publicaciones</b>`, tools, wire: (el, tl) => {
    conectarTablas(el, render);
    tl.querySelector("#f-tipo")?.addEventListener("change", (e) => { OF.tipo = e.target.value; render(); });
    el.querySelector("#csv").onclick = () => descargar(`neisstech-organico-${f.desde}_${f.hasta}.csv`, csv([["red", "fecha", "formato", "texto", "enlace", "me_gusta", "comentarios", "compartidos", "guardados", "vistas", "alcance", "interacciones"], ...P.map((p) => [p.red, p.f, p.tipo, (p.texto || "").replace(/\s+/g, " "), p.enlace, p.m?.likes, p.m?.comentarios, p.m?.compartidos, p.m?.guardados, p.m?.vistas, p.m?.alcance, p.inter])]));
  } };
}
function conectarPubs(el, O) { el.querySelectorAll("[data-pub]").forEach((b) => b.addEventListener("click", () => detallePub(O, O.porId.get(b.dataset.pub)))); }
function detallePub(O, p) {
  if (!p) return;
  const C = O.msjs.filter((x) => x.pub_id === p.id && !x.padre);
  const fila = (t, v) => `<div><span>${t}</span><b>${v}</b></div>`;
  modal(`<div class="mhd"><h3>${o.red(p.red).t} · ${tipoT(p.tipo)}</h3><button class="btn ghost ic" data-cerrar aria-label="Cerrar">${icon("cerrar")}</button></div>
    <div class="pubdet">${p.miniatura ? `<img src="${esc(p.miniatura)}" alt="" referrerpolicy="no-referrer">` : ""}<div>
      <div class="small muted">${fechaHora(p.fecha)} · <a href="${esc(p.enlace)}" target="_blank" rel="noopener">Abrir en ${o.red(p.red).t}</a></div>
      <div class="lst g2">${fila("Me gusta", metr(O, p, "likes"))}${fila("Comentarios", metr(O, p, "comentarios"))}${fila("Compartidos", metr(O, p, "compartidos", PERM_PUB[p.red]))}${fila("Guardados", p.red === "instagram" ? metr(O, p, "guardados", "ig_metricas_pub") : "—")}${fila("Vistas", metr(O, p, "vistas"))}${fila("Alcance", metr(O, p, "alcance", PERM_PUB[p.red]))}${fila("Interacciones", n(p.inter))}${fila("Tasa (÷ seguidores)", pct(p.inter != null && o.seguidores(O, p.red, { desde: "2000-01-01" }).hoy ? p.inter / o.seguidores(O, p.red, { desde: "2000-01-01" }).hoy : null, 1))}</div>
      <p class="ptx">${esc(p.texto || "")}</p>
      ${C.length ? `<h4>Comentarios</h4>${C.map((x) => `<div class="hilo"><div><b>${esc(x.autor || "Usuario")}</b> ${esc(x.texto)} <small>${fechaHora(x.en)}</small></div>${x.respuestas.map((r) => `<div class="${r.de_marca ? "nos" : ""}"><b>${r.de_marca ? "Neisstech" : esc(r.autor || "Usuario")}</b> ${esc(r.texto)}</div>`).join("")}</div>`).join("")}` : ""}
      ${p.hist.length > 1 ? `<h4>Cómo creció</h4><div class="lst">${p.hist.slice(-10).map((h) => `<div><span>${fecha(h.f, true)}</span><b>${n(o.interacciones(h))}</b><small>${h.vistas != null ? n(h.vistas) + " vistas" : ""}</small></div>`).join("")}</div>` : ""}
    </div></div>`, { ancho: "wide" });
}

// ════════════════ POR RED ════════════════
const PASOS = {
  linkedin: ["Pedir acceso a la Community Management API en developers.linkedin.com con la app de la empresa (LinkedIn la aprueba a mano).", "Un administrador de la página de Neisstech autoriza la app (OAuth).", "Con eso entran seguidores, publicaciones, impresiones, clics, comentarios y responder desde la bandeja."],
  tiktok: ["Crear la app en developers.tiktok.com con los permisos user.info.stats y video.list (Display API).", "La cuenta @neisstechspa autoriza la app (OAuth).", "Con eso entran seguidores, me gusta y vistas por video. Responder comentarios no está abierto en la API de TikTok."],
  youtube: ["Activar YouTube Data API v3 y YouTube Analytics API en un proyecto de Google Cloud.", "El dueño del canal @neisstech autoriza la app (OAuth, permiso youtube.force-ssl para responder).", "Con eso entran comentarios a la bandeja, responder, minutos vistos, retención y suscriptores ganados por video."],
};
export function porRed({ S, O, args, render }) {
  const k = args[0] || "instagram", r = o.red(k), f = fl(S);
  if (r.sinConectar) return { html: `<div class="hero"><div><h1>${r.t}</h1><div class="sub"><a href="${r.url}" target="_blank" rel="noopener">${esc(r.usuario)}</a> · sin conectar</div></div></div>
    <div class="card pad conectar"><h3>Qué hace falta para medir ${r.t}</h3><ol>${PASOS[k].map((p) => `<li>${esc(p)}</li>`).join("")}</ol><p class="muted small">Mientras no esté conectada, ${r.t} no aparece en los totales. No se estima nada.</p></div>`, crumbs: `<a href="#/org/panorama">Orgánico</a> / <b>${r.t}</b>`, tools: filtros(S, { redes: false }) };
  const x = o.resumenRed(O, k, f), F = o.porFormato(O, f, k), P = o.pubsDe(O, f, { red: k });
  const html = `<div class="hero"><div><h1>${r.t}</h1><div class="sub"><a href="${r.url}" target="_blank" rel="noopener">${esc(r.usuario)}</a> · ${esc(f.t)}</div></div></div>
    <div class="kpis k4">${kpi("Seguidores", n(x.seg.hoy), x.seg.delta != null ? `${x.seg.delta >= 0 ? "+" : ""}${n(x.seg.delta)} en el período` : `historial desde ${fecha(x.seg.desde, true)}`)}${kpi("Publicaciones", n(x.pubs), x.frecuencia != null ? `${dec(x.frecuencia)} por semana` : "en todo el historial")}${k === "youtube" ? kpi("Vistas", n(x.vistas), "de esos videos") + kpi("Vistas por video", n(x.pubs ? x.vistas / x.pubs : null)) : kpi("Interacciones", n(x.inter), `${dec(x.porPub)} por publicación`) + kpi("Tasa de interacción", pct(x.tasa, 1), "por publicación ÷ seguidores")}
      ${kpi("Me gusta", n(x.likes))}${kpi("Comentarios", k === "facebook" && !ok(O, "fb_metricas_pub") ? falta() : n(x.comentarios))}${kpi("Compartidos", ok(O, PERM_PUB[k]) ? n(x.compartidos) : falta())}${kpi(k === "instagram" ? "Alcance" : "Guardados", ok(O, PERM_PUB[k]) ? n(k === "instagram" ? x.alcance : x.guardados) : falta())}</div>
    <div class="grid2"><div class="card"><div class="cardhead"><h3>Seguidores</h3><span class="hint">una foto por día desde la primera recolección</span></div><div class="chartw">${lineaSeguidores(x.seg.serie, r.c)}</div></div>
      <div class="card"><div class="cardhead"><h3>Por formato</h3><span class="hint">promedio por publicación</span></div>${tabla({ id: "red-fmt-" + k, filas: F, def: { k: "prom", dir: -1 }, cols: [{ k: "tipo", t: "Formato", al: "l", r: (z) => tipoT(z.tipo) }, { k: "n", t: "Publicaciones", r: (z) => n(z.n) }, { k: "prom", t: k === "youtube" ? "Me gusta prom." : "Interacc. prom.", r: (z) => dec(z.prom) }, ...(k !== "facebook" ? [{ k: "promVistas", t: "Vistas prom.", r: (z) => n(z.promVistas) }] : [])] })}</div></div>
    <div class="card"><div class="cardhead"><h3>Publicaciones por semana</h3></div><div class="chartw">${barrasLinea(serieSemanal(o.semanal(O, f, k)), { tL: k === "youtube" ? "Me gusta" : "Interacciones" })}</div></div>
    <div class="card"><div class="cardhead"><h3>Publicaciones</h3><span class="hint">clic para ver el detalle</span></div>${tabla({ id: "red-pubs-" + k, def: { k: "f", dir: -1 }, filas: P, clic: (p) => detallePub(O, p),
      cols: [{ k: "texto", t: "Publicación", al: "l", w: "46%", r: (p) => `<div class="nm">${mini(p)}<div><b>${esc(corto(p.texto, 80)) || tipoT(p.tipo)}</b><small>${tipoT(p.tipo)}</small></div></div>` }, { k: "f", t: "Fecha", w: "104px", r: (p) => fecha(p.f, true) }, { k: "likes", t: "Me gusta", sort: (p) => p.m?.likes, r: (p) => metr(O, p, "likes") }, { k: "comentarios", t: "Coment.", sort: (p) => p.m?.comentarios, r: (p) => metr(O, p, "comentarios") }, { k: "vistas", t: "Vistas", sort: (p) => p.m?.vistas, r: (p) => metr(O, p, "vistas") }, { k: "inter", t: "Interacc.", r: (p) => n(p.inter) }] })}</div>
    ${k === "youtube" ? `<div class="card pad conectar"><h3>Para medir YouTube completo</h3><ol>${PASOS.youtube.map((p) => `<li>${esc(p)}</li>`).join("")}</ol><p class="muted small">Hoy se leen el feed público del canal (los últimos 15 videos, con vistas y me gusta) y los suscriptores de la página del canal.</p></div>` : ""}`;
  return { html, crumbs: `<a href="#/org/panorama">Orgánico</a> / <b>${r.t}</b>`, tools: filtros(S, { redes: false }), wire: (el) => { conectarTablas(el, render); conectarTips(el); } };
}

// ════════════════ QUÉ FUNCIONA ════════════════
export function contenido({ S, O, render }) {
  const f = fl(S), F = o.porFormato(O, f, OF.red), H = o.horarios(O, f, OF.red);
  const mx = Math.max(1, ...H.flat().map((c) => c.prom || 0));
  const LEN = [[0, 150, "Corto (< 150)"], [150, 600, "Medio (150–600)"], [600, 1e9, "Largo (> 600)"]].map(([a, z, t]) => { const P = o.pubsDe(O, f, { red: OF.red }).filter((p) => p.inter != null && (p.texto || "").length >= a && (p.texto || "").length < z); return { t, n: P.length, prom: P.length ? P.reduce((s, p) => s + p.inter, 0) / P.length : null }; });
  const html = `<div class="hero"><div><h1>Qué funciona</h1><div class="sub">${esc(f.t)} · ${OF.red ? o.red(OF.red).t : "todas las redes"} · promedio de interacciones por publicación</div></div></div>
    <div class="card"><div class="cardhead"><h3>Formato</h3><span class="hint">con pocas publicaciones el promedio cambia mucho: mira la columna Publicaciones</span></div>${tabla({ id: "cf-fmt", filas: F, def: { k: "prom", dir: -1 }, cols: [{ k: "tipo", t: "Formato", al: "l", w: "30%", r: (z) => `${redPill(z.red)} ${tipoT(z.tipo)}` }, { k: "n", t: "Publicaciones", r: (z) => n(z.n) }, { k: "prom", t: "Interacciones prom.", r: (z) => dec(z.prom) }, { k: "promVistas", t: "Vistas prom.", r: (z) => n(z.promVistas) }] })}</div>
    <div class="grid2"><div class="card"><div class="cardhead"><h3>Día y hora de publicación</h3><span class="hint">hora de Chile · número = publicaciones</span></div>
      <div class="heat"><div></div>${o.BLOQUES.map((b) => `<div class="hh">${b[2]}</div>`).join("")}${H.map((fila, d) => `<div class="hd">${o.DIAS[d]}</div>${fila.map((c) => `<div class="hc" style="--a:${c.prom == null ? 0 : 0.12 + 0.88 * (c.prom / mx)}" title="${o.DIAS[d]} · ${c.n} publicación(es) · ${c.prom == null ? "sin datos" : dec(c.prom) + " interacciones promedio"}">${c.n || ""}</div>`).join("")}`).join("")}</div>
      <div class="leyenda" style="padding:0 var(--s5) var(--s5)"><span><i style="background:rgba(5,108,242,.15)"></i>menos interacción</span><span><i style="background:#056CF2"></i>más interacción</span></div></div>
      <div class="card"><div class="cardhead"><h3>Largo del texto</h3><span class="hint">caracteres de la descripción</span></div>${tabla({ id: "cf-len", filas: LEN, cols: [{ k: "t", t: "Largo", al: "l", w: "45%" }, { k: "n", t: "Publicaciones", r: (z) => n(z.n) }, { k: "prom", t: "Interacciones prom.", r: (z) => dec(z.prom) }] })}</div></div>`;
  return { html, crumbs: `<b>Qué funciona</b>`, tools: filtros(S), wire: (el) => conectarTablas(el, render) };
}

// ════════════════ CONEXIONES ════════════════
const CAPS = [
  ["instagram", "ig_perfil", "Seguidores, seguidos y número de publicaciones", null],
  ["instagram", "ig_publicaciones", "Publicaciones con me gusta y número de comentarios", null],
  ["instagram", "ig_comentarios", "Texto de los comentarios", null],
  ["instagram", "ig_usuario_comentario", "Quién comentó y responder comentarios", "instagram_manage_comments"],
  ["instagram", "ig_metricas_pub", "Alcance, guardados, compartidos y vistas por publicación", "instagram_manage_insights"],
  ["instagram", "ig_metricas_cuenta", "Alcance diario, visitas al perfil, clics al sitio y público (ciudad, edad, género)", "instagram_manage_insights"],
  ["instagram", "ig_mensajes", "Mensajes privados (Direct) y responderlos", "instagram_manage_messages"],
  ["facebook", "fb_pagina", "Seguidores de la página", null],
  ["facebook", "fb_publicaciones", "Lista de publicaciones", null],
  ["facebook", "fb_metricas_pub", "Reacciones, comentarios y compartidos por publicación", "pages_read_user_content"],
  ["facebook", "fb_comentarios", "Comentarios de la página y responderlos", "pages_read_user_content + pages_manage_engagement"],
  ["facebook", "fb_mensajes", "Mensajes de Messenger y responderlos", "pages_messaging"],
  ["youtube", "yt_videos", "Últimos 15 videos con vistas y me gusta (feed público)", null],
  ["youtube", "yt_canal", "Suscriptores", null],
  ["youtube", "yt_oauth", "Comentarios, responder, minutos vistos y retención", "OAuth de Google del canal"],
  ["linkedin", "linkedin", "Seguidores, publicaciones, impresiones y comentarios", "Community Management API"],
  ["tiktok", "tiktok", "Seguidores, me gusta y vistas por video", "TikTok Display API"],
];
export function conexiones({ S, O }) {
  const c = O.corrida;
  const html = `<div class="hero"><div><h1>Conexiones</h1><div class="sub">${c ? `Última recolección ${hace(c.en)} (${fechaHora(c.en)}) · ${c.por === "cron" ? "automática, todos los días 07:40" : "pedida por " + esc(c.por)}` : "Todavía no se recoge nada"}</div></div></div>
    <div class="card">${o.REDES.map((r) => `<div class="cxr"><div class="cxh" style="--rc:${r.c}"><i></i><b>${r.t}</b><a href="${r.url}" target="_blank" rel="noopener" class="small">${esc(r.usuario)}</a></div>
      ${CAPS.filter((z) => z[0] === r.k).map(([, k, t, perm]) => { const v = O.permisos[k]; const okk = v?.ok; return `<div class="cxi"><span class="st ${okk ? "ok" : "no"}">${okk ? icon("check", 14) : "·"}</span><span>${esc(t)}</span><small>${okk ? "funcionando" : perm ? `falta: <code>${esc(perm)}</code>` : esc(v?.error || "sin dato")}</small></div>`; }).join("")}</div>`).join("")}</div>
    <div class="grid2"><div class="card pad conectar"><h3>Cómo dar los permisos de Meta (5 minutos, lo hace Max)</h3><ol>
      <li>En <b>business.facebook.com → Configuración del negocio → Usuarios del sistema</b>, abrir el usuario del sistema de OptimizoAPP.</li>
      <li>Verificar que tenga asignada la página <b>Neisstech</b> y la cuenta de Instagram <b>@neisstech</b> con control total.</li>
      <li><b>Generar nuevo token</b> para la app OptimizoAPP y marcar, además de los actuales: <code>pages_read_user_content</code>, <code>pages_manage_engagement</code>, <code>pages_messaging</code>, <code>read_insights</code>, <code>instagram_manage_comments</code>, <code>instagram_manage_insights</code> e <code>instagram_manage_messages</code>.</li>
      <li>Si alguno no aparece en la lista, hay que agregar el producto en la app (Messenger, Instagram o Webhooks) en developers.facebook.com.</li>
      <li>Guardar el token nuevo en el llavero (<code>neisstech-meta-token</code>) y avisar a Claude: deriva el token de la página y lo deja en el Worker.</li></ol></div>
      <div class="card pad"><h3>Cómo se mide</h3><div class="defs">
        <p><b>Lente.</b> Las publicaciones del período y todo lo que juntaron hasta hoy. Una publicación de octubre sigue sumando me gusta en diciembre, pero cuenta en octubre.</p>
        <p><b>Interacciones.</b> Me gusta + comentarios + compartidos + guardados, con lo que la red entregue. Con el permiso de Instagram se usa su total oficial.</p>
        <p><b>Tasa de interacción.</b> Interacciones por publicación ÷ seguidores de hoy.</p>
        <p><b>Seguidores.</b> Una foto por día desde el 4-dic-2026. La variación del período usa la foto más cercana antes del inicio.</p>
        <p><b>Tasa de respuesta.</b> Respondidos ÷ (recibidos − archivados). Tiempo de respuesta: la mediana entre el mensaje y la primera respuesta.</p>
        <p><b>Leads desde redes.</b> Leads del ARM que no vienen de campañas y cuya fuente o canal es una red social.</p>
        <p><b>Actualización.</b> Una vez al día a las 07:40. El botón Actualizar ahora recoge en el momento (máximo una vez cada 10 minutos).</p>
        <p><b>Responder.</b> La respuesta la escribe una persona y sale con la cuenta de Neisstech. La IA puede dejar sugerencias; hay que editarlas antes de enviar.</p></div></div></div>`;
  return { html, crumbs: `<b>Conexiones</b>`, tools: "" };
}
