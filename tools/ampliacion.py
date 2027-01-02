"""
Prepara lo que PixelLab trajo para ampliar la segunda zona: del ZIP a los PNG del juego.

    python3 tools/ampliacion.py <Expediente_0_Ampliacion_La_Clasificadora_proyecto_completo.zip>

Sigue a clasificadora.py y usa sus mismas herramientas. Saca solo lo que se usa: los
vecinos del campamento, las piezas sueltas de sus láminas y las salas nuevas. El ZIP no
se sube. Medidas y nombres, los de src/arte/figuras.ts, src/arte/salas.ts y
src/datos/decorado.ts. Necesita Pillow.
"""
import sys
import zipfile

from PIL import Image

from clasificadora import ALTO_SALA, ANCHO_SALA, MARGEN
from entornos import abrir, guardar, silueta
from sprites import DESTINO as PERSONAJES, Paquete, encoger, mapa

# Quién es cada uno en el juego, y cómo se llama su carpeta en el ZIP.
GENTE = {
    'padre': 'Padre_familia_que_no_quiso_pasar', 'madre': 'Madre_familia_que_no_quiso_pasar',
    'hijo': 'Hijo_que_quiere_salir', 'hija-pequena': 'Hija_que_se_niega',
    'guarda-sitios': 'Vecino_que_vive_de_la_cola', 'tacha-turnos': 'Vecina_que_sabotea_su_turno', 'con-prisa': 'Vecino_que_intenta_largarse_hoy',
}
# La casa está dibujada al doble que la gente: a este tamaño, por la puerta cabe una persona.
TALLA_CASA = 0.62


class Persona(Paquete):
    """Una sola de las figuras que vienen juntas."""

    def __init__(self, paquete, carpeta):
        self.zip = paquete
        self.nombres = sorted(n for n in paquete.namelist() if f'/{carpeta}/' in f'/{n}')


def gente(paquete):
    for quien, carpeta in GENTE.items():
        destino = PERSONAJES / quien
        destino.mkdir(parents=True, exist_ok=True)
        mapa(Persona(paquete, carpeta), quien, destino)
        print(quien, 'mapa.png')


def tienda(eje):
    """El contorno de una tienda de las de arriba, sin sus vientos: todas son iguales alrededor de su eje."""
    izquierda = [(-1, 22), (-5, 24), (-12, 29), (-18, 32), (-22, 34), (-22, 62), (-25, 66), (-22, 72), (-22, 78)]
    return [(eje + x, y) for x, y in izquierda] + [(eje + x, y) for x, y in
                                                   [(22, 78), (22, 72), (26, 66), (22, 60), (22, 34), (18, 32), (12, 29), (5, 24), (1, 22)]]


def sin_suelo(imagen):
    """Entre cuerda y cuerda se veía el suelo de la lámina, que es de otro color que el del puesto."""
    px = imagen.load()
    for y in range(imagen.height):
        for x in range(imagen.width):
            r, g, b, a = px[x, y]
            if a and abs(r - 84) < 9 and abs(g - 88) < 9 and abs(b - 74) < 9:
                px[x, y] = (0, 0, 0, 0)
    return imagen


def campamento(lamina):
    def pieza(nombre, puntos, calada=False):
        suelta = silueta(lamina, puntos)
        guardar(sin_suelo(suelta) if calada else suelta, f'clasificadora/{nombre}')

    pieza('tienda-parches', tienda(92))
    pieza('tienda-remiendos', tienda(154))
    pieza('caseta', [(267, 23), (262, 25), (245, 33), (245, 60), (247, 60), (247, 84), (250, 84), (251, 82), (288, 82), (288, 84), (290, 84), (290, 33), (274, 25)])
    pieza('olla', [(229, 83), (237, 83), (243, 88), (242, 97), (238, 99), (228, 99), (226, 97), (225, 88)], True)
    pieza('cola-cuerda', [(38, 114), (45, 114), (45, 119), (67, 119), (67, 114), (75, 114), (75, 119), (96, 119), (96, 114), (104, 114), (104, 119),
                          (125, 119), (125, 114), (133, 114), (133, 134), (125, 134), (125, 125), (104, 125), (104, 134), (96, 134), (96, 125), (75, 125),
                          (75, 134), (67, 134), (67, 125), (45, 125), (45, 134), (38, 134)], True)
    pieza('tendedero', [(243, 153), (289, 153), (289, 160), (285, 160), (285, 185), (250, 185), (250, 160), (243, 160)], True)


CASA = [(159, 9), (170, 14), (207, 26), (207, 21), (223, 21), (223, 33), (235, 40), (237, 80), (231, 80), (231, 104), (247, 104), (249, 120), (249, 147),
        (231, 147), (231, 149), (193, 149), (193, 158), (190, 158), (177, 150), (177, 161), (136, 161), (136, 149), (78, 143), (78, 105), (92, 105), (92, 80),
        (86, 80), (87, 41), (156, 10)]


def casa_sin_sillas(lamina):
    """Las dos sillas con sus ollas son otra historia: detrás sigue la chapa, y debajo, el zócalo."""
    limpia = lamina.copy()
    for x0, x1, chapa, zocalo in ((103, 126, 112, 128), (197, 219, 117, 220)):
        for x in range(x0, x1):
            for y in range(chapa + 1, 140):
                limpia.putpixel((x, y), lamina.getpixel((x, chapa)))
            for y in range(140, 149):
                limpia.putpixel((x, y), lamina.getpixel((zocalo + (x - x0) % 4, y)))
    return limpia


def sin_urnas(sillas):
    """Las mismas dos sillas, vacías: lo que tapaban las urnas es respaldo, hueco y asiento. Ya a su tamaño."""
    libres = sillas.copy()
    # De cada una: por dónde iba la urna, el montante que sigue por detrás y dónde empieza el asiento.
    for x0, x1, montante in ((7, 14, (10, 11)), (27, 34, (29, 30))):
        for x in range(x0, x1):
            for y in range(8, 15):
                libres.putpixel((x, y), sillas.getpixel((x, 7)) if x in montante else (0, 0, 0, 0))
            for y in range(15, 18):
                libres.putpixel((x, y), sillas.getpixel((x, 18)))
    return libres


def familia(lamina, objeto):
    casa = casa_sin_sillas(lamina)
    entera = silueta(casa, CASA)
    guardar(encoger(entera, TALLA_CASA), 'clasificadora/casa-familia')
    # A medio montar: las paredes, sin tejado. El tejado, en el suelo.
    guardar(encoger(silueta(casa, [(92, 76), (100, 70), (229, 70), (231, 76), (231, 104), (247, 104), (249, 120), (249, 147), (231, 147), (231, 149), (193, 149),
                                   (193, 158), (190, 158), (177, 150), (177, 161), (136, 161), (136, 149), (78, 143), (78, 105), (92, 105)]), TALLA_CASA),
            'clasificadora/casa-a-medias')
    guardar(encoger(silueta(casa, [(156, 10), (160, 10), (160, 46), (87, 80), (87, 41)]), TALLA_CASA), 'clasificadora/tejado-suelto')
    sillas = encoger(silueta(objeto('Dos_sillas_cocina'), [(0, 0), (95, 0), (95, 95), (0, 95)]), TALLA_CASA)
    guardar(sillas, 'clasificadora/sillas-urnas')
    guardar(sin_urnas(sillas), 'clasificadora/sillas-libres')


# Los bultos de la cinta, por el orden en que van: lo que ocupan en la lámina. El que no lleva nombre no se usa suelto.
BULTOS = {'bulto-rojo': (4, 66, 35, 91), 'bulto-pardo': (56, 66, 92, 91), 'bulto-azul': (116, 66, 148, 91), None: (170, 65, 205, 91),
          'bulto-verde': (244, 66, 275, 91), 'bulto-caja': (305, 66, 337, 92)}
ASA = [(68, 66), (68, 63), (69, 62), (79, 62), (80, 63), (80, 66)]


def bulto(lamina, caja, asa=()):
    x0, y0, x1, y1 = caja
    return silueta(lamina, [(x0, y0 + 2), (x0 + 2, y0), *asa, (x1 - 2, y0), (x1, y0 + 2), (x1, y1 - 2), (x1 - 2, y1), (x0 + 2, y1), (x0, y1 - 2)])


def cinta(lamina):
    """La cinta sin nada encima, para que lo que pase por ella pase de verdad, y los bultos aparte."""
    vacia = lamina.copy()
    for nombre, (x0, y0, x1, y1) in BULTOS.items():
        if nombre:
            guardar(bulto(lamina, (x0, y0, x1, y1), ASA if nombre == 'bulto-pardo' else ()), f'clasificadora/{nombre}')
        for x in range(x0 - 1, x1 + 2):
            # Por encima, lo que haya justo arriba o, en la cocina, el mismo azulejo; la cinta, la del trozo limpio de la izquierda.
            for y in range(63 if nombre == 'bulto-caja' else 60, 72):
                vacia.putpixel((x, y), lamina.getpixel((278 + (x - x0) % 22, y) if nombre == 'bulto-caja' else (x, 59)))
            for y in range(72, y1 + 2):
                vacia.putpixel((x, y), lamina.getpixel((39 + (x - x0) % 15, y)))
    guardar(vacia.crop((MARGEN, 0, MARGEN + ANCHO_SALA, ALTO_SALA)), 'clasificadora/sala-cinta')
    # Una pared por cada lado: por ahí entran y salen los bultos.
    muro = Image.new('RGBA', (28, 92))
    for y in (66, 40, 0):
        muro.paste(vacia.crop((84, 20 if y == 0 else 45, 112, 72)), (0, y))
    guardar(muro, 'clasificadora/muro-cinta')


def salas(paquete):
    for nombre, lamina in (('sala-muelles', 'Calle_industrial'), ('sala-maletas', 'Sala_maletas_grande'), ('sala-recepcion', 'Laberinto_sector_1'),
                           ('sala-cintas', 'Laberinto_sector_2'), ('sala-deposito', 'Laberinto_sector_3')):
        guardar(abrir(paquete, f'images/{lamina}').crop((MARGEN, 0, MARGEN + ANCHO_SALA, ALTO_SALA)), f'clasificadora/{nombre}')
    cinta(abrir(paquete, 'images/Cinta_transportadora'))
    # A otra escala y en perspectiva: no se puede andar por ella. Entera, de telón.
    guardar(abrir(paquete, 'images/Sala_segura_tazas'), 'telones/tazas')


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    with zipfile.ZipFile(sys.argv[1]) as paquete:
        def objeto(nombre):
            pieza = abrir(paquete, f'objects/{nombre}')
            return pieza.crop(pieza.getbbox())

        gente(paquete)
        campamento(abrir(paquete, 'images/Campamento_vecinos'))
        familia(abrir(paquete, 'images/Casa_desmontable'), objeto)
        salas(paquete)
        guardar(encoger(objeto('Buzon_rojo'), 0.55), 'clasificadora/buzon')
        guardar(encoger(objeto('Tienda_campamento'), 0.8), 'clasificadora/tienda-buzon')


if __name__ == '__main__':
    main()
