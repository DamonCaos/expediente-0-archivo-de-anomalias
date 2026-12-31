"""
Prepara los sprites de PixelLab: de los ZIP exportados a las tiras del juego.
Lo que los ZIP no traen (caminar, y combatir de espaldas y de perfil) lo saca
gestos.py de las poses fijas, mientras no haya animaciones de verdad.

    python3 tools/sprites.py <carpeta con fluxor.zip, pristel.zip, crawly.zip y relojero.zip>

Deja en public/assets/personajes/<quien>/ una tira por animación, ya a su
tamaño en pantalla: en el juego van a escala 1 y no se estira nada. Los ZIP
no se suben. Medidas y nombres, los de src/arte/figuras.ts. Necesita Pillow.
"""
import sys
import zipfile
from io import BytesIO
from pathlib import Path

from PIL import Image

from gestos import COMBATE, RUMBOS, VUELTA, andar, combatir, sin_motas

DESTINO = Path(__file__).resolve().parent.parent / 'public/assets/personajes'
# Cada fotograma de combate, y la fila donde pisan todos.
LADO, PIES = 104, 88
FOTOGRAMAS = 9
# Cómo empieza la carpeta de cada animación en el ZIP. Del grupo, de frente
# solo hacen falta el reposo (el retrato) y la caída: pelea dando la espalda.
GRUPO = {'idle': 'Idle', 'muerte': 'Death'}
FIGURAS = {
    'fluxor': GRUPO, 'pristel': GRUPO, 'crawly': GRUPO,
    'relojero': {'idle': 'Idle', 'ataque': 'Attack', 'dano': 'Hurt', 'rebobinado': 'Special'},
}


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
    """El trío, a vez y media; el Relojero, al doble: así le saca la cabeza a los tres."""
    if quien == 'relojero':
        return imagen.resize((imagen.width * 2, imagen.height * 2), Image.NEAREST)
    return al_triple(imagen).resize((imagen.width * 3 // 2, imagen.height * 3 // 2), Image.NEAREST)


def para_mapa(imagen):
    """
    A tres cuartos, para que midan como los vecinos. Cada píxel se queda con
    uno de los colores que tapa (el más parecido a la media, con ventaja para
    el que más ocupa): ni borrones ni contornos a medias.
    """
    lado, paso = imagen.width * 3 // 4, 4 / 3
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


def en_tira(imagenes, lado):
    tira = Image.new('RGBA', (lado * len(imagenes), lado))
    for k, imagen in enumerate(imagenes):
        tira.paste(imagen, (k * lado, 0))
    return tira


def encuadrar(imagenes, suelo):
    """Centradas y con los pies en la misma fila. Si algo se sale, mejor enterarse aquí."""
    salida = []
    for imagen in imagenes:
        cuadro = Image.new('RGBA', (LADO, LADO))
        cuadro.paste(imagen, ((LADO - imagen.width) // 2, PIES - suelo))
        assert pintados(cuadro) == pintados(imagen), 'un fotograma no cabe'
        salida.append(cuadro)
    return salida


def grupo_en_combate(quien, pose, caida, destino):
    """De espaldas y de perfil. Al caer se vuelve hacia la cámara y acaba como en PixelLab."""
    for vista, datos in COMBATE.items():
        original = pose(datos['rumbo'])
        suelo = original.getbbox()[3]
        en_su_sitio = lambda r: encuadrar([para_combate(pose(r), quien)], suelo * 3 // 2)[0]
        gestos = combatir(en_su_sitio(datos['rumbo']), quien, vista, suelo, PIES)
        giro = [en_su_sitio(r) for r in VUELTA[vista]]
        gestos['muerte'] = giro + caida[len(giro):]
        for gesto, fotogramas in gestos.items():
            assert len(fotogramas) == FOTOGRAMAS
            en_tira(fotogramas, LADO).save(destino / f'{vista}-{gesto}.png', optimize=True)


def main(carpeta):
    for quien, animaciones in FIGURAS.items():
        destino = DESTINO / quien
        destino.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(carpeta / f'{quien}.zip') as paquete:
            nombres = sorted(paquete.namelist())
            leer = lambda nombre: Image.open(BytesIO(paquete.read(nombre))).convert('RGBA')
            pose = lambda rumbo: leer(next(n for n in nombres if n.endswith(f'/rotations/{rumbo}.png')))
            suelo, caida = None, None
            for gesto, empieza in animaciones.items():
                rutas = [n for n in nombres if f'/animations/{empieza}' in n and '/south/' in n and n.endswith('.png')]
                assert len(rutas) == FOTOGRAMAS, f'{quien} {gesto}: {len(rutas)} fotogramas'
                imagenes = [para_combate(leer(n), quien) for n in rutas]
                suelo = suelo or imagenes[0].getbbox()[3]
                fotogramas = encuadrar(imagenes, suelo)
                if gesto == 'muerte':
                    caida = [sin_motas(f, 24) for f in fotogramas]
                else:
                    en_tira(fotogramas, LADO).save(destino / f'combate-{gesto}.png', optimize=True)
            # El Relojero no sale en el mapa ni cae: espera detrás de su puerta.
            if quien != 'relojero':
                grupo_en_combate(quien, pose, caida, destino)
                # Una columna por rumbo y una fila por fotograma del paso.
                ciclos = [andar(para_mapa(pose(r)), quien, r) for r in RUMBOS]
                lado = ciclos[0][0].width
                hoja = Image.new('RGBA', (lado * len(RUMBOS), lado * len(ciclos[0])))
                for x, ciclo in enumerate(ciclos):
                    for y, fotograma in enumerate(ciclo):
                        hoja.paste(fotograma, (x * lado, y * lado))
                hoja.save(destino / 'mapa-andar.png', optimize=True)
        print(quien, *sorted(f.name for f in destino.glob('*.png')))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
