/**
 * Edificios y objetos, como datos: qué dibujo, dónde se apoya y cuánto suelo
 * ocupa; y los de Brumalta, en su sitio. Los de PixelLab, con nombre en español,
 * están en public/assets/entornos; los demás, en public/assets/brumalta/pueblo.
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
  /**
   * De PixelLab, a su tamaño: la columna del dibujo que va en el centro de la
   * huella (un letrero que sobresale no descentra la casa). Los del paquete,
   * que vienen al doble y de día, no lo llevan.
   */
  eje?: number;
  /** Píxeles que asoma por debajo de su huella: los escalones que dan a la calle. */
  asoma?: number;
  luces?: Luz[];
  /** Carpeta de public/assets/entornos, si no es la del pueblo. */
  carpeta?: 'clasificadora';
  /** Se mueve solo: la textura es una tira de figuras.ts, con su animación. */
  tira?: true;
}

const mata: Dibujo = { huella: [1, 1] };
/** Del puesto fronterizo: pieza de PixelLab de ese ancho, centrada en su huella. */
const delPuesto = (ancho: number, huella: [number, number], resto: Partial<Dibujo> = {}): Dibujo =>
  ({ huella, eje: Math.floor(ancho / 2), carpeta: 'clasificadora', ...resto });
/** Una familia en su tienda, con el farol encendido. */
const familia: Dibujo = { huella: [3, 2], eje: 24, tira: true, luces: [{ x: 0, y: -14, radio: 34, tiembla: true }] };

export const DIBUJOS: Record<string, Dibujo> = {
  panaderia: { huella: [4, 3], eje: 32, luces: [{ x: 0, y: -14, radio: 34 }, { x: -5, y: -33, radio: 16 }, { x: 18, y: -33, radio: 16 }] },
  'casa-baja': { huella: [4, 3], eje: 32, luces: [{ x: 1, y: -14, radio: 32 }, { x: 6, y: -33, radio: 16 }, { x: -17, y: -33, radio: 16 }] },
  'casa-alta': { huella: [4, 3], eje: 23, luces: [{ x: -10, y: -33, radio: 20 }, { x: 10, y: -33, radio: 20 }] },
  almacen: { huella: [5, 3], eje: 29, luces: [{ x: 0, y: -12, radio: 30 }] },
  posada: {
    huella: [6, 4], eje: 42,
    luces: [{ x: -18, y: -32, radio: 32 }, { x: 18, y: -30, radio: 32 }, { x: 28, y: -14, radio: 26 }, { x: 2, y: -14, radio: 24 }],
  },
  torre: { huella: [4, 4], eje: 21, luces: [{ x: 0, y: -61, radio: 34 }, { x: 0, y: -34, radio: 18 }] },
  archivo: { huella: [4, 3], eje: 33, asoma: 5, luces: [{ x: -25, y: -14, radio: 30, tiembla: true }, { x: 24, y: -14, radio: 30, tiembla: true }] },
  farola: { huella: [1, 1], eje: 5, luces: [{ x: 0, y: -34, radio: 46, tiembla: true }] },
  fuente: { huella: [2, 1], eje: 17, asoma: -4 },
  grave_candle: { huella: [1, 1], atravesable: true, luces: [{ x: 0, y: -8, radio: 14, tiembla: true }] },
  market_stall_fruit: { huella: [3, 1] },
  market_stall_bread_closed: { huella: [3, 1] },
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

  maquina: delPuesto(74, [4, 2], {
    asoma: -4, luces: [{ x: -20, y: -42, radio: 24, tiembla: true }, { x: 24, y: -42, radio: 22 }, { x: 0, y: -14, radio: 40 }],
  }),
  cinta: delPuesto(48, [3, 1]), 'cinta-maleta': delPuesto(48, [3, 1]),
  cajones: delPuesto(69, [4, 1]),
  ventanilla: delPuesto(44, [3, 1], { luces: [{ x: 0, y: -24, radio: 34 }] }),
  'ventanilla-vacia': delPuesto(44, [3, 1], { luces: [{ x: 0, y: -24, radio: 26 }] }),
  papeles: delPuesto(20, [1, 1]),
  'tienda-campana': delPuesto(72, [4, 2], { luces: [{ x: -18, y: -14, radio: 30, tiembla: true }] }),
  'maleta-roja': delPuesto(28, [1, 1]),
  'maleta-alta': delPuesto(41, [2, 1]), 'maleta-sellos': delPuesto(41, [2, 1]),
  'tienda-parches': delPuesto(52, [3, 2]), 'tienda-remiendos': delPuesto(52, [3, 2]),
  caseta: delPuesto(46, [3, 2], { luces: [{ x: 0, y: -14, radio: 26 }] }),
  'tienda-buzon': delPuesto(70, [4, 2], { luces: [{ x: -16, y: -14, radio: 30, tiembla: true }] }),
  'casa-a-medias': delPuesto(107, [6, 3], { luces: [{ x: -12, y: -14, radio: 34, tiembla: true }] }),
  'casa-familia': delPuesto(107, [6, 3], { luces: [{ x: -12, y: -14, radio: 34, tiembla: true }, { x: 24, y: -40, radio: 22 }] }),
  'tejado-suelto': delPuesto(46, [3, 2]), 'sillas-urnas': delPuesto(40, [2, 1]), 'sillas-libres': delPuesto(40, [2, 1]),
  buzon: delPuesto(26, [1, 1]), 'cola-cuerda': delPuesto(96, [6, 1]), tendedero: delPuesto(47, [3, 1]),
  olla: delPuesto(19, [1, 1], { luces: [{ x: 0, y: -4, radio: 30, tiembla: true }] }),
  'familia-frente': familia, 'familia-derecha': familia, 'familia-izquierda': familia,
};

/** Dibujo, columna izquierda de la huella y fila de su base. */
export type Puesto = [dibujo: string, tileX: number, tileY: number];

const fila = (dibujo: string, y: number, ...xs: number[]): Puesto[] => xs.map((x) => [dibujo, x, y]);

/** La torre, cuando ya no marca ninguna hora. */
export const TORRE_SIN_AGUJAS = 'torre-sin-agujas';

export const DECORADO: Puesto[] = [
  // Norte: casas, panadería, la torre del reloj, posada y almacén.
  ['casa-alta', 2, 6],
  ['panaderia', 11, 6],
  ['torre', 19, 7],
  ['posada', 27, 6],
  ['almacen', 34, 6],
  // Casas del oeste, del este y del sur.
  ['casa-alta', 2, 12],
  ['casa-baja', 31, 12],
  ['casa-baja', 5, 20],
  ['casa-alta', 25, 20],

  // Mercado y plaza.
  ['market_stall_fruit', 7, 9],
  ['market_stall_bread_closed', 12, 10],
  ['barrel', 6, 10], ['crate', 10, 10],
  ['fuente', 21, 11],
  ['notice_board_full', 24, 8],
  ['bench', 18, 12], ['bench', 24, 12],

  // El archivo municipal: cerrado, tras la verja y entre tumbas sin nombre.
  ['archivo', 20, 15],
  ...fila('iron_fence_h', 15, 17, 18, 25, 26),
  ...fila('iron_fence_post', 15, 19, 24),
  ...fila('iron_fence_h', 13, 17, 18, 25, 26),
  ['tombstone_cross', 17, 14], ['tombstone_broken', 18, 14],
  ['tombstone_cross', 25, 14], ['tombstone_cross', 26, 14],
  ['tombstone_broken', 19, 14], ['tombstone_broken', 24, 14],
  ['grave_candle', 17, 14], ['grave_candle', 25, 14],

  // Farolas de gas.
  ...fila('farola', 8, 15, 27, 37),
  ...fila('farola', 13, 10, 29),
  ['farola', 1, 15], ['farola', 14, 15],
  ['farola', 12, 19], ['farola', 23, 22], ['farola', 31, 22],
  ['farola', 2, 22], ['farola', 12, 22],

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

/** Lo que pone la historia y no el mapa (piezasDe, en src/historia/cosas-ciudad.ts). */
export const PIEZAS_HISTORIA = ['casa-a-medias', 'casa-familia', 'tejado-suelto', 'sillas-urnas', 'sillas-libres'];

/** «x,y» de todo el suelo que ocupa ese decorado. */
export const ocupadasPor = (decorado: Puesto[]): ReadonlySet<string> => new Set(decorado.flatMap(casillasDe).map(([x, y]) => `${x},${y}`));
export const OCUPADAS: ReadonlySet<string> = ocupadasPor(DECORADO);
