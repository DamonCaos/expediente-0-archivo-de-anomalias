/**
 * Lo que se averigua del caso de Brumalta. No confundir con las notas de
 * Protocolo (CLAVES de brumalta.ts), que dicen cómo pelear con cada
 * anomalía: esto dice qué pasa en el pueblo.
 */
export interface Pista {
  id: string;
  titulo: string;
  /** Lo que se relee en Grupo › Archivo. */
  resumen: string;
  /** Dónde buscarla, mientras falta. */
  donde: string;
  /** Vale como testimonio para abrir el Archivo. */
  testimonio?: true;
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
];

export const pistaPorId = (id: string): Pista | undefined => PISTAS.find((p) => p.id === id);
/** Cuántos testimonios tienen que coincidir para que el Archivo abra. */
export const TESTIMONIOS_NECESARIOS = 2;

/** El capítulo 1: qué encuentro lo cierra. */
export const CAPITULO = { jefe: 'relojero' };
