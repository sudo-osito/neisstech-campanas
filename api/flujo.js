// Flujo del lead en vivo (Mejora 2.0, 9-dic, Max: «un lienzo donde se vea cada cosa del flujo que tenemos hoy funcionando,
// así sabemos dónde nos estamos cayendo»). Solo LEE Nexor: qué flujos del producto están activos y en qué etapa está hoy cada lead.
// Nada se crea ni se mueve. El contacto de prueba de Max se cuenta aparte para no inflar los números.
const NEXOR = "https://api.getnexor.ai/api/public";
const TEL_PRUEBA = "56998029260";
const NOMBRE = { hovmand: "Hovmand", safetygate: "Safety Gate", pintura: "Pintura", hologramas: "Hologramas", "demarcacion-virtual": "Hologramas" };

async function nx(env, ruta) {
  const r = await fetch(NEXOR + ruta, { headers: { "x-api-key": env.NEXOR_API_KEY } });
  return r.ok ? r.json().catch(() => ({})) : {};
}

// Los flujos de cada agente para un producto, por nombre (así los nombra Nexor; calendario.mjs del ARM también los busca por nombre).
const PATRONES = (F) => ({
  recepcion: /^María Recepción$/,
  general: /^María - Prospección$/,
  prospeccion: new RegExp(`^María ${F} - Prospección$`),
  abandonos: new RegExp(`^María ${F} - Abandonos$`),
  remarketing: new RegExp(`^María ${F} - Remarketing$`),
  prereunion: new RegExp(`^María ${F} - Pre-reunión$`),
  prereunion_general: /^María - Pre-reunión$/,
  claudio_prereunion: /^Claudio externo - Pre-reunión$/,
  claudio_precot: new RegExp(`^Claudio externo ${F} - Pre cotización$`),
  claudio_levant: new RegExp(`^Claudio externo ${F} - Levantamiento$`),
  claudio_prep: new RegExp(`^Claudio externo ${F} - Preparación$`),
  emilia_cot: new RegExp(`^Emilia ${F} - Cotización$`),
  emilia_forecast: new RegExp(`^Emilia ${F} - Forecast$`),
  sofia: new RegExp(`^Sofía ${F} .*Reactivación$`),
});
// Flujos cuyos leads se cuentan: solo los del producto (los generales mezclan todos los productos).
const CONTAR = ["prospeccion", "abandonos", "remarketing", "prereunion", "claudio_precot", "claudio_levant", "claudio_prep", "emilia_cot", "emilia_forecast"];

export async function estado(env, servicio) {
  if (!env.NEXOR_API_KEY) return { error: "Falta la clave de Nexor en el servidor" };
  const F = NOMBRE[servicio];
  if (!F) return { error: "Ese producto no tiene flujo propio en Nexor" };
  const wf = await nx(env, "/workflows");
  const todos = wf.workflows || [];
  const flujos = {};
  for (const [k, re] of Object.entries(PATRONES(F))) {
    const w = todos.filter((x) => re.test(x.name)).sort((a, b) => (b.is_active ? 1 : 0) - (a.is_active ? 1 : 0))[0];
    flujos[k] = w ? { id: w.id, nombre: w.name, activo: !!(w.is_active ?? w.active) } : null;
  }
  // Leads de los flujos del producto, sin repetir: cada uno se cuenta donde está HOY (su corrida activa).
  const vistos = new Map();
  await Promise.all(CONTAR.filter((k) => flujos[k]).map(async (k) => {
    for (let pag = 0; pag < 5; pag++) {   // la API pública cuenta las páginas desde 0
      const d = await nx(env, `/leads?workflow_id=${flujos[k].id}&limit=100&page=${pag}`);
      for (const l of d.leads || []) vistos.set(l.id, l);
      if (!d.pagination?.has_more) break;
    }
  }));
  const conteo = {}, otros = {}; let prueba = 0, total = 0, ultimo = "";
  for (const l of vistos.values()) {
    if (String(l.phone || "").replace(/\D/g, "") === TEL_PRUEBA) { prueba++; continue; }
    const run = l.active_workflow_run, nom = run?.workflow?.name || "", clave = Object.keys(flujos).find((k) => flujos[k]?.nombre === nom) || "otro";
    if (clave === "otro") { otros[nom || "Sin flujo activo"] = (otros[nom || "Sin flujo activo"] || 0) + 1; total++; continue; }
    const st = run?.current_status?.key || "sin_corrida";
    conteo[clave] = conteo[clave] || {}; conteo[clave][st] = (conteo[clave][st] || 0) + 1; total++;
    if (String(l.created_at) > ultimo) ultimo = String(l.created_at);
  }
  return { servicio, producto: F, flujos, conteo, otros, total, prueba, ultimo_lead: ultimo || null, en: new Date().toISOString() };
}
