import type Phaser from 'phaser';
import type { Caja } from '../interfaz/paneles';
import { CUADRO_COMBATE, claveCombate } from './figuras';

/** La imagen propia de alguien, si la tiene. */
export const claveRetrato = (id: string): string => `retrato-${id}`;

/** Donde empieza la cabeza de las figuras del grupo, con un poco de aire. */
const SOBRE_LA_CABEZA = 18;

/**
 * El retrato de alguien del grupo, enmarcado. Si hay imagen propia
 * (`retrato` en src/datos/personajes.ts) llena el marco; si no, sale su
 * figura de combate a su tamaño, de busto si no cabe entera.
 */
export function pintarRetrato(
  escena: Phaser.Scene, id: string, { x, y, ancho, alto }: Caja, profundidad: number,
): Phaser.GameObjects.GameObject[] {
  const marco = escena.add.rectangle(x + ancho / 2, y + alto / 2, ancho, alto, 0x232c3f)
    .setStrokeStyle(1, 0x4a5468).setDepth(profundidad);
  const propio = escena.textures.exists(claveRetrato(id));
  const imagen = escena.add.image(0, 0, propio ? claveRetrato(id) : claveCombate(id, 'idle'), propio ? undefined : 0)
    .setOrigin(0).setDepth(profundidad + 1);
  const { width, height } = propio ? imagen : { width: CUADRO_COMBATE.lado, height: CUADRO_COMBATE.lado };
  // La propia cubre el marco; la figura va a su tamaño, sin deshacer el píxel.
  const escala = propio ? Math.max(ancho / width, alto / height) : 1;
  const [corteX, corteY] = [(width - ancho / escala) / 2, propio ? 0 : SOBRE_LA_CABEZA];
  imagen.setScale(escala).setCrop(corteX, corteY, ancho / escala, alto / escala)
    .setPosition(x - corteX * escala, y - corteY * escala);
  return [marco, imagen];
}
