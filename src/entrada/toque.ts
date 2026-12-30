/**
 * Tocar fuera de un panel lo cierra, pero solo si el toque también empezó
 * fuera y con el panel ya abierto.
 *
 * El botón E abre la tienda al pulsar. Si bastara con levantar el dedo
 * fuera, ese mismo toque la cerraba y solo se veía un parpadeo.
 */
export interface Zona { x: number; y: number; ancho: number; alto: number }

export interface ToqueFuera {
  pulsar(dedo: number, x: number, y: number): void;
  soltar(dedo: number, x: number, y: number): void;
}

export function alTocarFuera(panel: Zona, cerrar: () => void): ToqueFuera {
  const fuera = (x: number, y: number) =>
    x < panel.x || x > panel.x + panel.ancho || y < panel.y || y > panel.y + panel.alto;
  // Por dedo: el pulgar que ya estaba en el joystick tampoco lo cierra.
  const dedos = new Set<number>();
  return {
    pulsar(dedo, x, y) {
      if (fuera(x, y)) dedos.add(dedo);
      else dedos.delete(dedo);
    },
    soltar(dedo, x, y) {
      if (dedos.delete(dedo) && fuera(x, y)) cerrar();
    },
  };
}
