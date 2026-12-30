/**
 * Motor de combate por turnos clásico (FF6/Wild Arms) con la capa del
 * Protocolo encima. Lógica pura: no importa Phaser, testeable con Vitest.
 * La escena solo pinta el estado y recoge órdenes.
 *
 * El motor no conoce a nadie por su nombre: qué hace cada acción, cómo se
 * comporta cada anomalía y qué regla rige el combate son datos de
 * src/datos. Aquí solo está cómo se aplican.
 */
import { ACCIONES, ACCIONES_COMUNES } from '../datos/acciones';
import { ESPECIES } from '../datos/anomalias';
import { objetoPorId } from '../datos/objetos';
import type {
  Accion, Combatiente, Efecto, EstadoMotor, ObjetoInventario, Orden, Protocolo,
} from './tipos';

export function crearCombate(
  grupo: Combatiente[],
  enemigos: Combatiente[],
  objetos: ObjetoInventario[],
  protocolo: Protocolo,
  protocoloConocido = false,
): EstadoMotor {
  return {
    grupo: grupo.map((c) => ({ ...c })),
    enemigos: enemigos.map((c) => ({ ...c })),
    objetos: objetos.map((o) => ({ ...o })),
    protocolo,
    protocoloConocido,
    contencion: 0, rupturas: 0, ultimaOrden: {}, ronda: 1,
    resultado: 'en-curso', experienciaGanada: 0,
  };
}

/** Por debajo de esta parte de su vida, una anomalía se puede sellar. */
export const UMBRAL_SELLADO = 0.35;

/** Sigue en el combate: ni ha caído ni la han sellado. */
export const enPie = (c: Combatiente): boolean => c.pv > 0 && !c.sellada;
export const vivos = (lista: Combatiente[]): Combatiente[] => lista.filter(enPie);

export const debilitada = (c: Combatiente): boolean => enPie(c) && c.pv <= c.pvMax * UMBRAL_SELLADO;
/** A quién se puede sellar ahora mismo: barra llena y anomalía debilitada. */
export const sellables = (estado: EstadoMotor): Combatiente[] =>
  (estado.contencion >= 100 ? estado.enemigos.filter(debilitada) : []);

/** Orden de actuación de la ronda: agilidad descendente, solo vivos. */
export function ordenDeRonda(estado: EstadoMotor): string[] {
  return [...vivos(estado.grupo), ...vivos(estado.enemigos)]
    .sort((a, b) => b.agilidad - a.agilidad || a.id.localeCompare(b.id))
    .map((c) => c.id);
}

export function buscar(estado: EstadoMotor, id?: string): Combatiente | undefined {
  return [...estado.grupo, ...estado.enemigos].find((c) => c.id === id);
}

/** Huir y contener son decisiones del grupo: el Protocolo no las mira. */
const sujetaAProtocolo = (orden: Orden): boolean => orden.tipo !== 'huir' && orden.tipo !== 'contener';

/** ¿Rompería esta orden el Protocolo del combate? */
export function rompeProtocolo(estado: EstadoMotor, orden: Orden): boolean {
  return sujetaAProtocolo(orden) && estado.protocolo.rompe(orden, estado);
}

/**
 * Lo mismo, para el menú: solo si el grupo conoce la regla, y sin objetivo
 * elegido todavía, solo si la rompería contra cualquiera.
 */
export function avisaRuptura(estado: EstadoMotor, orden: Orden): boolean {
  if (!estado.protocoloConocido) return false;
  if (orden.objetivoId !== undefined || ACCIONES[orden.clave]?.objetivo !== 'enemigo') return rompeProtocolo(estado, orden);
  return vivos(estado.enemigos).every((e) => rompeProtocolo(estado, { ...orden, objetivoId: e.id }));
}

const clonar = (e: EstadoMotor): EstadoMotor => ({
  ...e,
  grupo: e.grupo.map((c) => ({ ...c })),
  enemigos: e.enemigos.map((c) => ({ ...c })),
  objetos: e.objetos.map((o) => ({ ...o })),
  ultimaOrden: { ...e.ultimaOrden },
});

// ---------- Efectos ----------

interface Contexto {
  estado: EstadoMotor;
  actor: Combatiente;
  objetivo: Combatiente;
  rng: () => number;
  mensajes: string[];
}

function golpear({ objetivo, mensajes, rng }: Contexto, base: number, minimo = 0): void {
  const bruto = Math.max(1, base + rng() * 4) * (objetivo.defendiendo ? 0.5 : 1);
  const dano = Math.min(Math.max(1, Math.round(bruto)), Math.max(0, objetivo.pv - minimo));
  objetivo.pv -= dano;
  mensajes.push(`${objetivo.nombre} recibe ${dano} de daño.`);
  if (objetivo.pv === 0) mensajes.push(`${objetivo.nombre} queda fuera de combate.`);
}

type AplicarEfecto<T extends Efecto['tipo']> = (efecto: Extract<Efecto, { tipo: T }>, c: Contexto) => void;

/** Cómo se aplica cada tipo de efecto de tipos.ts. */
const EFECTOS: { [T in Efecto['tipo']]: AplicarEfecto<T> } = {
  'dano-fisico': (e, c) => golpear(c, c.actor.fuerza * e.potencia - c.objetivo.defensa, e.sinMatar ? 1 : 0),
  'dano-magico': (e, c) => golpear(c, c.actor.inteligencia * e.potencia - c.objetivo.defensa * 0.5),
  'curar-pv': (e, { actor, objetivo, mensajes }) => {
    const cantidad = e.base + Math.round(actor.inteligencia * (e.porInteligencia ?? 0));
    const real = Math.min(cantidad, objetivo.pvMax - objetivo.pv);
    objetivo.pv += real;
    mensajes.push(`${objetivo.nombre} recupera ${real} PV.`);
  },
  'curar-cordura': (e, { objetivo, mensajes }) => {
    const real = Math.min(e.base, objetivo.corduraMax - objetivo.cordura);
    objetivo.cordura += real;
    if (objetivo.cordura > 0) objetivo.locura = false;
    mensajes.push(`${objetivo.nombre} recupera ${real} de cordura${real > 0 ? ' y se despeja' : ''}.`);
  },
  'quitar-cordura': (e, { objetivo, mensajes, rng }) => {
    const perdida = e.base + Math.round(rng() * e.azar);
    objetivo.cordura = Math.max(0, objetivo.cordura - perdida);
    mensajes.push(`${objetivo.nombre} ${e.texto}. Pierde ${perdida} de cordura.`);
    if (objetivo.cordura === 0 && !objetivo.locura) {
      objetivo.locura = true;
      mensajes.push(`¡${objetivo.nombre} cae en locura!`);
    }
  },
  'bajar-defensa': (e, { objetivo, mensajes }) => {
    objetivo.defensa = Math.max(0, objetivo.defensa - e.cantidad);
    mensajes.push(`La defensa de ${objetivo.nombre} se pudre (-${e.cantidad}).`);
  },
  defenderse: (_e, { actor, mensajes }) => {
    actor.defendiendo = true;
    mensajes.push(`${actor.nombre} se cubre.`);
  },
  'leer-expediente': (_e, { estado, objetivo, mensajes }) => {
    mensajes.push(
      `Expediente: ${objetivo.nombre}, PV ${objetivo.pv}/${objetivo.pvMax}, defensa ${objetivo.defensa}, `
      + `agilidad ${objetivo.agilidad}.`,
    );
    descubrir(estado, mensajes);
  },
};

function descubrir(estado: EstadoMotor, mensajes: string[]): void {
  if (estado.protocoloConocido) return;
  estado.protocoloConocido = true;
  mensajes.push(`Protocolo descubierto: «${estado.protocolo.nombre}». ${estado.protocolo.consejo}`);
}

function aplicarEfectos(efectos: Efecto[], contexto: Contexto): void {
  for (const efecto of efectos) {
    (EFECTOS[efecto.tipo] as (e: Efecto, c: Contexto) => void)(efecto, contexto);
  }
}

// ---------- Órdenes ----------

function comprobarFin(estado: EstadoMotor, mensajes: string[]): void {
  if (estado.resultado !== 'en-curso') return;
  if (vivos(estado.enemigos).length === 0) {
    estado.resultado = 'victoria';
    estado.experienciaGanada = estado.enemigos.reduce((s, e) => s + e.experiencia, 0);
  } else if (vivos(estado.grupo).length === 0) {
    estado.resultado = 'derrota';
    mensajes.push('El grupo cae. Despertáis en Brumalta: el día se repite y nadie recuerda la derrota.');
  }
}

/**
 * Cumplir carga Contención. Romper la vacía siempre; la primera vez solo
 * avisa y las siguientes enfurecen a las anomalías, y una responde al
 * momento con lo suyo a quien ha roto la regla.
 *
 * Se juzga lo que se ordenó, no el objetivo al que se desvía un golpe
 * porque el suyo acaba de caer: eso no lo eligió nadie.
 */
function pasarProtocolo(
  estado: EstadoMotor, actor: Combatiente, orden: Orden, objetivoReal: string | undefined,
  rng: () => number, mensajes: string[],
): void {
  const { protocolo } = estado;
  if (rompeProtocolo(estado, orden)) {
    estado.rupturas += 1;
    const vaciada = estado.contencion > 0 ? ' La Contención se vacía.' : '';
    estado.contencion = 0;
    if (estado.rupturas <= protocolo.avisos) {
      const texto = estado.protocoloConocido ? protocolo.textoAviso : protocolo.pista;
      mensajes.push(texto(actor.nombre) + vaciada);
    } else {
      mensajes.push(protocolo.textoCastigo(actor.nombre) + vaciada);
      descubrir(estado, mensajes);
      for (const e of vivos(estado.enemigos)) {
        e.fuerza += protocolo.castigo.fuerza;
        e.inteligencia += protocolo.castigo.fuerza;
      }
      actor.cordura = Math.max(0, actor.cordura - protocolo.castigo.cordura);
      if (actor.cordura === 0) actor.locura = true;
      represalia(estado, actor, rng, mensajes);
    }
  } else {
    const llena = estado.contencion >= 100;
    estado.contencion = Math.min(100, estado.contencion + (ACCIONES[orden.clave]?.carga ?? protocolo.carga));
    if (!llena && estado.contencion >= 100) {
      mensajes.push('Contención completa: ya se puede sellar a una anomalía debilitada.');
    }
  }
  estado.ultimaOrden[actor.id] = { ...orden, objetivoId: objetivoReal, ronda: estado.ronda };
}

function represalia(estado: EstadoMotor, culpable: Combatiente, rng: () => number, mensajes: string[]): void {
  const enemigos = vivos(estado.enemigos);
  const quien = enemigos[Math.floor(rng() * enemigos.length)] ?? enemigos[0];
  if (!quien) return;
  const accion = ACCIONES[ESPECIES[quien.especie]?.conducta[0]?.clave ?? 'atacar'];
  mensajes.push(`${quien.nombre} responde con ${accion.nombre}.`);
  aplicarEfectos(accion.efectos, { estado, actor: quien, objetivo: culpable, rng, mensajes });
}

/**
 * Ejecuta una orden y devuelve estado nuevo + mensajes para la caja de
 * combate. No muta el estado anterior. `rng` inyectable para tests.
 */
export function ejecutarOrden(
  estadoPrevio: EstadoMotor,
  orden: Orden,
  rng: () => number = Math.random,
): { estado: EstadoMotor; mensajes: string[] } {
  const estado = clonar(estadoPrevio);
  const mensajes: string[] = [];
  if (estado.resultado !== 'en-curso') return { estado, mensajes };
  const actor = buscar(estado, orden.actorId);
  if (!actor || !enPie(actor)) return { estado, mensajes };

  actor.defendiendo = false;

  // Locura: a veces el personaje pierde el turno oyendo voces.
  if (actor.locura && rng() < 0.4) {
    mensajes.push(`${actor.nombre} se queda mirando algo que no está. ¡La locura le roba el turno!`);
    if (!actor.esAnomalia) estado.ultimaOrden[actor.id] = { ...orden, ronda: estado.ronda };
    return { estado, mensajes };
  }

  // El objetivo pudo caer antes en la misma ronda: contra un caído se
  // golpea a otro del mismo bando; a un aliado caído no se le gasta nada.
  let objetivo = buscar(estado, orden.objetivoId);
  if (objetivo && !enPie(objetivo) && orden.tipo !== 'contener') {
    if (objetivo.esAnomalia !== actor.esAnomalia) {
      objetivo = vivos(objetivo.esAnomalia ? estado.enemigos : estado.grupo)[0];
    } else {
      mensajes.push(`${objetivo.nombre} ya ha caído: ${actor.nombre} se guarda la ayuda.`);
      return { estado, mensajes };
    }
  }

  if (!actor.esAnomalia && sujetaAProtocolo(orden)) {
    pasarProtocolo(estado, actor, orden, objetivo?.id, rng, mensajes);
    if (!enPie(actor)) { // La represalia pudo con él antes de actuar.
      comprobarFin(estado, mensajes);
      return { estado, mensajes };
    }
  }

  const aplicar = (efectos: Efecto[], alcance: Accion['objetivo']) => {
    const [suyos, contrarios] = actor.esAnomalia
      ? [estado.enemigos, estado.grupo] : [estado.grupo, estado.enemigos];
    const objetivos = alcance === 'enemigos' ? vivos(contrarios)
      : alcance === 'grupo' ? vivos(suyos)
        : alcance === 'uno-mismo' ? [actor] : objetivo ? [objetivo] : [];
    for (const o of objetivos) aplicarEfectos(efectos, { estado, actor, objetivo: o, rng, mensajes });
  };

  switch (orden.tipo) {
    case 'atacar':
    case 'defender':
    case 'habilidad':
    case 'magia': {
      const accion = ACCIONES[orden.clave];
      if (!accion || !(ACCIONES_COMUNES.includes(orden.clave) || actor.acciones.includes(orden.clave))) {
        mensajes.push(`${actor.nombre} duda. Nada ocurre.`);
        break;
      }
      if (actor.pm < accion.costePm) { mensajes.push(`${actor.nombre} no tiene PM para ${accion.nombre}.`); break; }
      actor.pm -= accion.costePm;
      if (orden.tipo === 'atacar') mensajes.push(`${actor.nombre} ataca a ${objetivo?.nombre ?? '…'}.`);
      else if (orden.tipo !== 'defender') {
        mensajes.push(`${actor.nombre} usa ${accion.nombre}${objetivo ? ` sobre ${objetivo.nombre}` : ''}.`);
      }
      aplicar(accion.efectos, accion.objetivo);
      break;
    }
    case 'objeto': {
      const enBolsa = estado.objetos.find((o) => o.id === orden.clave);
      if (!enBolsa || enBolsa.cantidad <= 0) { mensajes.push(`No quedan ${enBolsa?.nombre ?? 'objetos'}.`); break; }
      enBolsa.cantidad -= 1;
      mensajes.push(`${actor.nombre} usa ${enBolsa.nombre} sobre ${objetivo?.nombre ?? '…'}.`);
      aplicar(objetoPorId(orden.clave)?.efectos ?? [], 'aliado');
      break;
    }
    case 'huir': {
      const agilidadEnemiga = Math.max(...vivos(estado.enemigos).map((e) => e.agilidad), 0);
      const probabilidad = Math.min(0.9, Math.max(0.25, 0.55 + (actor.agilidad - agilidadEnemiga) * 0.04));
      if (rng() < probabilidad) {
        estado.resultado = 'huida';
        mensajes.push('El grupo se retira entre la niebla. La anomalía sigue archivada… de momento.');
      } else {
        mensajes.push(`${actor.nombre} intenta huir, pero el expediente ya estaba firmado. ¡No hay salida este turno!`);
      }
      break;
    }
    case 'contener': {
      if (estado.contencion < 100) {
        mensajes.push(`Contención al ${estado.contencion}%: aún no se puede sellar.`);
      } else if (!objetivo || !enPie(objetivo)) {
        mensajes.push(`${actor.nombre} prepara el sello, pero ya no hay a quién sellar.`);
      } else if (!debilitada(objetivo)) {
        mensajes.push(`${objetivo.nombre} aún tiene demasiada fuerza: el sello no agarra.`);
      } else {
        estado.contencion = 0;
        objetivo.sellada = true;
        mensajes.push(`¡${objetivo.nombre} queda en contención! Sello, firma y procedimiento cumplido.`);
      }
      break;
    }
  }

  comprobarFin(estado, mensajes);
  return { estado, mensajes };
}

/** Qué hace una anomalía: su conducta por probabilidad y, si no, atacar. */
export function ordenEnemiga(estado: EstadoMotor, enemigoId: string, rng: () => number = Math.random): Orden {
  const objetivos = vivos(estado.grupo);
  const objetivoId = (objetivos[Math.floor(rng() * objetivos.length)] ?? objetivos[0])?.id;
  const conducta = ESPECIES[buscar(estado, enemigoId)?.especie ?? '']?.conducta ?? [];
  let r = rng();
  for (const { clave, probabilidad } of conducta) {
    if (r < probabilidad) return { actorId: enemigoId, tipo: ACCIONES[clave].tipo, clave, objetivoId };
    r -= probabilidad;
  }
  return { actorId: enemigoId, tipo: 'atacar', clave: 'atacar', objetivoId };
}
