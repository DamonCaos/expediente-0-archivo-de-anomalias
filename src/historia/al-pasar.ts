/**
 * Lo que el trío comenta de paso, sin caja de diálogo ni parar la marcha: en
 * qué sitio salta cada comentario. Las frases, que son de Javi, van en
 * guion-trio.ts; mientras no estén, aquí no pasa nada.
 */
import { AL_PASAR, type AlPasar } from '../datos/guion-trio';
import type { Casilla, IdMapa } from '../mapa/tipos';
import type { Partida } from '../progreso/progreso';
import { conMarca } from './pasos';

interface Sitio { mapa: IdMapa; junto: Casilla; radio: number; si?: (p: Partida) => boolean }

/** Lejos de lo que hay que leer para seguir, y nunca con alguien dando órdenes. */
export const SITIOS: Record<AlPasar, Sitio> = {
  hoguera: { mapa: 'campamento', junto: { tileX: 12, tileY: 12 }, radio: 4, si: (p) => !p.desenlace },
  bocas: { mapa: 'muelles', junto: { tileX: 13, tileY: 8 }, radio: 3, si: (p) => !p.desenlace },
  cintas: { mapa: 'sector-cintas', junto: { tileX: 9, tileY: 7 }, radio: 2 },
  vuelta: { mapa: 'puesto', junto: { tileX: 13, tileY: 21 }, radio: 4, si: (p) => Boolean(p.desenlace) && p.marcas.includes('paso') },
};
const IDS = Object.keys(SITIOS) as AlPasar[];
const dicho = (id: AlPasar): string => `dicho-${id}`;

/** Lo que toca comentar en esa casilla, una sola vez. Sin frases no se apunta: cuando las haya, saldrá. */
export function alPasar(p: Partida, donde: Casilla): AlPasar | null {
  return IDS.find((id) => {
    const { mapa, junto, radio, si } = SITIOS[id];
    return AL_PASAR[id].length > 0 && p.mapa === mapa && !p.marcas.includes(dicho(id)) && (si?.(p) ?? true)
      && Math.hypot(donde.tileX - junto.tileX, donde.tileY - junto.tileY) <= radio;
  }) ?? null;
}
export const yaDicho = (p: Partida, id: AlPasar): Partida => conMarca(p, dicho(id));

/** Lo que aguanta un comentario sobre la cabeza, en ms: lo que se tarda en leerlo andando. */
export const loQueDura = (texto: string): number => Math.max(2400, 900 + texto.length * 65);
