/**
 * Estela del líder: el camino por el que le sigue el resto del grupo.
 * Lógica pura, sin Phaser, testeable con Vitest.
 *
 * Se mide en píxeles recorridos y no en fotogramas. Antes se guardaba una
 * posición por fotograma, también estando quieto: al parar, Pristel y
 * Crawly acababan metidos dentro de Fluxor, y en un móvil de 120 Hz la
 * fila medía la mitad que en uno de 60.
 */
export interface Punto { x: number; y: number }

/** Distancia entre un miembro del grupo y el siguiente, en píxeles. */
export const SEPARACION_FILA = 22;
/** Un punto nuevo cada tantos píxeles: basta para seguir las esquinas. */
const PASO = 1;

const distancia = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);

export class Estela {
  /** Del más reciente (el líder) al más antiguo. */
  private puntos: Punto[];

  constructor(inicio: Punto, private readonly largo: number, cola: Punto = inicio) {
    this.puntos = [{ ...inicio }, { ...cola }];
  }

  /** Apunta dónde está el líder. Quieto no añade nada: la fila se conserva. */
  avanzar(x: number, y: number): void {
    // El primer punto es siempre el líder; se fija uno nuevo cada PASO.
    if (distancia({ x, y }, this.puntos[1]) >= PASO) this.puntos.unshift({ x, y });
    else this.puntos[0] = { x, y };
    this.recortar();
  }

  /** Punto del camino a `d` píxeles por detrás del líder. */
  aDistancia(d: number): Punto {
    let resto = d;
    for (let i = 1; i < this.puntos.length; i++) {
      const a = this.puntos[i - 1];
      const b = this.puntos[i];
      const tramo = distancia(a, b);
      if (tramo >= resto && tramo > 0) {
        const t = resto / tramo;
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      resto -= tramo;
    }
    return { ...this.puntos[this.puntos.length - 1] };
  }

  private recortar(): void {
    let total = 0;
    for (let i = 1; i < this.puntos.length; i++) {
      total += distancia(this.puntos[i - 1], this.puntos[i]);
      if (total >= this.largo) { this.puntos.length = i + 1; return; }
    }
  }
}

/**
 * Dónde acaba la fila al aparecer en el mapa: detrás del líder, en la
 * primera dirección libre (abajo, arriba, izquierda, derecha), para que
 * el grupo se vea entero desde el primer fotograma y nadie salga dentro
 * de una pared. Si no hay sitio, todos en el mismo punto.
 */
export function colaInicial(inicio: Punto, largo: number, esLibre: (x: number, y: number) => boolean): Punto {
  for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
    let libre = true;
    // De ocho en ocho, y siempre el final: ahí va el último del grupo.
    for (let d = 8; d < largo + 8 && libre; d += 8) {
      const paso = Math.min(d, largo);
      libre = esLibre(inicio.x + dx * paso, inicio.y + dy * paso);
    }
    if (libre) return { x: inicio.x + dx * largo, y: inicio.y + dy * largo };
  }
  return { ...inicio };
}
