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
-- Sistema Orgánico (4-dic-2026): redes sociales, bandeja y respuestas. Ver cerebro: sistema-medicion/12-organico.md
CREATE TABLE IF NOT EXISTS org_cuentas (red TEXT NOT NULL, fecha TEXT NOT NULL, seguidores INTEGER, siguiendo INTEGER, publicaciones INTEGER, datos TEXT, PRIMARY KEY (red, fecha));
CREATE TABLE IF NOT EXISTS org_cuenta_dia (red TEXT NOT NULL, fecha TEXT NOT NULL, datos TEXT, PRIMARY KEY (red, fecha));
CREATE TABLE IF NOT EXISTS org_pubs (id TEXT PRIMARY KEY, red TEXT NOT NULL, fecha TEXT, tipo TEXT, texto TEXT, enlace TEXT, miniatura TEXT, datos TEXT);
CREATE TABLE IF NOT EXISTS org_pub_dia (pub_id TEXT NOT NULL, fecha TEXT NOT NULL, likes INTEGER, comentarios INTEGER, compartidos INTEGER, guardados INTEGER, vistas INTEGER, alcance INTEGER, interacciones INTEGER, PRIMARY KEY (pub_id, fecha));
CREATE TABLE IF NOT EXISTS org_msjs (id TEXT PRIMARY KEY, red TEXT NOT NULL, tipo TEXT NOT NULL, pub_id TEXT, hilo TEXT, padre TEXT, autor TEXT, autor_id TEXT, texto TEXT, en TEXT, de_marca INTEGER NOT NULL DEFAULT 0, estado TEXT NOT NULL DEFAULT 'pendiente', asignado TEXT, nota TEXT, respondido_en TEXT, respondido_por TEXT, datos TEXT);
CREATE TABLE IF NOT EXISTS org_resp (id TEXT PRIMARY KEY, msj_id TEXT NOT NULL, texto TEXT, por TEXT, en TEXT, ok INTEGER, error TEXT, externo TEXT);
CREATE TABLE IF NOT EXISTS org_sug (id TEXT PRIMARY KEY, msj_id TEXT NOT NULL, texto TEXT NOT NULL, fuente TEXT, en TEXT, estado TEXT NOT NULL DEFAULT 'nueva');
CREATE TABLE IF NOT EXISTS org_corridas (id INTEGER PRIMARY KEY AUTOINCREMENT, en TEXT, por TEXT, resumen TEXT, permisos TEXT);
CREATE INDEX IF NOT EXISTS i_org_msjs_estado ON org_msjs (estado, en);
CREATE INDEX IF NOT EXISTS i_org_msjs_padre ON org_msjs (padre);
-- Reuniones (4-dic-2026): Nexor (anfitrión, flujo de María, estado, no-show) + calendario del ARM (visitas y responsables)
CREATE TABLE IF NOT EXISTS reuniones (id TEXT PRIMARY KEY, estado TEXT, datos TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reunion_hist (reunion_id TEXT NOT NULL, fecha TEXT NOT NULL, estado TEXT, PRIMARY KEY (reunion_id, fecha));
-- Tokens de conexiones por OAuth (5-dic-2026), cifrados con AES-GCM (clave derivada de SESION_SECRETO)
CREATE TABLE IF NOT EXISTS org_tokens (red TEXT PRIMARY KEY, datos TEXT NOT NULL, en TEXT);
-- Vistas previas oficiales de Meta por anuncio y ubicación (5-dic-2026), se renuevan cada 6 horas
CREATE TABLE IF NOT EXISTS vista_cache (ad TEXT NOT NULL, formato TEXT NOT NULL, src TEXT NOT NULL, en TEXT, PRIMARY KEY (ad, formato));
