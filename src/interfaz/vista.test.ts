import { describe, expect, it } from 'vitest';
import { MAPA_BRUMALTA, TAM_TILE } from '../datos/brumalta';
import { PANEL, cajaDialogo } from './paneles';
import { ALTO_LIENZO, ANCHO_LIENZO, limitesCamara, vistaDe, zoomMapa } from './vista';

/** El lienzo que Phaser da a una ventana (Scale.EXPAND): lleno, y nunca menor que el diseño. */
const lienzo = (ancho: number, alto: number) => {
  const escala = Math.min(ancho / ANCHO_LIENZO, alto / ALTO_LIENZO);
  return vistaDe(ancho / escala, alto / escala);
};

/** Ventanas en px CSS: móvil apaisado con y sin barras, tableta, PC y móvil de pie. */
const VENTANAS: [number, number][] = [[844, 390], [844, 300], [740, 360], [1024, 768], [1920, 1080], [390, 760]];

describe('pantalla adaptable', () => {
  it.each(VENTANAS)('%i×%i: ni franjas ni recortes de la zona de diseño', (ancho, alto) => {
    const v = lienzo(ancho, alto);
    // La forma del lienzo es la de la ventana (a falta de redondear un píxel).
    expect(Math.abs(v.ancho / v.alto - ancho / alto)).toBeLessThan(0.02);
    expect(v.izq).toBeLessThanOrEqual(0);
    expect(v.arr).toBeLessThanOrEqual(0);
    expect(v.der).toBeGreaterThanOrEqual(ANCHO_LIENZO);
    expect(v.aba).toBeGreaterThanOrEqual(ALTO_LIENZO);
    expect(v.der - v.izq).toBe(v.ancho);
    // Los paneles del pueblo, centrados en el diseño, se ven enteros.
    expect(PANEL.x).toBeGreaterThanOrEqual(v.izq);
    expect(PANEL.y + PANEL.alto).toBeLessThanOrEqual(v.aba);
    const caja = cajaDialogo(v);
    expect(caja.x).toBeGreaterThan(v.izq);
    expect(caja.x + caja.ancho).toBeLessThan(v.der);
    expect(caja.ancho).toBeGreaterThanOrEqual(456);
    expect(caja.y + caja.alto).toBeLessThan(v.aba);
  });

  it('en 16:9 todo queda donde estaba', () => {
    expect(vistaDe(480, 270)).toEqual({ izq: 0, der: 480, arr: 0, aba: 270, ancho: 480, alto: 270 });
    expect(zoomMapa(vistaDe(480, 270))).toBe(1);
  });

  it.each(VENTANAS)('%i×%i: la cámara nunca se sale y el mapa queda centrado si sobra pantalla', (ancho, alto) => {
    const v = lienzo(ancho, alto);
    const mapa = { ancho: MAPA_BRUMALTA[0].length * TAM_TILE, alto: MAPA_BRUMALTA.length * TAM_TILE };
    const zoom = zoomMapa(v);
    const l = limitesCamara(v, zoom, mapa.ancho, mapa.alto);
    expect(l.ancho * zoom).toBeGreaterThanOrEqual(v.ancho);
    expect(l.alto * zoom).toBeGreaterThanOrEqual(v.alto);
    expect(Math.abs((l.x + l.ancho / 2) - mapa.ancho / 2)).toBeLessThanOrEqual(1);
    expect(Math.abs((l.y + l.alto / 2) - mapa.alto / 2)).toBeLessThanOrEqual(1);
  });

  it('lo que asoma por encima de una sala también entra, con la sala centrada', () => {
    for (const [ancho, alto] of VENTANAS) {
      const v = lienzo(ancho, alto);
      const l = limitesCamara(v, zoomMapa(v), 272, 192, 58);
      expect(l.y).toBeLessThanOrEqual(-58);
      expect(l.y + l.alto).toBeGreaterThanOrEqual(192);
      expect(Math.abs((l.y + l.alto / 2) - (192 - 58) / 2)).toBeLessThanOrEqual(1);
    }
  });

  it('con el móvil de pie el pueblo se ve aumentado, no diminuto', () => {
    expect(zoomMapa(lienzo(390, 760))).toBe(2);
    expect(zoomMapa(lienzo(844, 390))).toBe(1);
  });
});
