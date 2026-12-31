/**
 * Los sprites definitivos: Fluxor, Pristel, Crawly y el Relojero, hechos con
 * PixelLab (public/assets/CREDITOS-ARTE.md). El paso y los gestos de espaldas
 * y de perfil están sacados de sus poses, y son provisionales
 * (`tools/gestos.py`). `tools/sprites.py` los deja en
 * public/assets/personajes/ ya a su tamaño en pantalla, así que se pintan a
 * escala 1. El resto del reparto sigue en reparto.ts.
 */
import type { Direccion8 } from '../mapa/direccion';
import type { Trazo } from './trazos';

export type GestoCombate = 'idle' | 'ataque' | 'dano' | 'muerte' | 'rebobinado';
/** Por dónde se les ve en combate. El grupo da la espalda a la cámara o, con la pantalla apaisada, el perfil. */
export type Lado = 'frente' | 'espaldas' | 'perfil';

/** Fotograma de combate: cuadrado, y con los pies de los cuatro en la misma fila. */
export const CUADRO_COMBATE = { lado: 104, pies: 88, fotogramas: 9 };
/** En el mapa: una columna por dirección y una fila por fotograma del paso. */
export const CUADRO_MAPA = { lado: 36, pies: 35, pasos: 4 };
export const RUMBOS: Direccion8[] = ['down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left'];
/** La fila de los pies juntos: así espera quien no anda. */
const QUIETO = 1;
/** Lo que se avanza con cada fotograma del paso, en píxeles del mapa. */
const ZANCADA = 8;
/** Medio ciclo: de pisar con un pie a pisar con el otro. */
export const CAMBIO_DE_PIE = ZANCADA * CUADRO_MAPA.pasos / 2;

/**
 * Qué fotograma toca. Va con lo andado y no con el reloj: el pie no patina,
 * y empujar una pared no mueve las piernas. Sin andar, quieto.
 */
export function fotogramaMapa(direccion: Direccion8, andado = 0): number {
  const fila = andado > 0 ? Math.floor(andado / ZANCADA) % CUADRO_MAPA.pasos : QUIETO;
  return fila * RUMBOS.length + RUMBOS.indexOf(direccion);
}

/** Fotogramas por segundo y, si no se repite, cuánto se aguanta el último (ms). */
export const RITMO: Record<GestoCombate, { ritmo: number; aguanta?: number; bucle?: true }> = {
  idle: { ritmo: 7, bucle: true },
  ataque: { ritmo: 16, aguanta: 160 },
  dano: { ritmo: 18 },
  muerte: { ritmo: 12 },
  rebobinado: { ritmo: 9, aguanta: 600 },
};

interface Figura {
  gestos: GestoCombate[];
  lados: Lado[];
  /** Lo que ocupa a cada lado en reposo. */
  medio: number;
  /** Con qué trazos hace su gesto de ataque. */
  ataca: Trazo[];
  /** Quien anda por el mapa y tiene ficha: hace falta su paso, y su reposo de frente para el retrato. */
  anda?: true;
}

const GRUPO: Pick<Figura, 'gestos' | 'lados' | 'anda'> = {
  gestos: ['idle', 'ataque', 'dano', 'muerte'], lados: ['espaldas', 'perfil'], anda: true,
};

export const FIGURAS: Record<string, Figura> = {
  fluxor: { ...GRUPO, medio: 26, ataca: ['golpe', 'magia'] },
  // La misma animación le sirve para atacar y para curar.
  pristel: { ...GRUPO, medio: 22, ataca: ['golpe', 'magia', 'ayuda'] },
  crawly: { ...GRUPO, medio: 24, ataca: ['golpe', 'magia'] },
  // Sin muerte todavía: mientras tanto se encoge con la de daño y se desvanece.
  relojero: { gestos: ['idle', 'ataque', 'dano', 'rebobinado'], lados: ['frente'], medio: 48, ataca: ['golpe', 'magia'] },
};

/** El fotograma de daño en que más encogido está: ahí se queda quien no tiene muerte propia. */
export const ENCOGIDO = 5;

export const claveCombate = (quien: string, gesto: GestoCombate, lado: Lado = 'frente'): string => `${quien}-${lado}-${gesto}`;
export const claveMapa = (quien: string): string => `${quien}-mapa-andar`;

const CARPETA = 'assets/personajes';

interface Tira { clave: string; ruta: string; cuadro: number; gesto?: GestoCombate }

/** Cada tira que hay que cargar: su clave, su fichero, lo que mide su fotograma y, si es de combate, qué gesto es. */
export const TIRAS_FIGURAS: Tira[] = Object.entries(FIGURAS).flatMap(([quien, f]) => {
  const deCombate = (lado: Lado) => (gesto: GestoCombate): Tira => ({
    clave: claveCombate(quien, gesto, lado), ruta: `${CARPETA}/${quien}/${lado}-${gesto}.png`, cuadro: CUADRO_COMBATE.lado, gesto,
  });
  return [
    ...f.lados.flatMap((lado) => f.gestos.map(deCombate(lado))),
    ...(f.anda ? [deCombate('frente')('idle'), { clave: claveMapa(quien), ruta: `${CARPETA}/${quien}/mapa-andar.png`, cuadro: CUADRO_MAPA.lado }] : []),
  ];
});

/** Lo que tarda en verse un gesto entero, en milisegundos. */
export const duraGesto = (gesto: GestoCombate): number =>
  (CUADRO_COMBATE.fotogramas * 1000) / RITMO[gesto].ritmo + (RITMO[gesto].aguanta ?? 0);

/** ¿Lo hace con su animación de ataque? Nadie dispara para dar una poción. */
export const haceGesto = (quien: string, trazo: Trazo | undefined): boolean =>
  trazo !== undefined && Boolean(FIGURAS[quien]?.ataca.includes(trazo));
