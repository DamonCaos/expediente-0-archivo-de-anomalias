"""
Lo que se mueve en la intro: de los dibujos de assets-source/…/movimiento-v03 a
las hojas de poses del juego. Lo llama intro.py; suelto no hace nada.

Cada toma sale en una sola hoja, todas las poses del mismo tamaño y seguidas, para
que el punto de apoyo no baile de una a otra. Lo que Muse no dibujó se hace con
trozos de lo que ya había: se recorta, se gira sobre su articulación y se vuelve a
poner en la rejilla, sin colores nuevos. Medidas y nombres, los de TOMAS en
src/interfaz/intro.ts.
"""
import math

from PIL import Image, ImageChops, ImageDraw

from sprites import al_triple, encoger


def hoja(ancho, alto, color=(0, 0, 0, 0)):
    return Image.new('RGBA', (ancho, alto), color)


def poligono(tamano, puntos):
    mascara = Image.new('L', tamano, 0)
    ImageDraw.Draw(mascara).polygon(puntos, fill=255)
    return mascara


def recortar(imagen, mascara):
    salida = imagen.copy()
    salida.putalpha(ImageChops.multiply(imagen.getchannel('A'), mascara))
    return salida


def pegar(sobre, pieza, x, y):
    """Como alpha_composite, pero la pieza se puede salir por cualquier lado."""
    caja = (max(0, -x), max(0, -y), min(pieza.width, sobre.width - x), min(pieza.height, sobre.height - y))
    if caja[0] < caja[2] and caja[1] < caja[3]:
        sobre.alpha_composite(pieza.crop(caja), (max(0, x), max(0, y)))


def en_lienzo(pieza, ancho, alto, x=0, y=0):
    lienzo = hoja(ancho, alto)
    pegar(lienzo, pieza, x, y)
    return lienzo


def girada(pieza, grados, eje):
    """Girada sobre `eje`, como las agujas del reloj, y otra vez en la rejilla: píxeles enteros, no rombos."""
    if not grados:
        return pieza.copy()
    # Solo el trozo en el que hay algo, antes o después de girar.
    x0, y0, x1, y1 = pieza.getbbox()
    vueltas = [giro_de(p, grados, eje) for p in ((x0, y0), (x1, y0), (x0, y1), (x1, y1))] + [(x0, y0), (x1, y1)]
    ox, oy = min(x for x, _ in vueltas) - 3, min(y for _, y in vueltas) - 3
    trozo = en_lienzo(pieza, max(x for x, _ in vueltas) + 4 - ox, max(y for _, y in vueltas) + 4 - oy, -ox, -oy)
    grande = al_triple(trozo).rotate(-grados, Image.NEAREST, center=((eje[0] - ox) * 3 + 1.5, (eje[1] - oy) * 3 + 1.5))
    return en_lienzo(encoger(grande, 1 / 3), *pieza.size, ox, oy)


def giro_de(punto, grados, eje):
    """Dónde va a parar un punto al girar así su pieza."""
    a, x, y = math.radians(grados), punto[0] - eje[0], punto[1] - eje[1]
    return round(eje[0] + x * math.cos(a) - y * math.sin(a)), round(eje[1] + x * math.sin(a) + y * math.cos(a))


def sin(imagen, es, caja=None):
    """Fuera los píxeles que cumplan `es(r, g, b)`, en toda la imagen o en una caja."""
    salida = imagen.copy()
    px = salida.load()
    x0, y0, x1, y1 = caja or (0, 0, salida.width, salida.height)
    for y in range(y0, y1):
        for x in range(x0, x1):
            if px[x, y][3] and es(*px[x, y][:3]):
                px[x, y] = (0, 0, 0, 0)
    return salida


def solo(imagen, es, caja=None):
    return sin(imagen, lambda *c: not es(*c), caja)


def con_paleta(imagen):
    """Con 256 colores o menos, los mismos píxeles en menos sitio."""
    colores = imagen.getcolors(256)
    if not colores:
        return imagen
    lista = sorted(color for _, color in colores)
    indice = {color: n for n, color in enumerate(lista)}
    salida = Image.new('P', imagen.size)
    salida.putpalette([v for color in lista for v in color], 'RGBA')
    salida.putdata([indice[color] for color in imagen.getdata()])
    assert salida.convert('RGBA').tobytes() == imagen.tobytes()
    return salida


def tira(poses, ancho_maximo=2048):
    """Las poses de una toma, en filas: la 0, arriba a la izquierda."""
    ancho, alto = poses[0].size
    assert all(p.size == (ancho, alto) for p in poses), [p.size for p in poses]
    columnas = min(len(poses), ancho_maximo // ancho)
    filas = -(-len(poses) // columnas)
    salida = hoja(ancho * columnas, alto * filas)
    for n, pose in enumerate(poses):
        # Lo transparente, sin color debajo: pesa menos y da igual.
        limpia = hoja(ancho, alto)
        limpia.paste(pose, (0, 0), pose.getchannel('A').point(lambda a: 255 if a else 0))
        salida.paste(limpia, (n % columnas * ancho, n // columnas * alto))
    return salida


class Tomas:
    """Los dibujos de movimiento-v03, por toma y número."""

    def __init__(self, carpeta):
        self.carpeta = carpeta

    def pose(self, toma, n):
        return Image.open(self.carpeta / 'seleccion' / toma / f'frame_{n:03}.png').convert('RGBA')

    def poses(self, toma, *cuales):
        return [self.pose(toma, n) for n in cuales]


# ---------- 1. La consulta ----------

def es_agua(r, g, b):
    return b > 200 and g > 200 and r < 205 and b - r > 30


def vecino(tomas):
    """El del segundo B. El agua sale de la maceta al volcarla, no antes, y se acaba de caer."""
    salida = tomas.poses('01B', *range(9))
    for n in (2, 3, 4, 5):  # Goteaba del calzoncillo.
        px = salida[n].load()
        for y in range(40, 46):
            for x in range(28, 40):
                if px[x, y][3] and es_agua(*px[x, y][:3]):
                    px[x, y] = px[x - 1, y] if not es_agua(*px[x - 1, y][:3]) else px[x - 2, y]
        salida[n] = sin(salida[n], es_agua, (28, 46, 48, 64))
    volcada = salida[8]
    for desde in (43, 49):  # El final del chorro, y el charco.
        salida.append(sin(volcada, es_agua, (40, 36, 56, desde)))
    return salida


def gato(tomas):
    """Sin la 003, que traía una raya."""
    return tomas.poses('01C', 0, 1, 2, 4, 5, 6, 7, 8)


def calcetin(tomas, pinza):
    """La pinza, quieta, y debajo la tela. Nada del espejo que traía cada dibujo."""
    salida = []
    for n in range(9):
        tela = tomas.pose('01D', n).crop((0, 35, 40, 91))
        def es_tela(r, g, b):
            return r > 170 and g > 180 and b > 160 and r >= b or r > b + 18 and r > 90 and not (r > 230 and g > 180)
        px = tela.load()
        fuera = [(x, y) for y in range(tela.height) for x in range(tela.width)
                 if px[x, y][3] and (y < 14 or not es_tela(*px[x, y][:3]))]
        for punto in fuera:
            px[punto] = (0, 0, 0, 0)
        # El puño es de canalé y las rayas eran huecos: delante de unos dientes, se perdía.
        for y in range(14, 34):
            fila = [x for x in range(tela.width) if px[x, y][3]]
            if sum(px[x, y][0] > px[x, y][1] + 60 for x in fila) > 3:
                break
            for x in range(min(fila, default=0), max(fila, default=0)):
                if not px[x, y][3]:
                    px[x, y] = (150, 166, 160, 255)
        tela.alpha_composite(pinza)
        salida.append(tela)
    return salida


MUNECA = (134, 134)  # En el lienzo del instrumental, que tiene 30 de margen para que quepa girado.
GIROS_MUNECA = (26, 20, 13, 6, 0)


def instrumental(mano, montura, reflejo, centro):
    """
    La mano con su espejo, girando desde la muñeca. El reflejo va aparte: está dentro
    del aro, pero no gira con él, que lo de enfrente sigue de pie.
    """
    salida = []
    for grados in GIROS_MUNECA:
        pose = girada(en_lienzo(montura, 160, 160, 30, 30), grados, MUNECA)
        x, y = giro_de((centro[0] + 30, centro[1] + 30), grados, MUNECA)
        pegar(pose, reflejo, x - reflejo.width // 2, y - reflejo.height // 2)
        pose.alpha_composite(girada(en_lienzo(mano, 160, 160, 86, 64), grados, MUNECA))
        salida.append(pose)
    return salida


CORTE_BOCA = 75  # La fila por la que se parte: ahí solo hay hueco y los labios van rectos.
MAS_BOCA = 8


def mandibula(abierta):
    """Lo de abajo, con unas filas de hueco de más por arriba: al bajar, no se ve la costura."""
    salida = hoja(abierta.width, abierta.height - CORTE_BOCA + MAS_BOCA)
    fila = abierta.crop((0, CORTE_BOCA, abierta.width, CORTE_BOCA + 1))
    for y in range(MAS_BOCA):
        salida.paste(fila, (0, y))
    salida.paste(abierta.crop((0, CORTE_BOCA, abierta.width, abierta.height)), (0, MAS_BOCA))
    return salida


def casi_cerrada(abierta):
    """A medio cerrar: la misma boca, sin casi todo el hueco."""
    salida = hoja(abierta.width, abierta.height)
    salida.paste(abierta.crop((0, 0, abierta.width, 50)), (0, 21))
    salida.paste(abierta.crop((0, 91, abierta.width, abierta.height)), (0, 71))
    # Las comisuras, redondas otra vez.
    fuera = Image.new('L', salida.size, 0)
    ImageDraw.Draw(fuera).rounded_rectangle((3, 30, 184, 128), radius=49, fill=255)
    return recortar(salida, fuera)


# ---------- 2. El mirador ----------

LIENZO_EL = (134, 112)
CODO = (12, 104)


def turista(lamina):
    """
    Él, de espaldas: el antebrazo con la cámara, aparte de la cabeza y del cuerpo.
    Poses: esperando, subiéndola, apuntando, el dedo en el botón, bajándola, y mirando la pantalla, dos.
    """
    x0, y0 = 226, 80
    antebrazo = recortar(lamina, poligono(lamina.size, [
        (226, 192), (229, 181), (231, 172), (235, 157), (240, 148), (241, 128), (243, 117), (249, 113), (261, 112), (279, 113), (279, 139),
        (268, 141), (265, 146), (254, 148), (254, 158), (251, 168), (247, 178), (244, 192)]))
    cabeza = recortar(lamina, poligono(lamina.size, [
        (272, 88), (290, 85), (312, 85), (322, 90), (329, 98), (334, 110), (333, 122), (326, 135), (320, 150), (284, 152), (280, 141),
        (277, 135), (279, 119), (271, 114), (271, 104), (275, 95)]))
    cuerpo = recortar(lamina, poligono(lamina.size, [
        (232, 192), (237, 181), (250, 178), (268, 168), (284, 160), (291, 154), (286, 148), (300, 143), (318, 143), (326, 149), (344, 156), (344, 192)]))
    nuca = lamina.getpixel((305, 130))
    salida = []
    for baja, mira, pantalla in ((15, -5, 0), (7, -2, 0), (0, 0, 0), (1, 0, 0), (7, 3, 1), (14, 7, 1), (14, 9, 1)):
        pose = hoja(*LIENZO_EL)
        pegar(pose, cuerpo, -x0, -y0)
        d = ImageDraw.Draw(pose)
        d.polygon([(290 - x0, 142 - y0), (318 - x0, 142 - y0), (322 - x0, 152 - y0), (290 - x0, 153 - y0)], fill=nuca)
        giro = girada(en_lienzo(cabeza, *LIENZO_EL, -x0, -y0), -mira, (304 - x0, 146 - y0))
        pose.alpha_composite(giro)
        brazo = en_lienzo(antebrazo, *LIENZO_EL, -x0, -y0)
        if pantalla:  # Ya hay foto: la pantallita alumbra.
            px = brazo.load()
            for y in range(122 - y0, 131 - y0):
                for x in range(259 - x0, 276 - x0):
                    luz = sum(px[x, y][:3]) / 765
                    px[x, y] = (round(120 + luz * 110), round(140 + luz * 105), round(170 + luz * 80), 255)
        pegar(pose, brazo, -baja // 5, baja)
        salida.append(pose)
    return salida


LIENZO_ELLA = (84, 82)


def turista_ella(lamina):
    """Ella, de espaldas. Se le va la cabeza hacia la pantalla de él; el brazo se queda donde estaba."""
    x0, y0 = 84, 110
    cuerpo = recortar(lamina, poligono(lamina.size, [(88, 192), (89, 175), (96, 169), (101, 168), (140, 168), (146, 170), (160, 178), (161, 192)]))
    cabeza = recortar(lamina, poligono(lamina.size, [(101, 172), (101, 150), (104, 130), (108, 121), (118, 117), (130, 118), (138, 124), (141, 133), (141, 172)]))
    brazo = recortar(lamina, poligono(lamina.size, [(141, 133), (147, 132), (151, 138), (152, 148), (157, 160), (161, 178), (162, 192), (144, 192), (145, 170), (142, 150)]))
    salida = []
    for grados, x in ((0, 0), (4, 1), (8, 3)):
        pose = en_lienzo(cuerpo, *LIENZO_ELLA, -x0, -y0)
        pose.alpha_composite(girada(en_lienzo(cabeza, *LIENZO_ELLA, x - x0, -y0), grados, (121 - x0, 172 - y0)))
        pegar(pose, brazo, -x0, -y0)
        salida.append(pose)
    return salida


ABRE_PARPADO = (0, 0.27, 0.31, 0.35, 0.4, 0.47, 0.55, 0.63, 0.71, 0.79)


def parpados():
    """
    Tan ancho como el horizonte, con sus pestañas. Sube primero por el medio; las comisuras,
    detrás. El ojo de debajo no se mueve: lo único que cambia es la orilla.
    """
    piel, pliegue, borde = (26, 22, 44), (40, 34, 62), (12, 10, 24)
    salida = []
    for abierto in ABRE_PARPADO:
        c = hoja(344, 124)
        d = ImageDraw.Draw(c)
        def orilla(x, baja=0):
            lejos = abs(x - 172) / 172
            p = min(1, max(0, abierto * 1.7 - 0.7 * lejos ** 2))
            p = p * p * (3 - 2 * p)
            return round((98 - lejos ** 2 * 34) * (1 - p) - 30 * p) + baja
        for x in range(344):
            if orilla(x) < 0:
                continue
            d.line((x, 0, x, orilla(x)), fill=(*piel, 255))
            d.line((x, max(0, orilla(x, -5)), x, orilla(x)), fill=(*borde, 255))
            for sube in (22, 23, 46, 78):
                y = orilla(x, -sube - (x - 172) ** 2 // 2400)
                if y > 0:
                    c.putpixel((x, y), (*pliegue, 255))
        for x in range(8, 344, 9):
            y, lejos = orilla(x), (x - 172) / 172
            if y > -20:
                for w in range(3):
                    d.line((x + w, y - 1, x + lejos * 22 + 1, y + 24 - abs(lejos) * 6), fill=(*borde, 255))
        salida.append(c)
    return salida


# ---------- 4. La vitrina ----------

ANILLO = (70, 84)  # Dónde cae la muñeca en el lienzo de la mano del anillo.
LIENZO_ANILLO = (150, 100)


def mano_anillo(tomas, tarjeta, correa_suelta):
    """
    La mano de la vitrina: ficha, llama al vigilante y, al final, echa una mano.
    Devuelve las poses y, por su nombre, en qué números ha quedado cada gesto.
    """
    dibujo = {n: tomas.pose('04A', n) for n in range(7)}

    def puesta(n, grados, entre=None, donde=(0, 0)):
        """`entre` se queda por delante de la palma y por detrás de los dedos."""
        mano = dibujo[n]
        pieza = en_lienzo(mano, *LIENZO_ANILLO, ANILLO[0] - 28, ANILLO[1] - 71)
        if entre:
            pegar(pieza, entre, ANILLO[0] - 28 + donde[0], ANILLO[1] - 71 + donde[1])
            if n in DEDOS:
                pegar(pieza, recortar(mano, poligono(mano.size, DEDOS[n])), ANILLO[0] - 28, ANILLO[1] - 71)
        return girada(pieza, grados, ANILLO)

    # El pulgar y la punta de los dedos: lo que cierra sobre lo que se coge.
    DEDOS = {
        1: [(39, 52), (35, 42), (38, 34), (44, 28), (50, 32), (44, 48)],
        2: [(30, 20), (40, 20), (42, 30), (41, 41), (36, 41), (33, 31)],
        3: [(30, 18), (40, 18), (42, 30), (41, 41), (35, 42), (32, 31)],
        4: [(30, 18), (40, 18), (42, 30), (41, 41), (35, 42), (32, 31)],
    }
    ladeada = en_lienzo(tarjeta, 18, 18, 5, 2)
    ladeada = girada(ladeada, -28, (9, 9))
    ficha = [puesta(0, 0, ladeada, (34, 31)), puesta(1, 2, ladeada, (37, 35)), puesta(2, 6, ladeada, (33, 34)), puesta(3, 13, ladeada, (33, 35)),
             puesta(3, 21, ladeada, (33, 35)), puesta(4, 24, ladeada, (33, 35)), puesta(4, 24), puesta(5, 16), puesta(5, 7), puesta(6, 0)]
    llama = [puesta(6, g) for g in (-10, -5, 5, 10)]
    ayuda = [puesta(6, 14), puesta(1, 28), puesta(1, 40), puesta(2, 45), puesta(3, 45)]
    # Con el reloj cogido por la correa: cuelga, y los dedos tapan el cabo.
    lleva = []
    for n, (grados, reloj) in enumerate(((40, correa_suelta[0]), (26, correa_suelta[1]), (16, correa_suelta[0]), (14, correa_suelta[2]))):
        pose = puesta(3, grados)
        x, y = giro_de((ANILLO[0] + 8, ANILLO[1] - 42), grados, ANILLO)
        pegar(pose, reloj, x - reloj.width // 2, y - 3)
        delante = en_lienzo(recortar(dibujo[3], poligono(dibujo[3].size, DEDOS[3])), *LIENZO_ANILLO, ANILLO[0] - 28, ANILLO[1] - 71)
        pose.alpha_composite(girada(delante, grados, ANILLO))
        lleva.append(pose)
    return ficha + llama + ayuda + lleva


CORREA, CANTO = (24, 26, 34, 255), (10, 10, 16, 255)


def correas(esfera):
    """El reloj, suelto de la muñeca: una correa arriba, por donde se coge, y la otra colgando. A plomo, y a cada lado."""
    salida = []
    for lado in (0, -1, 1):
        r = hoja(25, 36)
        d = ImageDraw.Draw(r)
        d.line((12, 2, 12 + lado * 2, 12), fill=CORREA, width=4)
        d.line((12 + lado * 3, 20, 12 + lado * 5, 31), fill=CORREA, width=4)
        d.point([(12 + lado * 4, 25), (12 + lado * 5, 28)], fill=(74, 78, 92, 255))
        r.alpha_composite(esfera, (5 + lado * 2, 9))
        salida.append(r)
    return salida


PIE_RELOJ = (44, 66)  # El antebrazo, en el lienzo de la mano del reloj.


def mano_reloj(mano, esfera):
    """
    La del vigilante. Con el reloj puesto: quieta y a tirones. Con la correa tirante:
    la otra la tiene cogida por la punta. Y libre.
    """
    def puesta(grados, correa):
        pieza = en_lienzo(mano, 90, 76, PIE_RELOJ[0] - 27, PIE_RELOJ[1] - 57)
        x, y = PIE_RELOJ[0] - 27 + 19, PIE_RELOJ[1] - 57 + 36
        d = ImageDraw.Draw(pieza)
        if correa == 'puesta':
            d.line((x - 3, y + 8, x + 15, y + 3), fill=CORREA, width=4)
        elif correa == 'tirante':  # Sale de la hebilla y se estira hacia quien tira; por el otro lado, ya no aprieta.
            d.line((x - 14, y + 11, x + 3, y + 7), fill=CANTO, width=4)
            d.line((x - 13, y + 11, x + 3, y + 7), fill=CORREA, width=2)
            d.line((x + 10, y + 4, x + 15, y + 1), fill=CORREA, width=4)
        if correa:
            pieza.alpha_composite(esfera, (x - 1 - (correa == 'tirante') * 2, y))
        return girada(pieza, grados, PIE_RELOJ)
    return ([puesta(g, 'puesta') for g in (-12, -6, 0, 6, 12)] + [puesta(g, 'tirante') for g in (4, 8)]
            + [puesta(g, None) for g in (-10, -4, 2)])


def vigilante(tomas, quieto):
    """
    El saludo, desde el brazo caído. Lo que falta hasta la primera pose se hace con su propio
    brazo, girado en el hombro y en el codo: el reloj va siempre en la misma muñeca.
    """
    margen = 30
    def busto(toma, n, dx=0, dy=0):
        entera = tomas.pose(toma, n)
        return en_lienzo(entera, 164 + margen, 140, margen - 28 - dx, -28 - dy)
    primera = busto('04B', 0)
    m = margen
    brazo = poligono(primera.size, [(m, 20), (m + 42, 20), (m + 42, 72), (m + 58, 68), (m + 69, 61), (m + 71, 72), (m + 70, 97), (m + 46, 102), (m, 104)])
    cuerpo = recortar(primera, ImageChops.invert(brazo))
    alto = recortar(primera, poligono(primera.size, [(m + 36, 76), (m + 58, 68), (m + 69, 61), (m + 78, 62), (m + 78, 96), (m + 46, 102), (m + 32, 101), (m + 30, 88)]))
    bajo = recortar(primera, poligono(primera.size, [(m, 20), (m + 42, 20), (m + 42, 74), (m + 50, 82), (m + 48, 99), (m + 36, 102), (m + 20, 97)]))
    hombro, codo = (m + 74, 78), (m + 36, 90)
    salida = []
    for gira_alto, gira_bajo in ((-44, -146), (-28, -96), (-10, -40)):
        x, y = giro_de(codo, gira_alto, hombro)
        pose = hoja(*primera.size)
        pose.alpha_composite(girada(alto, gira_alto, hombro))
        pegar(pose, girada(bajo, gira_bajo, codo), x - codo[0], y - codo[1])
        pose.alpha_composite(cuerpo)
        salida.append(pose)
    salida += [busto('04B', n) for n in range(9)]
    # La gorra, en su sitio: la primera pose de la manga venía dos píxeles corrida.
    referencia = busto('04B', 8)
    def encaje(n):
        return min(((dx, dy) for dx in range(-4, 5) for dy in range(-4, 5)), key=lambda c: (distancia(referencia, busto('04C', n, *c)), abs(c[0]) + abs(c[1])))
    def distancia(a, b):
        caja = (margen + 66, 2, margen + 122, 60)
        return sum(ImageChops.difference(a.crop(caja).convert('RGB'), b.crop(caja).convert('RGB')).convert('L').getdata())
    manga = []
    for n in range(4, 9):
        corrida = encaje(n)
        manga.append(busto('04C', n, *corrida))
    return [en_lienzo(quieto, 164 + margen, 140, margen), *salida, *manga]


# ---------- 5. La familia ----------

ROJO, CRUDO = (206, 50, 46, 255), (238, 234, 224, 255)


def precinto_por(d, puntos, ancho=5):
    """Cinta de precinto por donde digan los puntos: blanca y roja, cinco píxeles de cada."""
    fino = []
    for (ax, ay), (bx, by) in zip(puntos, puntos[1:]):
        pasos = max(1, math.ceil(math.dist((ax, ay), (bx, by)) * 2))
        fino += [(ax + (bx - ax) * n / pasos, ay + (by - ay) * n / pasos) for n in range(pasos)]
    fino.append(puntos[-1])
    llevo = 0
    for a, b in zip(fino, fino[1:]):
        largo = math.dist(a, b)
        if not largo:
            continue
        px, py = -(b[1] - a[1]) / largo * ancho / 2, (b[0] - a[0]) / largo * ancho / 2
        d.polygon([(a[0] + px, a[1] + py), (b[0] + px, b[1] + py), (b[0] - px, b[1] - py), (a[0] - px, a[1] - py)],
                  fill=ROJO if int(llevo // 5) % 2 else CRUDO)
        llevo += largo


LIENZO_FAMILIA = (52, 61)


def familia(tomas):
    """
    La bajada. Las dos primeras poses pisan un píxel más abajo que el resto: se corrige aquí.
    Entre la de rodillas y la de incorporarse, la mano de la madre llega hasta la de su hija.
    """
    salida = [en_lienzo(tomas.pose('05B', n), *LIENZO_FAMILIA, 0, int(n > 1)) for n in range(9)]
    rodillas = salida[6]
    manga = rodillas.getpixel((24, 43))
    mano = rodillas.crop((28, 38, 33, 44))
    alcanza = []
    for x in (33, 38):
        pose = rodillas.copy()
        d = ImageDraw.Draw(pose)
        d.polygon([(26, 41), (x, 40), (x, 44), (27, 46)], fill=manga, outline=(12, 12, 20, 255))
        pose.alpha_composite(mano, (x, 39))
        alcanza.append(pose)
    return salida[:7] + alcanza + salida[7:]


# Dónde tiene la niña el puño de la cinta en cada pose de arriba, en el lienzo de la familia.
PUNOS = [(31, 12), (37, 15), (42, 25), (45, 34), (41, 43), (41, 43), (41, 43), (41, 43), (41, 43)]
MARCO = (218, 39)  # El otro cabo, pegado al portal. En el plano.
CABO_EN = (172, 34)  # Y la esquina del lienzo de la cinta.
LIENZO_CABO = (52, 68)
LARGO_CABO = 57


def cabo():
    """La cinta que lleva la niña, siempre igual de larga: cuelga del marco y de su puño; y, al soltarla, cae."""
    fijo = (MARCO[0] - CABO_EN[0], MARCO[1] - CABO_EN[1])
    nudos = 15
    def colgada(a, b):
        """Entre dos puntos, con lo que sobra haciendo panza."""
        poco, mucho = 0, 80
        for _ in range(40):
            panza = (poco + mucho) / 2
            puntos = [(a[0] + (b[0] - a[0]) * n / (nudos - 1), a[1] + (b[1] - a[1]) * n / (nudos - 1) + 4 * panza * (n / (nudos - 1)) * (1 - n / (nudos - 1)))
                      for n in range(nudos)]
            if sum(map(math.dist, puntos, puntos[1:])) < LARGO_CABO:
                poco = panza
            else:
                mucho = panza
        return puntos
    def dibuja(puntos):
        pose = hoja(*LIENZO_CABO)
        precinto_por(ImageDraw.Draw(pose), puntos, 4)
        return pose
    formas = [colgada(fijo, (154 + x - CABO_EN[0], 45 + y - CABO_EN[1])) for x, y in PUNOS[:5]]
    salida = [dibuja(f) for f in formas]
    # Suelta: cada nudo tira del siguiente, y el aire la frena.
    fina = [(a[0] + (b[0] - a[0]) * k / 40, a[1] + (b[1] - a[1]) * k / 40) for a, b in zip(formas[-1], formas[-1][1:]) for k in range(40)]
    tramo, ahora, llevo = LARGO_CABO / (nudos - 1), [list(fina[0])], 0
    for a, b in zip(fina, fina[1:]):
        llevo += math.dist(a, b)
        if llevo >= tramo * len(ahora) and len(ahora) < nudos:
            ahora.append(list(b))
    while len(ahora) < nudos:
        ahora.append(list(fina[-1]))
    antes = [list(p) for p in ahora]
    for paso in range(1, 97):
        for n in range(1, nudos):
            x, y = ahora[n]
            ahora[n] = [x + (x - antes[n][0]) * 0.965, y + (y - antes[n][1]) * 0.965 + 420 / 120 ** 2]
            antes[n] = [x, y]
        for _ in range(30):
            for n in range(nudos - 1):
                (ax, ay), (bx, by) = ahora[n], ahora[n + 1]
                largo = math.dist((ax, ay), (bx, by)) or 1
                tira = (largo - tramo) / largo / (1 if n == 0 else 2)
                if n:
                    ahora[n] = [ax + (bx - ax) * tira, ay + (by - ay) * tira]
                ahora[n + 1] = [bx - (bx - ax) * tira, by - (by - ay) * tira]
        if paso in (6, 12, 19, 27, 36, 48, 62, 78, 96):
            salida.append(dibuja(ahora))
    salida.append(dibuja([fijo, (fijo[0] - 1, fijo[1] + LARGO_CABO)]))
    return salida


LIENZO_EMPLEADO = (64, 52)


def empleado(quieto):
    """
    De espaldas. Poses: quieto; que se junten, dos; subiendo la cámara, encuadrando y el
    disparo; y el respingo de cuando cortan la cinta. Los brazos son los suyos, girados.
    """
    dx, dy = 8, 4
    lienzo = en_lienzo(quieto, *LIENZO_EMPLEADO, dx, dy)
    izq = poligono(lienzo.size, [(dx + 9, dy + 17), (dx + 13, dy + 14), (dx + 15, dy + 16), (dx + 15, dy + 39), (dx + 9, dy + 39)])
    der = poligono(lienzo.size, [(dx + 35, dy + 17), (dx + 31, dy + 14), (dx + 29, dy + 17), (dx + 29, dy + 39), (dx + 36, dy + 39)])
    brazo_izq, brazo_der = recortar(lienzo, izq), recortar(lienzo, der)
    tronco = recortar(lienzo, ImageChops.invert(ImageChops.lighter(izq, der)))
    hombro_izq, hombro_der = (dx + 14, dy + 18), (dx + 30, dy + 18)
    def brazo(pieza, hombro, alto, bajo):
        """Hombro y codo: lo de abajo gira además sobre el final de lo de arriba."""
        codo = (hombro[0] + (-1 if hombro == hombro_izq else 2), dy + 27)
        arriba = recortar(pieza, poligono(pieza.size, [(0, 0), (pieza.width, 0), (pieza.width, codo[1]), (0, codo[1])]))
        abajo = recortar(pieza, poligono(pieza.size, [(0, codo[1] - 1), (pieza.width, codo[1] - 1), (pieza.width, pieza.height), (0, pieza.height)]))
        entero = girada(abajo, bajo, codo)
        entero.alpha_composite(arriba)
        return girada(entero, alto, hombro)
    def pose(a_izq=(0, 0), a_der=(0, 0), camara=None, sube=0):
        p = hoja(*lienzo.size)
        if camara is not None:
            x, y = dx + 15, dy + 6 + camara
            d = ImageDraw.Draw(p)
            d.rectangle((x, y, x + 17, y + 8), fill=(20, 20, 28, 255), outline=(8, 8, 14, 255))
            d.line((x + 1, y + 1, x + 16, y + 1), fill=(70, 74, 88, 255))
            d.rectangle((x + 13, y - 3, x + 17, y), fill=(206, 214, 224, 255), outline=(8, 8, 14, 255))
        detras = camara is not None
        brazos = hoja(*lienzo.size)
        brazos.alpha_composite(brazo(brazo_izq, hombro_izq, *a_izq))
        brazos.alpha_composite(brazo(brazo_der, hombro_der, *a_der))
        for pieza in ((brazos, tronco) if detras else (tronco, brazos)):
            p.alpha_composite(pieza)
        return en_lienzo(p, *lienzo.size, 0, -sube)
    return [
        pose(), pose(a_der=(-62, -10)), pose(a_der=(-46, -60)),
        pose((26, 128), (-26, -128)), pose((40, 172), (-40, -172), 0), pose((40, 176), (-40, -176), 1),
        pose((58, 10), (-58, -10), sube=2), pose((26, 16), (-26, -16)),
    ]


# ---------- 6. El rescate ----------

def sueltas(tomas):
    """
    Las dos, ya de pie, cada una en su lienzo: juntas son la última pose de la bajada.
    De cada una: quieta, un pie, el otro; y los dos pasos, ya dentro del portal, a oscuras.
    """
    juntas = en_lienzo(tomas.pose('05B', 8), *LIENZO_FAMILIA, 0, 1)
    de_ella = poligono(juntas.size, [(0, 0), (29, 0), (29, 34), (31, 34), (31, 39), (29, 39), (28, 60), (0, 60)])
    madre = recortar(juntas, de_ella)
    hija = recortar(juntas, ImageChops.invert(de_ella))
    def andando(quien, pies, altura):
        poses = [quien, *pasos(quien, pies, altura, 61)]
        return poses + [a_oscuras(p, 0.5) for p in poses[1:]]
    return andando(madre, ((7, 17), (17, 28)), 54), andando(hija, ((31, 36), (36, 42)), 51)


def a_oscuras(quien, cuanto):
    salida = quien.copy()
    px = salida.load()
    for y in range(salida.height):
        for x in range(salida.width):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (round(r + (16 - r) * cuanto), round(g + (13 - g) * cuanto), round(b + (18 - b) * cuanto), a)
    return salida


def pasos(quien, pies, altura, suelo):
    """Un pie en el aire y luego el otro."""
    salida = []
    for x0, x1 in pies:
        pose = quien.copy()
        pie = pose.crop((x0, altura, x1, suelo))
        pose.paste(hoja(x1 - x0, suelo - altura), (x0, altura))
        pegar(pose, pie, x0, altura - 2)
        salida.append(pose)
    return salida


def fluxor(sombra):
    """Dentro, a oscuras; dos pasos; y el brazo, hasta agarrar la hoja por encima de la niña. El brazo es el suyo."""
    c = en_lienzo(sombra, 60, 48, 12, 0)
    brazo = poligono(c.size, [(22, 15), (29, 15), (30, 24), (28, 34), (22, 34)])
    suelto, cuerpo = recortar(c, brazo), recortar(c, ImageChops.invert(brazo))
    def con(grados):
        pose = girada(suelto, grados, (28, 19))
        entera = cuerpo.copy()
        entera.alpha_composite(pose)
        return entera
    andando = pasos(c, ((25, 34), (35, 45)), 42, 48)
    return [a_oscuras(c, 0.55), *andando, con(62), con(116)]


def crawly(sombra):
    """Lo mismo, y el bastón, uno solo y siempre en la misma mano: en alto y clavado delante de la hoja."""
    c = en_lienzo(sombra, 60, 48)
    cuerpo = sin(c, lambda *_: True, (9, 32, 16, 48))
    brazo = poligono(c.size, [(30, 17), (34, 17), (37, 24), (37, 35), (31, 35), (30, 26)])
    suelto, cuerpo = recortar(cuerpo, brazo), recortar(cuerpo, ImageChops.invert(brazo))
    def con(grados, mano, baston):
        pose = cuerpo.copy()
        entera = hoja(*c.size)
        pegar(entera, baston, *mano)
        entera.alpha_composite(girada(suelto, grados, (32, 20)))
        pose.alpha_composite(entera)
        return pose
    largo = vara(sombra)
    alza = con(-62, (43, 6), largo)
    clava = con(-34, (39, 27), largo)
    quieto = con(0, (31, 28), largo)
    return [a_oscuras(quieto, 0.55), *pasos(quieto, ((18, 24), (24, 31)), 42, 48), alza, clava]


def vara(sombra):
    """El bastón solo, con un poco más de caña."""
    palo = sombra.crop((11, 31, 16, 47))
    largo = hoja(5, 20)
    largo.alpha_composite(palo.crop((0, 0, 5, 6)))
    largo.alpha_composite(palo, (0, 4))
    return largo


def pristel(tomas, vestir, en_sombra):
    """La de la serie, con la ropa del juego y la cara a oscuras, como los otros dos. Antes, dentro; y dos pasos."""
    poses = []
    for n in range(7):
        p = vestir(tomas.pose('06B', n), 'pristel')
        poses.append(en_sombra(p, p.getbbox()[1] + 17))
    return [a_oscuras(poses[0], 0.55), *pasos(poses[0], ((26, 33), (33, 41)), 53, 58), *poses]


HOJAS = ((35, 35), (32, 32), (22, 22), (13, 13), (9, 9), (17, 9), (12, 9))


def hojas(puerta, veta, cristal, metal):
    """
    Las dos puertas en su hueco, de cerradas a de canto: lo ancha que se ve cada una. Las dos
    últimas, la izquierda, que vuelve sola, hasta que da con el bastón.
    """
    salida = []
    for par in HOJAS:
        p = hoja(73, 65)
        d = ImageDraw.Draw(p)
        for lado, ancho in zip((0, 1), par):
            hondo = round((35 - ancho) * 0.2)
            def q(x, y, _lado=lado, _ancho=ancho, _hondo=hondo):
                """Un punto de la hoja, de la bisagra hacia el canto: al abrirse se estrecha y se aleja."""
                u = x / 34
                lejos = u * _hondo
                return ((1 + u * (_ancho - 1)) if not _lado else (71 - u * (_ancho - 1)), y + lejos * (1 - y / 32) if y < 32 else y - lejos * 0.8 * (y / 32 - 1))
            d.polygon([q(0, 1), q(34, 1), q(34, 64), q(0, 64)], fill=puerta, outline=veta)
            if ancho > 12:
                d.polygon([q(5, 6), q(29, 6), q(29, 30), q(5, 30)], fill=cristal, outline=veta)
                d.polygon([q(5, 37), q(29, 37), q(29, 57), q(5, 57)], outline=veta)
                d.polygon([q(31, 33), q(33, 33), q(33, 39), q(31, 39)], fill=metal)
        salida.append(p)
    return salida


PRECINTO_EN = (116, 30)
LIENZO_PRECINTO = (112, 78)


def precinto(baston):
    """
    El aspa sobre el portal: tirante, empujada desde dentro con la punta del bastón, y rota.
    Cada trozo da el latigazo, se pasa y vuelve hasta quedarse colgando.
    """
    x0, y0, x1 = 136 - PRECINTO_EN[0], 36 - PRECINTO_EN[1], 208 - PRECINTO_EN[0]
    esquinas = [((x0 - 8, y0 + 2), (x0 - 1, y0 + 30)), ((x0 - 8, y0 + 34), (x0 - 4, y0 + 58)),
                ((x1 + 8, y0 + 2), (x1 + 2, y0 + 28)), ((x1 + 8, y0 + 34), (x1 + 3, y0 + 60))]
    centro = ((x0 + x1) / 2, y0 + 18)
    salida = []
    for tira in (0, 5, 9):
        p = hoja(*LIENZO_PRECINTO)
        d = ImageDraw.Draw(p)
        cruce = (centro[0] - tira * 0.5, centro[1] + tira)
        for fijo, _ in esquinas if tira else ():
            precinto_por(d, [fijo, cruce])
        if not tira:
            precinto_por(d, [esquinas[0][0], esquinas[3][0]])
            precinto_por(d, [esquinas[1][0], esquinas[2][0]])
        else:  # La punta, que asoma entre las hojas.
            pegar(p, baston, round(cruce[0]) - 2, round(cruce[1]) - baston.height + 2)
        salida.append(p)
    for suelta, panza in ((0.12, 9), (0.5, 12), (0.86, 5), (1.16, -4), (0.96, 1), (1, 0)):
        p = hoja(*LIENZO_PRECINTO)
        d = ImageDraw.Draw(p)
        for fijo, cae in esquinas:
            def polar(a):
                return math.atan2(a[1] - fijo[1], a[0] - fijo[0]), math.dist(a, fijo)
            (g0, l0), (g1, l1) = polar(centro), polar(cae)
            if fijo[0] > centro[0] and g0 < 0:
                g0 += math.tau
            g, largo = g0 + (g1 - g0) * suelta, l0 + (l1 - l0) * min(1, suelta * 1.15)
            fin = (fijo[0] + math.cos(g) * largo, fijo[1] + math.sin(g) * largo)
            lado = 1 if fijo[0] < centro[0] else -1
            medio = ((fijo[0] + fin[0]) / 2 - math.sin(g) * panza * lado * 0.5, (fijo[1] + fin[1]) / 2 + math.cos(g) * panza * lado * 0.5)
            curva = [((1 - u) ** 2 * fijo[0] + 2 * u * (1 - u) * medio[0] + u * u * fin[0], (1 - u) ** 2 * fijo[1] + 2 * u * (1 - u) * medio[1] + u * u * fin[1])
                     for u in (n / 8 for n in range(9))]
            precinto_por(d, curva if panza else [fijo, cae])
        salida.append(p)
    return salida


# ---------- 7. El televisor y el billete ----------

LIENZO_DEDO = (104, 118)
YEMA = (20, 6)  # Dónde cae la punta del dedo en cada pose.


def senala(mano):
    """
    La misma mano con tres dedos recogidos: queda el índice. El antebrazo sigue hasta salirse
    del plano. Poses: yendo, el dedo estirado y apretando.
    """
    entera = hoja(41, 58)
    entera.alpha_composite(mano)
    for borde, baja in (([(-1, 12), (6, 12), (10, 19), (10, 24), (4, 23), (-1, 20)], 5), ([(2, 4), (8, 5), (12, 14), (12, 20), (7, 18), (2, 12)], 11),
                        ([(8, -1), (15, 0), (17, 10), (17, 18), (12, 18), (8, 8)], 15)):
        dedo = poligono(entera.size, borde)
        suelto = recortar(mano, dedo)
        entera = recortar(entera, ImageChops.invert(dedo))
        pegar(entera, suelto.crop((0, 0, 41, 22)), baja // 4, baja)
    largo = hoja(*LIENZO_DEDO)
    d = ImageDraw.Draw(largo)
    piel, sombra, canto = mano.getpixel((26, 52)), mano.getpixel((20, 52)), (10, 10, 16, 255)
    x, y = 12, 4
    d.polygon([(x + 19, y + 54), (x + 37, y + 50), (x + 78, y + 118), (x + 48, y + 118)], fill=piel, outline=canto)
    d.polygon([(x + 20, y + 56), (x + 25, y + 56), (x + 56, y + 118), (x + 49, y + 118)], fill=sombra)
    largo.alpha_composite(entera.crop((0, 0, 41, 53)), (x, y))  # Sin el corte que traía.
    return largo


def dedo(mano):
    base = senala(mano)
    lienzo = en_lienzo(base, 150, 150, 20, 20)
    salida = []
    for grados in (-4, -10, -14):
        punto = (20 + 12 + 19, 20 + 4 + 2)
        giro = girada(lienzo, grados, (20 + 12 + 24, 20 + 4 + 40))
        x, y = giro_de(punto, grados, (20 + 12 + 24, 20 + 4 + 40))
        salida.append(en_lienzo(giro, *LIENZO_DEDO, YEMA[0] - x, YEMA[1] - y))
    return salida


def billetes(liso):
    """Plano; la esquina, levantada; y arqueado, que es como sale del clip."""
    def arco(alto):
        pose = hoja(liso.width, liso.height + 12)
        px, de = pose.load(), liso.load()
        for x in range(liso.width):
            u = x / (liso.width - 1)
            sube = round(alto * math.sin(math.pi * u ** 1.6))
            luz = 1 - 0.012 * alto * math.cos(math.pi * u ** 1.6) - 0.006 * alto
            for y in range(liso.height):
                r, g, b, a = de[x, y]
                if a:
                    px[x, y + 12 - sube] = (min(255, round(r * luz)), min(255, round(g * luz)), min(255, round(b * luz)), a)
        return pose
    def esquina(pose, n):
        d = ImageDraw.Draw(pose)
        x, y = pose.width - 1, min(yy for yy in range(pose.height) if pose.getpixel((pose.width - 4, yy))[3])
        d.polygon([(x - n, y - 1), (x + 1, y - 1), (x + 1, y + n)], fill=(0, 0, 0, 0))
        d.polygon([(x - n, y), (x, y + n), (x - n, y + n)], fill=(206, 192, 154, 255), outline=(126, 110, 80, 255))
        return pose
    return [arco(0), esquina(arco(0), 7), esquina(arco(0), 13), esquina(arco(3), 11), esquina(arco(6), 9), esquina(arco(9), 9)]


# ---------- 8. La plaza ----------

def luto(tomas):
    """El comienzo de la marcha, y nada más: el segundo paso no llega."""
    return tomas.poses('08B', 0, 1, 2, 3)
