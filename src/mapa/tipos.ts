/** Vocabulario de los mapas. Solo tipos: lo comparten los datos, la historia y la escena. */
import type { Puesto } from '../datos/decorado';

export interface Casilla { tileX: number; tileY: number }

export type IdZona = 'brumalta' | 'clasificadora';
export type IdMapa = 'tren' | 'brumalta' | 'recepcion' | 'deposito' | 'antesala'
  | 'vagon' | 'puesto' | 'campamento' | 'muelles' | 'cinta' | 'maletas' | `sector-${'recepcion' | 'cintas' | 'deposito'}` | `laberinto-${1 | 2 | 3 | 4 | 5 | 6}` | 'clasificadora';

export interface Mapa {
  id: IdMapa;
  nombre: string;
  /** Una letra por casilla; qué es cada una, en src/datos/mapas.ts. */
  filas: string[];
  /** Letras por las que no se pasa nunca. */
  solido: ReadonlySet<string>;
  /** Lo que se levanta del suelo, y lo que ocupa. */
  decorado: Puesto[];
  ocupadas: ReadonlySet<string>;
  /** Con qué luz y qué suelo se pinta. */
  ambiente: 'noche' | 'tren' | 'archivo' | 'puesto';
  /** Donde se aparece si la posición guardada no vale. */
  entrada: Casilla;
}
