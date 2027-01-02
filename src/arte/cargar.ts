/** Carga del arte y sus animaciones: el pueblo (Starter Village, de TheTogi) y las figuras de PixelLab. */
import Phaser from 'phaser';
import { DIBUJOS, PIEZAS_HISTORIA, TORRE_SIN_AGUJAS } from '../datos/decorado';
import { EN_LA_CINTA } from '../datos/ciudad';
import { MAPAS } from '../datos/mapas';
import { PERSONAJES } from '../datos/personajes';
import type { Direccion8 } from '../mapa/direccion';
import { LAMINAS_BATALLA } from './fondos';
import { PIEZAS_INTERIOR, claveInterior, type PiezaInterior } from './interiores';
import { AL_ACECHO, CUADRO_MAPA, FAMILIA, RITMO, TIRAS_FIGURAS, claveMapa, fotogramaMapa } from './figuras';
import { LAMINAS_SALA } from './salas';
import { TELONES, claveTelon, type NombreTelon } from './telones';
import { claveRetrato } from './retrato';

/** Las láminas del paquete vienen al doble: a la mitad, cada píxel suyo es uno nuestro. */
export const ESCALA_ARTE = 0.5;
/** La (x, y) de alguien queda a media pierna: lo que hay de ahí a donde pisa, en píxeles del mapa. */
const HASTA_LOS_PIES = 9;

/** Los del decorado de todos los mapas, menos los que van con las figuras. */
export const DIBUJOS_USADOS = [...new Set([...Object.values(MAPAS).flatMap((m) => m.decorado.map(([dibujo]) => dibujo)), ...PIEZAS_HISTORIA])]
  .filter((dibujo) => !DIBUJOS[dibujo].tira);
/** Piezas de PixelLab que no son decorado: están donde las pone la historia (cosas-clasificadora.ts). */
export const SUELTOS = ['maleta-azul', 'maleta-parda', 'maleta-abierta', 'maleta-alta', 'pantalla', 'bulto-pardo', 'bulto-azul', 'bulto-rojo'];
/** Lo que solo pasa por la cinta, y la pared por la que entra y sale. */
export const DE_LA_CINTA = [...new Set([...EN_LA_CINTA, 'muro-cinta'])];
/** Lo que se oscurece el arte de día del paquete para que case con el de PixelLab, que ya es de noche. */
const ANOCHECER = '#8290bc';
/** Con qué textura se pinta cada cosa del pueblo. */
export const texturaDe = (dibujo: string): string => (DIBUJOS[dibujo].eje === undefined ? `noche-${dibujo}` : dibujo);

/** De dónde sale: del paquete, si va al doble; si no, de su carpeta de PixelLab. */
export const ficheroDe = (dibujo: string): string => (DIBUJOS[dibujo].eje === undefined ? `assets/brumalta/pueblo/${dibujo}.png`
  : `assets/entornos/${DIBUJOS[dibujo].carpeta ?? 'pueblo'}/${dibujo}.png`);

export function cargarArte(escena: Phaser.Scene): void {
  const nuevo = 'assets/entornos/pueblo/';
  const falta = (clave: string) => !escena.textures.exists(clave);
  if (falta('suelo-piezas')) escena.load.image('suelo-piezas', `${nuevo}suelo.png`);
  if (falta(TORRE_SIN_AGUJAS)) escena.load.image(TORRE_SIN_AGUJAS, `${nuevo}${TORRE_SIN_AGUJAS}.png`);
  for (const dibujo of DIBUJOS_USADOS.filter(falta)) escena.load.image(dibujo, ficheroDe(dibujo));
  for (const pieza of [...new Set([...SUELTOS, ...DE_LA_CINTA])].filter(falta)) escena.load.image(pieza, `assets/entornos/clasificadora/${pieza}.png`);
  for (const { clave, ruta } of LAMINAS_SALA) if (falta(clave)) escena.load.image(clave, ruta);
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
}

/** Las animaciones son del juego entero: basta crearlas una vez. */
export function crearAnimaciones(escena: Phaser.Scene): void {
  for (const { clave: key, gesto } of TIRAS_FIGURAS) {
    if (!gesto || escena.anims.exists(key) || !escena.textures.exists(key)) continue;
    const { ritmo, aguanta, bucle } = RITMO[gesto];
    const frames = escena.anims.generateFrameNumbers(key, {});
    if (aguanta) frames[frames.length - 1].duration = aguanta;
    escena.anims.create({ key, frames, frameRate: ritmo, repeat: bucle ? -1 : 0 });
  }
  for (const lado of FAMILIA.lados) {
    const key = `familia-${lado}`;
    if (escena.anims.exists(key) || !escena.textures.exists(key)) continue;
    escena.anims.create({ key, frames: escena.anims.generateFrameNumbers(key, {}), frameRate: FAMILIA.ritmo, repeat: -1 });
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

/** A alguien en el mapa, con su figura: en ocho direcciones o, si está al acecho, de frente y moviéndose solo. */
export function vestir(sprite: Phaser.GameObjects.Sprite, quien: string, direccion: Direccion8 = 'down'): void {
  sprite.setTexture(claveMapa(quien)).setDisplayOrigin(CUADRO_MAPA.lado / 2, CUADRO_MAPA.pies - HASTA_LOS_PIES);
  if (AL_ACECHO.includes(quien)) sprite.play(claveMapa(quien));
  else mirarA(sprite, direccion);
}

/** `andado`: lo que lleva desde que echó a andar, que mueve las piernas. Sin eso respira, con el reloj de `ahora`. */
export function mirarA(sprite: Phaser.GameObjects.Sprite, direccion: Direccion8, andado = 0, ahora = 0): void {
  sprite.setFrame(fotogramaMapa(direccion, andado, ahora), false, false);
}
