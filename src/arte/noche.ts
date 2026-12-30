/** La luz de cada sitio: un velo que oscurece el mapa, y luces y niebla encima. */
import Phaser from 'phaser';
import { DECORADO, DIBUJOS } from '../datos/decorado';
import type { Mapa } from '../mapa/tipos';

/** Por encima de personajes y tejados (depth = y) y por debajo del HUD. */
export const PROFUNDIDAD_NOCHE = 600;
export const PROFUNDIDAD_ROTULO = 640;
const COLOR_NOCHE = 0x6d78b4;
export const COLOR_FONDO = 0x131a2a;

function mancha(escena: Phaser.Scene, clave: string, ancho: number, alto: number, rgb: string, alfa: number): void {
  if (escena.textures.exists(clave)) return;
  const lienzo = escena.textures.createCanvas(clave, ancho, alto)!;
  const ctx = lienzo.getContext();
  ctx.setTransform(1, 0, 0, alto / ancho, 0, 0);
  const r = ancho / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, `rgba(${rgb},${alfa})`);
  g.addColorStop(0.45, `rgba(${rgb},${alfa * 0.45})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ancho, ancho);
  lienzo.refresh();
}

/** Una luz suelta: el farol del grupo, el brillo de una anomalía o de una nota. */
export function ponerLuz(
  escena: Phaser.Scene, x: number, y: number, radio: number, alfa: number, tinte = 0xffffff,
): Phaser.GameObjects.Image {
  return escena.add.image(x, y, 'luz').setDisplaySize(radio * 2, radio * 2).setAlpha(alfa).setTint(tinte)
    .setBlendMode(Phaser.BlendModes.ADD).setDepth(PROFUNDIDAD_NOCHE + 1);
}

/** Las manchas de luz y de niebla, que comparten todos los mapas. */
function prepararManchas(escena: Phaser.Scene): void {
  mancha(escena, 'luz', 128, 128, '255,176,92', 0.75);
  mancha(escena, 'niebla', 256, 96, '150,168,205', 0.5);
}

const VELO: Record<Mapa['ambiente'], number> = { noche: COLOR_NOCHE, tren: 0xa58a92, archivo: 0x7088a0 };

/** Lámparas de los interiores, en casillas: sobre la pared, donde ayudan a orientarse. */
const LAMPARAS: Record<string, [number, number][]> = {
  tren: [[5, 1], [13, 1], [21, 1]],
  recepcion: [[4, 1], [10, 6], [15, 1], [2, 5], [18, 5]],
  deposito: [[5, 1], [15, 5], [25, 1], [4, 9], [26, 9], [9, 16], [21, 16], [15, 19]],
  antesala: [[4, 1], [8, 1], [12, 1], [8, 7]],
};

/** Penumbra de interior: velo, lámparas que tiemblan y, en el Archivo, vaho sobre el agua. */
export function pintarPenumbra(escena: Phaser.Scene, mapa: Mapa, tam: number): void {
  prepararManchas(escena);
  const [ancho, alto] = [mapa.filas[0].length * tam, mapa.filas.length * tam];
  escena.add.rectangle(ancho / 2, alto / 2, ancho * 4, alto * 6, VELO[mapa.ambiente])
    .setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(PROFUNDIDAD_NOCHE);
  for (const [x, y] of LAMPARAS[mapa.id] ?? []) {
    const frio = mapa.ambiente === 'archivo' && y > 1;
    const luz = ponerLuz(escena, (x + 0.5) * tam, (y + 0.8) * tam, frio ? 58 : 48, 0.6, frio ? 0x8fd0ff : 0xffffff);
    escena.tweens.add({ targets: luz, alpha: 0.42, duration: 1100 + ((x * 137) % 600), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  if (mapa.ambiente !== 'archivo') return;
  for (const [fx, fy] of [[0.25, 0.45], [0.7, 0.55], [0.5, 0.85]]) {
    const vaho = escena.add.image(ancho * fx, alto * fy, 'niebla').setScale(0.9, 0.6).setAlpha(0.2).setDepth(PROFUNDIDAD_NOCHE + 2);
    escena.tweens.add({ targets: vaho, x: vaho.x + 40, duration: 8000 + fx * 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

export function pintarNoche(escena: Phaser.Scene, ancho: number, alto: number, tam: number): void {
  prepararManchas(escena);

  escena.add.rectangle(ancho / 2, alto / 2, ancho * 4, alto * 6, COLOR_NOCHE)
    .setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(PROFUNDIDAD_NOCHE);

  for (const [dibujo, tileX, tileY] of DECORADO) {
    const { huella, luces = [] } = DIBUJOS[dibujo];
    for (const { x, y, radio, tiembla } of luces) {
      const luz = ponerLuz(escena, (tileX + huella[0] / 2) * tam + x, (tileY + 1) * tam + y, radio, 0.62);
      if (tiembla) {
        escena.tweens.add({
          targets: luz, alpha: 0.44, duration: 900 + ((tileX * 137 + tileY * 71) % 700),
          yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        });
      }
    }
  }

  // Niebla: espesa en el bosque que cierra el pueblo, y dos jirones sueltos.
  const jiron = (x: number, y: number, escalaX: number, escalaY: number, alfa: number, vaiven: number) => {
    const n = escena.add.image(x, y, 'niebla').setScale(escalaX, escalaY).setAlpha(alfa)
      .setDepth(PROFUNDIDAD_NOCHE + 2);
    escena.tweens.add({
      targets: n, x: x + vaiven, duration: 9000 + ((x * 7 + y * 3) % 5000), yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  };
  for (let x = 0; x <= ancho; x += 128) {
    jiron(x, 0, 1.2, 0.9, 0.85, 30);
    jiron(x + 40, alto, 1.2, 0.7, 0.7, -30);
  }
  for (let y = 60; y < alto; y += 90) {
    jiron(0, y, 0.5, 1.3, 0.75, 10);
    jiron(ancho, y, 0.5, 1.3, 0.75, -10);
  }
  jiron(ancho * 0.35, alto * 0.42, 1.3, 0.8, 0.28, 90);
  jiron(ancho * 0.7, alto * 0.8, 1.4, 0.8, 0.28, -90);
}
