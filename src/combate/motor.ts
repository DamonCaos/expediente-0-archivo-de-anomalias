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
import { ESPECIES, nombreExpediente } from '../datos/anomalias';
import { describirAfinidad } from '../datos/elementos';
import { ESTADOS, LISTA_ESTADOS } from '../datos/estados';
import { invocacionPorId } from '../datos/invocaciones';
import { esParaCaidos, objetoPorId, pvAlLevantar, sirveEn } from '../datos/objetos';
import type {
  Accion, Combatiente, Efecto, Elemento, Especie, Estado, EstadoMotor, ObjetoInventario, Observacion, Orden, Protocolo,
} from './tipos';

const copiar = (c: Combatiente): Combatiente => ({ ...c, estados: { ...c.estados } });

export function crearCombate(
  grupo: Combatiente[],
  enemigos: Combatiente[],
  objetos: ObjetoInventario[],
  protocolo: Protocolo,
  protocoloConocido = false,
  probados: Record<string, Elemento[]> = {},
  invocaciones: string[] = [],
  { responsable = null, invocacionLlena = false }: { responsable?: string | null; invocacionLlena?: boolean } = {},
): EstadoMotor {
  return {
    grupo: grupo.map(copiar),
    enemigos: enemigos.map(copiar),
    objetos: objetos.map((o) => ({ ...o })),
    protocolo,
    protocoloConocido,
    reglaSabida: protocoloConocido,
    probados: { ...probados },
    observadas: {},
    inicioRonda: grupo.map(copiar),
    tocadas: [],
    contencion: 0, invocaciones, invocacion: invocacionLlena && invocaciones.length ? 100 : 0, invocada: null, rupturas: 0,
    llamada: null, etiquetados: [], congelada: false, responsable, devolucion: false, ultimaOrden: {}, ronda: 1,
    resultado: 'en-curso', experienciaGanada: 0,
  };
}

/** Parte de la vida máxima que quita el veneno al acabar cada turno. */
const VENENO = 0.08;
/** Con qué frecuencia falla un golpe físico a ciegas. */
const FALLO_A_CIEGAS = 0.5;
/** Y contra quien no tiene bordes. */
export const FALLO_A_BORROSO = 0.4;
/** Lo que suben la hinchazón a la defensa y la prisa a la agilidad. */
const HINCHAZON = 6;
const PRISA = 10;

/** La defensa y la agilidad que cuentan ahora mismo, con lo que lleve encima. */
export const defensaDe = (c: Combatiente): number => c.defensa + (c.estados.hinchazon ? HINCHAZON : 0);
export const agilidadDe = (c: Combatiente): number => c.agilidad + (c.estados.prisa ? PRISA : 0);

/**
 * La barra de invocación sube con lo mismo que la Contención, más despacio
 * (una orden normal, 8; Inspeccionar o el Sello, 12; Defender, 4)…
 */
const INVOCACION_AL_CUMPLIR = 0.4;
/** …y con cada golpe recibido: esto, por la parte de su vida que le quite. */
const INVOCACION_POR_VIDA = 60;
/**
 * Lo que baja con cada ruptura castigada. Sin esto se llenaba antes a golpes
 * que cumpliendo: enfurecidas pegan más, y los golpes recibidos la cargan.
 */
const INVOCACION_AL_ROMPER = 20;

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
    .sort((a, b) => agilidadDe(b) - agilidadDe(a) || a.id.localeCompare(b.id))
    .map((c) => c.id);
}

export function buscar(estado: EstadoMotor, id?: string): Combatiente | undefined {
  return [...estado.grupo, ...estado.enemigos].find((c) => c.id === id);
}

/** Huir, contener e invocar son decisiones del grupo: el Protocolo no las mira. */
const sujetaAProtocolo = (orden: Orden): boolean => !['huir', 'contener', 'invocar'].includes(orden.tipo);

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
  grupo: e.grupo.map(copiar),
  enemigos: e.enemigos.map(copiar),
  objetos: e.objetos.map((o) => ({ ...o })),
  ultimaOrden: { ...e.ultimaOrden },
  probados: { ...e.probados },
  observadas: { ...e.observadas },
  tocadas: [...e.tocadas],
  etiquetados: [...e.etiquetados],
  // La foto del inicio no se toca nunca: basta con compartirla.
});

// ---------- Elementos y estados ----------

/** Elemento con el que daña una acción en manos de `actor`, si lleva alguno. */
export function elementoDe(actor: Combatiente, clave: string): Elemento | undefined {
  for (const e of ACCIONES[clave]?.efectos ?? []) {
    if (e.tipo === 'dano-fisico' || e.tipo === 'dano-magico') return e.elemento === 'arma' ? actor.arma : e.elemento;
  }
  return undefined;
}

/** Por cuánto se multiplicaría ese golpe, si el grupo ya lo sabe. */
export function afinidadConocida(
  estado: EstadoMotor, actor: Combatiente, clave: string, objetivo: Combatiente,
): number | undefined {
  const elemento = elementoDe(actor, clave);
  if (!elemento || !objetivo.esAnomalia || !estado.probados[objetivo.especie]?.includes(elemento)) return undefined;
  return objetivo.afinidad[elemento] ?? 1;
}

function probar(estado: EstadoMotor, objetivo: Combatiente, elementos: Elemento[]): void {
  if (!objetivo.esAnomalia) return;
  const ya = estado.probados[objetivo.especie] ?? [];
  estado.probados[objetivo.especie] = [...new Set([...ya, ...elementos])];
}

/** Al acabar el turno de alguien: el veneno hace lo suyo y los estados corren. */
function pasarEstados({ tocadas }: EstadoMotor, actor: Combatiente, mensajes: string[]): void {
  if (!enPie(actor)) return;
  if (actor.estados.veneno) {
    const dano = Math.min(actor.pv - 1, Math.max(1, Math.round(actor.pvMax * VENENO)));
    if (dano > 0) {
      actor.pv -= dano;
      tocadas.push(actor.id);
      mensajes.push(`La tinta le quita ${dano} a ${actor.nombre}.`);
    }
  }
  correrEstados(actor, LISTA_ESTADOS.filter((e) => !ESTADOS[e].porRondas), mensajes);
}

/** Un turno menos, o una ronda menos, de cada uno de esos estados. */
function correrEstados(actor: Combatiente, cuales: Estado[], mensajes: string[]): void {
  for (const estado of cuales) {
    const quedan = actor.estados[estado];
    if (quedan === undefined) continue;
    if (quedan > 1) actor.estados[estado] = quedan - 1;
    else {
      delete actor.estados[estado];
      // De lo que quita el turno ya se habló al perderlo.
      if (!ESTADOS[estado].pierdeTurno) mensajes.push(ESTADOS[estado].alQuitar(actor.nombre));
    }
  }
}

/** Lo que le quita el turno, si algo se lo quita: su frase. */
const paron = (c: Combatiente) => LISTA_ESTADOS.filter((e) => c.estados[e]).map((e) => ESTADOS[e].pierdeTurno).find((f) => f);

/** ¿Va a poder actuar cuando le toque? A quien no, no tiene sentido nombrarle. */
export const puedeContestar = (c: Combatiente): boolean => enPie(c) && !paron(c);

// ---------- Efectos ----------

interface Contexto {
  estado: EstadoMotor;
  actor: Combatiente;
  objetivo: Combatiente;
  rng: () => number;
  mensajes: string[];
  /** El grupo se lo ha buscado rompiendo la regla. */
  represalia?: true;
}

/** Acerca al jefe contenido, si el grupo tiene a alguno y aún no ha acudido. */
function cargarInvocacion(estado: EstadoMotor, cuanto: number, mensajes: string[]): void {
  if (!estado.invocaciones.length || estado.invocada || estado.invocacion >= 100) return;
  estado.invocacion = Math.min(100, estado.invocacion + Math.round(cuanto));
  if (estado.invocacion < 100) return;
  const quienes = estado.invocaciones.map((id) => nombreExpediente(invocacionPorId(id)!.especie));
  mensajes.push(`Invocación llena: ${quienes.join(' o ')} puede acudir, una sola vez.`);
}

function golpear({ estado, actor, objetivo, mensajes, rng, represalia }: Contexto, base: number, elemento?: Elemento, minimo = 0): void {
  const afinidad = (elemento && objetivo.afinidad[elemento]) ?? 1;
  const refuerzo = (elemento && actor.refuerza[elemento]) ?? 1;
  const bruto = Math.max(1, base + rng() * 4) * afinidad * refuerzo * (objetivo.defendiendo ? 0.5 : 1);
  const dano = Math.min(Math.max(1, Math.round(bruto)), Math.max(0, objetivo.pv - minimo));
  const yaFlaqueaba = debilitada(objetivo);
  objetivo.pv -= dano;
  if (dano > 0) estado.tocadas.push(objetivo.id);
  const aviso = afinidad > 1 ? '¡Punto débil! ' : afinidad < 1 ? 'Resiste. ' : '';
  mensajes.push(`${aviso}${objetivo.nombre} recibe ${dano} de daño.`);
  if (elemento) probar(estado, objetivo, [elemento]);
  if (objetivo.pv === 0) mensajes.push(`${objetivo.nombre} queda fuera de combate.`);
  else if (objetivo.esAnomalia && !yaFlaqueaba && debilitada(objetivo)) {
    mensajes.push(`${objetivo.nombre} flaquea: con la Contención llena, se puede contener.`);
  }
  // Aguantar cuenta. Provocar el golpe rompiendo la regla, no.
  if (!objetivo.esAnomalia && !represalia) cargarInvocacion(estado, INVOCACION_POR_VIDA * dano / objetivo.pvMax, mensajes);
}

function comprobarLocura(quien: Combatiente, mensajes: string[]): void {
  if (quien.cordura > 0 || quien.locura) return;
  quien.locura = true;
  mensajes.push(`¡${quien.nombre} cae en locura!`);
}

type AplicarEfecto<T extends Efecto['tipo']> = (efecto: Extract<Efecto, { tipo: T }>, c: Contexto) => void;

/** Cómo se aplica cada tipo de efecto de tipos.ts. */
const EFECTOS: { [T in Efecto['tipo']]: AplicarEfecto<T> } = {
  'dano-fisico': (e, c) => {
    if (c.actor.estados.ceguera && c.rng() < FALLO_A_CIEGAS) c.mensajes.push(`${c.actor.nombre} golpea al aire.`);
    else if (c.objetivo.estados.borroso && c.rng() < FALLO_A_BORROSO) {
      c.mensajes.push(`${c.actor.nombre} golpea donde ${c.objetivo.nombre} ya no está.`);
    } else golpear(c, c.actor.fuerza * e.potencia - defensaDe(c.objetivo),
      e.elemento === 'arma' ? c.actor.arma : e.elemento, e.sinMatar ? 1 : 0);
  },
  'dano-magico': (e, c) => golpear(c, c.actor.inteligencia * e.potencia - defensaDe(c.objetivo) * 0.5, e.elemento),
  'curar-pv': (e, { actor, objetivo, mensajes }) => {
    const cantidad = e.base + Math.round(actor.inteligencia * (e.porInteligencia ?? 0));
    const real = Math.min(cantidad, objetivo.pvMax - objetivo.pv);
    objetivo.pv += real;
    mensajes.push(`${objetivo.nombre} recupera ${real} PV.`);
  },
  reanimar: ({ parte }, { objetivo, mensajes }) => {
    objetivo.pv = pvAlLevantar(objetivo.pvMax, parte);
    // Lo que tuviera encima se quedó en el suelo; la cordura, no.
    Object.assign(objetivo, { estados: {}, defendiendo: false, locura: false });
    mensajes.push(`${objetivo.nombre} se levanta con ${objetivo.pv} PV.`);
    comprobarLocura(objetivo, mensajes);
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
    comprobarLocura(objetivo, mensajes);
  },
  'pagar-cordura': (e, { actor, mensajes }) => {
    actor.cordura = Math.max(0, actor.cordura - e.cantidad);
    mensajes.push(`${actor.nombre} paga ${e.cantidad} de cordura.`);
    comprobarLocura(actor, mensajes);
  },
  'bajar-defensa': (e, { objetivo, mensajes }) => {
    objetivo.defensa = Math.max(0, objetivo.defensa - e.cantidad);
    mensajes.push(`La defensa de ${objetivo.nombre} se pudre (-${e.cantidad}).`);
  },
  defenderse: (_e, { actor, mensajes }) => {
    actor.defendiendo = true;
    mensajes.push(`${actor.nombre} se cubre.`);
  },
  'poner-estado': ({ estado, turnos }, { objetivo, mensajes }) => {
    if (!enPie(objetivo)) return;
    if (objetivo.inmune.includes(estado)) {
      mensajes.push(`${objetivo.nombre} ni lo nota: lleva con qué evitarlo.`);
      return;
    }
    if (estado === 'tramite' && objetivo.tramitado) {
      mensajes.push(`${objetivo.nombre} ya presentó ese formulario: no cuela dos veces.`);
      return;
    }
    if (estado === 'tramite') objetivo.tramitado = true;
    const nuevo = !objetivo.estados[estado];
    objetivo.estados[estado] = Math.max(turnos, objetivo.estados[estado] ?? 0);
    if (nuevo) mensajes.push(ESTADOS[estado].alPoner(objetivo.nombre, objetivo.esAnomalia));
  },
  'picar-billete': ({ potencia }, c) => {
    const { objetivo, mensajes } = c;
    if (!enPie(objetivo)) return;
    if (!objetivo.tramitado) {
      EFECTOS['poner-estado']({ tipo: 'poner-estado', estado: 'tramite', turnos: 1 }, c);
      mensajes.push('Queda con el billete picado: la segunda vez duele más. Un botiquín lo arregla.');
      return;
    }
    mensajes.push(`El billete de ${objetivo.nombre} ya estaba picado: dos veces no vale.`);
    objetivo.tramitado = false;
    delete objetivo.estados.tramite;
    EFECTOS['dano-fisico']({ tipo: 'dano-fisico', potencia }, c);
  },
  'quitar-estados': (_e, { objetivo, mensajes }) => {
    const tenia = LISTA_ESTADOS.filter((estado) => objetivo.estados[estado] && !ESTADOS[estado].firme);
    objetivo.estados = Object.fromEntries(Object.entries(objetivo.estados).filter(([e]) => ESTADOS[e as Estado].firme));
    // A una anomalía el trámite solo le cuela una vez; a un agente se le cambia el billete.
    if (!objetivo.esAnomalia) objetivo.tramitado = false;
    mensajes.push(...tenia.map((estado) => ESTADOS[estado].alQuitar(objetivo.nombre)));
  },
  devolver: (_e, { estado, mensajes }) => {
    estado.devolucion = true;
    mensajes.push('El próximo golpe a uno solo de vosotros le volverá a quien lo dé.');
  },
  'leer-expediente': (_e, { estado, objetivo, mensajes }) => {
    const { observaciones } = ESPECIES[objetivo.especie] ?? {};
    if (observaciones) {
      observar(estado, objetivo, observaciones, mensajes);
      return;
    }
    mensajes.push(
      `Expediente: ${objetivo.nombre}, PV ${objetivo.pv}/${objetivo.pvMax}, defensa ${objetivo.defensa}, `
      + `agilidad ${objetivo.agilidad}.`,
    );
    probar(estado, objetivo, Object.keys(objetivo.afinidad) as Elemento[]);
    const afinidad = describirAfinidad(objetivo.afinidad, estado.probados[objetivo.especie] ?? []);
    if (afinidad) mensajes.push(`${afinidad}.`);
    descubrir(estado, mensajes);
  },
};

/** Sin expediente no hay ficha: se apunta lo que se ve, de una en una. */
function observar(estado: EstadoMotor, objetivo: Combatiente, lista: Observacion[], mensajes: string[]): void {
  const n = estado.observadas[objetivo.especie] ?? 0;
  mensajes.push(`${objetivo.nombre}: sin expediente que leer. PV ${objetivo.pv}/${objetivo.pvMax}.`);
  mensajes.push(lista[n]?.texto ?? 'No hay nada más que ver. Nunca ha habido ficha.');
  if (lista[n]?.revela) probar(estado, objetivo, lista[n].revela);
  estado.observadas[objetivo.especie] = Math.min(lista.length, n + 1);
}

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
    mensajes.push('El grupo cae.');
  }
}

/** Contestar a la megafonía: la primera vez, una etiqueta; con ella puesta, al archivo una ronda entera. Muta `estado`. */
function etiquetar(estado: EstadoMotor, actor: Combatiente, vaciada: string, mensajes: string[]): void {
  const { protocolo, etiquetados } = estado;
  if (!estado.reglaSabida) mensajes.push(protocolo.pista(actor.nombre));
  if (etiquetados.includes(actor.id)) {
    estado.etiquetados = etiquetados.filter((id) => id !== actor.id);
    // Lo que queda de esta ronda y la siguiente entera.
    actor.estados.archivado = 2;
    mensajes.push(protocolo.textoCastigo(actor.nombre) + vaciada);
  } else {
    etiquetados.push(actor.id);
    mensajes.push(protocolo.textoAviso(actor.nombre) + vaciada);
  }
  descubrir(estado, mensajes);
}

/** Hacer otra cosa cuando a uno le nombran: si llevaba etiqueta, se le cae. Muta `estado`. */
function desoir(estado: EstadoMotor, actor: Combatiente, mensajes: string[]): void {
  const { llamada, congelada, etiquetados } = estado;
  if (congelada || llamada?.ronda !== estado.ronda || llamada.agente !== actor.id || !etiquetados.includes(actor.id)) return;
  // Si aquello contra lo que le llamaban ya no está, no hay nada que desoír.
  const objetivo = buscar(estado, llamada.objetivoId);
  if (!objetivo || !enPie(objetivo)) return;
  estado.etiquetados = etiquetados.filter((id) => id !== actor.id);
  mensajes.push(`${actor.nombre} no contesta. La etiqueta se le cae de la muñeca.`);
}

/**
 * Cumplir carga Contención e invocación. Romper vacía la primera siempre; la primera vez solo
 * avisa y las siguientes bajan la segunda y enfurecen a las anomalías, y una
 * responde al momento con lo suyo a quien ha roto la regla.
 *
 * Si la regla no se conocía al dar las órdenes, romperla la enseña y nadie
 * responde en toda la ronda: las demás órdenes ya estaban dadas.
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
    if (protocolo.anuncia) etiquetar(estado, actor, vaciada, mensajes);
    else if (!estado.reglaSabida) {
      mensajes.push((estado.protocoloConocido
        ? `${actor.nombre} también la rompe, pero la orden ya estaba dada: nadie responde.`
        : protocolo.pista(actor.nombre)) + vaciada);
      descubrir(estado, mensajes);
    } else if (estado.rupturas <= protocolo.avisos) {
      mensajes.push(protocolo.textoAviso(actor.nombre) + vaciada);
    } else {
      const baja = estado.invocacion > 0 ? ' La invocación baja.' : '';
      estado.invocacion = Math.max(0, estado.invocacion - INVOCACION_AL_ROMPER);
      mensajes.push(protocolo.textoCastigo(actor.nombre) + vaciada + baja);
      for (const e of vivos(estado.enemigos)) {
        e.fuerza += protocolo.castigo.fuerza;
        e.inteligencia += protocolo.castigo.fuerza;
      }
      actor.cordura = Math.max(0, actor.cordura - protocolo.castigo.cordura);
      comprobarLocura(actor, mensajes);
      represalia(estado, actor, rng, mensajes);
    }
  } else {
    const llena = estado.contencion >= 100;
    const carga = ACCIONES[orden.clave]?.carga ?? protocolo.carga;
    estado.contencion = Math.min(100, estado.contencion + carga);
    if (!llena && estado.contencion >= 100) {
      mensajes.push('Contención completa: ya se puede sellar a una anomalía agotada.');
    }
    cargarInvocacion(estado, carga * INVOCACION_AL_CUMPLIR, mensajes);
    desoir(estado, actor, mensajes);
  }
  estado.ultimaOrden[actor.id] = { ...orden, objetivoId: objetivoReal, ronda: estado.ronda };
}

function represalia(estado: EstadoMotor, culpable: Combatiente, rng: () => number, mensajes: string[]): void {
  // Quien va a perder el turno no responde a nadie.
  const enemigos = vivos(estado.enemigos).filter((e) => !paron(e));
  const quien = enemigos[Math.floor(rng() * enemigos.length)] ?? enemigos[0];
  if (!quien) return;
  // Lo primero que sepa hacer contra alguien: curar a los suyos no es responder.
  const suya = ESPECIES[quien.especie]?.conducta.find(({ clave }) => ['enemigo', 'enemigos'].includes(ACCIONES[clave].objetivo));
  const accion = ACCIONES[(!quien.estados.mudez && suya?.clave) || 'atacar'];
  mensajes.push(`${quien.nombre} responde con ${accion.nombre}.`);
  aplicarEfectos(accion.efectos, { estado, actor: quien, objetivo: culpable, rng, mensajes, represalia: true });
}

/**
 * Ejecuta una orden y devuelve estado nuevo + mensajes para la caja de
 * combate. No muta el estado anterior. `rng` inyectable para tests.
 * `actua` es falso si se quedó en nada: turno perdido, sin ayuda que dar…
 */
export function ejecutarOrden(
  estadoPrevio: EstadoMotor,
  orden: Orden,
  rng: () => number = Math.random,
): { estado: EstadoMotor; mensajes: string[]; actua: boolean } {
  const estado = clonar(estadoPrevio);
  const mensajes: string[] = [];
  if (estado.resultado !== 'en-curso') return { estado, mensajes, actua: false };
  const actor = buscar(estado, orden.actorId);
  if (!actor || !enPie(actor)) return { estado, mensajes, actua: false };
  actor.defendiendo = false;
  const actua = actuar(estado, actor, orden, rng, mensajes);
  comprobarFin(estado, mensajes);
  if (estado.resultado === 'en-curso') pasarEstados(estado, actor, mensajes);
  return { estado, mensajes, actua };
}

/**
 * Lo que impide cumplir una orden ahora mismo, o null si se puede. Es la
 * misma pregunta para el menú y para el motor, que la hace antes de mirar
 * el Protocolo: lo imposible no gasta nada ni cuenta para ninguna regla.
 */
export function porQueNo(
  estado: EstadoMotor, orden: Orden, objetivo = buscar(estado, orden.objetivoId),
): string | null {
  const actor = buscar(estado, orden.actorId);
  if (!actor || !enPie(actor)) return 'No está en condiciones.';
  const { nombre } = actor;
  /** ¿Tiene a quién ir, y en pie? Lo que va a todos o a uno mismo no lo pregunta. */
  const sinDestino = (alcance: Accion['objetivo']): boolean => (alcance === 'enemigo' || alcance === 'aliado')
    && (!objetivo || !enPie(objetivo) || (alcance === 'enemigo') === (objetivo.esAnomalia === actor.esAnomalia));
  switch (orden.tipo) {
    case 'huir': return null;
    case 'contener':
      if (estado.contencion < 100) return `Contención al ${estado.contencion}%: aún no se puede sellar.`;
      if (sinDestino('enemigo')) return `${nombre} prepara el sello, pero ya no hay a quién sellar.`;
      return debilitada(objetivo!) ? null : `${objetivo!.nombre} aún tiene demasiada fuerza: el sello no agarra.`;
    case 'invocar': {
      // Con el turno perdido de antemano, la llamada se perdería con él: que llame otro.
      if (paron(actor)) return `${nombre} va a perder el turno: no llegaría a llamar.`;
      const invocacion = estado.invocaciones.includes(orden.clave) && invocacionPorId(orden.clave);
      if (!invocacion) return `${nombre} llama y no acude nadie.`;
      if (estado.invocada) return 'Ya ha acudido un jefe: uno por combate.';
      if (estado.invocacion < 100) return `Invocación al ${estado.invocacion}%: aún no puede acudir.`;
      return sinDestino(invocacion.objetivo) ? `${nombre} llama, pero no hay a quién.` : null;
    }
    case 'objeto': {
      const enBolsa = estado.objetos.find((o) => o.id === orden.clave);
      if (!objetoPorId(orden.clave) || !enBolsa?.cantidad) return `No quedan ${enBolsa?.nombre ?? 'objetos'}.`;
      if (!sirveEn(orden.clave, 'combate')) return `${enBolsa.nombre}: aquí no sirve de nada.`;
      if (esParaCaidos(orden.clave)) {
        if (!objetivo || objetivo.esAnomalia !== actor.esAnomalia) return `${nombre} busca a quién levantar. Nada ocurre.`;
        return enPie(objetivo) ? `${objetivo.nombre} ya está en pie: ${nombre} no gasta nada.` : null;
      }
      return sinDestino('aliado') ? `${nombre} busca a quién dárselo. Nada ocurre.` : null;
    }
    default: {
      const accion = ACCIONES[orden.clave];
      const laSabe = ACCIONES_COMUNES.includes(orden.clave) || actor.acciones.includes(orden.clave);
      if (!accion || accion.tipo !== orden.tipo || !laSabe) return `${nombre} duda. Nada ocurre.`;
      if (actor.estados.mudez && accion.tipo === 'magia') return `${nombre} abre la boca y no sale nada. La magia se pierde.`;
      if (actor.pm < accion.costePm) return `${nombre} no tiene PM para ${accion.nombre}.`;
      return sinDestino(accion.objetivo) ? `${nombre} no encuentra a quién. Nada ocurre.` : null;
    }
  }
}

// ---------- Rebobinado ----------

/** Lo que deshace rondas en este combate, si queda en pie alguna anomalía que lo haga. */
const rebobinado = (estado: EstadoMotor): Especie['rebobina'] =>
  vivos(estado.enemigos).map((e) => ESPECIES[e.especie]?.rebobina).find((r) => r);

/**
 * ¿Se deshará la ronda al acabar? `ahora`, esta misma; `proxima`, la que
 * viene, y eso solo lo ve quien lleva el dibujo del niño.
 */
export function avisoRebobinado(estado: EstadoMotor, conDibujo: boolean): 'ahora' | 'proxima' | null {
  const cada = rebobinado(estado)?.cada;
  if (!cada || estado.resultado !== 'en-curso') return null;
  if (estado.ronda % cada === 0) return 'ahora';
  return conDibujo && (estado.ronda + 1) % cada === 0 ? 'proxima' : null;
}

/** El grupo vuelve al inicio de la ronda. Cuenta qué ha cambiado. Muta `estado`. */
function rebobinar(estado: EstadoMotor, texto: string): string[] {
  const cambios: string[] = [];
  estado.grupo = estado.grupo.map((ahora) => {
    const antes = estado.inicioRonda.find((c) => c.id === ahora.id)!;
    const partes = ([['PV', 'pv'], ['PM', 'pm'], ['cordura', 'cordura']] as const)
      .filter(([, clave]) => ahora[clave] !== antes[clave])
      .map(([nombre, clave]) => `${nombre} ${ahora[clave]} → ${antes[clave]}`);
    if (ahora.locura !== antes.locura) partes.push(antes.locura ? 'vuelve la locura' : 'se va la locura');
    if (ahora.defendiendo !== antes.defendiendo) partes.push(antes.defendiendo ? 'vuelve a cubrirse' : 'deja de cubrirse');
    if (JSON.stringify(ahora.estados) !== JSON.stringify(antes.estados)) partes.push('estados de antes');
    const vuelco = enPie(ahora) === enPie(antes) ? '' : enPie(antes) ? ' se levanta' : ' vuelve a caer';
    if (partes.length) cambios.push(`${ahora.nombre}${vuelco}: ${partes.join(', ')}.`);
    // El trámite cuela una vez por combate, y eso no se deshace.
    return { ...copiar(antes), tramitado: ahora.tramitado };
  });
  return [
    texto,
    ...(cambios.length ? cambios : ['No había nada que deshacer.']),
    'Lo gastado no vuelve. El daño que le habéis hecho, tampoco.',
  ];
}

/**
 * Cierra la ronda cuando ya ha actuado todo el mundo y abre la siguiente.
 * Con el combate acabado no hace nada: ganar, caer o huir van antes que
 * cualquier rebobinado.
 */
export function cerrarRonda(previo: EstadoMotor): {
  estado: EstadoMotor; mensajes: string[];
  /** La ronda se ha deshecho para el grupo. */
  deshecha: boolean;
  /** Anomalías que se han dado la vuelta. */
  vueltas: string[];
} {
  if (previo.resultado !== 'en-curso') return { estado: previo, mensajes: [], deshecha: false, vueltas: [] };
  const estado = clonar(previo);
  const deshace = rebobinado(estado);
  const deshecha = Boolean(deshace && estado.ronda % deshace.cada === 0);
  const mensajes = deshecha ? rebobinar(estado, deshace!.texto) : [];
  const vueltas: string[] = [];
  const porRondas = LISTA_ESTADOS.filter((e) => ESTADOS[e].porRondas);
  for (const c of vivos([...estado.grupo, ...estado.enemigos])) {
    // Lo que se gana ahora es para la ronda que viene: se pone antes de descontar esta.
    if (c.esAnomalia && pasarRonda(estado, c, mensajes)) vueltas.push(c.id);
    correrEstados(c, porRondas, mensajes);
  }
  estado.tocadas = [];
  estado.ronda += 1;
  // Lo que se congeló sigue sonando: es la llamada de la ronda que empieza.
  estado.llamada = estado.llamada && estado.congelada ? { ...estado.llamada, ronda: estado.ronda } : null;
  estado.congelada = false;
  estado.reglaSabida = estado.protocoloConocido;
  estado.inicioRonda = estado.grupo.map(copiar);
  return { estado, mensajes, deshecha, vueltas };
}

/**
 * Rondas que faltan para que se dé la vuelta la arena de esa anomalía: 1, al
 * acabar esta. Nada si no lleva.
 */
export function arenaDe(estado: EstadoMotor, c: Combatiente): { quedan: number; cada: number } | null {
  const cada = ESPECIES[c.especie]?.arena?.cada;
  return cada && enPie(c) ? { cada, quedan: cada - ((estado.ronda - 1) % cada) } : null;
}

/** Lo que le hace a una anomalía que se acabe la ronda. Dice si se ha dado la vuelta. Muta `estado`. */
function pasarRonda(estado: EstadoMotor, c: Combatiente, mensajes: string[]): boolean {
  const { sinTocar, arena } = ESPECIES[c.especie] ?? {};
  const ganar = (cual: Estado, texto: string) => {
    c.estados[cual] = 2;
    mensajes.push(texto, ESTADOS[cual].alPoner(c.nombre, true));
  };
  if (sinTocar && !estado.tocadas.includes(c.id)) ganar(sinTocar.estado, sinTocar.texto);
  if (!arena) return false;
  const quedan = arenaDe(estado, c)!.quedan - 1;
  if (quedan) {
    mensajes.push(`Cae la arena de ${c.nombre}: ${quedan === 1 ? 'queda una ronda' : `quedan ${quedan} rondas`} para que se dé la vuelta.`);
    return false;
  }
  const cura = Math.min(Math.round(c.pvMax * arena.cura), c.pvMax - c.pv);
  c.pv += cura;
  ganar('prisa', `${arena.texto}${cura ? ` Recupera ${cura} PV.` : ''}`);
  return true;
}

/** El turno de `actor`, de lo que se lo impide a lo que consigue. Dice si llegó a hacerlo. Muta `estado`. */
function actuar(
  estado: EstadoMotor, actor: Combatiente, ordenada: Orden, rng: () => number, mensajes: string[],
): boolean {
  let orden = ordenada;
  // Quien pierde el turno lo pierde también para las reglas que miran atrás.
  const pierdeTurno = (texto: string) => {
    mensajes.push(texto);
    if (!actor.esAnomalia) estado.ultimaOrden[actor.id] = { ...orden, ronda: estado.ronda };
  };
  const parado = paron(actor);
  if (parado) {
    pierdeTurno(parado(actor.nombre));
    return false;
  }

  // Locura: a veces el personaje pierde el turno oyendo voces.
  if (actor.locura && rng() < 0.4) {
    pierdeTurno(`${actor.nombre} se queda mirando algo que no está. ¡La locura le roba el turno!`);
    return false;
  }
  // Sin voz, una anomalía solo sabe atacar.
  if (actor.estados.mudez && actor.esAnomalia) orden = { ...orden, tipo: 'atacar', clave: 'atacar' };

  // El objetivo pudo caer antes en la misma ronda: contra un caído se
  // golpea a otro del mismo bando; a un aliado caído no se le gasta nada,
  // salvo lo que sirve justo para eso.
  let objetivo = buscar(estado, orden.objetivoId);
  if (objetivo && !enPie(objetivo) && orden.tipo !== 'contener') {
    if (objetivo.esAnomalia !== actor.esAnomalia) {
      objetivo = vivos(objetivo.esAnomalia ? estado.enemigos : estado.grupo)[0];
    } else if (orden.tipo !== 'objeto' || !esParaCaidos(orden.clave)) {
      mensajes.push(`${objetivo.nombre} ya ha caído: ${actor.nombre} se guarda la ayuda.`);
      return false;
    }
  }

  const imposible = porQueNo(estado, orden, objetivo);
  if (imposible) {
    mensajes.push(imposible);
    return false;
  }

  if (!actor.esAnomalia && sujetaAProtocolo(orden)) {
    pasarProtocolo(estado, actor, orden, objetivo?.id, rng, mensajes);
    if (!enPie(actor)) return false; // La represalia pudo con él antes de actuar.
  }

  const aplicar = (efectos: Efecto[], alcance: Accion['objetivo']) => {
    if (actor.esAnomalia && estado.devolucion && alcance === 'enemigo' && efectos.some(({ tipo }) => tipo === 'dano-fisico' || tipo === 'dano-magico')) {
      // Una vez y sin rebotes: lo que vuelve no se devuelve otra vez.
      estado.devolucion = false;
      mensajes.push(`El golpe lleva remite: vuelve a ${actor.nombre}.`);
      // Este mismo turno ya se le descuenta a los estados: con uno más, le duran lo que iban a durar.
      const vuelta = efectos.filter(({ tipo }) => tipo !== 'quitar-cordura')
        .map((e) => (e.tipo === 'poner-estado' ? { ...e, turnos: e.turnos + 1 } : e));
      aplicarEfectos(vuelta, { estado, actor, objetivo: actor, rng, mensajes });
      return;
    }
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
      actor.pm -= accion.costePm;
      if (accion.anticipo) mensajes.push(accion.anticipo(actor.nombre, objetivo?.nombre ?? '…'));
      if (orden.tipo === 'atacar') mensajes.push(`${actor.nombre} ataca a ${objetivo?.nombre ?? '…'}.`);
      else if (orden.tipo !== 'defender') {
        mensajes.push(`${actor.nombre} usa ${accion.nombre}${objetivo ? ` sobre ${objetivo.nombre}` : ''}.`);
      }
      aplicar(accion.efectos, accion.objetivo);
      break;
    }
    case 'objeto': {
      const enBolsa = estado.objetos.find((o) => o.id === orden.clave)!;
      enBolsa.cantidad -= 1;
      mensajes.push(`${actor.nombre} usa ${enBolsa.nombre} sobre ${objetivo?.nombre ?? '…'}.`);
      aplicar(objetoPorId(orden.clave)?.efectos ?? [], 'aliado');
      break;
    }
    case 'huir': {
      const agilidadEnemiga = Math.max(...vivos(estado.enemigos).map(agilidadDe), 0);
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
      estado.contencion = 0;
      objetivo!.sellada = true;
      mensajes.push(`¡${objetivo!.nombre} queda en contención! Sello, firma y procedimiento cumplido.`);
      break;
    }
    case 'invocar': {
      const { id, texto, efectos, objetivo: alcance, congela } = invocacionPorId(orden.clave)!;
      estado.invocacion = 0;
      estado.invocada = id;
      mensajes.push(`${actor.nombre} invoca. ${texto}`);
      aplicar(efectos, alcance);
      if (congela && estado.llamada) {
        estado.congelada = true;
        mensajes.push('La megafonía se queda a media palabra: esta ronda, ni llamada ni etiquetas.');
      }
      break;
    }
  }
  // Huir, contener o invocar tampoco es contestar.
  if (!actor.esAnomalia && !sujetaAProtocolo(orden)) desoir(estado, actor, mensajes);
  return true;
}

/**
 * Qué hace una anomalía: su conducta por probabilidad y, si no, atacar. Lo
 * que ayuda a los suyos va a la más herida de las demás; si no hay ninguna,
 * ataca.
 */
export function ordenEnemiga(estado: EstadoMotor, enemigoId: string, rng: () => number = Math.random): Orden {
  const objetivos = vivos(estado.grupo);
  const objetivoId = (objetivos[Math.floor(rng() * objetivos.length)] ?? objetivos[0])?.id;
  const enemigo = buscar(estado, enemigoId);
  const conducta = (!enemigo?.estados.mudez && ESPECIES[enemigo?.especie ?? '']?.conducta) || [];
  let r = rng();
  for (const { clave, probabilidad } of conducta) {
    if (r < probabilidad) {
      const { tipo, objetivo: alcance } = ACCIONES[clave];
      if (alcance === 'uno-mismo') return { actorId: enemigoId, tipo, clave };
      if (alcance !== 'aliado') return { actorId: enemigoId, tipo, clave, objetivoId };
      const herida = vivos(estado.enemigos).filter((e) => e.id !== enemigoId && e.pv < e.pvMax)
        .reduce<Combatiente | undefined>((a, b) => (a && a.pv <= b.pv ? a : b), undefined);
      if (!herida) break;
      return { actorId: enemigoId, tipo, clave, objetivoId: herida.id };
    }
    r -= probabilidad;
  }
  return { actorId: enemigoId, tipo: 'atacar', clave: 'atacar', objetivoId };
}
