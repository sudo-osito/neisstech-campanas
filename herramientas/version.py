# Sube la versión de TODOS los módulos de app/ en index.html (mapa de importación), para que el navegador no use módulos viejos de su caché.
# Uso: python3 herramientas/version.py   (antes de cada push que cambie el frontend)
import re, pathlib, json
raiz = pathlib.Path(__file__).resolve().parent.parent
idx = raiz / "index.html"; s = idx.read_text()
v = int(re.search(r'main\.js\?v=(\d+)', s).group(1)) + 1
mapa = {f"./app/{p.name}": f"./app/{p.name}?v={v}" for p in sorted((raiz / "app").glob("*.js"))}
tag = '<script type="importmap" id="versiones">' + json.dumps({"imports": mapa}) + '</script>'
s = re.sub(r'<script type="importmap" id="versiones">.*?</script>\n?', "", s, flags=re.S)
s = re.sub(r'estilo\.css\?v=\d+', f"estilo.css?v={v}", s)
s = re.sub(r'(<script type="module" src="app/main\.js)\?v=\d+', rf'\1?v={v}', s)
s = s.replace('<script type="module" src="app/main.js', tag + '\n<script type="module" src="app/main.js', 1)
idx.write_text(s)
# flujo.html (la página del flujo sola) lee esta versión para cargar los módulos nuevos y recargarse sola cuando cambia
(raiz / "version.json").write_text(json.dumps({"v": v, "imports": mapa}))
print("versión", v, "·", len(mapa), "módulos")
