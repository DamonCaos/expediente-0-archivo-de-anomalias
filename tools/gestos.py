"""
PROVISIONAL. En combate cada lado mira al otro, y PixelLab todavía no lo trae
todo. Aquí se saca lo que falta de lo que sí hay, sin dibujar a nadie de nuevo:

- El reposo del grupo: su pose, respirando.
- Su paso por el mapa: su cuerpo, con las piernas de otra animación.
- El Relojero y los tumores vueltos hacia el grupo, que solo vienen mirando al
  sur. El Archivero y el Sello ya traen los suyos y no pasan por aquí.
"""
from math import cos, pi, sin

from PIL import Image, ImageOps

VACIO = (0, 0, 0, 0)


def movida(imagen, dx, dy):
    salida = Image.new('RGBA', imagen.size)
    salida.paste(imagen, (dx, dy))
    return salida


def sacar(imagen, caja):
    """Corta un trozo y lo devuelve suelto, en su sitio. Las cajas incluyen sus cuatro bordes."""
    x0, y0, x1, y1 = caja
    caja = (x0, y0, min(imagen.width, x1 + 1), min(imagen.height, y1 + 1))
    trozo = Image.new('RGBA', imagen.size)
    trozo.paste(imagen.crop(caja), caja[:2])
    imagen.paste(VACIO, caja)
    return trozo


def mezclada(imagen, color, cuanto):
    """Hacia un color, sin tocar lo transparente."""
    capa = Image.blend(imagen, Image.new('RGBA', imagen.size, color), cuanto)
    capa.putalpha(imagen.getchannel('A'))
    return capa


def sin_motas(imagen, minimo):
    """Fuera los píxeles sueltos: todo grupo de menos de `minimo` que no toque a nadie."""
    pixeles, vistos = imagen.load(), set()
    for y in range(imagen.height):
        for x in range(imagen.width):
            if (x, y) in vistos or not pixeles[x, y][3]:
                continue
            grupo, cola = [], [(x, y)]
            vistos.add((x, y))
            while cola:
                a, b = cola.pop()
                grupo.append((a, b))
                for v in ((a + i, b + j) for i in (-1, 0, 1) for j in (-1, 0, 1)):
                    if 0 <= v[0] < imagen.width and 0 <= v[1] < imagen.height and v not in vistos and pixeles[v][3]:
                        vistos.add(v)
                        cola.append(v)
            if len(grupo) < minimo:
                for v in grupo:
                    pixeles[v] = VACIO
    return imagen


# Cuánto retrocede, cuánto se agacha y de qué color se le ve.
BLANCO, ROJO = ((255, 255, 255, 255), 0.75), ((214, 40, 40, 255), 0.45)
DANO = [(3, 0, BLANCO), (6, 2, ROJO), (7, 3, ROJO), (6, 3, None), (5, 3, None), (4, 2, None), (2, 1, None), (1, 0, None), (0, 0, None)]
# Cuánto baja el tronco en cada fotograma del reposo: quien se mece, y quien solo respira.
SE_MECE = [0, 0, 1, 1, 2, 2, 1, 1, 0]
RESPIRA = [0, 0, 0, 1, 1, 1, 1, 0, 0]


def golpeada(imagen, tinte):
    return mezclada(imagen, *tinte) if tinte else imagen


def agachada(imagen, baja, atras=0):
    """El tronco baja sobre las piernas, y todo retrocede. Se dobla a tres quintos de su altura."""
    alto = imagen.getbbox()
    piernas = imagen.copy()
    tronco = sacar(piernas, (0, 0, imagen.width - 1, (alto[1] * 2 + alto[3] * 3) // 5 - 1))
    salida = movida(piernas, -atras, 0)
    salida.alpha_composite(movida(tronco, -atras, baja))
    return salida


def respirando(pose):
    return [agachada(pose, baja) for baja in RESPIRA]


# ---------- Las anomalías, vueltas hacia el grupo ----------

def encarar(imagen, quien):
    """Volteadas alargan la mano hacia la derecha, que es donde está el grupo. El Relojero no: su hora se leería al revés."""
    return imagen if quien == 'relojero' else ImageOps.mirror(imagen)


# De tres cuartos, y hacia el lado que `encarar` deja mirando al grupo.
def rumbo_encarado(quien):
    return 'south-east' if quien == 'relojero' else 'south-west'


# La cara del Relojero en su pose original: el eje, y lo que ocupa su aguja larga.
EJE, AGUJA, ESFERA = (27, 11), 3, (242, 249, 243, 255)


def con_agujas(pose):
    """Su reposo: la aguja larga da una vuelta. Es lo que avisa del rebobinado."""
    limpia = pose.copy()
    for k in range(1, AGUJA + 1):
        limpia.putpixel((EJE[0], EJE[1] - k), ESFERA)
    vueltas = []
    for paso in range(9):
        imagen, giro = limpia.copy(), 2 * pi * paso / 9
        for k in range(1, AGUJA + 1):
            imagen.putpixel((EJE[0] + round(k * sin(giro)), EJE[1] - round(k * cos(giro))), (0, 0, 0, 255))
        vueltas.append(imagen)
    return vueltas


def combatir_encarada(pose, reposo, de_frente):
    """
    Los gestos de una anomalía de tres cuartos. Ataque, especial y caída son
    los suyos, que con el lado bien puesto van hacia el grupo; el reposo y el
    golpe que encaja salen de la pose. `de_frente`: sus tiras, ya volteadas.
    """
    gestos = {gesto: [pose, *fotogramas[1:]] for gesto, fotogramas in de_frente.items() if gesto not in ('idle', 'dano')}
    gestos['ataque'][-1] = pose
    gestos['idle'] = [agachada(imagen, baja) for imagen, baja in zip(reposo, SE_MECE)]
    gestos['dano'] = [golpeada(agachada(pose, baja, atras), tinte) for atras, baja, tinte in DANO]
    return gestos


# ---------- El paso del grupo ----------
# El dibujo con el que pelean y andan trae sus ocho poses, pero no la animación de caminar. La del
# dibujo anterior de Fluxor tiene la misma postura y la misma altura: de ahí salen las piernas de los
# tres, y cada cual les pone sus colores. Todo, sobre el original de 48 de lado.

# Entre qué columnas están las piernas mientras les cuelgan delante las manos y el arma, y desde qué fila ya no cuelga nada.
PIERNAS = {
    'south': (13, 35, 39), 'south-east': (14, 35, 39), 'east': (16, 30, 37), 'north-east': (14, 33, 39),
    'north': (13, 35, 39), 'north-west': (14, 33, 39), 'west': (17, 32, 37), 'south-west': (14, 34, 39),
}
TELA_EN_SOMBRA = (30, 44, 56)
# De cada uno: desde qué fila y entre qué columnas se cambian sus piernas (al lado llevan el maletín o
# el bastón), cuánto se estrecha el paso, y de qué color es el calzado y lo demás a plena luz.
ANDARES = {
    'fluxor': {'desde': 34, 'entre': (0, 47), 'ancho': 0.85, 'calzado': (122, 78, 56), 'tela': None},
    'pristel': {'desde': 41, 'entre': (15, 29), 'ancho': 0.65, 'calzado': (104, 70, 66), 'tela': (84, 56, 54)},
    'crawly': {'desde': 42, 'entre': (16, 30), 'ancho': 0.75, 'calzado': (68, 72, 90), 'tela': (58, 60, 76)},
}


def sin_piernas(pose, quien):
    desde, (a, b) = ANDARES[quien]['desde'], ANDARES[quien]['entre']
    cuerpo = pose.copy()
    cuerpo.paste(VACIO, (a, desde, b + 1, pose.height))
    return cuerpo


def solo_piernas(paso, rumbo, quien):
    """Las de un fotograma, sin arma ni manos. Empiezan algo más arriba: el cuerpo va encima y tapa el corte."""
    suyo, (a, b, libre) = ANDARES[quien], PIERNAS[rumbo]
    salida, original = Image.new('RGBA', paso.size), paso.load()
    for y in range(suyo['desde'] - 2, paso.height):
        for x in range(paso.width):
            *color, alfa = original[x, y]
            if not alfa or (y < libre and not a <= x <= b):
                continue
            if min(color) > 105 or color[0] > 190:
                # El arma o una mano, que tapan la pierna.
                if not a <= x <= b:
                    continue
                color = TELA_EN_SOMBRA
            claro = (color[0] * 3 + color[1] * 6 + color[2]) / 10
            tono = suyo['calzado'] if color[0] > color[1] + 12 else suyo['tela']
            if tono and claro > 12:
                color = [min(t, round(t * (0.35 + claro / 110))) for t in tono]
            salida.putpixel((x, y), (*color, 255))
    return sin_motas(salida, 12)
