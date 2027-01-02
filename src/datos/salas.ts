/** Una sala de lámina entera, de 21 por 12 casillas. El dibujo, en src/arte/salas.ts. */
import type { Casilla, Mapa } from '../mapa/tipos';

const SOLIDO = new Set(['#']);
/** `filas`: por dónde se anda. # no, . sí. */
export const sala = (id: Mapa['id'], nombre: string, entrada: Casilla, filas: string[]): Mapa =>
  ({ id, nombre, filas, solido: SOLIDO, decorado: [], ocupadas: new Set(), ambiente: 'puesto', entrada });
