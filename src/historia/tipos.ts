/** Vocabulario de la historia. Solo tipos y listas: no importa nada del juego. */

/** Por dónde va la historia de Brumalta, en orden. */
export const FASES = [
  /** En el tren, antes de bajar. */
  'llegada',
  /** En Brumalta, reuniendo testimonios. */
  'investigacion',
  /** Con el Archivo abierto y el Relojero dentro. */
  'archivo',
  /** Resuelto lo del Relojero, aún en el pueblo. */
  'resuelta',
  /** De vuelta en el tren, con un expediente en el asiento. */
  'salida',
  /** Leído el expediente: la demo ha terminado. */
  'cerrada',
] as const;
export type Fase = typeof FASES[number];

/** Cómo acabó lo del Relojero. */
export type Desenlace = 'contencion' | 'eliminacion';

export const yaEn = (partida: { fase: Fase }, fase: Fase): boolean =>
  FASES.indexOf(partida.fase) >= FASES.indexOf(fase);
