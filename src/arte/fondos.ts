/**
 * Fondos de batalla de PixelLab: qué sitio toca y cómo se adapta a cada
 * pantalla. Los preparan tools/entornos.py y tools/clasificadora.py en
 * public/assets/entornos/batalla.
 *
 * Nada se estira. A lo ancho, cada lado va pegado a su borde, el centro se
 * ensancha repitiendo pieza y lo que sobra se corta donde nadie mira; a lo
 * alto, la raya del suelo queda por encima de todos los pies y el suelo sigue
 * hasta el panel. Se pinta una vez en un lienzo: da igual con WebGL o sin él.
 */
import { MAPAS } from '../datos/mapas';
import { horaTorre } from '../historia/cosas';
import type { Casilla, IdMapa } from '../mapa/tipos';
import type { Partida } from '../progreso/progreso';

export type Sitio = 'brumalta' | 'archivo' | 'tren' | 'puesto' | 'laberinto';
export type Postura = 'apaisado' | 'vertical';
/** Columnas o filas de la lámina: de la primera, incluida, a la última, sin incluir. */
type Tramo = readonly [number, number];

export interface Fondo {
  ancho: number;
  alto: number;
  /** Fila donde empieza el suelo que se pisa. */
  suelo: number;
  /** Filas de suelo liso que se repiten, del revés cada vez, si la pantalla pide más. */
  piso: Tramo;
  /** El agua no tiene hiladas: sigue como reflejada en la última fila. */
  refleja?: boolean;
  /**
   * Cómo se ensancha: hasta dónde llega cada lado, qué se repite hacia el
   * centro y qué tapa la junta. Sin tejas, cada lado crece de ida y vuelta
   * (unas columnas y las mismas en espejo), que no deja costura.
   */
  ancha?: { izq: number; der: number; tejas?: { izq: Tramo; der: Tramo; espejo: boolean }; centro?: Tramo };
}

export const FONDOS: Record<Sitio, Record<Postura, Fondo>> = {
  brumalta: {
    apaisado: {
      ancho: 344, alto: 174, suelo: 118, piso: [160, 174],
      ancha: { izq: 124, der: 229, tejas: { izq: [124, 150], der: [200, 229], espejo: true } },
    },
    vertical: { ancho: 192, alto: 256, suelo: 187, piso: [234, 256] },
  },
  archivo: {
    apaisado: {
      ancho: 344, alto: 192, suelo: 112, piso: [140, 192], refleja: true,
      ancha: { izq: 150, der: 252 },
    },
    vertical: { ancho: 192, alto: 256, suelo: 140, piso: [160, 256], refleja: true },
  },
  tren: {
    apaisado: {
      ancho: 344, alto: 178, suelo: 87, piso: [146, 178],
      ancha: { izq: 70, der: 266, tejas: { izq: [70, 96], der: [198, 213], espejo: false }, centro: [139, 198] },
    },
    vertical: { ancho: 192, alto: 256, suelo: 143, piso: [200, 256] },
  },
  puesto: {
    apaisado: {
      ancho: 344, alto: 174, suelo: 86, piso: [150, 174],
      ancha: { izq: 70, der: 274, tejas: { izq: [70, 112], der: [226, 274], espejo: true }, centro: [112, 224] },
    },
    vertical: { ancho: 192, alto: 322, suelo: 162, piso: [290, 322] },
  },
  laberinto: {
    apaisado: { ancho: 344, alto: 202, suelo: 85, piso: [178, 202], ancha: { izq: 113, der: 205 } },
    vertical: { ancho: 192, alto: 276, suelo: 150, piso: [184, 200] },
  },
};

/** De pie, la lámina llena justo los 480 de ancho. */
const AUMENTO: Record<Postura, number> = { apaisado: 1, vertical: 2.5 };

/** La calle de abajo es la de la estación: desde ella se ve el tren parado. */
const FILA_ESTACION = 22;

/** Dónde se pelea, según por dónde ande el grupo. */
export function sitioDe({ mapa, posicion }: { mapa: IdMapa; posicion: Casilla }): Sitio {
  const { ambiente } = MAPAS[mapa];
  if (ambiente === 'archivo' || ambiente === 'tren') return ambiente;
  if (mapa !== 'brumalta') return /^(laberinto|sector)-/.test(mapa) ? 'laberinto' : 'puesto';
  return posicion.tileY >= FILA_ESTACION ? 'tren' : 'brumalta';
}

export const claveFondo = (sitio: Sitio, postura: Postura): string => `batalla-${sitio}${postura === 'vertical' ? '-vertical' : ''}`;
export const claveTorre = (postura: Postura): string => `batalla-torre${postura === 'vertical' ? '-vertical' : ''}`;
/** Cada cuadro de la torre. */
export const TORRE: Record<Postura, { ancho: number; alto: number }> = {
  apaisado: { ancho: 30, alto: 58 }, vertical: { ancho: 46, alto: 70 },
};
/** Cuadro de la tira: 6:66, 7:07 o la esfera sin hora, según cómo acabe el caso. */
export const cuadroTorre = (partida: Pick<Partida, 'desenlace'>): number => ({ '6:66': 0, '7:07': 1 })[horaTorre(partida)] ?? 2;

export const LAMINAS_BATALLA: { clave: string; ruta: string }[] = [
  ...(Object.keys(FONDOS) as Sitio[]).flatMap((s) => (['apaisado', 'vertical'] as const).map((p) => claveFondo(s, p))),
  claveTorre('apaisado'), claveTorre('vertical'),
].map((clave) => ({ clave, ruta: `assets/entornos/batalla/${clave.replace('batalla-', '')}.png` }));

/** Una tira vertical de la lámina y dónde cae. `espejo`: del revés. */
export interface Columna { desde: number; ancho: number; x: number; espejo: boolean }

/** En el orden en que se pintan: lo último tapa la junta. */
export function columnas({ ancho, ancha }: Fondo, total: number): Columna[] {
  if (!ancha) return [{ desde: Math.floor((ancho - total) / 2), ancho: total, x: 0, espejo: false }];
  const { izq, der, tejas, centro } = ancha;
  const medio = Math.floor(total / 2);
  const xDer = total - (ancho - der);
  const lados: Columna[] = [{ desde: 0, ancho: izq, x: 0, espejo: false }, { desde: der, ancho: ancho - der, x: xDer, espejo: false }];
  const salida: Columna[] = [];
  if (!tejas) {
    const [falta, dentro] = [total - ancho, der - izq];
    const x0 = izq + Math.floor(falta / 2);
    // Unas columnas y las mismas de vuelta: empieza y acaba en la que toca con lo de al lado.
    const hueco = (x: number, largo: number, columna: number, sentido: 1 | -1) => {
      const ida = Math.ceil(largo / 2);
      for (const [n, inicio] of [[ida, 0], [largo - ida, ida]]) {
        if (n) salida.push({ desde: sentido > 0 ? columna : columna - n, ancho: n, x: x + inicio, espejo: (inicio > 0) === (sentido > 0) });
      }
    };
    hueco(izq, x0 - izq, izq, 1);
    salida.push({ desde: izq, ancho: dentro, x: x0, espejo: false });
    hueco(x0 + dentro, xDer - x0 - dentro, der, -1);
    return [...salida, ...lados];
  }
  // Desde cada borde hacia el centro, y en el centro se corta.
  const { izq: [a, b], der: [c, d], espejo } = tejas;
  for (let x = izq, n = 0; x < medio; x += b - a, n++) {
    const vuelta = espejo && n % 2 === 1;
    const cabe = Math.min(b - a, medio - x);
    salida.push({ desde: vuelta ? b - cabe : a, ancho: cabe, x, espejo: vuelta });
  }
  for (let x = xDer, n = 0; x > medio; x -= d - c, n++) {
    const vuelta = espejo && n % 2 === 1;
    const cabe = Math.min(d - c, x - medio);
    salida.push({ desde: vuelta ? c : d - cabe, ancho: cabe, x: x - cabe, espejo: vuelta });
  }
  salida.push(...lados);
  if (centro) salida.push({ desde: centro[0], ancho: centro[1] - centro[0], x: medio - Math.floor((centro[1] - centro[0]) / 2), espejo: false });
  return salida;
}

export interface MedidasFondo {
  /** Lo que mide el lienzo, en píxeles de la lámina, y lo que aumenta en pantalla. */
  ancho: number;
  alto: number;
  aumento: number;
  /** Fila del lienzo donde cae la primera de la lámina: nunca por debajo del borde de arriba. */
  y0: number;
}

/**
 * Cuánto lienzo hace falta de `arr` a `aba`, con la raya del suelo en
 * `horizonte` o por encima si no, faltaría cielo.
 */
export function medidasFondo(fondo: Fondo, postura: Postura, ancho: number, arr: number, aba: number, horizonte: number): MedidasFondo {
  const aumento = AUMENTO[postura];
  return {
    ancho: Math.ceil(ancho / aumento), alto: Math.ceil((aba - arr) / aumento), aumento,
    y0: Math.min(0, Math.round((horizonte - arr) / aumento) - fondo.suelo),
  };
}

/** Pinta la lámina en un lienzo de esas medidas, y sigue el suelo hasta abajo. */
export function pintarFondoBatalla(ctx: CanvasRenderingContext2D, lamina: CanvasImageSource, fondo: Fondo, m: MedidasFondo): void {
  ctx.imageSmoothingEnabled = false;
  const tiras = columnas(fondo, m.ancho);
  const franja = (desde: number, alto: number, y: number, vuelta: boolean, cabezaAbajo = false) => {
    for (const t of tiras) {
      const espejo = t.espejo !== vuelta;
      const x = vuelta ? m.ancho - t.x - t.ancho : t.x;
      ctx.save();
      if (espejo) { ctx.translate(x * 2 + t.ancho, 0); ctx.scale(-1, 1); }
      if (cabezaAbajo) { ctx.translate(0, y * 2 + alto); ctx.scale(1, -1); }
      ctx.drawImage(lamina, t.desde, desde, t.ancho, alto, x, y, t.ancho, alto);
      ctx.restore();
    }
  };
  franja(0, fondo.alto, m.y0, false);
  const [a, b] = fondo.piso;
  for (let y = m.y0 + fondo.alto, n = 0; y < m.alto; y += b - a, n++) {
    franja(a, b - a, y, !fondo.refleja && n % 2 === 0, fondo.refleja && n % 2 === 0);
  }
}

/** La torre, justo debajo de la barra de arriba y en el centro: tapa la junta y siempre se lee la hora. */
export function pintarTorre(
  ctx: CanvasRenderingContext2D, lamina: CanvasImageSource, postura: Postura, cuadro: number, total: number, y: number,
): void {
  const { ancho, alto } = TORRE[postura];
  ctx.drawImage(lamina, cuadro * ancho, 0, ancho, alto, Math.floor(total / 2) - Math.ceil(ancho / 2), y, ancho, alto);
}
