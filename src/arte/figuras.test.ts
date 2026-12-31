/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { MEDIO_CUERPO, tiempoLecturaMensaje, tiempoRutina } from '../combate/interfaz';
import { ACCIONES } from '../datos/acciones';
import { ESPECIES } from '../datos/anomalias';
import { OBJETOS } from '../datos/objetos';
import { PERSONAJES } from '../datos/personajes';
import {
  CAMBIO_DE_PIE, CUADRO_COMBATE, CUADRO_MAPA, ENCOGIDO, FIGURAS, RITMO, RUMBOS, TIRAS_FIGURAS, claveCombate, duraGesto,
  fotogramaMapa, haceGesto, type GestoCombate,
} from './figuras';
import { gestoDe } from './trazos';

// Sin los tipos de Node en el proyecto, se pide por su nombre.
const { readFileSync } = await import('node:fs' as string);
const RAIZ = new URL('../../public/', import.meta.url);
const FICHEROS = Object.keys(import.meta.glob('/public/assets/personajes/**/*'));

/** Un PNG lleva el ancho y el alto en los bytes 16 a 23. */
function medidas(ruta: string): [number, number] {
  const png = readFileSync(new URL(ruta, RAIZ));
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

describe('figuras de PixelLab', () => {
  it('están todas las tiras, con sus fotogramas, y no sobra ningún fichero', () => {
    expect([...FICHEROS].sort()).toEqual(TIRAS_FIGURAS.map((t) => `/public/${t.ruta}`).sort());
    for (const { ruta, cuadro, gesto } of TIRAS_FIGURAS) {
      const [columnas, filas] = gesto ? [CUADRO_COMBATE.fotogramas, 1] : [RUMBOS.length, CUADRO_MAPA.pasos];
      expect(medidas(ruta), ruta).toEqual([cuadro * columnas, cuadro * filas]);
    }
    expect(new Set(TIRAS_FIGURAS.map((t) => t.clave)).size).toBe(TIRAS_FIGURAS.length);
  });

  it('el grupo entero reposa, ataca, encaja golpes, cae y anda por el mapa', () => {
    for (const { id } of PERSONAJES) {
      expect(FIGURAS[id].gestos, id).toEqual(['idle', 'ataque', 'dano', 'muerte']);
      expect(FIGURAS[id].anda, id).toBe(true);
    }
  });

  it('en combate el grupo da la espalda o el perfil, con todos sus gestos; el Relojero da la cara', () => {
    const cargadas = TIRAS_FIGURAS.map((t) => t.clave);
    for (const { id } of PERSONAJES) {
      expect(FIGURAS[id].lados, id).toEqual(['espaldas', 'perfil']);
      for (const lado of FIGURAS[id].lados) for (const gesto of FIGURAS[id].gestos) expect(cargadas).toContain(claveCombate(id, gesto, lado));
      // De frente, solo el reposo: es el que se enmarca en su ficha.
      expect(cargadas.filter((c) => c.startsWith(`${id}-frente`))).toEqual([claveCombate(id, 'idle')]);
    }
    expect(FIGURAS.relojero.lados).toEqual(['frente']);
  });

  it('en el mapa las piernas van con lo andado: pisa con un pie, los junta y pisa con el otro', () => {
    const fila = (andado?: number) => Math.floor(fotogramaMapa('up', andado) / RUMBOS.length);
    const quieto = fila();
    expect(fila(0)).toBe(quieto);
    // Un ciclo entero, píxel a píxel: cada fotograma dura lo mismo y vuelve a empezar.
    const vistas = Array.from({ length: CAMBIO_DE_PIE * 4 }, (_, i) => fila(i + 0.5));
    expect(vistas.slice(0, CAMBIO_DE_PIE * 2)).toEqual(vistas.slice(CAMBIO_DE_PIE * 2));
    for (let f = 0; f < CUADRO_MAPA.pasos; f++) expect(vistas.filter((v) => v === f), `${f}`).toHaveLength(CAMBIO_DE_PIE * 4 / CUADRO_MAPA.pasos);
    // El primer fotograma al echar a andar ya es un paso, y a medio ciclo, el del otro pie.
    expect(vistas[0]).not.toBe(quieto);
    expect(vistas[CAMBIO_DE_PIE]).not.toBe(quieto);
    expect(vistas[CAMBIO_DE_PIE]).not.toBe(vistas[0]);
    // Y sin dejar de mirar hacia donde va.
    for (const [i, rumbo] of RUMBOS.entries()) for (const a of [0, 1, 9, 17, 25]) expect(fotogramaMapa(rumbo, a) % RUMBOS.length).toBe(i);
  });

  it('el Relojero rebobina con su animación y, sin la de muerte, se encoge con la de daño', () => {
    expect(FIGURAS.relojero.gestos).toContain('rebobinado');
    expect(ESPECIES.relojero.rebobina).toBeDefined();
    expect(FIGURAS.relojero.gestos).not.toContain('muerte');
    expect(ENCOGIDO).toBeLessThan(CUADRO_COMBATE.fotogramas);
    // Más corpulento que cualquiera de los tres.
    for (const { id } of PERSONAJES) expect(FIGURAS.relojero.medio).toBeGreaterThan(FIGURAS[id].medio);
  });

  it('nadie del grupo ocupa más de lo que el combate le reserva', () => {
    for (const { id } of PERSONAJES) expect(FIGURAS[id].medio, id).toBeLessThanOrEqual(MEDIO_CUERPO);
  });

  it('ningún gesto alarga un turno', () => {
    for (const gesto of ['ataque', 'dano'] as const) expect(duraGesto(gesto), gesto).toBeLessThan(tiempoRutina(''));
    // Caer y rebobinar siempre se cuentan con un mensaje de los largos.
    for (const gesto of ['muerte', 'rebobinado'] as const) expect(duraGesto(gesto), gesto).toBeLessThan(tiempoLecturaMensaje(''));
    const enBucle = (Object.keys(RITMO) as GestoCombate[]).filter((g) => RITMO[g].bucle);
    expect(enBucle).toEqual(['idle']);
  });

  it('atacan con su animación, Pristel también cura con la suya y nadie dispara para dar una poción', () => {
    const conClave = (quien: string, clave: string) => haceGesto(quien, gestoDe({ tipo: ACCIONES[clave].tipo, clave })?.trazo);
    for (const { id } of PERSONAJES) expect(conClave(id, 'atacar'), id).toBe(true);
    for (const { clave } of ESPECIES.relojero.conducta) expect(conClave('relojero', clave), clave).toBe(true);
    expect(conClave('pristel', 'curar')).toBe(true);
    expect(conClave('crawly', 'umbra')).toBe(true);
    for (const quien of ['fluxor', 'crawly']) {
      for (const { id } of OBJETOS) expect(haceGesto(quien, gestoDe({ tipo: 'objeto', clave: id })?.trazo), id).toBe(false);
      for (const clave of ['defender', 'inspeccionar']) expect(conClave(quien, clave), clave).toBe(false);
    }
    // Ni quien no tiene figura, ni quien huye.
    expect(haceGesto('archivero', 'golpe')).toBe(false);
    expect(haceGesto('fluxor', gestoDe({ tipo: 'huir', clave: 'huir' })?.trazo)).toBe(false);
  });
});
