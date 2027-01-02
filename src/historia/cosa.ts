/** Qué es una cosa del mapa y cómo se escribe una. Lo que hay en cada sitio, en cosas.ts y cosas-clasificadora.ts. */
import { ENCUENTROS } from '../datos/encuentros';
import type { Direccion8 } from '../mapa/direccion';
import type { Casilla } from '../mapa/tipos';

export type TipoCosa = 'vecino' | 'nota' | 'mueble' | 'mecanismo' | 'puerta' | 'anomalia';

export interface Cosa extends Casilla {
  id: string;
  tipo: TipoCosa;
  nombre: string;
  /** Lo que ofrece el aviso: «Hablar», «Leer»… */
  verbo: string;
  /** Qué se pinta: de figuras.ts, un vecino; de ESPECIES, una anomalía; si no, un objeto de src/arte/objetos.ts. */
  dibujo?: string;
  rotulo?: string;
  /** Píxeles que el dibujo va por encima de su casilla: lo que está en alto, como encima de la cinta. */
  alza?: number;
  /** Contesta con el asa: los golpes de cada vez, y a empezar. `[3, 1]`, tres seguidos y uno suelto. */
  golpes?: number[];
  /** Lo que se ve en el agua de al lado, con su base en ese píxel del mapa. */
  reflejo?: { dibujo: string; x: number; y: number };
  /** Tiene pulso: cada cuántos milisegundos late. Recién soltada, late como si nadie la sujetara. */
  pulso?: number;
  /** Rutina de un vecino: hacia dónde mira, y lo que repite. */
  miradas?: Direccion8[];
  muletilla?: string;
  /** Id de src/datos/encuentros.ts. */
  encuentro?: string;
  /** Cierra el paso: hay que resolverlo para seguir. */
  bloquea?: true;
  /** Aquí queda algo por averiguar. */
  pendiente?: boolean;
}

export const cosa = (
  id: string, tipo: TipoCosa, nombre: string, verbo: string, [tileX, tileY]: [number, number], resto: Partial<Cosa> = {},
): Cosa => ({ id, tipo, nombre, verbo, tileX, tileY, ...resto });

export const en = ({ tileX, tileY }: Casilla): [number, number] => [tileX, tileY];

/** La que guarda un paso: está a la vista, se gana una vez y no vuelve. */
export const anomalia = (id: string, donde: [number, number]): Cosa =>
  cosa(id, 'anomalia', ENCUENTROS[id].nombre, 'Combatir', donde,
    { encuentro: id, bloquea: true, dibujo: ENCUENTROS[id].anomalias[0] });
