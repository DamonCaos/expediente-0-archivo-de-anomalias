/**
 * Los tres sectores del laberinto: la sala que abre cada uno y cómo se
 * encadena con sus dos bifurcaciones. Solo datos; lo que se lee está en
 * guion-laberinto.ts y lo que pasa, en src/historia/laberinto.ts.
 */
import type { Casilla } from '../mapa/tipos';
import { sala } from './salas';

export const SECTORES = ['sector-recepcion', 'sector-cintas', 'sector-deposito'] as const;
export type IdSector = typeof SECTORES[number];

/** Dónde se aparece al volver a cada uno desde lo que tiene delante, a dos casillas de la puerta. */
export const FRENTE_SECTOR: Record<IdSector, Casilla> = {
  'sector-recepcion': { tileX: 6, tileY: 4 },
  'sector-cintas': { tileX: 9, tileY: 5 },
  'sector-deposito': { tileX: 18, tileY: 5 },
};

const MURO = '#'.repeat(21);
export const MAPAS_SECTORES = {
  'sector-recepcion': sala('sector-recepcion', 'Recepción y clasificación', { tileX: 3, tileY: 9 }, [
    MURO, MURO, MURO,
    '######..#####..######',
    '#####...........#.###',
    '###.#.............###',
    '###.#.............###',
    '#.................###',
    '###.#...........#...#',
    '###.##############.##',
    '###.##############.##',
    MURO,
  ]),
  // Entre cinta y cinta se pasa; a los dos lados del pasillo no se cruza.
  'sector-cintas': sala('sector-cintas', 'Cintas transportadoras', { tileX: 9, tileY: 9 }, [
    MURO, MURO, MURO, MURO,
    '#................####',
    '#................####',
    '#########.###########',
    '#########.###########',
    '#########.###########',
    '#########.###########',
    '#########.......#####',
    MURO,
  ]),
  'sector-deposito': sala('sector-deposito', 'Depósito de personas', { tileX: 8, tileY: 9 }, [
    MURO, MURO, MURO, MURO,
    '##################.##',
    '##.......#########.##',
    '##.#####.#########.##',
    '##.#####.#########.##',
    '##.#####.#########.##',
    '##.#####.#########.##',
    '##.................##',
    MURO,
  ]),
};
