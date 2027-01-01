/**
 * El vagón y el Archivo inundado, sobre lienzos. Paredes, muebles, tarima y
 * agua salen de los interiores de PixelLab (tools/entornos.py); lo que allí
 * solo viene en diagonal —losas, asientos, puertas— se pinta aquí con sus
 * colores. Una casilla son 16 píxeles.
 */
import type { Mapa } from '../mapa/tipos';
import { ruido } from './suelo';

const T = 16;
/** Lo que sobresalen los muebles por encima de su casilla. */
export const ALZADO = 16;
export const FOTOGRAMAS_AGUA = 4;

/** Las piezas, con lo que mide cada una. En public/assets/entornos/interiores. */
export const PIEZAS_INTERIOR = {
  muro: [48, 32], 'muro-reloj': [272, 90], archivadores: [96, 32], libreria: [32, 32], cajonera: [32, 32],
  mostrador: [32, 24], farol: [10, 19], lampara: [11, 20], agua: [64, 128], 'pared-tren': [64, 62], tarima: [48, 29],
} as const;
export type PiezaInterior = keyof typeof PIEZAS_INTERIOR;
export const claveInterior = (pieza: PiezaInterior): string => `interior-${pieza}`;
/** Quien pinta pide cada pieza por su nombre. */
export type Piezas = (pieza: PiezaInterior) => CanvasImageSource;

/** Lo que asoma por encima del mapa: el portaequipajes del vagón y el gran reloj de la antesala. */
export const SOBRE_EL_MAPA: Partial<Record<string, number>> = { tren: 30, vagon: 30, antesala: 58 };

/** Dónde hay farol en la pared, en píxeles del mapa. Con ellos van sus luces. */
const COLGADOS: Partial<Record<string, [number, number][]>> = {
  recepcion: [[136, 14], [200, 14], [296, 14]],
  deposito: [[88, 14], [216, 14], [280, 14], [408, 14]],
};
/** El primero del vagón y cada cuánto se repiten: van en la propia pared. */
const FAROL_TREN = { x: 79, cada: 64, y: 9 };
/** Todas las llamas de una sala: faroles, y las que trae el muro del reloj. */
export function llamas(mapa: Mapa): [number, number][] {
  if (mapa.ambiente === 'tren') {
    const hasta = mapa.filas[0].length * T - T;
    return Array.from({ length: Math.ceil((hasta - FAROL_TREN.x) / FAROL_TREN.cada) }, (_, i) => [FAROL_TREN.x + i * FAROL_TREN.cada, FAROL_TREN.y]);
  }
  if (mapa.id === 'antesala') return [[217, 6]];
  return COLGADOS[mapa.id] ?? [];
}

type Lienzo = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, ancho: number, alto: number) => void;

const pincel = (ctx: Lienzo, ox: number, oy: number): Rect => (color, x, y, ancho, alto) => {
  ctx.fillStyle = color;
  ctx.fillRect(ox + x, oy + y, ancho, alto);
};
const letra = (mapa: Mapa, x: number, y: number): string => mapa.filas[y]?.[x] ?? '#';
/** Lo que está empotrado en la pared: se pinta con ella. */
const EN_PARED = '#DJSR';
const esPared = (l: string): boolean => EN_PARED.includes(l);

// ---------- Suelo y paredes ----------

/** Losas de dos casillas, a matajunta. */
function baldosa(r: Rect, x: number, y: number): void {
  const izquierda = (x + y) % 2 === 0;
  const n = ruido((x + (y % 2)) >> 1, y);
  r(n > 0.66 ? '#23424a' : n > 0.33 ? '#203c44' : '#1c363f', 0, 0, T, T);
  r('#2d5159', 0, 0, T, 1); r('#10232c', 0, 15, T, 1);
  if (izquierda) { r('#10232c', 0, 0, 1, T); r('#2d5159', 1, 1, 1, 5); }
  // Desgaste: motas y alguna grieta.
  const m = ruido(x * 3, y * 5);
  r('#19303a', 2 + Math.floor(m * 9), 4 + Math.floor(n * 8), 3, 1);
  r('#2a4a53', 3 + Math.floor(n * 9), 3 + Math.floor(m * 9), 2, 1);
  if (m > 0.86) { r('#10232c', 4, 5, 5, 1); r('#10232c', 8, 6, 1, 4); r('#10232c', 9, 10, 3, 1); }
  if (m < 0.1) { r('#2b4a3c', 2, 11, 5, 3); r('#37604a', 3, 11, 2, 1); }
}

/** Fondo del canal: más hondo que la sala, con su escalón a la vista. */
function cauce(r: Rect, x: number, y: number, mapa: Mapa): void {
  const n = ruido(x, y);
  r(n > 0.5 ? '#122a35' : '#0f2530', 0, 0, T, T);
  r('#0b1c26', 0, 15, T, 1); r('#0b1c26', 15, 0, 1, T);
  // Con el agua fuera quedan charcos y papeles pegados.
  if (n > 0.35) { r('#1f4a57', 2, 7, 11, 5); r('#1f4a57', 4, 6, 7, 7); r('#3f7a83', 5, 8, 4, 1); }
  if (n > 0.85) { r('#8d9382', 9, 3, 5, 4); r('#5f675c', 10, 4, 3, 1); }
  const hondo = (dx: number, dy: number) => letra(mapa, x + dx, y + dy) === 'w';
  if (!hondo(0, -1)) { r('#070f18', 0, 0, T, 6); r('#3f6a70', 0, 0, T, 1); r('#1c363f', 0, 1, T, 2); }
  if (!hondo(0, 1)) r('#3f6a70', 0, 14, T, 2);
  if (!hondo(-1, 0)) { r('#070f18', 0, 0, 2, T); r('#3f6a70', 0, 0, 1, T); }
  if (!hondo(1, 0)) { r('#070f18', 14, 0, 2, T); r('#3f6a70', 15, 0, 1, T); }
}

function charco(r: Rect, x: number, y: number, mapa: Mapa): void {
  const mojado = (dx: number, dy: number) => letra(mapa, x + dx, y + dy) === '_';
  const [izq, der, arr, aba] = [mojado(-1, 0) ? 0 : 3, mojado(1, 0) ? 0 : 3, mojado(0, -1) ? 0 : 4, mojado(0, 1) ? 0 : 3];
  r('#285f68', izq, arr, T - izq - der, T - arr - aba);
  if (izq) r('#285f68', izq - 1, arr + 2, 1, T - arr - aba - 4);
  if (der) r('#285f68', T - der, arr + 2, 1, T - arr - aba - 4);
  if (arr) r('#17323c', izq, arr, T - izq - der, 1);
  if (ruido(x, y) > 0.4) r('#4a868c', 5, 7, 6, 1);
  if (ruido(y, x) > 0.6) r('#4a868c', 9, 10, 3, 1);
}

/** Muro de frente. Con hueco encima, el doble de alto; abajo, la marca de hasta dónde llegó el agua. */
function muro(ctx: Lienzo, piezas: Piezas, mapa: Mapa, x: number, y: number): void {
  const doble = y > 0 && letra(mapa, x, y - 1) === '#';
  const [ancho, alto] = PIEZAS_INTERIOR.muro;
  const deAlto = doble ? alto : T;
  const oy = (y + 1) * T - deAlto;
  ctx.drawImage(piezas('muro'), (x * T) % ancho, alto - deAlto, T, deAlto, x * T, oy, T, deAlto);
  const r = pincel(ctx, x * T, y * T);
  const marca = 7 - Math.floor(ruido(x, y) * 3);
  r('rgba(4,14,20,0.45)', 0, marca, T, T - marca); r('rgba(96,150,140,0.4)', 0, marca, T, 1);
  r('#050b12', 0, 15, T, 1);
  if (doble) { r('#2d5159', 0, -T, T, 1); r('#050b12', 0, 1 - T, T, 1); }
}

/** Lo alto de los muros, visto desde arriba: solo junto a las salas. Donde el muro de debajo es doble, él lo tapa. */
function grosor(r: Rect, mapa: Mapa, x: number, y: number): void {
  const sala = (dx: number, dy: number) => !esPared(letra(mapa, x + dx, y + dy));
  if (![-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => sala(dx, dy)))) return;
  r('#0c1922', 0, 0, T, T);
  if (ruido(x, y) > 0.5) r('#10222c', 3, 6, 7, 1);
  if (sala(1, 0)) r('#2d5159', 15, 0, 1, T);
  if (sala(-1, 0)) r('#2d5159', 0, 0, 1, T);
  if (sala(0, -1)) { r('#2d5159', 0, 0, T, 1); r('#05080f', 0, 1, T, 2); }
}

const PUERTAS: Record<string, (r: Rect) => void> = {
  D: (r) => {
    r('#070a12', 0, -8, T, 24); r('#2d5159', 0, -9, T, 1); r('#4a3428', 2, -6, 12, 22); r('#382720', 7, -6, 1, 22);
    r('#5c4232', 3, -4, 3, 8); r('#5c4232', 9, -4, 3, 8); r('#5c4232', 3, 7, 3, 7); r('#5c4232', 9, 7, 3, 7); r('#c08a4a', 11, 5, 2, 2);
  },
  // La del Relojero: alta, oscura, con una esfera sin números.
  J: (r) => {
    r('#07070f', 0, -2, T, 18); r('#26223a', 1, -1, 14, 17); r('#141222', 7, -1, 2, 17);
    r('#c9a86a', 5, 1, 6, 6); r('#e8dcc0', 6, 2, 4, 4); r('#14131f', 8, 2, 1, 2); r('#14131f', 8, 4, 2, 1);
    r('#a84a46', 2, 11, 3, 1); r('#a84a46', 11, 11, 3, 1);
  },
  S: (r) => { r('#05080f', 0, 0, T, T); r('#1c363f', 0, 0, 2, T); r('#1c363f', 14, 0, 2, T); r('#2d5159', 3, 0, 10, 3); r('#1c363f', 3, 3, 10, 4); },
  R: (r) => {
    r('#05080f', 2, 2, 12, 14); r('#2d5159', 1, 1, 14, 1);
    for (const x of [3, 6, 9, 12]) { r('#6d7f80', x, 2, 1, 14); r('#3a484c', x + 1, 2, 1, 14); }
    r('#6d7f80', 2, 8, 12, 1);
  },
};

/** El suelo y la pared del vagón, corridos de punta a punta. Los cristales dejan ver lo que pasa detrás. */
function pintarVagon(ctx: Lienzo, piezas: Piezas, ancho: number, sobre: number): void {
  const [aw, ah] = PIEZAS_INTERIOR.tarima;
  for (let y = 2 * T; y < 6 * T; y += ah) {
    for (let x = T; x < ancho - T; x += aw) {
      const [w, h] = [Math.min(aw, ancho - T - x), Math.min(ah, 6 * T - y)];
      ctx.drawImage(piezas('tarima'), 0, 0, w, h, x, y, w, h);
    }
  }
  const r = pincel(ctx, 0, 0);
  // La alfombra del pasillo.
  r('#1d0f1c', T, 50, ancho - 2 * T, 28); r('#4d2430', T, 51, ancho - 2 * T, 26);
  r('#8a4a30', T, 53, ancho - 2 * T, 1); r('#8a4a30', T, 74, ancho - 2 * T, 1);
  for (let x = T + 8; x < ancho - T - 8; x += 24) { r('#6b3434', x, 62, 8, 4); r('#6b3434', x + 2, 60, 4, 8); r('#8a4a30', x + 3, 63, 2, 2); }
  const [pw, ph] = PIEZAS_INTERIOR['pared-tren'];
  const primera = FAROL_TREN.x - 31 - pw;
  for (let x = primera; x < ancho; x += pw) {
    const desde = Math.max(T, x);
    const hasta = Math.min(ancho - T, x + pw);
    if (hasta > desde) ctx.drawImage(piezas('pared-tren'), desde - x, 0, hasta - desde, ph, desde, -sobre, hasta - desde, ph);
  }
  r('rgba(5,4,12,0.5)', T, 32, ancho - 2 * T, 4);
  // El canto de la caja del vagón, que es lo que se ve de él.
  r('#3a4258', T - 3, -sobre, 3, 6 * T + sobre + 3); r('#3a4258', ancho - T, -sobre, 3, 6 * T + sobre + 3); r('#3a4258', T - 3, 6 * T, ancho - 2 * T + 6, 4);
  r('#8a4a30', T - 3, 6 * T, ancho - 2 * T + 6, 1); r('#0a0a14', T - 3, 6 * T + 4, ancho - 2 * T + 6, 5);
}

/**
 * Todo lo que no se levanta del suelo. El lienzo empieza `SOBRE_EL_MAPA` píxeles
 * por encima de la primera fila, para lo que asoma.
 */
export function pintarInterior(ctx: Lienzo, piezas: Piezas, mapa: Mapa): void {
  const tren = mapa.ambiente === 'tren';
  const sobre = SOBRE_EL_MAPA[mapa.id] ?? 0;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(0, sobre);
  if (tren) pintarVagon(ctx, piezas, mapa.filas[0].length * T, sobre);
  mapa.filas.forEach((fila, y) => [...fila].forEach((l, x) => {
    const r = pincel(ctx, x * T, y * T);
    if (tren) {
      if (l === 'D') { r('#070a12', 0, -4, T, 20); r('#4a3428', 1, -3, 14, 18); r('#5c4232', 3, -1, 10, 6); r('#c08a4a', 3, 8, 2, 3); }
      return;
    }
    if (esPared(l)) {
      // Solo se ve de frente la pared que da a una sala por abajo.
      const deFrente = y < mapa.filas.length - 1 && !esPared(letra(mapa, x, y + 1));
      if (deFrente) muro(ctx, piezas, mapa, x, y);
      else grosor(r, mapa, x, y);
      if (l !== '#') PUERTAS[l](r);
      return;
    }
    if (l === 'w') cauce(r, x, y, mapa);
    else {
      baldosa(r, x, y);
      if (l === '_') charco(r, x, y, mapa);
      // Sombra al pie de la pared.
      if (esPared(letra(mapa, x, y - 1))) { r('rgba(4,10,16,0.6)', 0, 0, T, 3); r('rgba(4,10,16,0.3)', 0, 3, T, 3); }
    }
  }));
  if (mapa.id === 'antesala') {
    ctx.drawImage(piezas('muro-reloj'), 0, 2 * T - PIEZAS_INTERIOR['muro-reloj'][1]);
    mapa.filas[1].split('').forEach((l, x) => { if (l !== '#') PUERTAS[l](pincel(ctx, x * T, T)); });
  }
  for (const [x, y] of COLGADOS[mapa.id] ?? []) ctx.drawImage(piezas('farol'), x - 5, y - 11);
}

// ---------- Muebles ----------

/** Cuántas casillas seguidas del mismo mueble hay a la izquierda. */
function desdeElBorde(mapa: Mapa, x: number, y: number): number {
  let n = 0;
  while (letra(mapa, x - n - 1, y) === letra(mapa, x, y)) n++;
  return n;
}

type Mueble = (r: Rect, ctx: Lienzo, piezas: Piezas, mapa: Mapa, x: number, y: number) => void;
const MUEBLES: Record<string, Mueble> = {
  // Archivadores; de cuando en cuando, una librería o una cajonera de otra época.
  E: (r, ctx, piezas, mapa, x, y) => {
    const n = desdeElBorde(mapa, x, y);
    const suelta = letra(mapa, x - n + 1, y) !== 'E';
    const par = n >> 1;
    const cual = ruido((x - n) * 7 + par, y * 3);
    const entera = letra(mapa, x - (n % 2) + 1, y) === 'E';
    const pieza: PiezaInterior = suelta || !entera || cual < 0.6 ? 'archivadores' : cual < 0.8 ? 'libreria' : 'cajonera';
    const col = pieza === 'archivadores' ? (n + Math.floor(ruido(x - n, y) * 6)) % 6 : n % 2;
    ctx.drawImage(piezas(pieza), col * T, 0, T, 32, x * T, 0, T, 32);
    if (n === 0) r('#05070d', 0, -T, 1, 32);
    if (letra(mapa, x + 1, y) !== 'E') r('#05070d', 15, -T, 1, 32);
    r('#05070d', 0, -T, T, 1);
    if (mapa.ambiente === 'tren') return;
    // Hasta aquí llegó el agua.
    r('rgba(20,52,50,0.45)', 0, 8, T, 8); r('rgba(96,150,140,0.45)', 0, 8, T, 1); r('#05070d', 0, 15, T, 1);
  },
  M: (r, ctx, piezas, mapa, x, y) => {
    const n = desdeElBorde(mapa, x, y);
    ctx.drawImage(piezas('mostrador'), (n === 1 ? 1 : 0) * T, 0, T, 24, x * T, ALZADO - 8, T, 24);
    if (n === 0) r('#05070d', 0, -8, 1, 24);
    if (letra(mapa, x + 1, y) !== 'M') { r('#05070d', 15, -8, 1, 24); ctx.drawImage(piezas('lampara'), x * T + 2, ALZADO - 20); }
    r('rgba(20,52,50,0.45)', 0, 9, T, 7); r('rgba(96,150,140,0.45)', 0, 9, T, 1);
  },
  A: (r) => {
    r('#05070d', 0, -13, T, 29); r('#5f7276', 1, -12, 14, 27); r('#93a5a3', 2, -11, 12, 24); r('#5f7276', 7, -10, 1, 22);
    r('#a5443f', 6, -8, 4, 10); r('#a5443f', 3, -5, 10, 4); r('#2f5552', 1, 10, 14, 5);
  },
  // Asientos corridos del vagón: los de abajo, vistos por detrás.
  B: (r, _ctx, _piezas, mapa, x, y) => {
    const n = desdeElBorde(mapa, x, y);
    const [a, b] = [n === 0 ? 1 : 0, letra(mapa, x + 1, y) !== 'B' ? 1 : 0];
    const ancho = T - a - b;
    r('#06060e', 0, -9, T, 25);
    if (y === 2) {
      r('#b5653a', a, -8, ancho, 1); r('#4a3040', a, -7, ancho, 10); r('#5f3d48', a + 1, -6, ancho - 2, 2);
      r('#2c1c2c', a, 1, ancho, 2); r('#6a4450', a, 4, ancho, 6); r('#85584f', a + 1, 4, ancho - 2, 1); r('#2c1c2c', a, 10, ancho, 4);
      r('#4a3040', a + 4, -2, 1, 1); r('#2c1c2c', a + 7, -3, 2, 1);
    } else {
      r('#b5653a', a, -8, ancho, 1); r('#7d4a38', a, -7, ancho, 1); r('#33222f', a, -6, ancho, 20); r('#432c3a', a + 2, -4, ancho - 4, 15);
      r('#33222f', a + 3, -3, ancho - 6, 13);
    }
    if (a) r('#8a4a30', 0, -6, 2, 19);
    if (b) r('#8a4a30', 14, -6, 2, 19);
  },
};

/** Los muebles de una fila, en su propio lienzo para que se ordenen con quien anda. */
export function pintarMuebles(ctx: Lienzo, piezas: Piezas, mapa: Mapa, fila: number): void {
  ctx.imageSmoothingEnabled = false;
  [...mapa.filas[fila]].forEach((l, x) => MUEBLES[l]?.(pincel(ctx, x * T, ALZADO), ctx, piezas, mapa, x, fila));
}
export const tieneMuebles = (mapa: Mapa, fila: number): boolean => [...mapa.filas[fila]].some((l) => l in MUEBLES);

/** Letras que se sabe pintar: un mapa con otra no pasa los tests. */
export const LETRAS_INTERIOR = new Set([...EN_PARED, ...Object.keys(MUEBLES), ...'._wC']);

// ---------- Agua ----------

const ORILLAS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

/** El agua honda de todo el mapa en un fotograma: más clara en la orilla. */
export function pintarAgua(ctx: Lienzo, piezas: Piezas, mapa: Mapa, fotograma: number): void {
  ctx.imageSmoothingEnabled = false;
  mapa.filas.forEach((fila, y) => [...fila].forEach((l, x) => {
    if (l !== 'w') return;
    // La lámina abarca 4×2 casillas; las filas de dos en dos, corridas, para que no se vea la repetición.
    ctx.drawImage(piezas('agua'), ((x + (y >> 1)) % 4) * T, fotograma * 32 + (y % 2) * T, T, T, x * T, y * T, T, T);
    const r = pincel(ctx, x * T, y * T);
    const seco = (dx: number, dy: number) => letra(mapa, x + dx, y + dy) !== 'w';
    // Lejos de la orilla no se ve el fondo: más oscuro, y por escalones para que no salgan cuadros.
    const honda = (dx: number, dy: number) => !seco(dx, dy) && ORILLAS.every(([ox, oy]) => letra(mapa, x + dx + ox, y + dy + oy) === 'w');
    if (honda(0, 0)) {
      for (const paso of [0, 3, 6]) {
        const [izq, der, arr, aba] = [honda(-1, 0), honda(1, 0), honda(0, -1), honda(0, 1)].map((h) => (h ? 0 : paso));
        r('rgba(6,20,34,0.14)', izq, arr, T - izq - der, T - arr - aba);
      }
    }
    const brillo = 'rgba(118,184,180,0.8)';
    const fase = (fotograma + x + y) % FOTOGRAMAS_AGUA;
    if (seco(0, -1)) { r('rgba(5,14,24,0.6)', 0, 0, T, 2); r(brillo, fase * 3, 2, 6, 1); }
    if (seco(0, 1)) r(brillo, 9 - fase * 3, 15, 6, 1);
    if (seco(-1, 0)) r(brillo, 0, fase * 3, 1, 5);
    if (seco(1, 0)) r(brillo, 15, 10 - fase * 3, 1, 5);
  }));
}
