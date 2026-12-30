/**
 * El vagón y el Archivo inundado, pintados por código sobre lienzos: el
 * paquete de arte no trae interiores. Solo el agua sale de él
 * (water_tileset_animated.png). Una casilla son 16 píxeles.
 */
import type { Mapa } from '../mapa/tipos';
import { ruido } from './suelo';

const T = 16;
/** Lo que sobresalen los muebles por encima de su casilla. */
export const ALZADO = 8;
export const FOTOGRAMAS_AGUA = 4;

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

function baldosa(r: Rect, x: number, y: number): void {
  const n = ruido(x, y);
  r(n > 0.6 ? '#66717f' : '#606b79', 0, 0, T, T);
  r('#4d5765', 0, 15, T, 1); r('#4d5765', 15, 0, 1, T);
  r('#727e8d', 0, 0, 15, 1);
  if (n > 0.8) { r('#4d5765', 4, 5, 5, 1); r('#4d5765', 8, 6, 1, 4); }
  if (n < 0.12) { r('#57705f', 2, 11, 4, 3); r('#64806b', 3, 11, 2, 1); }
}

/** Fondo del canal: más hondo que la sala, con su escalón a la vista. */
function cauce(r: Rect, x: number, y: number, mapa: Mapa): void {
  const n = ruido(x, y);
  r(n > 0.5 ? '#414d59' : '#3d4853', 0, 0, T, T);
  r('#35404a', 0, 15, T, 1); r('#35404a', 15, 0, 1, T);
  // Con el agua fuera quedan charcos y papeles pegados.
  if (n > 0.35) { r('#4f7183', 2, 7, 11, 5); r('#4f7183', 4, 6, 7, 7); r('#6f98aa', 5, 8, 4, 1); }
  if (n > 0.85) { r('#c9c2ac', 9, 3, 5, 4); r('#8f8a78', 10, 4, 3, 1); }
  const hondo = (dx: number, dy: number) => letra(mapa, x + dx, y + dy) === 'w';
  if (!hondo(0, -1)) { r('#2a333d', 0, 0, T, 5); r('#7e8b99', 0, 0, T, 1); }
  if (!hondo(0, 1)) r('#7e8b99', 0, 14, T, 2);
  if (!hondo(-1, 0)) { r('#2a333d', 0, 0, 2, T); r('#7e8b99', 0, 0, 1, T); }
  if (!hondo(1, 0)) { r('#2a333d', 14, 0, 2, T); r('#7e8b99', 15, 0, 1, T); }
}

function charco(r: Rect, x: number, y: number, mapa: Mapa): void {
  const mojado = (dx: number, dy: number) => letra(mapa, x + dx, y + dy) === '_';
  const [izq, der, arr, aba] = [mojado(-1, 0) ? 0 : 3, mojado(1, 0) ? 0 : 3, mojado(0, -1) ? 0 : 4, mojado(0, 1) ? 0 : 3];
  r('#54788a', izq, arr, T - izq - der, T - arr - aba);
  if (izq) r('#54788a', izq - 1, arr + 2, 1, T - arr - aba - 4);
  if (der) r('#54788a', T - der, arr + 2, 1, T - arr - aba - 4);
  if (ruido(x, y) > 0.4) r('#86adbb', 5, 6, 5, 1);
  if (ruido(y, x) > 0.6) r('#86adbb', 9, 10, 3, 1);
}

/** Pared vista de frente, con la marca de hasta dónde llegó el agua. */
function muro(r: Rect, x: number, y: number): void {
  r('#7b6a58', 0, 0, T, T);
  r('#8d7b67', 0, 0, T, 1);
  r('#665746', 0, 5, T, 1); r('#665746', (x % 2) * 8, 1, 1, 4); r('#665746', 4 + (x % 2) * 8, 6, 1, 4);
  // Humedad: una raya irregular y todo lo de debajo más oscuro y verde.
  const alto = 6 + Math.floor(ruido(x, y) * 3);
  r('#56604f', 0, T - alto, T, alto); r('#a39d84', 0, T - alto, T, 1);
  r('#47513f', 3, T - 4, 6, 1); r('#3c4437', 0, T - 1, T, 1);
  if (ruido(y, x) > 0.7) r('#56604f', 11, 4, 2, T - alto - 4);
}

function muroTren(r: Rect, x: number): void {
  r('#6d4632', 0, 0, T, T); r('#8a5c40', 0, 0, T, 1);
  r('#5a3828', 0, 11, T, 1); r('#7d5038', 0, 12, T, 3); r('#3d251c', 0, 15, T, 1);
  r('#5a3828', (x % 2) * 15, 1, 1, 10);
}

/** Casillas del vagón con ventana. */
export const VENTANAS_TREN = Array.from({ length: 27 }, (_, x) => x).filter((x) => x % 4 === 2 || x % 4 === 3);

const PUERTAS: Record<string, (r: Rect) => void> = {
  D: (r) => {
    r('#3a2a20', 1, 0, 14, T); r('#6b4a33', 2, 1, 12, 15); r('#54392a', 7, 1, 1, 15);
    r('#c9a86a', 10, 8, 2, 2); r('#7d583d', 3, 2, 3, 5); r('#7d583d', 9, 2, 3, 5);
  },
  // La del Relojero: alta, oscura, con una esfera sin números.
  J: (r) => {
    r('#14131f', 0, 0, T, T); r('#2f2b47', 1, 0, 14, T); r('#1c1a2b', 7, 0, 2, T);
    r('#c9a86a', 5, 2, 6, 6); r('#e8dcc0', 6, 3, 4, 4); r('#14131f', 8, 3, 1, 2); r('#14131f', 8, 5, 2, 1);
    r('#d0605a', 2, 11, 3, 1); r('#d0605a', 11, 11, 3, 1);
  },
  S: (r) => { r('#0d1119', 0, 0, T, T); r('#2a333d', 0, 0, 2, T); r('#2a333d', 14, 0, 2, T); r('#4a5a6b', 3, 0, 10, 3); r('#303b48', 3, 3, 10, 4); },
  R: (r) => {
    r('#0d1119', 2, 2, 12, 14); r('#4a5a57', 1, 1, 14, 1);
    for (const x of [3, 6, 9, 12]) { r('#8b9aa0', x, 2, 1, 14); r('#5c6a6d', x + 1, 2, 1, 14); }
    r('#8b9aa0', 2, 8, 12, 1);
  },
};

/** Todo lo que no se levanta del suelo. Las ventanas del vagón quedan huecas. */
export function pintarInterior(ctx: Lienzo, mapa: Mapa): void {
  const tren = mapa.ambiente === 'tren';
  mapa.filas.forEach((fila, y) => [...fila].forEach((l, x) => {
    const r = pincel(ctx, x * T, y * T);
    if (esPared(l)) {
      const lateral = tren && l === 'D';
      // Solo se ve de frente la pared que da a una sala por abajo.
      if (!esPared(letra(mapa, x, y + 1)) && y < mapa.filas.length - 1 && !lateral) {
        if (tren) {
          muroTren(r, x);
          if (VENTANAS_TREN.includes(x) && x > 0 && x < 26) {
            const primera = x % 4 === 2;
            r('#3d251c', primera ? 1 : 0, 1, 15, 9);
            ctx.clearRect(x * T + (primera ? 2 : 0), y * T + 2, 14 - (primera ? 0 : 1), 7);
          }
        } else muro(r, x, y);
      } else r(tren ? '#1d1310' : '#171d27', 0, 0, T, T);
      if (lateral) { r('#3a2a20', 0, 0, T, T); r('#6b4a33', 1, 1, 14, 14); r('#c9a86a', 3, 7, 2, 3); }
      else if (l === 'S') PUERTAS.S(r);
      else if (l !== '#') PUERTAS[l](r);
      return;
    }
    if (tren) {
      r(x % 2 ? '#7a5640' : '#74513c', 0, 0, T, T); r('#5e4030', 0, 15, T, 1); r('#5e4030', 15, 0, 1, T);
      // La alfombra del pasillo.
      if (y === 3 || y === 4) {
        r('#6b2b36', 0, y === 3 ? 3 : 0, T, 13);
        r('#c9a86a', 0, y === 3 ? 4 : 11, T, 1);
        if ((x + y) % 3 === 0) r('#7f3844', 6, 6, 4, 3);
      }
      return;
    }
    if (l === 'w') cauce(r, x, y, mapa);
    else {
      baldosa(r, x, y);
      if (l === '_') charco(r, x, y, mapa);
      // Sombra al pie de la pared.
      if (esPared(letra(mapa, x, y - 1))) r('#4a5462', 0, 0, T, 3);
    }
  }));
}

// ---------- Muebles ----------

const LOMOS = ['#c9a86a', '#a06a4e', '#7d8a6a', '#9aa5b5', '#8a5a6a', '#d6cdb2'];

const MUEBLES: Record<string, (r: Rect, x: number, y: number, mapa: Mapa) => void> = {
  // Estantería de legajos, con la balda de abajo echada a perder.
  E: (r, x, y) => {
    r('#33241a', 0, -ALZADO, T, T + ALZADO); r('#5c4230', 0, -ALZADO, T, 2);
    for (const [i, base] of [0, 7, 14].entries()) {
      for (let lx = 1; lx < 15; lx += 3) {
        const n = ruido(x * 5 + lx, y * 3 + i);
        const alto = 4 + Math.floor(n * 2);
        const color = i === 2 ? '#5d6a58' : LOMOS[Math.floor(n * 97) % LOMOS.length];
        if (n > 0.12) r(color, lx, base - alto, n > 0.8 ? 3 : 2, alto);
      }
      r('#5c4230', 0, base, T, 1);
    }
    r('#8f9a86', 0, 8, T, 1); r('#26301f', 0, 15, T, 1);
  },
  M: (r, x) => {
    r('#8a6a48', 0, -5, T, 9); r('#a58259', 0, -5, T, 1); r('#5f4630', 0, 4, T, 12); r('#4a3524', x % 2 ? 0 : 15, 5, 1, 10);
    r('#56604f', 0, 11, T, 5); r('#8f9a86', 0, 11, T, 1);
  },
  A: (r) => {
    r('#8b9aa0', 1, -ALZADO, 14, T + ALZADO - 1); r('#cfd8d6', 2, -ALZADO + 1, 12, T + ALZADO - 4); r('#8b9aa0', 7, -4, 1, 15);
    r('#c0504a', 6, -5, 4, 10); r('#c0504a', 3, -2, 10, 4); r('#56604f', 1, 11, 14, 4);
  },
  // Asientos corridos del vagón: los de abajo, vistos por detrás.
  B: (r, x, y, mapa) => {
    const primera = letra(mapa, x - 1, y) !== 'B';
    if (y === 2) {
      r('#4a1f28', 0, -4, T, 18); r('#8a3a48', primera ? 1 : 0, -3, 15, 9); r('#a04c5a', primera ? 2 : 1, -2, 12, 2);
      r('#6b2b36', 0, 7, T, 6); r('#3d251c', 0, 13, T, 2);
    } else {
      r('#3d251c', 0, -2, T, 16); r('#6b2b36', primera ? 1 : 0, -1, 15, 5); r('#8a3a48', primera ? 1 : 0, 5, 15, 8); r('#4a1f28', 0, 13, T, 2);
    }
  },
};

/** Los muebles de una fila, en su propio lienzo para que se ordenen con quien anda. */
export function pintarMuebles(ctx: Lienzo, mapa: Mapa, fila: number): void {
  [...mapa.filas[fila]].forEach((l, x) => MUEBLES[l]?.(pincel(ctx, x * T, ALZADO), x, fila, mapa));
}
export const tieneMuebles = (mapa: Mapa, fila: number): boolean => [...mapa.filas[fila]].some((l) => l in MUEBLES);

/** Letras que se sabe pintar: un mapa con otra no pasa los tests. */
export const LETRAS_INTERIOR = new Set([...EN_PARED, ...Object.keys(MUEBLES), ...'._wC']);

// ---------- Agua ----------

/** El agua honda de todo el mapa en un fotograma: más clara en la orilla. */
export function pintarAgua(ctx: Lienzo, piezas: CanvasImageSource, mapa: Mapa, fotograma: number): void {
  ctx.imageSmoothingEnabled = false;
  mapa.filas.forEach((fila, y) => [...fila].forEach((l, x) => {
    if (l !== 'w') return;
    ctx.drawImage(piezas, 0, fotograma * 32, 32, 32, x * T, y * T, T, T);
    const r = pincel(ctx, x * T, y * T);
    const seco = (dx: number, dy: number) => letra(mapa, x + dx, y + dy) !== 'w';
    // Donde no hay orilla cerca, no se ve el fondo.
    if (![[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => seco(dx, dy))) r('rgba(12,26,44,0.38)', 0, 0, T, T);
    const brillo = 'rgba(196,228,232,0.75)';
    const fase = (fotograma + x + y) % FOTOGRAMAS_AGUA;
    if (seco(0, -1)) { r('rgba(12,26,44,0.55)', 0, 0, T, 2); r(brillo, fase * 3, 2, 6, 1); }
    if (seco(0, 1)) r(brillo, 9 - fase * 3, 15, 6, 1);
    if (seco(-1, 0)) r(brillo, 0, fase * 3, 1, 5);
    if (seco(1, 0)) r(brillo, 15, 10 - fase * 3, 1, 5);
  }));
}
