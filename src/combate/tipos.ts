/**
 * Vocabulario del combate. Solo tipos: lo comparten el motor, los datos
 * (src/datos) y la escena, y no importa nada.
 */

export interface Estadisticas {
  pvMax: number;
  pmMax: number;
  corduraMax: number;
  fuerza: number;
  defensa: number;
  agilidad: number;
  inteligencia: number;
  carisma: number;
}

/** Quien pelea: un personaje del grupo o una anomalía concreta. */
export interface Combatiente extends Estadisticas {
  /** Único dentro del combate: con dos archiveros, 'archivero' y 'archivero-2'. */
  id: string;
  /** De qué ficha sale: id de personaje o de especie de anomalía. */
  especie: string;
  nombre: string;
  esAnomalia: boolean;
  pv: number;
  pm: number;
  cordura: number;
  /** Estado locura: puede perder el turno; se cura restaurando cordura. */
  locura: boolean;
  /** Claves de las habilidades y magias que sabe usar. */
  acciones: string[];
  /** Lo que da al ser eliminado o contenido (solo anomalías). */
  experiencia: number;
  dinero: number;
}

// ---------- Acciones ----------

/**
 * Lo que una acción le hace a su objetivo. Una acción es una lista de
 * efectos en orden; un efecto nuevo se añade aquí y en EFECTOS (motor.ts),
 * y el compilador avisa si falta uno de los dos.
 */
export type Efecto =
  /** Fuerza × potencia − defensa. */
  | { tipo: 'dano-fisico'; potencia: number }
  /** Inteligencia × potencia − media defensa. */
  | { tipo: 'dano-magico'; potencia: number }
  | { tipo: 'curar-pv'; base: number; porInteligencia?: number }
  /** También cura la locura. */
  | { tipo: 'curar-cordura'; base: number }
  /** A cero de cordura, locura. */
  | { tipo: 'quitar-cordura'; base: number; azar: number; texto: string }
  | { tipo: 'bajar-defensa'; cantidad: number }
  /** Enseña la ficha de la anomalía y el Protocolo. */
  | { tipo: 'leer-expediente' };

export interface Accion {
  clave: string;
  nombre: string;
  tipo: 'atacar' | 'habilidad' | 'magia';
  costePm: number;
  objetivo: 'enemigo' | 'aliado';
  descripcion: string;
  efectos: Efecto[];
  /** Contención que carga al cumplir; sin ella, la del Protocolo. */
  carga?: number;
}

export interface Objeto {
  id: string;
  nombre: string;
  precio: number;
  descripcion: string;
  efectos: Efecto[];
}

export interface ObjetoInventario {
  id: string;
  nombre: string;
  cantidad: number;
}

export type TipoOrden = Accion['tipo'] | 'objeto' | 'huir' | 'contener';

export interface Orden {
  actorId: string;
  tipo: TipoOrden;
  /** Clave de la acción concreta: 'atacar', 'umbra', 'pocion'… */
  clave: string;
  objetivoId?: string;
}

// ---------- Fichas ----------

export interface Personaje {
  id: string;
  nombre: string;
  /** Estadísticas a nivel 1. */
  base: Estadisticas;
  /** Lo que sube por nivel. */
  crecimiento: Estadisticas;
  acciones: string[];
}

/** Ficha de un tipo de anomalía: de una salen todas las que haga falta. */
export interface Especie {
  id: string;
  nombre: string;
  base: Estadisticas;
  experiencia: number;
  dinero: number;
  /** Clave de su dibujo en src/arte/anomalias.ts. */
  dibujo: string;
  /** Con qué probabilidad usa cada acción; el resto de las veces, ataca. */
  conducta: { clave: string; probabilidad: number }[];
}

/** Lo que ganan las anomalías en fuerza y pierde en cordura quien rompe. */
export interface Castigo { fuerza: number; cordura: number }

export interface Protocolo {
  id: string;
  nombre: string;
  /** Una línea que enseña a cumplirlo, al empezar el combate. */
  consejo: string;
  /** ¿Esta orden rompería la regla, tal como está el combate? */
  rompe: (orden: Orden, estado: EstadoMotor) => boolean;
  /** Contención que carga cada orden que cumple. */
  carga: number;
  /** Rupturas que solo avisan antes de castigar. */
  avisos: number;
  castigo: Castigo;
  textoAviso: (nombre: string) => string;
  textoCastigo: (nombre: string, castigo: Castigo) => string;
}

export interface Encuentro {
  id: string;
  /** Lo que se lee en el mapa: «Combatir: …». */
  nombre: string;
  presentacion: string;
  /** Ids de especie, uno por anomalía; se pueden repetir. */
  anomalias: string[];
  /** Id del Protocolo que rige el combate. */
  protocolo: string;
  /** Nivel para el que está pensado: por encima, la experiencia baja. */
  nivelZona: number;
}

// ---------- Estado ----------

export type ResultadoCombate = 'en-curso' | 'eliminado' | 'contenido' | 'huida' | 'derrota';

export interface EstadoMotor {
  grupo: Combatiente[];
  enemigos: Combatiente[];
  objetos: ObjetoInventario[];
  protocolo: Protocolo;
  /** 0-100. Al llegar a 100 se puede elegir Contener. */
  contencion: number;
  rupturas: number;
  /** Última orden de cada personaje, para las reglas que miran atrás. */
  ultimaOrden: Record<string, Orden>;
  ronda: number;
  resultado: ResultadoCombate;
  experienciaGanada: number;
}
