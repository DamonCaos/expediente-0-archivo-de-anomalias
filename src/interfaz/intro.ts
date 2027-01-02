/**
 * La apertura, como datos puros testeables: 90 segundos en los que cada
 * instante dice por sí solo qué se ve y qué se lee. La escena (EscenaIntro)
 * no lleva cuentas: pregunta por el instante y lo pinta.
 *
 * Los planos miden lo que sus láminas (344 de ancho) y se ven a tamaño
 * entero. Lo importante va hacia el centro: con el móvil de pie, los lados
 * no caben.
 */
import { INTRO, LOCUTORA } from '../datos/guion-intro';
import type { Vista } from './vista';

export const DURACION = 90;
export const ANCHO_PLANO = 344;
const ALTO_PLANO = 140;
/** Hasta dónde llega lo que nadie tapa: debajo, apaisado, va el texto. */
const SUELO = 104;
/** Lo que baja la mandíbula de Mari cuando le piden un poquito más. */
const ABRE = 6;

// ---------- Lo que se ve ----------

/** Una imagen de public/assets/intro, con su esquina en (x, y) del plano o, si lleva `eje`, ese punto suyo. */
export interface Pieza {
  imagen: string;
  /** Cuál de las poses de su hoja, si es una toma. */
  pose?: number;
  x: number;
  y: number;
  alfa?: number;
  giro?: number;
  eje?: [number, number];
  ex?: number;
  ey?: number;
}
/** Un color liso, por encima de todas las piezas. Sin sitio, el plano entero. */
export interface Mancha { color: number; alfa: number; caja?: [number, number, number, number]; borde?: boolean }
export interface Cuadro {
  piezas: Pieza[];
  manchas?: Mancha[];
  /** A qué punto mira la cámara, y cuánto se acerca. */
  foco?: [number, number];
  acerca?: number;
  fondo?: number;
}

interface Plano {
  id: string;
  de: number;
  alto?: number;
  /** El aumento con el móvil de pie, si no es el triple. */
  dePie?: number;
  /** Todo lo que puede llegar a salir: de aquí sale la lista de lo que se carga. */
  usa: string[];
  /** Lo que se ve, `t` segundos después de empezar el plano. */
  ver: (t: number) => Cuadro;
}

const parte = (t: number, de: number, a: number): number => Math.min(1, Math.max(0, (t - de) / (a - de)));
const suave = (p: number): number => p * p * (3 - 2 * p);
const entre = (a: number, b: number, p: number): number => a + (b - a) * p;
const va = (t: number, de: number, a: number, desde: number, hasta: number): number => entre(desde, hasta, suave(parte(t, de, a)));
/** Una sacudida de `n` píxeles que se apaga en `dura` segundos. */
const golpe = (t: number, de: number, dura: number, n: number): number =>
  t < de || t > de + dura ? 0 : Math.round(Math.cos((t - de) * 60) * n * (1 - (t - de) / dura));
const en = (imagen: string, x = 0, y = 0, mas: Partial<Pieza> = {}): Pieza => ({ imagen, x, y, ...mas });
/** Una pose de una toma, con la esquina de su lienzo en (x, y). */
const posa = (imagen: string, pose: number, x: number, y: number, mas: Partial<Pieza> = {}): Pieza => ({ imagen, pose, x: Math.round(x), y: Math.round(y), ...mas });
const si = <T>(vale: boolean, ...cosas: T[]): T[] => vale ? cosas : [];
const NEGRO = 0x05060a;
const BLANCO = 0xffffff;

// ---------- Lo que se mueve ----------

/**
 * Las tomas: cada una, una hoja de poses del mismo tamaño que prepara
 * tools/intro_tomas.py. Aquí, lo que mide una pose y cuántas hay.
 */
export const TOMAS: Record<string, { ancho: number; alto: number; poses: number }> = {
  boca: { ancho: 188, alto: 160, poses: 3 },
  espejito: { ancho: 160, alto: 160, poses: 5 },
  calcetin: { ancho: 40, alto: 56, poses: 9 },
  vecino: { ancho: 64, alto: 64, poses: 11 },
  gato: { ancho: 96, alto: 64, poses: 8 },
  parpado: { ancho: 344, alto: 124, poses: 10 },
  turista: { ancho: 134, alto: 112, poses: 7 },
  'turista-ella': { ancho: 84, alto: 82, poses: 3 },
  'mano-anillo': { ancho: 150, alto: 100, poses: 23 },
  'mano-reloj': { ancho: 90, alto: 76, poses: 10 },
  vigilante: { ancho: 194, alto: 140, poses: 18 },
  hojas: { ancho: 73, alto: 65, poses: 7 },
  familia: { ancho: 52, alto: 61, poses: 11 },
  cabo: { ancho: 52, alto: 68, poses: 15 },
  empleado: { ancho: 64, alto: 52, poses: 8 },
  madre: { ancho: 52, alto: 61, poses: 5 },
  hija: { ancho: 52, alto: 61, poses: 5 },
  'fluxor-sombra': { ancho: 60, alto: 48, poses: 5 },
  'crawly-sombra': { ancho: 60, alto: 48, poses: 5 },
  'pristel-sombra': { ancho: 68, alto: 68, poses: 10 },
  precinto: { ancho: 112, alto: 78, poses: 9 },
  mano: { ancho: 104, alto: 118, poses: 3 },
  billete: { ancho: 184, alto: 74, poses: 6 },
  'luto-1': { ancho: 48, alto: 72, poses: 4 },
};

/** Desde qué milisegundo de la intro, y qué pose. Cada una dura hasta que empieza la siguiente. */
type Exposicion = readonly [ms: number, pose: number];
const enMs = (t: number): number => Math.round(t * 1000);
/** Las exposiciones de una toma: entran en milisegundos de la intro y aquí, una sola vez, pasan a los del plano que empieza en `de`. */
function toma(de: number, ...exposiciones: Exposicion[]): (t: number) => number {
  const tabla = exposiciones.map(([ms, pose]) => ({ desde: ms - enMs(de), pose })).reverse();
  return (t) => (tabla.find(({ desde }) => desde <= enMs(t)) ?? tabla[tabla.length - 1]).pose;
}
/** Poses seguidas, todas igual de largas. */
const seguidas = (ms: number, cada: number, ...poses: number[]): Exposicion[] => poses.map((pose, n) => [ms + n * cada, pose]);

// 1. La consulta. El espejito entra inclinado y se endereza con la muñeca; el brazo solo lo acerca.
const MUNECA = toma(0, [0, 0], [1150, 1], [1450, 2], [1750, 3], [2000, 4]);
const BOCA = toma(8.8, [8800, 0], [8850, 1], [8900, 2]);
const TELA = toma(9.65, [9650, 0], [9780, 1], [9910, 2], [10020, 3], [10120, 4], [10230, 5], [10350, 6], [10480, 7], [10650, 8]);
/** La mano con su espejo. Por encima, lo que cuelgue de él. */
const instrumento = (x: number, y: number, pose: number): Pieza[] => [
  en('brazo-dentista', Math.round(x) + 98, Math.round(y) + 92), posa('espejito', pose, x - 26, y - 26),
];
const VECINO = toma(5.4, [5400, 0], [5950, 1], [6100, 2], [6250, 3], [6400, 4], [6600, 5], [6800, 6], ...seguidas(7000, 130, 7, 8, 7, 8, 7, 8, 7, 8),
  [8040, 9], [8130, 10], [8230, 5]);
const GATO = toma(5.4, [5400, 0], [7300, 1], [7650, 2], [8030, 3], [8450, 4], [8550, 5], [8650, 6], [8750, 7]);
/** Dónde tiene las patas cada pose, en su lienzo; y a qué altura del alféizar las apoya, mientras las apoya. */
const PATAS = [[31, 45], [29, 45], [33, 45], [35, 46], [27, 41], [19, 47], [19, 48], [16, 51]];
const APOYO = [211, 210, 212, 213];
function gato(t: number): Pieza {
  const pose = GATO(t);
  const vuelo = parte(t, 3.05, 3.4);
  const [x, y] = vuelo ? [201 - 42 * vuelo, 87 + 17 * vuelo - 16 * Math.sin(Math.PI * vuelo)] : [APOYO[pose] ?? 201, 87];
  return posa('gato', pose, x - PATAS[pose][0], y - PATAS[pose][1]);
}

// 2. El mirador.
const FOTOGRAFO = toma(11, [11000, 0], [13500, 1], [13700, 2], [15050, 3], [15350, 2], [15900, 4], [16100, 5], [16500, 6]);
const ELLA = toma(11, [11000, 0], [16150, 1], [16500, 2]);
const PARPADO = toma(11, [15200, 0], [16300, 1], [16380, 2], [16470, 3], [16560, 4], [16670, 5], [16800, 6], [16930, 7], [17060, 8], [17190, 9]);

// 4. La vitrina. La mano ficha, llama al que pasa y, luego, le echa una ídem.
const FICHA = toma(29, [29000, 0], [29240, 1], [29400, 2], [29610, 3], [29750, 4], [29900, 5], [30350, 6], [30500, 7], [30700, 8], [30900, 9],
  ...seguidas(32300, 90, 11, 12, 13, 12, 9, 11, 10, 11, 9, 12, 13, 12, 9, 11, 10, 11, 9, 12, 13, 12, 9, 11, 10, 11, 9, 12, 13, 12, 9, 11, 10, 11, 9, 12, 13, 12, 9));
const GUARDIA = toma(29, [32200, 0], [33780, 1], [33930, 2], [34070, 3], [34200, 4], [34350, 5], [34500, 6], [34650, 7], [34800, 8], [34950, 9], [35100, 10], [35300, 11], [35500, 12],
  [35700, 13], [35800, 14], [35900, 15], [36000, 16], [36100, 17]);
/** La del reloj: lo intenta sola, dos veces, y no puede. Luego, con la correa tirante; y suelta. */
const MANO_RELOJ = toma(37.4, [37400, 2], ...seguidas(37600, 70, 3, 4, 3, 1, 0, 1, 3, 4, 3, 2), ...seguidas(38550, 70, 1, 0, 1, 3, 4, 3, 1, 0, 2),
  [39650, 5], [39850, 6], [40000, 5], [40150, 6], [40300, 7], [40420, 8], [40600, 9]);
const AYUDA = toma(37.4, [37400, 9], [39150, 14], [39290, 15], [39430, 16], [39550, 17], [39650, 18], [40300, 19], [40450, 20], [40650, 21], [40900, 22], [41200, 21]);

/** La familia y el portal: los mismos números en los tres planos en los que salen. */
const PORTAL = { dentro: [136, 36], familia: [154, 45], cabo: [172, 34], precinto: [116, 30], empleado: [84, 64] } as const;
const cerrado = (): Pieza[] => [en('portal-dentro', ...PORTAL.dentro), en('portal'), posa('hojas', 0, ...PORTAL.dentro)];
// 5. Que se junten, el encuadre y el disparo.
const RETRATISTA = toma(42, [42000, 0], ...seguidas(42350, 150, 1, 2, 1, 2), [42950, 0], [43100, 3], [43250, 4], [43560, 5], [44100, 4], [44350, 3], [44500, 0]);
const BAJADA = toma(52.6, [52600, 0], [53000, 1], [53180, 2], [53360, 3], [53540, 4], [53690, 5], [53830, 6], [54330, 7], [54450, 8], [54740, 7], [54800, 6], [54880, 9], [55050, 10]);
const CABO = toma(52.6, [52600, 0], [53000, 1], [53180, 2], [53360, 3], [53540, 4], [54700, 5], [54750, 6], [54810, 7], [54880, 8], [54960, 9], [55060, 10], [55180, 11], [55310, 12], [55460, 13], [55620, 14]);

// 6. El rescate.
const HOJAS = toma(56, [56000, 0], [56200, 1], [56470, 2], [56540, 3], [56620, 4], [56800, 5], [56880, 6]);
const PRECINTO = toma(56, [56000, 0], [56240, 1], [56340, 2], [56450, 3], [56510, 4], [56590, 5], [56680, 6], [56780, 7], [56880, 8]);
const FLUXOR = toma(56, [56000, 0], ...seguidas(56620, 80, 1, 2, 1), [56850, 3], [56930, 4]);
const CRAWLY = toma(56, [56000, 0], ...seguidas(56620, 60, 1, 2), [56740, 3], [56860, 4]);
const PRISTEL = toma(56, [56000, 0], [57050, 1], [57130, 2], [57210, 3], [57310, 4], [57410, 5], [57510, 6], [57620, 7], [57740, 8], [57850, 9], [58350, 7], [58450, 6], [58550, 5], [58650, 4], [58750, 3]);
const SUSTO = toma(56, [56000, 0], [56470, 6], [56640, 7], [57250, 0]);
/** Quien anda, un pie y otro; parado, los dos. */
const anda = (t: number, de: number, a: number): number => t < de || t >= a ? 0 : 1 + Math.floor((enMs(t) - enMs(de)) / 120) % 2;

/**
 * De que el bastón parte la cinta a que no queda nadie: va hacia delante y, luego,
 * hacia atrás. Nadie aparece de golpe: ya estaban dentro, y las puertas los tapaban.
 * Quien entra, lo primero, sube el escalón; y a partir de ahí lo tapan el marco y los tres.
 */
function rescate(t: number): Pieza[] {
  const fuera = t >= 0.62;
  const entra = t >= 1.05;
  const cruza = t >= 2.25;
  const [x, y] = PORTAL.familia;
  const madre = posa('madre', anda(t, 0.75, 1.5) + (entra ? 2 : 0), x - va(t, 0.75, 1.05, 0, 15) - 38 * parte(t, 1.05, 1.5), y - va(t, 0.75, 0.95, 0, 4));
  const hija = posa('hija', anda(t, 2.05, 3.35) + (cruza ? 2 : 0), x - 75 * parte(t, 2.2, 3.35), y - va(t, 2.05, 2.25, 0, 4));
  const fluxor = posa('fluxor-sombra', FLUXOR(t), va(t, 0.62, 0.9, 151, 181), va(t, 0.62, 0.9, 54, 56));
  const crawly = posa('crawly-sombra', CRAWLY(t), va(t, 0.62, 0.86, 135, 100), va(t, 0.62, 0.86, 54, 56));
  const pristel = posa('pristel-sombra', PRISTEL(t), va(t, 1.05, 1.21, 149, 137), va(t, 1.05, 1.21, 42, 47));
  return [
    en('portal-dentro', ...PORTAL.dentro),
    ...si(entra && t < 1.5, madre),
    ...si(cruza && t < 3.35, hija),
    ...si(!entra, pristel),
    ...si(!fuera, crawly, fluxor),
    en('portal'),
    posa('hojas', HOJAS(t), ...PORTAL.dentro),
    posa('cabo', 14, ...PORTAL.cabo),
    posa('precinto', PRECINTO(t), ...PORTAL.precinto),
    ...si(fuera, crawly, fluxor),
    ...si(!entra, madre),
    // Pristel sale por detrás de la niña; ya a su lado, la mano que le tiende va por delante.
    ...si(entra && t < 1.25, pristel),
    ...si(!cruza, hija),
    ...si(t >= 1.25, pristel),
    posa('empleado', SUSTO(t), va(t, 0.47, 1.25, PORTAL.empleado[0], 50), PORTAL.empleado[1]),
  ];
}
/** Lo que sigue a la vista cuando la madre ya ha entrado, que es hasta donde se rebobina. */
const DEL_RESCATE = ['portal-dentro', 'hija', 'pristel-sombra', 'crawly-sombra', 'fluxor-sombra', 'portal', 'hojas', 'cabo', 'precinto', 'empleado'];

// 7. El dedo: dónde cae la yema en su lienzo, el botón del televisor y la esquina del billete.
const YEMA = [20, 6];
const BOTON = [150, 47];
const dedo = (pose: number, x: number, y: number): Pieza => posa('mano', pose, x - YEMA[0], y - YEMA[1]);
const APRIETA = toma(71, [71000, 0], [74050, 1], [74380, 2], [74560, 1], [74750, 0]);
const PAPEL = toma(76.2, [76200, 0], [78480, 1], [78600, 2], [78700, 3], [78770, 4], [78850, 5]);
/** Lo que sube el papel por el medio, donde está escrito, al arquearse. */
const ARCO = [0, 0, 0, 3, 5, 8];
/** Dónde está el billete: con él van la mano y lo que pone. */
function papel(t: number): { pose: number; x: number; y: number; sube: number } {
  const pose = PAPEL(t - 76.2);
  // Primero sale de debajo del clip, tirando hacia la mano; y ya suelto, se va con ella.
  const tira = suave(parte(t, 78.7, 78.86));
  const fuera = parte(t, 78.84, 79.1) ** 1.6;
  return { pose, x: Math.round(tira * 9 + fuera * 250), y: Math.round(tira * 16 + fuera * 30), sube: ARCO[pose] };
}

// 8. Un paso y medio: antes del segundo, vuelta a empezar. Desde qué milisegundo, qué pose y cuánto ha
// avanzado: lo justo para que el pie en el que se apoya no se mueva del sitio.
const PASO = [[0, 0, 0], [167, 1, 0], [322, 2, 3], [500, 3, 4]];
const CICLO = 1000 / 0.9;

const PLANOS: Plano[] = [
  {
    id: 'consulta', de: 0, alto: 192, dePie: 2, usa: ['cara', 'boca', 'mandibula', 'brazo-dentista', 'espejito'],
    ver: (t) => ({
      piezas: [
        en('cara'), posa('boca', 0, 78, 8), en('mandibula', 78, 75 + Math.round(va(t, 1, 2.1, 0, ABRE))),
        ...instrumento(va(t, 0.9, 2.1, 285, 141), va(t, 0.9, 2.1, 185, 57) + (t < 3.2 ? Math.sin(t * 3) * 1.5 : 0), MUNECA(t)),
      ],
      // Se enciende la lámpara: a la segunda.
      manchas: [{ color: NEGRO, alfa: t < 0.45 ? 1 : t < 0.55 ? 0.35 : t < 0.7 ? 0.9 : 0 }],
      foco: [172, va(t, 3.3, 4.2, 90, 88)], acerca: va(t, 3.3, 4.2, 1, 3),
    }),
  },
  { id: 'espejo', de: 4.2, usa: ['espejo'], ver: () => ({ piezas: [en('espejo')], foco: [172, 70] }) },
  {
    id: 'balcon', de: 5.4, usa: ['balcon', 'vecino', 'barrotes', 'gato'],
    ver: (t) => ({ piezas: [en('balcon'), posa('vecino', VECINO(t), 118, 42), en('barrotes', 119, 77), gato(t)], foco: [176, 70] }),
  },
  {
    id: 'cierra', de: 8.8, alto: 192, dePie: 2, usa: ['cara', 'boca', 'mandibula'],
    ver: (t) => {
      const [boca, tiembla] = [BOCA(t), golpe(t, 0.1, 0.4, 4)];
      return {
        piezas: [en('cara', 0, tiembla), posa('boca', boca, 78, 8 + tiembla), ...si(boca === 0, en('mandibula', 78, 75 + ABRE))],
        manchas: [{ color: NEGRO, alfa: t > 0.7 ? 1 : 0 }], foco: [172, 90],
      };
    },
  },
  {
    id: 'calcetin', de: 9.65, alto: 192, dePie: 2, usa: ['cara', 'boca', 'brazo-dentista', 'espejito', 'calcetin'],
    ver: (t) => {
      const [x, y] = [Math.round(va(t, 0, 0.5, 129, 123)), Math.round(va(t, 0, 0.5, 47, 31))];
      return { piezas: [en('cara'), posa('boca', 2, 78, 8), ...instrumento(x, y, 4), posa('calcetin', TELA(t), x + 5, y + 40)], foco: [172, 90] };
    },
  },
  {
    id: 'mirador', de: 11, usa: ['cielo', 'iris', 'parpado', 'mirador', 'turista', 'turista-ella'],
    ver: (t) => {
      const mira = t >= 4.2 && t < 7.4;
      return {
        piezas: [
          en('cielo'),
          ...si(mira, en('iris', 0, -34, { alfa: 1 - parte(t, 6.5, 7.4) })),
          ...si(t >= 4.2 && t < 6.32, posa('parpado', PARPADO(t), 0, 0)),
          en('mirador'), posa('turista-ella', ELLA(t), 92, 58), posa('turista', FOTOGRAFO(t), 170, 28),
        ],
        manchas: [{ color: BLANCO, alfa: t < 4.2 ? 0 : 0.95 * (1 - parte(t, 4.2, 4.6)) }],
        foco: [180, va(t, 0, 2.6, 20, 70)], acerca: va(t, 0, 2.6, 1.6, 1),
      };
    },
  },
  { id: 'foto', de: 18.6, dePie: 2, usa: ['foto-arriba'], ver: (t) => ({ piezas: [en('foto-arriba')], foco: [170, 70], acerca: va(t, 0.9, 2.1, 1, 1.25) }) },
  {
    id: 'sello', de: 20.9, dePie: 3, usa: ['sello', 'destello'],
    ver: (t) => {
      const talla = t < 0.35 ? va(t, 0, 0.35, 2.4, 1) : 1 + golpe(t, 0.35, 0.3, 1) * 0.05;
      const medio = { eje: [0.5, 0.5] as [number, number], ex: talla, ey: talla };
      return {
        piezas: [en('sello', 172, 58, medio), ...si(t < 0.7, en('destello', 172, 58, { ...medio, alfa: 1 - parte(t, 0.35, 0.7) }))],
        fondo: 0x1e1512, foco: [172, 70],
      };
    },
  },
  {
    id: 'oficina', de: 22.2, dePie: 2, usa: ['oficina'],
    ver: (t) => ({
      piezas: [en('oficina', 0, Math.floor(t * 9) % 4 === 0 ? 1 : 0)],
      // Película vieja: rayas que van y vienen.
      manchas: [0, 1, 2].map((n) => ({
        color: n % 2 ? 0xf0dcae : 0x1a1210, alfa: 0.35, caja: [(Math.floor(t * 7) * (61 + n * 37) + n * 90) % ANCHO_PLANO, 0, 1, ALTO_PLANO],
      })),
      foco: [va(t, 0, 2.6, 150, 190), 70],
    }),
  },
  { id: 'costa', de: 24.8, usa: ['costa'], ver: (t) => ({ piezas: [en('costa')], foco: [va(t, 0, 4.2, 96, 248), 70] }) },
  {
    id: 'vitrina', de: 29, usa: ['vitrina', 'tarjeta', 'mano-anillo', 'cartel', 'vigilante'],
    ver: (t) => {
      const x = t < 6.9 ? va(t, 3.2, 4.6, 350, 150) : va(t, 6.9, 8.4, 150, -170);
      return {
        piezas: [
          en('vitrina'),
          ...si(t >= 0.9, en('tarjeta', 113, 91)),
          posa('mano-anillo', FICHA(t), 24, 29),
          en('cartel', 35, 0),
          ...si(t > 3.2, posa('vigilante', GUARDIA(t), x - 30, t > 6.9 ? Math.abs(Math.sin(t * 8)) * 2 : 0)),
        ],
        foco: [va(t, 3.4, 4.8, 93, 226) - va(t, 7, 8.2, 0, 133), 70],
      };
    },
  },
  {
    id: 'dos-manos', de: 37.4, dePie: 3, usa: ['vitrina', 'tarjeta', 'mano-reloj', 'mano-anillo'],
    ver: (t) => ({
      piezas: [
        en('vitrina'), en('tarjeta', 113, 91),
        posa('mano-reloj', MANO_RELOJ(t), 84, 66),
        posa('mano-anillo', AYUDA(t), va(t, 1.7, 2.2, -4, 4) - va(t, 2.9, 3.3, 0, 8), 50),
      ],
      foco: [95, 96], acerca: 1.25,
    }),
  },
  {
    id: 'familia', de: 42, usa: ['portal-dentro', 'portal', 'hojas', 'precinto', 'cabo', 'familia', 'empleado'],
    ver: (t) => {
      const marca = t > 2.1;
      const color = t > 3.2 ? 0xd8483e : 0xffe9a8;
      return {
        piezas: [
          ...cerrado(),
          ...si(t > 4.1, posa('precinto', 0, ...PORTAL.precinto), posa('cabo', 0, ...PORTAL.cabo)),
          posa('familia', 0, ...PORTAL.familia),
          posa('empleado', RETRATISTA(t), ...PORTAL.empleado),
        ],
        manchas: [
          { color: BLANCO, alfa: t < 1.6 ? 0 : 0.9 * (1 - parte(t, 1.6, 2)) },
          ...si<Mancha>(marca, { color, alfa: 1, borde: true, caja: [138, 42, 70, 66] }, { color, alfa: 1, caja: [138, 30, 70, 13] }),
        ],
        foco: [172, 70],
      };
    },
  },
  { id: 'clausula', de: 47.4, usa: [], ver: () => ({ piezas: [], fondo: 0x16294a }) },
  {
    id: 'la-baja', de: 52.6, usa: ['portal-dentro', 'portal', 'hojas', 'precinto', 'cabo', 'familia', 'empleado'],
    ver: (t) => ({
      piezas: [
        ...cerrado(),
        posa('precinto', 0, ...PORTAL.precinto),
        posa('cabo', CABO(t), ...PORTAL.cabo),
        posa('familia', BAJADA(t), ...PORTAL.familia),
        posa('empleado', 0, ...PORTAL.empleado),
      ],
      foco: [172, 70],
    }),
  },
  { id: 'rescate', de: 56, usa: ['madre', ...DEL_RESCATE], ver: (t) => ({ piezas: rescate(t), foco: [164, 70] }) },
  {
    id: 'rebobina', de: 59.6, usa: DEL_RESCATE,
    ver: (t) => ({
      piezas: rescate(Math.max(1.95, 3.6 - t * 3.6)),
      manchas: [0, 1, 2, 3].map((n) => ({
        color: 0xdfe6ee, alfa: 0.4, caja: [0, (Math.floor(t * 16) * 23 + n * 37) % ALTO_PLANO, ANCHO_PLANO, 2 + n % 2 * 2],
      })),
      foco: [va(t, 0.35, 0.8, 164, 172), va(t, 0.35, 0.8, 70, 68)], acerca: va(t, 0.35, 0.8, 1, 1.8),
    }),
  },
  {
    id: 'fichas', de: 60.4, dePie: 2, usa: INTRO.nombres.flatMap((nombre) => ['ficha', 'comida'].map((cual) => `${cual}-${nombre.toLowerCase()}`)),
    ver: (t) => ({
      piezas: INTRO.nombres.flatMap((nombre, n) => {
        const cae = suave(parte(t, n * 0.18, n * 0.18 + 0.25));
        if (!cae) return [];
        // A media vuelta, la foto de la ficha ya es la de la comida.
        const vuelta = parte(t, 5.6 + n * 0.12, 6 + n * 0.12);
        return [en(`${vuelta < 0.5 ? 'ficha' : 'comida'}-${nombre.toLowerCase()}`, FICHA_X[n], Math.round(entre(-20, FICHA_Y, cae)), {
          eje: [0.5, 0.5], ex: Math.max(0.05, Math.abs(1 - vuelta * 2)),
        })];
      }),
      fondo: 0x16294a, foco: [172, 70],
    }),
  },
  {
    id: 'tele', de: 71, dePie: 3, usa: ['vagon-tele', 'vagon-tele-apagada', 'locutora-plano', 'mano'],
    ver: (t) => {
      const aleja = suave(parte(t, 1.1, 2.5));
      const llega = suave(parte(t, 2.7, 3.38)) - suave(parte(t, 3.56, 4));
      return {
        piezas: [
          en(enMs(t) < 3400 ? 'vagon-tele' : 'vagon-tele-apagada'),
          // De cerca, su plano entero; al alejarse, ya es la de la pantalla.
          ...si(aleja < 0.3, en('locutora-plano', 128, 57, { eje: [0.5, 0.5], ex: 0.34, ey: 0.34, alfa: 1 - parte(aleja, 0.05, 0.3) })),
          ...si(llega > 0, dedo(APRIETA(t), entre(262, BOTON[0], llega), entre(150, BOTON[1], llega))),
        ],
        foco: [entre(128, 150, aleja), entre(57, 62, aleja)], acerca: 1 / entre(1 / 4.6, 1, aleja),
      };
    },
  },
  {
    id: 'asientos', de: 75, usa: ['cielo', 'poste', 'asientos'],
    ver: (t) => ({
      piezas: [
        en('cielo', 0, -4),
        ...[0, 1, 2].map((n) => en('poste', Math.round(ANCHO_PLANO + 20 - ((t * 330 + n * 150) % 450)), 18)),
        en('asientos', 0, Math.floor(t * 5) % 5 === 0 ? 1 : 0),
      ],
      foco: [172, 72],
    }),
  },
  {
    id: 'carpeta', de: 76.2, dePie: 2, usa: ['carpeta', 'foto-plaza', 'billete', 'clip', 'mano'],
    ver: (t) => {
      const hoja = papel(t + 76.2);
      const llega = suave(parte(t, 1.85, 2.15));
      // Tantea el canto del papel hasta dar con la esquina; y ya no la suelta.
      const busca = va(t, 2.12, 2.3, 0, 1);
      const mano = t < 2.9 ? dedo(t < 2.3 ? 0 : 1, entre(330, entre(266, 258, busca), llega) + hoja.x, entre(160, entre(98, 78, busca), llega) + hoja.y) : null;
      return {
        piezas: [
          en('carpeta'),
          en('foto-plaza', 124, 12),
          ...si(t < 2.9, posa('billete', hoja.pose, BILLETE.x + hoja.x, BILLETE.y - 12 + hoja.y)),
          en('clip', BILLETE.x + 84, BILLETE.y),
          ...(mano && llega > 0 ? [mano] : []),
        ],
        foco: [172, va(t, 7.5, 7.8, 70, 50)], acerca: va(t, 7.5, 7.8, 1, 2.2),
      };
    },
  },
  {
    id: 'plaza', de: 84, usa: ['plaza', 'luto-1', 'luto-2', 'luto-3', 'luto-4', 'panadera-bandeja'],
    ver: (t) => {
      const ms = enMs(t) % CICLO;
      const [, pose, avanza] = PASO.filter(([desde]) => desde <= ms).pop()!;
      return {
        piezas: [
          en('plaza'),
          en('luto-2', 196, 46),
          en('luto-3', 219, 50),
          en('luto-4', 207, 68),
          posa('luto-1', pose, 138 + avanza, 28),
          en('panadera-bandeja', 96, SUELO - 44),
        ],
        foco: [172, 70], acerca: va(t, 0, 0.35, 1.3, 1),
      };
    },
  },
  { id: 'titulo', de: 88, usa: [], ver: () => ({ piezas: [], fondo: 0x0b0e14 }) },
];

/** El centro de cada ficha. */
const FICHA_X = [104, 172, 240];
const FICHA_Y = 62;
const BILLETE = { x: 80, y: 66, ancho: 184 };

export const IDS_PLANOS = PLANOS.map(({ id, de, usa }) => ({ id, de, usa }));

/** Las imágenes que hacen falta: las que declara cada plano y el retrato de quien habla. */
export const IMAGENES_INTRO: string[] = [...new Set(['locutora', ...PLANOS.flatMap((p) => p.usa)])];

export function verEn(t: number): { id: string; alto: number; dePie: number; cuadro: Cuadro } {
  const plano = [...PLANOS].reverse().find((p) => p.de <= t) ?? PLANOS[0];
  // Sin la morralla de la resta: 15,2 menos 11 no llegaba a 4,2, y el destello salía un fotograma tarde.
  const dentro = Math.round((t - plano.de) * 1e6) / 1e6;
  return { id: plano.id, alto: plano.alto ?? ALTO_PLANO, dePie: plano.dePie ?? 3, cuadro: plano.ver(dentro) };
}

// ---------- Lo que se lee ----------

export type TipoTexto = 'hablado' | 'rotulo' | 'pleno' | 'pegado' | 'titulo';
export interface TextoIntro {
  de: number;
  a: number;
  tipo: TipoTexto;
  lineas: readonly string[];
  quien?: string;
  /** Los pegados van encima de algo del plano: su centro, el ancho que tienen y con qué tinta. */
  sitio?: { x: number; y: number; ancho: number; alto: number };
  /** La pieza en la que está escrito: lo que pase por delante de ella, también lo tapa. */
  sobre?: string;
  /** El rótulo que no va abajo, donde la voz: ahí estorbaría. */
  arriba?: boolean;
  tinta?: string;
}

const dice = (de: number, a: number, texto: string, quien: string = LOCUTORA): TextoIntro => ({ de, a, tipo: 'hablado', lineas: [texto], quien });
const rotulo = (de: number, a: number, lineas: readonly string[], arriba = false): TextoIntro => ({ de, a, tipo: 'rotulo', lineas, arriba });
const pegado = (de: number, a: number, lineas: readonly string[], tinta: string, x: number, y: number, ancho: number, alto: number): TextoIntro =>
  ({ de, a, tipo: 'pegado', lineas, tinta, sitio: { x, y, ancho, alto } });

export const TEXTOS: TextoIntro[] = [
  dice(1.2, 4.1, INTRO.dentista.texto, INTRO.dentista.quien),
  dice(5.5, 8.8, INTRO.vecino.texto, INTRO.vecino.quien),
  dice(11.3, 18.5, INTRO.anomalias),
  dice(21.3, 26.3, INTRO.empresa),
  rotulo(26.3, 29, INTRO.lema),
  dice(29.2, 33, INTRO.protocolo),
  { ...pegado(29, 37.4, INTRO.cartel, '#8c1f1c', 94, 18, 108, 30), sobre: 'cartel' },
  rotulo(39.2, 42, INTRO.empleo, true),
  dice(42.1, 47.4, INTRO.resultados),
  pegado(44.1, 45.2, [INTRO.categorias[0]], '#14100c', 173, 36, 70, 12),
  pegado(45.2, 47.4, [INTRO.categorias[1]], '#14100c', 173, 36, 70, 12),
  { de: 47.4, a: 52.6, tipo: 'pleno', lineas: [INTRO.clausula] },
  rotulo(60.6, 71, INTRO.buscados, true),
  ...INTRO.nombres.map((nombre, n) => pegado(60.7 + n * 0.18, 71, [nombre], '#3a2c20', FICHA_X[n], FICHA_Y + 26, 54, 10)),
  dice(61, 66, INTRO.exagentes),
  dice(66.1, 71, INTRO.armados),
  rotulo(71.1, 74.5, INTRO.gracias),
  { ...pegado(76.3, 79.1, [INTRO.billete], '#5a5a60', BILLETE.x + BILLETE.ancho / 2, BILLETE.y + 38, 164, 30), sobre: 'billete' },
  pegado(79.1, 84, INTRO.portada, '#2a2018', 172, 102, 200, 68),
  dice(84, 88, INTRO.manana, ''),
  { de: 88.1, a: 90, tipo: 'titulo', lineas: INTRO.titulo },
];

/** Lo que se lee en ese momento, en su sitio de ese momento. */
export function textosEn(t: number): TextoIntro[] {
  return TEXTOS.filter(({ de, a }) => t >= de && t < a).map((texto) => {
    if (texto.lineas[0] !== INTRO.billete) return texto;
    const hoja = papel(t);
    const { sitio } = texto;
    return { ...texto, sitio: { ...sitio!, x: sitio!.x + hoja.x, y: sitio!.y + hoja.y - hoja.sube } };
  });
}

/** Los afectados que quedan: al cambiarlos de casilla, ninguno. */
export const afectados = (t: number): number | null => t < 44.1 || t >= 47.4 ? null : t < 45.7 ? 2 : t < 46.1 ? 1 : 0;

// ---------- Cómo cabe en la pantalla ----------

export interface Encuadre {
  /** El hueco del plano en la pantalla, en coordenadas de diseño. */
  x: number;
  y: number;
  ancho: number;
  alto: number;
  aumento: number;
  /** El punto del plano que cae en el centro del hueco. */
  cx: number;
  cy: number;
  /** ¿Queda sitio debajo para el texto, sin pisar el plano? */
  debajo: boolean;
}

/** Lo que hay que dejar debajo para quien habla más largo. */
const SITIO_TEXTO = 164;

export function encuadrar(vista: Vista, plano: { alto: number; dePie: number; cuadro: Cuadro }): Encuadre {
  const grande = vista.alto >= ALTO_PLANO * 3 + SITIO_TEXTO + 40;
  const debajo = vista.alto >= ALTO_PLANO * 2 + SITIO_TEXTO;
  const escala = grande ? plano.dePie : 2;
  const ancho = Math.min(vista.ancho, ANCHO_PLANO * escala);
  const alto = Math.min(grande || debajo ? Infinity : vista.alto, plano.alto * escala, grande ? ALTO_PLANO * 3 : ALTO_PLANO * 2);
  // Centrado entre lo que ocupan el plano y su texto, y siempre en el mismo sitio aunque cambie de tamaño.
  const centro = grande ? vista.arr + Math.round(Math.min(vista.alto * 0.42, vista.alto - SITIO_TEXTO - ALTO_PLANO * 1.5)) : debajo ? vista.arr + Math.round((vista.alto - SITIO_TEXTO) / 2) : vista.arr + vista.alto / 2;
  const aumento = escala * (plano.cuadro.acerca ?? 1);
  const sujetar = (foco: number, hueco: number, lado: number) => {
    const medio = hueco / aumento / 2;
    return medio * 2 >= lado ? lado / 2 : Math.min(lado - medio, Math.max(medio, foco));
  };
  const [fx, fy] = plano.cuadro.foco ?? [ANCHO_PLANO / 2, plano.alto / 2];
  return {
    x: Math.round(vista.izq + (vista.ancho - ancho) / 2), y: Math.round(centro - alto / 2), ancho, alto, aumento, debajo: grande || debajo,
    cx: sujetar(fx, ancho, ANCHO_PLANO), cy: sujetar(fy, alto, plano.alto),
  };
}

/** Un punto del plano, en la pantalla. */
export const enPantalla = (e: Encuadre, x: number, y: number): { x: number; y: number } =>
  ({ x: e.x + e.ancho / 2 + (x - e.cx) * e.aumento, y: e.y + e.alto / 2 + (y - e.cy) * e.aumento });

/** Lo que ocupa una letra de ancho, para su cuerpo, en la letra de máquina del juego. */
const LETRA = 0.602;
const RENGLON = 1.3;
/** El cuerpo de la letra: de pie la pantalla se ve más pequeña, y la letra crece para compensarlo. */
export const cuerpoBase = (vista: Vista): number => vista.alto > vista.ancho ? 18 : 13;
/** Lo que va pegado a algo, tan grande como quepa. Nunca menos que `minimo`: eso lo vigilan las pruebas. */
export function cuerpoPegado(lineas: readonly string[], sitio: { ancho: number; alto: number }, aumento: number): number {
  const largo = Math.max(...lineas.map((l) => l.length));
  return Math.floor(Math.min((sitio.ancho * aumento) / (largo * LETRA), (sitio.alto * aumento) / (lineas.length * RENGLON), 20));
}
/** Cuántos renglones ocupa un texto en ese ancho. */
export function renglones(texto: string, cuerpo: number, ancho: number): number {
  const caben = Math.floor(ancho / (cuerpo * LETRA));
  let [n, llevo] = [1, 0];
  for (const palabra of texto.split(' ')) {
    if (llevo && llevo + 1 + palabra.length > caben) { n += 1; llevo = palabra.length; } else llevo += (llevo ? 1 : 0) + palabra.length;
  }
  return n;
}
