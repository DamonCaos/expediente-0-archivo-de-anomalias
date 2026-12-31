"""
Prepara los entornos de PixelLab: del ZIP exportado a los PNG del juego.

    python3 tools/entornos.py <Entornos_demo.zip>

Saca solo lo que se usa, con nombres claros, a public/assets/entornos/. El ZIP
no se sube. Todo va a su tamaño, un píxel suyo por uno nuestro: aquí se
recorta, se quitan las nieblas claras y los halos (la luz la pone el juego) y se
separan las piezas que cambian con la historia, como la hora de la torre.
Medidas y nombres, los de src/arte/fondos.ts y src/datos/decorado.ts. Necesita Pillow.
"""
import sys
import zipfile
from io import BytesIO
from pathlib import Path

from PIL import Image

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


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    with zipfile.ZipFile(sys.argv[1]) as paquete:
        batallas(paquete)


if __name__ == '__main__':
    main()
