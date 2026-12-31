"""
PROVISIONAL. Lo que PixelLab todavía no ha dado, sacado de sus poses fijas:
caminar en ocho direcciones y combatir de espaldas y de perfil. Aquí no se
dibuja a nadie de nuevo: se cortan piernas, brazos y faldones y se mueven.
El día que haya animaciones de verdad, este fichero sobra.
"""
from PIL import Image, ImageDraw

RUMBOS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']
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


def sin_motas(imagen, minimo=8):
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


def tapada(imagen, antes):
    """
    Los huecos que deja lo que se ha movido: donde antes había algo y sigue
    habiendo cuerpo a los dos lados, el color de al lado; en el borde, contorno.
    """
    origen, previo, salida = imagen.load(), antes.load(), imagen.copy()
    destino = salida.load()
    for y in range(imagen.height):
        for x in range(imagen.width):
            if origen[x, y][3] or not previo[x, y][3]:
                continue
            izq = next((i for i in range(x - 1, max(-1, x - 14), -1) if origen[i, y][3]), None)
            der = next((i for i in range(x + 1, min(imagen.width, x + 14)) if origen[i, y][3]), None)
            if izq is not None and der is not None:
                # Lo pegado al hueco suele ser contorno: se mira un poco más adentro.
                destino[x, y] = origen[max(0, izq - 2), y] if origen[max(0, izq - 2), y][3] else origen[izq, y]
            elif (izq == x - 1) or (der == x + 1):
                destino[x, y] = (0, 0, 0, 255)
    return salida


# ---------- Caminar (cuadros de mapa, 36 × 36) ----------

# Fila donde empiezan las piernas, columnas de cada una y caja de cada brazo
# con lo que lleve en la mano. De perfil solo se ve una pierna: la otra es su sombra.
ANDAR = {
    'fluxor': {
        'south': (26, (10, 17), (18, 28), (4, 16, 10, 29), (26, 16, 31, 26)),
        'south-east': (29, (11, 17), (18, 28), (8, 16, 12, 29), (24, 16, 30, 25)),
        'east': (29, (14, 21), None, (18, 20, 24, 29), None),
        'north-east': (28, (11, 18), (19, 26), (7, 16, 11, 25), (23, 16, 32, 29)),
        'north': (27, (9, 17), (18, 26), (5, 16, 10, 26), (25, 16, 31, 29)),
        'north-west': (28, (11, 18), (19, 25), (8, 16, 13, 25), (25, 16, 28, 25)),
        'west': (29, (14, 22), None, (10, 18, 14, 29), None),
        'south-west': (29, (10, 17), (18, 27), (3, 16, 10, 29), (24, 16, 30, 25)),
    },
    'pristel': {
        'south': (30, (13, 18), (19, 24), (7, 23, 14, 31), (22, 19, 29, 27)),
        'south-east': (30, (13, 18), (19, 24), (9, 24, 17, 31), (22, 20, 26, 27)),
        'east': (32, (15, 21), None, (14, 25, 24, 32), None),
        'north-east': (31, (13, 17), (18, 22), (8, 18, 12, 27), (20, 23, 29, 31)),
        'north': (30, (12, 18), (19, 24), (7, 18, 11, 27), (23, 24, 30, 31)),
        'north-west': (31, (13, 18), (19, 23), (9, 18, 16, 28), (23, 23, 27, 30)),
        'west': (31, (14, 21), None, (14, 20, 24, 27), None),
        'south-west': (30, (13, 19), (20, 24), (7, 23, 13, 31), (20, 19, 28, 27)),
    },
    'crawly': {
        'south': (30, (12, 18), (19, 25), (4, 16, 10, 35), (24, 18, 29, 28)),
        'south-east': (30, (12, 18), (19, 24), (9, 17, 13, 25), (23, 17, 27, 26)),
        'east': (31, (14, 19), None, (18, 18, 25, 35), None),
        'north-east': (31, (12, 18), (19, 23), (8, 18, 11, 27), (24, 16, 31, 35)),
        'north': (30, (11, 18), (19, 25), (6, 19, 11, 28), (26, 16, 32, 35)),
        'north-west': (31, (14, 19), (20, 25), (9, 19, 13, 29), (26, 18, 28, 25)),
        'west': (31, (16, 22), None, (10, 16, 14, 33), None),
        'south-west': (31, (12, 18), (19, 25), (4, 16, 10, 35), (24, 18, 30, 28)),
    },
}
# Desde qué fila vuela el abrigo de quien lo lleva.
FALDON = {'pristel': 26, 'crawly': 27}


def hacia(rumbo):
    return ('east' in rumbo) - ('west' in rumbo)


def paso(pose, quien, rumbo, zancada):
    """Un pie delante y el otro detrás; `zancada`, 0 o 1, dice cuál. El cuerpo baja un píxel al pisar."""
    fila, una, otra, *brazos = ANDAR[quien][rumbo]
    lado, alto = hacia(rumbo), pose.height - 1
    cuerpo = pose.copy()
    brazos = [sacar(cuerpo, b) for b in brazos if b]
    pierna = sacar(cuerpo, (una[0], fila, una[1], alto))
    if otra:
        segunda = sacar(cuerpo, (otra[0], fila, otra[1], alto))
        delante, detras = (2 * lado, 0), (-lado, -2)
    else:
        segunda = mezclada(pierna, (0, 0, 0, 255), 0.4)
        sacar(cuerpo, (una[0] - 2, fila, una[1] + 2, alto))
        delante, detras = (3 * lado, 0), (-3 * lado, -1)
    if quien in FALDON:
        faldon = sacar(cuerpo, (0, FALDON[quien], pose.width - 1, alto))
        cuerpo.alpha_composite(movida(faldon, (0 if zancada else -lado) if lado else (-1 if zancada else 1), 0))
    cuerpo = movida(tapada(cuerpo, pose) if not otra else cuerpo, 0, 1)
    salida = Image.new('RGBA', pose.size)
    salida.alpha_composite(movida(segunda, *(delante if zancada else detras)))
    salida.alpha_composite(movida(pierna, *(detras if zancada else delante)))
    salida.alpha_composite(cuerpo)
    if otra:
        # Cada brazo va con la pierna contraria.
        for k, brazo in enumerate(brazos):
            salida.alpha_composite(movida(brazo, 0, 1 if k != zancada else -1))
    else:
        salida.alpha_composite(movida(brazos[0], lado if zancada else -lado, 1))
    return sin_motas(salida)


def andar(pose, quien, rumbo):
    """El ciclo: pisa con uno, junta los pies, pisa con el otro y los vuelve a juntar."""
    return [paso(pose, quien, rumbo, 0), pose, paso(pose, quien, rumbo, 1), pose]


# ---------- Combatir de espaldas y de perfil (cuadros de combate) ----------

# En píxeles de la pose original: la cintura, lo que se alza al atacar y cómo.
# El trozo da la vuelta (arriba) o se tumba (hacia la izquierda) y va a
# parar con su esquina en `a`. `tela`: con qué se cubre lo que ese trozo tapaba.
# `chispa`: dónde se enciende, y de qué color.
AMARILLO, VERDE, VIOLETA = (255, 214, 92, 255), (120, 230, 150, 255), (190, 150, 255, 255)
COMBATE = {
    'espaldas': {
        'rumbo': 'north', 'avanza': (0, -1),
        'fluxor': {'cintura': 29, 'piezas': [
            ((32, 21, 41, 28), Image.FLIP_TOP_BOTTOM, (32, 13)), ((34, 29, 41, 37), Image.FLIP_TOP_BOTTOM, (34, 5)),
        ], 'chispa': (39, 3, AMARILLO)},
        'pristel': {'cintura': 40, 'piezas': [((10, 26, 15, 35), None, (10, 15))], 'chispa': (12, 14, VERDE)},
        'crawly': {'cintura': 41, 'piezas': [((31, 22, 40, 44), Image.FLIP_TOP_BOTTOM, (31, 3))], 'chispa': (35, 3, VIOLETA)},
    },
    'perfil': {
        'rumbo': 'west', 'avanza': (-1, 0),
        'fluxor': {'cintura': 30, 'piezas': [
            ((26, 22, 31, 33), Image.ROTATE_270, (15, 17)), ((14, 26, 18, 35), Image.ROTATE_270, (6, 18)),
        ], 'tela': [
            ((25, 22, 28, 27), (37, 53, 69, 255)), ((25, 23, 27, 24), (58, 84, 73, 255)), ((25, 28, 28, 28), (122, 78, 38, 255)),
            ((25, 29, 28, 33), (58, 84, 73, 255)), ((25, 30, 26, 33), (90, 130, 66, 255)), ((29, 22, 29, 33), (0, 0, 0, 255)),
        ], 'chispa': (5, 19, AMARILLO)},
        'pristel': {'cintura': 40, 'piezas': [((20, 28, 32, 36), None, (11, 22))], 'tela': [
            ((21, 28, 28, 36), (232, 240, 248, 255)), ((27, 28, 28, 36), (150, 168, 196, 255)), ((29, 28, 29, 36), (0, 0, 0, 255)),
        ], 'chispa': (11, 23, VERDE)},
        'crawly': {'cintura': 41, 'piezas': [((15, 21, 20, 43), Image.ROTATE_270, (1, 22))], 'chispa': (1, 24, VIOLETA)},
    },
}
# Por fotograma: cuánto avanza, cuánto se agacha, si alza lo suyo y el tamaño de la chispa.
ATAQUE = [(0, 1, 0, 0), (-3, 2, 0, 0), (5, 0, 1, 0), (9, 0, 1, 2), (10, 0, 1, 3), (9, 0, 1, 2), (6, 0, 1, 0), (3, 1, 0, 0), (0, 0, 0, 0)]
# Cuánto retrocede, cuánto se agacha y de qué color se le ve.
BLANCO, ROJO = ((255, 255, 255, 255), 0.75), ((214, 40, 40, 255), 0.45)
DANO = [(3, 0, BLANCO), (6, 2, ROJO), (7, 3, ROJO), (6, 3, None), (5, 3, None), (4, 2, None), (2, 1, None), (1, 0, None), (0, 0, None)]
RESPIRA = [0, 0, 0, 1, 1, 1, 1, 0, 0]


def chispa(imagen, x, y, tamano, color):
    """Un destello de cuatro puntas, sin degradados."""
    lapiz = ImageDraw.Draw(imagen)
    for largo, tono in ((tamano * 2, color), (tamano, (255, 255, 255, 255))):
        for k in range(-largo, largo + 1):
            grueso = 1 if abs(k) < largo / 2 else 0
            lapiz.line((x + k, y - grueso, x + k, y + grueso), fill=tono)
            lapiz.line((x - grueso, y + k, x + grueso, y + k), fill=tono)


def combatir(cuadro, quien, vista, suelo, pies):
    """
    Los gestos de alguien visto así, desde su pose ya a tamaño de combate y
    encuadrada. `suelo` y `pies`: dónde pisa en la pose original y en el cuadro.
    """
    datos = COMBATE[vista]
    de, medio = datos[quien], cuadro.width // 2
    ax, ay = datos['avanza']
    al_cuadro = lambda x, y: (medio + (x - 24) * 3 // 2, pies - (suelo - y) * 3 // 2)

    piernas = cuadro.copy()
    tronco = sacar(piernas, (0, 0, cuadro.width - 1, al_cuadro(0, de['cintura'])[1] - 1))
    alzado = cuadro.copy()
    piezas = []
    for (x0, y0, x1, y1), giro, a in de['piezas']:
        (cx0, cy0), (cx1, cy1) = al_cuadro(x0, y0), al_cuadro(x1 + 1, y1 + 1)
        caja = (cx0, cy0, cx1, cy1)
        pieza = alzado.crop(caja)
        alzado.paste(VACIO, caja)
        piezas.append((pieza.transpose(giro) if giro is not None else pieza, al_cuadro(*a)))
    lapiz = ImageDraw.Draw(alzado)
    for (x0, y0, x1, y1), color in de.get('tela', []):
        (cx0, cy0), (cx1, cy1) = al_cuadro(x0, y0), al_cuadro(x1 + 1, y1 + 1)
        lapiz.rectangle((cx0, cy0, cx1 - 1, cy1 - 1), fill=color)
    alzado = tapada(alzado, cuadro)
    for pieza, donde in piezas:
        alzado.alpha_composite(pieza, donde)
    alzado = sin_motas(alzado, 12)
    tronco_alzado = alzado.copy()
    piernas_alzado = sacar(tronco_alzado, (0, al_cuadro(0, de['cintura'])[1], cuadro.width - 1, cuadro.height - 1))

    def figura(avance, agacha, arriba=0):
        abajo, encima = (piernas_alzado, tronco_alzado) if arriba else (piernas, tronco)
        salida = movida(abajo, ax * avance, ay * avance)
        salida.alpha_composite(movida(encima, ax * avance, ay * avance + agacha))
        return salida

    ataque = []
    for avance, agacha, arriba, luz in ATAQUE:
        fotograma = figura(avance, agacha, arriba)
        if luz:
            x, y = al_cuadro(*de['chispa'][:2])
            chispa(fotograma, x + ax * avance, y + ay * avance, luz, de['chispa'][2])
        ataque.append(fotograma)
    dano = [mezclada(figura(-atras, agacha), *tinte) if tinte else figura(-atras, agacha) for atras, agacha, tinte in DANO]
    return {'idle': [figura(0, baja) for baja in RESPIRA], 'ataque': ataque, 'dano': dano}


# Al caer se vuelve: de aquí a mirar al frente, que es como cae en PixelLab.
VUELTA = {'espaldas': ['north-east', 'east', 'south-east'], 'perfil': ['west', 'south-west', 'south']}
