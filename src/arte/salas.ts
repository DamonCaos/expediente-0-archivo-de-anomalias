/**
 * Las salas del puesto fronterizo: láminas enteras de PixelLab, de 21 por 12
 * casillas (tools/clasificadora.py). Por dónde se anda está en
 * src/datos/clasificadora.ts; aquí, qué lámina es cada una y sus luces.
 */
import { TRAMOS } from '../datos/clasificadora';
import type { IdMapa } from '../mapa/tipos';

export const LAMINA_SALA = { ancho: 336, alto: 192 };

type NombreSala = 'sala-maletas' | 'sala-muelles' | 'sala-cinta' | 'sala-recepcion' | 'sala-cintas' | 'sala-deposito' | 'sala-laberinto' | 'sala-maquina';
const RUTA = 'assets/entornos/clasificadora/';

/** Qué lámina lleva cada mapa. Los seis pasillos son el mismo: por eso uno se pierde. */
const DE_MAPA: Partial<Record<IdMapa, NombreSala>> = {
  maletas: 'sala-maletas', muelles: 'sala-muelles', cinta: 'sala-cinta', clasificadora: 'sala-maquina',
  'sector-recepcion': 'sala-recepcion', 'sector-cintas': 'sala-cintas', 'sector-deposito': 'sala-deposito',
  ...Object.fromEntries(TRAMOS.map((id) => [id, 'sala-laberinto'])),
};
export const laminaDe = (mapa: IdMapa): NombreSala | undefined => DE_MAPA[mapa];

export const LAMINAS_SALA: { clave: NombreSala; ruta: string }[] =
  [...new Set(Object.values(DE_MAPA))].map((clave) => ({ clave, ruta: `${RUTA}${clave}.png` }));

/** Las luces que ya trae dibujadas cada lámina, en píxeles. */
export const LUCES_SALA: Record<NombreSala, [number, number][]> = {
  'sala-maletas': [[31, 62], [72, 41], [96, 30], [156, 31], [228, 32], [253, 43], [302, 66]],
  'sala-muelles': [[84, 66], [176, 92], [236, 104], [292, 116]],
  'sala-cinta': [[40, 150], [160, 150], [264, 46]],
  'sala-recepcion': [[26, 24], [53, 24], [107, 70], [172, 92], [227, 70], [276, 42], [320, 42], [172, 150], [296, 130], [54, 150]],
  'sala-cintas': [[149, 66], [44, 72], [84, 88], [204, 88], [262, 72], [149, 130], [214, 168]],
  'sala-deposito': [[32, 30], [303, 24], [66, 72], [93, 72], [126, 72], [190, 90], [124, 112], [155, 112], [93, 154], [166, 154], [225, 154], [303, 110]],
  'sala-laberinto': [[109, 26], [201, 26], [269, 26]],
  'sala-maquina': [[51, 14], [281, 14], [160, 24]],
};
