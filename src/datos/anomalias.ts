import type { Especie } from '../combate/tipos';

/**
 * Fichas de anomalías. Su dibujo va en src/arte/anomalias.ts.
 *
 * Contener o eliminar: contenida deja su expediente, y con varios el grupo
 * aprende un poder; eliminada paga más y puede soltar equipo u objetos.
 */
const LISTA: Especie[] = [
  {
    id: 'archivero',
    nombre: 'Archivero ahogado',
    base: { pvMax: 125, pmMax: 10, corduraMax: 30, fuerza: 15, defensa: 5, agilidad: 8, inteligencia: 9, carisma: 3 },
    experiencia: 30,
    dinero: 18,
    dibujo: 'archivero',
    conducta: [{ clave: 'susurro', probabilidad: 0.35 }],
    botin: {
      piezas: ['fluxor-proteccion-1', 'pristel-proteccion-1', 'crawly-proteccion-1'],
      probabilidadPieza: 0.12, objeto: 'pocion', probabilidadObjeto: 0.3,
    },
    poderes: [
      { expedientes: 3, personaje: 'crawly', accion: 'marea-de-tinta' },
      { expedientes: 8, personaje: 'pristel', accion: 'respirar-juntos' },
    ],
  },
  {
    id: 'sello-viviente',
    nombre: 'Sello viviente',
    base: { pvMax: 84, pmMax: 10, corduraMax: 30, fuerza: 12, defensa: 8, agilidad: 13, inteligencia: 14, carisma: 3 },
    experiencia: 24,
    dinero: 14,
    dibujo: 'sello-viviente',
    conducta: [{ clave: 'estampado', probabilidad: 0.4 }],
    botin: {
      piezas: ['fluxor-sello-1', 'pristel-sello-1', 'crawly-sello-1'],
      probabilidadPieza: 0.12, objeto: 'tonico-cordura', probabilidadObjeto: 0.25,
    },
    poderes: [{ expedientes: 3, personaje: 'fluxor', accion: 'precinto' }],
  },
];

export const ESPECIES: Record<string, Especie> = Object.fromEntries(LISTA.map((e) => [e.id, e]));
