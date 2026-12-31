"""
Prepara los entornos de PixelLab: del ZIP exportado a los PNG del juego.

    python3 tools/entornos.py <Entornos_demo.zip>

Saca solo lo que se usa, con nombres claros, a public/assets/entornos/. El ZIP
no se sube. Casi todo va a su tamaño, un píxel suyo por uno nuestro: aquí se
recorta, se quitan las nieblas claras y los halos (la luz la pone el juego) y se
separan las piezas que cambian con la historia, como la hora de la torre.
Medidas y nombres, los de src/arte/fondos.ts y src/datos/decorado.ts. Necesita Pillow.
"""
import sys
import zipfile
from io import BytesIO
from math import cos, hypot, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

from sprites import encoger

DESTINO = Path(__file__).resolve().parent.parent / 'public/assets/entornos'
# Trama ordenada de 4×4: funde una pieza con lo de detrás sin inventar colores.
TRAMA = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]


def abrir(paquete, trozo):
    """El PNG del ZIP cuyo nombre lleva `trozo`: tiene que haber uno, y solo uno."""
    nombres = [n for n in paquete.namelist() if trozo in n and n.endswith('.png')]
    if len(nombres) != 1:
        raise SystemExit(f'«{trozo}» sale {len(nombres)} veces en el ZIP')
    return Image.open(BytesIO(paquete.read(nombres[0]))).convert('RGBA')


def guardar(imagen, nombre):
    ruta = DESTINO / f'{nombre}.png'
    ruta.parent.mkdir(parents=True, exist_ok=True)
    imagen.save(ruta, optimize=True)
    print(f'{ruta.relative_to(DESTINO)}: {imagen.width}×{imagen.height}, {ruta.stat().st_size // 1024} KB')


def sin_filas(imagen, tramos):
    """Quita filas en cada franja de columnas: [(x0, x1, desde, cuántas)]. Todas pierden las mismas."""
    quita = tramos[0][3]
    salida = Image.new('RGBA', (imagen.width, imagen.height - quita))
    for x0, x1, desde, cuantas in tramos:
        assert cuantas == quita
        salida.paste(imagen.crop((x0, 0, x1, desde)), (x0, 0))
        salida.paste(imagen.crop((x0, desde + quita, x1, imagen.height)), (x0, desde))
    return salida


def fundir_abajo(imagen, filas):
    """Las últimas `filas` se van deshaciendo en la niebla."""
    px = imagen.load()
    for y in range(imagen.height - filas, imagen.height):
        queda = (imagen.height - y) / (filas + 1) * 16
        for x in range(imagen.width):
            if TRAMA[(y % 4) * 4 + x % 4] >= queda:
                px[x, y] = (0, 0, 0, 0)
    return imagen


# Las cifras del reloj de los fondos, con el mismo cuerpo que las suyas: el 7:07 no lo trae el ZIP.
CIFRAS = {
    3: {'7': ['###', '..#', '..#', '.#.', '.#.', '.#.', '.#.'], '0': ['.#.', '#.#', '#.#', '#.#', '#.#', '#.#', '.#.']},
    6: {'7': ['######', '######', '....##', '....##', '...##.', '...##.', '..##..', '..##..', '..##..', '..##..'],
        '0': ['.####.', '######', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '######', '.####.']},
}


def torre(fondo, caja, esfera, cuerpo, cifras, y, puntos, tinta):
    """Tres cuadros en tira, de la misma torre: 6:66 como viene, 7:07 y sin hora."""
    pieza = fondo.crop(caja)
    lisa = pieza.copy()
    lisa.paste(lisa.getpixel((esfera[0], esfera[1])), esfera)
    siete = lisa.copy()
    for x, cifra in zip(cifras, '707'):
        for dy, linea in enumerate(CIFRAS[cuerpo][cifra]):
            for dx, c in enumerate(linea):
                if c == '#':
                    siete.putpixel((x + dx, y + dy), tinta)
    for p in puntos:
        siete.putpixel(p, tinta)
    tira = Image.new('RGBA', (pieza.width * 3, pieza.height))
    for i, cuadro in enumerate((pieza, siete, lisa)):
        tira.paste(fundir_abajo(cuadro, 16), (i * pieza.width, 0))
    return tira


def batallas(paquete):
    """Un fondo por sitio, apaisado y de pie. La torre de Brumalta va aparte: se ancla bajo la barra."""
    calle = abrir(paquete, 'background_landscape_Brumalta')
    # Dieciocho filas menos de pared y de poste, para que las farolas quepan bajo la barra de arriba.
    guardar(sin_filas(calle, [
        (0, 98, 89, 18), (98, 122, 106, 18), (122, 230, 118, 18), (230, 252, 106, 18), (252, 344, 89, 18)]), 'batalla/brumalta')
    guardar(torre(calle, (158, 8, 188, 66), (7, 20, 22, 27), 3, [8, 14, 18], 20, [(12, 22), (12, 24)], (234, 133, 73, 255)), 'batalla/torre')
    calle = abrir(paquete, 'vertical_JRPG_battle_background_Brumalta')
    tira = torre(calle, (73, 0, 119, 70), (13, 5, 35, 17), 6, [13, 22, 29], 6, [(20, 8), (20, 9), (20, 12), (20, 13)],
                 (232, 99, 51, 255))
    guardar(tira, 'batalla/torre-vertical')
    # La del fondo se queda sin cifras: asoma por debajo de la barra, y la hora puede ser otra.
    calle.alpha_composite(tira.crop((92, 0, 138, 70)), (73, 0))
    guardar(calle, 'batalla/brumalta-vertical')
    guardar(abrir(paquete, 'background_landscape_flooded_archive'), 'batalla/archivo')
    guardar(abrir(paquete, 'vertical_JRPG_battle_background_flooded_archive'), 'batalla/archivo-vertical')
    anden = abrir(paquete, 'background_landscape_night_train')
    # Entre las ruedas y el andén sobran vías: el tren, más cerca y entero.
    anden = sin_filas(anden, [(0, 344, 90, 14)])
    # Lo que se repite para ensancharlo no puede llevar la luz de la farola: una sola, no doce.
    anden.paste(anden.crop((96, 91, 122, 178)), (70, 91))
    guardar(anden, 'batalla/tren')
    guardar(abrir(paquete, 'vertical_JRPG_battle_background_night_train'), 'batalla/tren-vertical')


# Edificios de la vista general de Brumalta: están de frente, como el mapa. Su contorno, punto a punto,
# porque la niebla de la lámina se come la línea.
SILUETAS = {
    'panaderia': [(54, 26), (63, 26), (63, 19), (71, 19), (71, 26), (118, 26), (118, 47), (133, 47), (133, 62), (120, 62), (118, 76), (75, 76),
             (72, 80), (56, 80), (55, 58), (54, 55)],
    'posada': [(59, 84), (80, 84), (80, 74), (85, 74), (85, 84), (142, 84), (142, 119), (154, 119), (154, 132), (146, 132), (146, 151),
               (133, 151), (131, 148), (64, 148), (61, 132), (61, 112), (59, 112)],
    'torre': [(168, 0), (175, 0), (181, 18), (187, 17), (189, 40), (187, 44), (188, 68), (186, 70), (186, 88), (190, 92), (190, 104), (192, 113),
              (150, 113), (152, 104), (153, 92), (157, 88), (157, 70), (155, 68), (156, 44), (154, 40), (156, 17), (162, 18)],
    'casa-alta': [(213, 0), (239, 0), (250, 12), (250, 36), (248, 38), (248, 56), (246, 78), (208, 78), (206, 56), (203, 36), (203, 12)],
    'almacen': [(202, 93), (255, 93), (255, 119), (260, 120), (260, 146), (255, 151), (203, 151), (199, 146), (202, 128)],
    'archivo': [(267, 26), (281, 26), (298, 9), (301, 9), (318, 26), (332, 26), (332, 85), (320, 85), (318, 79), (281, 79), (278, 85), (267, 85)],
}


def silueta(imagen, puntos):
    """Lo de dentro del contorno, recortado a su medida."""
    mascara = Image.new('L', imagen.size, 0)
    ImageDraw.Draw(mascara).polygon(puntos, fill=255)
    salida = Image.new('RGBA', imagen.size)
    salida.paste(imagen, (0, 0), mascara)
    return salida.crop(mascara.getbbox())


# La farola, sin su halo ni su niebla: la luz la pone el juego.
FAROLA = [(50, 7), (53, 7), (53, 12), (55, 13), (60, 16), (60, 20), (58, 21), (58, 25), (56, 30), (57, 31), (57, 34), (53, 35), (53, 68), (55, 69),
          (54, 75), (56, 76), (56, 79), (55, 80), (55, 96), (47, 96), (47, 80), (46, 79), (46, 76), (48, 75), (47, 69), (49, 68), (49, 35), (45, 34),
          (45, 31), (46, 30), (44, 25), (44, 21), (42, 20), (42, 16), (47, 13), (50, 12)]
FUENTE = [(52, 23), (62, 23), (67, 29), (66, 34), (74, 40), (82, 44), (92, 50), (95, 58), (94, 78), (84, 88), (66, 94), (48, 94), (32, 88), (23, 78),
          (20, 60), (24, 50), (40, 42), (44, 36), (49, 32), (49, 27)]

PIEZA = 16


def suelos(piezas, anden):
    """
    El suelo del pueblo en piezas de 16, que es lo que mide una casilla: en el
    tileset son de 32 y cada pieza abarca dos. La textura es la suya, sin
    encoger; aquí se le da la vuelta a las esquinas. Dieciséis columnas, una por
    combinación de esquinas (como columnaBorde, en src/arte/suelo.ts).
    """
    hierba, adoquin = piezas.crop((64, 32, 96, 64)), piezas.crop((0, 96, 32, 128))
    # La tierra es la misma hierba mojada, del color de los adoquines más pardos.
    tierra = Image.new('RGBA', hierba.size)
    for y in range(32):
        for x in range(32):
            r, g, b, a = hierba.getpixel((x, y))
            luz = min(70, (r * 30 + g * 59 + b * 11) / 100)
            tierra.putpixel((x, y), (int(luz * 1.55 + 8), int(luz * 1.12 + 3), int(luz * 1.05 + 6), a))
    lamina = Image.new('RGBA', (16 * PIEZA, 9 * PIEZA))
    for fila, textura in ((0, adoquin), (4, tierra)):
        for fase in range(4):
            for n in range(16):
                lleno = [[borde(n, x, y) for x in range(PIEZA)] for y in range(PIEZA)]
                for y in range(PIEZA):
                    for x in range(PIEZA):
                        cerca = any(0 <= x + dx < PIEZA and 0 <= y + dy < PIEZA and lleno[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                        # Las piezas van a caballo entre casillas: la textura, también.
                        color = textura.getpixel(((x + 8 + fase % 2 * 16) % 32, (y + 8 + fase // 2 * 16) % 32)) if lleno[y][x] else (4, 8, 16, 120) if cerca else None
                        if color:
                            lamina.putpixel((n * PIEZA + x, (fila + fase) * PIEZA + y), color)
    vuelta = hierba.transpose(Image.FLIP_LEFT_RIGHT)
    for i in range(8):
        x, y = i % 2 * 16, i // 2 % 2 * 16
        lamina.paste((vuelta if i > 3 else hierba).crop((x, y, x + 16, y + 16)), (i * PIEZA, 8 * PIEZA))
    # El andén: sus losas y, hacia la vía, el bordillo.
    losas = anden.crop((64, 146, 96, 157))
    lamina.paste(losas.crop((0, 0, 16, 11)), (8 * PIEZA, 8 * PIEZA))
    lamina.paste(losas.crop((16, 0, 32, 11)), (9 * PIEZA, 8 * PIEZA))
    bordillo = anden.crop((64, 137, 96, 142)).transpose(Image.FLIP_TOP_BOTTOM)
    lamina.paste(bordillo.crop((0, 0, 16, 5)), (8 * PIEZA, 8 * PIEZA + 11))
    lamina.paste(bordillo.crop((16, 0, 32, 5)), (9 * PIEZA, 8 * PIEZA + 11))
    return lamina


def borde(n, x, y, radio=4):
    """¿Es de este suelo el punto (x, y) de la pieza `n`? Cuatro esquinas de 8×8, redondeadas donde doblan."""
    es = lambda i: bool(n >> (3 - i) & 1)
    aqui = (0 if y < 8 else 2) + (0 if x < 8 else 1)
    dx, dy = abs(x - 7.5), abs(y - 7.5)
    if dx < radio and dy < radio and (radio - dx) ** 2 + (radio - dy) ** 2 > radio ** 2:
        # Una esquina suelta, sea de un suelo o del otro, se come su pico.
        if es(aqui ^ 1) == es(aqui ^ 2) == es(aqui ^ 3) != es(aqui):
            return not es(aqui)
    return es(aqui)


# La esfera de la torre, dentro de su recorte.
EJE_RELOJ, TINTA = (21, 53), (13, 16, 32, 255)


def sin_agujas(torre):
    """La esfera limpia, con sus marcas alrededor."""
    cx, cy = EJE_RELOJ
    fondo = max(torre.crop((cx - 6, cy - 6, cx + 7, cy + 7)).getcolors())[1]
    for y in range(cy - 6, cy + 7):
        for x in range(cx - 6, cx + 7):
            if (x - cx) ** 2 + (y - cy) ** 2 <= 40:
                torre.putpixel((x, y), fondo)
    return torre


def con_hora(torre):
    """Las agujas venían en una hora cualquiera. Estas dicen siete y pico, que es lo que son las 6:66."""
    torre = sin_agujas(torre)
    cx, cy = EJE_RELOJ
    for dx, dy in ((0, 0), (0, 1), (-1, 2), (-1, 3), (-2, 4), (1, -1), (1, -2), (2, -3), (2, -4), (3, -5), (3, -6)):
        torre.putpixel((cx + dx, cy + dy), TINTA)
    return torre


def aclarar(imagen, cuanto):
    r, g, b, a = imagen.split()
    return Image.merge('RGBA', [c.point(lambda v: min(255, round(v * cuanto))) for c in (r, g, b)] + [a])


def a_menos(imagen, talla):
    """`encoger` trabaja en cuadrado: se le da hueco y se recorta después."""
    lado = max(imagen.size)
    lado += -lado % 20
    hueco = Image.new('RGBA', (lado, lado))
    hueco.paste(imagen, ((lado - imagen.width) // 2, lado - imagen.height))
    menor = encoger(hueco, talla)
    return menor.crop(menor.getbbox())


def pueblo(paquete):
    vista = abrir(paquete, 'Brumalta_foggy_night_town')
    for nombre, puntos in SILUETAS.items():
        pieza = silueta(vista, puntos)
        guardar(con_hora(pieza) if nombre == 'torre' else pieza, f'pueblo/{nombre}')
    # La panadería sin letrero y vuelta del revés: una casa cualquiera con luz dentro.
    casa = silueta(vista, SILUETAS['panaderia'])
    guardar(casa.crop((0, 0, 65, casa.height)).transpose(Image.FLIP_LEFT_RIGHT), 'pueblo/casa-baja')
    guardar(sin_agujas(silueta(vista, SILUETAS['torre'])), 'pueblo/torre-sin-agujas')
    guardar(a_menos(silueta(abrir(paquete, 'street_lamppost'), FAROLA), 1 / 2), 'pueblo/farola')
    # Sobre adoquines tan oscuros como ella, la fuente se perdía.
    guardar(aclarar(a_menos(silueta(abrir(paquete, 'plaza_fountain'), FUENTE), 9 / 20), 1.5), 'pueblo/fuente')
    guardar(suelos(abrir(paquete, 'tilesets/'), abrir(paquete, 'vertical_JRPG_battle_background_night_train')), 'pueblo/suelo')


def enderezar(imagen):
    """
    De isométrico a de frente: cada columna baja medio píxel más que la anterior
    y la pared que subía en diagonal queda recta. No se estira ni se mezcla nada.
    """
    recta = Image.new('RGBA', (imagen.width, imagen.height + imagen.width // 2 + 1))
    for x in range(imagen.width):
        recta.paste(imagen.crop((x, 0, x + 1, imagen.height)), (x, x // 2))
    return recta


def en_fila(*trozos):
    """Trozos de la misma altura, uno detrás de otro."""
    fila = Image.new('RGBA', (sum(t.width for t in trozos), trozos[0].height))
    x = 0
    for trozo in trozos:
        fila.paste(trozo, (x, 0))
        x += trozo.width
    return fila


def tenir(imagen, r, g, b):
    canales = imagen.split()
    return Image.merge('RGBA', [c.point(lambda v, k=k: min(255, round(v * k))) for c, k in zip(canales, (r, g, b))] + [canales[3]])


def ladrillo(antesala):
    """Tres casillas de muro limpio, de los dos lados del boquete."""
    return en_fila(antesala.crop((46, 11, 72, 43)), antesala.crop((262, 11, 284, 43)))


# El centro de la esfera grande.
ESFERA = (171, 39)


def muro_del_reloj(antesala):
    """
    La pared del fondo de la antesala, que mide de ancho lo que la sala. Fuera los
    muebles, que en el juego están delante, y las agujas a la hora del caso.
    """
    pared, muro = antesala.copy(), ladrillo(antesala)
    for x0, y0, x1, y1 in ((36, 44, 88, 93), (88, 84, 107, 93), (131, 86, 157, 93), (270, 30, 308, 93), (257, 74, 270, 93), (240, 84, 257, 93)):
        for y in range(y0, y1):
            for x in range(x0, x1):
                pared.putpixel((x, y), muro.getpixel(((x - 36) % 48, (y - 61) % 32)))
    cx, cy = ESFERA
    limpia = pared.copy()
    # Cada aguja vieja se tapa con la misma corona de la esfera, 25 grados más arriba; la cola, con la esferita de enfrente.
    for (px, py), giro in (((29, -16), -25), ((-23, -13), 25), ((-14, 8), None)):
        largo = hypot(px, py)
        for y in range(cy - 32, cy + 33):
            for x in range(cx - 32, cx + 33):
                dx, dy = x - cx, y - cy
                a_lo_largo = (dx * px + dy * py) / largo
                if not 0 <= a_lo_largo <= largo + 2 or abs(dx * py - dy * px) / largo > 2.6:
                    continue
                if giro is None:
                    limpia.putpixel((x, y), pared.getpixel((2 * cx - x, y)))
                    continue
                c, s = cos(radians(giro)), sin(radians(giro))
                limpia.putpixel((x, y), pared.getpixel((cx + round(dx * c - dy * s), cy + round(dx * s + dy * c))))
    lapiz = ImageDraw.Draw(limpia)
    lapiz.line((cx + 4, cy - 6, cx - 11, cy + 17), fill=(22, 20, 32, 255), width=3)
    lapiz.line((cx - 5, cy + 7, cx + 17, cy - 24), fill=(22, 20, 32, 255), width=2)
    return limpia.crop((36, 3, 308, 93))


def olas(charca):
    """Cuatro fotogramas: las filas se mecen a un lado y a otro, unas al revés que las vecinas."""
    ancho, alto = charca.size
    tira = Image.new('RGBA', (ancho, alto * 4))
    for f, vaiven in enumerate((0, 2, 3, 1)):
        for y in range(alto):
            va = vaiven if y // 3 % 2 else -vaiven
            fila = charca.crop((0, y, ancho, y + 1))
            tira.paste(fila, (va, f * alto + y))
            tira.paste(fila, (va - ancho if va > 0 else va + ancho, f * alto + y))
    return tira


def pared_del_tren(vagon):
    """
    Una ventana, un farol, otra ventana y un listón: cuatro casillas que se
    repiten, con el portaequipajes encima. Por el cristal, empañado, se ve pasar la noche.
    """
    recto = enderezar(vagon)
    for x0, y0, x1, y1 in ((67, 128, 83, 136), (67, 140, 83, 150), (105, 128, 121, 136), (105, 140, 121, 150)):
        for y in range(y0, y1):
            for x in range(x0, x1):
                recto.putpixel((x, y), recto.getpixel((x, y))[:3] + (110,))
    # Bajo el farol asomaba el respaldo de un banco.
    for y in range(150, 157):
        for x in range(87, 103):
            recto.putpixel((x, y), recto.getpixel((161 + (x - 87) % 6, y)))
    return en_fila(*(recto.crop((x0, 95, x1, 157)) for x0, x1 in ((66, 87), (87, 103), (103, 124), (161, 167))))


def interiores(paquete):
    antesala, deposito = abrir(paquete, 'clock_antechamber'), enderezar(abrir(paquete, 'storage_vault'))
    recepcion, posada = abrir(paquete, 'archive_reception'), abrir(paquete, 'cozy_dark_inn')
    batalla, vagon = abrir(paquete, 'landscape_flooded'), abrir(paquete, 'passenger_train')
    guardar(ladrillo(antesala), 'interiores/muro')
    guardar(muro_del_reloj(antesala), 'interiores/muro-reloj')
    # Seis casillas de cajones, con su tapa.
    guardar(deposito.crop((54, 144, 150, 176)), 'interiores/archivadores')
    guardar(antesala.crop((272, 47, 304, 79)), 'interiores/libreria')
    guardar(antesala.crop((48, 59, 80, 91)), 'interiores/cajonera')
    guardar(silueta(batalla, [(27, 51), (32, 51), (34, 55), (34, 66), (32, 69), (27, 69), (25, 66), (25, 55)]), 'interiores/farol')
    guardar(silueta(recepcion, [(163, 74), (167, 74), (170, 78), (170, 84), (168, 86), (168, 93), (162, 93), (162, 86), (160, 84), (160, 78)]),
            'interiores/lampara')
    # Los culos de las botellas que había en la barra, fuera.
    for y in (116, 117, 118):
        for x in range(51, 67):
            posada.putpixel((x, y), posada.getpixel((36, y)))
    # El de la posada, enfriado hasta la madera húmeda del Archivo.
    guardar(tenir(en_fila(posada.crop((51, 116, 67, 140)), posada.crop((35, 116, 51, 140))), 0.8, 0.95, 0.95), 'interiores/mostrador')
    guardar(olas(batalla.crop((158, 134, 222, 166))), 'interiores/agua')
    guardar(pared_del_tren(vagon), 'interiores/pared-tren')
    guardar(posada.crop((106, 143, 154, 172)), 'interiores/tarima')


def telones(paquete):
    """Escenas enteras, para verlas detrás de un menú o de un texto."""
    titulo = abrir(paquete, 'night_train_exterior')
    # Las dos esferas de la torre, a la hora del caso.
    for cx, cy, claro in ((75, 18, titulo.getpixel((72, 16))), (92, 17, titulo.getpixel((90, 14)))):
        for y in range(cy - 3, cy + 4):
            for x in range(cx - 2, cx + 3):
                titulo.putpixel((x, y), claro)
        ImageDraw.Draw(titulo).line((cx - 1, cy + 2, cx + 1, cy - 2), fill=(26, 24, 44, 255))
    guardar(titulo, 'telones/titulo')
    guardar(abrir(paquete, 'general_shop_interior'), 'telones/tienda')
    guardar(abrir(paquete, 'cozy_dark_inn'), 'telones/posada')
    guardar(abrir(paquete, 'passenger_train'), 'telones/vagon')
    # Este venía sobre gris claro: fuera, noche.
    sellado = abrir(paquete, 'sealed_Archive')
    noche = Image.new('RGBA', sellado.size, (10, 10, 20, 255))
    fondo = Image.new('L', sellado.size, 255)
    for y in range(sellado.height):
        for x in range(sellado.width):
            r, g, b, _ = sellado.getpixel((x, y))
            if min(r, g, b) > 150 and max(r, g, b) - min(r, g, b) < 12:
                fondo.putpixel((x, y), 0)
    noche.paste(sellado, (0, 0), fondo)
    guardar(noche, 'telones/vagon-archivo')


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    with zipfile.ZipFile(sys.argv[1]) as paquete:
        batallas(paquete)
        pueblo(paquete)
        interiores(paquete)
        telones(paquete)


if __name__ == '__main__':
    main()
