// API de la plataforma de campañas Neisstech (sudo-osito.github.io/neisstech-campanas).
// Guarda los textos editados de cada creativo. Todo pide la clave del equipo (se compara su SHA-256 con el secreto CLAVE_HASH).
const ORIGENES = ["https://sudo-osito.github.io", "http://localhost:4400"];
const cors = (o) => ({ "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" });
const json = (d, s, o) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(o) } });
async function sha(t) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
function igual(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
export default {
  async fetch(req, env) {
    const o = req.headers.get("Origin") || "";
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(o) });
    if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, o);
    const p = new URL(req.url).pathname;
    let b; try { b = await req.json(); } catch { return json({ error: "Formato inválido" }, 400, o); }
    if (!b || typeof b.clave !== "string" || !igual(await sha(b.clave), env.CLAVE_HASH || "")) { await new Promise((r) => setTimeout(r, 600)); return json({ error: "Clave incorrecta" }, 401, o); }
    const todas = (await env.FICHAS.get("fichas", "json")) || {};
    if (p === "/leer") return json({ fichas: todas }, 200, o);
    if (p === "/guardar") {
      const id = String(b.ad_id || ""); if (!/^\d{6,30}$/.test(id)) return json({ error: "Anuncio inválido" }, 400, o);
      const d = {}; for (const k of ["idea", "angulo", "quien", "dolor", "guion", "nota"]) d[k] = String(b.data?.[k] ?? "").slice(0, 12000);
      todas[id] = { ...d, por: String(b.por || "").slice(0, 80), en: new Date().toISOString() };
      await env.FICHAS.put("fichas", JSON.stringify(todas));
      return json({ ok: true, ficha: todas[id] }, 200, o);
    }
    return json({ error: "Ruta no encontrada" }, 404, o);
  },
};
