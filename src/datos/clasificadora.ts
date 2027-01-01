/**
 * La segunda zona como datos puros: el puesto fronterizo, sus salas y el
 * vagón en el que se llega. Lo que se lee está en guion-clasificadora.ts; lo
 * que pasa al tocar cada cosa, en src/historia/clasificadora.ts.
 *
 * El puesto usa la leyenda del suelo de Brumalta. Las salas son láminas
 * enteras de PixelLab: aquí solo se dice por dónde se pasa (# no, . sí).
 */
import type { Casilla, Mapa } from '../mapa/tipos';
import { SUELO_SOLIDO } from './brumalta';
import { casillasDe, type Puesto } from './decorado';

const fila = (dibujo: string, y: number, ...xs: number[]): Puesto[] => xs.map((x) => [dibujo, x, y]);

const SUELO_PUESTO: string[] = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~;;;;;;;;;;;;;;;,,,,,,,;;;;;;,,,,,,,,~',
  '~;;;;;;;;;;;;;;;,,,,,,,;;;;;;;;;;;;;;~',
  '~;;;;;;;;;;;;;;;,,,,,,,;;;;;;;;;;;;;;~',
  '~;;;;;;;;;;;;;;;,,,,,,,;;;;;;;;;;;;;;~',
  '~;;;;;;;;;;;;;;;,,,,,,,;;;;;;;;;;;;;;~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~====================================~',
  '~====================================~',
  '~EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
];

export const DECORADO_PUESTO: Puesto[] = [
  // Al norte, los almacenes y, por delante, la cinta que entra en la máquina.
  ['almacen', 2, 3], ['almacen', 9, 3], ['almacen', 23, 3], ['almacen', 30, 3],
  ...fila('cinta', 4, 2, 8, 14, 21, 27, 33), ...fila('cinta-maleta', 4, 5, 11, 24, 30),
  ['maquina', 17, 5], ['barrel', 1, 4], ['crate', 36, 4],
  ...fila('farola', 6, 4, 12, 26, 34),

  // La consigna y su ventanilla de objetos perdidos; enfrente, la sala de maletas y el café.
  ['cajones', 3, 10], ['ventanilla', 7, 10], ['cajones', 10, 10], ['ventanilla-vacia', 14, 10],
  ['notice_board_full', 18, 10],
  ['almacen', 22, 11], ['casa-baja', 30, 11],
  ['papeles', 2, 10], ['papeles', 28, 11],
  ['farola', 21, 12], ['farola', 35, 11],

  // Las familias que esperan turno.
  ['tienda-campana', 2, 15], ['familia-derecha', 8, 14], ['tienda-campana', 11, 17], ['familia-frente', 4, 18],
  ['tienda-campana', 30, 16], ['familia-izquierda', 25, 15],
  ['barrel', 7, 17], ['crate', 9, 17], ['bench', 20, 15], ['maleta-azul', 17, 14],
  ['maleta-alta', 34, 17], ['maleta-sellos', 32, 18], ['maleta-roja', 28, 17], ['woodpile', 35, 13],
  ['farola', 1, 17], ['farola', 16, 17], ['farola', 24, 17],

  // El control de la estación: la misma cinta, de lado a lado, con un torno en medio.
  ['crate', 1, 19], ['barrel', 2, 19],
  ...fila('cinta', 19, 3, 9, 15, 22, 28, 34), ...fila('cinta-maleta', 19, 6, 12, 19, 25, 31),
  ['bench', 6, 20], ['bench', 29, 20], ['farola', 13, 20], ['farola', 23, 20],

  // El bosque llega hasta aquí. La cola, también.
  ...[2, 6, 10, 14, 18, 22].flatMap((y) => fila('tree_pine_large', y, 0, 37)),
  ...[4, 8, 12, 16, 20].flatMap((y) => fila('tree_pine', y, 0, 37)),
  ...fila('tree_pine_large', 0, 1, 6, 13, 22, 28, 35), ...fila('tree_pine', 0, 3, 9, 15, 25, 32),
];

const ocupadas = (decorado: Puesto[]): ReadonlySet<string> => new Set(decorado.flatMap(casillasDe).map(([x, y]) => `${x},${y}`));

// ---------- Sitios ----------

/** Al bajar del tren, en el andén. */
export const ANDEN: Casilla = { tileX: 9, tileY: 21 };
/** El torno del control: por él se sale a la ciudad. */
export const TORNO: Casilla = { tileX: 18, tileY: 19 };
/** Tras una derrota, delante del café. */
export const DESPERTAR_PUESTO: Casilla = { tileX: 27, tileY: 13 };
/** Al pie de la máquina, por donde se baja, y donde se queda el grupo al salir. */
export const ESCALERAS: Casilla = { tileX: 18, tileY: 6 };
export const FRENTE_ESCALERAS: Casilla = { tileX: 19, tileY: 8 };
export const PUERTA_MALETAS: Casilla = { tileX: 24, tileY: 12 };
export const FRENTE_MALETAS: Casilla = { tileX: 24, tileY: 14 };

// ---------- Salas ----------

const SOLIDO = new Set(['#']);
/** Una lámina de 21 por 12 casillas, y por dónde se anda. */
const sala = (id: Mapa['id'], nombre: string, entrada: Casilla, filas: string[]): Mapa =>
  ({ id, nombre, filas, solido: SOLIDO, decorado: [], ocupadas: new Set(), ambiente: 'puesto', entrada });
const MURO = '#'.repeat(21);

const LIBRE_LABERINTO = [
  MURO, MURO, MURO,
  '##.................##',
  '##.................##',
  '##.................##',
  '###...............###',
  '###...............###',
  '##.................##',
  '##.................##',
  '##.................##',
  MURO,
];

/** Las bifurcaciones del laberinto, en orden. */
export const TRAMOS = ['laberinto-1', 'laberinto-2', 'laberinto-3', 'laberinto-4', 'laberinto-5', 'laberinto-6'] as const;
export type IdTramo = typeof TRAMOS[number];
const ENTRADA_TRAMO: Casilla = { tileX: 10, tileY: 9 };

export const MAPAS_CLASIFICADORA = {
  puesto: {
    id: 'puesto', nombre: 'Puesto Electrónico de Clasificación', filas: SUELO_PUESTO, solido: SUELO_SOLIDO,
    decorado: DECORADO_PUESTO, ocupadas: ocupadas(DECORADO_PUESTO), ambiente: 'noche', entrada: { tileX: 19, tileY: 17 },
  } satisfies Mapa,
  maletas: sala('maletas', 'Sala de maletas', { tileX: 9, tileY: 9 }, [
    MURO, MURO, MURO, MURO, MURO, MURO,
    '#########..##########',
    '#########..##########',
    '#########..##########',
    '#########..##########',
    '#########..##########',
    MURO,
  ]),
  ...Object.fromEntries(TRAMOS.map((id, i) => [id, sala(id, `Clasificación · Pasillo ${i + 1}`, ENTRADA_TRAMO, LIBRE_LABERINTO)])) as
    Record<IdTramo, Mapa>,
  clasificadora: sala('clasificadora', 'Sala de la Clasificadora', { tileX: 10, tileY: 8 }, [
    MURO, MURO, MURO, MURO,
    '###...............###',
    '##.................##',
    '##................###',
    '##................###',
    '##.................##',
    '##................###',
    '########.....########',
    MURO,
  ]),
};

// ---------- Dónde se respira ----------

/**
 * Bultos de la lámina de la sala de maletas que suben y bajan un píxel o dos:
 * esquina y tamaño, en píxeles de la lámina, y lo que tarda cada uno, en ms.
 */
export const RESPIRAN: { x: number; y: number; ancho: number; alto: number; tarda: number }[] = [
  { x: 166, y: 49, ancho: 40, alto: 17, tarda: 3400 },
  { x: 121, y: 49, ancho: 33, alto: 17, tarda: 2900 },
  { x: 100, y: 125, ancho: 39, alto: 30, tarda: 2300 },
  { x: 176, y: 125, ancho: 41, alto: 33, tarda: 3100 },
  { x: 118, y: 91, ancho: 28, alto: 20, tarda: 2600 },
  { x: 172, y: 90, ancho: 23, alto: 20, tarda: 3700 },
];
