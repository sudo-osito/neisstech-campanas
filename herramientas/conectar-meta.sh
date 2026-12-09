#!/bin/zsh
# Conecta el token nuevo de Meta al Sistema Orgánico (Max lo genera en Business Manager y lo guarda en el llavero).
#   1. security add-generic-password -U -a neisstech -s neisstech-meta-token -w '<token nuevo>'
#   2. zsh herramientas/conectar-meta.sh
# Revisa qué permisos trae (sin imprimir el token), deriva el token de la página Neisstech y lo carga en el Worker.
set -euo pipefail
cd "$(dirname "$0")/../api"
PAGINA=1297007613487777
# El token de orgánico puede ser de otro usuario del sistema: se guarda aparte para no tocar el del recolector de anuncios.
T="$(security find-generic-password -s neisstech-meta-token-organico -w 2>/dev/null || security find-generic-password -s neisstech-meta-token -w)"
NECESARIOS=(pages_read_user_content pages_manage_engagement pages_messaging read_insights instagram_manage_comments instagram_manage_insights instagram_manage_messages)
SCOPES="$(curl -s "https://graph.facebook.com/v24.0/debug_token?input_token=$T&access_token=$T" | python3 -c "import json,sys;print(' '.join(json.load(sys.stdin).get('data',{}).get('scopes',[])))")"
echo "Permisos del token:"; for p in $NECESARIOS; do [[ " $SCOPES " == *" $p "* ]] && echo "  ✔ $p" || echo "  ✘ $p (falta)"; done
P="$(curl -s "https://graph.facebook.com/v24.0/$PAGINA?fields=access_token&access_token=$T" | python3 -c "import json,sys;print(json.load(sys.stdin).get('access_token',''))")"
[[ "$P" == EAA* ]] || { echo "No se pudo derivar el token de la página: ¿el usuario del sistema tiene asignada la página Neisstech? (no se cambió nada)"; exit 1; }
printf '%s' "$P" | npx wrangler secret put META_PAGE_TOKEN >/dev/null
security add-generic-password -U -a neisstech -s neisstech-meta-page-token -w "$P"
echo "Token de la página cargado en el servidor. Abre Orgánico → Cuentas → Sincronizar ahora."
