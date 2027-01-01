/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { MAPAS } from '../datos/mapas';
import {
  ALZADO, FOTOGRAMAS_AGUA, LETRAS_INTERIOR, PIEZAS_INTERIOR, SOBRE_EL_MAPA, llamas, pintarAgua, pintarInterior, pintarMuebles, tieneMuebles,
  type PiezaInterior,
} from './interiores';

/** Los que se montan por piezas. Las salas del puesto son láminas enteras: van en salas.test.ts. */
const INTERIORES = Object.values(MAPAS).filter((m) => m.ambiente === 'tren' || m.ambiente === 'archivo');
const T = 16;

/** Un lienzo de mentira que apunta qué trozo de qué pieza se pinta y dónde. */
function lienzo() {
  const trozos: { pieza: PiezaInterior; sx: number; sy: number; sw: number; sh: number; x: number; y: number }[] = [];
  let ty = 0;
  const ctx = {
    fillStyle: '', imageSmoothingEnabled: true,
    translate: (_x: number, y: number) => { ty += y; },
    fillRect: () => {},
    drawImage: (pieza: PiezaInterior, ...n: number[]) => {
      const [w, h] = PIEZAS_INTERIOR[pieza];
      const [sx, sy, sw, sh, x, y, dw, dh] = n.length === 2 ? [0, 0, w, h, n[0], n[1], w, h] : n;
      expect([dw, dh], `${pieza} se estira`).toEqual([sw, sh]);
      trozos.push({ pieza, sx, sy, sw, sh, x, y: y + ty });
    },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, trozos };
}
const piezas = (pieza: PiezaInterior) => pieza as unknown as CanvasImageSource;

describe('interiores', () => {
  it('cada letra de los mapas de interior tiene quien la pinte', () => {
    for (const { id, filas } of INTERIORES) {
      for (const l of new Set(filas.join(''))) expect(LETRAS_INTERIOR, `«${l}» en ${id}`).toContain(l);
    }
  });

  it('en la carpeta están todas las piezas, y ninguna de más', () => {
    const ficheros = Object.keys(import.meta.glob('/public/assets/entornos/interiores/*.png')).map((f) => f.split('/').pop()!.replace('.png', ''));
    expect(ficheros.sort()).toEqual(Object.keys(PIEZAS_INTERIOR).sort());
  });

  it.each(INTERIORES)('$id: todo sale de dentro de su pieza, sin estirar, y se usan suelo, muebles y agua', (mapa) => {
    const { ctx, trozos } = lienzo();
    pintarInterior(ctx, piezas, mapa);
    mapa.filas.forEach((_, y) => {
      if (!tieneMuebles(mapa, y)) return;
      const fila = lienzo();
      pintarMuebles(fila.ctx, piezas, mapa, y);
      // Un mueble no se sale de su lienzo por abajo: taparía a quien anda delante.
      for (const t of fila.trozos) expect(t.y + t.sh).toBeLessThanOrEqual(T + ALZADO);
      trozos.push(...fila.trozos);
    });
    for (let f = 0; f < FOTOGRAMAS_AGUA; f++) {
      const agua = lienzo();
      pintarAgua(agua.ctx, piezas, mapa, f);
      expect(agua.trozos.length).toBe(mapa.filas.join('').split('w').length - 1);
      trozos.push(...agua.trozos);
    }
    expect(trozos.length).toBeGreaterThan(0);
    for (const { pieza, sx, sy, sw, sh } of trozos) {
      const [w, h] = PIEZAS_INTERIOR[pieza];
      expect(sx >= 0 && sy >= 0 && sw > 0 && sh > 0 && sx + sw <= w && sy + sh <= h, `${pieza} ${[sx, sy, sw, sh]}`).toBe(true);
    }
  });

  it('el reloj de la antesala mide lo que la sala y apoya en su suelo; la pared del vagón la cubre de punta a punta', () => {
    const { ctx, trozos } = lienzo();
    pintarInterior(ctx, piezas, MAPAS.antesala);
    const reloj = trozos.find((t) => t.pieza === 'muro-reloj')!;
    expect(reloj).toMatchObject({ x: 0, y: 0, sw: MAPAS.antesala.filas[0].length * T });
    expect(reloj.y + reloj.sh - SOBRE_EL_MAPA.antesala!).toBe(2 * T);

    const tren = lienzo();
    pintarInterior(tren.ctx, piezas, MAPAS.tren);
    const paredes = tren.trozos.filter((t) => t.pieza === 'pared-tren').sort((a, b) => a.x - b.x);
    let x = T;
    for (const p of paredes) { expect(p.x).toBe(x); x += p.sw; }
    expect(x).toBe((MAPAS.tren.filas[0].length - 1) * T);
  });

  it('las llamas están en la pared, no flotando en mitad de la sala', () => {
    for (const mapa of INTERIORES) {
      expect(llamas(mapa).length, mapa.id).toBeGreaterThan(0);
      for (const [x, y] of llamas(mapa)) {
        expect(mapa.filas[Math.max(0, Math.floor(y / T))][Math.floor(x / T)], `${mapa.id} ${x},${y}`).toBe('#');
      }
    }
  });
});
