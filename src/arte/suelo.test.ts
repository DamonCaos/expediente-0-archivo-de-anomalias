import { describe, expect, it } from 'vitest';
import { MAPA_BRUMALTA } from '../datos/brumalta';
import { PIEZA, columnaBorde, pintarSuelo, ruido } from './suelo';

describe('suelo del pueblo', () => {
  it('cada combinación de esquinas tiene su pieza, y la piedra va al revés', () => {
    const vistas = new Set<number>();
    for (let n = 0; n < 16; n++) {
      const esquinas = [8, 4, 2, 1].map((b) => (n & b) > 0) as [boolean, boolean, boolean, boolean];
      vistas.add(columnaBorde(...esquinas));
      expect(columnaBorde(...esquinas, true)).toBe(15 - columnaBorde(...esquinas));
    }
    expect(vistas.size).toBe(16);
    expect(columnaBorde(false, false, false, true)).toBe(1);
  });

  it('el mismo mapa se pinta siempre igual y sin salirse de la lámina', () => {
    const pintar = () => {
      const pasos: number[][] = [];
      const ctx = { drawImage: (_i: unknown, ...n: number[]) => pasos.push(n), fillRect: () => {} };
      pintarSuelo(ctx as unknown as CanvasRenderingContext2D, {} as CanvasImageSource, MAPA_BRUMALTA, 16);
      return pasos;
    };
    const pasos = pintar();
    expect(pintar()).toEqual(pasos);
    for (const [sx, sy] of pasos) {
      expect(sx).toBeLessThanOrEqual(512 - PIEZA);
      expect(sy).toBeLessThanOrEqual(192 - PIEZA);
    }
    expect(ruido(3, 4)).toBe(ruido(3, 4));
  });
});
