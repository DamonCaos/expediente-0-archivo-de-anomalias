/**
 * Datos puros de Brumalta (sin Phaser): mapa por tiles, NPCs, anomalías y
 * las claves del Protocolo. Contenido como datos, según docs/arquitectura.md,
 * para que los capítulos siguientes añadan pueblos sin tocar sistemas.
 *
 * Leyenda del mapa:
 *  . hierba   , calle/plaza   # tejado   M muro   A archivo municipal
 *  E estación  F farola       R reloj de la plaza   ~ agua/niebla (borde)
 */
export const TAM_TILE = 16;

export const MAPA_BRUMALTA: string[] = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~....#####......,......#####......#####~',
  '~....#MMM#......,......#MMM#......#MMM#~',
  '~....#MMM#..F...,..F...#MMM#..F...#MMM#~',
  '~....#####......,......#####......#####~',
  '~...............,......................~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~.....,.....F.......,,,,......F.....,..~',
  '~.....,..........,,,,R,,,,..........,..~',
  '~.....,..........,,,,,,,,,,.........,..~',
  '~.#####.....,....,,,,,,,,,,....#####,..~',
  '~.#MMM#.....,......,,,,......F.#MMM#,..~',
  '~.#MMM#..F..,...................#MMM#..~',
  '~.#####.....,....AAAAAAAAAA.....#####..~',
  '~.....,......F...AAAAAAAAAA...F.....,..~',
  '~.....,..........AAMMMMMMAA.........,..~',
  '~,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,~',
  '~......F.........,.........F...........~',
  '~....#####.......,.......#####.........~',
  '~....#MMM#...F...,..F....#MMM#....F....~',
  '~....#MMM#.......,.......#MMM#.........~',
  '~....#####.......,.......#####.........~',
  '~................,.....................~',
  '~.EEEEEEEEEEEE...,,,,,,,,,,,,,,,,,,,,,.~',
  '~.EEEEEEEEEEEE.........................~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
];

/** Tiles que bloquean el paso. */
export const TILES_SOLIDOS = new Set(['#', 'M', 'A', 'E', 'F', 'R', '~']);

/** Posición inicial del grupo: junto a la estación, al sur del pueblo. */
export const INICIO = { tileX: 16, tileY: 22 };

export interface Casilla { tileX: number; tileY: number }

/** A menos de estos píxeles se puede hablar, entrar, leer o combatir. */
export const RADIO_INTERACCION = 30;

export const TIENDA: Casilla = { tileX: 10, tileY: 8 };
export const POSADA: Casilla = { tileX: 29, tileY: 8 };

export interface AnomaliaMapa extends Casilla {
  /** Id de src/datos/encuentros.ts. */
  encuentro: string;
  rotulo: string;
  /**
   * Dónde se reaparece tras el combate. Fuera del alcance de todo: al lado
   * de la anomalía, una E de más al cerrar los resultados volvía a combatir.
   */
  vuelta: Casilla;
}

/** Anomalías visibles en el pueblo, cada una con su Protocolo. */
export const ANOMALIAS: AnomaliaMapa[] = [
  { tileX: 33, tileY: 15, encuentro: 'archivo-exterior', rotulo: '⚠ ANOMALÍA', vuelta: { tileX: 28, tileY: 16 } },
  { tileX: 4, tileY: 8, encuentro: 'callejon-oeste', rotulo: '⚠ ANOMALÍA', vuelta: { tileX: 7, tileY: 6 } },
  { tileX: 33, tileY: 21, encuentro: 'calle-sur', rotulo: '⚠ ANOMALÍA FUERTE', vuelta: { tileX: 29, tileY: 23 } },
];

/** Tras una derrota, delante de la posada, que es donde se despierta. */
export const VUELTA_DERROTA: Casilla = { tileX: 28, tileY: 10 };

export interface Npc {
  id: string;
  nombre: string;
  tileX: number;
  tileY: number;
  color: number;
  dialogo: string[];
}

export const NPCS: Npc[] = [
  {
    id: 'panadera',
    nombre: 'Panadera',
    tileX: 13,
    tileY: 7,
    color: 0xd9a05b,
    dialogo: [
      'Buenos días. O tardes. Aquí ya no se sabe.',
      'Horneé para el funeral de mañana. Llevo un mes horneando para el funeral de mañana.',
      'Si ves al Relojero, dile que el pan se enfría. Como todo lo demás, supongo.',
    ],
  },
  {
    id: 'revisor',
    nombre: 'Revisor de la estación',
    tileX: 8,
    tileY: 22,
    color: 0x5b7fa6,
    dialogo: [
      'Billetes, por favor. El tren de las seis sesenta y seis sale a su hora.',
      'Billetes, por favor. El tren de las seis sesenta y seis sale a su hora.',
      'Perdone… ¿le he dicho ya lo del tren? Es que hoy todo suena a eco.',
    ],
  },
  {
    id: 'nino',
    nombre: 'Niño del dibujo',
    tileX: 26,
    tileY: 9,
    color: 0x8fbf6f,
    dialogo: [
      '¡Sois vosotros! Os dibujé ayer. Y anteayer. Siempre salís igual.',
      'En mi dibujo hay un señor con muchos relojes. Él no sale igual nunca.',
      'Dice que si repetís lo mismo dos veces, se enfada. Yo no repito. Yo no repito.',
    ],
  },
];

export interface ClaveProtocolo {
  id: string;
  titulo: string;
  tileX: number;
  tileY: number;
  texto: string[];
}

/** Una nota por regla: quien la lee entra al combate sabiéndola. */
export const CLAVES: ClaveProtocolo[] = [
  {
    id: 'clave-nunca-repitas',
    titulo: 'Nota archivada sin expediente',
    tileX: 31,
    tileY: 15,
    texto: [
      '«Procedimiento provisional. Anomalía del reloj: NUNCA REPITAS.»',
      '«La misma persona no debe hacer lo mismo dos veces seguidas. Lo cuenta. Lo cose.»',
      '«Si lo rompes una vez, avisa. La segunda, cobra.» — Sin firma. Sin sello.',
    ],
  },
  {
    id: 'clave-no-mires',
    titulo: 'Hoja arrancada de un parte',
    tileX: 3,
    tileY: 14,
    texto: [
      '«Callejón oeste. Dos sujetos. NO MIRES DIRECTAMENTE.»',
      '«Que nadie vaya dos veces seguidas a por el mismo. Cambia de objetivo, cúbrete o ayuda a otro.»',
      '«El agente que redacta miró tres veces. El resto del parte está en blanco.»',
    ],
  },
  {
    id: 'clave-silencio',
    titulo: 'Cartel de sala de lectura',
    tileX: 36,
    tileY: 24,
    texto: [
      '«SILENCIO EN LA SALA. Norma vigente también en la calle sur.»',
      '«El primero en actuar cada vez no hará ruido: ni armas ni frascos. Después, da igual.»',
      '«Las magias no suenan. Nadie sabe por qué. No pregunte en voz alta.»',
    ],
  },
];

/** ¿Es sólido el tile en coordenadas de mapa? Fuera del mapa = sólido. */
export function esSolido(tileX: number, tileY: number): boolean {
  const fila = MAPA_BRUMALTA[tileY];
  if (!fila || tileX < 0 || tileX >= fila.length) return true;
  return TILES_SOLIDOS.has(fila[tileX]);
}
