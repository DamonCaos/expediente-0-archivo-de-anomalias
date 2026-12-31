/**
 * Lo que se lee al elegir equipo, en la tienda y en Grupo › Equipo. Es la
 * misma lista y la misma comparación en los dos sitios: en la tienda se
 * puede comprar lo que falta y fuera solo se cambia lo que ya es del grupo.
 * Texto puro, con tests.
 */
import type { Elemento, Estadisticas } from '../combate/tipos';
import { ELEMENTOS } from '../datos/elementos';
import { CATALOGO_EQUIPO, RANURAS, efectosDeEquipo, piezaPorId, puedeLlevar, type RanuraEquipo } from '../datos/equipo';
import { nombreDe } from '../datos/personajes';
import {
  comprarEquipo, estadisticasDe, ponerPieza, precioPara, quienLleva, type Partida, type PersonajeGuardado,
} from '../progreso/progreso';

/** Qué se le puede hacer a una pieza desde aquí. Cambiar es gratis; comprar, no. */
export type Gesto = 'poner' | 'pasar' | 'comprar';

export interface FichaPieza {
  id: string;
  texto: string;
  detalle: string;
  /** Null si ya la lleva o no está al alcance. */
  gesto: Gesto | null;
}

export function fichasPiezas(
  partida: Partida, personajeId: string, ranura: RanuraEquipo, enTienda: boolean,
): FichaPieza[] {
  return CATALOGO_EQUIPO.filter((p) => p.ranura === ranura && puedeLlevar(p.id, personajeId)).map((p) => {
    const precio = precioPara(partida, p.precio);
    const lleva = quienLleva(partida, p.id);
    const [estado, gesto]: [string, Gesto | null] = lleva === personajeId ? ['Puesta', null]
      : lleva ? [`La lleva ${nombreDe(lleva)}`, 'pasar']
        : partida.equipoPoseido.includes(p.id) ? ['En la bolsa', 'poner']
          : enTienda ? [`${precio} monedas`, partida.dinero >= precio ? 'comprar' : null]
            : ['En la tienda', null];
    return { id: p.id, texto: p.nombre, detalle: `${estado}. ${p.descripcion}`, gesto };
  });
}

export interface Renglon { texto: string; tono: 'sube' | 'baja' }

/** Lo que le pasa a una persona con el cambio. */
export interface CambioAgente {
  id: string;
  nombre: string;
  sale: string;
  entra: string;
  renglones: Renglon[];
  /** Lo que se pierde de verdad: vida, PM o cordura que ya se tenían. */
  avisos: string[];
}

const DERIVADAS: [keyof Estadisticas, string][] = [
  ['fuerza', 'FUE'], ['defensa', 'DEF'], ['agilidad', 'AGI'], ['inteligencia', 'INT'], ['carisma', 'CAR'],
];
const sinArticulo = (e: Elemento): string => ELEMENTOS[e].replace(/^(el|la) /, '');

function cambioDe(antes: PersonajeGuardado, ahora: PersonajeGuardado, ranura: RanuraEquipo): CambioAgente {
  const [a, b] = [estadisticasDe(antes), estadisticasDe(ahora)];
  const [x, y] = [efectosDeEquipo(antes.equipo), efectosDeEquipo(ahora.equipo)];
  const renglones: Renglon[] = [];
  const pon = (texto: string, mejora: boolean) => renglones.push({ texto, tono: mejora ? 'sube' : 'baja' });
  for (const [clave, max, sigla] of [['pv', 'pvMax', 'PV'], ['pm', 'pmMax', 'PM'], ['cordura', 'corduraMax', 'COR']] as const) {
    if (a[max] !== b[max]) pon(`${sigla} ${antes[clave]}/${a[max]} → ${ahora[clave]}/${b[max]}`, b[max] > a[max]);
  }
  for (const [clave, sigla] of DERIVADAS) if (a[clave] !== b[clave]) pon(`${sigla} ${a[clave]} → ${b[clave]}`, b[clave] > a[clave]);
  if (x.arma !== y.arma && y.arma) pon(`Golpes: de ${x.arma ? sinArticulo(x.arma) : 'nada'} a ${sinArticulo(y.arma)}`, true);
  for (const e of Object.keys(ELEMENTOS) as Elemento[]) {
    const [r0, r1] = [x.refuerza[e] ?? 1, y.refuerza[e] ?? 1];
    if (r0 !== r1) pon(`Su daño de ${sinArticulo(e)}: ×${r0} → ×${r1}`.replace(/\./g, ','), r1 > r0);
    const [f0, f1] = [x.afinidad[e] ?? 1, y.afinidad[e] ?? 1];
    if (f0 !== f1) pon(`Recibe de ${sinArticulo(e)}: ×${f0} → ×${f1}`.replace(/\./g, ','), f1 < f0);
  }
  for (const s of y.inmune.filter((s) => !x.inmune.includes(s))) pon(`Inmune a la ${s}`, true);
  for (const s of x.inmune.filter((s) => !y.inmune.includes(s))) pon(`Ya no es inmune a la ${s}`, false);
  const pierde = ([['pv', 'PV'], ['pm', 'PM'], ['cordura', 'de cordura']] as const)
    .filter(([clave]) => ahora[clave] < antes[clave]).map(([clave, que]) => `${antes[clave] - ahora[clave]} ${que}`);
  return {
    id: ahora.id, nombre: nombreDe(ahora.id),
    sale: piezaPorId(antes.equipo[ranura])!.nombre, entra: piezaPorId(ahora.equipo[ranura])!.nombre,
    renglones,
    avisos: pierde.length ? [`Pierde ${pierde.join(' y ')}, y no vuelve al cambiar otra vez.`] : [],
  };
}

/**
 * Cómo quedaría todo: se hace el cambio de verdad sobre una copia y se
 * compara. Null si no se puede. La partida que devuelve es la que se guarda
 * al confirmar.
 */
export function compararPieza(
  partida: Partida, piezaId: string, personajeId: string, gesto: Gesto,
): { partida: Partida; mensaje: string; agentes: CambioAgente[] } | null {
  const r = (gesto === 'comprar' ? comprarEquipo : ponerPieza)(partida, piezaId, personajeId);
  if (r.partida === partida) return null;
  const { ranura } = piezaPorId(piezaId)!;
  const agentes = r.partida.grupo
    .map((ahora, i) => ({ antes: partida.grupo[i], ahora }))
    .filter(({ antes, ahora }) => antes.equipo[ranura] !== ahora.equipo[ranura])
    .map(({ antes, ahora }) => cambioDe(antes, ahora, ranura))
    // Primero, quien la recibe.
    .sort((x) => (x.id === personajeId ? -1 : 1));
  return { ...r, agentes };
}

/** «Arma», «Protección» o «Sello», y lo que lleva puesto en ella. */
export const ranurasDe = (p: PersonajeGuardado): { ranura: RanuraEquipo; texto: string; detalle: string }[] =>
  (Object.keys(RANURAS) as RanuraEquipo[]).map((ranura) => {
    const puesta = piezaPorId(p.equipo[ranura])!;
    return { ranura, texto: `${RANURAS[ranura]}: ${puesta.nombre}`, detalle: puesta.descripcion };
  });
