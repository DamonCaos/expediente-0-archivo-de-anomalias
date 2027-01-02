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

// ---------- Lo que se ve ----------

/** Una imagen de public/assets/intro, con su esquina en (x, y) del plano o, si lleva `eje`, ese punto suyo. */
export interface Pieza {
  imagen: string;
  x: number;
  y: number;
  alfa?: number;
  giro?: number;
  eje?: [number, number];
  ex?: number;
  ey?: number;
  reves?: boolean;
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
const si = <T>(vale: boolean, ...cosas: T[]): T[] => vale ? cosas : [];
const NEGRO = 0x05060a;
const BLANCO = 0xffffff;

/** La familia, el empleado y el portal. Los mismos números en los tres planos en los que salen. */
const PORTAL = { precinto: [122, 34], familia: [142, 46], empleado: 92, cabo: [180, 36] } as const;

/** De que alguien corta la cinta a que no queda nadie: va hacia delante y, luego, hacia atrás. */
function rescate(t: number): Pieza[] {
  const abierto = t > 0.45;
  const asoma = suave(parte(t, 0.5, 0.9));
  const pasa = suave(parte(t, 0.9, 1.6));
  const recogida = suave(parte(t, 1.9, 2.6));
  return [
    en(abierto ? 'portal-abierto' : 'portal'),
    ...si(!abierto, en('precinto', ...PORTAL.precinto)),
    // La madre entra, y se pierde en lo oscuro, por detrás de ellos.
    ...si(pasa < 1, en('madre', Math.round(entre(156, 142, pasa)), 46, { alfa: 1 - parte(pasa, 0.5, 1) })),
    ...si(abierto,
      en('fluxor-sombra', 180, SUELO - 48, { alfa: asoma }),
      en('crawly-sombra', 116, SUELO - 48, { alfa: asoma }),
      en('pristel-sombra', 147, SUELO - 49, { alfa: asoma }),
      en('precinto-cortado', ...PORTAL.precinto),
      en('baston', 122, 74, { alfa: asoma })),
    ...si(recogida < 1, en('hija', Math.round(entre(192, 168, recogida)), SUELO - 32, { alfa: 1 - parte(recogida, 0.5, 1) })),
    ...si(t > 1.2 && recogida < 0.9, en('brazo-bata', Math.round(va(t, 1.2, 1.7, 158, 172) - recogida * 18), 76)),
    en('empleado', Math.round(va(t, 0.3, 1.2, PORTAL.empleado, 58)), SUELO - 36),
  ];
}

const PLANOS: Plano[] = [
  {
    id: 'consulta', de: 0, alto: 192, dePie: 2,
    ver: (t) => ({
      piezas: [
        en('boca-abierta'),
        en('espejito', Math.round(va(t, 0.9, 2.1, 290, 146)), Math.round(va(t, 0.9, 2.1, 190, 62) + Math.sin(t * 3) * 1.5)),
      ],
      // Se enciende la lámpara: a la segunda.
      manchas: [{ color: NEGRO, alfa: t < 0.45 ? 1 : t < 0.55 ? 0.35 : t < 0.7 ? 0.9 : 0 }],
      foco: [172, va(t, 3.3, 4.2, 90, 88)], acerca: va(t, 3.3, 4.2, 1, 3),
    }),
  },
  { id: 'espejo', de: 4.2, ver: (t) => ({ piezas: [en('espejo')], foco: [172, 70], acerca: va(t, 0.5, 1.2, 1, 1.5) }) },
  {
    id: 'balcon', de: 5.4,
    ver: (t) => {
      const salto = parte(t, 3.05, 3.4);
      const agacha = t > 1.4 ? Math.round(Math.abs(Math.sin(t * 7)) * 2) : 0;
      return {
        piezas: [
          en('balcon'),
          en('gato', Math.round(214 - agacha - salto * 60), Math.round(50 + agacha / 2 - Math.sin(salto * Math.PI) * 14 + salto * 44), { reves: true }),
        ],
        foco: [176, 70],
      };
    },
  },
  {
    id: 'cierra', de: 8.8, alto: 192, dePie: 2,
    ver: (t) => ({
      piezas: [en(t < 0.1 ? 'boca-abierta' : 'boca-cerrada', 0, golpe(t, 0.1, 0.4, 4))],
      manchas: [{ color: NEGRO, alfa: t > 0.7 ? 1 : 0 }], foco: [172, 90],
    }),
  },
  {
    id: 'calcetin', de: 9.65, alto: 192, dePie: 2,
    ver: (t) => ({
      piezas: [en('boca-cerrada'), en('espejito-calcetin', Math.round(va(t, 0, 0.5, 134, 128)), Math.round(va(t, 0, 0.5, 52, 36)), {
        eje: [0, 0], giro: Math.sin(t * 5) * 2,
      })],
      foco: [172, 90],
    }),
  },
  {
    id: 'mirador', de: 11,
    ver: (t) => {
      const sube = suave(parte(t, 5.3, 6.5));
      const mira = t > 4.25 && t < 7.4;
      return {
        piezas: [
          en('cielo'),
          ...si(mira, en('iris', 0, -34, { alfa: 1 - parte(t, 6.5, 7.4) })),
          ...si(t > 4.25 && sube < 1, en('parpado', 0, Math.round(entre(-30, -152, sube)))),
          en('mirador'),
        ],
        manchas: [{ color: BLANCO, alfa: t < 4.2 ? 0 : 0.95 * (1 - parte(t, 4.2, 4.6)) }],
        foco: [180, va(t, 0, 2.6, 20, 70)], acerca: va(t, 0, 2.6, 1.6, 1),
      };
    },
  },
  { id: 'foto', de: 18.6, dePie: 2, ver: (t) => ({ piezas: [en('foto-arriba')], foco: [170, 70], acerca: va(t, 0.9, 2.1, 1, 1.25) }) },
  {
    id: 'sello', de: 20.9, dePie: 3,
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
    id: 'oficina', de: 22.2, dePie: 2,
    ver: (t) => ({
      piezas: [en('oficina', 0, Math.floor(t * 9) % 4 === 0 ? 1 : 0)],
      // Película vieja: rayas que van y vienen.
      manchas: [0, 1, 2].map((n) => ({
        color: n % 2 ? 0xf0dcae : 0x1a1210, alfa: 0.35, caja: [(Math.floor(t * 7) * (61 + n * 37) + n * 90) % ANCHO_PLANO, 0, 1, ALTO_PLANO],
      })),
      foco: [va(t, 0, 2.6, 150, 190), 70],
    }),
  },
  { id: 'costa', de: 24.8, ver: (t) => ({ piezas: [en('costa')], foco: [va(t, 0, 4.2, 96, 248), 70] }) },
  {
    id: 'vitrina', de: 29,
    ver: (t) => {
      const ficha = suave(parte(t, 0.4, 1)) - suave(parte(t, 1.3, 1.9));
      const saluda = t > 3.3 && t < 7.2 ? Math.sin(t * 9) * 9 : 0;
      const x = t < 6.9 ? va(t, 3.2, 4.6, 350, 150) : va(t, 6.9, 8.4, 150, -170);
      const quien = t > 6.7 ? 'vigilante-manga' : t > 5.2 ? 'vigilante-saluda' : 'vigilante';
      return {
        piezas: [
          en('vitrina'),
          en('mano-anillo', 94, 129, { eje: [0.5, 1], giro: ficha * 20 + saluda }),
          ...si(t < 1.35, en('tarjeta', Math.round(entre(92, 112, ficha)), Math.round(entre(52, 104, ficha)))),
          en('cartel', 35, 0),
          ...si(t > 3.2, en(quien, Math.round(x), t > 6.9 ? Math.round(Math.abs(Math.sin(t * 8)) * 2) : 0)),
        ],
        foco: [va(t, 3.4, 4.8, 93, 226) - va(t, 7, 8.2, 0, 133), 70],
      };
    },
  },
  {
    id: 'dos-manos', de: 37.4, dePie: 3,
    ver: (t) => {
      const ayuda = suave(parte(t, 1.9, 2.5));
      return {
        piezas: [
          en('vitrina'),
          en('mano-reloj', 128, 132, { eje: [0.72, 1], giro: -4 + Math.sin(t * (ayuda ? 4 : 11)) * 5 }),
          en('mano-anillo', Math.round(entre(66, 74, ayuda)), 134, { eje: [0.5, 1], giro: entre(-10, 20, ayuda) + Math.sin(t * 8) * 3 * ayuda }),
        ],
        foco: [95, 96], acerca: 1.25,
      };
    },
  },
  {
    id: 'familia', de: 42,
    ver: (t) => {
      const marca = t > 2.1;
      const aprieta = t > 0.6 && t < 1.5 ? Math.round(Math.sin(t * 14) * 2) : 0;
      return {
        piezas: [
          en('portal'),
          ...si(t > 4.1, en('precinto', ...PORTAL.precinto)),
          en('madre-hija', ...PORTAL.familia),
          ...si(t > 4.1, en('cabo-hombros', ...PORTAL.cabo)),
          en('empleado', PORTAL.empleado + aprieta, SUELO - 36),
        ],
        manchas: [
          { color: BLANCO, alfa: t < 1.6 ? 0 : 0.9 * (1 - parte(t, 1.6, 2)) },
          ...si<Mancha>(marca, { color: t > 3.2 ? 0xd8483e : 0xffe9a8, alfa: 1, borde: true, caja: [138, 42, 70, 66] },
            { color: t > 3.2 ? 0xd8483e : 0xffe9a8, alfa: 1, caja: [138, 30, 70, 13] }),
        ],
        foco: [172, 70],
      };
    },
  },
  { id: 'clausula', de: 47.4, ver: () => ({ piezas: [], fondo: 0x16294a }) },
  {
    id: 'la-baja', de: 52.6,
    ver: (t) => {
      const suelo = suave(parte(t, 0.5, 1.1));
      const suelta = t > 2.1;
      return {
        piezas: [
          en('portal'),
          en('precinto', ...PORTAL.precinto),
          ...(t < 0.5 ? [en('madre-hija', ...PORTAL.familia), en('cabo-hombros', ...PORTAL.cabo)] : [
            en('madre', Math.round(va(t, 1.2, 1.9, 142, 156)), 46),
            en('hija', Math.round(entre(176, 190, suelo)), Math.round(entre(50, SUELO - 32, suelo))),
            ...si(!suelta && suelo === 1, en('cabo-mano', 210, 55)),
            ...si(suelta, en('cabo-suelto', 214, 55)),
          ]),
          en('empleado', PORTAL.empleado, SUELO - 36),
        ],
        foco: [172, 70],
      };
    },
  },
  { id: 'rescate', de: 56, ver: (t) => ({ piezas: rescate(t), foco: [164, 70] }) },
  {
    id: 'rebobina', de: 59.6,
    ver: (t) => ({
      piezas: rescate(Math.max(1.95, 3.4 - t * 3.2)),
      manchas: [0, 1, 2, 3].map((n) => ({
        color: 0xdfe6ee, alfa: 0.4, caja: [0, (Math.floor(t * 16) * 23 + n * 37) % ALTO_PLANO, ANCHO_PLANO, 2 + n % 2 * 2],
      })),
      foco: [va(t, 0.35, 0.8, 164, 172), va(t, 0.35, 0.8, 70, 68)], acerca: va(t, 0.35, 0.8, 1, 1.8),
    }),
  },
  {
    id: 'fichas', de: 60.4, dePie: 2,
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
    id: 'tele', de: 71, dePie: 3,
    ver: (t) => {
      const aleja = suave(parte(t, 1.1, 2.5));
      const mano = suave(parte(t, 2.7, 3.3)) - suave(parte(t, 3.55, 4));
      return {
        piezas: [
          en(t < 3.4 ? 'vagon-tele' : 'vagon-tele-apagada'),
          // De cerca, su plano entero; al alejarse, ya es la de la pantalla.
          ...si(aleja < 0.3, en('locutora-plano', 128, 57, { eje: [0.5, 0.5], ex: 0.34, ey: 0.34, alfa: 1 - parte(aleja, 0.05, 0.3) })),
          ...si(mano > 0, en('mano', Math.round(entre(230, 146, mano)), Math.round(entre(120, 30, mano)))),
        ],
        foco: [entre(128, 150, aleja), entre(57, 62, aleja)], acerca: 1 / entre(1 / 4.6, 1, aleja),
      };
    },
  },
  {
    id: 'asientos', de: 75,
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
    id: 'carpeta', de: 76.2, dePie: 2,
    ver: (t) => {
      const aparta = billeteApartado(t + 76.2);
      const mano = suave(parte(t, 2.1, 2.5)) - parte(t, 2.95, 3.1);
      return {
        piezas: [
          en('carpeta'),
          en('foto-plaza', 124, 12),
          ...si(aparta < 1, en('billete', BILLETE.x + Math.round(aparta * 260), BILLETE.y + Math.round(aparta * 30))),
          ...si(mano > 0, en('mano', Math.round(entre(300, 236, mano) + aparta * 200), Math.round(entre(130, 76, mano) + aparta * 30))),
        ],
        foco: [172, va(t, 7.5, 7.8, 70, 50)], acerca: va(t, 7.5, 7.8, 1, 2.2),
      };
    },
  },
  {
    id: 'plaza', de: 84,
    ver: (t) => {
      const paso = (t * 0.9) % 1;
      return {
        piezas: [
          en('plaza'),
          en('luto-2', 196, 46),
          en('luto-3', 219, 50),
          en('luto-4', 207, 68),
          en('luto-1', 138 + Math.round(suave(parte(paso, 0.1, 0.6)) * 8), SUELO - 50 - (paso > 0.1 && paso < 0.6 ? 1 : 0)),
          en('panadera-bandeja', 96, SUELO - 44),
        ],
        foco: [172, 70], acerca: va(t, 0, 0.35, 1.3, 1),
      };
    },
  },
  { id: 'titulo', de: 88, ver: () => ({ piezas: [], fondo: 0x0b0e14 }) },
];

/** El centro de cada ficha. */
const FICHA_X = [104, 172, 240];
const FICHA_Y = 62;
const BILLETE = { x: 80, y: 66, ancho: 184 };
/** Cuánto se ha llevado ya la mano el billete: con él se va lo que pone. */
const billeteApartado = (t: number): number => suave(parte(t, 78.7, 79.1)) ** 1.5;

export const IDS_PLANOS = PLANOS.map(({ id, de }) => ({ id, de }));

/** Las imágenes que hacen falta: las que salen en algún momento. */
export const IMAGENES_INTRO: string[] = [...new Set(['locutora', ...Array.from({ length: DURACION * 20 }, (_, n) => n / 20)
  .flatMap((t) => verEn(t).cuadro.piezas.map((p) => p.imagen))])];

export function verEn(t: number): { id: string; alto: number; dePie: number; cuadro: Cuadro } {
  const plano = [...PLANOS].reverse().find((p) => p.de <= t) ?? PLANOS[0];
  return { id: plano.id, alto: plano.alto ?? ALTO_PLANO, dePie: plano.dePie ?? 3, cuadro: plano.ver(t - plano.de) };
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
    const corre = billeteApartado(t);
    const { sitio } = texto;
    return { ...texto, sitio: { ...sitio!, x: sitio!.x + corre * 260, y: sitio!.y + corre * 30 } };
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
