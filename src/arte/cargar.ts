/** Carga del arte y sus animaciones: el pueblo (Starter Village, de TheTogi) y las figuras de PixelLab. */
import Phaser from 'phaser';
import { DECORADO, DIBUJOS } from '../datos/decorado';
import { PERSONAJES } from '../datos/personajes';
import type { Direccion, Direccion8 } from '../mapa/direccion';
import { CUADRO_MAPA, FIGURAS, RITMO, TIRAS_FIGURAS, claveCombate, claveMapa, fotogramaMapa } from './figuras';
import { FOTOGRAMA, PASOS, REPARTO, claveRetrato, claveTira, rutaTira, tirasNecesarias, type Gesto } from './reparto';

/** Las láminas vienen al doble: a la mitad, cada píxel suyo es uno nuestro. */
export const ESCALA_ARTE = 0.5;
/** Con este anclaje, la (x, y) del personaje queda a media pierna, como antes. */
export const ANCLA_PIES = 22 / 32;
/** Lo mismo, en píxeles del mapa: lo que hay de la (x, y) a donde pisa. */
const HASTA_LOS_PIES = 9;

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
  // Solo los que alguien haya puesto: lo que no está, no se pide.
  for (const { id, retrato } of PERSONAJES) {
    if (retrato && falta(claveRetrato(id))) escena.load.image(claveRetrato(id), retrato);
  }
  for (const { clave, ruta, lado } of TIRAS_FIGURAS) {
    if (falta(clave)) escena.load.spritesheet(clave, ruta, { frameWidth: lado, frameHeight: lado });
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

/**
 * El tinte va en la lámina. `setTint` solo existe en WebGL: en Canvas 2D el
 * revisor del tren salía idéntico a quien lleva la tienda.
 */
function tenir(escena: Phaser.Scene, clave: string, tinte: number): void {
  const original = escena.textures.get(clave).getSourceImage() as HTMLImageElement;
  const { width, height } = original;
  const lienzo = document.createElement('canvas');
  Object.assign(lienzo, { width, height });
  const ctx = lienzo.getContext('2d')!;
  ctx.drawImage(original, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `#${tinte.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, width, height);
  // Lo transparente se queda transparente.
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(original, 0, 0);
  escena.textures.remove(clave);
  escena.textures.addSpriteSheet(clave, lienzo as unknown as HTMLImageElement, {
    frameWidth: FOTOGRAMA.ancho, frameHeight: FOTOGRAMA.alto,
  });
}

/** Las animaciones son del juego entero: basta crearlas una vez. */
export function crearAnimaciones(escena: Phaser.Scene): void {
  for (const { quien, gesto, direccion } of tirasNecesarias()) {
    const key = claveTira(quien, gesto, direccion);
    if (escena.anims.exists(key) || !escena.textures.exists(key)) continue;
    const { tinte } = REPARTO[quien];
    if (tinte !== undefined) tenir(escena, key, tinte);
    escena.anims.create({
      key, frames: escena.anims.generateFrameNumbers(key, {}), frameRate: PASOS[gesto].ritmo, repeat: -1,
    });
  }
  for (const [quien, { gestos }] of Object.entries(FIGURAS)) for (const gesto of gestos) {
    const key = claveCombate(quien, gesto);
    if (escena.anims.exists(key) || !escena.textures.exists(key)) continue;
    const { ritmo, aguanta, bucle } = RITMO[gesto];
    const frames = escena.anims.generateFrameNumbers(key, {});
    if (aguanta) frames[frames.length - 1].duration = aguanta;
    escena.anims.create({ key, frames, frameRate: ritmo, repeat: bucle ? -1 : 0 });
  }
  for (const dibujo of DIBUJOS_USADOS) {
    if (!DIBUJOS[dibujo].fotogramas || escena.anims.exists(dibujo) || !escena.textures.exists(dibujo)) continue;
    escena.anims.create({
      key: dibujo, frames: escena.anims.generateFrameNumbers(dibujo, {}), frameRate: 6, repeat: -1,
    });
  }
}

/** Pone a un vecino a hacer algo; si ya lo hacía, no lo reinicia. */
export function animar(sprite: Phaser.GameObjects.Sprite, quien: string, gesto: Gesto, direccion: Direccion): void {
  sprite.play(claveTira(quien, gesto, direccion), true);
}

/** Un vecino vestido y en reposo, listo para colocarlo. */
export function vestir(sprite: Phaser.GameObjects.Sprite, quien: string, direccion: Direccion): void {
  sprite.setScale(ESCALA_ARTE).setOrigin(0.5, ANCLA_PIES);
  animar(sprite, quien, 'idle', direccion);
}

/** Alguien del grupo en el mapa, quieto y mirando hacia ahí. */
export function vestirGrupo(sprite: Phaser.GameObjects.Sprite, quien: string, direccion: Direccion8): void {
  sprite.setTexture(claveMapa(quien)).setDisplayOrigin(CUADRO_MAPA.lado / 2, CUADRO_MAPA.pies - HASTA_LOS_PIES);
  mirarA(sprite, direccion);
}

/** `andado`: lo que lleva desde que echó a andar, que es lo que mueve las piernas. */
export function mirarA(sprite: Phaser.GameObjects.Sprite, direccion: Direccion8, andado = 0): void {
  sprite.setFrame(fotogramaMapa(direccion, andado), false, false);
}
