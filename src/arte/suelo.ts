/**
 * Suelo del pueblo, pintado una vez en un lienzo a partir de las casillas.
 *
 * Cada pieza trae el borde según qué esquinas son de un suelo o de otro. Por
 * eso van a caballo entre cuatro casillas, medio paso desplazadas. Las
 * prepara tools/entornos.py con el tileset de PixelLab.
 */
export const PIEZA = 16;
export const LAMINA_SUELO = { columnas: 16, filas: 9 };

/** Primera fila de cada suelo; van cuatro, una por fase: la textura mide dos casillas. */
const FILAS: Record<string, number> = { ';': 4, ',': 0 };
const FILA_LISA = 8;
/** El andén, detrás de las ocho piezas de hierba. */
const COLUMNA_ANDEN = 8;

/** Columna de la pieza, según qué esquinas (arriba y abajo) tienen el suelo. */
export const columnaBorde = (ai: boolean, ad: boolean, bi: boolean, bd: boolean): number =>
  (ai ? 8 : 0) + (ad ? 4 : 0) + (bi ? 2 : 0) + (bd ? 1 : 0);

/** Número fijo por casilla: el mismo suelo en cada visita, sin gastar azar. */
export function ruido(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Pinta el mapa entero a `tam` píxeles por casilla. */
export function pintarSuelo(
  ctx: CanvasRenderingContext2D, piezas: CanvasImageSource, mapa: readonly string[], tam: number,
): void {
  const alto = mapa.length;
  const ancho = mapa[0].length;
  ctx.imageSmoothingEnabled = false;
  const pieza = (col: number, fila: number, x: number, y: number) =>
    ctx.drawImage(piezas, col * PIEZA, fila * PIEZA, PIEZA, PIEZA, x, y, tam, tam);
  const que = (x: number, y: number) =>
    mapa[Math.min(alto - 1, Math.max(0, y))][Math.min(ancho - 1, Math.max(0, x))];

  const fase = (x: number, y: number) => (x % 2) + (y % 2) * 2;
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      // Del derecho o del revés, de cuatro en cuatro casillas: que no se note que se repite.
      const vuelta = ruido(x >> 1, y >> 1) > 0.5 ? 4 : 0;
      pieza(vuelta + fase(x, y), FILA_LISA, x * tam, y * tam);
    }
  }
  for (const [suelo, fila] of Object.entries(FILAS)) {
    for (let y = 0; y <= alto; y++) {
      for (let x = 0; x <= ancho; x++) {
        const es = (cx: number, cy: number) => que(cx, cy) === suelo;
        const [ai, ad, bi, bd] = [es(x - 1, y - 1), es(x, y - 1), es(x - 1, y), es(x, y)];
        if (!(ai || ad || bi || bd)) continue;
        pieza(columnaBorde(ai, ad, bi, bd), fila + fase(x, y), x * tam - tam / 2, y * tam - tam / 2);
      }
    }
  }
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      if (mapa[y][x] === '=') pieza(COLUMNA_ANDEN + (x % 2), FILA_LISA, x * tam, y * tam);
      if (mapa[y][x] === 'E') pintarVia(ctx, x * tam, y * tam, tam);
    }
  }
}

/** Las vías son nuestras, con los colores del andén. */
function pintarVia(ctx: CanvasRenderingContext2D, x: number, y: number, tam: number): void {
  const u = tam / 16;
  const r = (color: string, rx: number, ry: number, rw: number, rh: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + rx * u, y + ry * u, rw * u, rh * u);
  };
  r('#161c30', 0, 0, 16, 16);
  for (const [px, py] of [[1, 1], [9, 0], [13, 7], [5, 7], [2, 14], [11, 14]]) r('#2c3856', px, py, 2, 1);
  for (const tx of [1, 9]) { r('#0d1020', tx, 2, 5, 13); r('#3a3140', tx, 2, 4, 12); }
  for (const ry of [4, 10]) { r('#0b0e1a', 0, ry + 2, 16, 1); r('#6f8fc0', 0, ry, 16, 1); r('#3b4f7c', 0, ry + 1, 16, 1); }
}
