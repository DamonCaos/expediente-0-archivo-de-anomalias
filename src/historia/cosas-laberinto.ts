/**
 * Qué hay en el laberinto, según por dónde va la partida: la sala de cada
 * sector y las seis bifurcaciones. Qué pasa al tocarlo está en laberinto.ts.
 */
import { TRAMOS, type IdTramo } from '../datos/clasificadora';
import { ENIGMAS, LABERINTO } from '../datos/guion-clasificadora';
import { DEPOSITO, type IdCama } from '../datos/guion-laberinto';
import type { IdSector } from '../datos/sectores';
import type { Partida } from '../progreso/progreso';
import { cosa, type Cosa } from './cosa';

export type MapaLaberinto = IdSector | IdTramo;

/** Lo que abre la salida de cada sector. Una vez hecho, no hay que repetirlo nunca. */
export const ABIERTO: Record<IdSector, string> = { 'sector-recepcion': 'arco', 'sector-cintas': 'compuerta', 'sector-deposito': 'control' };

// ---------- Las maletas de las cintas ----------

/**
 * Los cuatro tramos, en el orden en que los recorre una maleta: abajo al
 * oeste, abajo al este, arriba al este y, arriba al oeste, la báscula. Del
 * último se vuelve al primero.
 */
const TRAMO_CINTA: [x: number, y: number, alza: number][] = [[5, 6, 4], [13, 6, 4], [13, 3, 12], [5, 3, 12]];
export const BASCULA = 3;
export interface Maletas { azul: number; roja: number }
const MALETAS_AL_EMPEZAR: Maletas = { azul: 0, roja: 1 };
const GUARDADAS = /^cintas-([0-3])([0-3])$/;
/** Dónde está cada una. Va en una sola marca; si la que hay no vale, como al principio. */
export function maletasDe({ marcas }: Pick<Partida, 'marcas'>): Maletas {
  const [, azul, roja] = marcas.map((m) => GUARDADAS.exec(m)).find(Boolean) ?? [];
  return azul === undefined || azul === roja ? MALETAS_AL_EMPEZAR : { azul: Number(azul), roja: Number(roja) };
}
export const conMaletas = (p: Partida, { azul, roja }: Maletas): Partida =>
  ({ ...p, marcas: [...p.marcas.filter((m) => !GUARDADAS.test(m)), `cintas-${azul}${roja}`] });
/** En qué casilla se ve lo que está en ese tramo. */
export const casillaTramo = (tramo: number) => ({ tileX: TRAMO_CINTA[tramo][0], tileY: TRAMO_CINTA[tramo][1] });

// ---------- Por sitios ----------

const recepcion = (p: Partida): Cosa[] => {
  const marca = (m: string) => p.marcas.includes(m);
  const abierto = marca('arco');
  return [
    cosa('salida', 'puerta', 'Escaleras arriba', 'Volver', [3, 11]),
    cosa('arco', 'puerta', 'Arco de lectura', 'Pasar', [6, 2], { rotulo: abierto ? 'SIN DATOS' : 'LECTURA' }),
    cosa('montacargas', 'puerta', 'Montacargas', 'Usar', [14, 2], { rotulo: 'MONTACARGAS' }),
    cosa('pantalla', 'mueble', 'Norma del arco', 'Leer', [17, 3], { pendiente: !abierto && !marca('norma-arco') }),
    cosa('casillero', 'mueble', 'Casillero de etiquetas', 'Mirar', [10, 3], { pendiente: !abierto && !marca('etiquetas') }),
    cosa('baul', 'mueble', 'Baúl con ruedas', abierto ? 'Mirar' : 'Etiquetar', abierto ? [7, 3] : [11, 7], { dibujo: 'maleta-alta', bloquea: true, pendiente: !abierto && marca('etiquetas') }),
    cosa('sello', 'mueble', 'Sello de goma', 'Mirar', [5, 9]),
    cosa('turnos', 'mueble', 'Dispensador de turno', 'Mirar', [20, 7]),
    cosa('cajon', 'mueble', 'Cajón del mostrador', 'Abrir', [3, 4]),
  ];
};

const cintas = (p: Partida): Cosa[] => {
  const marca = (m: string) => p.marcas.includes(m);
  const abierta = marca('compuerta');
  const { azul, roja } = maletasDe(p);
  const maleta = (color: 'azul' | 'roja', tramo: number, golpes?: number[]) => {
    const [x, y, alza] = TRAMO_CINTA[tramo];
    return cosa(`maleta-${color}`, 'mueble', `Maleta ${color}`, 'Golpear', [x, y], { dibujo: color === 'azul' ? 'bulto-azul' : 'bulto-rojo', alza, golpes });
  };
  const palanca = (id: string, nombre: string, x: number) =>
    cosa(id, 'mueble', nombre, abierta ? 'Mirar' : 'Mover', [x, 4], { dibujo: 'palanca', bloquea: true });
  return [
    cosa('salida', 'puerta', 'Pasillo anterior', 'Volver', [9, 11]),
    cosa('compuerta', 'puerta', 'Compuerta', abierta ? 'Pasar' : 'Mirar', [9, 3], { rotulo: abierta ? 'PERSONAS: 1' : 'PERSONAS: 0' }),
    cosa('montacargas', 'puerta', 'Montacargas', 'Usar', [7, 5]),
    palanca('palanca-oeste', 'Palanca oeste', 2), palanca('palanca-este', 'Palanca este', 16),
    cosa('taza', 'mueble', 'Taza con cordel', 'Golpear', [11, 4], { dibujo: 'mesa-tazas', bloquea: true, pendiente: !abierta && !marca('taza-cintas') }),
    // Solo contesta cuando se la llama: entonces el asa ya no para.
    maleta('azul', azul, marca('taza-cintas') ? [2] : undefined), maleta('roja', roja),
    cosa('expediente-1987', 'nota', 'Carpeta caída', 'Leer', [13, 10], { dibujo: 'nota', pendiente: !marca('expediente-1987') }),
  ];
};

const CAMAS: [IdCama, [number, number]][] = [['ramiro', [5, 4]], ['benita', [5, 9]], ['casilda', [13, 9]]];
const deposito = (p: Partida): Cosa[] => {
  const abierto = p.marcas.includes('control');
  return [
    cosa('salida', 'puerta', 'Pasillo anterior', 'Volver', [8, 11]),
    cosa('control', 'puerta', 'Control de salida', abierto ? 'Pasar' : 'Mirar', [18, 3], { rotulo: abierto ? 'ABIERTO' : 'CONTROL' }),
    cosa('montacargas', 'puerta', 'Montacargas', 'Usar', [14, 11], { rotulo: 'MONTACARGAS' }),
    cosa('sala-tazas', 'puerta', 'Sala de las tazas', 'Entrar', [2, 4], { rotulo: 'TÉ' }),
    // Ninguna dice quién es: se sabe por a quién llaman las demás.
    ...CAMAS.map(([id, donde]) => cosa(`cama-${id}`, 'mueble', 'Litera', 'Escuchar', donde,
      { rotulo: abierto ? undefined : DEPOSITO.camas[id].voz, pendiente: !abierto && !p.marcas.includes(`cama-${id}`) })),
    cosa('taquilla', 'mueble', 'Taquilla 12', 'Abrir', [1, 7]),
  ];
};

/** Las puertas de cada bifurcación, de izquierda a derecha. Con dos, los extremos. */
const puertasDe = (n: number): [number, number][] => (ENIGMAS[n].puertas.length === 2 ? [[5, 2], [14, 2]] : [[4, 2], [9, 2], [14, 2]]);
export const idPuerta = (i: number): string => `puerta-${i + 1}`;

const tramo = (n: number): Cosa[] => [
  cosa('salida', 'puerta', n ? 'Pasillo anterior' : 'Escaleras arriba', 'Volver', [10, 11]),
  cosa('letrero', 'mueble', 'Letrero', 'Leer', [12, 6], { dibujo: 'pantalla', bloquea: true }),
  ...ENIGMAS[n].puertas.map((rotulo, i) => cosa(idPuerta(i), 'puerta', rotulo ? `«${rotulo}»` : LABERINTO.puertaSinNombre, 'Abrir',
    puertasDe(n)[i], { dibujo: 'puerta-pasillo', rotulo: rotulo || undefined })),
];

export const COSAS_LABERINTO = {
  'sector-recepcion': recepcion, 'sector-cintas': cintas, 'sector-deposito': deposito,
  ...Object.fromEntries(TRAMOS.map((id, n) => [id, () => tramo(n)])) as Record<IdTramo, () => Cosa[]>,
};
