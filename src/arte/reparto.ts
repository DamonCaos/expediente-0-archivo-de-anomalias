/**
 * Reparto de los vecinos: qué dibujo lleva cada cual. Se cambia aquí, en una
 * línea. Las carpetas están en public/assets/brumalta/personajes. El grupo y
 * el Relojero tienen dibujo propio, en figuras.ts.
 */
import type { Direccion } from '../mapa/direccion';

export interface Papel {
  carpeta: string;
  /** Color que se mezcla con el dibujo al cargarlo, para no repetir a dos vecinos iguales. */
  tinte?: number;
}

export const REPARTO: Record<string, Papel> = {
  panadera: { carpeta: 'aldeana' },
  revisor: { carpeta: 'mercader', tinte: 0xb4c4ff },
  nino: { carpeta: 'nino' },
  tienda: { carpeta: 'mercader' },
  posada: { carpeta: 'posadero' },
};

/** Los vecinos que andan: cargan también las tiras de marcha. */
export const ANDAN = ['panadera', 'revisor', 'nino'];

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
