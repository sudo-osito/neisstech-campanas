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
{f'<tr><td><img src="{foto[0]}" width="600" alt="{e(foto[1])}" style="display:block;width:100%;height:auto;border:0"></td></tr>' if foto[0] else ''}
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
 # 10-dic (Max): sin casos reales en los correos. El 3 pasa a "Tu operador no es grúa", con el estilo de los dos que reescribió Max:
 # riesgo para la empresa (multa, detención, cumplimiento), un número duro al inicio, segunda persona, todo tipo de carga, beneficio y no
 # ficha técnica, gancho que califica al lector y llamado corto.
 correo("rmk-correo3-caso-real.html", "¿Cuánto te cuesta tener la línea parada 33 días?", "Eso es lo que puede costarte una sola carga mal levantada.",
   (CDN + "rmk-a-mano.jpg?v=2", "Operador levantando a mano"), "Una carga mal levantada te puede parar la línea un mes.",
   ["Hola Juan,", "Si mañana alguien de tu equipo se lesiona levantando una carga, no solo pierdes a una persona: pierdes producción.",
    "Una lesión musculoesquelética deja la operación detenida un promedio de <b>33 días</b>. Súmale la licencia, el reemplazo que no conoce el puesto y, si la carga pasaba los 25 kg, una multa de hasta <b>60 UTM</b>.",
    "Lo peor es que ese riesgo ya está hoy en tu planta, cada vez que alguien mueve a mano bobinas, sacos, tambores o cualquier insumo. Y se puede evitar.",
    "Con un Hovmand tu operador mueve la carga sin levantarla, de manera segura y eficiente.", "Conversemos antes de que pase."],
   "Conversemos", AGENDA, pd="P.D. Cada día que se sigue cargando a mano es un día más de riesgo para tu operación."),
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

# ── Nutrición de 6 meses: un correo por semana (26), una solución distinta de Neisstech cada vez (10-dic, Max) ──
# Borradores para que Max los reescriba desde el flujo: sin cifras ni clientes que no podamos respaldar.
WEB = "https://www.neisstech.com/"
SG = (IMG + "/correo/safetygate-1.jpg", "Safety Gate en un portón")
HV = (CDN + "rmk-equipo-real.jpg?v=1", "El manipulador llevando un rollo en una planta en Chile")
NUT = [
 ("El portón cuesta más que el aviso", "Un golpe en altura detiene la operación", SG, "El portón cuesta más que el aviso.",
  ["Hola Juan,", "Un golpe de grúa horquilla en un portón, un rack o una tubería no solo se repara: también detiene la operación mientras tanto.", "Safety Gate es una barra que cuelga antes del punto crítico. Si el mástil o la carga la toca, suena una alarma y se enciende una baliza: el operador frena antes del golpe."], "Ver cómo funciona", IMG + "/safetygate/"),
 ("Tu mejor operador, con licencia", "3 señales de que tu operación necesita un manipulador", HV, "Tu mejor operador, con licencia.",
  ["Hola Juan,", "Tres cosas que vemos seguido: cargas que se mueven entre dos personas, siempre la misma persona en ese puesto y licencias por espalda.", "Si te pasa alguna, un manipulador hace el esfuerzo por ellos."], "Ver cómo funciona", VIDEO),
 ("La línea que nadie ve", "Cuando la demarcación se borra, el pasillo deja de existir", None, "Una línea que no se ve no se respeta.",
  ["Hola Juan,", "En muchas plantas la demarcación del piso se borra con el tráfico de grúas. Y una línea que no se ve es una línea que nadie respeta.", "Hay alternativas que no se desgastan, como la demarcación proyectada con luz: marca pasillos y zonas de peligro sin pintura."], "Conversemos", WEB),
 ("Grúas y peatones en el mismo pasillo", "El cruce más peligroso de tu planta", None, "El cruce más peligroso de tu planta.",
  ["Hola Juan,", "Donde se cruzan grúas horquilla y personas es donde ocurren los accidentes que nadie quiere contar.", "Ordenar ese tráfico con pasillos separados, cruces marcados y avisos es más simple de lo que parece."], "Revisemos tu planta", WEB),
 ("¿Cuántas veces vas a pintar la misma línea?", "Pintar otra vez no es la solución", None, "Pintar otra vez no es la solución.",
  ["Hola Juan,", "Si el piso de tu bodega se repinta cada pocos meses, el problema casi nunca es la pintura: es la preparación y el producto.", "Un piso bien preparado y con el recubrimiento correcto dura más y no detiene la operación cada vez."], "Conversemos", WEB),
 ("No son solo bobinas", "Sacos, tambores, cajas y piezas: el mismo equipo", HV, "No son solo bobinas.",
  ["Hola Juan,", "Los manipuladores no son solo para bobinas: con el agarre correcto, el mismo equipo mueve sacos, tambores, cajas y piezas.", "La persona guía y el equipo carga."], "Ver cómo funciona", VIDEO),
 ("Lo que se lleva por delante una grúa", "Un golpe en el rack no se ve hasta que es tarde", SG, "Un golpe en el rack no se ve hasta que es tarde.",
  ["Hola Juan,", "Las grúas golpean racks, tuberías y estructuras más seguido de lo que se reporta, y el daño se acumula.", "Un aviso antes del punto crítico hace que el operador frene antes del golpe."], "Ver cómo funciona", IMG + "/safetygate/"),
 ("Señales que nadie lee", "Si nadie la lee, no es señalética", None, "Si nadie la lee, no es señalética.",
  ["Hola Juan,", "Carteles desteñidos, mensajes largos, señales en el lugar equivocado: pasa en casi todas las plantas.", "Una señalética bien pensada se entiende en un segundo y está justo donde se toma la decisión."], "Conversemos", WEB),
 ("El orden que no dura", "Cómo sostener el orden en planta", None, "El orden que no dura no es orden.",
  ["Hola Juan,", "Muchas plantas hacen una jornada de orden y a las semanas todo vuelve a como estaba.", "Con un método, con 5S, layout y demarcación pensados juntos, el orden se sostiene solo."], "Conversemos", WEB),
 ("Tu operador no es grúa", "Lo que cuesta levantar a mano", HV, "Tu operador no es grúa.",
  ["Hola Juan,", "Levantar a mano lo que debería levantar un equipo termina en dolor de espalda, licencias y rotación.", "Un manipulador hace el esfuerzo: la persona solo guía."], "Ver cómo funciona", VIDEO),
 ("Que el peligro se vea antes de llegar", "Zonas de peligro que se ven de lejos", None, "Que el peligro se vea antes de llegar.",
  ["Hola Juan,", "Las zonas de peligro funcionan cuando se ven desde lejos, no cuando ya estás encima.", "Con demarcación y avisos bien puestos, la persona cambia lo que hace antes de entrar."], "Conversemos", WEB),
 ("La grúa más rápida no es la más productiva", "Velocidad y orden en bodega", None, "La grúa más rápida no es la más productiva.",
  ["Hola Juan,", "Correr en bodega ahorra segundos y cuesta caro cuando algo sale mal.", "Rutas claras y reglas simples hacen que el tráfico fluya sin apuro."], "Revisemos tu planta", WEB),
 ("Tu precio especial sigue en pie", "Por haber consultado por los manipuladores", HV, "Tu precio especial sigue en pie.",
  ["Hola Juan,", "Como consultaste por los manipuladores, todavía puedes acceder a un precio especial.", "Lo vemos en una reunión cortita y ahí mismo te queda el valor."], "Quiero mi precio especial", AGENDA),
 ("La alarma que suena antes del golpe", "Avisar antes cuesta menos que reparar", SG, "Avisar antes cuesta menos que reparar.",
  ["Hola Juan,", "Cada golpe en un portón o una estructura tiene un costo que no aparece en ningún presupuesto.", "Un aviso a tiempo cambia la conducta del operador en el punto exacto."], "Ver cómo funciona", IMG + "/safetygate/"),
 ("Una sola persona, sin cargar", "Cómo se mueve la carga con un manipulador", HV, "Una sola persona, sin cargar.",
  ["Hola Juan,", "Donde antes hacían falta dos personas para mover una carga, con un manipulador basta una y sin levantar peso.", "Así el puesto no depende de la fuerza de nadie."], "Ver cómo funciona", VIDEO),
 ("Un piso que no detiene la operación", "Recubrimientos pensados para planta", None, "Un piso que no detiene la operación.",
  ["Hola Juan,", "Cada vez que hay que intervenir el piso, la operación se mueve o se detiene.", "Elegir bien el recubrimiento y el momento de aplicarlo reduce esas detenciones."], "Conversemos", WEB),
 ("Lo que ve una visita en tu planta", "La primera impresión está en el piso y las señales", None, "Lo que ve una visita en tu planta.",
  ["Hola Juan,", "Clientes, auditores y visitas se forman una idea en los primeros minutos, y mucho de eso está en el piso y las señales.", "Una planta ordenada y bien señalizada habla bien de cómo se trabaja."], "Conversemos", WEB),
 ("Los puntos ciegos de tu bodega", "Dónde se cruzan grúas y personas sin verse", None, "Los puntos ciegos de tu bodega.",
  ["Hola Juan,", "Esquinas de rack, salidas de pasillo y portones son los lugares donde nadie ve a nadie.", "Marcarlos y avisar en esos puntos es de lo más efectivo para prevenir."], "Revisemos tu planta", WEB),
 ("Cuánto tiempo se pierde buscando", "Orden y layout para trabajar más simple", None, "Cuánto tiempo se pierde buscando.",
  ["Hola Juan,", "Buscar herramientas, materiales o espacio libre es tiempo que no se ve en ningún indicador.", "Con un layout pensado y todo en su lugar, ese tiempo vuelve a la operación."], "Conversemos", WEB),
 ("Pasillos que no se borran", "Demarcación que dura", None, "Pasillos que no se borran.",
  ["Hola Juan,", "Repintar pasillos cada cierto tiempo es parte de la rutina en muchas plantas.", "Hay formas de demarcar que duran mucho más o que directamente no se gastan."], "Conversemos", WEB),
 ("Cuando falta el operador de siempre", "El puesto que depende de una sola persona", HV, "Cuando falta el operador de siempre.",
  ["Hola Juan,", "Si un puesto solo lo puede hacer una persona porque requiere fuerza, cuando esa persona falta la línea se resiente.", "Con un manipulador, cualquiera del equipo puede hacerlo."], "Ver cómo funciona", VIDEO),
 ("Portones rápidos, golpes caros", "Cómo proteger los portones de alta velocidad", SG, "Portones rápidos, golpes caros.",
  ["Hola Juan,", "Los portones de alta velocidad son de lo más caro de reparar y de lo más golpeado.", "Un aviso antes del portón hace que el operador baje la carga o frene a tiempo."], "Ver cómo funciona", IMG + "/safetygate/"),
 ("El piso dice cómo se trabaja", "Demarcación y piso como herramienta de gestión", None, "El piso dice cómo se trabaja.",
  ["Hola Juan,", "Un piso bien demarcado ordena el tránsito, define zonas y hace visible lo que está fuera de lugar.", "Es una de las herramientas de gestión más simples que existen."], "Conversemos", WEB),
 ("Un cruce, una regla", "Reglas simples para el tráfico interno", None, "Un cruce, una regla.",
  ["Hola Juan,", "Las reglas de tráfico que funcionan en planta son pocas y claras: quién para, quién pasa y dónde.", "Llevarlas al piso con demarcación y señales hace que se cumplan."], "Revisemos tu planta", WEB),
 ("Ver tu planta con otros ojos", "Una revisión de seguridad y orden", None, "Ver tu planta con otros ojos.",
  ["Hola Juan,", "A veces lo que más riesgo tiene es lo que ya nadie ve porque siempre ha estado ahí.", "Si quieres, un ejecutivo revisa contigo los puntos críticos de tu planta."], "Agendar una revisión", AGENDA),
 ("Gracias por leernos", "Te dejamos tranquilo por ahora", None, "Gracias por leernos.",
  ["Hola Juan,", "Estos meses te fuimos contando lo que hacemos en seguridad, orden y manejo de carga.", "Si en algún momento necesitas algo de esto, me escribes y te llamo."], "Escribirle a María", WEB),
]
for i, (asunto, pre, foto, titular, cuerpo, boton, url) in enumerate(NUT, 1):
    out.append(correo(f"nut-s{i:02d}.html", asunto, pre, foto or ("", ""), titular, cuerpo, boton, url))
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
