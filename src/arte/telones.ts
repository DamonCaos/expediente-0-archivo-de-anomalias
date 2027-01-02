/**
 * Escenas de PixelLab que hacen de telón: el título, los menús de la tienda y
 * de la posada, el Archivo del Grupo y el cierre. Van detrás de un panel o de
 * un texto, siempre a tamaño entero y sin dejar huecos, se mire como se mire.
 */
import type { Vista } from '../interfaz/vista';

export const TELON = { ancho: 344, alto: 192 };

/** El punto que no puede perderse al recortar: el mostrador, la chimenea… */
export const TELONES = {
  titulo: { x: 150, y: 112 },
  tienda: { x: 170, y: 62 },
  posada: { x: 134, y: 48 },
  vagon: { x: 176, y: 92 },
  'vagon-archivo': { x: 172, y: 66 },
  puesto: { x: 172, y: 96 },
  maletas: { x: 172, y: 96 },
  tazas: { x: 172, y: 92 },
} as const;
export type NombreTelon = keyof typeof TELONES;
export const claveTelon = (nombre: NombreTelon): string => `telon-${nombre}`;

/**
 * Cuánto se amplía y dónde va su esquina, para cubrir de lado a lado y de
 * `desde` a `hasta` con el foco lo más centrado que se pueda.
 */
export function medidasTelon(nombre: NombreTelon, vista: Vista, hasta = vista.aba, desde = vista.arr): { escala: number; x: number; y: number } {
  const escala = Math.max(2, Math.ceil(vista.ancho / TELON.ancho), Math.ceil((hasta - desde) / TELON.alto));
  const foco = TELONES[nombre];
  const encajar = (centro: number, punto: number, lado: number, menor: number, mayor: number) =>
    Math.round(Math.min(menor, Math.max(mayor - lado * escala, centro - punto * escala)));
  return {
    escala,
    x: encajar(vista.izq + vista.ancho / 2, foco.x, TELON.ancho, vista.izq, vista.der),
    y: encajar((desde + hasta) / 2, foco.y, TELON.alto, desde, hasta),
  };
}
