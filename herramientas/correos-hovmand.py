#!/usr/bin/env python3
# Correos de María · manipuladores (Si no contesta y Remarketing), con el diseño de correo de Neisstech (cabecera, botones azules,
# dos fotos con etiqueta, pie azul con redes). Genera app/correos/*.html para verlos y evaluarlos en el lienzo (9-dic-2026, Max).
# Reglas: nunca nombrar clientes (CCU sale como "una planta de bebidas"), nunca a Bastián ni a César, nada de cifras inventadas;
# la oferta es "un precio especial" sin decir cuánto. "Juan" y la fecha límite son de ejemplo: en el envío real van las del lead.
import html, os, urllib.parse
IMG = "https://soluciones.neisstech.com"
WA = "https://wa.me/56964551014?text="
SAL = os.path.join(os.path.dirname(__file__), "..", "app", "correos")
e = lambda s: html.escape(s, quote=True)
T = "font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:23px;color:#1d1d1f"

def boton(txt, url, sec=False):
    bg, col, borde = ("#ffffff", "#1188d6", "border:2px solid #1188d6;") if sec else ("#1188d6", "#ffffff", "")
    return f'<td align="center" style="padding:6px 6px"><a href="{e(url)}" style="display:inline-block;background:{bg};color:{col};{borde}font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;line-height:18px;text-decoration:none;padding:12px 24px;border-radius:22px">{e(txt)}</a></td>'

def foto(src, etiqueta, color):
    return (f'<td width="50%" valign="top" style="padding:0 7px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding-bottom:7px">'
            f'<span style="display:inline-block;background:{color};color:#fff;font-family:Arial,Helvetica,sans-serif;font-weight:bold;font-size:12px;letter-spacing:.4px;padding:5px 14px;border-radius:14px">{e(etiqueta)}</span></td></tr>'
            f'<tr><td><img src="{IMG}{src}" width="262" alt="{e(etiqueta)}" style="display:block;width:100%;height:auto;border-radius:12px;border:0"></td></tr></table></td>')

def correo(nombre_archivo, asunto, preheader, cuerpo, botones, fotos=None, ps=""):
    redes = "".join(f'<a href="{u}" style="text-decoration:none"><img src="{IMG}/correo/red-{r}.png" width="24" height="24" alt="{r}" style="border:0;display:inline-block;margin-right:6px"></a>'
                    for r, u in [("linkedin", "https://www.linkedin.com/company/neisstech-spa"), ("youtube", "https://www.youtube.com/@neisstech"), ("instagram", "https://www.instagram.com/neisstech/"), ("tiktok", "https://www.tiktok.com/@neisstechspa"), ("facebook", "https://www.facebook.com/Neisstech.Chile/")])
    filas = "".join(f'<p style="margin:0 0 15px">{p}</p>' for p in cuerpo)
    fotos_html = f'<tr><td style="padding:8px 26px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>{"".join(foto(*f) for f in fotos)}</tr></table></td></tr>' if fotos else ""
    bt = "".join(boton(*b) for b in botones)
    doc = f'''<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>{e(asunto)}</title></head>
<body style="margin:0;padding:0;background:#efefef"><div style="display:none;max-height:0;overflow:hidden">{e(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efefef"><tr><td align="center" style="padding:18px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff">
<tr><td><img src="{IMG}/correo/cabecera.png" width="600" alt="Neisstech" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td style="padding:20px 34px 4px;{T}">{filas}</td></tr>
<tr><td style="padding:2px 20px 14px"><table role="presentation" align="center" cellpadding="0" cellspacing="0"><tr>{bt}</tr></table></td></tr>
{fotos_html}
<tr><td style="padding:0 34px 22px;{T}"><p style="margin:0 0 2px;font-weight:bold">María</p><p style="margin:0;color:#555">Equipo comercial · Neisstech</p>{f'<p style="margin:16px 0 0;font-size:13px;line-height:19px;color:#666">{ps}</p>' if ps else ''}</td></tr>
<tr><td style="background:#1188d6;padding:14px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="left" style="line-height:0">{redes}</td>
<td align="right"><img src="{IMG}/correo/logo-blanco.png" width="120" alt="Neisstech" style="display:inline-block;border:0;height:auto"></td></tr></table></td></tr>
</table><p style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#999;margin:12px 0 0">Si no quieres recibir más correos, respóndenos "no más correos" y listo.</p></td></tr></table></body></html>'''
    open(os.path.join(SAL, nombre_archivo), "w").write(doc)
    return {"archivo": nombre_archivo, "asunto": asunto}

wa = lambda t: WA + urllib.parse.quote(t)
VIDEO = IMG + "/hovmand/"
salidas = [
 correo("snc-dia3-te-llame.html", "Te intenté llamar por los manipuladores", "Te dejo el video de cómo funcionan",
   ["Hola Juan,", "Te intenté llamar un par de veces por los manipuladores de carga que consultaste en Neisstech.",
    "Te dejo un video corto de cómo funcionan: el operador mueve la carga con el equipo, sin levantar el peso.",
    "Si prefieres, respóndeme este correo con un día y una hora y te llamo ahí."],
   [("Ver el video", VIDEO), ("Escribirle a María", wa("Hola María, vi tu correo por los manipuladores"), True)],
   [("/images/hovmand/comparar-a-mano.jpg", "HOY, A MANO", "#e5242b"), ("/images/hovmand/comparar-hovmand.jpg", "CON EL EQUIPO", "#1188d6")]),
 correo("rmk-toque2-ley-del-saco.html", "¿Tu operación cumple con la ley del saco?", "25 kg es el máximo que una persona puede cargar a mano",
   ["Hola Juan,", "En Chile, <b>25 kg es lo máximo que una persona puede cargar a mano</b> (Ley 20.949, la ley del saco). Lo que se pasa de eso, y lo que se levanta muchas veces por turno, termina en lesiones de espalda y licencias.",
    "Un chequeo rápido de tu operación:",
    "&#9744;&nbsp; ¿Alguien levanta a mano cargas de más de 25 kg?<br>&#9744;&nbsp; ¿Hay cargas que se mueven entre dos personas?<br>&#9744;&nbsp; ¿Se levanta lo mismo muchas veces en el turno?<br>&#9744;&nbsp; ¿Han tenido licencias por dolor de espalda?",
    "Si marcaste alguna, un manipulador te sirve: el operador toma la carga, la levanta, la gira y la deja donde va, sin cargar él el peso. Lo vemos con tu caso en una reunión cortita con uno de nuestros ejecutivos."],
   [("Agendar una reunión", wa("Hola María, quiero agendar una reunión por los manipuladores")), ("Ver cómo funciona", VIDEO, True)],
   [("/images/hovmand/comparar-a-mano.jpg", "SOBRE 25 KG A MANO", "#e5242b"), ("/images/hovmand/comparar-hovmand.jpg", "SIN CARGAR EL PESO", "#1188d6")]),
 correo("rmk-toque4-precio-especial.html", "Un precio especial por haber consultado", "Solo para quienes consultaron por los manipuladores, hasta el viernes 19",
   ["Hola Juan,", "Como consultaste por los manipuladores de carga, tenemos <b>un precio especial para ti</b>. Es solo para quienes nos dejaron sus datos y vale <b>hasta el viernes 19 de diciembre</b>.",
    "Para darte el precio con el equipo que calza con tu operación, lo vemos en una reunión cortita con uno de nuestros ejecutivos. Ahí ves cómo funciona, qué equipo te sirve y el valor final con el descuento.",
    "Una planta de bebidas en Chile ya trabaja así: una sola persona mueve los rollos con el equipo, sin levantarlos."],
   [("Quiero mi precio especial", wa("Hola María, quiero el precio especial por los manipuladores"))],
   [("/images/bobinas/ccu-3-lleva.jpg", "PLANTA DE BEBIDAS", "#1188d6"), ("/video/hovmand-terreno-vertical-poster.jpg", "UNA SOLA PERSONA", "#1188d6")],
   ps="El precio especial vale hasta el viernes 19 de diciembre."),
 correo("nutricion-mes2-senales.html", "3 señales de que tu operación necesita un manipulador", "Lo que vemos seguido en plantas y bodegas",
   ["Hola Juan,", "Te comparto algo que vemos seguido en las plantas que visitamos:",
    "<b>1. Cargas que se mueven entre dos personas.</b> Si hacen falta dos, la carga ya es demasiado pesada para hacerla a mano.<br><b>2. Siempre la misma persona en ese puesto.</b> Cuando falta, la línea se atrasa.<br><b>3. Licencias por espalda.</b> Casi siempre vienen de levantar lo mismo muchas veces.",
    "Si te pasa alguna, lo vemos cuando quieras. Me respondes este correo y lo coordinamos."],
   [("Ver cómo funciona", VIDEO)], None),
]
print(salidas)
