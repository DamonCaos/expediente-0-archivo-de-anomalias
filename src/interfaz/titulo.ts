/** Qué ofrece el título según lo que haya guardado. Puro, con tests. */
import { MAPAS } from '../datos/mapas';
import { ORDEN_ZONAS, ZONAS } from '../datos/zonas';
import type { IdZona } from '../mapa/tipos';
import type { Problema } from '../progreso/guardado';
import { zonaSiguiente, type Partida } from '../progreso/progreso';

export type OpcionTitulo =
  | { id: 'continuar' | 'nueva'; texto: string }
  /** Cerrada una zona, subir al tren hacia la siguiente. */
  | { id: 'viaje'; texto: string; zona: IdZona }
  /** Releer cómo acabó una zona cerrada. */
  | { id: 'releer'; texto: string; zona: IdZona };

/** Las zonas que ya se han cerrado: su final se puede releer siempre. */
const cerradas = (p: Partida): IdZona[] => ORDEN_ZONAS.filter((z) => p.casos[z] || (p.zona === z && p.fase === 'cerrada'));

export function opcionesTitulo(partida: Partida, hayPartida: boolean, problema: Problema | null): OpcionTitulo[] {
  if (problema || !hayPartida) return [{ id: 'nueva', texto: problema ? 'Partida nueva' : 'Empezar' }];
  const sigue = zonaSiguiente(partida);
  return [
    ...(sigue ? [{ id: 'viaje' as const, texto: 'Continuar el viaje', zona: sigue }] : []),
    ...(partida.fase === 'cerrada' ? [] : [{ id: 'continuar' as const, texto: 'Continuar' }]),
    ...cerradas(partida).map((zona) => ({ id: 'releer' as const, texto: `Releer ${ZONAS[zona].nombre}`, zona })),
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
  if (!hayPartida) return 'Empieza en Brumalta, primera zona del acto I';
  if (partida.fase === 'cerrada') return `${ZONAS[partida.zona].nombre}: zona terminada · ${tiempoJugado(partida.segundos)}`;
  return `${MAPAS[partida.mapa].nombre} · Nv ${partida.grupo.map((p) => p.nivel).join('/')} · ${tiempoJugado(partida.segundos)}`;
}
