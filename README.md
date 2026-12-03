# Marketing Neisstech · Medición y Presentación

Sistema del área de Marketing de Neisstech: mide desde el anuncio de Meta hasta el negocio ganado en Zoho, planifica campañas para presentarlas a gerencia antes de lanzarlas y arma los informes semanales y mensuales.

- **Sitio:** GitHub Pages (`index.html` + `app/`). Son módulos ES sin compilación. El repo solo tiene código y los medios de anuncios ya publicados (`img/`, `mini/`, `vid/`); los datos no están en el repo.
- **API:** `api/worker.js`, que corre como el Cloudflare Worker `neisstech-campanas-api`.
  - Datos en D1 `neisstech-marketing`; los creativos subidos van en el KV `MEDIOS`.
  - Sesión firmada con la clave del equipo.
  - Enlaces de gerencia revocables.
  - Servidor MCP en `/mcp` para que Claude sugiera textos; nunca los escribe.
- **Datos:** los recoge una vez al día `~/Proyectos/neisstech-informes/actualizar.sh` (Meta → ARM → Zoho → cruce → `exportar.py` → `POST /ingest`). Es solo lectura en las tres fuentes.
- **Pruebas:**
  - `node pruebas/motor.test.mjs`: los números cuadran con las fuentes.
  - `node pruebas/qa.mjs <carpeta>`: todas las vistas a 1440, 1280 y 390 px, sin errores y sin scroll horizontal.
  - `node pruebas/flujo.mjs <carpeta>`: el flujo completo de plan a aprobación y de ahí al informe.
  - Las tres piden `CLAVE` (llavero: `neisstech-campanas-clave`).
- **Cerebro:** vault Trabajo, `30-clientes/neisstech/sistema-medicion/`: estrategia, métricas, embudos, arquitectura, zonas seguras, hooks, presentaciones, prompt de trabajo y bitácora.
