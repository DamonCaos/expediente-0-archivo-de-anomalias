/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { geometriaCombate, puestosCombate, PIES } from '../combate/interfaz';
import { MAPAS } from '../datos/mapas';
import { partidaNueva } from '../progreso/progreso';
import { vistaDe } from '../interfaz/vista';
import type { IdMapa } from '../mapa/tipos';
import {
  FONDOS, LAMINAS_BATALLA, TORRE, columnas, cuadroTorre, medidasFondo, pintarFondoBatalla, sitioDe, type Fondo, type Postura, type Sitio,
} from './fondos';

const CARPETA = '/public/assets/entornos/batalla/';
const FICHEROS = Object.keys(import.meta.glob('/public/assets/entornos/batalla/*.png'));
/** Móviles apaisados y de pie, tabletas y ventanas raras, en píxeles de diseño. */
const PANTALLAS = [[480, 270], [585, 270], [640, 270], [760, 270], [480, 360], [480, 480], [480, 640], [480, 817], [480, 1039], [480, 1200]];
const TODOS = Object.entries(FONDOS).flatMap(([sitio, porPostura]) =>
  Object.entries(porPostura).map(([postura, fondo]) => [sitio as Sitio, postura as Postura, fondo] as [Sitio, Postura, Fondo]));

/** Lo que queda pintado en cada punto: qué columna y qué fila de la lámina. */
function pintar(fondo: Fondo, m: ReturnType<typeof medidasFondo>): { x: number; y: number; ancho: number; alto: number }[] {
  const pilas: number[][] = [];
  let t = [1, 0, 1, 0];
  const cajas: { x: number; y: number; ancho: number; alto: number }[] = [];
  const ctx = {
    save: () => pilas.push([...t]), restore: () => { t = pilas.pop()!; },
    translate: (x: number, y: number) => { t[1] += t[0] * x; t[3] += t[2] * y; },
    scale: (x: number, y: number) => { t[0] *= x; t[2] *= y; },
    drawImage: (_: unknown, sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number) => {
      // Nada de la lámina que no esté en la lámina, y nada estirado.
      expect(sx).toBeGreaterThanOrEqual(0); expect(sx + sw).toBeLessThanOrEqual(fondo.ancho);
      expect(sy).toBeGreaterThanOrEqual(0); expect(sy + sh).toBeLessThanOrEqual(fondo.alto);
      expect([w, h]).toEqual([sw, sh]);
      const [x0, x1] = [t[0] * x + t[1], t[0] * (x + w) + t[1]];
      const [y0, y1] = [t[2] * y + t[3], t[2] * (y + h) + t[3]];
      cajas.push({ x: Math.min(x0, x1), y: Math.min(y0, y1), ancho: w, alto: h });
    },
  };
  pintarFondoBatalla(ctx as unknown as CanvasRenderingContext2D, {} as CanvasImageSource, fondo, m);
  return cajas;
}

describe('fondos de batalla', () => {
  it('uno por sitio y postura, y en la carpeta no sobra ni falta ninguno', () => {
    expect(LAMINAS_BATALLA.map(({ ruta }) => `/public/${ruta}`).sort()).toEqual([...FICHEROS].sort());
    expect(FICHEROS.every((f) => f.startsWith(CARPETA))).toBe(true);
    // Tres sitios de Brumalta y dos de la segunda zona, cada uno en las dos posturas.
    expect(TODOS).toHaveLength(10);
  });

  it.each(TODOS)('%s, %s: llena cualquier pantalla sin huecos ni estirar nada', (_sitio, postura, fondo) => {
    for (const [ancho, alto] of PANTALLAS) {
      const geo = geometriaCombate(vistaDe(ancho, alto));
      for (let n = 1; n <= 4; n++) {
        const puestos = puestosCombate(geo, n);
        if ((puestos.mira === 'up') !== (postura === 'vertical')) continue;
        const { vista, panelY } = geo;
        const m = medidasFondo(fondo, postura, vista.ancho, vista.arr, panelY + 6, puestos.horizonte);
        expect(m.ancho * m.aumento).toBeGreaterThanOrEqual(vista.ancho);
        const cajas = pintar(fondo, m);
        const lleno = new Uint8Array(m.ancho * m.alto);
        for (const c of cajas) {
          for (let y = Math.max(0, c.y); y < Math.min(m.alto, c.y + c.alto); y++) lleno.fill(1, y * m.ancho + Math.max(0, c.x), y * m.ancho + Math.min(m.ancho, c.x + c.ancho));
        }
        expect(lleno.indexOf(0), `${ancho}×${alto} con ${n}`).toBe(-1);
        // Todos pisan suelo: la raya queda por encima de los pies de cada cual.
        const raya = vista.arr + (m.y0 + fondo.suelo) * m.aumento;
        const pies = [...puestos.anomalias.map((p) => p.y + PIES.anomalia * puestos.escala), ...puestos.grupo.map((p) => p.y + PIES.grupo * puestos.escala)];
        expect(Math.min(...pies)).toBeGreaterThan(raya);
      }
    }
  });

  it('el Archivo se ensancha sin costura: cada columna, junto a la suya o a una vecina', () => {
    const fondo = FONDOS.archivo.apaisado;
    for (const total of [480, 585, 641, 760]) {
      const vista: number[] = [];
      for (const c of columnas(fondo, total)) {
        for (let i = 0; i < c.ancho; i++) vista[c.x + i] = c.espejo ? c.desde + c.ancho - 1 - i : c.desde + i;
      }
      expect(vista).toHaveLength(total);
      for (let x = 1; x < total; x++) expect(Math.abs(vista[x] - vista[x - 1]), `${total}: ${x}`).toBeLessThanOrEqual(1);
    }
  });

  it('cada pelea, en su sitio: el Archivo, la calle de la estación y el resto del pueblo', () => {
    for (const mapa of Object.keys(MAPAS) as IdMapa[]) {
      const sitio = sitioDe({ mapa, posicion: MAPAS[mapa].entrada });
      expect(sitio === 'archivo', mapa).toBe(MAPAS[mapa].ambiente === 'archivo');
    }
    expect(sitioDe({ mapa: 'brumalta', posicion: { tileX: 20, tileY: 10 } })).toBe('brumalta');
    expect(sitioDe({ mapa: 'brumalta', posicion: { tileX: 25, tileY: 24 } })).toBe('tren');
  });

  it('la torre da la hora del pueblo: 6:66, 7:07 si se contuvo y ninguna si se eliminó', () => {
    const con = (desenlace: 'contencion' | 'eliminacion' | null) => cuadroTorre({ ...partidaNueva(), desenlace });
    expect([con(null), con('contencion'), con('eliminacion')]).toEqual([0, 1, 2]);
    expect(TORRE.apaisado.ancho).toBeLessThan(TORRE.vertical.ancho);
  });
});
