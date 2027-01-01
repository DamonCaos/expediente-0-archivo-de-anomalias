/**
 * Cuándo sale algo al paso. No se tira un dado por fotograma: se sortea una
 * distancia y se descuenta lo que el líder anda de verdad, píxel a píxel de
 * su camino, así que da igual a cuántos fotogramas vaya el juego. Puro, con
 * tests; las tablas, en src/datos/tumores.ts.
 */
import type { Formacion, Tramo, ZonaTumores, Sector } from '../datos/tumores';
import type { Casilla } from './tipos';

/** Va en la partida: recargar no la adelanta ni la vuelve a sortear. */
export interface Cuenta {
  /** Azar propio, aparte del de los combates. Cambia con cada sorteo. */
  semilla: number;
  /** Casillas efectivas que faltan para el próximo encuentro. */
  falta: number;
}

/** Un número de 0 a 1 y la semilla del siguiente (mulberry32, con el estado fuera). */
function dado(semilla: number): [number, number] {
  const a = (semilla + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}

/** Lo que se cuenta antes de saber en qué zona se está. */
const CADA: ZonaTumores['cada'] = [8, 16];
/**
 * Más de esto no puede faltar nunca: ni en una partida tocada, ni en una de
 * cuando salían la mitad, que traen apuntadas hasta 46.
 */
const TOPE = 20;

function sortear(semilla: number, [min, max]: [number, number]): Cuenta {
  const [n, siguiente] = dado(semilla);
  return { semilla: siguiente, falta: min + n * (max - min) };
}

/** Un número de 0 a 1 para otra cosa que decida el azar, y la cuenta con esa suerte ya gastada. */
export function tirar(cuenta: Cuenta): [number, Cuenta] {
  const [n, semilla] = dado(cuenta.semilla);
  return [n, { ...cuenta, semilla }];
}

export const empezarCuenta = (semilla: number): Cuenta => sortear(semilla >>> 0, CADA);

/** La que venga en una partida guardada, o una nueva si no trae o no vale. */
export function leerCuenta(guardada: unknown, semilla: number): Cuenta {
  const c = guardada as Partial<Cuenta> | undefined;
  return c && Number.isInteger(c.semilla) && Number.isFinite(c.falta) && c.falta! >= 0
    ? { semilla: c.semilla! >>> 0, falta: Math.min(c.falta!, TOPE) } : empezarCuenta(semilla);
}

/** Al aparecer en un mapa: nada salta en los primeros pasos, y lo que faltaba no se acorta. */
export const alLlegarA = (zona: ZonaTumores | undefined, cuenta: Cuenta): Cuenta =>
  (zona && cuenta.falta < zona.alLlegar ? { ...cuenta, falta: zona.alLlegar } : cuenta);

export const trasHuirDe = (zona: ZonaTumores | undefined, cuenta: Cuenta): Cuenta =>
  (zona ? { ...cuenta, falta: Math.min(TOPE, cuenta.falta + zona.trasHuir) } : cuenta);

const dentro = ({ tileX, tileY }: Casilla, { x, y }: Tramo): boolean =>
  tileX >= x[0] && tileX <= x[1] && tileY >= y[0] && tileY <= y[1];

/** El sector en el que se está, o ninguno si es sitio tranquilo. */
export const sectorDe = (zona: ZonaTumores, casilla: Casilla): Sector | null =>
  (zona.tranquilo.some((t) => dentro(casilla, t)) ? null : zona.sectores.find((s) => dentro(casilla, s.tramo)) ?? null);

export const formacionesPara = (sector: Sector, nivel: number): Formacion[] =>
  sector.formaciones.filter((f) => nivel >= (f.desde ?? 1) && nivel < (f.antesDe ?? Infinity));

/** Cada cuánto se mira por dónde se va, en casillas: un píxel. */
const PASO = 1 / 16;

/** Un punto del mapa, en casillas y con decimales. */
export interface Punto { x: number; y: number }

/** Lo que sale, y en qué casilla del camino. */
export interface AlPaso { encuentro: string; casilla: Casilla }

/**
 * El líder ha ido de un punto a otro. `resto` es lo andado que aún no llega
 * a un paso: se devuelve para la próxima vez. Si toca encuentro, ahí se
 * para, con el siguiente ya sorteado: nunca hay dos esperando.
 */
export function andar(
  zona: ZonaTumores, cuenta: Cuenta, resto: number, desde: Punto, hasta: Punto, nivel: number,
): { cuenta: Cuenta; resto: number; sale: AlPaso | null } {
  const largo = Math.hypot(hasta.x - desde.x, hasta.y - desde.y);
  let { falta } = cuenta;
  let d = PASO - resto;
  for (; largo > 0 && d <= largo; d += PASO) {
    // A mitad del paso: justo en el borde de una casilla, decidía el redondeo.
    const t = (d - PASO / 2) / largo;
    const casilla = {
      tileX: Math.floor(desde.x + (hasta.x - desde.x) * t), tileY: Math.floor(desde.y + (hasta.y - desde.y) * t),
    };
    const sector = sectorDe(zona, casilla);
    if (!sector) continue;
    falta -= PASO * sector.actividad;
    if (falta > 0) continue;
    const { encuentro, semilla } = elegir(formacionesPara(sector, nivel), cuenta.semilla);
    return { cuenta: sortear(semilla, zona.cada), resto: 0, sale: { encuentro, casilla } };
  }
  return { cuenta: falta === cuenta.falta ? cuenta : { ...cuenta, falta }, resto: largo - d + PASO, sale: null };
}

function elegir(posibles: Formacion[], antes: number): { encuentro: string; semilla: number } {
  const [n, semilla] = dado(antes);
  let papeleta = n * posibles.reduce((s, f) => s + f.peso, 0);
  const { encuentro } = posibles.find((f) => (papeleta -= f.peso) < 0) ?? posibles[posibles.length - 1];
  return { encuentro, semilla };
}
