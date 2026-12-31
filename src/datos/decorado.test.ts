/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { CLAVES, MAPA_BRUMALTA, NPCS, POSADA, TIENDA } from './brumalta';
import { DECORADO, DIBUJOS, TORRE_SIN_AGUJAS, casillasDe } from './decorado';
import { ESPECIES } from './anomalias';
import { MAPAS } from './mapas';
import { PERSONAJES } from './personajes';
import { AL_ACECHO, VECINOS } from '../arte/figuras';
import { cosasDe } from '../historia/cosas';
import type { IdMapa } from '../mapa/tipos';
import { partidaNueva } from '../progreso/progreso';

/** Láminas que hay de verdad en la carpeta pública. */
const LAMINAS = Object.keys(import.meta.glob(['/public/assets/brumalta/**/*.png', '/public/assets/entornos/pueblo/*.png']));
const PIXELLAB = '/public/assets/entornos/pueblo/';

describe('decorado de Brumalta', () => {
  it('todos los dibujos existen, con su fichero', () => {
    for (const [dibujo] of DECORADO) {
      expect(DIBUJOS, dibujo).toHaveProperty(dibujo);
      const carpeta = DIBUJOS[dibujo].eje === undefined ? '/public/assets/brumalta/pueblo/' : PIXELLAB;
      expect(LAMINAS).toContain(`${carpeta}${dibujo}.png`);
    }
  });

  it('de PixelLab solo se publica lo que se usa: los edificios, el suelo y la torre sin agujas', () => {
    const usados = new Set(DECORADO.map(([dibujo]) => dibujo).filter((d) => DIBUJOS[d].eje !== undefined));
    expect(LAMINAS.filter((l) => l.startsWith(PIXELLAB)).sort())
      .toEqual([...usados, 'suelo', TORRE_SIN_AGUJAS].map((n) => `${PIXELLAB}${n}.png`).sort());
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
      tree_oak: 3, tree_oak_large: 4, tree_pine: 3, tree_pine_large: 4, dead_tree: 4, scarecrow: 3, market_stall_fruit: 3,
      market_stall_bread_closed: 3,
      torre: 8, posada: 5, archivo: 5, almacen: 4, panaderia: 4, 'casa-baja': 4, 'casa-alta': 5, farola: 3, fuente: 2,
    };
    for (const cosa of [...NPCS, ...CLAVES, TIENDA, POSADA]) {
      for (const [dibujo, x, y] of DECORADO) {
        const [ancho, fondo] = DIBUJOS[dibujo].huella;
        const alto = altos[dibujo] ?? fondo;
        const tapa = cosa.tileX >= x && cosa.tileX < x + ancho && cosa.tileY < y && cosa.tileY > y - alto;
        expect(tapa, `${dibujo} ${x},${y} tapa ${cosa.tileX},${cosa.tileY}`).toBe(false);
      }
    }
  });
});

describe('reparto', () => {
  // Todo lo que llega a haber en el juego, en cualquier momento de la partida.
  const momentos = (['investigacion', 'archivo', 'resuelta'] as const).flatMap((fase) =>
    (Object.keys(MAPAS) as IdMapa[]).flatMap((mapa) => cosasDe({ ...partidaNueva(), fase, mapa })));
  const dibujos = (tipo: string) => [...new Set(momentos.filter((c) => c.tipo === tipo).map((c) => c.dibujo!))].sort();

  it('cada vecino tiene su figura, también quienes llevan la tienda y la posada, y no sobra ninguna', () => {
    expect(dibujos('vecino')).toEqual([...VECINOS].sort());
    const de = (id: string) => momentos.find((c) => c.id === id)!.dibujo;
    expect([de('tienda'), de('posada')]).toEqual(['tendera', 'posadero']);
  });

  it('quien espera dentro del Archivo se ve con su figura, y nadie más está al acecho', () => {
    expect(dibujos('anomalia').map((id) => ESPECIES[id].dibujo).sort()).toEqual([...AL_ACECHO].sort());
  });

  it('se distinguen: los del grupo llevan la suya y nadie sale con la de otro', () => {
    const todos = [...VECINOS, ...AL_ACECHO, ...PERSONAJES.map((p) => p.id)];
    expect(new Set(todos).size).toBe(todos.length);
  });
});
