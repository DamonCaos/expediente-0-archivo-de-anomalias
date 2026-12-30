/** Carga del arte del pueblo y sus animaciones (Starter Village, de TheTogi). */
import Phaser from 'phaser';
import { DECORADO, DIBUJOS } from '../datos/decorado';
import type { Direccion } from '../mapa/direccion';
import { FOTOGRAMA, PASOS, REPARTO, claveTira, rutaTira, tirasNecesarias, type Gesto } from './reparto';

/** Las láminas vienen al doble: a la mitad, cada píxel suyo es uno nuestro. */
export const ESCALA_ARTE = 0.5;
/** Con este anclaje, la (x, y) del personaje queda a media pierna, como antes. */
export const ANCLA_PIES = 22 / 32;

export const DIBUJOS_USADOS = [...new Set(DECORADO.map(([dibujo]) => dibujo))];
const ANCHO_TIRA: Record<string, number> = { street_lantern: 32, lamp_post: 24 };
const ALTO_TIRA: Record<string, number> = { street_lantern: 80, lamp_post: 68 };

export function cargarArte(escena: Phaser.Scene): void {
  const pueblo = 'assets/brumalta/pueblo/';
  const falta = (clave: string) => !escena.textures.exists(clave);
  if (falta('suelo-piezas')) escena.load.image('suelo-piezas', `${pueblo}ground_tileset.png`);
  if (falta('agua-piezas')) escena.load.image('agua-piezas', `${pueblo}water_tileset_animated.png`);
  for (const dibujo of DIBUJOS_USADOS.filter(falta)) {
    if (DIBUJOS[dibujo].fotogramas) {
      escena.load.spritesheet(dibujo, `${pueblo}${dibujo}.png`, {
        frameWidth: ANCHO_TIRA[dibujo], frameHeight: ALTO_TIRA[dibujo],
      });
    } else escena.load.image(dibujo, `${pueblo}${dibujo}.png`);
  }
  const pedidas = new Set<string>();
  for (const { quien, gesto, direccion } of tirasNecesarias()) {
    const clave = claveTira(quien, gesto, direccion);
    if (!falta(clave) || pedidas.has(clave)) continue;
    pedidas.add(clave);
    escena.load.spritesheet(clave, rutaTira(quien, gesto, direccion), {
      frameWidth: FOTOGRAMA.ancho, frameHeight: FOTOGRAMA.alto,
    });
  }
}

/** Las animaciones son del juego entero: basta crearlas una vez. */
export function crearAnimaciones(escena: Phaser.Scene): void {
  for (const { quien, gesto, direccion } of tirasNecesarias()) {
    const key = claveTira(quien, gesto, direccion);
    if (escena.anims.exists(key) || !escena.textures.exists(key)) continue;
    escena.anims.create({
      key, frames: escena.anims.generateFrameNumbers(key, {}), frameRate: PASOS[gesto].ritmo, repeat: -1,
    });
  }
  for (const dibujo of DIBUJOS_USADOS) {
    if (!DIBUJOS[dibujo].fotogramas || escena.anims.exists(dibujo) || !escena.textures.exists(dibujo)) continue;
    escena.anims.create({
      key: dibujo, frames: escena.anims.generateFrameNumbers(dibujo, {}), frameRate: 6, repeat: -1,
    });
  }
}

/** Pone a un personaje a hacer algo; si ya lo hacía, no lo reinicia. */
export function animar(sprite: Phaser.GameObjects.Sprite, quien: string, gesto: Gesto, direccion: Direccion): void {
  sprite.play(claveTira(quien, gesto, direccion), true);
}

/** Vestido y en reposo, listo para colocarlo. */
export function vestir(sprite: Phaser.GameObjects.Sprite, quien: string, direccion: Direccion): void {
  sprite.setScale(ESCALA_ARTE).setOrigin(0.5, ANCLA_PIES);
  const { tinte } = REPARTO[quien];
  if (tinte) sprite.setTint(tinte);
  animar(sprite, quien, 'idle', direccion);
}
