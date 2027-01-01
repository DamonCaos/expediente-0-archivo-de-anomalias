/** Vocabulario de la historia. Solo tipos y listas: no importa nada del juego. */

/** Por dónde va la historia de una zona, en orden. Son las mismas en todas. */
export const FASES = [
  /** En el tren, antes de bajar. */
  'llegada',
  /** En la calle, averiguando. */
  'investigacion',
  /** Abierto el sitio donde espera el jefe. */
  'archivo',
  /** Resuelto lo del jefe, aún sin subir al tren. */
  'resuelta',
  /** De vuelta en el tren, con algo que leer en el asiento. */
  'salida',
  /** Leído: la zona ha terminado. */
  'cerrada',
] as const;
export type Fase = typeof FASES[number];

/** Cómo acabó lo del jefe de una zona. */
export type Desenlace = 'contencion' | 'eliminacion';

/** Lo que queda escrito de una zona cerrada. */
export interface Caso {
  desenlace: Desenlace;
  pistas: string[];
  resueltos: string[];
  marcas: string[];
}

export const yaEn = (partida: { fase: Fase }, fase: Fase): boolean =>
  FASES.indexOf(partida.fase) >= FASES.indexOf(fase);
