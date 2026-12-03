-- Sistema de Medición y Presentación · Neisstech (D1). Ver cerebro: 30-clientes/neisstech/sistema-medicion/05-arquitectura.md
CREATE TABLE IF NOT EXISTS campanas (id TEXT PRIMARY KEY, plataforma TEXT NOT NULL DEFAULT 'meta', datos TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS anuncios (id TEXT PRIMARY KEY, plataforma TEXT NOT NULL DEFAULT 'meta', campana_id TEXT, datos TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS metricas_dia (fecha TEXT NOT NULL, anuncio_id TEXT NOT NULL, gasto REAL, imp INTEGER, alcance INTEGER, clics INTEGER, lpv INTEGER, leads INTEGER, v3s INTEGER, thru INTEGER, PRIMARY KEY (fecha, anuncio_id));
CREATE TABLE IF NOT EXISTS alcance_periodo (periodo TEXT NOT NULL, nivel TEXT NOT NULL, ref TEXT NOT NULL, alcance INTEGER, imp INTEGER, PRIMARY KEY (periodo, nivel, ref));
CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, columna TEXT, datos TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS lead_hist (lead_id TEXT NOT NULL, fecha TEXT NOT NULL, columna TEXT, PRIMARY KEY (lead_id, fecha));
CREATE TABLE IF NOT EXISTS negocios (id TEXT PRIMARY KEY, etapa TEXT, datos TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS negocio_hist (negocio_id TEXT NOT NULL, fecha TEXT NOT NULL, etapa TEXT, PRIMARY KEY (negocio_id, fecha));
CREATE TABLE IF NOT EXISTS docs (tipo TEXT NOT NULL, id TEXT NOT NULL, estado TEXT, titulo TEXT, datos TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, por TEXT, creado TEXT, actualizado TEXT, PRIMARY KEY (tipo, id));
CREATE TABLE IF NOT EXISTS enlaces (token TEXT PRIMARY KEY, tipo TEXT NOT NULL, ref TEXT NOT NULL, por TEXT, creado TEXT, activo INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS comentarios (id TEXT PRIMARY KEY, tipo TEXT NOT NULL, ref TEXT NOT NULL, pieza TEXT, texto TEXT NOT NULL, por TEXT, rol TEXT, en TEXT, resuelto INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sugerencias (id TEXT PRIMARY KEY, plan_id TEXT NOT NULL, pieza_id TEXT, campo TEXT NOT NULL, texto TEXT NOT NULL, fuente TEXT, en TEXT, estado TEXT NOT NULL DEFAULT 'nueva');
CREATE TABLE IF NOT EXISTS medios (clave TEXT PRIMARY KEY, nombre TEXT, tipo TEXT, bytes INTEGER, partes INTEGER, por TEXT, en TEXT);
CREATE TABLE IF NOT EXISTS ingestas (id INTEGER PRIMARY KEY AUTOINCREMENT, en TEXT, resumen TEXT);
CREATE INDEX IF NOT EXISTS i_anuncios_campana ON anuncios (campana_id);
CREATE INDEX IF NOT EXISTS i_coment_ref ON comentarios (tipo, ref);
CREATE INDEX IF NOT EXISTS i_sug_plan ON sugerencias (plan_id);
