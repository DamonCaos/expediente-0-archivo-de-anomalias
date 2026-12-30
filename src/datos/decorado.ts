/**
 * Edificios y objetos de Brumalta, como datos: qué dibujo, dónde se apoya y
 * cuánto suelo ocupa. Los dibujos están en public/assets/brumalta/pueblo.
 */
export interface Luz {
  /** Desde el centro de la base, en píxeles del mapa. */
  x: number;
  y: number;
  radio: number;
  /** Las llamas tiemblan; las ventanas, no. */
  tiembla?: boolean;
}

export interface Dibujo {
  /** Casillas que ocupa y bloquea: ancho y fondo. Sin ella, se pisa. */
  huella: [number, number];
  /** Se pasa por encima o a través: velas, puertas abiertas, matas. */
  atravesable?: boolean;
  /** Tira animada: cuántos fotogramas trae. */
  fotogramas?: number;
  luces?: Luz[];
}

const casa: Dibujo = { huella: [4, 3], luces: [{ x: -13, y: -23, radio: 26 }, { x: 13, y: -23, radio: 26 }] };
const mata: Dibujo = { huella: [1, 1] };

export const DIBUJOS: Record<string, Dibujo> = {
  house_night_red: casa,
  house_night_blue: casa,
  house_night_green: casa,
  shop_bakery_night: casa,
  house_large_night_red: { huella: [4, 3], luces: [{ x: -18, y: -23, radio: 28 }, { x: 20, y: -23, radio: 26 }] },
  storehouse_night: { huella: [5, 3], luces: [{ x: 0, y: -52, radio: 22 }] },
  inn_night: {
    huella: [6, 4],
    luces: [{ x: -28, y: -24, radio: 32 }, { x: 24, y: -24, radio: 36 }, { x: 0, y: -52, radio: 34 }],
  },
  chapel_night: {
    huella: [4, 4],
    luces: [{ x: 0, y: -67, radio: 24 }, { x: -17, y: -26, radio: 24 }, { x: 17, y: -26, radio: 24 }],
  },
  mausoleum_night: { huella: [4, 3], luces: [{ x: 0, y: -20, radio: 40 }] },
  street_lantern: { huella: [1, 1], fotogramas: 4, luces: [{ x: 0, y: -33, radio: 44, tiembla: true }] },
  lamp_post: { huella: [1, 1], fotogramas: 4, luces: [{ x: 0, y: -28, radio: 38, tiembla: true }] },
  grave_candle: { huella: [1, 1], atravesable: true, luces: [{ x: 0, y: -8, radio: 14, tiembla: true }] },
  market_stall_fruit: { huella: [3, 1] },
  market_stall_bread_closed: { huella: [3, 1] },
  well: { huella: [2, 1] },
  notice_board_full: { huella: [2, 1] },
  bench: { huella: [2, 1] },
  woodpile: { huella: [2, 1] },
  barrel: mata, crate: mata, mailbox: mata, signpost: mata, scarecrow: mata,
  tree_oak: mata, tree_oak_large: mata, tree_pine: mata, tree_pine_large: mata, dead_tree: mata,
  bush_green: mata, bush_round: mata,
  tombstone_cross: mata, tombstone_broken: mata,
  fence_h: mata,
  fence_gate: { huella: [1, 1], atravesable: true },
  iron_fence_h: mata, iron_fence_post: mata,
};

/** Dibujo, columna izquierda de la huella y fila de su base. */
export type Puesto = [dibujo: string, tileX: number, tileY: number];

const fila = (dibujo: string, y: number, ...xs: number[]): Puesto[] => xs.map((x) => [dibujo, x, y]);

export const DECORADO: Puesto[] = [
  // Norte: casas, panadería, la torre del reloj, posada y almacén.
  ['house_night_red', 2, 6],
  ['shop_bakery_night', 11, 6],
  ['chapel_night', 19, 7],
  ['inn_night', 27, 6],
  ['storehouse_night', 34, 6],
  // Casas del oeste, del este y del sur.
  ['house_night_green', 2, 12],
  ['house_large_night_red', 31, 12],
  ['house_large_night_red', 5, 20],
  ['house_night_blue', 25, 20],

  // Mercado y plaza.
  ['market_stall_fruit', 7, 9],
  ['market_stall_bread_closed', 12, 10],
  ['barrel', 6, 10], ['crate', 10, 10],
  ['well', 21, 11],
  ['notice_board_full', 24, 8],
  ['bench', 18, 12], ['bench', 24, 12],

  // El archivo municipal: cerrado, tras la verja y entre tumbas sin nombre.
  ['mausoleum_night', 20, 15],
  ...fila('iron_fence_h', 15, 17, 18, 25, 26),
  ...fila('iron_fence_post', 15, 19, 24),
  ...fila('iron_fence_h', 13, 17, 18, 25, 26),
  ['tombstone_cross', 17, 14], ['tombstone_broken', 18, 14],
  ['tombstone_cross', 25, 14], ['tombstone_cross', 26, 14],
  ['tombstone_broken', 19, 14], ['tombstone_broken', 24, 14],
  ['grave_candle', 17, 14], ['grave_candle', 25, 14],

  // Farolas de gas.
  ...fila('street_lantern', 8, 15, 27, 37),
  ...fila('street_lantern', 13, 10, 29),
  ['street_lantern', 1, 15], ['street_lantern', 14, 15],
  ['street_lantern', 12, 19], ['street_lantern', 23, 22], ['street_lantern', 31, 22],
  ['lamp_post', 2, 22], ['lamp_post', 12, 22],

  // Estación.
  ['bench', 4, 22], ['signpost', 14, 22], ['crate', 10, 22], ['crate', 14, 24], ['woodpile', 15, 24],

  // El huerto del espantapájaros, al sur de la plaza.
  ['scarecrow', 21, 19],
  ...fila('fence_h', 21, 19, 20, 22), ['fence_gate', 21, 21],
  ['barrel', 24, 20],

  // Tumbas de la calle sur.
  ['tombstone_cross', 31, 19], ['tombstone_broken', 33, 18], ['tombstone_cross', 35, 19], ['tombstone_broken', 36, 21],
  ['grave_candle', 32, 19], ['grave_candle', 35, 20],
  ['dead_tree', 37, 19], ['dead_tree', 30, 19],

  // Callejón oeste.
  ['barrel', 2, 8], ['crate', 2, 9],

  // Árboles y matas sueltos.
  ['tree_oak', 9, 4], ['tree_oak_large', 7, 3], ['tree_pine', 14, 2], ['tree_oak', 17, 3], ['tree_pine_large', 24, 5],
  ['tree_pine', 25, 3], ['bush_round', 15, 5], ['bush_green', 17, 6], ['bush_round', 24, 6], ['bush_green', 33, 4],
  ['mailbox', 7, 5], ['bush_green', 10, 5],
  ['tree_oak_large', 8, 13], ['tree_oak', 13, 13], ['bush_round', 11, 14], ['bush_green', 9, 15],
  ['tree_oak', 28, 14], ['dead_tree', 38, 15], ['bush_round', 30, 11], ['bush_green', 38, 12], ['tree_pine_large', 38, 10],
  ['mailbox', 35, 12],
  ['tree_pine_large', 2, 19], ['tree_pine', 3, 21], ['tree_oak_large', 10, 19], ['tree_oak', 15, 20], ['bush_green', 9, 20],
  ['bush_round', 14, 18], ['tree_oak', 24, 18], ['bush_green', 29, 20], ['bush_green', 22, 24], ['bush_round', 27, 24],
  ['mailbox', 9, 18],

  // El bosque que cierra el pueblo. Por la carretera del norte no sale nadie.
  ...fila('tree_pine_large', 0, 1, 5, 9, 13, 18, 22, 26, 31, 35, 38),
  ...fila('tree_pine', 0, 3, 7, 11, 15, 20, 24, 28, 33, 37),
  ...[2, 6, 10, 14, 18, 22].flatMap((y) => [...fila('tree_pine_large', y, 0, 39)]),
  ...[4, 8, 12, 17, 20].flatMap((y) => [...fila('tree_pine', y, 0, 39)]),
  ...fila('bush_green', 25, 15, 18, 21, 25, 29, 32, 38),
  ...fila('bush_round', 25, 2, 6, 10, 17, 23, 27, 34),
];

/** Casillas que bloquea un puesto. */
export function casillasDe([dibujo, tileX, tileY]: Puesto): [number, number][] {
  const { huella: [ancho, fondo], atravesable } = DIBUJOS[dibujo];
  if (atravesable) return [];
  return Array.from({ length: ancho * fondo }, (_, i) => [tileX + (i % ancho), tileY - Math.floor(i / ancho)]);
}

/** «x,y» de todo el suelo ocupado. */
export const OCUPADAS: ReadonlySet<string> = new Set(DECORADO.flatMap(casillasDe).map(([x, y]) => `${x},${y}`));
