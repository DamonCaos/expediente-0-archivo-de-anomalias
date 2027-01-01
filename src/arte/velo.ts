/**
 * El velo que oscurece un mapa, para quien sabe mezclar y para quien no.
 *
 * Multiplicar es lo bonito: oscurece sin quitar contraste. Pero Phaser, en
 * Canvas 2D, decide si el navegador sabe hacerlo cargando dos imágenes, y
 * cuando llega la respuesta ya ha montado el renderizador: se queda con la
 * mezcla normal y un velo opaco tapa el mapa entero. Ahí va uno translúcido
 * que da casi la misma luz y no puede tapar nada, mezcle como mezcle.
 */

import type { Mapa } from '../mapa/tipos';

/** De qué color se oscurece cada sitio. */
export const VELO: Record<Mapa['ambiente'], number> = { noche: 0xc0c6e4, tren: 0xc8b8c4, archivo: 0xaec0cc, puesto: 0xc4ccd0 };

/** Cuánta luz tiene de media el mapa sin velo, de 0 a 1. Medida en pantalla. */
const LUZ_MEDIA = 0.4;
/** Lo más tapado que puede quedar un mapa sin mezcla. */
export const TOPE_TAPADO = 0.7;

export interface Velo { color: number; alfa: number; multiplica: boolean }

/** Lo que hace falta saber del renderizador de Phaser. */
export interface Mezclador { type: number; blendModes?: unknown[] }

const WEBGL = 2;
const MULTIPLICAR = 2;

/** ¿Va a multiplicar de verdad, o acabará pintando encima sin más? */
export const sabeMultiplicar = (r: Mezclador): boolean =>
  r.type === WEBGL || r.blendModes?.[MULTIPLICAR] === 'multiply';

/** El velo de ese color. Sin mezcla: el canal que más oscurece manda, y el resto se devuelve como tono. */
export function veloDe(color: number, multiplica: boolean): Velo {
  if (multiplica) return { color, alfa: 1, multiplica };
  const canales = [16, 8, 0].map((d) => ((color >> d) & 255) / 255);
  const pasa = Math.max(1 - TOPE_TAPADO, Math.min(...canales));
  const alfa = 1 - pasa;
  const [r, g, b] = canales.map((c) => Math.round((255 * Math.max(0, c - pasa) * LUZ_MEDIA) / alfa) || 0);
  return { color: (r << 16) | (g << 8) | b, alfa, multiplica };
}
