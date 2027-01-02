/**
 * Las zonas del juego, en el orden en que se recorren. Todas van igual: se
 * llega en tren, se averigua algo en la calle, se abre lo de dentro, se
 * resuelve con el jefe y se vuelve al tren. Las fases son las mismas
 * (src/historia/tipos.ts); aquí, qué mapas son de cada una.
 */
import type { NombreTelon } from '../arte/telones';
import type { Casilla, IdMapa, IdZona } from '../mapa/tipos';
import { FRENTE_ARCHIVO, VUELTA_DERROTA } from './brumalta';
import { DESPERTAR_PUESTO, FRENTE_ESCALERAS, TRAMOS } from './clasificadora';
import { PUEBLO } from './guion';

/** Dónde se compra y dónde se descansa. Cuestan y curan lo mismo en todas: cambia el sitio. */
export interface Servicios {
  tienda: { nombre: string; telon: NombreTelon; saludo: string; generos: string };
  descanso: {
    nombre: string;
    telon: NombreTelon;
    dormir: string;
    /** Antes y después de resolver la zona. */
    saludo: { antes: string; contencion: string; eliminacion: string };
    entero: string;
    sinDinero: (precio: number, hay: number) => string;
    hecho: (precio: number, quedan: number) => string;
    /** Para quien no tiene ni para la cama. */
    gratis: { nombre: string; detalle: string; saludo: string; hecho: string };
  };
}

export interface Zona {
  id: IdZona;
  nombre: string;
  /** El vagón en el que se llega y se sale. */
  tren: IdMapa;
  /** Donde se está al bajar, y a donde se vuelve. */
  calle: IdMapa;
  /** Otros sitios a los que se entra desde la calle sin más. */
  libres: IdMapa[];
  /** Lo que solo se pisa con el sitio del jefe abierto. */
  dentro: IdMapa[];
  /** Nivel para el que está pensada: por encima, la experiencia cunde menos. */
  nivel: number;
  /** El jefe que la cierra: especie de anomalias.ts. */
  jefe: string;
  /** Dónde se aparece tras resolver lo del jefe y dónde tras una derrota, siempre en la calle. */
  trasElJefe: Casilla;
  despertar: Casilla;
  /** Lo que se lee entonces: dónde, y quién cobra. */
  despertais: string;
  cobra: (monedas: number) => string;
  cobrador: string;
  servicios: Servicios;
}

export const ZONAS: Record<IdZona, Zona> = {
  brumalta: {
    id: 'brumalta', nombre: 'Brumalta', tren: 'tren', calle: 'brumalta', libres: [], dentro: ['recepcion', 'deposito', 'antesala'],
    nivel: 3, jefe: 'relojero', trasElJefe: FRENTE_ARCHIVO, despertar: VUELTA_DERROTA,
    despertais: 'Despertáis en la posada de Brumalta, a media recuperación.',
    cobra: (monedas) => `El posadero cobra ${monedas} monedas por las molestias.`,
    cobrador: 'El posadero',
    servicios: {
      tienda: { nombre: 'Tienda de Brumalta', telon: 'tienda', saludo: '«Todo con sello y factura, agentes.»', generos: 'Consumibles para el archivo inundado.' },
      descanso: {
        nombre: 'Posada', telon: 'posada', dormir: 'Dormir',
        saludo: {
          antes: '«La misma noche de siempre, agentes. Pero descansar, descansáis.»',
          contencion: '«Hoy tengo reservas para mañana. Es la primera vez.»', eliminacion: '«Hoy tengo reservas para mañana. Es la primera vez.»',
        },
        entero: 'El grupo está entero. El posadero no cobra por mirar.',
        sinDinero: (precio, hay) => `La posada cuesta ${precio} y tenéis ${hay}. A seguir con lo puesto.`,
        hecho: (precio, quedan) => `Noche en la posada por ${precio} monedas. PV, PM y cordura restaurados. Quedan ${quedan}.`,
        gratis: {
          nombre: 'La silla', detalle: 'Junto al fuego, hasta la mitad de todo', saludo: `«${PUEBLO.silla}»`,
          hecho: 'Un rato junto al fuego. No es dormir, pero la mitad vuelve a su sitio.',
        },
      },
    },
  },
  clasificadora: {
    id: 'clasificadora', nombre: 'La Clasificadora', tren: 'vagon', calle: 'puesto', libres: ['campamento', 'muelles', 'cinta', 'maletas'], dentro: [...TRAMOS, 'clasificadora'],
    nivel: 5, jefe: 'burocratico-maximo', trasElJefe: FRENTE_ESCALERAS, despertar: DESPERTAR_PUESTO,
    despertais: 'Despertáis en el café del puesto, a media recuperación.',
    cobra: (monedas) => `En la cuenta hay ${monedas} monedas de tasas de custodia.`,
    cobrador: 'El café',
    servicios: {
      tienda: {
        nombre: 'Objetos perdidos', telon: 'maletas', generos: 'Nadie ha venido a reclamarlo.',
        saludo: 'Detrás del mostrador no hay nadie. Solo etiquetas con precio y un plato para las monedas.',
      },
      descanso: {
        nombre: 'Café del puesto', telon: 'puesto', dormir: 'Descansar',
        saludo: {
          antes: 'Café, un banco corrido y una manta que ya ha esperado otros turnos.',
          contencion: 'No hay nadie en la barra. Queda café hecho y un plato para las monedas.',
          eliminacion: 'El café está lleno de gente que mira su taza como si no se lo creyera.',
        },
        entero: 'El grupo está entero. El café solo cura el cansancio, y no hay.',
        sinDinero: (precio, hay) => `El banco y la manta cuestan ${precio} y tenéis ${hay}. Queda el rincón de la cola.`,
        hecho: (precio, quedan) => `Un turno entero de descanso por ${precio} monedas. PV, PM y cordura restaurados. Quedan ${quedan}.`,
        gratis: {
          nombre: 'El rincón de la cola', detalle: 'En el suelo, hasta la mitad de todo',
          saludo: 'Las familias de la cola se aprietan un poco y os hacen sitio. No hay que pagar ni pedir turno.',
          hecho: 'Un rato en el suelo, entre mantas ajenas. No es dormir, pero la mitad vuelve a su sitio.',
        },
      },
    },
  },
};

export const ORDEN_ZONAS = Object.keys(ZONAS) as IdZona[];
