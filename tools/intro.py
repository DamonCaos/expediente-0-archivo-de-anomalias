"""
Prepara las láminas de la intro: del ZIP de PixelLab a los PNG del juego.

    python3 tools/intro.py <Expediente_0_Intro_..._proyecto_completo.zip>

Lo mismo que entornos.py y clasificadora.py: saca solo lo que se usa, a su tamaño
y con nombres claros, a public/assets/intro/. El ZIP no se sube a la web. Varias
láminas del paquete no cuentan lo que dice el guion: de ellas se aprovechan trozos
y el plano se monta aquí, con los personajes sueltos. Los textos no van dibujados:
los escribe el juego. Medidas y nombres, los de src/interfaz/intro.ts. Necesita Pillow.
"""
import math
import sys
import zipfile
from math import cos, sin
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

from entornos import abrir
from sprites import al_triple, con_su_ropa, encoger
from gestos import sin_motas

DESTINO = Path(__file__).resolve().parent.parent / 'public/assets/intro'
RAIZ = Path(__file__).resolve().parent.parent / 'public/assets'
# Todos los planos miden esto: lo importante, hacia el centro, que de pie se recorta por los lados.
PLANO = (344, 140)
NEGRO = (0, 0, 0, 255)


def guardar(imagen, nombre):
    DESTINO.mkdir(parents=True, exist_ok=True)
    ruta = DESTINO / f'{nombre}.png'
    imagen.save(ruta, optimize=True)
    print(f'{nombre}: {imagen.width}×{imagen.height}, {ruta.stat().st_size // 1024 + 1} KB')


def hoja(ancho, alto, color=(0, 0, 0, 0)):
    return Image.new('RGBA', (ancho, alto), color)


def figura(paquete, quien, rumbo='south'):
    """Un personaje suelto, de pie y sin moverse."""
    nombres = [n for n in paquete.namelist() if f'characters/{quien}' in n and n.endswith(f'rotations/{rumbo}.png')]
    assert len(nombres) == 1, (quien, rumbo, nombres)
    with paquete.open(nombres[0]) as f:
        return Image.open(f).convert('RGBA')


def poligono(tamano, puntos):
    mascara = Image.new('L', tamano, 0)
    ImageDraw.Draw(mascara).polygon(puntos, fill=255)
    return mascara


def recortar(imagen, mascara):
    salida = imagen.copy()
    salida.putalpha(ImageChops.multiply(imagen.getchannel('A'), mascara))
    return salida


def perfilada(pieza, hondo=4):
    """Lo que quedó de fondo entre el recorte y su contorno negro, fuera."""
    px = pieza.load()
    for _ in range(hondo):
        sobra = [(x, y) for x in range(pieza.width) for y in range(pieza.height - 1)
                 if px[x, y][3] and sum(px[x, y][:3]) > 24
                 and any(0 <= x + i < pieza.width and 0 <= y + j < pieza.height and not px[x + i, y + j][3]
                         for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for punto in sobra:
            px[punto] = (0, 0, 0, 0)
    return pieza


def mezcla(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def cambiada(imagen, hacer):
    """Cada color que se ve, cambiado por `hacer(r, g, b)`."""
    salida = imagen.copy()
    px = salida.load()
    for y in range(salida.height):
        for x in range(salida.width):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (*hacer(r, g, b), a)
    return salida


def muro(ancho, alto, base, junta, brillo, fila=37, ladrillo=61, desde=0):
    """Sillares con su junta y su canto de luz."""
    m = hoja(ancho, alto, (*base, 255))
    d = ImageDraw.Draw(m)
    for n, y in enumerate(range(desde, alto + fila, fila)):
        tono = mezcla(base, junta, min(0.5, max(0, y / alto - 0.35)))
        d.rectangle((0, y + 1, ancho, y + fila - 1), fill=(*tono, 255))
        for x in range(-(n * 37) % ladrillo - ladrillo, ancho, ladrillo + (n % 2) * 9):
            d.line((x, y, x, y + fila), fill=(*junta, 255))
            d.line((x + 1, y + 2, x + 1, y + fila - 2), fill=(*mezcla(tono, brillo, 0.45), 255))
        d.line((0, y, ancho, y), fill=(*junta, 255))
        d.line((0, y + 1, ancho, y + 1), fill=(*mezcla(tono, brillo, 0.7), 255))
    return m


# ---------- 1. La consulta ----------

PIEL = (205, 146, 112)
ENCIA = (20, 8, 20)
HUECO = (172, 92)  # El centro de la boca, en la lámina.


def boca(paquete):
    """Mari es la boca: fuera quien estaba tumbada dentro. Media boca, la que no tapaba, y su espejo."""
    lamina = abrir(paquete, 'Intro_1_consulta_dentista_Mari_boca_patio_vecinos.png')
    media = lamina.crop((170, 0, 264, 160))
    entera = hoja(188, 160)
    entera.paste(media, (94, 0))
    entera.paste(media.transpose(Image.FLIP_LEFT_RIGHT), (0, 0))
    d = ImageDraw.Draw(entera)
    d.ellipse((12, 30, 175, 112), fill=(*ENCIA, 255))
    lengua = hoja(188, 160)
    dl = ImageDraw.Draw(lengua)
    for caja, color in (((34, 76, 153, 150), (92, 38, 52)), ((42, 79, 145, 146), (128, 58, 70)), ((56, 83, 131, 120), (150, 74, 84))):
        dl.ellipse(caja, fill=(*color, 255))
    dl.line((93, 92, 93, 124), fill=(104, 44, 58, 255))
    entera.paste(lengua.crop((0, 0, 188, 124)), (0, 0), lengua.crop((0, 0, 188, 124)))
    # Dientes y encías, otra vez por delante.
    for x in range(94):
        for y in range(16, 150):
            r, g, b, _ = media.getpixel((x, y))
            diente = g > 110 and b > 90 and r - g < 20
            encia = r > 70 and g < 60 and b < 80 and (y < 30 or y > 104)
            if (diente or encia) and not 30 < y < 84 or diente and (y < 62 or y > 92):
                for lado in (94 + x, 93 - x):
                    entera.putpixel((lado, y), (r, g, b, 255))
    fuera = Image.new('L', entera.size, 0)
    ImageDraw.Draw(fuera).rounded_rectangle((3, 9, 184, 148), radius=66, fill=255)
    return recortar(entera, fuera)


def cara(con):
    """La piel de alrededor, con la luz de la lámpara en medio, y lo que se ponga encima."""
    c = hoja(344, 192, (*mezcla(PIEL, (40, 20, 30), 0.62), 255))
    d = ImageDraw.Draw(c)
    for n in range(7):
        t = 0.5 - n * 0.075
        d.ellipse((-20 + n * 15, -70 + n * 11, 364 - n * 15, 262 - n * 13), fill=(*mezcla(PIEL, (40, 20, 30), max(0, t)), 255))
    for lado in (-1, 1):  # La nariz, que asoma por arriba, y el pelo a los lados.
        d.ellipse((172 + lado * 17 - 13, -14, 172 + lado * 17 + 13, 8), fill=(*mezcla(PIEL, (90, 40, 40), 0.35), 255))
        d.ellipse((172 + lado * 13 - 6, -6, 172 + lado * 13 + 6, 4), fill=(74, 34, 36, 255))
        for n, y in enumerate(range(-10, 200, 17)):
            x = 172 + lado * (176 + (n * 23) % 9)
            d.ellipse((x - 21, y - 14, x + 21, y + 16), fill=(18, 14, 20, 255))
            d.arc((x - 15, y - 9, x + 15, y + 11), 200, 330, fill=(70, 46, 48, 255))
    d.arc((120, 148, 224, 184), 20, 160, fill=(*mezcla(PIEL, (90, 40, 40), 0.5), 255), width=2)
    c.alpha_composite(con, (HUECO[0] - con.width // 2, 8 + (160 - con.height) // 2))
    return c


def cerrada(abierta):
    """Las dos filas de dientes, apretadas, y los labios de la medida que queda."""
    c = hoja(188, 160)
    d = ImageDraw.Draw(c)
    d.ellipse((2, 34, 185, 126), fill=(104, 46, 62, 255))
    d.ellipse((3, 35, 184, 125), fill=(168, 84, 92, 255))
    d.ellipse((13, 44, 174, 116), fill=(98, 46, 66, 255))
    dientes = hoja(188, 160)
    dientes.alpha_composite(abierta.crop((0, 92, 188, 142)), (0, 55))
    dientes.alpha_composite(abierta.crop((0, 17, 188, 46)), (0, 52))
    for x in range(188):
        for y in range(160):
            r, g, b, a = dientes.getpixel((x, y))
            if a and g > 95 and b > 90 and ((x - 93.5) / 80) ** 2 + ((y - 80) / 36) ** 2 < 1:
                c.putpixel((x, y), (r, g, b, 255))
    d.line((16, 80, 171, 80), fill=(60, 26, 44, 255))
    return c


def guante(paquete):
    """Una mano de la vitrina, con guante azul."""
    lamina = abrir(paquete, 'Intro_4_mano_cortada_vitrina_anillo_boda_vigilante_2')
    trozo = lamina.crop((0, 165, 70, 256))
    borde = poligono(trozo.size, [(17, 52), (16, 45), (20, 26), (25, 16), (29, 13), (36, 8), (41, 6), (46, 7), (49, 5), (53, 6), (54, 11),
                                  (59, 10), (62, 14), (55, 33), (53, 42), (57, 37), (62, 35), (67, 36), (66, 44), (58, 52), (50, 60), (38, 63),
                                  (40, 74), (33, 85), (6, 85), (6, 60)])
    def de_goma(r, g, b):
        if r > g + 12:
            return mezcla((24, 58, 112), (126, 190, 232), min(1, max(0, (r - 110) / 110)))
        return (r, g, b) if r + g + b < 90 else mezcla((r, g, b), (220, 226, 232), 0.72)
    suelta = perfilada(recortar(trozo, borde.filter(ImageFilter.MaxFilter(3))), 5)
    return cambiada(suelta, de_goma)


def fachada(d, caja, pisos, columnas):
    """Un patio de vecinos: ventanas, tendederos y alguien en casa."""
    x0, y0, x1, y1 = caja
    d.rectangle(caja, fill=(176, 142, 104, 255))
    alto, ancho = (y1 - y0) / pisos, (x1 - x0) / columnas
    ropa = [(214, 84, 92), (232, 228, 214), (92, 150, 196), (236, 190, 92), (120, 176, 120)]
    for p in range(pisos):
        y = round(y0 + p * alto)
        d.line((x0, y, x1, y), fill=(140, 108, 78, 255))
        for c in range(columnas):
            x = round(x0 + c * ancho)
            luz = (p * 7 + c * 5) % 4 == 0
            d.rectangle((x + 3, y + 2, x + ancho - 4, y + alto - 3), fill=(250, 222, 140, 255) if luz else (52, 48, 66, 255))
            if (p + c * 2) % 3 == 1:
                d.line((x + 1, y + alto - 3, x + ancho - 1, y + alto - 3), fill=(232, 228, 214, 255))
                for k in range(3):
                    d.rectangle((x + 2 + k * 4, y + alto - 2, x + 4 + k * 4, y + alto), fill=(*ropa[(p + c + k) % 5], 255))


def patio(lado):
    """Lo que se ve en el espejito: un patio de ocho plantas, redondo."""
    if lado < 100:
        return encoger(patio(112), lado / 112)
    dentro = hoja(lado, lado, (34, 40, 74, 255))
    d = ImageDraw.Draw(dentro)
    k = lado / 100
    for x, y in ((18, 14), (34, 8), (72, 10), (88, 18), (52, 6)):
        d.point((x * k, y * k), fill=(232, 228, 214, 255))
    techo = round(24 * k)
    for x, h in ((24, 12), (51, 15), (80, 10)):  # Antenas.
        x, h = x * k, h * k
        d.line((x, techo - h, x, techo), fill=(20, 18, 28, 255))
        for n in range(3):
            d.line((x - 5 + n, techo - h + n * 3, x + 5 - n, techo - h + n * 3), fill=(20, 18, 28, 255))
    fachada(d, (0, techo, lado, techo + round(72 * k) // 8 * 8), 8, 8)
    d.rectangle((0, techo - 1, lado, techo), fill=(120, 66, 56, 255))
    redondo = Image.new('L', (lado, lado), 0)
    ImageDraw.Draw(redondo).ellipse((0, 0, lado - 1, lado - 1), fill=255)
    return recortar(dentro, redondo)


def espejito(lado, mango):
    """El espejo de dentista, con su patio dentro."""
    e = hoja(lado + 8 + mango[0], lado + 8 + mango[1])
    d = ImageDraw.Draw(e)
    c, r = lado / 2 + 4, lado / 2 + 3
    a, b = (c + r * 0.6, c + r * 0.8), (c + r * 0.6 + mango[0], c + r * 0.8 + mango[1])
    grueso = max(3, lado // 14)
    d.line((*a, *b), fill=(40, 44, 58, 255), width=grueso + 3)
    d.line((*a, *b), fill=(176, 190, 200, 255), width=grueso)
    d.ellipse((c - r, c - r, c + r, c + r), fill=(40, 44, 58, 255))
    d.ellipse((c - r + 1, c - r + 1, c + r - 1, c + r - 1), fill=(196, 208, 216, 255))
    e.alpha_composite(patio(lado), (4, 4))
    d.arc((c - r + 6, c - r + 6, c + r - 6, c + r - 6), 195, 250, fill=(236, 244, 250, 255), width=max(1, lado // 50))
    return e


def espejo():
    """Dentro de la boca, entre dos muelas."""
    e = hoja(*PLANO, (44, 16, 28, 255))
    d = ImageDraw.Draw(e)
    d.ellipse((-20, 92, 364, 220), fill=(128, 58, 70, 255))
    d.ellipse((10, 100, 334, 210), fill=(150, 74, 84, 255))
    for x in (64, 280):
        d.rounded_rectangle((x - 46, 8, x + 46, 116), radius=22, fill=(138, 158, 156, 255))
        d.rounded_rectangle((x - 43, 10, x + 43, 111), radius=20, fill=(226, 236, 216, 255))
        d.arc((x - 28, 2, x + 28, 46), 20, 160, fill=(170, 186, 178, 255), width=3)
        d.line((x, 26, x, 60), fill=(170, 186, 178, 255), width=2)
    for x in (-6, 350):
        d.rounded_rectangle((x - 20, 14, x + 20, 104), radius=14, fill=(206, 218, 200, 255))
    e.alpha_composite(espejito(112, (40, 40)).crop((0, 0, 160, 138)), (112, 2))
    return e


def balcon(paquete, calcetin):
    """El segundo B, de cerca: el señor, los geranios, el tendedero y el alféizar que da a la lengua."""
    b = hoja(*PLANO, (176, 142, 104, 255))
    d = ImageDraw.Draw(b)
    oscuro, claro = (104, 74, 54, 255), (214, 196, 164, 255)
    for n, y in enumerate(range(4, 112, 12)):
        d.line((0, y, 344, y), fill=(160, 126, 90, 255))
        for x in range(n * 11 % 23, 344, 23):
            d.line((x, y, x, y + 12), fill=(160, 126, 90, 255))
    for x in (34, 288):  # Las ventanas de los demás.
        d.rectangle((x - 20, 34, x + 20, 72), fill=(48, 44, 62, 255), outline=oscuro, width=2)
        d.line((x, 34, x, 72), fill=oscuro)
        d.rectangle((x - 24, 72, x + 24, 75), fill=claro)
    d.rectangle((128, 24, 172, 98), fill=oscuro)  # El balcón.
    d.rectangle((131, 27, 169, 98), fill=(252, 226, 150, 255))
    d.line((150, 27, 150, 50), fill=(226, 192, 120, 255))
    d.rectangle((118, 96, 182, 101), fill=claro)
    d.line((118, 102, 182, 102), fill=oscuro)
    b.alpha_composite(figura(paquete, 'Vecino_calzoncillos'), (126, 50))
    for x in (*range(119, 138, 6), *range(163, 183, 6)):
        d.line((x, 78, x, 96), fill=(40, 36, 46, 255))
    d.line((119, 77, 137, 77), fill=(40, 36, 46, 255))
    d.line((163, 77, 181, 77), fill=(40, 36, 46, 255))
    d.rectangle((208, 46, 244, 86), fill=(72, 70, 96, 255), outline=oscuro, width=2)  # Y el alféizar del gato.
    d.line((226, 46, 226, 86), fill=oscuro)
    d.rectangle((200, 87, 254, 92), fill=claro)
    d.line((200, 93, 254, 93), fill=oscuro)
    d.line((0, 20, 344, 10), fill=(224, 220, 206, 255))
    for x, w, h, color in ((62, 17, 21, (92, 150, 196)), (84, 13, 15, (232, 228, 214)), (102, 11, 18, (214, 84, 92)),
                           (204, 15, 20, (236, 190, 92)), (250, 18, 16, (120, 176, 120)), (274, 12, 20, (232, 228, 214))):
        y = 20 - x // 34
        d.rectangle((x, y, x + w, y + h), fill=(*color, 255), outline=(40, 36, 46, 255))
        d.line((x + w // 2, y - 2, x + w // 2, y + 2), fill=(210, 150, 90, 255))
    b.alpha_composite(calcetin, (182, 13))
    d.ellipse((-60, 108, 404, 220), fill=(92, 38, 52, 255))  # La lengua.
    d.ellipse((-56, 111, 400, 220), fill=(150, 74, 84, 255))
    d.ellipse((60, 115, 290, 160), fill=(168, 88, 98, 255))
    return b


def calcetin_de(paquete):
    lamina = abrir(paquete, 'Intro_1_consulta_dentista_Mari_boca_patio_vecinos.png').crop((292, 18, 322, 69))
    salida = lamina.copy()
    for x in range(salida.width):
        for y in range(salida.height):
            r, g, b, _ = salida.getpixel((x, y))
            if not (r > b + 14 or r > 205 or (r > 150 and g > 150 and y > 10)):
                salida.putpixel((x, y), (0, 0, 0, 0))
    return salida.crop(salida.getbbox())


def gato_de(paquete):
    """El gato naranja de la lámina: lo suyo y su contorno, sin lo que tenía detrás."""
    lamina = abrir(paquete, 'Intro_1_consulta_dentista_Mari_boca_patio_vecinos.png').crop((60, 130, 102, 182))
    def es(x, y, blanco):
        if not (0 <= x < lamina.width and 0 <= y < lamina.height):
            return False
        r, g, b, _ = lamina.getpixel((x, y))
        return min(r, g, b) > 190 if blanco else r > 150 and 60 < g < 190 and b < 90
    naranja = {(x, y) for x in range(lamina.width) for y in range(lamina.height) if es(x, y, False)}
    blanco = {(x, y) for x in range(lamina.width) for y in range(lamina.height) if es(x, y, True)
              and any((x + i, y + j) in naranja for i in range(-6, 7) for j in range(-6, 7))}
    def suyo(x, y):
        return (x, y) in naranja or (x, y) in blanco
    gato = lamina.copy()
    for x in range(gato.width):
        for y in range(gato.height):
            cerca = sum(suyo(x + i, y + j) for i in range(-2, 3) for j in range(-2, 3))
            if not suyo(x, y) and cerca < 4:
                gato.putpixel((x, y), (0, 0, 0, 0))
    return gato.crop(gato.getbbox())


def consulta(paquete):
    abierta = boca(paquete)
    guardar(cara(abierta), 'boca-abierta')
    guardar(cara(cerrada(abierta)), 'boca-cerrada')
    mano, calcetin = guante(paquete), calcetin_de(paquete)
    # La mano y su espejo, en una pieza; y al retirarlo, con el calcetín colgado.
    def instrumental(con):
        pieza = hoja(230, 230)
        d = ImageDraw.Draw(pieza)  # El resto del brazo, hasta donde haga falta.
        d.polygon([(98, 106), (118, 92), (230, 190), (230, 230), (180, 230)], fill=(176, 186, 198, 255), outline=(28, 30, 40, 255))
        d.line((118, 120, 200, 222), fill=(140, 150, 166, 255), width=2)
        pieza.alpha_composite(espejito(42, (44, 40)), (4, 4))
        if con:
            pieza.alpha_composite(calcetin, (14, 42))
        pieza.alpha_composite(mano.crop((9, 0, 70, 82)).transpose(Image.FLIP_LEFT_RIGHT), (60, 38))
        return pieza.crop(pieza.getbbox())
    guardar(instrumental(False), 'espejito')
    guardar(instrumental(True), 'espejito-calcetin')
    guardar(espejo(), 'espejo')
    guardar(balcon(paquete, encoger(calcetin, 0.5)), 'balcon')
    guardar(gato_de(paquete), 'gato')


# ---------- 2. El mirador ----------

NOCHE = ((10, 12, 34), (34, 38, 78))


def cielo():
    """La noche despejada. El iris va aparte: solo se ve mientras se abre el párpado."""
    c = hoja(*PLANO)
    d = ImageDraw.Draw(c)
    for n in range(10):
        d.rectangle((0, n * 9, 344, 140), fill=(*mezcla(*NOCHE, n / 9), 255))
    azar = 7
    for n in range(120):
        azar = (azar * 1103515245 + 12345) % 2**31
        x, y, fuerte = azar % 344, (azar >> 9) % 78, n % 9 == 0
        d.point((x, y), fill=(232, 232, 226, 255) if n % 3 == 0 else (132, 138, 176, 255))
        if fuerte:
            d.line((x - 2, y, x + 2, y), fill=(232, 232, 226, 255))
            d.line((x, y - 2, x, y + 2), fill=(232, 232, 226, 255))
    return c


def iris():
    c = hoja(*PLANO)
    d = ImageDraw.Draw(c)
    centro = (172, 84)
    for r, color in ((118, (52, 46, 84)), (112, (74, 62, 96)), (96, (104, 82, 98)), (76, (140, 108, 94)), (58, (96, 72, 88))):
        d.ellipse((centro[0] - r, centro[1] - r, centro[0] + r, centro[1] + r), fill=(*color, 255))
    for n in range(72):
        giro = math.tau * n / 72
        a, b = 54 + n % 3 * 7, 92 + n % 5 * 5
        d.line((centro[0] + cos(giro) * a, centro[1] + sin(giro) * a, centro[0] + cos(giro) * b, centro[1] + sin(giro) * b),
               fill=(*((170, 132, 104) if n % 2 else (62, 48, 78)), 255))
    d.ellipse((centro[0] - 46, centro[1] - 46, centro[0] + 46, centro[1] + 46), fill=(6, 6, 18, 255))
    d.ellipse((134, 46, 148, 58), fill=(226, 226, 222, 255))
    return c


def parpado():
    """Tan ancho como el horizonte, con sus pestañas."""
    c = hoja(344, 150)
    d = ImageDraw.Draw(c)
    piel, pliegue, borde = (26, 22, 44), (40, 34, 62), (12, 10, 24)
    def orilla(x, baja=0):
        return 118 - ((x - 172) / 172) ** 2 * 44 + baja
    for x in range(344):
        d.line((x, 0, x, orilla(x)), fill=(*piel, 255))
        d.line((x, orilla(x, -5), x, orilla(x)), fill=(*borde, 255))
        for sube in (22, 23, 46, 78):
            y = orilla(x, -sube - (x - 172) ** 2 // 2400)
            if y > 0:
                c.putpixel((x, round(y)), (*pliegue, 255))
    for x in range(8, 344, 9):
        y, lejos = orilla(x), (x - 172) / 172
        for w in range(3):
            d.line((x + w, y - 1, x + lejos * 22 + 1, y + 24 - abs(lejos) * 6), fill=(*borde, 255))
    return c


def mirador(paquete):
    """La baranda y la pareja, de espaldas, con las montañas al fondo. Sin cielo."""
    lamina = abrir(paquete, 'Intro_2_turistas_mirador_flash_estrellas_parpado_h.png')
    m = hoja(*PLANO)
    d = ImageDraw.Draw(m)
    for color, alto, paso in (((24, 26, 58), 48, 41), ((18, 18, 40), 58, 67)):
        puntos = [(x, alto + (x * 7 // paso) % 9 - (6 if (x // paso) % 2 else 0)) for x in range(0, 345 + paso, paso // 2)]
        d.polygon([(0, 140), *puntos, (344, 140)], fill=(*color, 255))
    liso = lamina.crop((165, 116, 228, 192))
    for x in range(0, 344, 60):
        m.alpha_composite(liso.crop((0, 0, 60, 76)), (x, 64))
    for quien, corre in (
        ([(88, 192), (89, 175), (96, 169), (101, 168), (104, 150), (104, 130), (108, 121), (118, 117), (130, 118), (138, 124), (141, 133),
          (150, 134), (152, 148), (156, 160), (160, 178), (161, 192)], 8),
        ([(243, 117), (250, 112), (262, 112), (272, 114), (271, 104), (275, 93), (272, 88), (290, 85), (312, 85), (322, 90), (329, 98), (333, 110),
          (332, 122), (326, 135), (326, 150), (344, 156), (344, 192), (229, 192), (231, 172), (236, 156), (240, 148), (242, 135)], -56),
    ):
        pegar(m, recortar(lamina, poligono(lamina.size, quien)), corre, -52)
    return m


def pegar(sobre, pieza, x, y):
    """Como alpha_composite, pero la pieza se puede salir por cualquier lado."""
    caja = (max(0, -x), max(0, -y), min(pieza.width, sobre.width - x), min(pieza.height, sobre.height - y))
    sobre.alpha_composite(pieza.crop(caja), (max(0, x), max(0, y)))


def foto_arriba():
    """La pantalla de la cámara. La foto está hecha desde encima de ellos."""
    f = hoja(*PLANO, (16, 16, 22, 255))
    d = ImageDraw.Draw(f)
    d.rounded_rectangle((50, -20, 294, 160), radius=14, fill=(44, 46, 56, 255), outline=(80, 84, 96, 255))
    d.ellipse((270, 20, 286, 36), fill=(26, 27, 34, 255), outline=(80, 84, 96, 255))
    d.ellipse((270, 50, 286, 66), fill=(120, 40, 44, 255), outline=(80, 84, 96, 255))
    d.rectangle((68, 6, 260, 134), fill=(8, 8, 12, 255))
    d.rectangle((72, 10, 256, 130), fill=(92, 92, 108, 255))
    for x in range(72, 257, 23):  # Las losas del mirador.
        d.line((x, 10, x, 130), fill=(74, 74, 92, 255))
    for y in range(28, 130, 23):
        d.line((72, y, 256, y), fill=(74, 74, 92, 255))
    d.rectangle((72, 10, 256, 24), fill=(18, 18, 40, 255))
    d.rectangle((72, 25, 256, 29), fill=(150, 146, 160, 255))
    d.line((72, 30, 256, 30), fill=(40, 38, 54, 255))
    def desde_encima(x, pelo, brillo, largo, ropa):
        d.ellipse((x - 30, 62, x + 30, 92), fill=(*ropa, 255), outline=(10, 10, 16, 255))
        if largo:
            d.ellipse((x - 15, 58, x + 15, 100), fill=(*pelo, 255), outline=(10, 10, 16, 255))
        d.ellipse((x - 17, 48, x + 17, 86), fill=(*pelo, 255), outline=(10, 10, 16, 255))
        for n in range(5):  # El remolino de la coronilla.
            d.arc((x - 13 + n * 2, 52 + n * 2, x + 13 - n * 2, 82 - n * 3), 30 + n * 70, 200 + n * 70, fill=(*brillo, 255))
        d.point((x, 66), fill=(214, 170, 140, 255))
        d.point((x + 1, 66), fill=(214, 170, 140, 255))
    desde_encima(132, (44, 30, 40), (92, 64, 74), True, (98, 74, 110))
    desde_encima(196, (30, 28, 36), (78, 74, 92), False, (54, 70, 104))
    d.rectangle((172, 42, 192, 54), fill=(20, 20, 26, 255), outline=(150, 146, 160, 255))  # Su cámara, en las manos.
    d.ellipse((167, 46, 174, 56), fill=(214, 160, 126, 255))
    d.ellipse((190, 46, 197, 56), fill=(214, 160, 126, 255))
    return f


def mirador_entero(paquete):
    guardar(cielo(), 'cielo')
    guardar(iris(), 'iris')
    guardar(parpado(), 'parpado')
    guardar(mirador(paquete), 'mirador')
    guardar(foto_arriba(), 'foto-arriba')


# ---------- 3. La empresa ----------

# Película de archivo: todo, entre estos dos colores.
SEPIA = ((28, 20, 18), (236, 214, 170))


def de_archivo(imagen):
    return cambiada(imagen, lambda r, g, b: mezcla(*SEPIA, ((r * 3 + g * 6 + b) / 2550) ** 0.85))


def sello():
    """El círculo blanco del flash, vuelto sello dorado."""
    c = hoja(97, 97)
    d = ImageDraw.Draw(c)
    puntas = []
    for n in range(48):
        r, giro = (48 if n % 2 else 44), math.tau * n / 48
        puntas.append((48 + cos(giro) * r, 48 + sin(giro) * r))
    d.polygon(puntas, fill=(226, 176, 74, 255), outline=(122, 82, 30, 255))
    d.ellipse((9, 9, 87, 87), fill=(248, 212, 118, 255), outline=(160, 112, 44, 255))
    d.ellipse((15, 15, 81, 81), fill=(226, 176, 74, 255), outline=(160, 112, 44, 255))
    d.arc((11, 11, 85, 85), 190, 290, fill=(255, 244, 200, 255), width=2)
    letras = {'P': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
              'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
              'C': ['.####', '#....', '#....', '#....', '#....', '#....', '.####']}
    for n, letra in enumerate('PEC'):
        for y, fila in enumerate(letras[letra]):
            for x, punto in enumerate(fila):
                if punto == '#':
                    a, b = 19 + n * 21 + x * 3, 38 + y * 3
                    d.rectangle((a + 1, b + 1, a + 4, b + 4), fill=(122, 82, 30, 255))
        for y, fila in enumerate(letras[letra]):
            for x, punto in enumerate(fila):
                if punto == '#':
                    a, b = 19 + n * 21 + x * 3, 38 + y * 3
                    d.rectangle((a, b, a + 2, b + 2), fill=(96, 60, 22, 255))
    return c


def destello():
    c = hoja(97, 97)
    ImageDraw.Draw(c).ellipse((3, 3, 93, 93), fill=(255, 255, 255, 255))
    return c


def empresa(paquete):
    guardar(destello(), 'destello')
    lamina = abrir(paquete, 'Intro_3_oficina_estatal_tres_mesas_complejo_costa.png')
    guardar(sello(), 'sello')
    # Al principio, por la ventana no había nada. El sello que flotaba, fuera.
    oficina = lamina.copy()
    d = ImageDraw.Draw(oficina)
    pared = lamina.getpixel((310, 40))
    for y in range(0, 97):
        for x in range(222, 318):
            r, g, b, _ = lamina.getpixel((x, y))
            if y < 70 or not (r + g + b < 30 or (80 <= y and 248 < x < 284)):
                oficina.putpixel((x, y), pared)
    def cristal(x0, x1):
        for x in range(x0, x1):
            for y in range(16, 80):
                r, g, b, _ = lamina.getpixel((x, y))
                cabeza = x in range(70, 92) or x in range(160, 184) or x in range(256, 273 if y < 73 else 280)
                if y < 70 or not cabeza or r + g + b > 60:
                    tono = (190, 198, 208) if y < 52 else (128, 138, 144) if (x + y * 3) % 17 else (158, 166, 170)
                    oficina.putpixel((x, y), (*tono, 255))
    for x0, x1 in ((60, 118), (122, 221), (226, 282), (320, 344)):
        cristal(x0, x1)
    for x in (221, 282):
        oficina.paste(lamina.crop((118, 12, 122, 84)), (x, 12))
    d.line((226, 13, 283, 13), fill=lamina.getpixel((150, 13)))
    d.rectangle((222, 80, 285, 82), fill=lamina.getpixel((130, 80)))
    for x in range(256, 281):
        for y in range(70 if x < 273 else 73, 84):
            if sum(lamina.getpixel((x, y))[:3]) < 30:
                oficina.putpixel((x, y), NEGRO)
    guardar(de_archivo(oficina.crop((0, 10, 344, 150))), 'oficina')

    # Y el complejo de la ventana, repetido hasta ocupar la costa entera.
    vista = lamina.crop((123, 16, 221, 79))
    ImageDraw.Draw(vista).rectangle((43, 53, 59, 63), fill=vista.getpixel((38, 58)))  # Alguien, de espaldas.
    c = hoja(*PLANO, vista.getpixel((2, 2)))
    d = ImageDraw.Draw(c)
    d.rectangle((0, 58, 344, 140), fill=(20, 82, 148, 255))
    for n in range(-1, 4):
        pieza = vista if n % 2 else vista.transpose(Image.FLIP_LEFT_RIGHT)
        pegar(c, pieza, 25 + n * 98, 32)
    d.rectangle((0, 95, 344, 101), fill=(222, 200, 150, 255))
    d.line((0, 102, 344, 102), fill=(190, 226, 232, 255))
    d.rectangle((0, 103, 344, 140), fill=(36, 118, 186, 255))
    for n in range(60):
        x, y = n * 97 % 344, 106 + n * 31 % 33
        d.line((x, y, x + 5 + n % 9, y), fill=(92, 170, 214, 255) if n % 2 else (20, 82, 148, 255))
    guardar(c, 'costa')


# ---------- 4. La vitrina ----------

TECHO = 8  # Filas de la lámina que se quedan por encima del plano.


def es_carne(c):
    return c[0] > c[1] + 4 and c[0] >= c[2] - 2 and c[0] > 70


def solo_carne(imagen, caja, ademas=()):
    """Una mano suelta: la piel y el contorno que la toca."""
    trozo = imagen.crop(caja)
    piel = {(x, y) for x in range(trozo.width) for y in range(trozo.height) if es_carne(trozo.getpixel((x, y)))}
    piel |= {(x - caja[0], y - caja[1]) for x, y in ademas}
    salida = hoja(*trozo.size)
    for x in range(trozo.width):
        for y in range(trozo.height):
            cerca = any((x + i, y + j) in piel for i in (-1, 0, 1) for j in (-1, 0, 1))
            if (x, y) in piel or cerca and sum(trozo.getpixel((x, y))[:3]) < 110:
                salida.putpixel((x, y), trozo.getpixel((x, y)))
    return salida


def vitrina(paquete):
    lamina = abrir(paquete, 'Intro_4_mano_cortada_vitrina_anillo_boda_vigilante.png')
    fondo = muro(344, 192, (46, 48, 66), (24, 24, 38), (74, 84, 100), fila=37, ladrillo=58, desde=-16)
    caja = poligono(lamina.size, [(36, 0), (150, 0), (150, 25), (146, 28), (146, 135), (151, 138), (151, 192), (36, 192), (36, 138), (41, 134), (41, 28), (36, 25)])
    fondo.alpha_composite(recortar(lamina, caja))
    anillo = [(x, y) for x in range(95, 105) for y in range(92, 98) if lamina.getpixel((x, y))[2] > lamina.getpixel((x, y))[0] + 8]
    mano = solo_carne(lamina, (66, 66, 122, 139), anillo)
    guardar(mano.crop((0, 0, 56, 71)), 'mano-anillo')
    d = ImageDraw.Draw(fondo)
    for x in range(mano.width):
        for y in range(mano.height):
            if any(0 <= x + i < mano.width and 0 <= y + j < mano.height and mano.getpixel((x + i, y + j))[3] for i in (-1, 0, 1) for j in (-1, 0, 1)):
                fondo.putpixel((66 + x, 66 + y), lamina.getpixel((119, 66 + y)))
    d.ellipse((75, 127, 108, 140), fill=(88, 110, 130, 255), outline=(150, 190, 206, 255))
    d.ellipse((81, 129, 102, 137), fill=(40, 42, 62, 255))
    # El reloj de fichar: con una tarjeta, hasta ella cumple horario.
    d.rectangle((111, 110, 121, 131), fill=(58, 52, 50, 255), outline=NEGRO)
    d.ellipse((113, 112, 119, 118), fill=(226, 222, 200, 255))
    d.line((116, 115, 116, 113), fill=NEGRO)
    d.line((113, 122, 119, 122), fill=NEGRO)
    guardar(fondo.crop((0, TECHO, 344, TECHO + 140)), 'vitrina')
    cartel = hoja(118, 36, (236, 226, 196, 255))
    dc = ImageDraw.Draw(cartel)
    dc.rectangle((0, 0, 117, 35), outline=(40, 26, 26, 255))
    dc.rectangle((2, 2, 115, 33), outline=(176, 46, 42, 255))
    for x in (5, 112):
        dc.point((x, 5), fill=(90, 90, 100, 255))
        dc.point((x, 30), fill=(90, 90, 100, 255))
    guardar(cartel, 'cartel')
    tarjeta = hoja(8, 13, (222, 200, 150, 255))
    dt = ImageDraw.Draw(tarjeta)
    dt.rectangle((0, 0, 7, 12), outline=(110, 84, 50, 255))
    for y in (3, 5, 7, 9):
        dt.line((2, y, 5, y), fill=(150, 122, 84, 255))
    guardar(tarjeta, 'tarjeta')

    cuerpo = [(222, 21), (231, 13), (240, 12), (250, 14), (274, 25), (279, 30), (274, 36), (271, 37), (271, 48), (268, 57), (271, 66), (294, 74), (302, 82),
              (307, 98), (314, 124), (316, 133), (314, 144), (311, 145), (311, 192), (225, 192), (227, 166), (222, 166), (221, 140), (229, 136), (226, 104)]
    brazo = [(226, 104), (209, 108), (200, 111), (189, 110), (180, 102), (178, 97), (180, 93), (175, 75), (168, 63), (159, 51), (159, 46), (163, 38), (168, 33),
             (182, 34), (184, 45), (187, 53), (190, 49), (196, 48), (196, 52), (194, 61), (190, 70), (197, 80), (203, 81), (226, 69)]
    cara_ = [(239, 67), (231, 57), (230, 49), (222, 47), (226, 39), (228, 30)]
    reloj = lamina.crop((296, 158, 310, 172))
    def con_reloj(imagen, x, y):
        correa = ImageDraw.Draw(imagen)
        correa.line((x - 3, y + 8, x + 15, y + 3), fill=(24, 26, 34, 255), width=4)
        esfera = Image.new('L', reloj.size, 0)
        ImageDraw.Draw(esfera).ellipse((3, 1, 13, 11), fill=255)
        imagen.alpha_composite(recortar(reloj, esfera), (x - 1, y))
        return imagen
    def guardia(puntos):
        suelta = perfilada(recortar(lamina, poligono(lamina.size, puntos).filter(ImageFilter.MaxFilter(7))), 7)
        if puntos == cuerpo + cara_:  # El hombro que tapaba el brazo.
            entero = hoja(*lamina.size)
            ImageDraw.Draw(entero).polygon([(227, 71), (240, 67), (242, 100), (228, 100)], fill=(50, 58, 80, 255))
            entero.alpha_composite(suelta)
            return entero
        return suelta
    saluda = con_reloj(guardia(cuerpo + brazo + cara_), 178, 71)
    guardar(saluda.crop((156, TECHO, 320, TECHO + 140)), 'vigilante-saluda')
    nueva = solo_carne(lamina, (156, 32, 200, 92))
    nueva = con_reloj(nueva, 22, 39)
    # Con ganas: los dedos, hacia el reloj.
    guardar(nueva.crop(nueva.getbbox()), 'mano-reloj')
    # Con el brazo quieto: el otro, del revés. Así lleva el reloj donde tiene que ser.
    brazo_izq = [(281, 74), (294, 72), (302, 82), (307, 98), (314, 124), (317, 133), (315, 145), (311, 145), (311, 192), (288, 192), (291, 166), (290, 146), (289, 126), (284, 110)]
    colgado = guardia(brazo_izq).crop((280, 70, 320, 192)).transpose(Image.FLIP_LEFT_RIGHT)
    quieto = guardia(cuerpo + cara_)
    quieto.alpha_composite(colgado, (200, 70))
    guardar(quieto.crop((156, TECHO, 320, TECHO + 140)), 'vigilante')
    manga = guardia(cuerpo + cara_)
    dm = ImageDraw.Draw(manga)
    dm.polygon([(226, 70), (236, 72), (233, 92), (230, 104), (228, 122), (211, 125), (209, 108), (214, 84)], fill=(66, 76, 98, 255), outline=NEGRO)
    dm.polygon([(227, 74), (232, 76), (229, 94), (224, 118), (219, 119), (222, 96)], fill=(50, 58, 80, 255))
    dm.line((214, 92, 223, 100), fill=(40, 44, 64, 255))
    dm.line((212, 106, 220, 111), fill=(40, 44, 64, 255))
    dm.polygon([(209, 113), (229, 110), (230, 126), (210, 129)], fill=(76, 88, 112, 255), outline=NEGRO)
    dm.ellipse((210, 122, 230, 133), fill=(76, 88, 112, 255), outline=NEGRO)
    dm.ellipse((213, 124, 227, 131), fill=(8, 8, 14, 255))
    guardar(manga.crop((156, TECHO, 320, TECHO + 140)), 'vigilante-manga')


# ---------- 5 y 6. La familia y los tres ----------

SUELO = 104  # Donde pisa todo el mundo: por debajo va el texto.
HUECO_PORTAL = (136, 36, 208, 100)


def portal(abierto):
    """La fachada de una casa cualquiera, de día. Cerrada o con el portal abierto de par en par."""
    c = hoja(*PLANO, (150, 92, 76, 255))
    d = ImageDraw.Draw(c)
    for n, y in enumerate(range(0, 90, 6)):
        d.line((0, y, 344, y), fill=(128, 76, 64, 255))
        for x in range(n % 2 * 7, 344, 14):
            d.line((x, y, x, y + 6), fill=(128, 76, 64, 255))
    piedra, sombra = (206, 196, 176, 255), (150, 140, 126, 255)
    d.rectangle((0, 84, 344, 100), fill=piedra)
    d.line((0, 84, 344, 84), fill=sombra)
    for x in range(10, 344, 32):
        d.line((x, 85, x, 100), fill=sombra)
    for x in (22, 78, 266, 322):  # Ventanas con sus visillos.
        d.rectangle((x - 17, 22, x + 17, 68), fill=piedra, outline=sombra)
        d.rectangle((x - 13, 26, x + 13, 66), fill=(96, 128, 148, 255))
        d.polygon([(x - 13, 26), (x - 1, 26), (x - 13, 52)], fill=(222, 218, 206, 255))
        d.polygon([(x + 13, 26), (x + 1, 26), (x + 13, 52)], fill=(222, 218, 206, 255))
        d.line((x, 26, x, 66), fill=piedra, width=2)
        d.rectangle((x - 19, 67, x + 19, 71), fill=piedra, outline=sombra)
    x0, y0, x1, y1 = HUECO_PORTAL
    d.rectangle((x0 - 7, y0 - 9, x1 + 7, y1), fill=piedra, outline=sombra)
    d.rectangle((x0 - 10, y0 - 12, x1 + 10, y0 - 7), fill=piedra, outline=sombra)
    d.rectangle((x0, y0, x1, y1), fill=(20, 16, 20, 255))
    puerta, veta = (136, 168, 178, 255), (88, 116, 130, 255)
    medio = (x0 + x1) // 2
    if abierto:
        for n in range(6):  # Luz de escalera, al fondo.
            d.rectangle((x0 + 12 + n * 3, y0 + 4 + n * 2, x1 - 12 - n * 3, y1), fill=(*mezcla((34, 26, 26), (122, 92, 62), n / 5), 255))
        for a, b in ((x0, x0 + 9), (x1 - 9, x1)):  # Las hojas, de canto.
            d.polygon([(a, y0), (b, y0 + 5) if a == x0 else (b, y0), (b, y1 - 4) if a == x0 else (b, y1), (a, y1) if a == x0 else (a, y1 - 4)]
                      if a == x0 else [(a, y0 + 5), (b, y0), (b, y1), (a, y1 - 4)], fill=puerta, outline=veta)
    else:
        for a, b in ((x0 + 1, medio - 1), (medio + 1, x1 - 1)):
            d.rectangle((a, y0 + 1, b, y1), fill=puerta, outline=veta)
            d.rectangle((a + 5, y0 + 6, b - 5, y0 + 30), fill=(206, 222, 224, 255), outline=veta)
            d.rectangle((a + 5, y0 + 37, b - 5, y1 - 7), outline=veta)
        d.rectangle((medio - 5, y0 + 33, medio - 3, y0 + 39), fill=(226, 176, 74, 255))
        d.rectangle((medio + 3, y0 + 33, medio + 5, y0 + 39), fill=(226, 176, 74, 255))
    d.rectangle((x1 + 12, 58, x1 + 20, 72), fill=(190, 184, 172, 255), outline=sombra)  # Portero automático.
    for y in (61, 64, 67):
        d.line((x1 + 14, y, x1 + 18, y), fill=(70, 66, 64, 255))
    d.rectangle((x0 - 12, y1 - 1, x1 + 12, y1 + 3), fill=(222, 214, 196, 255), outline=sombra)
    d.rectangle((0, 101, 344, 140), fill=(140, 138, 140, 255))
    d.rectangle((x0 - 12, y1 - 1, x1 + 12, y1 + 3), fill=(222, 214, 196, 255), outline=sombra)
    for n, y in enumerate((110, 122)):
        d.line((0, y, 344, y), fill=(118, 116, 120, 255))
        for x in range(n * 15, 344, 30):
            d.line((x, y - 9, x, y), fill=(118, 116, 120, 255))
    d.rectangle((0, 124, 344, 128), fill=(186, 184, 182, 255))
    d.rectangle((0, 129, 344, 140), fill=(66, 66, 74, 255))
    return c


def cinta(d, a, b, ancho=5):
    """Cinta de precinto de un punto a otro, blanca y roja."""
    largo = math.dist(a, b)
    dx, dy = (b[0] - a[0]) / largo, (b[1] - a[1]) / largo
    px, py = -dy * ancho / 2, dx * ancho / 2
    for n in range(0, math.ceil(largo), 5):
        m = min(largo, n + 5)
        p, q = (a[0] + dx * n, a[1] + dy * n), (a[0] + dx * m, a[1] + dy * m)
        d.polygon([(p[0] + px, p[1] + py), (q[0] + px, q[1] + py), (q[0] - px, q[1] - py), (p[0] - px, p[1] - py)],
                  fill=(206, 50, 46, 255) if n // 5 % 2 else (238, 234, 224, 255))


def de_espaldas(persona):
    """El único que mira a la familia: donde tenía la cara, la nuca, y sin insignias."""
    c = persona.copy()
    px = c.load()
    for y in range(c.height):
        piel = [x for x in range(c.width) if px[x, y][3] and px[x, y][0] > px[x, y][1] + 12]
        if 7 < y < 15 and piel:
            for x in range(min(piel), max(piel) + 1):
                px[x, y] = (34, 29, 33, 255) if y < 13 else (118, 78, 62, 255)
            continue
        for x in range(c.width):
            r, g, b, a = px[x, y]
            if not a or r < g + 12:
                continue
            if y < 8:
                px[x, y] = (44, 50, 64, a)
            elif 18 < y < 30 and 14 < x < 34:
                px[x, y] = (44, 50, 64, a)
    return c


def mas_grande(imagen, talla):
    """Un poco, sin que se le noten los escalones."""
    return encoger(al_triple(imagen), talla / 3)


def madre_sola(madre_hija):
    """La misma madre, sin nadie encima y con una mano hacia la de su hija."""
    c = madre_hija.copy()
    d = ImageDraw.Draw(c)
    d.rectangle((0, 0, 47, 9), fill=(0, 0, 0, 0))
    for x0, x1 in ((0, 16), (29, 47)):
        d.rectangle((x0, 0, x1, 21), fill=(0, 0, 0, 0))
    d.line((19, 9, 26, 9), fill=(18, 14, 18, 255))
    abrigo, orilla, piel = (44, 46, 42, 255), (12, 12, 20, 255), (196, 126, 92, 255)
    d.rectangle((13, 20, 17, 32), fill=abrigo, outline=orilla)
    d.rectangle((14, 33, 16, 35), fill=piel, outline=orilla)
    d.polygon([(28, 20), (30, 20), (38, 25), (36, 29), (28, 25)], fill=abrigo, outline=orilla)
    d.rectangle((37, 26, 40, 29), fill=piel, outline=orilla)
    return c


def en_sombra(persona, filas):
    """De hombros para arriba, a oscuras: todavía no se les ve la cara."""
    c = persona.copy()
    px = c.load()
    for y in range(c.height):
        t = min(1, max(0, (filas + 6 - y) / 10))
        for x in range(c.width):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (*mezcla((r, g, b), (16, 13, 18), t * 0.94), a)
    return c


def familia(paquete):
    guardar(portal(False), 'portal')
    guardar(portal(True), 'portal-abierto')
    x0, y0, x1, y1 = HUECO_PORTAL
    entera, cortada = hoja(*PLANO), hoja(*PLANO)
    for imagen, entero in ((entera, True), (cortada, False)):
        d = ImageDraw.Draw(imagen)
        if entero:
            cinta(d, (x0 - 8, y0 + 2), (x1 + 8, y0 + 34))
            cinta(d, (x0 - 8, y0 + 34), (x1 + 8, y0 + 2))
        else:
            cinta(d, (x0 - 8, y0 + 2), (x0 - 1, y0 + 30))
            cinta(d, (x0 - 8, y0 + 34), (x0 - 4, y0 + 58))
            cinta(d, (x1 + 8, y0 + 34), (x1 + 3, y0 + 60))
            cinta(d, (x1 + 8, y0 + 2), (x1 + 2, y0 + 28))
    caja = (x0 - 14, y0 - 2, x1 + 14, y1 + 2)
    guardar(entera.crop(caja), 'precinto')
    guardar(cortada.crop(caja), 'precinto-cortado')
    # El cabo que se ha quedado en la mano de la niña: a hombros, en el suelo y suelto.
    for nombre, a, b in (('cabo-hombros', (38, 3), (3, 15)), ('cabo-mano', (30, 3), (3, 29)), ('cabo-suelto', (5, 3), (3, 44))):
        tira = hoja(44, 48)
        cinta(ImageDraw.Draw(tira), a, b, 4)
        guardar(tira.crop(tira.getbbox()), nombre)
    brazo = hoja(30, 9)  # Una manga de bata y una mano.
    d = ImageDraw.Draw(brazo)
    d.rectangle((0, 1, 22, 7), fill=(232, 236, 240, 255), outline=(24, 24, 34, 255))
    d.line((2, 6, 21, 6), fill=(176, 188, 204, 255))
    d.rectangle((22, 2, 28, 6), fill=(236, 184, 152, 255), outline=(24, 24, 34, 255))
    guardar(brazo, 'brazo-bata')
    baston = hoja(34, 30)
    d = ImageDraw.Draw(baston)
    d.line((1, 28, 32, 2), fill=(10, 10, 16, 255), width=4)
    d.line((2, 27, 31, 3), fill=(70, 72, 86, 255))
    d.ellipse((28, 0, 33, 5), fill=(190, 196, 210, 255), outline=(10, 10, 16, 255))
    guardar(baston, 'baston')
    madre = figura(paquete, 'Madre_portal')
    guardar(mas_grande(madre, 1.25), 'madre-hija')
    guardar(mas_grande(madre_sola(madre), 1.25), 'madre')
    guardar(encoger(figura(paquete, 'Hija_portal'), 0.7), 'hija')
    guardar(de_espaldas(figura(paquete, 'Empleado_PEC')), 'empleado')
    for quien in ('Fluxor', 'Pristel', 'Crawly'):
        vestido = con_su_ropa(figura(paquete, quien), quien.lower())
        guardar(en_sombra(vestido, 18), f'{quien.lower()}-sombra')


def busto(nombre, alto):
    """De cintura para arriba, con el mismo dibujo y tamaño que en combate."""
    tira = Image.open(RAIZ / f'personajes/{nombre}/frente-idle.png').convert('RGBA').crop((0, 0, 112, 112))
    tira = tira.crop(tira.getbbox())
    return tira.crop((0, 0, tira.width, alto))


def fichas(paquete):
    """La foto de personal de cada uno, y la de la comida de empresa con el resto recortado fatal."""
    restos = [mas_grande(figura(paquete, quien), 1.5) for quien in ('Oficinista_estatal', 'Empleado_PEC', 'Dentista', 'Mari')]
    for n, quien in enumerate(('fluxor', 'pristel', 'crawly')):
        foto = hoja(58, 62, (238, 232, 214, 255))
        d = ImageDraw.Draw(foto)
        d.rectangle((0, 0, 57, 61), outline=(120, 108, 88, 255))
        dentro = hoja(50, 48, (126, 142, 156, 255))
        di = ImageDraw.Draw(dentro)
        for y in range(4, 48, 8):  # La pared de medir.
            di.line((0, y, 50, y), fill=(108, 124, 140, 255))
        b = busto(quien, 46)
        pegar(dentro, b, 25 - b.width // 2, 5)
        foto.paste(dentro, (4, 4))
        guardar(foto, f'ficha-{quien}')

        comida = hoja(58, 62, (238, 232, 214, 255))
        dentro = hoja(50, 48, (206, 168, 108, 255))
        di = ImageDraw.Draw(dentro)
        di.rectangle((0, 0, 50, 20), fill=(226, 200, 150, 255))
        for x in range(0, 50, 10):  # Banderitas.
            di.polygon([(x, 2), (x + 8, 2), (x + 4, 9)], fill=((206, 64, 58, 255), (70, 128, 160, 255), (232, 184, 72, 255))[x // 10 % 3])
        di.line((0, 2, 50, 2), fill=(110, 84, 50, 255))
        # Los de al lado, a medias: tijera y prisa.
        izquierda, derecha = restos[n], restos[(n + 1) % 4]
        pegar(dentro, izquierda, -36 + n * 2, 4)
        pegar(dentro, derecha, 14, 4 + n)
        corte = (250, 248, 240, 255)
        di.polygon([(0, 0), (4, 0), (2, 8), (9, 13), (1, 20), (3, 48), (0, 48)] if n != 1 else [(0, 6), (12, 11), (8, 17), (13, 24), (5, 27), (0, 27)], fill=corte)
        di.polygon([(50, 4), (40, 9), (43, 15), (37, 22), (44, 27), (50, 26)] if n != 2 else [(50, 0), (46, 0), (48, 12), (42, 19), (47, 30), (44, 48), (50, 48)], fill=corte)
        pegar(dentro, b, 25 - b.width // 2 + (1 - n), 7)
        di.rectangle((6, 42, 44, 48), fill=(232, 232, 226, 255))  # El mantel, con lo que quedaba.
        for x in (12, 30):
            di.ellipse((x, 42, x + 9, 46), fill=(196, 120, 60, 255), outline=(140, 84, 44, 255))
        comida.paste(dentro, (4, 4))
        ImageDraw.Draw(comida).rectangle((0, 0, 57, 61), outline=(120, 108, 88, 255))
        guardar(comida, f'comida-{quien}')
    # La locutora: el retrato institucional de los subtítulos, y el mismo plano para el televisor.
    for nombre, ancho, alto, arriba, talla in (('locutora', 48, 48, 5, 1.5), ('locutora-plano', 220, 92, 10, 3)):
        ella = sin_motas(figura(paquete, 'Oficinista_estatal'), 12)
        d = ImageDraw.Draw(ella)  # De premio a la cercanía.
        d.point([(29, 3), (28, 4)], fill=(0, 0, 0, 0))
        tez, labio, ceja = (229, 184, 152, 255), (184, 78, 72, 255), (58, 34, 38, 255)
        d.rectangle((20, 11, 27, 12), fill=tez)
        d.rectangle((20, 14, 27, 14), fill=tez)
        d.point([(21, 10), (22, 10), (25, 10), (26, 10)], fill=ceja)
        d.point([(23, 10), (24, 10), (20, 13), (27, 13)], fill=tez)
        d.line((22, 16, 25, 16), fill=(250, 244, 236, 255))
        d.point([(21, 15), (26, 15), (23, 17), (24, 17)], fill=labio)
        ella = mas_grande(ella, talla)
        ella = ella.crop(ella.getbbox())
        plano = hoja(ancho, alto, (30, 54, 92, 255))
        d = ImageDraw.Draw(plano)
        for n in range(6):
            d.ellipse((ancho / 2 - 44 + n * 7, arriba + 6 + n * 5, ancho / 2 + 44 - n * 7, arriba + 92 - n * 6), fill=(*mezcla((30, 54, 92), (92, 138, 180), (n + 1) / 6), 255))
        pegar(plano, ella, (ancho - ella.width) // 2, arriba)
        if nombre == 'locutora':
            d.rectangle((0, 0, ancho - 1, alto - 1), outline=(226, 176, 74, 255))
        guardar(plano, nombre)


# ---------- 7. El tren ----------

def tren(paquete):
    lamina = abrir(paquete, 'Intro_7_televisor_vagon_tren_noche_carpeta_billete.png')
    carpeta = encoger(abrir(paquete, 'Carpeta_billete_clip'), 0.5)
    d = ImageDraw.Draw(lamina)
    mesa = lamina.getpixel((130, 116))
    for x in range(136, 176):  # Sobre la mesa, la carpeta y no un fajo de dinero.
        for y in range(93, 121):
            if y > 93 + max(0, (x - 168)) and abs(x - 155) < 20:
                lamina.putpixel((x, y), mesa)
    pantalla = poligono(lamina.size, [(114, 66), (142, 54), (142, 82), (114, 95)])
    apagada = lamina.copy()
    apagada.paste(Image.new('RGBA', lamina.size, (16, 22, 30, 255)), (0, 0), pantalla)
    d = ImageDraw.Draw(apagada)
    d.line((118, 72, 124, 69), fill=(70, 84, 96, 255))
    d.line((118, 75, 121, 73), fill=(70, 84, 96, 255))
    encendida = lamina.copy()
    plano = Image.open(DESTINO / 'locutora-plano.png').convert('RGBA')
    for x in range(114, 143):  # Ella, en la pantalla, que está de lado.
        for y in range(50, 98):
            if pantalla.getpixel((x, y)):
                arriba = 66 - (x - 114) * 12 / 28
                u, v = (x - 114) / 28, (y - arriba) / 29
                encendida.putpixel((x, y), plano.getpixel((round(66 + u * 88), min(91, max(0, round(8 + v * 80))))))
    for nombre, imagen in (('vagon-tele', encendida), ('vagon-tele-apagada', apagada)):
        imagen.alpha_composite(carpeta, (132, 86))
        guardar(imagen.crop((0, 18, 344, 158)), nombre)
    mano = solo_carne(abrir(paquete, 'Intro_4_mano_cortada_vitrina_anillo_boda_vigilante.png'), (156, 32, 200, 92))
    guardar(mano.crop(mano.getbbox()), 'mano')

    # Los tres, sentados, con la noche pasando por las ventanillas.
    azul, hueso, linea = (30, 40, 56, 255), (104, 110, 112, 255), (12, 16, 26, 255)
    c = hoja(*PLANO, azul)
    d = ImageDraw.Draw(c)
    for y in (4, 8):
        d.line((0, y, 344, y), fill=(44, 56, 74, 255))
    for x0, x1 in ((-60, 64), (82, 262), (280, 404)):
        d.rounded_rectangle((x0, 14, x1, 74), radius=8, fill=hueso, outline=linea)
        d.rounded_rectangle((x0 + 5, 19, x1 - 5, 69), radius=5, fill=(0, 0, 0, 0), outline=linea)
    d.line((172, 19, 172, 69), fill=hueso, width=3)
    d.rectangle((0, 78, 344, 82), fill=(44, 56, 74, 255))
    for x in (40, 172, 304):  # Los asientos.
        ancho = 74 if x == 172 else 50
        d.rounded_rectangle((x - ancho, 52, x + ancho, 130), radius=8, fill=(52, 60, 78, 255), outline=linea)
        d.rounded_rectangle((x - ancho + 4, 56, x + ancho - 4, 126), radius=6, outline=(70, 80, 100, 255))
    for n, quien in enumerate(('Fluxor', 'Pristel', 'Crawly')):
        vestido = mas_grande(con_su_ropa(figura(paquete, quien), quien.lower()), 1.5)
        vestido = cambiada(vestido, lambda r, g, b: mezcla((r, g, b), (22, 30, 52), 0.28))
        pegar(c, vestido.crop((0, 0, 72, 52)), 172 - 36 + (n - 1) * 47, 44)
    d.polygon([(60, 92), (284, 92), (312, 140), (32, 140)], fill=(84, 78, 76, 255), outline=linea)
    d.line((61, 93, 283, 93), fill=(122, 114, 108, 255))
    pegar(c, encoger(abrir(paquete, 'Carpeta_billete_clip'), 0.75), 136, 84)
    guardar(c, 'asientos')
    poste = hoja(14, 60)
    d = ImageDraw.Draw(poste)
    d.rectangle((6, 0, 8, 60), fill=(8, 9, 16, 255))
    d.rectangle((0, 8, 13, 10), fill=(8, 9, 16, 255))
    d.rectangle((2, 15, 11, 16), fill=(8, 9, 16, 255))
    guardar(poste, 'poste')

    # La carpeta, de cerca.
    c = hoja(*PLANO, (66, 54, 48, 255))
    d = ImageDraw.Draw(c)
    for n, y in enumerate(range(0, 140, 14)):
        d.rectangle((0, y, 344, y + 12), fill=(*mezcla((66, 54, 48), (82, 68, 58), n % 3 / 2), 255))
        d.line((n * 41 % 200, y + 5, n * 41 % 200 + 90, y + 5), fill=(56, 46, 42, 255))
    carton, canto = (196, 164, 112, 255), (132, 104, 66, 255)
    d.rectangle((66, 6, 286, 140), fill=(28, 24, 24, 255))
    d.polygon([(62, 8), (118, 8), (124, 2), (176, 2), (182, 8), (282, 8), (282, 140), (62, 140)], fill=carton, outline=canto)
    d.line((64, 10, 280, 10), fill=(222, 194, 144, 255))
    for x, y in ((74, 120), (262, 28), (266, 110), (80, 30)):
        d.line((x, y, x + 9, y + 2), fill=(176, 144, 96, 255))
    guardar(c, 'carpeta')
    billete = hoja(184, 62)
    d = ImageDraw.Draw(billete)
    d.rectangle((0, 6, 183, 61), fill=(232, 222, 192, 255), outline=(126, 110, 80, 255))
    for y in range(10, 60, 6):  # Los picos del troquel.
        d.ellipse((-3, y, 2, y + 3), fill=(0, 0, 0, 0), outline=(126, 110, 80, 255))
        d.ellipse((181, y, 186, y + 3), fill=(0, 0, 0, 0), outline=(126, 110, 80, 255))
    d.rectangle((7, 12, 176, 55), outline=(206, 190, 150, 255))
    for x0, y0, x1, y1 in ((84, 0, 96, 24), (87, 4, 93, 19)):  # El clip.
        d.rounded_rectangle((x0, y0, x1, y1), radius=4, outline=(70, 78, 92, 255), width=2)
    guardar(billete, 'billete')


# ---------- 8. La plaza ----------

CIFRA = {'6': ['.####.', '######', '##....', '##....', '#####.', '######', '##..##', '##..##', '######', '.####.']}


def plaza(paquete):
    lamina = abrir(paquete, 'Intro_8_plaza_Brumalta_luto_panadera_bandeja_reloj.png')
    c = lamina.copy()
    d = ImageDraw.Draw(c)
    d.rectangle((150, 3, 181, 37), fill=(20, 22, 30, 255), outline=(96, 102, 116, 255))
    x = 152
    for caracter in '6:66':
        if caracter == ':':
            for y in (17, 23):
                d.rectangle((x, y, x + 1, y + 1), fill=(255, 190, 92, 255))
            x += 4
            continue
        for fy, fila in enumerate(CIFRA[caracter]):
            for fx, punto in enumerate(fila):
                if punto == '#':
                    d.point((x + fx, 15 + fy), fill=(255, 190, 92, 255))
        x += 8
    # La panadera de la lámina se va, con su sombra: la del pueblo es otra.
    suelo = lamina.crop((206, 70, 246, 114))
    c.paste(suelo, (74, 70))
    for y in range(95, 140):  # Y las huellas: nadie ha llegado a darlas.
        for x in range(160, 175):
            c.putpixel((x, y), lamina.getpixel((176, 100)))
    guardar(c.crop((0, 0, 344, 140)), 'plaza')
    foto = hoja(96, 52, (238, 232, 214, 255))
    foto.paste(encoger(c.crop((80, 0, 260, 96)), 0.5), (3, 2))
    ImageDraw.Draw(foto).rectangle((0, 0, 95, 51), outline=(120, 108, 88, 255))
    guardar(foto, 'foto-plaza')
    panadera = figura(paquete, 'Panadera')
    d = ImageDraw.Draw(panadera)
    d.polygon([(3, 27), (7, 22), (14, 20), (22, 23), (23, 27), (19, 30), (20, 33), (16, 31), (12, 32), (8, 30), (6, 32)], fill=(214, 214, 222, 255), outline=(20, 20, 30, 255))
    d.line((8, 25, 12, 29), fill=(168, 170, 188, 255))
    d.line((15, 23, 18, 28), fill=(168, 170, 188, 255))
    guardar(panadera, 'panadera-bandeja')
    def de_luto(r, g, b):
        luz = (r * 3 + g * 6 + b) / 2550
        return mezcla((14, 14, 22), (70, 70, 84), luz) if not (r > g + 14 and r > 110) else mezcla((r, g, b), (60, 62, 84), 0.35)
    for n, quien in enumerate(('Mari', 'Viajero_tren', 'Oficinista_estatal', 'Hija_portal')):
        pieza = cambiada(figura(paquete, quien), de_luto)
        guardar(encoger(pieza, 0.72) if quien == 'Hija_portal' else pieza, f'luto-{n + 1}')


def main():
    with zipfile.ZipFile(sys.argv[1]) as paquete:
        consulta(paquete)
        mirador_entero(paquete)
        empresa(paquete)
        vitrina(paquete)
        familia(paquete)
        fichas(paquete)
        tren(paquete)
        plaza(paquete)


if __name__ == '__main__':
    main()
