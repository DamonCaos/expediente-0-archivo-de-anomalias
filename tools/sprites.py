"""
Prepara los sprites de PixelLab: de los ZIP exportados a las tiras del juego.

    python3 tools/sprites.py <carpeta con un ZIP por figura: fluxor.zip, masa-madre.zip, nino.zip...> [quién...]
    python3 tools/sprites.py assets-source/pixellab/acto-1-clasificadora maleta-mimico familia ...

Da igual cómo estén ordenados dentro, y que se llamen `Maleta_mimico.zip` o `maleta-mimico.zip`.

El grupo sale entero de `fluxor-oeste-norte.zip` y sus parecidos. De `fluxor.zip`
solo se usa la animación de caminar, que los otros no traen (gestos.py).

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

from gestos import (
    ANDARES, agachada, combatir_encarada, con_agujas, encarar, respirando, rumbo_encarado, sin_motas, sin_piernas, solo_piernas,
)

DESTINO = Path(__file__).resolve().parent.parent / 'public/assets/personajes'
# Cada fotograma de combate, y la fila donde pisan todos.
LADO, PIES, FOTOGRAMAS = 112, 88, 9
# Cómo empieza la carpeta de cada animación en el ZIP. Lo que alguno no trae hacia el otro bando lo saca gestos.py.
GESTOS = {'idle': ('Idle_battle', 'Battle_idle'), 'ataque': ('Attack',), 'dano': ('Hurt',), 'muerte': ('Death',)}
# Hacia dónde se mira en combate. A las anomalías, de frente se las ve mirando al sur.
DEL_GRUPO, ENCARADA = {'espaldas': 'north', 'perfil': 'west'}, 'east'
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
# Quienes, además de pelear, esperan a la vista en el mapa.
DEL_ARCHIVO = ['archivero', 'sello-viviente']
AL_ACECHO = [*DEL_ARCHIVO, 'maleta-mimico', 'burocratico-fentanilo', 'burocratico-maximo']
TUMORES = ['esqueleto-campanario', 'muerto-de-ayer', 'masa-madre', 'borron', 'revisor-sin-billete', 'reloj-de-arena', 'enjambre-de-tickets']
VECINOS = ['panadera', 'nino', 'revisor', 'tendera', 'posadero', 'jefe-de-estacion', 'hija-del-jefe']
# Una familia con su tienda de campaña, en una sola figura: no cabe en el cuadro de una persona.
FAMILIA, LADOS_FAMILIA = 'familia', {'frente': 'south', 'derecha': 'south-east', 'izquierda': 'south-west'}
# Cuánto crece cada uno en combate. Casi todos, vez y media; los jefes, el doble, y lo que viene en bandada, nada.
AUMENTO = {'relojero': 2, 'burocratico-maximo': 2, 'enjambre-de-tickets': 1}
# Algo que solo lleva cada uno, tal como lo describe su ZIP: que nadie salga con la cara de otro.
SENAS = {
    'fluxor': 'combat boots', 'pristel': 'lab coat', 'crawly': 'bowler hat', 'archivero': 'waterlogged',
    'sello-viviente': 'wax seal', 'tendera': 'shopkeeper', 'posadero': 'innkeeper',
    'maleta-mimico': 'suitcase', 'enjambre-de-tickets': 'ticket', 'burocratico-fentanilo': 'salaryman', 'burocratico-maximo': 'podcast',
    'jefe-de-estacion': 'station', 'hija-del-jefe': 'cups', 'familia': 'tent',
}

# El dibujo del grupo es muy oscuro para un pueblo de noche, y a Fluxor y a Crawly se les aclara la
# ropa: qué colores se tocan y, según lo claros que sean, a cuál pasan. Entre dos, se mezclan.
def de_tela(c): return max(c) - min(c) < 14
def de_pelo(c): return c[0] >= c[1] + 7 and luz(c) < 62
def de_oliva(c): return c[1] >= c[0] > c[2] or (c[1] > c[0] and c[1] > c[2])
ROPA = {
    'crawly': [(lambda c: True, [
        (0, (0, 0, 0)), (12, (6, 6, 14)), (22, (24, 23, 33)), (30, (33, 33, 48)), (41, (50, 53, 65)), (52, (62, 68, 86)),
        (64, (79, 88, 103)), (100, (112, 126, 150)), (150, (145, 161, 189)), (185, (190, 204, 224)), (210, (229, 239, 247)), (255, (255, 255, 255)),
    ])],
    'fluxor': [
        (lambda c: 20 < luz(c) < 75 and de_tela(c), [(20, (18, 24, 32)), (38, (37, 53, 69)), (52, (46, 70, 62)), (61, (58, 89, 52)), (75, (70, 104, 58))]),
        (lambda c: 25 < luz(c) < 120 and de_oliva(c), [(25, (30, 44, 48)), (40, (42, 61, 66)), (62, (58, 89, 52)), (84, (85, 122, 62)), (120, (110, 150, 80))]),
    ],
}


def luz(color):
    return (color[0] * 3 + color[1] * 6 + color[2]) / 10


def con_su_ropa(imagen, quien):
    salida = imagen.copy()
    pixeles, original = salida.load(), imagen.load()

    def entre_pelo(x, y):
        """Las sombras del pelo son del gris de los pantalones: si alrededor manda el castaño, no es ropa."""
        cerca = [original[i, j][:3] for j in range(max(0, y - 2), min(imagen.height, y + 3))
                 for i in range(max(0, x - 2), min(imagen.width, x + 3)) if original[i, j][3] and luz(original[i, j]) > 14]
        return sum(map(de_pelo, cerca)) * 3 > len(cerca)

    def cambiado(color):
        for toca, rampa in ROPA.get(quien, []):
            if toca(color):
                clara = luz(color)
                (l0, a), (l1, b) = next(((x, y) for x, y in zip(rampa, rampa[1:]) if x[0] <= clara <= y[0]))
                return tuple(round(a[k] + (b[k] - a[k]) * (clara - l0) / (l1 - l0)) for k in range(3))
        return color

    for y in range(imagen.height):
        for x in range(imagen.width):
            *color, alfa = pixeles[x, y]
            if alfa and not (quien == 'fluxor' and entre_pelo(x, y)):
                pixeles[x, y] = (*cambiado(tuple(color)), alfa)
    return salida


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
    """Casi todos, a vez y media. Los jefes, al doble: así le sacan la cabeza a cualquiera."""
    veces = AUMENTO.get(quien)
    if veces:
        return imagen.resize((imagen.width * veces, imagen.height * veces), Image.NEAREST)
    return al_triple(imagen).resize((imagen.width * 3 // 2, imagen.height * 3 // 2), Image.NEAREST)


def encoger(imagen, talla, ancho=1):
    """
    Cada píxel se queda con uno de los colores que tapa (el más parecido a la
    media, con ventaja para el que más ocupa): ni borrones ni contornos a medias.
    """
    # Con `ancho` menor que 1 sale, además, más estrecho.
    paso, pasox = 1 / talla, 1 / (talla * ancho)
    lados = round(imagen.width * talla * ancho / 2) * 2 if ancho != 1 else round(imagen.width * talla), round(imagen.height * talla)
    origen, salida = imagen.load(), Image.new('RGBA', lados)
    for y in range(lados[1]):
        for x in range(lados[0]):
            tapa, vacio = {}, 0.0
            for j in range(int(y * paso), min(imagen.height, int((y + 1) * paso + 0.999))):
                for i in range(int(x * pasox), min(imagen.width, int((x + 1) * pasox + 0.999))):
                    parte = (min((y + 1) * paso, j + 1) - max(y * paso, j)) * (min((x + 1) * pasox, i + 1) - max(x * pasox, i))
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

    def mira_a(self, rumbo):
        """¿Trae sus gestos hacia ahí?"""
        return any('/animations/' in n and f'/{rumbo}/' in n for n in self.nombres)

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


def mirando(paquete, quien, gestos, rumbo, retoque=lambda imagen: imagen):
    """Los gestos tal como vienen. El último de la caída se queda a la vista: sin nada flotando."""
    tiras, suelo = {}, None
    for gesto, comienzos in gestos.items():
        imagenes = paquete.animacion(comienzos, rumbo, FOTOGRAMAS)
        suelo = suelo or pisa(imagenes[0])
        tiras[gesto] = [encuadrar(retoque(i), quien, suelo) for i in imagenes]
    if 'muerte' in tiras:
        ultimo = SE_LEVANTA.get(quien, FOTOGRAMAS)
        tiras['muerte'][ultimo - 1:] = [sin_motas(tiras['muerte'][ultimo - 1], 24)] * (FOTOGRAMAS - ultimo + 1)
    return tiras


def grupo_en_combate(paquete, quien):
    """De espaldas y de perfil. De frente, solo el retrato."""
    de_frente = con_su_ropa(paquete.pose('south'), quien)
    lados = {'frente': {'idle': respirando(encuadrar(de_frente, quien, pisa(de_frente)))}}
    for lado, rumbo in DEL_GRUPO.items():
        suyos = {gesto: comienzos for gesto, comienzos in GESTOS.items() if gesto != 'idle'}
        gestos = mirando(paquete, quien, suyos, rumbo, lambda imagen: con_su_ropa(imagen, quien))
        # Reposa como arranca sus gestos: así no hay salto entre uno y otro.
        lados[lado] = {'idle': respirando(gestos['ataque'][0]), **gestos}
    return lados


def anomalia_en_combate(paquete, quien):
    """De frente, cuando el grupo está debajo; y vuelta hacia él, cuando está a la derecha."""
    suyos = DE_JEFE if quien == 'relojero' else GESTOS
    frente = mirando(paquete, quien, suyos, 'south')
    if paquete.mira_a(ENCARADA):
        return {'frente': frente, 'perfil': mirando(paquete, quien, suyos, ENCARADA)}
    pose = paquete.pose(rumbo_encarado(quien))
    colocar = lambda imagen: encarar(encuadrar(imagen, quien, pisa(pose)), quien)
    reposo = con_agujas(pose) if quien == 'relojero' else [pose] * FOTOGRAMAS
    volteadas = {gesto: [encarar(i, quien) for i in tira] for gesto, tira in frente.items()}
    return {'frente': frente, 'perfil': combatir_encarada(colocar(pose), [colocar(i) for i in reposo], volteadas)}


def combate(lados, quien, destino):
    for lado, gestos in lados.items():
        for gesto, fotogramas in gestos.items():
            assert len(fotogramas) == FOTOGRAMAS, f'{quien} {lado} {gesto}'
            lamina([fotogramas], LADO).save(destino / f'{lado}-{gesto}.png', optimize=True)


def recortada(imagen):
    """Las animaciones vienen con más margen que las poses: todas, al cuadro de la pose."""
    margen = (imagen.width - ORIGINAL) // 2
    return imagen.crop((margen, margen, margen + ORIGINAL, margen + ORIGINAL))


def para_el_mapa(imagen, talla=TALLA, ancho=1):
    corte = recortada(imagen)
    assert pintados(corte) == pintados(imagen), 'un fotograma no cabe'
    chica = encoger(corte, talla, ancho)
    # Los pies del original caen un píxel por encima de su borde.
    return poner(chica, LADO_MAPA, PIES_MAPA + 1 - chica.height)


def mapa(paquete, quien, destino):
    """Una columna por rumbo; las filas, su reposo. En el grupo, después, las del paso."""
    talla = TALLA_NINO if quien == 'nino' else TALLA
    columnas = [[para_el_mapa(i, talla) for i in paquete.animacion([REPOSO[0] + '/'], rumbo, REPOSO[1])] for rumbo in RUMBOS]
    lamina(list(zip(*columnas)), LADO_MAPA).save(destino / 'mapa.png', optimize=True)


def mapa_del_grupo(paquete, caminar, quien, destino):
    """Lo mismo para el grupo: respira con su pose, y anda con piernas prestadas."""
    columnas = []
    for rumbo in RUMBOS:
        pose = con_su_ropa(paquete.pose(rumbo), quien)
        entera, cuerpo = para_el_mapa(pose), para_el_mapa(sin_piernas(pose, quien))
        columna = [agachada(entera, baja) for baja in (0, 0, 1, 1)]
        for paso in caminar.animacion([PASO[0] + '/'], rumbo, PASO[1]):
            andando = para_el_mapa(solo_piernas(recortada(paso), rumbo, quien), ancho=ANDARES[quien]['ancho'])
            andando.alpha_composite(cuerpo)
            columna.append(andando)
        columnas.append(columna)
    lamina(list(zip(*columnas)), LADO_MAPA).save(destino / 'mapa.png', optimize=True)


def al_acecho(paquete, quien, destino):
    """Quien espera en su sitio: su reposo de combate, de frente y a la talla del mapa. La maleta, con los brazos abiertos, algo menos."""
    reposo = paquete.animacion(GESTOS['idle'], 'south', FOTOGRAMAS)
    if quien in DEL_ARCHIVO:
        fotogramas = [para_el_mapa(i) for i in reposo]
    else:
        # Todos con el mismo suelo: la maleta salta, y no tiene que arrastrar el suelo con ella.
        chicas = [encoger(i, 0.7 if quien == 'maleta-mimico' else TALLA) for i in reposo]
        fotogramas = [poner(i, LADO_MAPA, PIES_MAPA + 1 - max(map(pisa, chicas))) for i in chicas]
    lamina([fotogramas], LADO_MAPA).save(destino / 'mapa.png', optimize=True)


def familia(paquete, destino):
    """A su tamaño, que son tres casillas: el reposo, de frente y a tres cuartos hacia cada lado."""
    for lado, rumbo in LADOS_FAMILIA.items():
        fotogramas = [recortada(i) for i in paquete.animacion([REPOSO[0] + '/'], rumbo, REPOSO[1])]
        lamina([fotogramas], ORIGINAL).save(destino / f'{lado}.png', optimize=True)


def main(carpeta, quienes):
    paquetes = {ruta.stem.lower().replace('_', '-'): ruta for ruta in carpeta.rglob('*.zip')}

    def abrir(nombre, quien):
        # O uno más largo que lo contenga: «Archivero_ahogado», «El_borron», «Familia_en_tienda_de_campana».
        ruta = paquetes.get(nombre) or next(r for n, r in sorted(paquetes.items()) if set(nombre.split('-')) <= set(n.split('-')))
        paquete = Paquete(ruta)
        paquete.comprobar(quien)
        return paquete

    for quien in quienes or [*GRUPO, 'relojero', *AL_ACECHO, *TUMORES, *VECINOS, FAMILIA]:
        destino = DESTINO / quien
        destino.mkdir(parents=True, exist_ok=True)
        paquete = abrir(f'{quien}-oeste-norte' if quien in GRUPO else quien, quien)
        if quien in GRUPO:
            combate(grupo_en_combate(paquete, quien), quien, destino)
            mapa_del_grupo(paquete, abrir('fluxor', 'fluxor'), quien, destino)
        elif quien in VECINOS:
            mapa(paquete, quien, destino)
        elif quien == FAMILIA:
            familia(paquete, destino)
        else:
            combate(anomalia_en_combate(paquete, quien), quien, destino)
        if quien in AL_ACECHO:
            al_acecho(paquete, quien, destino)
        print(quien, *sorted(f.name for f in destino.glob('*.png')))


if __name__ == '__main__':
    main(Path(sys.argv[1]), sys.argv[2:])
