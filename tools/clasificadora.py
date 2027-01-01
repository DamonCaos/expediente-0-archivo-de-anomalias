"""
Prepara los entornos de PixelLab de la segunda zona: del ZIP a los PNG del juego.

    python3 tools/clasificadora.py <Expediente_0_La_Clasificadora_proyecto_completo.zip>

Lo mismo que entornos.py con los de Brumalta, y con sus mismas herramientas: saca
solo lo que se usa, a su tamaño y con nombres claros, a public/assets/entornos/. El
ZIP no se sube. Medidas y nombres, los de src/arte/fondos.ts, src/arte/salas.ts y
src/datos/decorado.ts. Necesita Pillow.
"""
import sys
import zipfile

from PIL import Image

from entornos import abrir, en_fila, guardar, silueta, tenir
from sprites import encoger

# Dos casillas y media de más en los costados: las salas miden 21 de ancho, y las láminas, 21 y media.
MARGEN, ANCHO_SALA, ALTO_SALA = 4, 336, 192


def con_techo(imagen, filas):
    """Más pared por arriba: la primera fila, repetida, sigue subiendo columnas y máquina; cada dos palmos, una junta."""
    alta = Image.new('RGBA', (imagen.width, imagen.height + filas))
    cinta = imagen.crop((0, 0, imagen.width, 1))
    for y in range(filas):
        alta.paste(cinta, (0, y))
    for y in range(filas - 20, 0, -24):
        for x in range(imagen.width):
            r, g, b, a = cinta.getpixel((x, 0))
            if r + g + b > 60:
                alta.putpixel((x, y), (r // 3, g // 3, b // 3, a))
                alta.putpixel((x, y + 1), (min(255, r * 5 // 4), min(255, g * 5 // 4), min(255, b * 5 // 4), a))
    alta.paste(imagen, (0, filas))
    return alta


def otro_piso(imagen, caja, filas):
    """Encima, otra altura de archivadores: la misma pared, las veces que haga falta."""
    x0, y0, x1, y1 = caja
    pared = imagen.crop(caja)
    alta = Image.new('RGBA', (imagen.width, imagen.height + filas), (0, 0, 0, 255))
    for y in range(filas - pared.height, -pared.height, -pared.height):
        alta.paste(pared, (x0, y))
    alta.paste(imagen, (0, filas))
    return alta


def sin_letrero(laberinto):
    """El rótulo del centro traía letras inventadas: en su sitio sigue la tubería."""
    limpio = laberinto.copy()
    limpio.paste(laberinto.crop((60, 0, 112, 9)), (132, 0))
    return limpio


def batallas(puesto, laberinto, paquete):
    # Las láminas acaban en un marco por abajo: se corta antes, y el suelo lo sigue el juego.
    guardar(con_techo(puesto.crop((0, 0, 344, 146)), 28), 'batalla/puesto')
    guardar(otro_piso(laberinto.crop((0, 0, 344, 174)), (12, 9, 332, 53), 28), 'batalla/laberinto')
    de_pie = abrir(paquete, 'Fondo_batalla_Puesto_Clasificador_vertical')
    guardar(con_techo(de_pie.crop((0, 0, 192, 222)), 100), 'batalla/puesto-vertical')
    de_pie = abrir(paquete, 'Fondo_batalla_Laberinto_burocratico_vertical')
    guardar(otro_piso(de_pie.crop((0, 0, 192, 176)), (14, 12, 178, 50), 100), 'batalla/laberinto-vertical')


def salas(puesto, laberinto, maletas):
    """Las dos láminas de batalla y la sala de maletas son también sitios por los que se anda."""
    guardar(laberinto.crop((MARGEN, 0, MARGEN + ANCHO_SALA, ALTO_SALA)), 'clasificadora/sala-laberinto')
    guardar(puesto.crop((MARGEN, 0, MARGEN + ANCHO_SALA, ALTO_SALA)), 'clasificadora/sala-maquina')
    sala = maletas.crop((MARGEN, 0, MARGEN + ANCHO_SALA, ALTO_SALA))
    # La montaña se cortaba con el borde de la lámina: por delante le pasa la cinta, con hueco para el pasillo.
    guardar(sala, 'clasificadora/sala-maletas')


CINTA = (224, 31, 272, 55)
MAQUINA = (127, 0, 201, 67)
MALETAS = {
    'maleta-roja': ('puesto', [(150, 133), (150, 131), (156, 129), (160, 128), (161, 124), (164, 122), (169, 124), (169, 127), (174, 128), (177, 131),
                               (177, 144), (170, 148), (163, 151), (159, 153), (152, 150), (150, 146)]),
    'maleta-azul': ('puesto', [(209, 109), (210, 106), (216, 103), (219, 99), (222, 96), (227, 97), (228, 102), (234, 103), (235, 104), (235, 118),
                               (230, 121), (222, 125), (217, 127), (210, 123), (209, 120)]),
    'maleta-parda': ('puesto', [(257, 52), (258, 50), (265, 47), (265, 45), (270, 44), (274, 46), (280, 47), (281, 49), (281, 60), (275, 64),
                                (268, 67), (263, 67), (258, 64), (257, 62)]),
    'maleta-abierta': ('maletas', [(256, 156), (284, 156), (290, 161), (292, 168), (292, 178), (288, 186), (280, 190), (262, 190), (253, 186),
                                   (250, 178), (249, 166), (251, 160)]),
    'maleta-alta': ('maletas', [(103, 131), (113, 128), (117, 128), (118, 125), (128, 125), (129, 130), (142, 130), (143, 154), (103, 154)]),
    'maleta-sellos': ('maletas', [(179, 131), (184, 128), (194, 128), (196, 125), (205, 125), (206, 128), (212, 129), (219, 133), (219, 158), (179, 158)]),
}
TIENDA = [(276, 89), (283, 86), (295, 84), (309, 77), (313, 77), (315, 82), (322, 96), (329, 110), (331, 113), (331, 118), (318, 126), (303, 134),
          (296, 136), (290, 135), (278, 128), (268, 124), (260, 120), (260, 112), (266, 102)]


def asentada(pieza):
    """Lo que otra maleta tapaba por debajo, cerrado con su línea de apoyo."""
    for x in range(pieza.width):
        if pieza.getpixel((x, pieza.height - 2))[3]:
            pieza.putpixel((x, pieza.height - 1), (4, 6, 10, 255))
    return pieza


def piezas(puesto, laberinto, vista, maletas):
    """Lo suelto que se reparte por la calle y por las salas."""
    de = {'puesto': vista, 'maletas': maletas}
    for nombre, (lamina, puntos) in MALETAS.items():
        pieza = asentada(silueta(de[lamina], puntos))
        # La de Varela se abre donde estaba la parda: tiene que ser la misma maleta.
        guardar(asentada(encoger(pieza, 0.68)) if nombre == 'maleta-abierta' else pieza, f'clasificadora/{nombre}')
    guardar(silueta(vista, TIENDA), 'clasificadora/tienda-campana')
    guardar(con_techo(puesto.crop(MAQUINA), 20), 'clasificadora/maquina')
    guardar(puesto.crop(CINTA), 'clasificadora/cinta')
    guardar(puesto.crop((40, 31, 88, 55)), 'clasificadora/cinta-maleta')
    guardar(laberinto.crop((58, 12, 102, 57)), 'clasificadora/ventanilla')
    guardar(laberinto.crop((217, 12, 261, 57)), 'clasificadora/ventanilla-vacia')
    guardar(laberinto.crop((125, 12, 194, 57)), 'clasificadora/cajones')
    guardar(silueta(laberinto, [(14, 59), (38, 59), (38, 75), (28, 75), (28, 80), (32, 84), (31, 88), (20, 88), (20, 83), (24, 80), (24, 75), (14, 75)]),
            'clasificadora/pantalla')
    guardar(laberinto.crop((16, 90, 36, 131)), 'clasificadora/papeles')


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    with zipfile.ZipFile(sys.argv[1]) as paquete:
        puesto = abrir(paquete, 'Fondo_batalla_Puesto_Clasificador_apaisado')
        laberinto = sin_letrero(abrir(paquete, 'Fondo_batalla_Laberinto_burocratico_apaisado'))
        vista, maletas = abrir(paquete, 'images/Puesto_Clasificador_Electronico'), abrir(paquete, 'images/Sala_de_maletas_que_respiran')
        batallas(puesto, laberinto, paquete)
        salas(puesto, laberinto, maletas)
        piezas(puesto, laberinto, vista, maletas)
        # Escenas enteras, para verlas detrás de un menú.
        guardar(vista, 'telones/puesto')
        guardar(maletas, 'telones/maletas')


if __name__ == '__main__':
    main()
