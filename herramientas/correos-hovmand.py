#!/usr/bin/env python3
# Correos de María · manipuladores (Si no contesta, Remarketing por correo y nutrición general de Neisstech), v2 (9-dic-2026).
# Max: "los correos los debemos mejorar bastante… fotos buenas… fundamentos de copywriting". Estructura por correo: asunto con curiosidad o costo
# concreto + preheader, foto héroe que muestra el mensaje, titular-gancho (ángulo aprobado de Hovmand: transporte y lesiones; "Tu planta no es
# gimnasio", "Tu operador no es grúa", "Tu mejor operador, con licencia"), 2 a 4 párrafos cortos en la voz de María, UN botón y una P.D.
# Reglas: nunca nombrar clientes (CCU = "una planta de bebidas en Chile"); nunca a Bastián ni a César; la oferta es "un precio especial" sin cifra;
# nada de cifras inventadas; sin «» ni muletillas de IA. Fotos: biblioteca aprobada de Hovmand subida al tema de neisstech.com.
import html, os
IMG = "https://soluciones.neisstech.com"
CDN = "https://www.neisstech.com/cdn/shop/t/34/assets/"
VIDEO = IMG + "/hovmand/"
AGENDA = "https://www.neisstech.com/pages/agenda?c=CODIGO"  # en el envío real: el link personal del lead
SAL = os.path.join(os.path.dirname(__file__), "..", "app", "correos")
e = lambda s: html.escape(s, quote=True)
F = "font-family:Arial,Helvetica,sans-serif"

def correo(archivo, asunto, preheader, foto, titular, cuerpo, boton, url, pd="", foto2=None):
    redes = "".join(f'<a href="{u}" style="text-decoration:none"><img src="{IMG}/correo/red-{r}.png" width="24" height="24" alt="{r}" style="border:0;display:inline-block;margin-right:6px"></a>'
                    for r, u in [("linkedin", "https://www.linkedin.com/company/neisstech-spa"), ("youtube", "https://www.youtube.com/@neisstech"), ("instagram", "https://www.instagram.com/neisstech/"), ("facebook", "https://www.facebook.com/Neisstech.Chile/")])
    p = "".join(f'<p style="margin:0 0 16px">{x}</p>' for x in cuerpo)
    f2 = f'<tr><td style="padding:0 32px 22px"><img src="{foto2[0]}" width="536" alt="{e(foto2[1])}" style="display:block;width:100%;height:auto;border-radius:12px;border:0"><p style="{F};font-size:12px;color:#888;margin:6px 0 0">{e(foto2[1])}</p></td></tr>' if foto2 else ""
    doc = f'''<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>{e(asunto)}</title></head>
<body style="margin:0;padding:0;background:#eef1f5"><div style="display:none;max-height:0;overflow:hidden">{e(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f5"><tr><td align="center" style="padding:20px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td><img src="{IMG}/correo/cabecera.png" width="600" alt="Neisstech" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td><img src="{foto[0]}" width="600" alt="{e(foto[1])}" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td style="padding:26px 32px 6px;{F};font-size:16px;line-height:25px;color:#1d1d1f">
<h1 style="{F};font-size:27px;line-height:32px;margin:0 0 16px;color:#0b1b33">{titular}</h1>{p}</td></tr>
<tr><td style="padding:4px 32px 24px"><a href="{e(url)}" style="display:inline-block;background:#056cf2;color:#ffffff;{F};font-size:16px;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:24px">{e(boton)}</a></td></tr>
{f2}
<tr><td style="padding:0 32px 26px;{F};font-size:15px;line-height:23px;color:#1d1d1f"><p style="margin:0 0 2px;font-weight:bold">María</p><p style="margin:0;color:#667085">Equipo comercial · Neisstech</p>{f'<p style="margin:18px 0 0;color:#475467">{pd}</p>' if pd else ''}</td></tr>
<tr><td style="background:#0b1b33;padding:16px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="left" style="line-height:0">{redes}</td>
<td align="right" style="{F};font-size:12px;color:#9fb0c8">neisstech.com</td></tr></table></td></tr>
</table><p style="{F};font-size:11px;color:#98a2b3;margin:12px 0 0">Te escribimos porque consultaste por los manipuladores de carga en Neisstech.</p></td></tr></table></body></html>'''
    open(os.path.join(SAL, archivo), "w").write(doc)
    return {"archivo": archivo, "asunto": asunto, "datos": {"asunto": asunto, "preheader": preheader, "foto": foto[0], "foto_alt": foto[1], "titular": titular,
            "cuerpo": cuerpo, "boton": boton, "url": url, "pd": pd, **({"foto2": foto2[0], "foto2_alt": foto2[1]} if foto2 else {})}}

out = [
 # ── Si no contesta · día 3 ──
 correo("snc-dia3-te-llame.html", "Te llamé por los manipuladores", "Te dejo el video de un minuto para cuando puedas",
   (CDN + "rmk-split.jpg?v=2", "Antes y después: la misma bobina, a mano y con el equipo"), "Te estuve llamando, Juan.",
   ["Te he llamado un par de veces por los manipuladores que consultaste. Sé que en planta no siempre se puede contestar.",
    "Te dejo un video de un minuto: el operador lleva la carga del pallet a la máquina con el equipo, sin levantarla.",
    "¿Qué día y a qué hora te acomoda que te llame?"],
   "Ver el video (1 min)", VIDEO),
 # ── Remarketing por correo ──
 correo("rmk-correo1-gimnasio.html", "Tu planta no es gimnasio", "Lo que cuesta mover bobinas a mano, y cómo dejar de hacerlo",
   (CDN + "rmk-antes-despues.jpg?v=2", "El mismo operador: a mano y con un Hovmand"), "Tu planta no es gimnasio.",
   ["Hola Juan,", "Si en tu operación alguien levanta bobinas, sacos o tambores a mano para llevarlos a la máquina, ese esfuerzo se paga después: una espalda que dice basta, una licencia y un puesto vacío justo cuando la línea más lo necesita.",
    "Con un Hovmand, tu operador lleva la carga del pallet a la máquina solo y sin cargarla. Funciona a batería y no necesita instalación: llega y se usa.",
    "Te dejo un video de un minuto para que lo veas funcionando en una planta en Chile."],
   "Ver el video (1 min)", VIDEO, pd="P.D. Si me respondes qué mueven y cuánto pesa, te digo qué equipo calza con tu operación."),
 correo("rmk-correo2-ley-del-saco.html", "25 kg. Ni un gramo más.", "Lo que dice la ley del saco y cómo saber si tu operación cumple",
   (CDN + "rmk-a-mano.jpg?v=2", "Una bobina de más de 25 kg, a mano"), "25 kg. Ni un gramo más.",
   ["Hola Juan,", "En Chile, 25 kg es lo máximo que una persona puede cargar a mano (Ley 20.949, la ley del saco). El peso importa, y también cuántas veces se levanta en el turno.",
    "Hazte estas cuatro preguntas:",
    "&#9744;&nbsp; ¿Alguien levanta a mano cargas de más de 25 kg?<br>&#9744;&nbsp; ¿Hay cargas que se mueven entre dos personas?<br>&#9744;&nbsp; ¿Se levanta lo mismo muchas veces en el turno?<br>&#9744;&nbsp; ¿Han tenido licencias por dolor de espalda?",
    "Si respondiste que sí a una, vale la pena verlo con uno de nuestros ejecutivos en una reunión cortita."],
   "Agendar la reunión", AGENDA, pd="P.D. Eliges el horario tú, en un minuto, desde el botón."),
 correo("rmk-correo3-caso-real.html", "Así lo resolvió una planta de bebidas en Chile", "Fotos reales de la operación, sin montajes",
   (CDN + "rmk-caso-real.jpg?v=2", "Planta de bebidas en Chile: el operador lleva el rollo con el equipo"), "Una sola persona. Sin cargar el rollo.",
   ["Hola Juan,", "Esta es una planta de bebidas en Chile. Ahí, los rollos de film que alimentan la línea los lleva una sola persona con un Hovmand, del pallet a la máquina, sin levantarlos.",
    "Puede ser tu línea con bobinas, tu bodega con sacos o tu planta con tambores: el agarre se adapta a la carga."],
   "Ver el video del caso", VIDEO, pd="P.D. En la reunión te mostramos casos parecidos al tuyo.",
   foto2=(CDN + "rmk-caso-real-2.jpg?v=2", "La misma planta: el equipo junto a la máquina")),
 correo("rmk-correo4-precio-especial.html", "Tienes un precio especial", "Solo para quienes consultaron por los manipuladores",
   (CDN + "rmk-equipo-real.jpg?v=1", "El manipulador llevando un rollo en una planta en Chile"), "Tienes un precio especial.",
   ["Hola Juan,", "Como consultaste por los manipuladores, te dejamos un precio especial en tu equipo, por un tiempo acotado.",
    "Para darte el valor exacto necesitamos ver qué equipo calza con tu carga. Lo vemos en una reunión cortita y ahí mismo te queda el precio con el descuento."],
   "Quiero mi precio especial", AGENDA, pd="P.D. Eliges el horario tú, en un minuto, desde el botón."),
 correo("rmk-correo5-vence.html", "Tu precio especial no dura mucho más", "Último aviso para aprovecharlo",
   (CDN + "rmk-con-equipo.jpg?v=2", "El operador transporta la bobina con el equipo"), "Último aviso.",
   ["Hola Juan,", "Te recuerdo que el precio especial en los manipuladores lo mantenemos por poco tiempo más.", "Si quieres aprovecharlo, agenda la reunión hoy y te lo dejamos anotado."],
   "Agendar y guardar mi precio", AGENDA),
 # ── Nutrición general de Neisstech (reutilizable en todas las campañas) ──
 correo("nutricion-safetygate.html", "El portón cuesta más que el aviso", "Un golpe en altura detiene la operación: así se evita",
   (IMG + "/correo/safetygate-1.jpg", "Safety Gate en un portón"), "El portón cuesta más que el aviso.",
   ["Hola Juan,", "Un golpe de grúa horquilla en un portón, un rack o una tubería no solo se repara: también detiene la operación mientras tanto.",
    "Safety Gate es una barra que cuelga antes del punto crítico. Si el mástil o la carga la toca, suena una alarma de 105 dB y se enciende una baliza: el operador frena antes del golpe. Se instala colgada de cables, sin romper muros, y funciona a batería.",
    "Si en tu planta hay un portón o un pórtico que ya recibió un golpe, lo vemos cuando quieras."],
   "Ver cómo funciona", IMG + "/safetygate/", pd="P.D. Te escribo por esto porque en plantas como la tuya suele pasar. Si no aplica, no pasa nada."),
 correo("nutricion-senales.html", "Tu mejor operador, con licencia", "3 señales de que tu operación necesita un manipulador",
   (CDN + "rmk-puesto-vacio.jpg?v=2", "Un puesto vacío en la línea"), "Tu mejor operador, con licencia.",
   ["Hola Juan,", "Tres cosas que vemos seguido en las plantas que visitamos:",
    "<b>1. Cargas que se mueven entre dos personas.</b> Si hacen falta dos, la carga ya es demasiado para hacerla a mano.<br><b>2. Siempre la misma persona en ese puesto.</b> Cuando falta, la línea se atrasa.<br><b>3. Licencias por espalda.</b> Casi siempre vienen de levantar lo mismo muchas veces.",
    "Si te pasa alguna, lo vemos cuando quieras."],
   "Ver cómo funciona", VIDEO),
]
viejos = ["rmk-toque2-ley-del-saco.html", "rmk-toque4-precio-especial.html", "nutricion-mes2-senales.html"]
for v in viejos:
    p = os.path.join(SAL, v)
    if os.path.exists(p): os.remove(p)
# Los mismos correos como datos: el flujo los dibuja con app/flujo-correos.js y Max los edita desde el panel (10-dic)
import json
with open(os.path.join(SAL, "..", "flujo-correos-datos.js"), "w") as f:
    f.write("// Generado por herramientas/correos-hovmand.py: contenido base de cada correo (los cambios de Max van en config/flujo-mensajes-<servicio>).\n")
    f.write("export const CORREOS = " + json.dumps({o["archivo"][:-5]: o["datos"] for o in out}, ensure_ascii=False, indent=1) + ";\n")
print([o["asunto"] for o in out])
