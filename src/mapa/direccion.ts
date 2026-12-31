/** Hacia dónde mira quien camina, con los nombres de las tiras del paquete. */
export type Direccion = 'down' | 'left' | 'right' | 'up';

/**
 * En diagonal conserva la que llevaba si sigue siendo válida: sin eso, al
 * andar justo a 45° el personaje cambiaba de lado en cada fotograma.
 */
export function direccionDe(dx: number, dy: number, previa: Direccion): Direccion {
  const h: Direccion | null = dx < 0 ? 'left' : dx > 0 ? 'right' : null;
  const v: Direccion | null = dy < 0 ? 'up' : dy > 0 ? 'down' : null;
  if (!h || !v) return h ?? v ?? previa;
  const [ax, ay] = [Math.abs(dx), Math.abs(dy)];
  if ((previa === h || previa === v) && Math.min(ax, ay) > Math.max(ax, ay) * 0.6) return previa;
  return ax >= ay ? h : v;
}

/** Con diagonales: para quien tiene un dibujo por cada una. */
export type Direccion8 = Direccion | 'down-right' | 'up-right' | 'up-left' | 'down-left';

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
