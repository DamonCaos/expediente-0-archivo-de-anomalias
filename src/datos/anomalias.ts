import type { Especie } from '../combate/tipos';

/** Fichas de anomalías. Su dibujo va en src/arte/anomalias.ts. */
const LISTA: Especie[] = [
  {
    id: 'archivero',
    nombre: 'Archivero ahogado',
    base: { pvMax: 70, pmMax: 10, corduraMax: 30, fuerza: 11, defensa: 5, agilidad: 8, inteligencia: 9, carisma: 3 },
    experiencia: 30,
    dinero: 18,
    dibujo: 'archivero',
    conducta: [{ clave: 'susurro', probabilidad: 0.35 }],
  },
  {
    id: 'sello-viviente',
    nombre: 'Sello viviente',
    base: { pvMax: 48, pmMax: 10, corduraMax: 30, fuerza: 9, defensa: 8, agilidad: 13, inteligencia: 12, carisma: 3 },
    experiencia: 24,
    dinero: 14,
    dibujo: 'sello-viviente',
    conducta: [{ clave: 'estampado', probabilidad: 0.4 }],
  },
];

export const ESPECIES: Record<string, Especie> = Object.fromEntries(LISTA.map((e) => [e.id, e]));
