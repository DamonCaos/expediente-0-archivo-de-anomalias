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

/** De qué está hecho un golpe. Qué teme cada anomalía, en su ficha. */
export type Elemento = 'plomo' | 'lacre' | 'fuego' | 'tinta' | 'umbra';

/**
 * Estados alterados, por turnos de quien los sufre:
 * - veneno: pierde vida al acabar su turno, sin llegar a caer.
 * - ceguera: la mitad de sus golpes físicos fallan.
 * - mudez: ni magias ni, si es una anomalía, lo suyo: solo ataca.
 * - tramite: pierde el turno. A cada cual, una vez por combate.
 * - detenido: pierde el turno, sin límite: lo limita quien lo pone.
 *
 * Y tres que son ventajas, y se cuentan por rondas enteras:
 * - hinchazon: más defensa.
 * - borroso: parte de los golpes físicos no le aciertan.
 * - prisa: más agilidad.
 */
export type Estado = 'veneno' | 'ceguera' | 'mudez' | 'tramite' | 'detenido' | 'hinchazon' | 'borroso' | 'prisa' | 'archivado';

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
  /** Sellada con Contener: sigue ahí, pero ya no pelea. */
  sellada: boolean;
  /** Hasta su próximo turno recibe la mitad de daño. */
  defendiendo: boolean;
  /** Turnos que le quedan de cada estado. */
  estados: Partial<Record<Estado, number>>;
  /**
   * Ya se le puso en trámite: no vuelve a colar. En un agente es, además, el
   * billete picado, que le dura aunque ya haya perdido el turno.
   */
  tramitado: boolean;
  /** Por cuánto se multiplica lo que recibe de cada elemento; sin él, 1. */
  afinidad: Partial<Record<Elemento, number>>;
  /** Por cuánto multiplica lo que hace con cada elemento; sin él, 1. */
  refuerza: Partial<Record<Elemento, number>>;
  /** De qué son los golpes con su arma, si son de algo. */
  arma?: Elemento;
  /** Estados que no le hacen nada. */
  inmune: Estado[];
  /** Claves de las habilidades y magias que sabe usar. */
  acciones: string[];
  /** Lo que da al vencerla (solo anomalías). */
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
  /** Fuerza × potencia − defensa. Con `sinMatar`, deja como poco 1 PV. */
  | { tipo: 'dano-fisico'; potencia: number; elemento?: Elemento | 'arma'; sinMatar?: true }
  /** Inteligencia × potencia − media defensa. */
  | { tipo: 'dano-magico'; potencia: number; elemento?: Elemento }
  | { tipo: 'curar-pv'; base: number; porInteligencia?: number }
  /** Levanta a quien ha caído, con esa parte de sus PV. Lo que lo lleva solo se da a un caído. */
  | { tipo: 'reanimar'; parte: number }
  /** También cura la locura. */
  | { tipo: 'curar-cordura'; base: number }
  /** A cero de cordura, locura. */
  | { tipo: 'quitar-cordura'; base: number; azar: number; texto: string }
  | { tipo: 'bajar-defensa'; cantidad: number }
  | { tipo: 'defenderse' }
  | { tipo: 'poner-estado'; estado: Estado; turnos: number }
  /** Deja en trámite y con el billete picado. A quien ya lo tenga, daño físico de esa potencia, y se lo quita. */
  | { tipo: 'picar-billete'; potencia: number }
  | { tipo: 'quitar-estados' }
  /** Lo paga quien la usa; a cero, locura. */
  | { tipo: 'pagar-cordura'; cantidad: number }
  /** El siguiente golpe de una anomalía a uno solo del grupo le vuelve a ella. */
  | { tipo: 'devolver' }
  /** Enseña la ficha de la anomalía, qué teme y el Protocolo. */
  | { tipo: 'leer-expediente' };

/** A quién va: uno a elegir, un bando entero o quien la usa. */
export type Alcance = 'enemigo' | 'aliado' | 'enemigos' | 'grupo' | 'uno-mismo';

export interface Accion {
  clave: string;
  nombre: string;
  tipo: 'atacar' | 'defender' | 'habilidad' | 'magia';
  costePm: number;
  objetivo: Alcance;
  descripcion: string;
  /** Lo mismo en dos o tres palabras, para la celda del menú. */
  breve: string;
  efectos: Efecto[];
  /** Contención que carga al cumplir; sin ella, la del Protocolo. */
  carga?: number;
  /** Se oye en toda la sala: le importa a algún Protocolo. */
  ruido?: true;
  /** Lo que se le ve hacer justo antes: se lee antes que la acción. */
  anticipo?: (quien: string, aQuien: string) => string;
}

/** Dónde se puede gastar un objeto. Lo que es del caso (llaves, papeles) no se gasta ni se vende. */
export type Uso = 'ambos' | 'mapa' | 'combate' | 'caso';

export interface Objeto {
  id: string;
  nombre: string;
  precio: number;
  descripcion: string;
  uso: Uso;
  efectos: Efecto[];
}

export interface ObjetoInventario {
  id: string;
  nombre: string;
  cantidad: number;
}

/** Lo que un jefe contenido hace por el grupo, una vez por combate. */
export interface Invocacion {
  id: string;
  /** Especie del jefe: hace falta tener su expediente. */
  especie: string;
  nombre: string;
  /** Lo mismo en dos o tres palabras, para la celda del menú. */
  breve: string;
  descripcion: string;
  /** Lo que se lee cuando acude. */
  texto: string;
  objetivo: Alcance;
  efectos: Efecto[];
  /** Esa ronda la megafonía se queda a medias: ni la llamada ni las etiquetas cuentan. */
  congela?: true;
}

export type TipoOrden = Accion['tipo'] | 'objeto' | 'huir' | 'contener' | 'invocar';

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
  /**
   * Su retrato, si lo hay: ruta dentro de public/. Sin él se usa su dibujo
   * del mapa. Para ponerlo basta con dejar el fichero y escribir aquí dónde.
   */
  retrato?: string;
  /** Estadísticas a nivel 1. */
  base: Estadisticas;
  /** Lo que sube por nivel. */
  crecimiento: Estadisticas;
  /** Lo que sabe desde el principio. */
  acciones: string[];
  /** Lo que aprende al llegar a cada nivel, en orden. */
  aprende: { nivel: number; accion: string }[];
}

/** Cuánto papeleo exige (docs/diseno.md §2). */
export type Clase = 'Archivable' | 'Sellada' | 'Sin expediente';

/** Lo que se le nota mirando, sin que haya ficha que leer. */
export interface Observacion {
  texto: string;
  /** Elementos que se descubren con ello. */
  revela?: Elemento[];
}

/** Ficha de un tipo de anomalía: de una salen todas las que haga falta. */
export interface Especie {
  id: string;
  nombre: string;
  /** Número de catálogo, si el Archivo se lo ha puesto: «001». */
  numero?: string;
  /** Lo que pone en su carpeta, si no es su nombre: así se llama a quien acude. */
  expediente?: string;
  clase: Clase;
  base: Estadisticas;
  experiencia: number;
  dinero: number;
  /** Elementos que teme (más de 1) o resiste (menos de 1). */
  afinidad: Partial<Record<Elemento, number>>;
  /** Clave de su figura en src/arte/figuras.ts. */
  dibujo: string;
  /** Con qué probabilidad usa cada acción; el resto de las veces, ataca. */
  conducta: { clave: string; probabilidad: number }[];
  /** Lo que se puede encontrar si se elimina; al contenerla se queda con ella. */
  botin: { piezas: string[]; probabilidadPieza: number; objeto: string; probabilidadObjeto: number };
  /**
   * Al acabar cada tantas rondas, el grupo vuelve a como estaba al
   * empezarla. Lo gastado y lo que se le haya hecho a ella, no.
   */
  rebobina?: { cada: number; texto: string };
  /** Al cerrar una ronda en la que nadie le ha hecho daño, tiene ese estado en la siguiente. */
  sinTocar?: { estado: Estado; texto: string };
  /**
   * Lleva un reloj de arena: cae un poco al cerrar cada ronda y, cada tantas,
   * se da la vuelta, recupera esa parte de su vida y va con prisa la
   * siguiente. Cuenta rondas, no segundos: pararse a pensar no la mueve.
   */
  arena?: { cada: number; cura: number; texto: string };
  /**
   * Con esto, Inspeccionar no lee una ficha entera: da una de estas cada
   * vez, en orden, y nunca dice la regla.
   */
  observaciones?: Observacion[];
  /** Lo que el grupo aprende al reunir expedientes suyos, conteniéndola. */
  poderes: { expedientes: number; personaje: string; accion: string }[];
}

/** Lo que ganan las anomalías en fuerza y pierde en cordura quien rompe. */
export interface Castigo { fuerza: number; cordura: number }

export interface Protocolo {
  id: string;
  nombre: string;
  /** El que cabe en una celda del Archivo, si el entero no cabe. */
  corto?: string;
  /** La regla en una frase corta, para el Archivo. */
  resumen: string;
  /** Una línea que enseña a cumplirlo, al empezar el combate. */
  consejo: string;
  /** Lo que se nota al romperlo sin conocerlo: da a entender la regla. */
  pista: (nombre: string) => string;
  /** Clave que lo identifica en la partida (nota del mapa o descubierto en combate). */
  claveId: string;
  /** ¿Esta orden rompería la regla, tal como está el combate? */
  rompe: (orden: Orden, estado: EstadoMotor) => boolean;
  /** Contención que carga cada orden que cumple. */
  carga: number;
  /**
   * Cada ronda nombra a alguien y le pide algo (llamada.ts). Hacerlo no
   * enfurece a nadie: vacía la Contención y pone una etiqueta al que ha
   * contestado; con ella puesta, le archiva la ronda siguiente entera.
   */
  anuncia?: true;
  /** Rupturas que solo avisan antes de castigar. */
  avisos: number;
  castigo: Castigo;
  textoAviso: (nombre: string) => string;
  textoCastigo: (nombre: string) => string;
}

export interface Encuentro {
  id: string;
  /** Lo que se lee en el mapa, si está a la vista: «Combatir: …». */
  nombre: string;
  presentacion: string;
  /** Ids de especie, uno por anomalía; se pueden repetir. */
  anomalias: string[];
  /** Id del Protocolo que rige el combate. */
  protocolo: string;
  /** Nivel para el que está pensado: por encima, la experiencia baja. */
  nivelZona: number;
  /** Si hay un jefe contenido, puede acudir desde la primera ronda: para probarlo sin prisa. */
  invocacionLlena?: true;
  /** Está a la vista en su sitio, se gana una sola vez y no vuelve. Los demás salen andando (tumores.ts). */
  unico?: true;
}

// ---------- Estado ----------

/** Lo que pide la megafonía: que esa persona haga eso, y contra quién. */
export interface Llamada {
  agente: string;
  tipo: TipoOrden;
  clave: string;
  objetivoId: string;
  ronda: number;
}

export type ResultadoCombate = 'en-curso' | 'victoria' | 'huida' | 'derrota';

export interface EstadoMotor {
  grupo: Combatiente[];
  enemigos: Combatiente[];
  objetos: ObjetoInventario[];
  protocolo: Protocolo;
  /** Mientras no se conozca, ni el menú avisa ni se dice su nombre. */
  protocoloConocido: boolean;
  /**
   * ¿Se conocía ya al dar las órdenes de esta ronda? Lo que se ordenó sin
   * saberla no trae represalia, aunque se descubra a mitad.
   */
  reglaSabida: boolean;
  /** Elementos ya probados o leídos de cada especie: solo de esos se avisa. */
  probados: Record<string, Elemento[]>;
  /** Cuántas observaciones se han sacado ya de cada especie. */
  observadas: Record<string, number>;
  /** Copia del grupo al empezar la ronda: a esto vuelve si la ronda se deshace. */
  inicioRonda: Combatiente[];
  /** Quienes han recibido daño en esta ronda. */
  tocadas: string[];
  /** 0-100. Al llegar a 100 se puede sellar a una anomalía debilitada. */
  contencion: number;
  /** Ids de las invocaciones que tiene el grupo. Sin ninguna, no hay barra. */
  invocaciones: string[];
  /** 0-100. Sube al cumplir el Protocolo y al recibir golpes; nunca al darlos. */
  invocacion: number;
  /** La que ya ha acudido: solo una por combate. */
  invocada: string | null;
  rupturas: number;
  /** La llamada de esta ronda, si el Protocolo anuncia. */
  llamada: Llamada | null;
  /** A quién le ha brotado una etiqueta en la muñeca. Cada cual la suya. */
  etiquetados: string[];
  /** El tiempo está parado: la llamada y las etiquetas se quedan como están. */
  congelada: boolean;
  /** Quien firmó por una maleta, hasta que la megafonía le nombre. */
  responsable: string | null;
  /** El siguiente golpe directo a uno solo del grupo vuelve a quien lo da. */
  devolucion: boolean;
  /** Última orden de cada personaje y su ronda, para las reglas que miran atrás. */
  ultimaOrden: Record<string, Orden & { ronda: number }>;
  ronda: number;
  resultado: ResultadoCombate;
  experienciaGanada: number;
}
