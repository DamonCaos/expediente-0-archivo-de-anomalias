/**
 * Lo que se ve al ejecutar una orden: de quién sale, a quién llega y de qué
 * clase es, sin leer el mensaje. Un golpe corta, la magia viaja, la ayuda
 * sube, Inspeccionar enfoca y la Contención ata. Todo dura menos que el
 * mensaje más corto: no alarga ningún turno.
 */
import type Phaser from 'phaser';
import type { Efecto, Elemento, Orden } from '../combate/tipos';
import { ACCIONES } from '../datos/acciones';
import { ESTADOS } from '../datos/estados';
import { objetoPorId } from '../datos/objetos';

export type Trazo = 'golpe' | 'magia' | 'ayuda' | 'mirada' | 'guardia' | 'contencion';
export interface Gesto { trazo: Trazo; color: number }

/** Lo que tarda en verse entero, en milisegundos. */
export const DURA_TRAZO = 420;

const COLOR_ELEMENTO: Record<Elemento, number> = {
  plomo: 0xb8c4d6, tinta: 0x6f8cff, fuego: 0xff9a4a, umbra: 0xb070ff, lacre: 0xe0605a,
};
const COLOR_VIDA = 0x8ad98a;
const COLOR_CORDURA = 0x7fa6d9;
const COLOR_SELLO = 0xffc46b;

/** Qué se pinta con cada orden. Huir no se pinta, y quien acude tiene su propia entrada (invocacion.ts). */
export function gestoDe(orden: Pick<Orden, 'tipo' | 'clave'>): Gesto | null {
  if (orden.tipo === 'contener') return { trazo: 'contencion', color: COLOR_SELLO };
  if (orden.tipo === 'huir') return null;
  const efectos: Efecto[] = (orden.tipo === 'objeto' ? objetoPorId(orden.clave) : ACCIONES[orden.clave])?.efectos ?? [];
  for (const e of efectos) {
    switch (e.tipo) {
      case 'dano-fisico': return { trazo: 'golpe', color: 0xf4efe0 };
      case 'dano-magico': return { trazo: 'magia', color: e.elemento ? COLOR_ELEMENTO[e.elemento] : 0xe8dcc0 };
      case 'leer-expediente': return { trazo: 'mirada', color: COLOR_SELLO };
      case 'defenderse': return { trazo: 'guardia', color: 0x9aa5b5 };
      case 'quitar-cordura': return { trazo: 'magia', color: 0xd98ab5 };
      // Lo que dura por rondas es una ventaja de quien lo hace: se cubre con ello.
      case 'poner-estado': return { trazo: ESTADOS[e.estado].porRondas ? 'guardia' : 'magia', color: 0x9aa5b5 };
      case 'curar-cordura': return { trazo: 'ayuda', color: COLOR_CORDURA };
      case 'curar-pv': case 'reanimar': case 'quitar-estados': return { trazo: 'ayuda', color: COLOR_VIDA };
      default: break; // Lo que se paga o lo que baja la defensa acompaña a otra cosa.
    }
  }
  return null;
}

interface Punto { x: number; y: number }

/** Pinta el gesto y lo recoge solo. */
export function pintarTrazo(escena: Phaser.Scene, { trazo, color }: Gesto, desde: Punto, hasta: Punto, escala: number): void {
  const g = escena.add.graphics();
  const progreso = { t: 0 };
  const cuadro = (t: number) => {
    g.clear();
    const alfa = t > 0.7 ? (1 - t) / 0.3 : 1;
    const linea = (grosor: number, a = alfa) => g.lineStyle(grosor * escala, color, a);
    const { x, y } = hasta;
    switch (trazo) {
      case 'golpe': {
        // Tres tajos en diagonal, uno tras otro.
        for (let i = 0; i < 3; i++) {
          const largo = Math.min(1, Math.max(0, t * 3.2 - i * 0.6)) * 34 * escala;
          if (!largo) continue;
          const [x0, y0] = [x + (16 - i * 9) * escala, y + (-24 + i * 3) * escala];
          linea(3 - i * 0.6);
          g.lineBetween(x0, y0, x0 - largo * 0.7, y0 + largo);
        }
        break;
      }
      case 'magia': {
        // Círculo a los pies de quien la lanza, y la carga que llega.
        linea(1.5);
        g.strokeEllipse(desde.x, desde.y + 20 * escala, 40 * escala * Math.min(1, t * 4), 12 * escala * Math.min(1, t * 4));
        const v = Math.min(1, t * 2.2);
        g.fillStyle(color, alfa);
        if (v < 1) for (let i = 0; i < 4; i++) {
          const w = Math.max(0, v - i * 0.07);
          g.fillCircle(desde.x + (x - desde.x) * w, desde.y + (y - 8 - desde.y) * w - Math.sin(w * Math.PI) * 18, (5 - i) * escala);
        }
        else {
          const r = (t - 1 / 2.2) * 58 * escala;
          linea(3); g.strokeCircle(x, y - 8, 6 + r);
          linea(1.5); g.strokeCircle(x, y - 8, 2 + r * 0.6);
        }
        break;
      }
      case 'ayuda': {
        g.fillStyle(color, alfa);
        for (const [dx, retraso] of [[-13, 0], [0, 0.18], [12, 0.08]]) {
          const sube = Math.max(0, t - retraso) * 34 * escala;
          const [cx, cy] = [x + dx * escala, y + 14 * escala - sube];
          g.fillRect(cx - 4 * escala, cy - escala, 8 * escala, 2 * escala); g.fillRect(cx - escala, cy - 4 * escala, 2 * escala, 8 * escala);
        }
        break;
      }
      case 'mirada': {
        // Un visor que se cierra sobre lo que se mira.
        const r = (34 - 16 * Math.min(1, t * 1.8)) * escala;
        linea(2);
        g.strokeCircle(x, y - 8, r);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.lineBetween(x + dx * r, y - 8 + dy * r, x + dx * (r + 8), y - 8 + dy * (r + 8));
        break;
      }
      case 'guardia': {
        linea(2.5); g.strokeEllipse(x, y - 4, 40 * escala, 54 * escala * Math.min(1, t * 3));
        break;
      }
      case 'contencion': {
        // Cintas de lacre desde quien contiene, y el precinto que se cierra.
        const v = Math.min(1, t * 2);
        for (const [i, dy] of [-26, -10, 6, 22].entries()) {
          linea(2);
          g.lineBetween(desde.x, desde.y - 6, desde.x + (x - desde.x) * v, desde.y - 6 + (y + dy * escala - desde.y + 6) * v);
          if (v === 1) g.lineBetween(x - 28 * escala, y + dy * escala, x + 28 * escala, y + (dy + (i % 2 ? 6 : -6)) * escala);
        }
        if (v === 1) { linea(3); g.strokeCircle(x, y - 4, (44 - 14 * Math.min(1, (t - 0.5) * 3)) * escala); }
        break;
      }
    }
  };
  cuadro(0);
  escena.tweens.add({
    targets: progreso, t: 1, duration: DURA_TRAZO, onUpdate: () => cuadro(progreso.t), onComplete: () => g.destroy(),
  });
}
