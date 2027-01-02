/**
 * Los tumores de cada zona: qué sale andando, dónde y cada cuánto. Aquí se
 * ajusta todo lo de los encuentros al azar; cómo se cuenta lo andado está en
 * src/mapa/tumores.ts, y cada combate, en encuentros.ts.
 *
 * Un mapa que no esté en TUMORES no tiene encuentros al azar. Frecuencia,
 * pesos y nombres son provisionales: se miden con `npm run simular`.
 */
import type { IdMapa } from '../mapa/tipos';

/** Un rectángulo de casillas, de la primera a la última, las dos incluidas. */
export interface Tramo { x: [number, number]; y: [number, number] }

export interface Formacion {
  /** Id de encuentros.ts. */
  encuentro: string;
  /** Cuántas papeletas lleva en el sorteo de su sector. */
  peso: number;
  /** No sale hasta que el grupo tiene este nivel de media. */
  desde?: number;
  /** Deja de salir cuando el grupo llega a este nivel de media. */
  antesDe?: number;
}

export interface Sector {
  nombre: string;
  tramo: Tramo;
  /** Lo que cuenta cada casilla andada: con 2, salen el doble de seguidos; con 0,5, la mitad. */
  actividad: number;
  formaciones: Formacion[];
}

export interface ZonaTumores {
  /** Casillas efectivas de un encuentro al siguiente: se sortea entre estas dos. */
  cada: [number, number];
  /** Lo mínimo que falta al aparecer en el mapa: recién llegado, no salta nada. */
  alLlegar: number;
  /** Lo que se añade tras huir: lo justo para no encadenar dos, sin esconder el siguiente. */
  trasHuir: number;
  /** Donde no cuenta nada, esté en el sector que esté. */
  tranquilo: Tramo[];
  /** Vale el primero que tenga la casilla; fuera de todos, no cuenta. */
  sectores: Sector[];
}

/** Lo de siempre por el pueblo: en cada sitio se reparte lo que deja la criatura de allí. */
const DE_SIEMPRE: Formacion[] = [
  // Los sueltos acaban antes de que un jefe contenido pueda acudir: al
  // nivel con el que se sale de la antesala ya vienen acompañados.
  { encuentro: 'campanario', peso: 1, antesDe: 3 },
  { encuentro: 'entierro', peso: 1, antesDe: 3 },
  { encuentro: 'cortejo', peso: 2, desde: 2 },
];

export const TUMORES: Partial<Record<IdMapa, ZonaTumores>> = {
  brumalta: {
    cada: [8, 16],
    alLlegar: 8,
    trasHuir: 4,
    tranquilo: [
      // La estación y la calle que sube de ella: se llega y se vuelve al tren sin sustos.
      { x: [1, 18], y: [17, 24] },
      // Delante del Archivo, hasta esa calle.
      { x: [17, 25], y: [14, 17] },
    ],
    sectores: [
      {
        // «Dos sujetos. No mires directamente»: aquí siempre vienen de dos en dos.
        nombre: 'Callejón oeste', tramo: { x: [1, 7], y: [8, 15] }, actividad: 1,
        formaciones: [
          // La panadería queda al lado. El esqueleto con el muerto, a nivel 1,
          // tumbaba a uno de cada diez que no mirasen la regla.
          { encuentro: 'hornada', peso: 2 },
          { encuentro: 'callejon-entierro', peso: 2 },
          { encuentro: 'callejon-campanario', peso: 2, desde: 2 },
        ],
      },
      {
        // «Norma vigente también en la calle sur»: silencio. No hace falta venir;
        // es donde más salen, para quien quiera subir de nivel.
        nombre: 'Calle sur', tramo: { x: [19, 38], y: [18, 24] }, actividad: 1.2,
        formaciones: [
          // De uno en uno hasta el nivel 2: con el doble de encuentros, dos a
          // la vez y sin poder hacer ruido tumbaban a quien acaba de llegar.
          { encuentro: 'sur-campanario', peso: 3, antesDe: 2 },
          { encuentro: 'sur-muerto', peso: 2, antesDe: 2 },
          { encuentro: 'sur-cortejo', peso: 3, desde: 2 },
          { encuentro: 'sur-entierro', peso: 2, desde: 2 },
          // Con El borrón de por medio, a nivel 3 y sin curarse caía uno de cada nueve.
          { encuentro: 'calle-sur', peso: 2, desde: 4 },
        ],
      },
      // La plaza y las calles de arriba: todo cuenta igual, y cada sitio tiene lo suyo.
      {
        nombre: 'La panadería', tramo: { x: [8, 16], y: [5, 11] }, actividad: 0.65,
        formaciones: [{ encuentro: 'hornada', peso: 4 }, ...DE_SIEMPRE],
      },
      {
        nombre: 'La calle de la estación', tramo: { x: [8, 18], y: [12, 17] }, actividad: 0.65,
        formaciones: [
          { encuentro: 'sin-billete', peso: 4, antesDe: 2 },
          { encuentro: 'doble-control', peso: 4, desde: 2 },
          ...DE_SIEMPRE,
        ],
      },
      {
        nombre: 'La plaza', tramo: { x: [17, 26], y: [10, 13] }, actividad: 0.65,
        formaciones: [{ encuentro: 'borrado', peso: 4 }, ...DE_SIEMPRE],
      },
      // Justo al pie de la torre casi no da tiempo a que salga nada: por eso
      // llega hasta la calle que baja de la posada.
      {
        nombre: 'La torre y la calle de la posada', tramo: { x: [17, 30], y: [6, 13] }, actividad: 0.65,
        formaciones: [
          { encuentro: 'arena', peso: 4, antesDe: 3 },
          { encuentro: 'arena-acompanada', peso: 4, desde: 3 },
          ...DE_SIEMPRE,
        ],
      },
      {
        nombre: 'Las calles de arriba', tramo: { x: [1, 38], y: [1, 17] }, actividad: 0.65,
        formaciones: [...DE_SIEMPRE, { encuentro: 'repique', peso: 1, desde: 2 }],
      },
    ],
  },
  puesto: {
    cada: [10, 18],
    alLlegar: 10,
    trasHuir: 4,
    tranquilo: [
      // El andén y el control, hasta donde se queda el jefe de estación.
      { x: [1, 36], y: [19, 22] },
      { x: [16, 22], y: [13, 18] },
      // El café y su terraza.
      { x: [26, 36], y: [12, 14] },
      // Al pie de las escaleras, y hasta la puerta de las maletas.
      { x: [15, 25], y: [6, 9] },
    ],
    sectores: [
      {
        nombre: 'Las tiendas de la cola', tramo: { x: [1, 15], y: [12, 18] }, actividad: 0.8,
        formaciones: [{ encuentro: 'tickets', peso: 3 }, { encuentro: 'cola', peso: 2 }, { encuentro: 'cola-con-tickets', peso: 2, desde: 5 }],
      },
      {
        nombre: 'Los almacenes', tramo: { x: [1, 36], y: [5, 11] }, actividad: 1,
        formaciones: [{ encuentro: 'maleta-suelta', peso: 4 }, { encuentro: 'cola', peso: 2 }, { encuentro: 'tickets', peso: 1 }],
      },
      {
        nombre: 'El patio', tramo: { x: [16, 36], y: [15, 18] }, actividad: 0.8,
        formaciones: [{ encuentro: 'maleta-suelta', peso: 2 }, { encuentro: 'tickets', peso: 2 }, { encuentro: 'cola-con-tickets', peso: 2, desde: 5 }],
      },
    ],
  },
  // En las salas del laberinto, una pelea en cada una y solo mientras no se
  // haya abierto el paso: `tumoresEn`, en src/historia/laberinto.ts.
  'sector-recepcion': {
    cada: [14, 20], alLlegar: 12, trasHuir: 6,
    // Al pie de las escaleras.
    tranquilo: [{ x: [1, 4], y: [4, 11] }],
    sectores: [{
      nombre: 'Las mesas de clasificar', tramo: { x: [5, 19], y: [3, 10] }, actividad: 1,
      formaciones: [{ encuentro: 'tickets', peso: 3 }, { encuentro: 'cola', peso: 2 }, { encuentro: 'cola-con-tickets', peso: 2, desde: 5 }],
    }],
  },
  'sector-cintas': {
    cada: [14, 20], alLlegar: 12, trasHuir: 6,
    // La entrada, entre las dos cintas.
    tranquilo: [{ x: [9, 15], y: [7, 10] }],
    sectores: [{
      nombre: 'Entre cinta y cinta', tramo: { x: [1, 16], y: [4, 6] }, actividad: 0.7,
      formaciones: [{ encuentro: 'maleta-suelta', peso: 4 }, { encuentro: 'tickets', peso: 1 }],
    }],
  },
  'sector-deposito': {
    cada: [14, 20], alLlegar: 12, trasHuir: 6,
    // La puerta de la sala de las tazas, y la entrada.
    tranquilo: [{ x: [1, 4], y: [4, 7] }, { x: [7, 9], y: [8, 10] }],
    sectores: [{
      nombre: 'Las literas', tramo: { x: [2, 19], y: [5, 10] }, actividad: 0.8,
      formaciones: [{ encuentro: 'cola', peso: 3 }, { encuentro: 'maleta-suelta', peso: 2 }],
    }],
  },
};
