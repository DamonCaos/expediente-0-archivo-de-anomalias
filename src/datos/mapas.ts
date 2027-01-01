/**
 * Los mapas del juego, como texto. El pueblo va aparte (brumalta.ts), y la
 * segunda zona también (clasificadora.ts); aquí, los vagones y las tres salas
 * del Archivo municipal inundado.
 *
 * Leyenda de los interiores:
 *  # pared   . suelo seco   _ charco   E estantería   M mostrador
 *  A armario   B asiento   D puerta   J puerta del Relojero   S salida
 *  R rejilla del desagüe   C compuerta
 *  w agua honda; con el agua baja, un charco por el que se pasa
 */
import type { Casilla, IdMapa, Mapa } from '../mapa/tipos';
import { INICIO, MAPA_BRUMALTA, SUELO_SOLIDO } from './brumalta';
import { MAPAS_CLASIFICADORA } from './clasificadora';
import { DECORADO, OCUPADAS } from './decorado';

const SOLIDO_INTERIOR = new Set([...'#EMABDJSRC']);
/** Honda con el agua alta. */
const HONDA = 'w';

/** `entrada` queda a dos casillas de la puerta: una E de más al llegar no devuelve atrás. */
const interior = (
  id: IdMapa, nombre: string, ambiente: Mapa['ambiente'], entrada: Casilla, filas: string[],
): Mapa => ({ id, nombre, filas, solido: SOLIDO_INTERIOR, decorado: [], ocupadas: new Set(), ambiente, entrada });

export const MAPAS: Record<IdMapa, Mapa> = {
  brumalta: {
    id: 'brumalta', nombre: 'Brumalta', filas: MAPA_BRUMALTA, solido: SUELO_SOLIDO,
    decorado: DECORADO, ocupadas: OCUPADAS, ambiente: 'noche', entrada: INICIO,
  },
  tren: interior('tren', 'Tren nocturno', 'tren', { tileX: 5, tileY: 4 }, [
    '###########################',
    '###########################',
    '#.BB..BB..BB..BB..BB..BB..#',
    '#.........................#',
    '#.........................D',
    '#.BB..BB..BB..BB..BB..BB..#',
    '###########################',
  ]),
  recepcion: interior('recepcion', 'Archivo municipal · Recepción', 'archivo', { tileX: 10, tileY: 11 }, [
    '#####################',
    '##########D######R###',
    '#EEEAEEE#...#EE.....#',
    '#.......##.##.......#',
    '#.......##.##.......#',
    '#..__...........__..#',
    '#...................#',
    '#......MMMMMMM......#',
    '#.www..........._...#',
    '#wwwww..____...wwww.#',
    '#wwwww...__....wwwww#',
    '#EE.w...........w.EE#',
    '#...................#',
    '##########S##########',
  ]),
  deposito: interior('deposito', 'Archivo municipal · Depósito de legajos', 'archivo', { tileX: 15, tileY: 19 }, [
    '###############################',
    '###############D###############',
    '#EEEEEEEEEEE##...##EEEEEEEEEEE#',
    '#...........###.###...........#',
    '#...........###.###...........#',
    '#..EEEEEE...........EEEEEE....#',
    '#.............___.............#',
    '#....___......___......__.....#',
    '#wwwwwwwwwwwwwwwwwwwwwwwwwwwww#',
    '#wwwwwwwwwwwwwwwwwwwwwwwwwwwww#',
    '#...C...E.....www.....E...C...#',
    '#.......E.....www.....E.......#',
    '#..EEEEEE..EEEwwwEEE..EEEEEE..#',
    '#..........E..www..E..........#',
    '#..........E..www..E..........#',
    '#EEEEEEEE..E..www..E..EEEEEEEE#',
    '#..........E..www..E..........#',
    '#..........EEEwwwEEE..........#',
    '#..EEEEE...............EEEEE..#',
    '#.............................#',
    '#.............................#',
    '###############S###############',
  ]),
  antesala: interior('antesala', 'Archivo municipal · Antesala del reloj', 'archivo', { tileX: 4, tileY: 9 }, [
    '#################',
    '########J########',
    '#EE...........AE#',
    '#...............#',
    '#..__.......__..#',
    '#.__...____..__.#',
    '#.....______....#',
    '#......____.....#',
    '#...............#',
    '#EE...........EE#',
    '#...............#',
    '####S#######R####',
  ]),
  // El mismo tren, otro coche: delante, asientos; detrás, lo que se guarda.
  vagon: interior('vagon', 'Tren nocturno · Vagón Archivo', 'tren', { tileX: 5, tileY: 4 }, [
    '###########################',
    '###########################',
    '#.BB..BB..BB....EEEEEEEE..#',
    '#.........................#',
    '#.........................D',
    '#.BB..BB..BB....EEEE..EE..#',
    '###########################',
  ]),
  ...MAPAS_CLASIFICADORA,
};

/** ¿Se choca en esta casilla? Con el agua alta, también en lo hondo. Fuera del mapa, siempre. */
export function esSolidoEn(mapa: Mapa, tileX: number, tileY: number, aguaBaja: boolean): boolean {
  const letra = mapa.filas[tileY]?.[tileX];
  return letra === undefined || mapa.solido.has(letra) || (letra === HONDA && !aguaBaja)
    || mapa.ocupadas.has(`${tileX},${tileY}`);
}

/** Dónde está esa letra en el mapa. */
export function buscarLetra(mapa: Mapa, letra: string): Casilla[] {
  return mapa.filas.flatMap((fila, tileY) => [...fila].flatMap((l, tileX) => (l === letra ? [{ tileX, tileY }] : [])));
}
