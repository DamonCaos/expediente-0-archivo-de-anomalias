/**
 * Suelo del pueblo, pintado una vez en un lienzo a partir de las casillas.
 *
 * Las tiras del paquete traen los bordes entre hierba y otro suelo según
 * qué esquinas de la pieza son de cada uno. Por eso las piezas van a
 * caballo entre cuatro casillas, medio paso desplazadas.
 */
export const PIEZA = 32;

/** Fila de cada suelo en ground_tileset.png; la piedra va numerada al revés. */
const FILAS: Record<string, { fila: number; alReves: boolean }> = {
  ';': { fila: 1, alReves: false },
  ',': { fila: 2, alReves: true },
};

/** Columna de la pieza, según qué esquinas (arriba y abajo) tienen el suelo. */
export function columnaBorde(ai: boolean, ad: boolean, bi: boolean, bd: boolean, alReves = false): number {
  const n = (ai ? 8 : 0) + (ad ? 4 : 0) + (bi ? 2 : 0) + (bd ? 1 : 0);
  return alReves ? 15 - n : n;
}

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

  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const r = ruido(x, y);
      // Hierba lisa, casi siempre; alguna flor suelta.
      pieza(r > 0.985 ? 3 : r > 0.965 ? 2 : r > 0.5 ? 1 : 0, 0, x * tam, y * tam);
    }
  }
  for (const [suelo, { fila, alReves }] of Object.entries(FILAS)) {
    for (let y = 0; y <= alto; y++) {
      for (let x = 0; x <= ancho; x++) {
        const es = (cx: number, cy: number) => que(cx, cy) === suelo;
        const [ai, ad, bi, bd] = [es(x - 1, y - 1), es(x, y - 1), es(x - 1, y), es(x, y)];
        if (!(ai || ad || bi || bd)) continue;
        pieza(columnaBorde(ai, ad, bi, bd, alReves), fila, x * tam - tam / 2, y * tam - tam / 2);
      }
    }
  }
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      if (mapa[y][x] === '=') pieza(14 + (x % 2), 4, x * tam, y * tam);
      if (mapa[y][x] === 'E') pintarVia(ctx, x * tam, y * tam, tam);
    }
  }
}

/** Las vías son nuestras: el paquete no trae tren. */
function pintarVia(ctx: CanvasRenderingContext2D, x: number, y: number, tam: number): void {
  const u = tam / 16;
  const r = (color: string, rx: number, ry: number, rw: number, rh: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + rx * u, y + ry * u, rw * u, rh * u);
  };
  r('#4b4a57', 0, 0, 16, 16);
  for (const [px, py] of [[1, 1], [9, 0], [13, 7], [5, 7], [2, 14], [11, 14]]) r('#6a6978', px, py, 2, 1);
  for (const tx of [1, 9]) { r('#3a2430', tx, 2, 5, 13); r('#7a4f35', tx, 2, 4, 12); }
  for (const ry of [4, 10]) { r('#2a2733', 0, ry + 2, 16, 1); r('#aab4c8', 0, ry, 16, 1); r('#727c92', 0, ry + 1, 16, 1); }
}
