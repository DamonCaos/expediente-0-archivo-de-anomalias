/**
 * Las cuentas de `npm run simular`: Brumalta jugada por bots, de partida
 * nueva al Relojero, con la bolsa, el dinero y el nivel que se lleven
 * puestos y durmiendo antes del jefe si hay monedas. Sin imprimir nada, para
 * poder probarlo.
 *
 * Un combate que llega al límite de rondas no es una derrota: ni cobra, ni
 * manda a dormir, ni gasta la bolsa. Esa vuelta se corta ahí, se cuenta
 * aparte y no entra en ninguna media.
 */
import { azar, finDe, jugar, type Estilo, type Fin } from '../src/combate/bots';
import { crearAnomalias } from '../src/combate/combatientes';
import { crearCombate } from '../src/combate/motor';
import type { EstadoMotor } from '../src/combate/tipos';
import { ENCUENTROS } from '../src/datos/encuentros';
import { PROTOCOLOS } from '../src/datos/protocolos';
import {
  PRECIO_POSADA, aplicarResultadoCombate, combatientesDesdePartida, descansarEnPosada, enemigosEscalados,
  estadisticasDe, experienciaParaNivel, invocacionesDe, nivelMedioGrupo, partidaNueva, recoger, reposarEnSilla, type Partida,
} from '../src/progreso/progreso';

/** Veces que se intenta el mismo combate antes de darse por atascado. */
export const INTENTOS = 5;

export type Pelea = (partida: Partida, encuentro: string, rng: () => number) => EstadoMotor;

/** Un bot de ese estilo, con la regla leída o por descubrir y los jefes que haya contenido, más los que se le presten. */
export const conBot = (estilo: Estilo, sabe: boolean, prestadas: string[] = []): Pelea => (partida, encuentro, rng) => {
  const { anomalias, protocolo } = ENCUENTROS[encuentro];
  return jugar(crearCombate(
    combatientesDesdePartida(partida), enemigosEscalados(nivelMedioGrupo(partida), crearAnomalias(anomalias)),
    partida.inventario, PROTOCOLOS[protocolo], sabe || partida.claves.includes(PROTOCOLOS[protocolo].claveId), partida.probados,
    [...invocacionesDe(partida).map((i) => i.id), ...prestadas],
  ), estilo, rng);
};

export interface Vuelta {
  /** `cortada`: un combate llegó al límite y no se sabe cómo habría seguido. */
  acaba: 'completa' | 'atascada' | 'cortada';
  /** Dónde se quedó, si no la completó. */
  en?: string;
  finales: Record<Fin, number>;
  noches: number;
  partida: Partida;
  /** Del combate con el jefe, cuando se gana. */
  jefe?: { nivel: number; intento: number; sellado: boolean; rondas: number; vida: number };
}

const vidaDe = ({ grupo }: EstadoMotor): number =>
  grupo.reduce((s, c) => s + c.pv, 0) / grupo.reduce((s, c) => s + c.pvMax, 0);

/** Lo que se lleva quien vacía los armarios y la caja del Archivo. */
const conLoDelCamino = (): Partida => recoger(partidaNueva(), ['pocion', 'botiquin', 'tonico-cordura'], 15);

/** Una vuelta entera. La misma semilla da siempre la misma. */
export function simularVuelta(encuentros: string[], pelear: Pelea, semilla: number, inicial = conLoDelCamino()): Vuelta {
  const rng = azar(semilla);
  const v: Vuelta = {
    acaba: 'completa', noches: 0, finales: { victoria: 0, derrota: 0, huida: 0, limite: 0 },
    partida: inicial,
  };
  const descansar = () => {
    if (v.partida.dinero < PRECIO_POSADA) { v.partida = reposarEnSilla(v.partida).partida; return; }
    v.partida = descansarEnPosada(v.partida).partida;
    v.noches++;
  };
  for (const id of encuentros) {
    const esJefe = id === 'relojero';
    if (esJefe || v.partida.grupo.some((p) => p.pv < estadisticasDe(p).pvMax * 0.6)) descansar();
    const nivel = nivelMedioGrupo(v.partida);
    for (let intento = 1; ; intento++) {
      const estado = pelear(v.partida, id, rng);
      const fin = finDe(estado);
      v.finales[fin]++;
      if (fin === 'limite') return { ...v, acaba: 'cortada', en: id };
      v.partida = aplicarResultadoCombate(v.partida, estado, ENCUENTROS[id].nivelZona, rng).partida;
      if (fin === 'victoria') {
        if (esJefe) {
          v.jefe = { nivel, intento, sellado: estado.enemigos.every((e) => e.sellada), rondas: estado.ronda, vida: vidaDe(estado) };
        }
        break;
      }
      if (intento === INTENTOS) return { ...v, acaba: 'atascada', en: id };
      descansar();
    }
  }
  return v;
}

/** Un combate suelto a un nivel dado, con el grupo entero y la bolsa del principio, o sin ella. */
export function simularSuelto(encuentro: string, nivel: number, pelear: Pelea, semilla: number, conBolsa = true): EstadoMotor {
  const partida = partidaNueva();
  if (!conBolsa) partida.inventario = [];
  for (const p of partida.grupo) {
    Object.assign(p, { nivel, experiencia: experienciaParaNivel(nivel) });
    const s = estadisticasDe(p);
    Object.assign(p, { pv: s.pvMax, pm: s.pmMax, cordura: s.corduraMax });
  }
  return pelear(partida, encuentro, azar(semilla));
}

/** La semilla de cada vuelta: fijas, para que dos ejecuciones se puedan comparar. */
export const semillaDe = (i: number): number => i * 7919 + 1;
