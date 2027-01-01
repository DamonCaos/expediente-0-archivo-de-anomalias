import type { Estado } from '../combate/tipos';

export interface FichaEstado {
  /** Etiqueta junto a quien lo sufre. */
  sigla: string;
  color: number;
  /** Lo que se lee al sufrirlo: dice qué hace, para no tener que saberlo. */
  alPoner: (nombre: string, esAnomalia: boolean) => string;
  alQuitar: (nombre: string) => string;
  /** Se cuenta al cerrar cada ronda, y no en el turno de quien lo lleva. */
  porRondas?: true;
  /** No se cura: hay que esperar a que pase. */
  firme?: true;
  /** Si lo tiene, quien lo sufre no actúa ni responde: lo que se lee al llegarle el turno. */
  pierdeTurno?: (nombre: string) => string;
}

/**
 * Estados alterados. Duran los turnos que diga quien los pone y se van al
 * acabar el combate. Lo que hacen está en motor.ts; aquí, cómo se cuentan.
 */
export const ESTADOS: Record<Estado, FichaEstado> = {
  veneno: {
    sigla: 'VEN', color: 0x7a5f9e,
    alPoner: (n) => `${n} tiene tinta en la sangre: pierde vida cada turno.`,
    alQuitar: (n) => `${n} se limpia de tinta.`,
  },
  ceguera: {
    sigla: 'CEG', color: 0x4a5468,
    alPoner: (n) => `${n} no ve: la mitad de sus golpes fallarán.`,
    alQuitar: (n) => `${n} vuelve a ver.`,
  },
  mudez: {
    sigla: 'MUD', color: 0x9e4a4a,
    // No calla lo mismo: a un agente, las magias; a una anomalía, todo lo suyo.
    alPoner: (n, esAnomalia) => `${n} se queda sin voz: ${esAnomalia ? 'solo sabrá atacar' : 'nada de magias, pero sus habilidades siguen'}.`,
    alQuitar: (n) => `${n} recupera la voz.`,
  },
  tramite: {
    sigla: 'TRÁ', color: 0x8a6d32,
    alPoner: (n) => `${n} queda en trámite: perderá su turno.`,
    alQuitar: (n) => `El trámite de ${n} se resuelve.`,
    pierdeTurno: (n) => `${n} espera su número. El trámite se lleva el turno.`,
  },
  detenido: {
    sigla: 'DET', color: 0x4f7f8c,
    alPoner: (n) => `Se para el tiempo de ${n}.`,
    alQuitar: (n) => `El tiempo vuelve a correr para ${n}.`,
    pierdeTurno: (n) => `Por ${n} no pasa el tiempo: se queda sin turno.`,
  },
  hinchazon: {
    sigla: 'HIN', color: 0x8a7a4a, porRondas: true,
    alPoner: (n) => `${n} se hincha: los golpes le entran menos hasta que acabe la próxima ronda.`,
    alQuitar: (n) => `${n} se desinfla.`,
  },
  borroso: {
    sigla: 'BOR', color: 0x3f5a78, porRondas: true,
    alPoner: (n) => `Será más difícil acertarle a ${n} en toda la ronda. Las magias le dan igual que siempre.`,
    alQuitar: (n) => `${n} vuelve a tener bordes.`,
  },
  prisa: {
    sigla: 'VEL', color: 0xa8683a, porRondas: true,
    alPoner: (n) => `${n} va con prisa: la próxima ronda actúa antes.`,
    alQuitar: (n) => `A ${n} se le pasa la prisa.`,
  },
  archivado: {
    sigla: 'ARC', color: 0x6b5334, porRondas: true, firme: true,
    alPoner: (n) => `${n} queda en archivo: no estará en toda la próxima ronda.`,
    alQuitar: (n) => `${n} sale de la maleta.`,
    pierdeTurno: (n) => `${n} está en archivo. Se oye su nombre, bajito, dentro de una maleta.`,
  },
};

/** La etiqueta en la muñeca de quien ha contestado: una más, y al archivo. De papel claro y con su forma: no hace falta distinguir el color. */
export const ETIQUETA = { sigla: 'ETI', color: 0xe8dcc0, papel: true } as const;

/** El billete picado, que se ve mientras dure: picarlo otra vez duele. */
export const BILLETE_PICADO = { sigla: 'PIC', color: 0xb0562e };

export const LISTA_ESTADOS = Object.keys(ESTADOS) as Estado[];
