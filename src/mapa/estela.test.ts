import { describe, expect, it } from 'vitest';
import { Estela, SEPARACION_FILA, colaInicial } from './estela';

const LARGO = SEPARACION_FILA * 2;

describe('fila del grupo', () => {
  it('al parar, nadie se mete dentro del líder', () => {
    const estela = new Estela({ x: 0, y: 0 }, LARGO);
    for (let x = 1; x <= 100; x++) estela.avanzar(x, 0);
    for (let i = 0; i < 600; i++) estela.avanzar(100, 0); // diez segundos quieto
    expect(estela.aDistancia(SEPARACION_FILA).x).toBeCloseTo(100 - SEPARACION_FILA);
    expect(estela.aDistancia(LARGO).x).toBeCloseTo(100 - LARGO);
  });

  it('la separación es la misma a 30, 60 y 144 Hz', () => {
    for (const hz of [30, 60, 144]) {
      const estela = new Estela({ x: 0, y: 0 }, LARGO);
      for (let i = 1; i <= hz * 2; i++) estela.avanzar((78 / hz) * i, 0);
      expect(estela.aDistancia(SEPARACION_FILA).x).toBeCloseTo(156 - SEPARACION_FILA);
    }
  });

  it('los de atrás doblan la esquina por donde pasó el líder', () => {
    const estela = new Estela({ x: 0, y: 0 }, LARGO);
    for (let x = 1; x <= 50; x++) estela.avanzar(x, 0);
    for (let y = 1; y <= 10; y++) estela.avanzar(50, y);
    const p = estela.aDistancia(SEPARACION_FILA);
    expect(p.x).toBeCloseTo(50 - (SEPARACION_FILA - 10));
    expect(p.y).toBeCloseTo(0);
  });

  it('el grupo aparece en fila hacia un lado libre, nunca dentro de una pared', () => {
    expect(colaInicial({ x: 50, y: 50 }, LARGO, () => true)).toEqual({ x: 50, y: 50 + LARGO });
    // Pared justo debajo: la fila sale hacia arriba.
    expect(colaInicial({ x: 50, y: 50 }, LARGO, (_x, y) => y <= 50)).toEqual({ x: 50, y: 50 - LARGO });
    expect(colaInicial({ x: 50, y: 50 }, LARGO, () => false)).toEqual({ x: 50, y: 50 });
    // Pared justo donde caería el último: tampoco vale.
    expect(colaInicial({ x: 50, y: 50 }, LARGO, (_x, y) => y < 50 + LARGO)).toEqual({ x: 50, y: 50 - LARGO });
  });
});
