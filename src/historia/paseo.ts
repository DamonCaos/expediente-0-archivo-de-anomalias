/**
 * Recorrer la historia a pie, sin abrir el juego. Solo para las pruebas: se
 * llega andando a cada cosa, se toca, se pelea y se recarga.
 */
import { expect } from 'vitest';
import type { Casilla } from '../mapa/tipos';
import { leerPartida, serializarPartida } from '../progreso/guardado';
import type { Partida } from '../progreso/progreso';
import { alAlcance, cosasDe, sePisa } from './cosas';
import { interactuar, trasCombate, type Suceso } from './historia';

/** A dónde se llega andando desde donde está el grupo. */
export function andar(partida: Partida): Casilla[] {
  const cosas = cosasDe(partida);
  const { tileX, tileY } = partida.posicion;
  expect(sePisa(partida, tileX, tileY, cosas), `${partida.mapa} ${tileX},${tileY}`).toBe(true);
  const vistas = new Set([`${tileX},${tileY}`]);
  const cola: Casilla[] = [{ tileX, tileY }];
  for (const c of cola) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { tileX: c.tileX + dx, tileY: c.tileY + dy };
      const clave = `${n.tileX},${n.tileY}`;
      if (vistas.has(clave) || !sePisa(partida, n.tileX, n.tileY, cosas)) continue;
      vistas.add(clave);
      cola.push(n);
    }
  }
  return cola;
}
export const alcanzables = (partida: Partida) => {
  const pisadas = andar(partida);
  return cosasDe(partida).filter((c) => pisadas.some((p) => alAlcance(p, c)));
};

/** Va andando hasta esa cosa y la toca. Falla si no se llega. Con `azar`, lo que se sortee sale de ahí. */
export function tocar(partida: Partida, id: string, azar?: () => number): Suceso {
  const cerca = alcanzables(partida).map((c) => c.id);
  expect(cerca, `${id} en ${partida.mapa}`).toContain(id);
  return interactuar(partida, id, false, azar)!;
}
export const seguir = (partida: Partida, ...ids: string[]): Partida => ids.reduce((p, id) => tocar(p, id).partida, partida);

export type Fin = 'contenida' | 'eliminada' | 'huida' | 'derrota';
export const pelear = (partida: Partida, encuentro: string, fin: Fin): Partida => trasCombate(partida, encuentro, {
  resultado: fin === 'huida' || fin === 'derrota' ? fin : 'victoria',
  enemigos: [{ sellada: fin === 'contenida' }] as never,
});
export const ganar = (partida: Partida, id: string, fin: Fin = 'contenida'): Partida => {
  expect(tocar(partida, id).despues).toEqual({ tipo: 'combate', encuentro: id });
  return pelear(partida, id, fin);
};
/** Recargar la página: la partida tiene que volver idéntica. */
export const recargar = (partida: Partida): Partida => {
  const lectura = leerPartida(serializarPartida(partida));
  expect('partida' in lectura && lectura.partida).toEqual(partida);
  return partida;
};
