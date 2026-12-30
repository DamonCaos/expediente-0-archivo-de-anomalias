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
