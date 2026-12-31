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
          { encuentro: 'callejon-oeste', peso: 3 },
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
          { encuentro: 'sur-sello', peso: 3, antesDe: 2 },
          { encuentro: 'sur-muerto', peso: 2, antesDe: 2 },
          { encuentro: 'sur-campanario', peso: 3, desde: 2 },
          { encuentro: 'sur-entierro', peso: 2, desde: 2 },
          { encuentro: 'calle-sur', peso: 3, desde: 3 },
        ],
      },
      {
        nombre: 'La plaza y las calles de arriba', tramo: { x: [1, 38], y: [1, 17] }, actividad: 0.65,
        formaciones: [
          // Los sueltos acaban antes de que un jefe contenido pueda acudir: al
          // nivel con el que se sale de la antesala ya vienen acompañados.
          { encuentro: 'campanario', peso: 3, antesDe: 3 },
          { encuentro: 'entierro', peso: 3, antesDe: 3 },
          { encuentro: 'cortejo', peso: 2, desde: 2 },
          { encuentro: 'archivo-exterior', peso: 3, desde: 2 },
        ],
      },
    ],
  },
};
