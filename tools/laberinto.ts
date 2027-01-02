/**
 * Lo que cuesta el castigo «a la entrada» del laberinto, andado de verdad: por
 * el camino más corto, con lo de cada sala ya resuelto y sin pararse a leer.
 * No cuenta fundidos, combates ni dudas: compara las dos opciones, no dice
 * cuánto tarda una persona.
 */
import { CAMINO, TRAMOS } from '../src/datos/clasificadora';
import { ENIGMAS } from '../src/datos/guion-clasificadora';
import { MAPAS } from '../src/datos/mapas';
import { SECTORES } from '../src/datos/sectores';
import { alLlegar, interactuar } from '../src/historia/historia';
import { ABIERTO } from '../src/historia/cosas-laberinto';
import { volverAEntrar, type Regreso } from '../src/historia/laberinto';
import { empezarZona, partidaNueva, type Partida } from '../src/progreso/progreso';
import { camino } from './recorridos';

/** 78 píxeles por segundo. */
export const CASILLAS_POR_SEGUNDO = 78 / 16;
const PASO: Record<string, string> = { 'sector-recepcion': 'arco', 'sector-cintas': 'compuerta', 'sector-deposito': 'control' };

/** Con todo resuelto hasta ese pasillo, delante de sus puertas. */
function enElPasillo(tramo: number): Partida {
  const p = empezarZona({ ...partidaNueva(7), fase: 'cerrada', desenlace: 'contencion' }, 'clasificadora');
  return {
    ...p, fase: 'archivo', mapa: TRAMOS[tramo], posicion: { ...MAPAS[TRAMOS[tramo]].entrada }, resueltos: ['maleta-ajena', 'escaleras'],
    marcas: [...CAMINO, 'llamada', 'parada', 'torno', 'llave', ...Object.values(ABIERTO), ...SECTORES.map((s) => `sube-${s}`)],
  };
}

/** Desde donde deja el castigo hasta volver a estar ante las puertas en las que se falló. */
export function volver(tramo: number, hasta: Regreso): { puertas: number; casillas: number } {
  let p = volverAEntrar(enElPasillo(tramo), tramo, hasta);
  let puertas = 0;
  let casillas = 0;
  const ir = (id: string) => {
    const pasos = camino(p, id);
    casillas += pasos.slice(1).reduce((n, c, i) => n + Math.hypot(c.tileX - pasos[i].tileX, c.tileY - pasos[i].tileY), 0);
    p = { ...p, posicion: pasos[pasos.length - 1] };
  };
  while (p.mapa !== TRAMOS[tramo]) {
    p = alLlegar(p)?.partida ?? p;
    const n = (TRAMOS as readonly string[]).indexOf(p.mapa);
    const puerta = n < 0 ? PASO[p.mapa] : `puerta-${ENIGMAS[n].buena + 1}`;
    ir(puerta);
    p = interactuar(p, puerta)!.partida;
    puertas++;
  }
  ir(`puerta-${ENIGMAS[tramo].buena + 1}`);
  return { puertas, casillas };
}
