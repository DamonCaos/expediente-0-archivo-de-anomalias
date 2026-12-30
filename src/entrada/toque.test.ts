import { describe, expect, it } from 'vitest';
import { alTocarFuera } from './toque';

const PANEL = { x: 8, y: 8, ancho: 464, alto: 254 };

const preparar = () => {
  let cierres = 0;
  const toque = alTocarFuera(PANEL, () => { cierres += 1; });
  return { toque, cierres: () => cierres };
};

describe('tocar fuera del panel', () => {
  it('levantar el dedo que abrió el panel con el botón E no lo cierra', () => {
    const { toque, cierres } = preparar();
    toque.soltar(1, 540, 220);
    expect(cierres()).toBe(0);
  });

  it('el pulgar que ya estaba en el joystick tampoco', () => {
    const { toque, cierres } = preparar();
    toque.soltar(2, 540, 220);
    toque.soltar(1, -40, 220);
    expect(cierres()).toBe(0);
  });

  it('un toque entero fuera lo cierra, una vez', () => {
    const { toque, cierres } = preparar();
    toque.pulsar(1, 540, 220);
    toque.soltar(1, 541, 221);
    toque.soltar(1, 541, 221);
    expect(cierres()).toBe(1);
  });

  it('entrar o salir del panel arrastrando el dedo no cuenta', () => {
    const { toque, cierres } = preparar();
    toque.pulsar(1, 100, 100);
    toque.soltar(1, 540, 220);
    toque.pulsar(1, 540, 220);
    toque.soltar(1, 100, 100);
    toque.soltar(1, 540, 220);
    expect(cierres()).toBe(0);
  });
});
