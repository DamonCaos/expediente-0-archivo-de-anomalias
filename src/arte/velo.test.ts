import { describe, expect, it } from 'vitest';
import { TOPE_TAPADO, VELO, sabeMultiplicar, veloDe } from './velo';

const canales = (c: number) => [16, 8, 0].map((d) => ((c >> d) & 255) / 255);
/** Lo que queda en pantalla de un punto del mapa con ese velo encima. */
const visto = (punto: number[], { color, alfa, multiplica }: ReturnType<typeof veloDe>) =>
  canales(color).map((k, i) => (multiplica ? punto[i] * k : punto[i] * (1 - alfa) + k * alfa));

describe('el velo de la noche, según lo que sepa mezclar el renderizador', () => {
  it('se fía de lo que va a pintar, no de lo que se le pide', () => {
    expect(sabeMultiplicar({ type: 2 })).toBe(true);
    // Lo que monta Phaser 3.90 en Canvas 2D: MULTIPLY acaba en mezcla normal.
    expect(sabeMultiplicar({ type: 1, blendModes: ['source-over', 'lighter', 'source-over'] })).toBe(false);
    expect(sabeMultiplicar({ type: 1, blendModes: ['source-over', 'lighter', 'multiply'] })).toBe(true);
    expect(sabeMultiplicar({ type: 1 })).toBe(false);
  });

  it.each(Object.entries(VELO))('%s: sin mezcla nunca tapa el mapa, y da casi la misma luz', (_ambiente, color) => {
    const [bueno, seguro] = [veloDe(color, true), veloDe(color, false)];
    expect(bueno).toEqual({ color, alfa: 1, multiplica: true });
    expect(seguro.alfa).toBeLessThanOrEqual(TOPE_TAPADO);
    expect(seguro.alfa).toBeGreaterThan(0.2);
    for (const punto of [[0.2, 0.2, 0.2], [0.4, 0.4, 0.4], [0.6, 0.45, 0.3], [0.3, 0.5, 0.25]]) {
      const [a, b] = [visto(punto, bueno), visto(punto, seguro)];
      a.forEach((v, i) => expect(Math.abs(v - b[i])).toBeLessThan(0.1));
    }
    // Se distinguen lo claro y lo oscuro: es lo que se perdía.
    const contraste = visto([0.7, 0.7, 0.7], seguro)[0] - visto([0.2, 0.2, 0.2], seguro)[0];
    expect(contraste).toBeGreaterThan(0.14);
  });

  it('ni con un velo casi negro se queda opaco', () => {
    expect(veloDe(0x000000, false).alfa).toBe(TOPE_TAPADO);
  });
});
