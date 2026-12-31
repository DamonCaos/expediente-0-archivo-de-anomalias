/** Qué ofrece el título según lo que haya guardado. Puro, con tests. */
import { MAPAS } from '../datos/mapas';
import type { Problema } from '../progreso/guardado';
import type { Partida } from '../progreso/progreso';

export interface OpcionTitulo { id: 'continuar' | 'nueva'; texto: string }

export function opcionesTitulo(partida: Partida, hayPartida: boolean, problema: Problema | null): OpcionTitulo[] {
  if (problema || !hayPartida) return [{ id: 'nueva', texto: problema ? 'Partida nueva' : 'Empezar' }];
  return [
    { id: 'continuar', texto: partida.fase === 'cerrada' ? 'Ver el desenlace' : 'Continuar' },
    { id: 'nueva', texto: 'Partida nueva' },
  ];
}

export const tiempoJugado = (segundos: number): string => {
  const m = Math.floor(segundos / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

/** La línea que dice qué se va a encontrar quien pulse. */
export function resumenPartida(partida: Partida, hayPartida: boolean, problema: Problema | null): string {
  if (problema === 'futura') return 'La partida guardada es de una versión más nueva del juego.\nNo se toca: abre esa versión, o empieza otra.';
  if (problema === 'ilegible') return 'Hay una partida guardada que no se puede leer.\nNo se toca hasta que empieces otra.';
  if (!hayPartida) return 'Demo · Brumalta, primera zona del acto I';
  if (partida.fase === 'cerrada') return `Brumalta terminada · ${tiempoJugado(partida.segundos)}`;
  return `${MAPAS[partida.mapa].nombre} · Nv ${partida.grupo.map((p) => p.nivel).join('/')} · ${tiempoJugado(partida.segundos)}`;
}
