/**
 * Las zonas del juego, en el orden en que se recorren. Todas van igual: se
 * llega en tren, se averigua algo en la calle, se abre lo de dentro, se
 * resuelve con el jefe y se vuelve al tren. Las fases son las mismas
 * (src/historia/tipos.ts); aquí, qué mapas son de cada una.
 */
import type { Casilla, IdMapa, IdZona } from '../mapa/tipos';
import { VUELTA_DERROTA } from './brumalta';

export interface Zona {
  id: IdZona;
  nombre: string;
  /** El vagón en el que se llega y se sale. */
  tren: IdMapa;
  /** Donde se está al bajar, y a donde se vuelve. */
  calle: IdMapa;
  /** Lo que solo se pisa con el sitio del jefe abierto. */
  dentro: IdMapa[];
  /** Nivel para el que está pensada: por encima, la experiencia cunde menos. */
  nivel: number;
  /** El jefe que la cierra: especie de anomalias.ts. */
  jefe: string;
  /** Dónde se despierta tras una derrota, siempre en la calle. */
  despertar: Casilla;
  /** Lo que se lee entonces: dónde, y quién cobra. */
  derrota: (monedas: number) => string;
}

export const ZONAS: Record<IdZona, Zona> = {
  brumalta: {
    id: 'brumalta', nombre: 'Brumalta', tren: 'tren', calle: 'brumalta', dentro: ['recepcion', 'deposito', 'antesala'],
    nivel: 3, jefe: 'relojero', despertar: VUELTA_DERROTA,
    derrota: (monedas) => 'Despertáis en la posada de Brumalta, a media recuperación. '
      + `El posadero cobra ${monedas} monedas por las molestias.`,
  },
};

export const ORDEN_ZONAS = Object.keys(ZONAS) as IdZona[];
