/**
 * Reparto: qué dibujo lleva cada cual. Es provisional y se cambia aquí, en
 * una línea: la imagen definitiva de los protagonistas la decide Javi.
 * Las carpetas están en public/assets/brumalta/personajes.
 */
import type { Direccion } from '../mapa/direccion';

export interface Papel {
  carpeta: string;
  /** Color que se mezcla con el dibujo al cargarlo, para no repetir a dos vecinos iguales. */
  tinte?: number;
}

export const REPARTO: Record<string, Papel> = {
  fluxor: { carpeta: 'cazador' },
  pristel: { carpeta: 'sacerdotisa' },
  // Siempre ha estado ahí (docs/diseno.md §3).
  crawly: { carpeta: 'anciano' },
  panadera: { carpeta: 'aldeana' },
  revisor: { carpeta: 'mercader', tinte: 0xb4c4ff },
  nino: { carpeta: 'nino' },
  tienda: { carpeta: 'mercader' },
  posada: { carpeta: 'posadero' },
};

/** Quienes andan por el mapa: cargan también las tiras de marcha. */
export const ANDAN = ['fluxor', 'pristel', 'crawly', 'panadera', 'revisor', 'nino'];

export const DIRECCIONES: Direccion[] = ['down', 'left', 'right', 'up'];
export type Gesto = 'idle' | 'walk';

/** Medida de cada fotograma en las láminas, y cuántos trae cada gesto. */
export const FOTOGRAMA = { ancho: 48, alto: 64 };
export const PASOS: Record<Gesto, { fotogramas: number; ritmo: number }> = {
  idle: { fotogramas: 4, ritmo: 4 },
  walk: { fotogramas: 6, ritmo: 10 },
};

/** Quien va teñido lleva lámina propia: la de su carpeta puede ser también de otro. */
export const claveTira = (quien: string, gesto: Gesto, direccion: Direccion): string =>
  `${REPARTO[quien].tinte === undefined ? REPARTO[quien].carpeta : quien}-${gesto}-${direccion}`;

export const claveRetrato = (id: string): string => `retrato-${id}`;

export const rutaTira = (quien: string, gesto: Gesto, direccion: Direccion): string =>
  `assets/brumalta/personajes/${REPARTO[quien].carpeta}/${gesto}_${direccion}.png`;

/** Tiras que hacen falta: quienes andan, todas; tienda y posada, de frente. */
export function tirasNecesarias(): { quien: string; gesto: Gesto; direccion: Direccion }[] {
  return Object.keys(REPARTO).flatMap((quien) => (ANDAN.includes(quien)
    ? DIRECCIONES.flatMap((direccion) => (['idle', 'walk'] as Gesto[]).map((gesto) => ({ quien, gesto, direccion })))
    : [{ quien, gesto: 'idle' as Gesto, direccion: 'down' as Direccion }]));
}
