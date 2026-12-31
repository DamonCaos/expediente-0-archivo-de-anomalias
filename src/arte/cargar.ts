/** Carga del arte y sus animaciones: el pueblo (Starter Village, de TheTogi) y las figuras de PixelLab. */
import Phaser from 'phaser';
import { DECORADO, DIBUJOS, TORRE_SIN_AGUJAS } from '../datos/decorado';
import { PERSONAJES } from '../datos/personajes';
import type { Direccion8 } from '../mapa/direccion';
import { LAMINAS_BATALLA } from './fondos';
import { PIEZAS_INTERIOR, claveInterior, type PiezaInterior } from './interiores';
import { CUADRO_MAPA, RITMO, TIRAS_FIGURAS, claveMapa, fotogramaMapa } from './figuras';
import { TELONES, claveTelon, type NombreTelon } from './telones';
import { FOTOGRAMA, REPARTO, claveRetrato, claveVecino, rutaVecino } from './reparto';

/** Las láminas del paquete vienen al doble: a la mitad, cada píxel suyo es uno nuestro. */
export const ESCALA_ARTE = 0.5;
/** Con este anclaje, la (x, y) del personaje queda a media pierna, como antes. */
const ANCLA_PIES = 22 / 32;
/** Lo mismo, en píxeles del mapa: lo que hay de la (x, y) a donde pisa. */
const HASTA_LOS_PIES = 9;

export const DIBUJOS_USADOS = [...new Set(DECORADO.map(([dibujo]) => dibujo))];
/** Lo que se oscurece el arte de día del paquete para que case con el de PixelLab, que ya es de noche. */
const ANOCHECER = '#8290bc';
/** Con qué textura se pinta cada cosa del pueblo. */
export const texturaDe = (dibujo: string): string => (DIBUJOS[dibujo].eje === undefined ? `noche-${dibujo}` : dibujo);

export function cargarArte(escena: Phaser.Scene): void {
  const pueblo = 'assets/brumalta/pueblo/';
  const nuevo = 'assets/entornos/pueblo/';
  const falta = (clave: string) => !escena.textures.exists(clave);
  if (falta('suelo-piezas')) escena.load.image('suelo-piezas', `${nuevo}suelo.png`);
  for (const dibujo of [...DIBUJOS_USADOS, TORRE_SIN_AGUJAS].filter(falta)) {
    escena.load.image(dibujo, `${DIBUJOS[dibujo]?.eje === undefined && dibujo !== TORRE_SIN_AGUJAS ? pueblo : nuevo}${dibujo}.png`);
  }
  for (const pieza of Object.keys(PIEZAS_INTERIOR) as PiezaInterior[]) {
    if (falta(claveInterior(pieza))) escena.load.image(claveInterior(pieza), `assets/entornos/interiores/${pieza}.png`);
  }
  for (const telon of Object.keys(TELONES) as NombreTelon[]) {
    if (falta(claveTelon(telon))) escena.load.image(claveTelon(telon), `assets/entornos/telones/${telon}.png`);
  }
  for (const { clave, ruta } of LAMINAS_BATALLA) if (falta(clave)) escena.load.image(clave, ruta);
  // Solo los que alguien haya puesto: lo que no está, no se pide.
  for (const { id, retrato } of PERSONAJES) {
    if (retrato && falta(claveRetrato(id))) escena.load.image(claveRetrato(id), retrato);
  }
  for (const { clave, ruta, cuadro } of TIRAS_FIGURAS) {
    if (falta(clave)) escena.load.spritesheet(clave, ruta, { frameWidth: cuadro, frameHeight: cuadro });
  }
  for (const quien of Object.keys(REPARTO)) {
    if (falta(claveVecino(quien))) {
      escena.load.spritesheet(claveVecino(quien), rutaVecino(quien), { frameWidth: FOTOGRAMA.ancho, frameHeight: FOTOGRAMA.alto });
    }
  }
}

/** Las animaciones son del juego entero: basta crearlas una vez. */
export function crearAnimaciones(escena: Phaser.Scene): void {
  for (const key of Object.keys(REPARTO).map(claveVecino)) {
    if (escena.anims.exists(key) || !escena.textures.exists(key)) continue;
    escena.anims.create({ key, frames: escena.anims.generateFrameNumbers(key, {}), frameRate: FOTOGRAMA.ritmo, repeat: -1 });
  }
  for (const { clave: key, gesto } of TIRAS_FIGURAS) {
    if (!gesto || escena.anims.exists(key) || !escena.textures.exists(key)) continue;
    const { ritmo, aguanta, bucle } = RITMO[gesto];
    const frames = escena.anims.generateFrameNumbers(key, {});
    if (aguanta) frames[frames.length - 1].duration = aguanta;
    escena.anims.create({ key, frames, frameRate: ritmo, repeat: bucle ? -1 : 0 });
  }
  for (const dibujo of DIBUJOS_USADOS) if (texturaDe(dibujo) !== dibujo) anochecer(escena, dibujo);
}

/** Una copia de noche de un dibujo del paquete. En el lienzo, y no con un tinte, que Canvas 2D no sabe. */
function anochecer(escena: Phaser.Scene, dibujo: string): void {
  const clave = texturaDe(dibujo);
  if (escena.textures.exists(clave) || !escena.textures.exists(dibujo)) return;
  const lamina = escena.textures.get(dibujo).getSourceImage() as HTMLImageElement;
  const lienzo = escena.textures.createCanvas(clave, lamina.width, lamina.height)!;
  const ctx = lienzo.getContext();
  ctx.drawImage(lamina, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = ANOCHECER;
  ctx.fillRect(0, 0, lamina.width, lamina.height);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(lamina, 0, 0);
  lienzo.refresh();
}

/** A alguien en el mapa: con su figura, en ocho direcciones; tienda y posada, de frente y respirando solas. */
export function vestir(sprite: Phaser.GameObjects.Sprite, quien: string, direccion: Direccion8 = 'down'): void {
  if (REPARTO[quien]) sprite.setTexture(claveVecino(quien)).setScale(ESCALA_ARTE).setOrigin(0.5, ANCLA_PIES).play(claveVecino(quien));
  else {
    sprite.setTexture(claveMapa(quien)).setDisplayOrigin(CUADRO_MAPA.lado / 2, CUADRO_MAPA.pies - HASTA_LOS_PIES);
    mirarA(sprite, direccion);
  }
}

/** `andado`: lo que lleva desde que echó a andar, que mueve las piernas. Sin eso respira, con el reloj de `ahora`. */
export function mirarA(sprite: Phaser.GameObjects.Sprite, direccion: Direccion8, andado = 0, ahora = 0): void {
  sprite.setFrame(fotogramaMapa(direccion, andado, ahora), false, false);
}
