/**
 * Brumalta andada de verdad por bots: del tren al tren, casilla a casilla,
 * con las mismas funciones que usa el juego para la historia, los choques y
 * lo que sale al paso. Mide cuántos encuentros tocan según por dónde se vaya.
 *
 * Los bots van por el camino más corto y no se paran a mirar: una persona
 * anda más. Por eso hay recorridos con rodeos, que son una suposición.
 */
import { azar, finDe } from '../src/combate/bots';
import { ENCUENTROS } from '../src/datos/encuentros';
import { TUMORES } from '../src/datos/tumores';
import { alAlcance, cosasDe, sePisa } from '../src/historia/cosas';
import { darCuerda, interactuar, subirAlTren, trasCombate, volverALaPosada } from '../src/historia/historia';
import type { Casilla } from '../src/mapa/tipos';
import { alLlegarA, andar } from '../src/mapa/tumores';
import {
  PRECIO_POSADA, aplicarResultadoCombate, descansarEnPosada, estadisticasDe, nivelMedioGrupo, partidaNueva,
  reposarEnSilla, type Partida,
} from '../src/progreso/progreso';
import type { Pelea } from './simulador';

/** 78 píxeles por segundo, a 30 fotogramas: lo que se avanza en uno, en casillas. */
const FOTOGRAMA = 78 / 16 / 30;
const INTENTOS = 5;
/** Lo lejos que se va, en casillas, quien da un rodeo. */
const DESVIO = 9;

export interface Plan {
  nombre: string;
  /** Lo que se visita en el pueblo antes de entrar en el Archivo, en orden. */
  visitas: string[];
  /** Probabilidad de desviarse a un punto cercano al azar antes de cada visita. */
  rodeos: number;
  /** Se queda en la calle sur hasta tener este nivel. */
  entrenaHasta?: number;
  /** Por dónde pasa, ya con el caso resuelto, antes de volver al tren. Sin nada, va derecho. */
  tras?: string[];
}

const TESTIMONIOS = ['reloj', 'panadera'];
const NOTAS = ['clave-nunca-repitas', 'clave-no-mires', 'clave-silencio'];
export const PLANES: Record<'corto' | 'normal' | 'rodeos' | 'despedida' | 'entero' | 'entrenar', Plan> = {
  corto: { nombre: 'Corto: dos testimonios y al Archivo', visitas: TESTIMONIOS, rodeos: 0 },
  normal: { nombre: 'Normal: los tres, una nota, tienda y posada', visitas: ['reloj', 'nino', 'posada', NOTAS[0], 'tienda', 'panadera'], rodeos: 0 },
  rodeos: { nombre: 'Normal, dando rodeos', visitas: ['reloj', 'nino', 'posada', NOTAS[0], 'tienda', 'panadera'], rodeos: 0.6 },
  despedida: { nombre: 'Normal, y tras el jefe, posada y tienda antes del tren', visitas: ['reloj', 'nino', 'posada', NOTAS[0], 'tienda', 'panadera'], rodeos: 0, tras: ['posada', 'tienda'] },
  entero: { nombre: 'Todo el pueblo: también el callejón y la calle sur', visitas: ['reloj', 'nino', 'posada', ...NOTAS, 'tienda', 'panadera'], rodeos: 0 },
  entrenar: { nombre: 'Entrenar en la calle sur hasta nivel 3', visitas: ['reloj', 'panadera', NOTAS[2]], rodeos: 0, entrenaHasta: 3 },
};

export interface Recorrido {
  acaba: 'completo' | 'atascado' | 'cortado';
  en?: string;
  /** Casillas andadas por el pueblo, y las que contaban para que saliera algo. */
  pueblo: number;
  elegible: number;
  /** Encuentros al azar: qué formación, y si fue antes de entrar en el Archivo, mientras, o después del jefe. */
  salen: { encuentro: string; cuando: 'antes' | 'durante' | 'despues'; nivel: number; casilla: Casilla; acude: boolean }[];
  derrotas: { encuentro: string; nivel: number }[];
  noches: number;
  nivelJefe: number | null;
  intentosJefe: number;
  partida: Partida;
}

class Corte extends Error {}

/** El camino más corto a pie hasta tener eso al alcance (o hasta esa casilla), en ocho direcciones y sin cortar esquinas. */
export function camino(partida: Partida, meta: string | Casilla): Casilla[] {
  const cosas = cosasDe(partida);
  const cosa = typeof meta === 'string' ? cosas.find((c) => c.id === meta) : undefined;
  if (typeof meta === 'string' && !cosa) throw new Error(`${meta} no está en ${partida.mapa}`);
  const llega = (c: Casilla) => (cosa ? alAlcance(c, cosa) : c.tileX === (meta as Casilla).tileX && c.tileY === (meta as Casilla).tileY);
  const sabidas = new Map<number, boolean>();
  const libre = (x: number, y: number) => {
    const k = y * 1000 + x;
    if (!sabidas.has(k)) sabidas.set(k, sePisa(partida, x, y, cosas));
    return sabidas.get(k)!;
  };
  const clave = (c: Casilla) => c.tileY * 1000 + c.tileX;
  const coste = new Map([[clave(partida.posicion), 0]]);
  const padre = new Map<number, Casilla>();
  /** De lejos a cerca: la siguiente es siempre la última. */
  const abiertas: [number, Casilla][] = [[0, partida.posicion]];
  const cerradas = new Set<number>();
  while (abiertas.length) {
    const [, c] = abiertas.pop()!;
    if (cerradas.has(clave(c))) continue;
    cerradas.add(clave(c));
    if (llega(c)) {
      const pasos = [c];
      while (padre.has(clave(pasos[0]))) pasos.unshift(padre.get(clave(pasos[0]))!);
      return pasos;
    }
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const n = { tileX: c.tileX + dx, tileY: c.tileY + dy };
      if ((!dx && !dy) || !libre(n.tileX, n.tileY) || !libre(c.tileX + dx, c.tileY) || !libre(c.tileX, c.tileY + dy)) continue;
      const total = coste.get(clave(c))! + Math.hypot(dx, dy);
      if (total >= (coste.get(clave(n)) ?? Infinity)) continue;
      coste.set(clave(n), total);
      padre.set(clave(n), c);
      let k = abiertas.length;
      while (k && abiertas[k - 1][0] < total) k--;
      abiertas.splice(k, 0, [total, n]);
    }
  }
  throw new Error(`no se llega a ${JSON.stringify(meta)} en ${partida.mapa}`);
}

/** Por dónde alguien daría un rodeo: las plazas y calles de arriba a las que se llega a pie. */
function sitiosDe(partida: Partida): Casilla[] {
  const cosas = cosasDe(partida);
  const cola = [partida.posicion];
  const vistas = new Set([`${cola[0].tileX},${cola[0].tileY}`]);
  for (const { tileX, tileY } of cola) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = { tileX: tileX + dx, tileY: tileY + dy };
    const clave = `${n.tileX},${n.tileY}`;
    if (vistas.has(clave) || !sePisa(partida, n.tileX, n.tileY, cosas)) continue;
    vistas.add(clave);
    cola.push(n);
  }
  return cola.filter((c) => c.tileY > 5 && c.tileY < 18 && c.tileX > 7);
}

export function recorrer(plan: Plan, pelear: Pelea, semilla: number): Recorrido {
  const rng = azar(semilla);
  let p = partidaNueva(semilla);
  let resto = 0;
  /** Si en el último combate acudió un jefe contenido. */
  let acude = false;
  const r: Recorrido = {
    acaba: 'completo', pueblo: 0, elegible: 0, salen: [], derrotas: [], noches: 0, nivelJefe: null, intentosJefe: 0, partida: p,
  };

  /** Un combate y sus cuentas. Devuelve cómo acaba. */
  const combatir = (id: string) => {
    const estado = pelear(p, id, rng);
    const fin = finDe(estado);
    acude = estado.invocada !== null;
    if (fin === 'limite') { r.acaba = 'cortado'; r.en = id; throw new Corte(); }
    if (fin === 'derrota') r.derrotas.push({ encuentro: id, nivel: nivelMedioGrupo(p) });
    p = trasCombate(aplicarResultadoCombate(p, estado, ENCUENTROS[id].nivelZona, rng).partida, id, estado);
    p = { ...p, encuentros: alLlegarA(TUMORES[p.mapa], p.encuentros) };
    return fin;
  };
  const cansados = () => p.grupo.some((c) => c.pv < estadisticasDe(c).pvMax * 0.45);
  const dormir = () => {
    if (p.dinero < PRECIO_POSADA) p = reposarEnSilla(p).partida;
    else { p = descansarEnPosada(p).partida; r.noches++; }
  };

  /** Anda hasta allí, con lo que salga por el camino. Tras cada combate se replantea la ruta desde donde esté. */
  const ir = (meta: string | Casilla, sigue = () => true): void => {
    // Andar no cambia lo que hay en el mapa; lo que sale al paso, tampoco.
    const cosas = cosasDe(p);
    let puntos = camino(p, meta).slice(1);
    let [x, y] = [p.posicion.tileX, p.posicion.tileY];
    while (puntos.length && sigue()) {
      const { tileX, tileY } = puntos[0];
      const falta = Math.hypot(tileX - x, tileY - y);
      const d = Math.min(falta, FOTOGRAMA);
      const hasta = { x: x + ((tileX - x) / falta) * d, y: y + ((tileY - y) / falta) * d };
      const zona = TUMORES[p.mapa];
      if (p.mapa === 'brumalta') r.pueblo += d;
      if (zona && !cosas.some((c) => alAlcance({ tileX: hasta.x, tileY: hasta.y }, c))) {
        const antes = p.encuentros.falta;
        // El mapa mide desde la esquina de la casilla; el camino, desde su centro.
        const paso = andar(zona, p.encuentros, resto, { x: x + 0.5, y: y + 0.5 }, { x: hasta.x + 0.5, y: hasta.y + 0.5 }, nivelMedioGrupo(p));
        resto = paso.resto;
        p = { ...p, encuentros: paso.cuenta };
        if (paso.sale || paso.cuenta.falta < antes) r.elegible += d;
        if (paso.sale) {
          const { encuentro, casilla } = paso.sale;
          if (sePisa(p, casilla.tileX, casilla.tileY)) p = { ...p, posicion: casilla };
          const sale: Recorrido['salen'][number] = {
            encuentro, casilla, nivel: nivelMedioGrupo(p), acude: false,
            cuando: p.fase === 'investigacion' ? 'antes' : p.fase === 'archivo' ? 'durante' : 'despues',
          };
          r.salen.push(sale);
          if (r.salen.length > 80) { r.acaba = 'atascado'; r.en = 'el pueblo'; throw new Corte(); }
          combatir(encuentro);
          sale.acude = acude;
          if (cansados()) descansar();
          puntos = camino(p, meta).slice(1);
          [x, y] = [p.posicion.tileX, p.posicion.tileY];
          continue;
        }
      }
      ({ x, y } = hasta);
      if (d === falta) { p = { ...p, posicion: puntos.shift()! }; }
    }
  };
  /** A la posada a pie, desde donde esté. */
  const descansar = () => { ir('posada'); dormir(); };
  const tocar = (id: string) => {
    ir(id);
    const s = interactuar(p, id)!;
    p = s.partida;
    return s.despues;
  };
  /** Un combate de los que están a la vista, las veces que haga falta. */
  const ganarEn = (id: string, volver: () => void) => {
    for (let intento = 1; ; intento++) {
      const despues = tocar(id);
      if (despues?.tipo !== 'combate') throw new Error(`${id} no abre un combate`);
      const fin = combatir(id);
      if (fin === 'victoria') return;
      if (intento === INTENTOS) { r.acaba = 'atascado'; r.en = id; throw new Corte(); }
      if (fin === 'derrota') { descansar(); volver(); }
    }
  };

  try {
    for (const id of ['revisor', 'revisor', 'puerta']) tocar(id);
    const sitios = sitiosDe(p);
    for (const id of [...plan.visitas, 'archivo']) {
      if (rng() < plan.rodeos) {
        const cerca = sitios.filter((c) => Math.hypot(c.tileX - p.posicion.tileX, c.tileY - p.posicion.tileY) < DESVIO);
        if (cerca.length) ir(cerca[Math.floor(rng() * cerca.length)]);
      }
      if (id === 'archivo' && plan.entrenaHasta) {
        const falta = () => nivelMedioGrupo(p) < plan.entrenaHasta!;
        while (falta()) { ir({ tileX: 22, tileY: 23 }, falta); ir({ tileX: 34, tileY: 23 }, falta); }
        if (cansados()) descansar();
      }
      tocar(id);
    }
    tocar('armario-recepcion');
    ganarEn('recepcion', () => tocar('archivo'));
    tocar('puerta-deposito');
    tocar('levante');
    tocar('poniente');
    tocar('caja-deposito');
    ganarEn('deposito', () => { tocar('archivo'); tocar('puerta-deposito'); });
    tocar('puerta-antesala');
    tocar('armario-antesala');
    ir('reloj-pie');
    let pasos = darCuerda(p, [], 'adelante').pasos;
    pasos = darCuerda(p, pasos, 'adelante').pasos;
    p = darCuerda(p, pasos, 'atras').suceso!.partida;
    // Dormir antes del jefe, que es lo que ofrece la puerta.
    ir('puerta-relojero');
    p = volverALaPosada(p).partida;
    const volver = () => { tocar('archivo'); tocar('rejilla-recepcion'); };
    descansar();
    volver();
    for (let intento = 1; ; intento++) {
      ir('puerta-relojero');
      r.nivelJefe ??= nivelMedioGrupo(p);
      r.intentosJefe = intento;
      const fin = combatir('relojero');
      if (fin === 'victoria') break;
      if (intento === INTENTOS) { r.acaba = 'atascado'; r.en = 'relojero'; throw new Corte(); }
      if (fin === 'derrota') { descansar(); volver(); }
    }
    for (const id of plan.tras ?? []) tocar(id);
    tocar('revisor');
    p = subirAlTren(p).partida;
  } catch (e) {
    if (!(e instanceof Corte)) throw e;
  }
  r.partida = p;
  return r;
}

/** El valor por debajo del que queda esa parte de la lista. */
export const percentil = (n: number[], parte: number): number => {
  const orden = [...n].sort((a, b) => a - b);
  return orden[Math.min(orden.length - 1, Math.ceil(parte * orden.length) - 1)];
};
