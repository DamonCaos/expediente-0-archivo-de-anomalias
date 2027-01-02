/**
 * Jugadores automáticos para medir el balance (balance.test.ts). No los
 * usa el juego.
 *
 * - `a-lo-bruto`: el mejor golpe de cada cual, siempre, y curar cuando
 *   alguien está mal. No mira la regla, los elementos ni los estados.
 * - `eliminar`: igual, pero sin romper la regla que conoce si puede evitarlo.
 * - `contener`: además no remata; baja la vida justo hasta poder sellar.
 *
 * Ninguno sabe más que quien juega: si la regla no se ha descubierto, no la
 * cumplen salvo por casualidad, y los dos últimos procuran inspeccionar.
 *
 * Tampoco se quedan esperando. Si pasan unas rondas sin avanzar dejan de
 * cubrirse y pegan, aunque sea poco; y si ni así, rompen la regla y pagan el
 * castigo. Sin esto, con Crawly en el suelo, los otros dos se defendían por
 * turnos para siempre, y Pristel sola no atacaba nunca en «Silencio».
 */
import { ACCIONES } from '../datos/acciones';
import { ESPECIES } from '../datos/anomalias';
import { esParaCaidos, objetoPorId } from '../datos/objetos';
import {
  FALLO_A_BORROSO, afinidadConocida, avisaRuptura, avisoRebobinado, cerrarRonda, debilitada, defensaDe, ejecutarOrden, elementoDe, enPie, vivos,
} from './motor';
import { anunciar, conPrevias } from './llamada';
import { ordenesLegales, planificarRonda } from './ordenes';
import type { Combatiente, Efecto, EstadoMotor, Orden } from './tipos';

export type Estilo = 'a-lo-bruto' | 'eliminar' | 'contener';

/**
 * Lo que cree que hará ese golpe con lo que el menú le dice: vida, sus
 * números y los puntos flacos ya descubiertos. `tirada`, de 0 a 4, es la
 * parte que pone la suerte.
 */
const dano = (estado: EstadoMotor, actor: Combatiente, objetivo: Combatiente, clave: string, tirada = 2): number => {
  const afinidad = afinidadConocida(estado, actor, clave, objetivo) ?? 1;
  return (ACCIONES[clave]?.efectos ?? []).reduce((s, e) => {
    const base = e.tipo === 'dano-fisico' ? actor.fuerza * e.potencia - defensaDe(objetivo)
      : e.tipo === 'dano-magico' ? actor.inteligencia * e.potencia - defensaDe(objetivo) * 0.5 : null;
    if (base === null) return s;
    const elemento = elementoDe(actor, clave);
    const acierto = e.tipo === 'dano-fisico' && objetivo.estados.borroso ? 1 - FALLO_A_BORROSO : 1;
    return s + Math.max(1, base + tirada) * afinidad * ((elemento && actor.refuerza[elemento]) ?? 1) * acierto;
  }, 0);
};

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

/** Lo que vale una orden para ese estilo de juego; más es mejor. `prisa`: 1, ya no se cubre; 2, ni mira la regla. */
function valor(estado: EstadoMotor, actor: Combatiente, orden: Orden, estilo: Estilo, prisa: number): number {
  const accion = ACCIONES[orden.clave];
  const efectos = accion?.efectos ?? objetoPorId(orden.clave)!.efectos;
  let v = 0.5 + (accion?.costePm ?? 3) * -0.4;
  const objetivos = accion?.objetivo === 'enemigos' ? vivos(estado.enemigos)
    : accion?.objetivo === 'grupo' ? vivos(estado.grupo)
      : [...estado.grupo, ...estado.enemigos].filter((c) => c.id === orden.objetivoId);
  for (const o of objetivos) {
    // Levantar a alguien vale por todo lo que hará después, salvo que la ronda vaya a deshacerse.
    if (orden.tipo === 'objeto' && esParaCaidos(orden.clave)) v += avisoRebobinado(estado, false) === 'ahora' ? -30 : 45;
    // A la que otro va a sellar, ni tocarla: el golpe se iría a la siguiente.
    else if (!enPie(o)) v -= 25;
    else if (o.esAnomalia) {
      const d = dano(estado, actor, o, orden.clave);
      if (estilo === 'contener' && !accion.efectos.some((e) => e.tipo === 'dano-fisico' && e.sinMatar)) {
        // Bajarla hasta el umbral vale; rematarla, no, ni por mala suerte.
        if (debilitada(o) || dano(estado, actor, o, orden.clave, 4) >= o.pv) v -= 30;
        else v += d;
      } else v += Math.min(d, o.pv) + (d >= o.pv ? 12 : 0) - o.pv * 0.02;
    // Curarse cada ronda lo mismo que se pierde tampoco es avanzar.
    } else v += cura(actor, o, efectos) * (prisa > 1 ? 0 : 1.4);
  }
  if (estilo !== 'a-lo-bruto') {
    v += objetivos.reduce((s, o) => s + estados(actor, o, efectos, estilo), 0);
    // A ciegas, la mitad de los golpes se pierden.
    if (actor.estados.ceguera && efectos.some((e) => e.tipo === 'dano-fisico')) v *= 0.5;
  }
  if (accion?.clave === 'defender' && estilo !== 'a-lo-bruto' && !prisa) v += 6;
  if (accion?.clave === 'inspeccionar' && estilo === 'contener') v += 8;
  // A quien no tiene ficha no se le lee la regla: se aprende rompiéndola.
  if (accion?.clave === 'inspeccionar' && estilo !== 'a-lo-bruto' && !estado.protocoloConocido
    && !objetivos.some((o) => ESPECIES[o.especie]?.observaciones)) v += 40;
  if (estilo !== 'a-lo-bruto' && prisa < 2 && avisaRuptura(estado, orden)) v -= 60;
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
      objetivo.pv = Math.max(1, objetivo.pv - Math.round(dano(estado, actor, objetivo, orden.clave)));
    }
  }
  return previsto;
}

/**
 * Qué ordenaría a ese personaje. Elige solo entre lo que el menú le
 * ofrecería ahora mismo; contar con lo que harán los anteriores le sirve
 * para calcular el daño, no para adelantarse a lo que aún no ha pasado.
 */
export function decidir(previo: EstadoMotor, previas: Orden[], actor: Combatiente, estilo: Estilo, prisa = 0): Orden {
  const real = conPrevias(previo, previas);
  const previsto = prever(real, previas);
  const legales = ordenesLegales(real, previas, actor.id);
  const sello = legales.find((o) => o.tipo === 'contener');
  if (estilo === 'contener' && sello) return sello;
  // En cuanto puede acudir un jefe, se le llama: es lo que haría cualquiera.
  const llamada = legales.find((o) => o.tipo === 'invocar');
  if (llamada) return llamada;
  return legales
    .filter((o) => o.tipo !== 'huir' && o.tipo !== 'contener' && !(estilo === 'a-lo-bruto' && o.tipo === 'defender'))
    .map((o) => ({ o, v: valor(previsto, actor, o, estilo, prisa) })).reduce((a, b) => (b.v > a.v ? b : a)).o;
}

/** Las órdenes de todo el grupo para esta ronda, una tras otra como en el menú. */
export function ordenar(estado: EstadoMotor, estilo: Estilo, prisa = 0): Orden[] {
  const ordenes: Orden[] = [];
  for (const p of vivos(estado.grupo)) ordenes.push(decidir(estado, ordenes, p, estilo, prisa));
  return ordenes;
}

/** Rondas sin avanzar que aguanta un bot antes de dejar de cubrirse; al doble, rompe la regla. */
const PACIENCIA = 3;
/** Ningún combate de verdad dura tanto: quien llega aquí no estaba acabando. */
export const MAX_RONDAS = 60;

const vidaEnfrente = (estado: EstadoMotor): number => vivos(estado.enemigos).reduce((s, e) => s + e.pv, 0);

/**
 * Juega un combate entero con las mismas piezas que la escena. Si se llega a
 * `maxRondas` vuelve sin acabar: mirar `finDe` antes de darlo por perdido.
 * `ver` recibe lo que la escena contaría tras cada orden y al cerrar la ronda.
 */
export function jugar(
  inicial: EstadoMotor, estilo: Estilo, rng: () => number, maxRondas = MAX_RONDAS,
  ver: (antes: EstadoMotor, despues: EstadoMotor, mensajes: string[]) => void = () => {},
): EstadoMotor {
  let estado = inicial;
  let parados = 0;
  /** Lo más que ha llegado a haber de Contención desde el último sello. */
  let tope = 0;
  while (estado.resultado === 'en-curso' && estado.ronda <= maxRondas) {
    estado = anunciar(estado, rng);
    const antes = estado;
    for (const orden of planificarRonda(estado, ordenar(estado, estilo, Math.floor(parados / PACIENCIA)), rng)) {
      const hecha = ejecutarOrden(estado, orden, rng);
      ver(estado, hecha.estado, hecha.mensajes);
      ({ estado } = hecha);
    }
    const cierre = cerrarRonda(estado);
    ver(estado, cierre.estado, cierre.mensajes);
    ({ estado } = cierre);
    // Avanzar es quitarles vida o acercarse al sello; recuperar la Contención
    // que se perdió al romper la regla, no. Cada ronda que avanza perdona una
    // que no: pegar poco y curarse mucho también es atascarse.
    const avanza = vidaEnfrente(estado) < vidaEnfrente(antes) || estado.contencion > tope;
    tope = vivos(estado.enemigos).length < vivos(antes.enemigos).length ? estado.contencion : Math.max(tope, estado.contencion);
    parados = Math.max(0, parados + (avanza ? -1 : 1));
  }
  return estado;
}

/** Cómo acabó de verdad. `limite` no es perder: es que el simulador dejó de mirar. */
export type Fin = 'victoria' | 'derrota' | 'huida' | 'limite';
export const finDe = ({ resultado }: EstadoMotor): Fin => (resultado === 'en-curso' ? 'limite' : resultado);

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
