/** Tipos del combate. Lógica pura: este módulo no importa Phaser. */

export interface Combatiente {
  id: string;
  nombre: string;
  pv: number;
  pvMax: number;
  ataque: number;
  defensa: number;
  velocidad: number;
  esAnomalia: boolean;
}

export type TipoAccion = 'atacar' | 'habilidad' | 'objeto' | 'huir';

export interface Accion {
  actorId: string;
  tipo: TipoAccion;
  objetivoId?: string;
  /** Nombre de la habilidad u objeto, si aplica. */
  nombre?: string;
}

/** Regla de protocolo de una anomalía. `cumple` decide si una acción la respeta. */
export interface Protocolo {
  id: string;
  descripcion: string;
  cumple: (accion: Accion, historial: Accion[]) => boolean;
}

export interface EstadoCombate {
  combatientes: Combatiente[];
  /** 0-100. Al llegar a 100, Vera puede ejecutar Contención total. */
  contencion: number;
  /** Veces que el grupo ha roto el protocolo en este combate. */
  rupturas: number;
  historial: Accion[];
  registro: string[];
}
