/**
 * Un jefe contenido que acude: sale de entre su grupo y las anomalías, hace
 * lo suyo y se va. Con figura propia usa su gesto de rebobinar; sin ella,
 * su dibujo por código, algo más grande.
 */
import type Phaser from 'phaser';
import { DIBUJOS_ANOMALIA } from './anomalias';
import { FiguraCombate } from './figura';
import { FIGURAS, ladoDe } from './figuras';

/** Lo que dura entera, en milisegundos. No pasa del mensaje que la cuenta. */
export const DURA_INVOCACION = 1500;

/** Pinta la aparición y la recoge sola. `dibujo`, el de la ficha del jefe. */
export function pintarInvocacion(
  escena: Phaser.Scene, dibujo: string, donde: { x: number; y: number }, campo: { x: number; y: number; ancho: number; alto: number },
  escala: number, mira: 'left' | 'up',
): void {
  const velo = escena.add.rectangle(campo.x + campo.ancho / 2, campo.y + campo.alto / 2, campo.ancho, campo.alto, 0x0b1420, 0);
  // La onda que lo para todo: del jefe hacia los dos lados, sin salirse del campo.
  const ondas = [-1, 1].map((lado) => ({
    lado, raya: escena.add.rectangle(donde.x, velo.y, 3, campo.alto, 0x8fd0e0, 0.8).setAlpha(0),
  }));
  const c = escena.add.container(donde.x, donde.y + 10).setScale(escala).setAlpha(0);
  if (FIGURAS[dibujo]) {
    const figura = new FiguraCombate(escena, dibujo, ladoDe(mira, false), 32);
    // Viene a ayudar: de cara a las anomalías, no al grupo.
    figura.sprite.setFlipX(mira === 'left');
    c.add(figura.objetos);
    figura.hacer('rebobinado');
  } else {
    const g = escena.add.graphics().setScale(1.3);
    DIBUJOS_ANOMALIA[dibujo](g, mira === 'left' ? -1 : 0);
    c.add(g);
  }
  const visto = { hold: DURA_INVOCACION * 0.45, yoyo: true };
  escena.tweens.add({ targets: velo, fillAlpha: 0.6, duration: DURA_INVOCACION * 0.2, ...visto });
  escena.tweens.add({ targets: c, alpha: 1, y: donde.y, duration: DURA_INVOCACION * 0.2, ...visto });
  for (const { lado, raya } of ondas) {
    escena.tweens.add({
      targets: raya, x: { from: donde.x, to: lado < 0 ? campo.x : campo.x + campo.ancho }, alpha: { from: 1, to: 0.15 },
      delay: DURA_INVOCACION * 0.4, duration: DURA_INVOCACION * 0.35, ease: 'Quad.easeOut', onComplete: () => raya.destroy(),
    });
  }
  escena.tweens.add({
    targets: velo, scale: 1, duration: DURA_INVOCACION, onComplete: () => { for (const o of [velo, c]) o.destroy(); },
  });
}
