import type { IdZona } from '../mapa/tipos';

/**
 * Lo que se averigua del caso de cada zona. No confundir con las notas de
 * Protocolo (CLAVES de brumalta.ts), que dicen cómo pelear con cada
 * anomalía: esto dice qué pasa en el sitio.
 */
export interface Pista {
  id: string;
  /** Sin ella, de Brumalta. */
  zona?: IdZona;
  titulo: string;
  /** Lo que se relee en Grupo › Archivo. */
  resumen: string;
  /** Dónde buscarla, mientras falta. */
  donde: string;
  /** Vale como testimonio para abrir el Archivo. */
  testimonio?: true;
  /** Se dice dónde buscarla desde que se llega: no es algo de dentro. Los testimonios, siempre. */
  aLaVista?: true;
}

export const PISTAS: Pista[] = [
  {
    id: 'reloj', titulo: 'El reloj de la torre', testimonio: true,
    resumen: 'Marca siempre las 6:66. La placa dice que es la hora de entrada del Archivo.',
    donde: 'Algo en la plaza no se mueve nunca.',
  },
  {
    id: 'panadera', titulo: 'Pan para un funeral', testimonio: true,
    resumen: 'Hornea para un entierro que siempre es mañana: a las 6:66, en la puerta del Archivo.',
    donde: 'Huele a pan recién hecho. Huele siempre.',
  },
  {
    id: 'dibujo', titulo: 'El dibujo del niño', testimonio: true,
    resumen: 'El grupo, a las 6:66, dos veces. Cuando las agujas van al revés, vuelve el de antes. Avisa una ronda antes.',
    donde: 'Alguien en la plaza dibuja sin parar.',
  },
  {
    id: 'registro', titulo: 'Registro de entradas',
    resumen: 'Treinta y un días con la misma fecha y la misma letra. La última firma es la vuestra.',
    donde: 'El libro del mostrador, en la recepción.',
  },
  {
    id: 'duplicado', titulo: 'Parte duplicado del agua',
    resumen: 'La compuerta de poniente mete el agua: CERRADA. La de levante la saca: ABIERTA.',
    donde: 'En el depósito, el original tiene una copia.',
  },
  {
    id: 'restitucion', titulo: 'Orden de restitución',
    resumen: '«Se restituirá al funcionario a su estado anterior. El material gastado no será repuesto.»',
    donde: 'Al otro lado del agua, en el depósito.',
  },
  {
    id: 'pauta', titulo: 'La pauta del reloj',
    resumen: 'Adelante, adelante, atrás. Cada tercera ronda se deshace para quien la ha trabajado.',
    donde: 'La antesala del reloj la repite.',
  },

  // La segunda zona. Lo de abajo se contesta con lo de arriba: estas son las respuestas.
  {
    id: 'varela', zona: 'clasificadora', titulo: 'El señor Varela', aLaVista: true,
    resumen: 'Levantó la mano al oír su nombre, y a la segunda orden ya era una maleta. Quien calla, pasa.',
    donde: 'En el control del andén nombran a alguien.',
  },
  {
    id: 'manana', zona: 'clasificadora', titulo: 'Una maleta con fecha de mañana', aLaVista: true,
    resumen: 'Una respira, otra practica un nombre y otra lleva la etiqueta de Fluxor. Esa no se abre: es de mañana.',
    donde: 'Detrás del almacén, algo se mueve sin que nadie lo empuje.',
  },
  {
    id: 'tazas', zona: 'clasificadora', titulo: 'Las dos tazas', aLaVista: true,
    resumen: 'Se golpea una y la otra contesta desde dentro de una maleta: la de quien está vivo, no la que lleva su nombre.',
    donde: 'Alguien sirve café y escucha las tazas.',
  },
  {
    id: 'familias', zona: 'clasificadora', titulo: 'Tres tarjetas de turno', aLaVista: true,
    resumen: 'Clasificados en 1987, tienda de 1994, turno «mañana». En el estado pone lo único que es verdad: pendiente.',
    donde: 'Las familias del campamento llevan la tarjeta colgada.',
  },
  {
    id: 'ritmo', zona: 'clasificadora', titulo: 'El ritmo del señor Varela',
    resumen: 'Tres golpes seguidos y uno suelto. El lector de PEC la dio por vacía y se la llevó por la cinta.',
    donde: 'Detrás de las paredes contesta alguien.',
  },
  {
    id: 'solicitud', zona: 'clasificadora', titulo: 'La solicitud de los Ibarra', aLaVista: true,
    resumen: 'Cuatro nombres. Los abuelos murieron esperando y pueden pasar. Los hijos nacieron esperando y no constan.',
    donde: 'En el campamento hay una casa a medio montar.',
  },
  {
    id: 'equipaje', zona: 'clasificadora', titulo: 'Equipaje acompañado', aLaVista: true,
    resumen: 'PEC deja facturar a los hijos sin coste. Pide quitar las pilas de los audífonos y cerrar bien la cremallera.',
    donde: 'En la calle de los muelles hay un bulto sin nadie al lado.',
  },
  {
    id: 'premium', zona: 'clasificadora', titulo: 'El permiso premium', aLaVista: true,
    resumen: 'Cuesta más monedas de las que existen. IVA no incluido. No lo ha pagado nadie.',
    donde: 'Lo anuncian por megafonía.',
  },
  {
    id: 'reclamar', zona: 'clasificadora', titulo: 'Pendiente de reclamar', aLaVista: true,
    resumen: 'El jefe de estación lleva cuarenta años con todo en orden. A su maleta solo le falta el sello.',
    donde: 'El jefe de estación no se aparta de una maleta.',
  },
  {
    id: 'norma', zona: 'clasificadora', titulo: 'Norma de consigna', aLaVista: true,
    resumen: 'Un objeto sin identificar se deposita. Una persona sin identificar obliga a presentarse a quien tenga la llave.',
    donde: 'Está impresa al lado de la consigna.',
  },
  {
    id: 'cartel', zona: 'clasificadora', titulo: 'Un 100 % menos de desaparecidos', aLaVista: true,
    resumen: '«Las personas halladas en el recinto computan como equipaje.» Lo dice el cartel de objetos perdidos.',
    donde: 'La oficina de objetos perdidos presume de algo.',
  },
];
export const pistasDe = (zona: IdZona): Pista[] => PISTAS.filter((p) => (p.zona ?? 'brumalta') === zona);

export const pistaPorId = (id: string): Pista | undefined => PISTAS.find((p) => p.id === id);
/** Cuántos testimonios tienen que coincidir para que el Archivo abra. */
export const TESTIMONIOS_NECESARIOS = 2;

/** Qué encuentro cierra Brumalta. */
export const CIERRE = { jefe: 'relojero' };
