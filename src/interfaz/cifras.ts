/**
 * Un número que se escribe solo. Se deja ver el primer grupo, lo justo para
 * creer que se puede pagar, y de golpe llegan todos los demás. Es texto de
 * principio a fin: con tantas cifras, un `number` ya habría perdido las últimas.
 */
export const PAUSA_CIFRAS = 500;
export const DURA_CIFRAS = 2000;

/** Lo que se lee pasados tantos milisegundos, y si ya está entero. */
export function cifrasEn(texto: string, milisegundos: number): { texto: string; entero: boolean } {
  const grupos = texto.split(' ');
  const avance = Math.max(0, milisegundos - PAUSA_CIFRAS) / DURA_CIFRAS;
  const cuantos = Math.min(grupos.length, 1 + Math.floor(avance * (grupos.length - 1)));
  return { texto: grupos.slice(0, cuantos).join(' '), entero: cuantos === grupos.length };
}
