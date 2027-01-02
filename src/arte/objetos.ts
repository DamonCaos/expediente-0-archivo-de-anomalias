/** Dibujos sueltos por código: papeles, compuertas y lo demás que el paquete no trae. */
import type Phaser from 'phaser';

type Lapiz = Phaser.GameObjects.Graphics;
type Dibujo = { ancho: number; alto: number; pintar: (g: Lapiz) => void };

const r = (g: Lapiz, color: number, x: number, y: number, w: number, h: number, alfa = 1) => {
  g.fillStyle(color, alfa); g.fillRect(x, y, w, h);
};

/** Compuerta: marco, chapa y volante. Con la chapa arriba, pasa el agua. */
const compuerta = (abierta: boolean) => (g: Lapiz) => {
  r(g, 0x1e242b, 1, 2, 18, 22); r(g, 0x424c4e, 1, 2, 2, 22); r(g, 0x424c4e, 17, 2, 2, 22); r(g, 0x646e73, 1, 2, 18, 2);
  if (abierta) { r(g, 0x385b6e, 4, 13, 12, 11); r(g, 0x708f95, 6, 14, 1, 10); r(g, 0x708f95, 11, 13, 1, 11); r(g, 0x708f95, 14, 15, 1, 8); }
  r(g, 0x646e73, 4, abierta ? 5 : 11, 12, abierta ? 7 : 12); r(g, 0x4e575a, 4, abierta ? 11 : 22, 12, 1);
  g.lineStyle(2, abierta ? 0x90784c : 0x8a3935); g.strokeCircle(10, 6, 5);
  r(g, 0xa7a397, 9, 5, 2, 2);
};

/** Una mesa baja, con las dos tazas de la hija del jefe o con sus marcas. */
const mesa = (tazas: boolean) => (g: Lapiz) => {
  r(g, 0x241912, 1, 8, 22, 4); r(g, 0x634c33, 2, 7, 20, 3); r(g, 0x422f22, 3, 12, 2, 9); r(g, 0x422f22, 19, 12, 2, 9); r(g, 0x3a2a20, 3, 11, 18, 2);
  for (const x of [5, 14]) {
    if (!tazas) { r(g, 0x3a2a20, x, 8, 4, 1); continue; }
    r(g, 0x8f8a78, x, 2, 5, 6); r(g, 0xe8e3d3, x, 2, 4, 5); r(g, 0x3a2014, x + 1, 2, 3, 1); r(g, 0xe8e3d3, x + 5, 3, 1, 3);
  }
};

/** El torno del control: dos postes y una barra, echada o levantada. */
const torno = (abierto: boolean) => (g: Lapiz) => {
  for (const x of [0, 17]) { r(g, 0x14262c, x, 4, 5, 20); r(g, 0x2f5a58, x + 1, 5, 3, 18); r(g, 0x4f8f80, x, 2, 5, 3); }
  r(g, abierto ? 0x6fe08a : 0xe08a3a, 1, 3, 3, 1); r(g, abierto ? 0x6fe08a : 0xe08a3a, 18, 3, 3, 1);
  if (abierto) { r(g, 0x14262c, 4, 8, 3, 12); r(g, 0xc8bfa8, 5, 9, 1, 10); return; }
  r(g, 0x14262c, 4, 9, 14, 4); r(g, 0xc8bfa8, 4, 10, 14, 2);
  for (const x of [6, 11, 15]) r(g, 0x8a3935, x, 10, 2, 2);
  r(g, 0x14262c, 4, 16, 14, 3); r(g, 0x8f8a78, 4, 17, 14, 1);
};

/** Una bolsa blanda, con la cremallera de lado a lado: echada hasta arriba, o abierta y vacía. */
const bolsa = (abierta: boolean) => (g: Lapiz) => {
  r(g, 0x0c1018, 2, abierta ? 9 : 4, 30, abierta ? 9 : 14); r(g, 0x0c1018, 0, abierta ? 12 : 8, 34, abierta ? 5 : 8);
  r(g, 0x35435f, 2, abierta ? 12 : 8, 30, abierta ? 5 : 8); r(g, 0x35435f, 4, abierta ? 10 : 5, 26, 3); r(g, 0x4c5f84, 5, abierta ? 10 : 5, 22, 1);
  r(g, 0x232e45, 2, abierta ? 15 : 14, 30, 2);
  if (abierta) { r(g, 0x0c1018, 8, 10, 18, 3); r(g, 0xc9a86a, 7, 13, 20, 1); return; }
  for (let x = 5; x < 29; x += 2) r(g, 0xc9a86a, x, 9, 1, 1);
  for (let x = 6; x < 29; x += 2) r(g, 0xa7a397, x, 10, 1, 1);
  r(g, 0xe8e3d3, 29, 9, 2, 4); r(g, 0x8f8a78, 11, 2, 1, 4); r(g, 0x8f8a78, 22, 2, 1, 4); r(g, 0x8f8a78, 11, 1, 12, 1);
};

/** El letrero de una boca de la cinta: una flecha hacia abajo, del color de la boca. */
const letreroBoca = (color: number) => (g: Lapiz) => {
  r(g, 0x0c171c, 0, 0, 16, 18); r(g, 0x1b343a, 1, 1, 14, 16); r(g, color, 2, 2, 12, 2);
  r(g, color, 7, 6, 2, 5); g.fillStyle(color); g.fillTriangle(4, 11, 12, 11, 8, 15);
};

/** Siluetas de cabeza y hombros, del derecho: `o`, los ojos. En el agua se pintan del revés. */
const SILUETAS = {
  nadie: ['...###...', '..#####..', '..#o#o#..', '..#####..', '...###...', '.#######.', '#########', '#########', '#########', '#########'],
  // La mano, por encima del sombrero.
  sombrero: [
    '..#####..##', '..#####..##', '#########.#', '..#o#o#...#', '..#####...#', '...###...##', '.#########.', '##########.', '#########..', '#########..',
  ],
  menudo: ['..###..', '.#####.', '.#o#o#.', '.#####.', '..###..', '.#####.', '#######', '#######'],
};
const reflejos = (...quienes: (keyof typeof SILUETAS)[]) => (g: Lapiz) => quienes.forEach((quien, i) =>
  [...SILUETAS[quien]].reverse().forEach((fila, y) => [...fila].forEach((punto, x) => {
    if (punto !== '.') r(g, punto === 'o' ? 0xc4dbe8 : 0x101c33, i * 10 + x, y, 1, 1, punto === 'o' ? 0.9 : 0.85);
  })));

export const OBJETOS_MAPA: Record<string, Dibujo> = {
  nota: { ancho: 14, alto: 15, pintar: (g) => { r(g, 0xe8e3d3, 2, 1, 10, 13); r(g, 0xc9a86a, 4, 4, 6, 1); r(g, 0xc9a86a, 4, 7, 6, 1); r(g, 0xc9a86a, 4, 10, 4, 1); } },
  'reflejo-uno': { ancho: 7, alto: 8, pintar: reflejos('menudo') },
  'reflejo-fila': { ancho: 29, alto: 10, pintar: reflejos('nadie', 'nadie', 'nadie') },
  'reflejo-fila-varela': { ancho: 31, alto: 10, pintar: reflejos('nadie', 'nadie', 'sombrero') },
  /** Papel que flota: sin más. */
  papel: { ancho: 8, alto: 6, pintar: (g) => { r(g, 0x8f8a78, 1, 1, 7, 5); r(g, 0xe0d9c4, 0, 0, 7, 5); r(g, 0xa9a48f, 1, 1, 4, 1); r(g, 0xa9a48f, 1, 3, 5, 1); } },
  // El mismo, a media luz, para los que van a la deriva detrás del combate.
  'papel-sombra': { ancho: 8, alto: 6, pintar: (g) => { r(g, 0x565955, 1, 1, 7, 5); r(g, 0x878c8b, 0, 0, 7, 5); r(g, 0x666a65, 1, 1, 4, 1); r(g, 0x666a65, 1, 3, 5, 1); } },
  libro: { ancho: 18, alto: 14, pintar: (g) => { r(g, 0x5a2430, 0, 2, 18, 12); r(g, 0xe8e3d3, 1, 1, 8, 11); r(g, 0xdcd5bf, 9, 1, 8, 11); r(g, 0x8f8a78, 9, 1, 1, 11); for (const y of [3, 5, 7, 9]) { r(g, 0x77819a, 2, y, 6, 1); r(g, 0x77819a, 11, y, 5, 1); } } },
  expediente: { ancho: 18, alto: 15, pintar: (g) => { r(g, 0x9a7a45, 0, 2, 18, 13); r(g, 0xc9a86a, 0, 3, 18, 11); r(g, 0xc9a86a, 1, 1, 7, 3); r(g, 0xe8e3d3, 4, 6, 10, 4); r(g, 0xc0504a, 5, 8, 8, 1); r(g, 0x6b2b36, 8, 3, 1, 11); } },
  caja: { ancho: 18, alto: 17, pintar: (g) => { r(g, 0x422f22, 0, 3, 18, 14); r(g, 0x634c33, 1, 4, 16, 12); r(g, 0x422f22, 1, 9, 16, 1); r(g, 0xa19c8d, 3, 0, 5, 5); r(g, 0x90784c, 9, 1, 5, 4); r(g, 0xa7a397, 6, 11, 6, 3); } },
  'reloj-pie': {
    ancho: 20, alto: 42, pintar: (g) => {
      r(g, 0x241912, 1, 2, 18, 40); r(g, 0x422f22, 2, 3, 16, 38); r(g, 0x241912, 4, 21, 12, 17); r(g, 0x634c33, 0, 0, 20, 3);
      g.fillStyle(0x90784c); g.fillCircle(10, 12, 8); g.fillStyle(0xa79e8a); g.fillCircle(10, 12, 6);
      r(g, 0x90784c, 9, 22, 1, 10); g.fillStyle(0x90784c); g.fillCircle(10, 33, 3); r(g, 0x1b2216, 1, 39, 18, 3);
    },
  },
  'compuerta-abierta': { ancho: 20, alto: 24, pintar: compuerta(true) },
  'compuerta-cerrada': { ancho: 20, alto: 24, pintar: compuerta(false) },
  'torno-abierto': { ancho: 22, alto: 24, pintar: torno(true) },
  'torno-cerrado': { ancho: 22, alto: 24, pintar: torno(false) },
  /** Las puertas de las bifurcaciones: todas iguales, para que solo cuente lo que pone encima. */
  'puerta-pasillo': {
    ancho: 24, alto: 34, pintar: (g) => {
      r(g, 0x0c171c, 0, 0, 24, 34); r(g, 0x4f8f80, 1, 1, 22, 2); r(g, 0x2f5a58, 1, 3, 2, 31); r(g, 0x2f5a58, 21, 3, 2, 31);
      r(g, 0x1b343a, 4, 4, 16, 30); r(g, 0x26484c, 5, 5, 14, 28); r(g, 0x14262c, 7, 8, 10, 8); r(g, 0x0c171c, 8, 9, 8, 6);
      r(g, 0x1b343a, 7, 20, 10, 11); r(g, 0xc9a86a, 16, 18, 2, 3); r(g, 0x90784c, 16, 20, 2, 1);
    },
  },
  'bolsa-cerrada': { ancho: 34, alto: 18, pintar: bolsa(false) },
  'bolsa-abierta': { ancho: 34, alto: 18, pintar: bolsa(true) },
  'boca-roja': { ancho: 16, alto: 18, pintar: letreroBoca(0xd0564a) },
  'boca-azul': { ancho: 16, alto: 18, pintar: letreroBoca(0x5a8fd0) },
  'boca-verde': { ancho: 16, alto: 18, pintar: letreroBoca(0x6fbf6a) },
  /** La del desvío de la cinta: un pie, una ranura y tres luces. */
  palanca: {
    ancho: 18, alto: 30, pintar: (g) => {
      r(g, 0x0c171c, 1, 12, 16, 18); r(g, 0x2f5a58, 2, 13, 14, 16); r(g, 0x14262c, 4, 15, 10, 4);
      r(g, 0x0c171c, 8, 3, 3, 14); r(g, 0xa7a397, 9, 4, 1, 12); g.fillStyle(0x8a3935); g.fillCircle(9, 4, 3); r(g, 0xd0564a, 8, 2, 2, 1);
      r(g, 0xd0564a, 4, 23, 2, 2); r(g, 0x5a8fd0, 8, 23, 2, 2); r(g, 0x6fbf6a, 12, 23, 2, 2);
    },
  },
  'mesa-tazas': { ancho: 24, alto: 21, pintar: mesa(true) },
  'mesa-sin-tazas': { ancho: 24, alto: 21, pintar: mesa(false) },
  /** Aquí queda algo por averiguar. */
  marca: { ancho: 9, alto: 11, pintar: (g) => { g.fillStyle(0x14100c); g.fillTriangle(0, 4, 4, 0, 8, 4); g.fillTriangle(0, 5, 4, 10, 8, 5); g.fillStyle(0xffd98a); g.fillTriangle(1, 4, 4, 1, 7, 4); g.fillTriangle(1, 5, 4, 9, 7, 5); } },
};

export function crearObjetos(escena: Phaser.Scene): void {
  for (const [clave, { ancho, alto, pintar }] of Object.entries(OBJETOS_MAPA)) {
    if (escena.textures.exists(clave)) continue;
    const g = escena.make.graphics({ x: 0, y: 0 }, false);
    pintar(g);
    g.generateTexture(clave, ancho, alto);
    g.destroy();
  }
}
