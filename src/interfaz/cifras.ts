/**
 * Un precio que se escribe solo. Se deja ver el primer grupo, lo justo para
 * creer que se puede pagar, y de golpe llegan todos los demás. La cadena es
 * texto de principio a fin: como número ya habría perdido las últimas cifras.
 */
const PAUSA = 500;
const LLUVIA = 1500;
/** Recién escrito, un toque que llega por los pelos iba a completarlo: no lo pasa. */
const GRACIA = 300;
/** Detrás de este grupo se salta de línea, igual en todas las pantallas. */
const GRUPOS_ARRIBA = 14;

/** De tres en tres por el final, así que el primero puede ir corto: «38 148 264…». */
const agrupar = (cadena: string): string[] => cadena.match(/\d+?(?=(?:\d{3})*$)/g) ?? [];

/** Lo que se lee pasados tantos milisegundos, en sus dos líneas. Al completarse, añade de qué es el precio. */
export function cifrasEn(cadena: string, unidad: string, milisegundos: number): { texto: string; entero: boolean } {
  const grupos = agrupar(cadena);
  const avance = Math.max(0, milisegundos - PAUSA) / LLUVIA;
  const cuantos = Math.min(grupos.length, 1 + Math.floor(avance * (grupos.length - 1)));
  const entero = cuantos === grupos.length;
  const a = grupos.slice(0, cuantos);
  const lineas = [a.slice(0, GRUPOS_ARRIBA), a.slice(GRUPOS_ARRIBA)].filter((l) => l.length).map((l) => l.join(' '));
  return { texto: lineas.join('\n') + (entero ? ` ${unidad}` : ''), entero };
}

/** ¿Es ya un texto como otro cualquiera? Mientras no, un toque lo completa en vez de pasarlo. */
export const cifrasQuietas = (milisegundos: number): boolean => milisegundos >= PAUSA + LLUVIA + GRACIA;
