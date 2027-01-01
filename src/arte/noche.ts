/** La luz de cada sitio: un velo que oscurece el mapa, y luces y niebla encima. */
import Phaser from 'phaser';
import { DIBUJOS, type Puesto } from '../datos/decorado';
import type { Mapa } from '../mapa/tipos';
import { llamas } from './interiores';
import { LUCES_SALA, laminaDe } from './salas';
import { VELO, sabeMultiplicar, veloDe, type Mezclador } from './velo';

/** Por encima de personajes y tejados (depth = y) y por debajo del HUD. */
export const PROFUNDIDAD_NOCHE = 600;
export const PROFUNDIDAD_ROTULO = 640;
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

/** El color de una llama. */
const LUZ = [255, 176, 92];

/** Una luz suelta: el farol del grupo, el brillo de una anomalía o de una nota. */
export function ponerLuz(
  escena: Phaser.Scene, x: number, y: number, radio: number, alfa: number, tinte = 0xffffff, profundidad = PROFUNDIDAD_NOCHE + 1,
): Phaser.GameObjects.Image {
  // El color va en la mancha y no como tinte: Canvas 2D no tiñe.
  const clave = `luz-${tinte.toString(16)}`;
  mancha(escena, clave, 128, 128, LUZ.map((c, i) => Math.round((c * ((tinte >> (16 - i * 8)) & 255)) / 255)).join(), 0.75);
  return escena.add.image(x, y, clave).setDisplaySize(radio * 2, radio * 2).setAlpha(alfa)
    .setBlendMode(Phaser.BlendModes.ADD).setDepth(profundidad);
}

const prepararNiebla = (escena: Phaser.Scene): void => mancha(escena, 'niebla', 256, 96, '150,168,205', 0.5);

/** Oscurece todo lo que quede por debajo, con margen de sobra por los lados. */
function ponerVelo(escena: Phaser.Scene, ancho: number, alto: number, ambiente: Mapa['ambiente']): void {
  const { color, alfa, multiplica } = veloDe(VELO[ambiente], sabeMultiplicar(escena.sys.renderer as Mezclador));
  escena.add.rectangle(ancho / 2, alto / 2, ancho * 4, alto * 6, color, alfa)
    .setBlendMode(multiplica ? Phaser.BlendModes.MULTIPLY : Phaser.BlendModes.NORMAL).setDepth(PROFUNDIDAD_NOCHE);
}

/** Claridad fría que se cuela en el Archivo, en casillas: donde ayuda a orientarse. */
const CLAROS: Record<string, [number, number][]> = {
  recepcion: [[2, 5], [18, 5]],
  deposito: [[15, 5], [4, 9], [26, 9], [9, 16], [21, 16], [15, 19]],
  antesala: [[8, 7]],
};
/** Lo que alumbran cosas concretas de cada sala, en píxeles: la lámpara del mostrador y la gran esfera. */
const PROPIAS: Record<string, { x: number; y: number; radio: number; tinte: number }[]> = {
  recepcion: [{ x: 216, y: 113, radio: 40, tinte: 0xffffff }],
  antesala: [{ x: 135, y: -20, radio: 84, tinte: 0xfff0d8 }],
};

/** Penumbra de interior: velo, llamas que tiemblan y, en el Archivo, vaho sobre el agua. */
export function pintarPenumbra(escena: Phaser.Scene, mapa: Mapa, tam: number): void {
  prepararNiebla(escena);
  const [ancho, alto] = [mapa.filas[0].length * tam, mapa.filas.length * tam];
  ponerVelo(escena, ancho, alto, mapa.ambiente);
  const sala = laminaDe(mapa.id);
  const luces = [
    ...(sala ? LUCES_SALA[sala] : llamas(mapa)).map(([x, y]) => ({ x, y, radio: 46, tinte: 0xffffff })),
    ...(CLAROS[mapa.id] ?? []).map(([x, y]) => ({ x: (x + 0.5) * tam, y: (y + 0.8) * tam, radio: 58, tinte: 0x8fd0ff })),
    ...(PROPIAS[mapa.id] ?? []),
  ];
  for (const { x, y, radio, tinte } of luces) {
    const luz = ponerLuz(escena, x, y, radio, 0.55, tinte);
    escena.tweens.add({ targets: luz, alpha: 0.4, duration: 1100 + ((Math.round(x) * 137) % 600), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  if (mapa.ambiente !== 'archivo') return;
  for (const [fx, fy] of [[0.25, 0.45], [0.7, 0.55], [0.5, 0.85]]) {
    const vaho = escena.add.image(ancho * fx, alto * fy, 'niebla').setScale(0.9, 0.6).setAlpha(0.2).setDepth(PROFUNDIDAD_NOCHE + 2);
    escena.tweens.add({ targets: vaho, x: vaho.x + 40, duration: 8000 + fx * 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

export function pintarNoche(escena: Phaser.Scene, decorado: Puesto[], ancho: number, alto: number, tam: number): void {
  prepararNiebla(escena);
  ponerVelo(escena, ancho, alto, 'noche');

  for (const [dibujo, tileX, tileY] of decorado) {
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
