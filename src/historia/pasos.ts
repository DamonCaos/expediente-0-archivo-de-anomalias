/**
 * Con lo que se escribe la historia de cualquier zona: qué es un suceso, qué
 * hace la escena al acabar de leerlo y los cuatro gestos que más se repiten.
 */
import type { Frase } from '../datos/guion';
import type { NombreTelon } from '../arte/telones';
import type { Casilla, IdMapa, IdZona } from '../mapa/tipos';
import { recoger, type Partida } from '../progreso/progreso';
import type { Desenlace } from './tipos';

/** Dibujos que acompañan a lo que se lee. */
export type Lamina = 'billete-1' | 'billete-2' | 'dibujo';

/** Una respuesta posible a lo que pregunta un suceso. */
export interface Opcion {
  texto: string;
  detalle?: string;
  /** Apagada se lee, pero no se elige. */
  activo?: boolean;
  /** Lo que hace Escape: dejarlo para luego. */
  cancela?: true;
  /** Lo que pasa al elegirla; sin nada, solo se cierra. */
  hacer?: () => Suceso;
}

/** Lo que hace la escena cuando se termina de leer. */
export type Despues =
  /** La partida ya está en otro sitio: hay que cambiar de mapa. */
  | { tipo: 'viaje' }
  /** Alguien se mete en medio, sin que nadie vaya a buscarle: como tocar esa cosa. */
  | { tipo: 'interviene'; cosa: string }
  | { tipo: 'combate'; encuentro: string }
  | { tipo: 'tienda' } | { tipo: 'posada' }
  /** El tren pasa por un túnel. */
  | { tipo: 'apagon' }
  /** El tren frena en seco y se queda en luz de aviso. Después, lo que siga. */
  | { tipo: 'paron'; sigue: Suceso }
  /** Nadie dice nada durante un rato. Después, lo que siga. */
  | { tipo: 'silencio'; milisegundos: number; mira: Casilla; sigue: Suceso }
  /** Hay que elegir. Con telón, lo que se ve detrás. `sinVuelta`: se empieza en la que lo deja, que una E de más no decida. */
  | { tipo: 'pregunta'; titulo: string; texto: string; opciones: Opcion[]; telon?: NombreTelon; sinVuelta?: true }
  /** El agua acaba de cambiar de nivel. */
  | { tipo: 'agua' }
  /** El reloj de pie espera cuerda. */
  | { tipo: 'cuerda' }
  /** Delante de la puerta del Relojero. */
  | { tipo: 'umbral' }
  /** ¿Subir al tren, y dejar Brumalta? */
  | { tipo: 'subir' }
  /** Leer el expediente de una zona: la que se juega o, desde el vagón, una cerrada. */
  | { tipo: 'expediente'; zona: IdZona };

/** Lo que cabe en una caja: a nombre del suceso o, en una conversación, de quien lo dice. */
export type Linea = string | Frase;

export interface Suceso {
  partida: Partida;
  nombre: string;
  lineas: Linea[];
  lamina?: Lamina;
  /** Cómo queda la partida al acabar de leer, si es entonces cuando cuenta: recargar a medias lo repite. */
  alLeer?: Partida;
  despues?: Despues;
}

/** `azar`: un número de 0 a 1 cada vez que se pide, para lo que se decide en el momento de tocarlo. */
export type Contexto = { partida: Partida; enAgua: boolean; azar: () => number };
export type Hacer = (c: Contexto) => Omit<Suceso, 'nombre'> & { nombre?: string };

export const conMarca = (p: Partida, marca: string): Partida =>
  (p.marcas.includes(marca) ? p : { ...p, marcas: [...p.marcas, marca] });
export const sinMarca = (p: Partida, marca: string): Partida => ({ ...p, marcas: p.marcas.filter((m) => m !== marca) });
export const conPista = (p: Partida, pista: string): Partida =>
  (p.pistas.includes(pista) ? p : { ...p, pistas: [...p.pistas, pista] });
export const en = (p: Partida, mapa: IdMapa, posicion: Casilla): Partida => ({ ...p, mapa, posicion: { ...posicion } });

export const viajar = (mapa: IdMapa, casilla: Casilla, lineas: Linea[] = []): Hacer => ({ partida }) =>
  ({ partida: en(partida, mapa, casilla), lineas, despues: { tipo: 'viaje' } });

export const decir = (lineas: Linea[]): Hacer => ({ partida }) => ({ partida, lineas });
const APUNTADO = 'Apuntado en Grupo › El caso.';
/** Lo que se lee y, la primera vez, queda apuntado en el caso. */
export const apuntar = (pista: string, lineas: Linea[]): Hacer => ({ partida }) => ({
  partida: conPista(partida, pista), lineas: partida.pistas.includes(pista) ? lineas : [...lineas, APUNTADO],
});
/** Lo que se lee y, la primera vez, lo que diga el trío detrás. Sin frases no se apunta: cuando las haya, saldrán. */
export const conReaccion = (partida: Partida, id: string, lineas: Linea[], frases: Frase[] = []): { partida: Partida; lineas: Linea[] } =>
  (!frases.length || partida.marcas.includes(`dicho-${id}`) ? { partida, lineas }
    : { partida: conMarca(partida, `dicho-${id}`), lineas: [...lineas, ...frases] });
/** Una cosa antes de resolver la zona y otra después. */
export const segun = (antes: Hacer, despues: (fin: Desenlace) => Linea[]): Hacer => (c) =>
  (c.partida.desenlace ? { partida: c.partida, lineas: despues(c.partida.desenlace) } : antes(c));
export const dejarlo = (texto = 'Dejarlo'): Opcion => ({ texto, cancela: true });

/** Un armario o una caja: se vacía una vez. */
export const guardar = (marca: string, lineas: string[], vacio: string[], objetos: string[], monedas = 0): Hacer => ({ partida }) =>
  (partida.marcas.includes(marca) ? { partida, lineas: vacio }
    : { partida: conMarca(recoger(partida, objetos, monedas), marca), lineas });
