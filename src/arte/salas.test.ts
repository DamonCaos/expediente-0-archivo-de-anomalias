/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { RESPIRAN } from '../datos/clasificadora';
import { MAPAS } from '../datos/mapas';
import { LAMINAS_SALA, LAMINA_SALA, LUCES_SALA, laminaDe } from './salas';

const FICHEROS = Object.keys(import.meta.glob('/public/assets/entornos/clasificadora/sala-*.png'));
const SALAS = Object.values(MAPAS).filter((m) => m.ambiente === 'puesto');

describe('salas del puesto', () => {
  it('cada una tiene su lámina, del tamaño del mapa, y no sobra ninguna', () => {
    expect(LAMINAS_SALA.map(({ ruta }) => `/public/${ruta}`).sort()).toEqual(FICHEROS.sort());
    for (const mapa of SALAS) {
      expect(laminaDe(mapa.id), mapa.id).toBeDefined();
      expect([mapa.filas[0].length * 16, mapa.filas.length * 16]).toEqual([LAMINA_SALA.ancho, LAMINA_SALA.alto]);
    }
    for (const mapa of Object.values(MAPAS)) if (mapa.ambiente !== 'puesto') expect(laminaDe(mapa.id)).toBeUndefined();
  });

  it('por dónde se anda está cerrado por los cuatro lados', () => {
    for (const { id, filas, solido } of SALAS) filas.forEach((fila, y) => [...fila].forEach((l, x) => {
      if (y === 0 || y === filas.length - 1 || x === 0 || x === fila.length - 1) expect(solido.has(l), `${id} ${x},${y}`).toBe(true);
    }));
  });

  it('las luces y lo que respira caen dentro de la lámina', () => {
    const dentro = (x: number, y: number) => x >= 0 && y >= 0 && x <= LAMINA_SALA.ancho && y <= LAMINA_SALA.alto;
    for (const luces of Object.values(LUCES_SALA)) {
      expect(luces.length).toBeGreaterThan(0);
      for (const [x, y] of luces) expect(dentro(x, y)).toBe(true);
    }
    for (const b of RESPIRAN) expect(dentro(b.x, b.y) && dentro(b.x + b.ancho, b.y + b.alto), JSON.stringify(b)).toBe(true);
  });
});
