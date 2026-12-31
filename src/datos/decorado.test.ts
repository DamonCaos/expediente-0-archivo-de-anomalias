/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { CLAVES, MAPA_BRUMALTA, NPCS, POSADA, TIENDA } from './brumalta';
import { DECORADO, DIBUJOS, casillasDe } from './decorado';
import { PERSONAJES } from './personajes';
import { VECINOS } from '../arte/figuras';
import { REPARTO, rutaVecino } from '../arte/reparto';

/** Láminas que hay de verdad en la carpeta pública. */
const LAMINAS = Object.keys(import.meta.glob('/public/assets/brumalta/**/*.png'));

describe('decorado de Brumalta', () => {
  it('todos los dibujos existen, con su fichero', () => {
    for (const [dibujo] of DECORADO) {
      expect(DIBUJOS, dibujo).toHaveProperty(dibujo);
      expect(LAMINAS).toContain(`/public/assets/brumalta/pueblo/${dibujo}.png`);
    }
  });

  it('nada se apoya encima de otra cosa ni fuera del mapa', () => {
    const vistas = new Map<string, string>();
    for (const puesto of DECORADO) {
      for (const [x, y] of casillasDe(puesto)) {
        expect(MAPA_BRUMALTA[y]?.[x], `${puesto} en ${x},${y}`).toBeDefined();
        expect(vistas.get(`${x},${y}`), `${puesto[0]} pisa en ${x},${y}`).toBeUndefined();
        vistas.set(`${x},${y}`, puesto[0]);
      }
    }
  });

  it('nada tapa por delante a vecinos, notas ni anomalías', () => {
    // Casillas de alto que tapa cada dibujo por encima de su huella.
    const altos: Record<string, number> = {
      tree_oak: 3, tree_oak_large: 4, tree_pine: 3, tree_pine_large: 4, dead_tree: 4, chapel_night: 8, inn_night: 6,
      mausoleum_night: 5, storehouse_night: 5, street_lantern: 2, lamp_post: 2, scarecrow: 3, market_stall_fruit: 3,
      market_stall_bread_closed: 3,
    };
    for (const cosa of [...NPCS, ...CLAVES, TIENDA, POSADA]) {
      for (const [dibujo, x, y] of DECORADO) {
        const [ancho, fondo] = DIBUJOS[dibujo].huella;
        const alto = altos[dibujo] ?? Math.max(fondo, dibujo.includes('house') || dibujo.includes('bakery') ? 4 : 1);
        const tapa = cosa.tileX >= x && cosa.tileX < x + ancho && cosa.tileY < y && cosa.tileY > y - alto;
        expect(tapa, `${dibujo} ${x},${y} tapa ${cosa.tileX},${cosa.tileY}`).toBe(false);
      }
    }
  });
});

describe('reparto', () => {
  it('cada vecino tiene un dibujo, y solo uno: figura propia o lámina del paquete, que existe', () => {
    for (const id of [...NPCS.map((n) => n.id), 'tienda', 'posada']) {
      expect([VECINOS.includes(id), id in REPARTO].filter(Boolean), id).toHaveLength(1);
    }
    for (const id of Object.keys(REPARTO)) expect(LAMINAS).toContain(`/public/${rutaVecino(id)}`);
  });

  it('se distinguen: ninguno repite dibujo, y los del grupo llevan el suyo', () => {
    expect(new Set(Object.values(REPARTO)).size).toBe(Object.keys(REPARTO).length);
    for (const { id } of PERSONAJES) expect([...VECINOS, ...Object.keys(REPARTO)], id).not.toContain(id);
  });
});
