/**
 * Lo que el grupo sabe, para la pantalla «Archivo»: expedientes de cada
 * anomalía, qué temen, el próximo poder que enseñan y las reglas del
 * Protocolo.
 * Texto puro, con tests; lo pinta EscenaPueblo.
 */
import { ACCIONES } from '../datos/acciones';
import { ESPECIES } from '../datos/anomalias';
import { describirAfinidad } from '../datos/elementos';
import { nombreDe } from '../datos/personajes';
import { PROTOCOLOS } from '../datos/protocolos';
import type { Partida, Poder } from '../progreso/progreso';

export interface FichaArchivo { texto: string; detalle: string }

/** «Marea de tinta (Crawly)». */
export const nombrePoder = (p: Pick<Poder, 'accion' | 'personaje'>): string =>
  `${ACCIONES[p.accion].nombre} (${nombreDe(p.personaje)})`;

export function fichasArchivo(partida: Pick<Partida, 'expedientes' | 'claves' | 'probados'>): FichaArchivo[] {
  const anomalias = Object.values(ESPECIES).map((e) => {
    const tiene = partida.expedientes[e.id] ?? 0;
    const proximo = e.poderes.find((p) => p.expedientes > tiene);
    const afinidad = describirAfinidad(e.afinidad, partida.probados[e.id] ?? []);
    return {
      texto: `${e.nombre} · ${tiene}`,
      detalle: [
        afinidad && `${afinidad}.`,
        proximo ? `Con ${proximo.expedientes}: ${nombrePoder(proximo)}.` : 'Ya no enseña más.',
      ].filter(Boolean).join(' '),
    };
  });
  const reglas = Object.values(PROTOCOLOS).map((p) => (partida.claves.includes(p.claveId)
    ? { texto: `«${p.nombre}»`, detalle: p.resumen }
    : { texto: 'Protocolo sin descubrir', detalle: 'Lo dice una nota, o Inspeccionar en combate.' }));
  return [...anomalias, ...reglas];
}
