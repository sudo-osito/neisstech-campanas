# Campañas Neisstech

Plataforma de campañas Meta de Neisstech: creativos con ficha editable y métricas de Meta, ARM y Zoho por anuncio.

- Sitio: GitHub Pages (`index.html`). Los datos van cifrados en `datos.enc.json` (AES-GCM con la clave del equipo).
- Textos editados: API en `api/` (Cloudflare Worker `neisstech-campanas-api` + KV). La clave se valida contra el secreto `CLAVE_HASH`.
- Para actualizar datos: regenerar `datos.json` en `~/Proyectos/neisstech-informes` y correr `node cifrar.mjs <datos.json> "<clave>"`.
