/**
 * Los sprites de PixelLab (public/assets/CREDITOS-ARTE.md): el grupo, las
 * anomalías y los vecinos. `tools/sprites.py` los deja en
 * public/assets/personajes/ ya a su tamaño en pantalla, así que se pintan a
 * escala 1. Lo que alguno no trae hacia cada lado lo saca, de momento,
 * `tools/gestos.py`.
 */
import type { Direccion8 } from '../mapa/direccion';
import type { Trazo } from './trazos';

export type GestoCombate = 'idle' | 'ataque' | 'dano' | 'muerte' | 'rebobinado';
/**
 * Cómo se les ve en combate, que es siempre mirando al otro lado. Con la
 * pantalla apaisada, todos de perfil: el grupo hacia la izquierda y las
 * anomalías hacia la derecha. De pie, el grupo da la espalda a la cámara y
 * las anomalías, que están encima, miran al frente.
 */
export type Lado = 'frente' | 'espaldas' | 'perfil';

/** Fotograma de combate: cuadrado, y con los pies de todos en la misma fila. */
export const CUADRO_COMBATE = { lado: 112, pies: 88, fotogramas: 9 };
/** En el mapa: una columna por dirección; las primeras filas son el reposo y las demás, el paso. */
export const CUADRO_MAPA = { lado: 36, pies: 35, reposo: 4, pasos: 6 };
export const RUMBOS: Direccion8[] = ['down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left'];
/** Lo que se avanza con cada fotograma del paso, en píxeles del mapa. */
export const ZANCADA = 6;
/** Lo que dura cada fotograma del reposo, en ms. */
const RESPIRA = 240;

/**
 * Qué fotograma toca. El paso va con lo andado y no con el reloj: empujar una
 * pared no mueve las piernas. Sin andar respira, y eso sí va con el reloj.
 */
export function fotogramaMapa(direccion: Direccion8, andado = 0, ahora = 0): number {
  const { reposo, pasos } = CUADRO_MAPA;
  const fila = andado > 0 ? reposo + Math.floor(andado / ZANCADA) % pasos : Math.floor(ahora / RESPIRA) % reposo;
  return fila * RUMBOS.length + RUMBOS.indexOf(direccion);
}

/**
 * Por dónde empieza el paso quien va en ese puesto de la fila: con la pierna
 * ya en el aire, y cada uno con el pie contrario al de delante. No van a paso
 * militar.
 */
export const arranque = (puesto: number): number => ZANCADA * (1 + (puesto % 2) * CUADRO_MAPA.pasos / 2);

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
}

const COMBATIENTE: Pick<Figura, 'gestos' | 'lados' | 'ataca'> = {
  gestos: ['idle', 'ataque', 'dano', 'muerte'], lados: ['frente', 'perfil'], ataca: ['golpe', 'magia'],
};
const DEL_GRUPO: typeof COMBATIENTE = { ...COMBATIENTE, lados: ['espaldas', 'perfil'] };

/** Quien pelea con figura propia. En las anomalías, el nombre es el `dibujo` de su ficha. */
export const FIGURAS: Record<string, Figura> = {
  fluxor: { ...DEL_GRUPO, medio: 20 },
  // La misma animación le sirve para atacar y para curar.
  pristel: { ...DEL_GRUPO, medio: 20, ataca: ['golpe', 'magia', 'ayuda'] },
  crawly: { ...DEL_GRUPO, medio: 20 },
  relojero: { ...COMBATIENTE, gestos: [...COMBATIENTE.gestos, 'rebobinado'], medio: 48 },
  archivero: { ...COMBATIENTE, medio: 24 },
  'sello-viviente': { ...COMBATIENTE, medio: 30 },
  'esqueleto-campanario': { ...COMBATIENTE, medio: 34 },
  'muerto-de-ayer': { ...COMBATIENTE, medio: 28 },
  // Cura y se hincha con el mismo gesto con el que golpea.
  'masa-madre': { ...COMBATIENTE, medio: 32, ataca: ['golpe', 'ayuda', 'guardia'] },
  borron: { ...COMBATIENTE, medio: 26 },
  'revisor-sin-billete': { ...COMBATIENTE, medio: 34 },
  // Su gesto de ataque es ponerse boca abajo. Se guarda para cuando se le acaba
  // la arena: si lo hiciera en cada golpe, no se sabría cuándo va de verdad.
  'reloj-de-arena': { ...COMBATIENTE, medio: 30, ataca: [] },
  'maleta-mimico': { ...COMBATIENTE, medio: 34 },
  // Un ticket suelto: sale en grupo, y es la mitad que los demás.
  'enjambre-de-tickets': { ...COMBATIENTE, medio: 23 },
  // Con el mismo gesto se cuela, ataca y aspira.
  'burocratico-fentanilo': { ...COMBATIENTE, medio: 24, ataca: ['golpe', 'magia', 'ayuda', 'guardia'] },
  'burocratico-maximo': { ...COMBATIENTE, medio: 46, ataca: ['golpe', 'magia', 'ayuda', 'guardia'] },
};

/** Quien anda por el mapa, y quien solo está: de estos no hay animación de caminar. */
export const CAMINANTES = ['fluxor', 'pristel', 'crawly'];
export const VECINOS = ['panadera', 'nino', 'revisor', 'tendera', 'posadero', 'jefe-de-estacion', 'hija-del-jefe',
  'padre', 'madre', 'hijo', 'hija-pequena', 'guarda-sitios', 'tacha-turnos', 'con-prisa'];
/** Quien espera a la vista en una sala: en su sitio, de frente y con su reposo de combate. */
export const AL_ACECHO = ['archivero', 'sello-viviente', 'maleta-mimico', 'burocratico-fentanilo', 'burocratico-maximo'];
/** Una familia en su tienda de campaña, por el lado que se le ve: respira, y nada más. */
export const FAMILIA = { lados: ['frente', 'derecha', 'izquierda'], cuadro: 48, fotogramas: 4, ritmo: 3 } as const;

/** Hacia dónde se ve a cada bando según dónde tenga al otro: a los lados o arriba y abajo. */
export const ladoDe = (mira: 'left' | 'up', delGrupo: boolean): Lado => mira === 'left' ? 'perfil' : delGrupo ? 'espaldas' : 'frente';

export const claveCombate = (quien: string, gesto: GestoCombate, lado: Lado = 'frente'): string => `${quien}-${lado}-${gesto}`;
export const claveMapa = (quien: string): string => `${quien}-mapa`;

const CARPETA = 'assets/personajes';

/** Cada tira que hay que cargar: su clave, su fichero, lo que mide su fotograma y, si se mueve sola, qué gesto es. */
export const TIRAS_FIGURAS: { clave: string; ruta: string; cuadro: number; gesto?: GestoCombate; fotogramas?: number }[] = [
  ...Object.entries(FIGURAS).flatMap(([quien, { gestos, lados }]) => {
    const deCombate = (lado: Lado, gesto: GestoCombate) => ({
      clave: claveCombate(quien, gesto, lado), ruta: `${CARPETA}/${quien}/${lado}-${gesto}.png`, cuadro: CUADRO_COMBATE.lado, gesto,
    });
    return [
      ...lados.flatMap((lado) => gestos.map((gesto) => deCombate(lado, gesto))),
      // De frente, el grupo solo sale en su retrato.
      ...(lados.includes('frente') ? [] : [deCombate('frente', 'idle')]),
    ];
  }),
  ...[...CAMINANTES, ...VECINOS].map((quien) => ({
    clave: claveMapa(quien), ruta: `${CARPETA}/${quien}/mapa.png`, cuadro: CUADRO_MAPA.lado,
  })),
  ...AL_ACECHO.map((quien) => ({
    clave: claveMapa(quien), ruta: `${CARPETA}/${quien}/mapa.png`, cuadro: CUADRO_MAPA.lado, gesto: 'idle' as const,
  })),
  ...FAMILIA.lados.map((lado) => ({
    clave: `familia-${lado}`, ruta: `${CARPETA}/familia/${lado}.png`, cuadro: FAMILIA.cuadro, fotogramas: FAMILIA.fotogramas,
  })),
];

/** Lo que tarda en verse un gesto entero, en milisegundos. */
export const duraGesto = (gesto: GestoCombate): number =>
  (CUADRO_COMBATE.fotogramas * 1000) / RITMO[gesto].ritmo + (RITMO[gesto].aguanta ?? 0);

/** ¿Lo hace con su animación de ataque? Nadie dispara para dar una poción. */
export const haceGesto = (quien: string, trazo: Trazo | undefined): boolean =>
  trazo !== undefined && Boolean(FIGURAS[quien]?.ataca.includes(trazo));
