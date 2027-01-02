/** Qué ofrece el título según lo que haya guardado. Puro, con tests. */
import { MAPAS } from '../datos/mapas';
import { ZONAS } from '../datos/zonas';
import type { IdZona } from '../mapa/tipos';
import type { Problema } from '../progreso/guardado';
import { zonaSiguiente, type Partida } from '../progreso/progreso';

export interface OpcionTitulo { id: 'continuar' | 'nueva'; texto: string }

/** Seguir y empezar, y nada más (2027-01-02, lo pide Javi). Los finales se releen en el vagón Archivo. */
export function opcionesTitulo(hayPartida: boolean, problema: Problema | null): OpcionTitulo[] {
  const nueva: OpcionTitulo = { id: 'nueva', texto: 'Nueva partida' };
  return problema || !hayPartida ? [nueva] : [{ id: 'continuar', texto: 'Continuar' }, nueva];
}

/** A dónde lleva «Continuar»: a donde se estaba, a la zona siguiente o, si no queda ninguna, a la hoja de la última. */
export function alContinuar(partida: Partida): { a: 'mapa' } | { a: 'viaje' | 'expediente'; zona: IdZona } {
  if (partida.fase !== 'cerrada') return { a: 'mapa' };
  const sigue = zonaSiguiente(partida);
  return sigue ? { a: 'viaje', zona: sigue } : { a: 'expediente', zona: partida.zona };
}

export const tiempoJugado = (segundos: number): string => {
  const m = Math.floor(segundos / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

/** La línea que dice qué se va a encontrar quien pulse. */
export function resumenPartida(partida: Partida, hayPartida: boolean, problema: Problema | null): string {
  if (problema === 'futura') return 'La partida guardada es de una versión más nueva del juego.\nNo se toca: abre esa versión, o empieza otra.';
  if (problema === 'ilegible') return 'Hay una partida guardada que no se puede leer.\nNo se toca hasta que empieces otra.';
  if (!hayPartida) return '';
  if (partida.fase === 'cerrada') return `${ZONAS[partida.zona].nombre}: zona terminada · ${tiempoJugado(partida.segundos)}`;
  return `${MAPAS[partida.mapa].nombre} · Nv ${partida.grupo.map((p) => p.nivel).join('/')} · ${tiempoJugado(partida.segundos)}`;
}
