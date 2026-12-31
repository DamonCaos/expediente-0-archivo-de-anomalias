"""
PROVISIONAL. PixelLab solo ha dado ataque, daño y muerte mirando al sur, y en
combate cada lado mira al otro. Aquí se saca lo que falta de lo que sí hay: al
grupo, de espaldas y de perfil, se le cortan y se le mueven piezas de sus
poses; a las anomalías se las vuelve hacia el grupo. No se dibuja a nadie de
nuevo. El día que haya animaciones hacia cada lado, este fichero sobra.
"""
from math import cos, pi, sin

from PIL import Image, ImageDraw, ImageOps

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


# ---------- El grupo, de espaldas y de perfil ----------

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
        # Alza el maletín, y donde estaba asoman las piernas.
        'pristel': {'cintura': 36, 'piezas': [((12, 36, 24, 44), None, (6, 25))], 'tela': [
            ((18, 36, 23, 44), (32, 40, 60, 255)), ((18, 36, 18, 44), (0, 0, 0, 255)), ((24, 36, 24, 44), (0, 0, 0, 255)),
        ], 'chispa': (8, 26, VERDE)},
        'crawly': {'cintura': 41, 'piezas': [((15, 21, 20, 43), Image.ROTATE_270, (1, 22))], 'chispa': (1, 24, VIOLETA)},
    },
}
# Por fotograma: cuánto avanza, cuánto se agacha, si alza lo suyo y el tamaño de la chispa.
ATAQUE = [(0, 1, 0, 0), (-3, 2, 0, 0), (5, 0, 1, 0), (9, 0, 1, 2), (10, 0, 1, 3), (9, 0, 1, 2), (6, 0, 1, 0), (3, 1, 0, 0), (0, 0, 0, 0)]
# Cuánto retrocede, cuánto se agacha y de qué color se le ve.
BLANCO, ROJO = ((255, 255, 255, 255), 0.75), ((214, 40, 40, 255), 0.45)
DANO = [(3, 0, BLANCO), (6, 2, ROJO), (7, 3, ROJO), (6, 3, None), (5, 3, None), (4, 2, None), (2, 1, None), (1, 0, None), (0, 0, None)]
# Los cuatro fotogramas de la respiración, repartidos en nueve; y cuánto baja el tronco de quien no la trae.
RESPIRA = [0, 0, 1, 1, 2, 2, 2, 3, 3]
SE_MECE = [0, 0, 1, 1, 2, 2, 1, 1, 0]


def golpeada(imagen, tinte):
    return mezclada(imagen, *tinte) if tinte else imagen


def chispa(imagen, x, y, tamano, color):
    """Un destello de cuatro puntas, sin degradados."""
    lapiz = ImageDraw.Draw(imagen)
    for largo, tono in ((tamano * 2, color), (tamano, (255, 255, 255, 255))):
        for k in range(-largo, largo + 1):
            grueso = 1 if abs(k) < largo / 2 else 0
            lapiz.line((x + k, y - grueso, x + k, y + grueso), fill=tono)
            lapiz.line((x - grueso, y + k, x + grueso, y + k), fill=tono)


def combatir(cuadro, reposo, quien, vista, suelo, pies):
    """
    Los gestos de alguien visto así. `cuadro`: la pose de la que sale su
    ataque; `reposo`: su respiración; todo ya a tamaño de combate y encuadrado.
    `suelo` y `pies`: dónde pisa en la pose original y en el cuadro.
    """
    datos = COMBATE[vista]
    de, medio = datos[quien], cuadro.width // 2
    ax, ay = datos['avanza']
    al_cuadro = lambda x, y: (medio + (x - 24) * 3 // 2, pies - (suelo - y) * 3 // 2)
    cintura = al_cuadro(0, de['cintura'])[1]

    def partida(imagen):
        piernas = imagen.copy()
        return piernas, sacar(piernas, (0, 0, imagen.width - 1, cintura - 1))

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
    quieto, en_alto = partida(reposo[0]), partida(sin_motas(alzado, 12))

    def figura(avance, agacha, partes=quieto):
        salida = movida(partes[0], ax * avance, ay * avance)
        salida.alpha_composite(movida(partes[1], ax * avance, ay * avance + agacha))
        return salida

    ataque = []
    for avance, agacha, arriba, luz in ATAQUE:
        fotograma = figura(avance, agacha, en_alto if arriba else quieto)
        if luz:
            x, y = al_cuadro(*de['chispa'][:2])
            chispa(fotograma, x + ax * avance, y + ay * avance, luz, de['chispa'][2])
        ataque.append(fotograma)
    dano = [golpeada(figura(-atras, agacha), tinte) for atras, agacha, tinte in DANO]
    return {'idle': [reposo[k] for k in RESPIRA], 'ataque': ataque, 'dano': dano}


# Al caer se vuelve: de aquí a mirar al frente, que es como cae en PixelLab.
VUELTA = {'espaldas': ['north-east', 'east', 'south-east'], 'perfil': ['west', 'south-west', 'south']}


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
    alto = pose.getbbox()
    cintura = (alto[1] * 2 + alto[3] * 3) // 5
    def agachada(imagen, baja, atras=0):
        piernas = imagen.copy()
        tronco = sacar(piernas, (0, 0, imagen.width - 1, cintura - 1))
        salida = movida(piernas, -atras, 0)
        salida.alpha_composite(movida(tronco, -atras, baja))
        return salida
    gestos = {gesto: [pose, *fotogramas[1:]] for gesto, fotogramas in de_frente.items() if gesto not in ('idle', 'dano')}
    gestos['ataque'][-1] = pose
    gestos['idle'] = [agachada(imagen, baja) for imagen, baja in zip(reposo, SE_MECE)]
    gestos['dano'] = [golpeada(agachada(pose, baja, atras), tinte) for atras, baja, tinte in DANO]
    return gestos
