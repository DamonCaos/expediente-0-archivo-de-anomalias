/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { ALTO_LIENZO, ANCHO_LIENZO, vistaDe } from '../interfaz/vista';
import { TELON, TELONES, medidasTelon, type NombreTelon } from './telones';

const VENTANAS: [number, number][] = [[844, 390], [844, 300], [740, 360], [1024, 768], [1920, 1080], [2560, 1080], [390, 844], [360, 740]];
const vistas = VENTANAS.map(([ancho, alto]) => {
  const escala = Math.min(ancho / ANCHO_LIENZO, alto / ALTO_LIENZO);
  return vistaDe(ancho / escala, alto / escala);
});
const NOMBRES = Object.keys(TELONES) as NombreTelon[];

describe('telones', () => {
  it('en la carpeta están todos, y ninguno de más', () => {
    const ficheros = Object.keys(import.meta.glob('/public/assets/entornos/telones/*.png')).map((f) => f.split('/').pop()!.replace('.png', ''));
    expect(ficheros.sort()).toEqual([...NOMBRES].sort());
  });

  it.each(NOMBRES)('%s cubre su hueco en cualquier pantalla, a tamaño entero y con el foco a la vista', (nombre) => {
    for (const vista of vistas) {
      for (const hasta of [vista.aba, 90]) {
        const { escala, x, y } = medidasTelon(nombre, vista, hasta);
        expect(Number.isInteger(escala)).toBe(true);
        expect(x).toBeLessThanOrEqual(vista.izq);
        expect(x + TELON.ancho * escala).toBeGreaterThanOrEqual(vista.der);
        expect(y).toBeLessThanOrEqual(vista.arr);
        expect(y + TELON.alto * escala).toBeGreaterThanOrEqual(hasta);
        const [fx, fy] = [x + TELONES[nombre].x * escala, y + TELONES[nombre].y * escala];
        expect(fx > vista.izq && fx < vista.der && fy > vista.arr && fy < hasta, `foco en ${fx},${fy}`).toBe(true);
      }
    }
  });
});
