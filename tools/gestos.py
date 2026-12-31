"""
PROVISIONAL. En combate cada lado mira al otro, y PixelLab todavía no lo trae
todo. Aquí se saca lo que falta de lo que sí hay, sin dibujar a nadie de nuevo:

- El reposo del grupo de espaldas y de perfil: su pose, respirando.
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
