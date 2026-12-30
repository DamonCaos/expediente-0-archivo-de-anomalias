/**
 * Jugadores automáticos para medir el balance (balance.test.ts). No los
 * usa el juego.
 *
 * - `a-lo-bruto`: el mejor golpe de cada cual, siempre, y curar cuando
 *   alguien está mal. No mira la regla, los elementos ni los estados.
 * - `eliminar`: igual, pero sin romper nunca la regla si puede evitarlo.
 * - `contener`: además no remata; baja la vida justo hasta poder sellar.
 */
import { ACCIONES } from '../datos/acciones';
import { objetoPorId } from '../datos/objetos';
import { afinidadConocida, debilitada, ejecutarOrden, ordenDeRonda, ordenEnemiga, rompeProtocolo, sellables, vivos } from './motor';
import type { Combatiente, Efecto, EstadoMotor, Orden } from './tipos';

export type Estilo = 'a-lo-bruto' | 'eliminar' | 'contener';

const dano = (actor: Combatiente, objetivo: Combatiente, efectos: Efecto[]): number => efectos.reduce((s, e) => {
  if (e.tipo === 'dano-fisico') return s + Math.max(1, actor.fuerza * e.potencia - objetivo.defensa + 2);
  if (e.tipo === 'dano-magico') {
    return s + Math.max(1, actor.inteligencia * e.potencia - objetivo.defensa * 0.5 + 2)
      * ((e.elemento && actor.refuerza[e.elemento]) ?? 1);
  }
  return s;
}, 0);

const cura = (actor: Combatiente, objetivo: Combatiente, efectos: Efecto[]): number => efectos.reduce((s, e) => {
  if (e.tipo === 'curar-pv' && objetivo.pv < objetivo.pvMax * 0.55) {
    return s + Math.min(e.base + actor.inteligencia * (e.porInteligencia ?? 0), objetivo.pvMax - objetivo.pv);
  }
  if (e.tipo === 'curar-cordura' && objetivo.cordura < objetivo.corduraMax * 0.35) {
    return s + Math.min(e.base, objetivo.corduraMax - objetivo.cordura) * 0.9;
  }
  return s;
}, 0);

/** Lo que valen los estados que pone o quita. */
const estados = (actor: Combatiente, o: Combatiente, efectos: Efecto[], estilo: Estilo): number => efectos.reduce((s, e) => {
  if (e.tipo === 'quitar-estados') return s + (Object.keys(o.estados).length ? 12 : 0);
  if (e.tipo === 'pagar-cordura') return s - (actor.cordura < actor.corduraMax * 0.5 ? 40 : e.cantidad * 0.5);
  if (e.tipo !== 'poner-estado' || o.estados[e.estado] || o.esAnomalia === actor.esAnomalia) return s;
  if (e.estado === 'veneno') return s + (debilitada(o) ? 0 : o.pvMax * (estilo === 'contener' ? 0.22 : 0.15));
  if (e.estado === 'tramite') return s + (o.tramitado ? 0 : 16);
  return s + (e.estado === 'ceguera' ? 8 : 9);
}, 0);

/** Lo que vale una orden para ese estilo de juego; más es mejor. */
function valor(estado: EstadoMotor, actor: Combatiente, orden: Orden, estilo: Estilo): number {
  const accion = ACCIONES[orden.clave];
  const efectos = accion?.efectos ?? objetoPorId(orden.clave)!.efectos;
  let v = 0.5 + (accion?.costePm ?? 3) * -0.4;
  const objetivos = accion?.objetivo === 'enemigos' ? vivos(estado.enemigos)
    : accion?.objetivo === 'grupo' ? vivos(estado.grupo)
      : [...estado.grupo, ...estado.enemigos].filter((c) => c.id === orden.objetivoId);
  for (const o of objetivos) {
    if (o.esAnomalia) {
      const d = dano(actor, o, efectos);
      if (estilo === 'contener' && !accion.efectos.some((e) => e.tipo === 'dano-fisico' && e.sinMatar)) {
        // Bajarla hasta el umbral vale; rematarla, no.
        if (debilitada(o) || d >= o.pv) v -= 30;
        else v += d;
      } else v += Math.min(d, o.pv) + (d >= o.pv ? 12 : 0) - o.pv * 0.02;
    } else v += cura(actor, o, efectos) * 1.4;
  }
  if (estilo !== 'a-lo-bruto') {
    for (const o of objetivos) v *= v > 0 && o.esAnomalia ? afinidadConocida(estado, actor, orden.clave, o) ?? 1 : 1;
    v += objetivos.reduce((s, o) => s + estados(actor, o, efectos, estilo), 0);
    // A ciegas, la mitad de los golpes se pierden.
    if (actor.estados.ceguera && efectos.some((e) => e.tipo === 'dano-fisico')) v *= 0.5;
  }
  if (accion?.clave === 'defender' && estilo !== 'a-lo-bruto') v += 6;
  if (accion?.clave === 'inspeccionar' && estilo === 'contener') v += 8;
  if (estilo !== 'a-lo-bruto' && rompeProtocolo(estado, orden)) v -= 60;
  return v;
}

/** Cómo quedaría la ronda con lo ya ordenado, para que nadie remate de más. */
function prever(estado: EstadoMotor, ordenes: Orden[]): EstadoMotor {
  const previsto = { ...estado, enemigos: estado.enemigos.map((e) => ({ ...e })) };
  for (const orden of ordenes) {
    const objetivo = previsto.enemigos.find((e) => e.id === orden.objetivoId);
    if (!objetivo) continue;
    if (orden.tipo === 'contener') {
      objetivo.sellada = true;
      previsto.contencion = 0;
    } else {
      const actor = estado.grupo.find((c) => c.id === orden.actorId)!;
      objetivo.pv = Math.max(1, objetivo.pv - Math.round(dano(actor, objetivo, ACCIONES[orden.clave].efectos)));
    }
  }
  return previsto;
}

/** Qué ordenaría a ese personaje, contando con lo que harán los anteriores. */
export function decidir(real: EstadoMotor, previas: Orden[], actor: Combatiente, estilo: Estilo): Orden {
  const estado = prever(real, previas);
  const [debil] = sellables(estado);
  if (estilo === 'contener' && debil) return { actorId: actor.id, tipo: 'contener', clave: 'contener', objetivoId: debil.id };
  const ordenes: Orden[] = [];
  const claves = ['atacar', ...(estilo === 'a-lo-bruto' ? [] : ['defender']), ...actor.acciones];
  for (const clave of claves) {
    const a = ACCIONES[clave];
    if (a.costePm > actor.pm || (a.tipo === 'magia' && actor.estados.mudez)) continue;
    const base = { actorId: actor.id, tipo: a.tipo, clave } as Orden;
    if (a.objetivo === 'enemigo') ordenes.push(...vivos(estado.enemigos).map((e) => ({ ...base, objetivoId: e.id })));
    else if (a.objetivo === 'aliado') ordenes.push(...vivos(estado.grupo).map((e) => ({ ...base, objetivoId: e.id })));
    else ordenes.push(base);
  }
  for (const o of estado.objetos.filter((x) => x.cantidad > 0)) {
    ordenes.push(...vivos(estado.grupo).map((e) => ({ actorId: actor.id, tipo: 'objeto' as const, clave: o.id, objetivoId: e.id })));
  }
  return ordenes.map((o) => ({ o, v: valor(estado, actor, o, estilo) })).reduce((a, b) => (b.v > a.v ? b : a)).o;
}

/** Juega un combate entero. Como en el juego, las órdenes se dan antes de la ronda. */
export function jugar(inicial: EstadoMotor, estilo: Estilo, rng: () => number, maxRondas = 60): EstadoMotor {
  let estado = inicial;
  while (estado.resultado === 'en-curso' && estado.ronda <= maxRondas) {
    const ordenes: Orden[] = [];
    for (const p of vivos(estado.grupo)) ordenes.push(decidir(estado, ordenes, p, estilo));
    for (const id of ordenDeRonda(estado)) {
      if (estado.resultado !== 'en-curso') break;
      const orden = ordenes.find((o) => o.actorId === id)
        ?? (vivos(estado.enemigos).some((e) => e.id === id) ? ordenEnemiga(estado, id, rng) : null);
      if (orden) ({ estado } = ejecutarOrden(estado, orden, rng));
    }
    if (estado.resultado === 'en-curso') estado = { ...estado, ronda: estado.ronda + 1 };
  }
  return estado;
}

/** Azar repetible (mulberry32). */
export function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
