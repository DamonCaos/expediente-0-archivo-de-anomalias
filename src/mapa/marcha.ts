/**
 * Andar de forma pareja en cualquier pantalla: cuándo se mueven las piernas
 * y cómo sigue la cámara al grupo. Lógica pura, sin Phaser, testeable con
 * Vitest.
 *
 * Nada de aquí cuenta fotogramas. Un móvil de 120 Hz pinta el doble que uno
 * de 60, y contar fotogramas ya ha salido mal dos veces: con la estela y con
 * las piernas, que se paraban y arrancaban sin completar un paso.
 */
import type { Punto } from './estela';

/** Por debajo de esto, en píxeles por segundo, no se anda: se empuja una pared. */
const ANDANDO = 8;
/** Lo que se aguanta sin avanzar antes de juntar los pies, en ms: un fotograma en blanco no es pararse. */
const PARARSE = 60;

/** Lo que lleva andado alguien desde que echó a andar, y cuánto hace que no avanza (ms). */
export interface Marcha { andado: number; parado: number }

export const QUIETO: Marcha = { andado: 0, parado: 0 };

/** `arranque`: por dónde empieza el ciclo de quien estaba quieto. */
export function marchar(m: Marcha, avance: number, ms: number, arranque = 0): Marcha {
  if (avance * 1000 > ANDANDO * ms) return { andado: (m.andado || arranque) + avance, parado: 0 };
  const parado = m.parado + ms;
  return { andado: parado < PARARSE ? m.andado : 0, parado };
}

/** Lo que recorta la cámara de lo que le falta, en cada sesentavo de segundo. */
const ALCANCE = 0.12;
/** Lo que se aguanta el retraso de la cámara antes de corregirlo, en píxeles de pantalla. */
const HOLGURA = 0.75;

/** Al píxel de la pantalla: con aumento 2 hay sitio para medios píxeles del mapa. */
export const alPixel = (n: number, aumento: number): number => Math.round(n * aumento) / aumento;

/**
 * Sigue al líder con un poco de retraso. La de Phaser redondea por su cuenta
 * en cada fotograma, y el grupo vibraba un píxel o dos en la pantalla sin
 * dejar de andar. Aquí se redondea el retraso, y a paso constante el líder
 * no se mueve del sitio en la pantalla: se mueve el pueblo.
 */
export class Seguimiento {
  private centro: Punto;
  private retraso: Punto = { x: 0, y: 0 };

  constructor(lider: Punto) { this.centro = { ...lider }; }

  /** De golpe, sin acercarse poco a poco. */
  centrar(lider: Punto): void {
    this.centro = { x: lider.x, y: lider.y };
    this.retraso = { x: 0, y: 0 };
  }

  /** El centro de la cámara para este fotograma. */
  seguir(lider: Punto, ms: number, aumento: number): Punto {
    const parte = 1 - (1 - ALCANCE) ** ((ms * 60) / 1000);
    const eje = (k: 'x' | 'y'): number => {
      this.centro[k] += (lider[k] - this.centro[k]) * parte;
      const falta = this.centro[k] - lider[k];
      if (Math.abs(falta - this.retraso[k]) * aumento >= HOLGURA) this.retraso[k] = alPixel(falta, aumento);
      return alPixel(lider[k], aumento) + this.retraso[k];
    };
    return { x: eje('x'), y: eje('y') };
  }
}
