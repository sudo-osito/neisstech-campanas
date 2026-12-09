// Flujo del lead en vivo (Mejora 2.0, 9-dic, Max: «un lienzo donde se vea cada cosa del flujo que tenemos hoy funcionando,
// así sabemos dónde nos estamos cayendo»). Solo LEE Nexor: qué flujos del producto están activos o en pausa.
// Nada se crea ni se mueve. Los números por paso salen de los leads de cada campaña (página de la campaña), no de aquí.
const NEXOR = "https://api.getnexor.ai/api/public";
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
  return { servicio, producto: F, flujos, en: new Date().toISOString() };
}
