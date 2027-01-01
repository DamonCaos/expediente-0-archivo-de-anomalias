/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { MEDIO_CUERPO, geometriaCombate, puestosCombate, tiempoLecturaMensaje, tiempoRutina } from '../combate/interfaz';
import { ACCIONES } from '../datos/acciones';
import { ESPECIES } from '../datos/anomalias';
import { INVOCACIONES } from '../datos/invocaciones';
import { OBJETOS } from '../datos/objetos';
import { PERSONAJES } from '../datos/personajes';
import {
  CAMINANTES, CUADRO_COMBATE, CUADRO_MAPA, FIGURAS, RITMO, RUMBOS, TIRAS_FIGURAS, ZANCADA, arranque, claveMapa, duraGesto,
  fotogramaMapa, haceGesto, ladoDe, type GestoCombate,
} from './figuras';
import { vistaDe } from '../interfaz/vista';
import { gestoDe } from './trazos';

const PANTALLAS = [[480, 270], [584, 270], [760, 270], [480, 360], [480, 980]].map(([ancho, alto]) => ({ vista: vistaDe(ancho, alto) }));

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
    const { reposo, pasos } = CUADRO_MAPA;
    for (const { clave, ruta, cuadro, gesto, fotogramas } of TIRAS_FIGURAS) {
      const anda = CAMINANTES.some((id) => claveMapa(id) === clave);
      const [columnas, filas] = fotogramas ? [fotogramas, 1] : gesto ? [CUADRO_COMBATE.fotogramas, 1] : [RUMBOS.length, reposo + (anda ? pasos : 0)];
      expect(medidas(ruta), ruta).toEqual([cuadro * columnas, cuadro * filas]);
    }
    expect(new Set(TIRAS_FIGURAS.map((t) => t.clave)).size).toBe(TIRAS_FIGURAS.length);
  });

  it('todos reposan, atacan, encajan golpes y caen, y el grupo entero anda por el mapa', () => {
    for (const [quien, { gestos }] of Object.entries(FIGURAS)) {
      expect(gestos.filter((g) => g !== 'rebobinado'), quien).toEqual(['idle', 'ataque', 'dano', 'muerte']);
    }
    expect(CAMINANTES).toEqual(PERSONAJES.map((p) => p.id));
    for (const { id } of PERSONAJES) expect(FIGURAS).toHaveProperty(id);
  });

  it('cada bando mira al otro: de perfil a los lados; con la pantalla de pie, el grupo de espaldas y las anomalías de frente', () => {
    const delGrupo = PERSONAJES.map((p) => p.id);
    for (const { vista } of PANTALLAS) {
      const { mira, grupo, anomalias } = puestosCombate(geometriaCombate(vista), 2);
      // El lado que se pinta es el de donde está el rival de verdad.
      const alLado = Math.max(...anomalias.map((p) => p.x)) < Math.min(...grupo.map((p) => p.x));
      const encima = Math.max(...anomalias.map((p) => p.y)) < Math.min(...grupo.map((p) => p.y));
      expect(alLado).toBe(mira === 'left');
      if (mira === 'up') expect(encima).toBe(true);
      expect(ladoDe(mira, true)).toBe(alLado ? 'perfil' : 'espaldas');
      expect(ladoDe(mira, false)).toBe(alLado ? 'perfil' : 'frente');
      for (const [quien, { lados }] of Object.entries(FIGURAS)) expect(lados, quien).toContain(ladoDe(mira, delGrupo.includes(quien)));
    }
  });

  it('en el mapa las piernas van con lo andado, y cada uno empieza con el pie contrario al de delante', () => {
    const { reposo, pasos } = CUADRO_MAPA;
    const fila = (andado?: number, ahora?: number) => Math.floor(fotogramaMapa('up', andado, ahora) / RUMBOS.length);
    // Un ciclo entero, píxel a píxel: cada fotograma dura lo mismo y vuelve a empezar.
    const ciclo = ZANCADA * pasos;
    const vistas = Array.from({ length: ciclo * 2 }, (_, i) => fila(i + 0.5));
    expect(vistas.slice(0, ciclo)).toEqual(vistas.slice(ciclo));
    for (let f = 0; f < pasos; f++) expect(vistas.filter((v) => v === reposo + f), `${f}`).toHaveLength(ZANCADA * 2);
    // Da igual la hora: solo cuenta lo andado.
    expect(fila(20, 99999)).toBe(fila(20));
    // Los fotogramas 0 y 3 son los de pies juntos: al echar a andar ya se ve un paso.
    const primeros = [0, 1, 2].map((i) => fila(arranque(i) + 1) - reposo);
    for (const p of primeros) expect([0, 3]).not.toContain(p);
    expect((primeros[1] - primeros[0] + pasos) % pasos).toBe(pasos / 2);
    expect(primeros[2]).toBe(primeros[0]);
    // Y sin dejar de mirar hacia donde va.
    for (const [i, rumbo] of RUMBOS.entries()) for (const a of [0, 1, 9, 17, 25]) expect(fotogramaMapa(rumbo, a, 700) % RUMBOS.length).toBe(i);
  });

  it('quien no anda respira, y nunca con un fotograma del paso', () => {
    const vistas = Array.from({ length: 200 }, (_, i) => Math.floor(fotogramaMapa('left', 0, i * 17) / RUMBOS.length));
    expect(new Set(vistas)).toEqual(new Set(Array.from({ length: CUADRO_MAPA.reposo }, (_, i) => i)));
  });

  it('el Relojero rebobina con su animación, y nadie es tan corpulento', () => {
    expect(ESPECIES.relojero.rebobina).toBeDefined();
    for (const [quien, { gestos, medio }] of Object.entries(FIGURAS)) {
      expect(gestos.includes('rebobinado'), quien).toBe(quien === 'relojero');
      if (quien !== 'relojero') expect(FIGURAS.relojero.medio, quien).toBeGreaterThan(medio);
    }
  });

  it('todo jefe que acude cuando se le llama tiene el gesto con que lo hace: parar el reloj es rebobinar; lo demás, su ataque', () => {
    for (const { especie, congela } of INVOCACIONES) expect(FIGURAS[ESPECIES[especie].dibujo].gestos, especie).toContain(congela ? 'rebobinado' : 'ataque');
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
    // Y toda anomalía con figura, haga lo que haga. Menos la de la arena: su
    // animación de ataque es darse la vuelta, y solo la hace cuando se la da.
    for (const { dibujo, conducta, arena } of Object.values(ESPECIES)) {
      if (arena) { expect(conClave(dibujo, 'atacar'), dibujo).toBe(false); continue; }
      for (const clave of ['atacar', ...conducta.map((c) => c.clave)]) expect(conClave(dibujo, clave), `${dibujo} ${clave}`).toBe(true);
    }
    expect(conClave('pristel', 'curar')).toBe(true);
    expect(conClave('crawly', 'umbra')).toBe(true);
    for (const quien of ['fluxor', 'crawly']) {
      for (const { id } of OBJETOS) expect(haceGesto(quien, gestoDe({ tipo: 'objeto', clave: id })?.trazo), id).toBe(false);
      for (const clave of ['defender', 'inspeccionar']) expect(conClave(quien, clave), clave).toBe(false);
    }
    // Ni quien no tiene figura, ni quien huye.
    expect(haceGesto('nadie', 'golpe')).toBe(false);
    expect(haceGesto('fluxor', gestoDe({ tipo: 'huir', clave: 'huir' })?.trazo)).toBe(false);
  });
});
