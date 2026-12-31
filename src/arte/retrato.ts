import type Phaser from 'phaser';
import type { Caja } from '../interfaz/paneles';
import { FOTOGRAMA, claveRetrato, claveTira } from './reparto';

/**
 * El retrato de alguien del grupo, enmarcado. Si hay imagen propia
 * (`retrato` en src/datos/personajes.ts) llena el marco; si no, sale su
 * dibujo del mapa, al doble y de busto si no cabe entero.
 */
export function pintarRetrato(
  escena: Phaser.Scene, id: string, { x, y, ancho, alto }: Caja, profundidad: number,
): Phaser.GameObjects.GameObject[] {
  const marco = escena.add.rectangle(x + ancho / 2, y + alto / 2, ancho, alto, 0x232c3f)
    .setStrokeStyle(1, 0x4a5468).setDepth(profundidad);
  const propio = escena.textures.exists(claveRetrato(id));
  const imagen = escena.add.image(0, 0, propio ? claveRetrato(id) : claveTira(id, 'idle', 'down'), propio ? undefined : 0)
    .setOrigin(0).setDepth(profundidad + 1);
  const { width, height } = propio ? imagen : { width: FOTOGRAMA.ancho, height: FOTOGRAMA.alto };
  // La propia cubre el marco; el dibujo del mapa va a su tamaño, sin deshacer el píxel.
  const escala = propio ? Math.max(ancho / width, alto / height) : 1;
  const [visibleX, visibleY] = [Math.min(width, ancho / escala), Math.min(height, alto / escala)];
  const corteX = (width - visibleX) / 2;
  imagen.setScale(escala).setCrop(corteX, 0, visibleX, visibleY)
    .setPosition(x + (ancho - visibleX * escala) / 2 - corteX * escala, y + (alto - visibleY * escala) / 2);
  return [marco, imagen];
}
