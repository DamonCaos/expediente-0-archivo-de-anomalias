/**
 * La ciudad que hay alrededor del puesto: el campamento de la cola, la calle
 * de los muelles y el pasillo por el que pasa la cinta. Solo datos; lo que se
 * lee está en guion-ciudad.ts y lo que pasa, en src/historia/ciudad.ts.
 *
 * El campamento usa el suelo de Brumalta. Los muelles y la cinta son láminas
 * enteras de PixelLab: aquí solo se dice por dónde se pasa (# no, . sí).
 */
import type { Casilla, Mapa } from '../mapa/tipos';
import { SUELO_SOLIDO } from './brumalta';
import { ocupadasPor, type Puesto } from './decorado';
import { sala } from './salas';

const fila = (dibujo: string, y: number, ...xs: number[]): Puesto[] => xs.map((x) => [dibujo, x, y]);

const [LINDE, HIERBA, CALLE] = ['~'.repeat(34), `~${';'.repeat(32)}~`, `~${','.repeat(32)}~`];
const SUELO_CAMPAMENTO: string[] = [
  LINDE, ...Array<string>(7).fill(HIERBA), ...Array<string>(5).fill(CALLE), ...Array<string>(5).fill(HIERBA), LINDE,
];

export const DECORADO_CAMPAMENTO: Puesto[] = [
  // Al norte, las tiendas de los que llevan más: ya parecen una calle.
  ['tienda-parches', 2, 5], ['tienda-remiendos', 6, 5], ['caseta', 10, 5],
  ['crate', 5, 6], ['barrel', 9, 6], ['woodpile', 13, 5], ['farola', 14, 7], ['farola', 5, 7],
  // Aquí alguien recibe cartas.
  ['tienda-buzon', 27, 6], ['buzon', 26, 7], ['farola', 31, 7],

  // La cola. No llega a ninguna parte, pero está muy bien señalizada.
  ['cola-cuerda', 2, 9], ['cola-cuerda', 8, 9],

  // Al sur, los que llegaron después.
  ['familia-derecha', 3, 15], ['tienda-campana', 8, 16], ['tienda-parches', 14, 17],
  ['olla', 7, 16], ['barrel', 12, 16], ['crate', 2, 17], ['farola', 1, 13], ['farola', 13, 14],
  ['tendedero', 19, 14], ['tombstone_cross', 24, 15], ['tombstone_cross', 26, 15], ['grave_candle', 25, 15],
  ['familia-frente', 20, 17], ['tienda-remiendos', 29, 16], ['farola', 28, 14], ['maleta-sellos', 17, 17],

  ...[2, 6, 10, 14, 18].flatMap((y) => fila('tree_pine_large', y, 0)), ...[4, 8, 12, 16].flatMap((y) => fila('tree_pine', y, 0)),
  ...[2, 6, 14, 18].flatMap((y) => fila('tree_pine_large', y, 33)), ...[4, 8, 16].flatMap((y) => fila('tree_pine', y, 33)),
  ...fila('tree_pine_large', 0, 2, 7, 13, 19, 25, 30), ...fila('tree_pine', 0, 4, 10, 16, 22, 28),
  ...fila('bush_green', 18, 4, 9, 16, 23, 30), ...fila('bush_round', 18, 6, 12, 19, 26),
];

/** Cada cuánto late la cuerda de la cola, en milisegundos: con alguien cogido a ella y sin nadie. */
export const PULSO = { cogida: 1150, suelta: 430 };
/** Sus tres tramos entre postes, en píxeles de la pieza: dónde empieza cada uno y lo que mide. */
export const TRAMOS_CUERDA: [number, number][] = [[8, 22], [37, 22], [66, 22]];

/** El solar de la casa desmontable: la casa va en él, entera o a medias, según el día. */
export const SOLAR: [number, number] = [17, 7];
export const HUELLA_CASA: [number, number] = [6, 3];

/** Por dónde se entra en cada sitio, a dos casillas de su salida: una E de más no devuelve atrás. */
export const ENTRADA_CAMPAMENTO: Casilla = { tileX: 30, tileY: 10 };
export const ENTRADA_MUELLES: Casilla = { tileX: 3, tileY: 5 };
export const ENTRADA_CINTA: Casilla = { tileX: 3, tileY: 10 };
/** Al subir de la cinta a la calle, y al entrar en ella por la cocina. */
export const FRENTE_BAJADA: Casilla = { tileX: 5, tileY: 5 };
export const COCINA: Casilla = { tileX: 17, tileY: 10 };
/** Delante de quien guarda la palanca del desvío. */
export const FRENTE_PALANCA: Casilla = { tileX: 10, tileY: 10 };

const MURO = '#'.repeat(21);

export const MAPAS_CIUDAD = {
  campamento: {
    id: 'campamento', nombre: 'El campamento de la cola', filas: SUELO_CAMPAMENTO, solido: SUELO_SOLIDO,
    decorado: DECORADO_CAMPAMENTO, ocupadas: ocupadasPor(DECORADO_CAMPAMENTO), ambiente: 'noche', entrada: ENTRADA_CAMPAMENTO,
  } satisfies Mapa,
  // La calle baja en diagonal: por eso se va abriendo hacia la derecha.
  muelles: sala('muelles', 'Calle de los muelles', ENTRADA_MUELLES, [
    MURO, MURO, MURO,
    '#.###################',
    '#.....###############',
    '##......#############',
    '##..........#########',
    '##............#######',
    '##.............##..##',
    '###................##',
    '####...............##',
    MURO,
  ]),
  cinta: sala('cinta', 'Pasillo de la cinta', ENTRADA_CINTA, [
    MURO, MURO, MURO, MURO, MURO, MURO, MURO, MURO, MURO,
    '#...................#',
    '#...................#',
    MURO,
  ]),
};

/** A qué altura de la lámina va lo que viaja en la cinta: la fila donde se apoya, en píxeles. */
export const ALTURA_CINTA = 92;
/** Lo que pasa por la cinta cuando está en marcha, y cada cuánto sale uno. */
export const EN_LA_CINTA = ['bulto-rojo', 'bulto-pardo', 'bulto-azul', 'bulto-verde', 'bulto-caja', 'bulto-pardo'];
