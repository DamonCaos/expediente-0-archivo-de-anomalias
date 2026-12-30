/** La noche de Brumalta: un velo que oscurece el mapa, y luces y niebla encima. */
import Phaser from 'phaser';
import { DECORADO, DIBUJOS } from '../datos/decorado';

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

export function pintarNoche(escena: Phaser.Scene, ancho: number, alto: number, tam: number): void {
  mancha(escena, 'luz', 128, 128, '255,176,92', 0.75);
  mancha(escena, 'niebla', 256, 96, '150,168,205', 0.5);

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
