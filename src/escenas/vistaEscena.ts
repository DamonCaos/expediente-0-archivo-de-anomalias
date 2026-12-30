import Phaser from 'phaser';
import { vistaDe, type Vista } from '../interfaz/vista';

/** Lo que ve ahora mismo una escena, en coordenadas de diseño. */
export const vistaDeEscena = (escena: Phaser.Scene): Vista =>
  vistaDe(escena.scale.width, escena.scale.height);

/** Un toque en coordenadas de diseño: el puntero de Phaser da las del lienzo. */
export const puntoDiseno = (p: Phaser.Input.Pointer, vista: Vista): { x: number; y: number } =>
  ({ x: p.x + vista.izq, y: p.y + vista.arr });

/**
 * Avisa al cambiar el tamaño del lienzo (girar el móvil, pantalla completa,
 * barras del navegador), mientras la escena siga abierta. Phaser emite el
 * suceso también cuando nada cambia: esos se descartan.
 */
export function alCambiarTamano(escena: Phaser.Scene, hacer: () => void): void {
  let { ancho, alto } = vistaDeEscena(escena);
  const mirar = () => {
    const vista = vistaDeEscena(escena);
    if (vista.ancho === ancho && vista.alto === alto) return;
    ({ ancho, alto } = vista);
    hacer();
  };
  escena.scale.on('resize', mirar);
  escena.events.once('shutdown', () => escena.scale.off('resize', mirar));
}
