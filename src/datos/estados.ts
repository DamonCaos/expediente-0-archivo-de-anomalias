import type { Estado } from '../combate/tipos';

export interface FichaEstado {
  /** Etiqueta junto a quien lo sufre. */
  sigla: string;
  color: number;
  /** Lo que se lee al sufrirlo: dice qué hace, para no tener que saberlo. */
  alPoner: (nombre: string, esAnomalia: boolean) => string;
  alQuitar: (nombre: string) => string;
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
};

export const LISTA_ESTADOS = Object.keys(ESTADOS) as Estado[];
