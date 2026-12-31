"""
Prepara los sprites de PixelLab: de los ZIP exportados a las tiras del juego.

    python3 tools/sprites.py <carpeta con un ZIP por figura: fluxor.zip, masa-madre.zip, nino.zip...>

Cada ZIP se llama como quien sale dibujado dentro. Los de PixelLab no siempre:
en la segunda tanda, el de Fluxor traía a Crawly y al revés (ver `SENAS`).

Deja en public/assets/personajes/<quien>/ una tira por gesto y lado de combate
y una lámina para el mapa, ya a su tamaño en pantalla: en el juego van a escala 1 y
no se estira nada. Los ZIP no se suben. Medidas y nombres, los de
src/arte/figuras.ts. Necesita Pillow.
"""
import json
import sys
import zipfile
from io import BytesIO
from pathlib import Path

from PIL import Image

from gestos import COMBATE, VUELTA, combatir, combatir_encarada, con_agujas, encarar, rumbo_encarado, sin_motas

DESTINO = Path(__file__).resolve().parent.parent / 'public/assets/personajes'
# Cada fotograma de combate, y la fila donde pisan todos.
LADO, PIES, FOTOGRAMAS = 112, 88, 9
# Cómo empieza la carpeta de cada animación en el ZIP. Todas miran al sur: lo que falta para que
# cada lado mire al otro lo saca gestos.py.
GESTOS = {'idle': ('Idle_battle', 'Battle_idle'), 'ataque': ('Attack',), 'dano': ('Hurt',), 'muerte': ('Death',)}
# El sello del Relojero es su ataque especial: deshace la ronda.
DE_JEFE = {**GESTOS, 'rebobinado': ('Special',)}
# Se desploma en el séptimo y luego se incorpora: se queda en el suelo.
SE_LEVANTA = {'esqueleto-campanario': 7}

# En el mapa: lado del fotograma, fila donde pisan y lo que se aprovecha del original.
LADO_MAPA, PIES_MAPA, ORIGINAL = 36, 35, 48
RUMBOS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']
REPOSO, PASO = ('Breathing_Idle', 4), ('Walking', 6)
# A tres cuartos miden como los vecinos. El niño viene tan alto como los mayores.
TALLA, TALLA_NINO = 3 / 4, 9 / 16

GRUPO = ['fluxor', 'pristel', 'crawly']
TUMORES = ['esqueleto-campanario', 'muerto-de-ayer', 'masa-madre', 'borron', 'revisor-sin-billete', 'reloj-de-arena']
VECINOS = ['panadera', 'nino', 'revisor']
# Algo que solo lleva cada uno, tal como lo describe su ZIP: que nadie salga con la cara de otro.
SENAS = {'fluxor': 'combat boots', 'pristel': 'lab coat', 'crawly': 'bowler hat'}


def al_triple(imagen):
    """Scale3x: agranda sin escalones y sin inventar colores."""
    ancho, alto = imagen.size
    origen, salida = imagen.load(), Image.new('RGBA', (ancho * 3, alto * 3))
    destino = salida.load()
    for y in range(alto):
        for x in range(ancho):
            a, b, c, d, e, f, g, h, i = (
                origen[min(ancho - 1, max(0, x + dx)), min(alto - 1, max(0, y + dy))] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
            nueve = [e] * 9
            if b != h and d != f:
                nueve = [
                    d if d == b else e, b if (d == b and e != c) or (b == f and e != a) else e, f if b == f else e,
                    d if (d == b and e != g) or (d == h and e != a) else e, e, f if (b == f and e != i) or (h == f and e != c) else e,
                    d if d == h else e, h if (d == h and e != i) or (h == f and e != g) else e, f if h == f else e,
                ]
            for k, color in enumerate(nueve):
                destino[x * 3 + k % 3, y * 3 + k // 3] = color
    return salida


def para_combate(imagen, quien):
    """Todos a vez y media; el Relojero, al doble: así le saca la cabeza a cualquiera."""
    if quien == 'relojero':
        return imagen.resize((imagen.width * 2, imagen.height * 2), Image.NEAREST)
    return al_triple(imagen).resize((imagen.width * 3 // 2, imagen.height * 3 // 2), Image.NEAREST)


def encoger(imagen, talla):
    """
    Cada píxel se queda con uno de los colores que tapa (el más parecido a la
    media, con ventaja para el que más ocupa): ni borrones ni contornos a medias.
    """
    lado, paso = round(imagen.width * talla), 1 / talla
    origen, salida = imagen.load(), Image.new('RGBA', (lado, lado))
    for y in range(lado):
        for x in range(lado):
            tapa, vacio = {}, 0.0
            for j in range(int(y * paso), min(imagen.height, int((y + 1) * paso + 0.999))):
                for i in range(int(x * paso), min(imagen.width, int((x + 1) * paso + 0.999))):
                    parte = (min((y + 1) * paso, j + 1) - max(y * paso, j)) * (min((x + 1) * paso, i + 1) - max(x * paso, i))
                    color = origen[i, j]
                    if color[3]:
                        tapa[color] = tapa.get(color, 0) + parte
                    else:
                        vacio += parte
            lleno = sum(tapa.values())
            if not tapa or lleno < vacio:
                continue
            media = [sum(c[k] * parte for c, parte in tapa.items()) / lleno for k in range(3)]
            salida.putpixel((x, y), min(
                tapa, key=lambda c: sum((c[k] - media[k]) ** 2 for k in range(3)) ** 0.5 - tapa[c] * 60))
    return salida


def pintados(imagen):
    return sum(imagen.getchannel('A').histogram()[1:])


def poner(imagen, lado, arriba):
    """Centrada en su cuadro. Si algo se sale, mejor enterarse aquí."""
    cuadro = Image.new('RGBA', (lado, lado))
    cuadro.paste(imagen, ((lado - imagen.width) // 2, arriba))
    assert pintados(cuadro) == pintados(imagen), 'un fotograma no cabe'
    return cuadro


def lamina(filas, lado):
    hoja = Image.new('RGBA', (lado * len(filas[0]), lado * len(filas)))
    for y, fila in enumerate(filas):
        for x, imagen in enumerate(fila):
            hoja.paste(imagen, (x * lado, y * lado))
    return hoja


class Paquete:
    def __init__(self, ruta):
        self.zip = zipfile.ZipFile(ruta)
        self.nombres = sorted(self.zip.namelist())

    def comprobar(self, quien):
        ficha = json.loads(self.zip.read('metadata.json'))['states'][0]['character']['prompt']
        assert SENAS.get(quien, '') in ficha, f'{self.zip.filename} no es {quien}: {ficha[:80]}'

    def leer(self, nombre):
        return Image.open(BytesIO(self.zip.read(nombre))).convert('RGBA')

    def pose(self, rumbo):
        return self.leer(next(n for n in self.nombres if n.endswith(f'/rotations/{rumbo}.png')))

    def animacion(self, comienzos, rumbo, cuantos):
        rutas = [n for n in self.nombres if n.endswith('.png') and f'/{rumbo}/' in n
                 and any(f'/animations/{c}' in n for c in comienzos)]
        assert len(rutas) == cuantos, f'{self.zip.filename} {comienzos} {rumbo}: {len(rutas)} fotogramas'
        return [self.leer(n) for n in rutas]


def encuadrar(imagen, quien, suelo):
    """A tamaño de combate, con los pies en la misma fila. `suelo`: dónde pisa en su imagen original."""
    grande = para_combate(imagen, quien)
    return poner(grande, LADO, PIES - suelo * grande.height // imagen.height)


def pisa(imagen):
    return imagen.getbbox()[3]


def de_frente(paquete, quien, gestos):
    """Los gestos tal como vienen. El último de la caída se queda a la vista: sin nada flotando."""
    tiras, suelo = {}, None
    for gesto, comienzos in gestos.items():
        imagenes = paquete.animacion(comienzos, 'south', FOTOGRAMAS)
        suelo = suelo or pisa(imagenes[0])
        tiras[gesto] = [encuadrar(i, quien, suelo) for i in imagenes]
    ultimo = SE_LEVANTA.get(quien, FOTOGRAMAS)
    tiras['muerte'][ultimo - 1:] = [sin_motas(tiras['muerte'][ultimo - 1], 24)] * (FOTOGRAMAS - ultimo + 1)
    return tiras


def grupo_en_combate(paquete, quien, frente):
    """De espaldas y de perfil. Al caer se vuelve hacia la cámara y acaba como en PixelLab. De frente, solo el retrato."""
    lados = {'frente': {'idle': frente['idle']}}
    for vista, datos in COMBATE.items():
        respira = paquete.animacion([REPOSO[0] + '/'], datos['rumbo'], REPOSO[1])
        reposo = [encuadrar(i, quien, pisa(respira[0])) for i in respira]
        # Pristel solo lleva el maletín por delante cuando respira.
        base = respira[0] if (quien, vista) == ('pristel', 'perfil') else paquete.pose(datos['rumbo'])
        margen = (base.width - ORIGINAL) // 2
        base = base.crop((margen, margen, margen + ORIGINAL, margen + ORIGINAL))
        gestos = combatir(encuadrar(base, quien, pisa(base)), reposo, quien, vista, pisa(base), PIES)
        giro = [encuadrar(paquete.pose(r), quien, pisa(base)) for r in VUELTA[vista]]
        lados[vista] = {**gestos, 'muerte': giro + frente['muerte'][len(giro):]}
    return lados


def anomalia_en_combate(paquete, quien, frente):
    """De frente, cuando el grupo está debajo; y vuelta hacia él, cuando está a la derecha."""
    pose = paquete.pose(rumbo_encarado(quien))
    colocar = lambda imagen: encarar(encuadrar(imagen, quien, pisa(pose)), quien)
    reposo = con_agujas(pose) if quien == 'relojero' else [pose] * FOTOGRAMAS
    volteadas = {gesto: [encarar(i, quien) for i in tira] for gesto, tira in frente.items()}
    return {'frente': frente, 'perfil': combatir_encarada(colocar(pose), [colocar(i) for i in reposo], volteadas)}


def combate(paquete, quien, destino):
    frente = de_frente(paquete, quien, DE_JEFE if quien == 'relojero' else GESTOS)
    lados = (grupo_en_combate if quien in GRUPO else anomalia_en_combate)(paquete, quien, frente)
    for lado, gestos in lados.items():
        for gesto, fotogramas in gestos.items():
            assert len(fotogramas) == FOTOGRAMAS, f'{quien} {lado} {gesto}'
            lamina([fotogramas], LADO).save(destino / f'{lado}-{gesto}.png', optimize=True)


def mapa(paquete, quien, destino, animaciones):
    """Una columna por rumbo; las filas, primero las del reposo y luego las del paso."""
    talla = TALLA_NINO if quien == 'nino' else TALLA
    columnas = []
    for rumbo in RUMBOS:
        columna = []
        for nombre, cuantos in animaciones:
            for imagen in paquete.animacion([nombre + '/'], rumbo, cuantos):
                margen = (imagen.width - ORIGINAL) // 2
                corte = imagen.crop((margen, margen, margen + ORIGINAL, margen + ORIGINAL))
                assert pintados(corte) == pintados(imagen), 'un fotograma no cabe'
                chica = encoger(corte, talla)
                # Los pies del original caen un píxel por encima de su borde.
                columna.append(poner(chica, LADO_MAPA, PIES_MAPA + 1 - chica.height))
        columnas.append(columna)
    lamina(list(zip(*columnas)), LADO_MAPA).save(destino / 'mapa.png', optimize=True)


def main(carpeta):
    for quien in [*GRUPO, 'relojero', *TUMORES, *VECINOS]:
        destino = DESTINO / quien
        destino.mkdir(parents=True, exist_ok=True)
        paquete = Paquete(carpeta / f'{quien}.zip')
        paquete.comprobar(quien)
        if quien not in VECINOS:
            combate(paquete, quien, destino)
        if quien in GRUPO + VECINOS:
            mapa(paquete, quien, destino, [REPOSO, PASO] if quien in GRUPO else [REPOSO])
        print(quien, *sorted(f.name for f in destino.glob('*.png')))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
