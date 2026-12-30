import type { Personaje } from '../combate/tipos';

/**
 * El grupo de Javi (docs/diseno.md §3): Fluxor equilibrado, Pristel
 * sanadora y Crawly mago. El orden es el de la fila y el de los menús.
 *
 * Del nivel 2 al 7, cada subida le enseña algo a alguien; lo demás se
 * aprende conteniendo (`poderes` en anomalias.ts).
 */
export const PERSONAJES: Personaje[] = [
  {
    id: 'fluxor',
    nombre: 'Fluxor',
    base: { pvMax: 86, pmMax: 18, corduraMax: 40, fuerza: 14, defensa: 8, agilidad: 12, inteligencia: 11, carisma: 12 },
    crecimiento: { pvMax: 9, pmMax: 2, corduraMax: 3, fuerza: 1.6, defensa: 1.1, agilidad: 1.2, inteligencia: 1.1, carisma: 1 },
    acciones: ['golpe-certero', 'inspeccionar', 'sello'],
    aprende: [{ nivel: 2, accion: 'bengala' }, { nivel: 5, accion: 'poner-en-tramite' }],
  },
  {
    id: 'pristel',
    nombre: 'Pristel',
    base: { pvMax: 64, pmMax: 30, corduraMax: 60, fuerza: 8, defensa: 6, agilidad: 11, inteligencia: 15, carisma: 14 },
    crecimiento: { pvMax: 7, pmMax: 3.5, corduraMax: 4, fuerza: 0.8, defensa: 0.9, agilidad: 1, inteligencia: 1.7, carisma: 1.3 },
    acciones: ['primeros-auxilios', 'terapia', 'curar', 'calma'],
    aprende: [{ nivel: 3, accion: 'alta-medica' }, { nivel: 6, accion: 'sedante' }],
  },
  {
    id: 'crawly',
    nombre: 'Crawly',
    base: { pvMax: 58, pmMax: 36, corduraMax: 55, fuerza: 7, defensa: 5, agilidad: 9, inteligencia: 17, carisma: 8 },
    crecimiento: { pvMax: 6.5, pmMax: 4, corduraMax: 3.5, fuerza: 0.7, defensa: 0.8, agilidad: 0.9, inteligencia: 2, carisma: 0.7 },
    acciones: ['alquimia', 'umbra', 'pudrir'],
    aprende: [{ nivel: 4, accion: 'tinta-negra' }, { nivel: 7, accion: 'pacto-de-umbra' }],
  },
];

export const personajePorId = (id: string): Personaje | undefined => PERSONAJES.find((p) => p.id === id);
export const nombreDe = (id: string): string => personajePorId(id)?.nombre ?? id;
