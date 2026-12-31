/** Hacia dónde mira alguien del mapa: tiene un dibujo por cada una. */
export type Direccion8 = 'down' | 'left' | 'right' | 'up' | 'down-right' | 'up-right' | 'up-left' | 'down-left';

/** En el sentido de las agujas del reloj (la y crece hacia abajo) y desde la derecha, de 45 en 45 grados. */
const VUELTA: Direccion8[] = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'];
/** Lo que hay que pasarse de la raya para cambiar de dibujo, en octavos de vuelta. */
const HOLGURA = 0.15;

/** La de las ocho que más se acerca; en la raya entre dos conserva la que llevaba. */
export function direccion8De(dx: number, dy: number, previa: Direccion8): Direccion8 {
  if (!dx && !dy) return previa;
  const octavo = Math.atan2(dy, dx) / (Math.PI / 4);
  const lejos = Math.abs(((octavo - VUELTA.indexOf(previa) + 12) % 8) - 4);
  if (lejos <= 0.5 + HOLGURA) return previa;
  return VUELTA[(Math.round(octavo) + 8) % 8];
}
