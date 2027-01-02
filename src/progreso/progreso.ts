/**
 * Progresión clásica de Expediente 0: niveles, equipo y economía. Cómo se
 * guarda está en guardado.ts, y por dónde va la historia, en src/historia.
 * Lógica pura, sin Phaser, testeable con Vitest.
 *
 * Filosofía de balance de Javi (2026-12-30): currarse niveles debe
 * facilitar las cosas sin pasarse, con sensación de libre albedrío (nada
 * de «aquí subes 3 niveles y en el siguiente pueblo 2»), pero sin poder
 * romper el juego subiendo 45 niveles al principio para que luego sea un
 * paseo. Mecanismo doble, inversamente proporcional a partir de cierto
 * punto:
 *  1. Experiencia decreciente: cuanto más supera el grupo el nivel
 *     recomendado de la zona, menos experiencia da cada enemigo.
 *  2. Escalado parcial de enemigos: si el grupo pasa del nivel 10, los
 *     enemigos de la zona también se hacen más difíciles, pero sin
 *     igualar al grupo: quien se lo curra sigue notando ventaja.
 * Fórmulas y ejemplos numéricos en docs/diseno.md.
 */
import { grupoInicial } from '../combate/combatientes';
import type { Combatiente, Elemento, Estadisticas, EstadoMotor, Invocacion, ObjetoInventario } from '../combate/tipos';
import { ESPECIES, nombreExpediente } from '../datos/anomalias';
import { INICIO } from '../datos/brumalta';
import {
  RANURAS, efectosDeEquipo, piezaInicial, piezaPorId, puedeLlevar, type PiezaEquipo, type RanuraEquipo,
} from '../datos/equipo';
import { INVOCACIONES } from '../datos/invocaciones';
import { MAPAS } from '../datos/mapas';
import { OBJETOS, objetoPorId } from '../datos/objetos';
import { PERSONAJES, nombreDe, personajePorId } from '../datos/personajes';
import { ORDEN_ZONAS, ZONAS } from '../datos/zonas';
import type { Caso, Desenlace, Fase } from '../historia/tipos';
import type { Casilla, IdMapa, IdZona } from '../mapa/tipos';
import { empezarCuenta, type Cuenta } from '../mapa/tumores';

/** Nivel para el que está pensada Brumalta, la primera zona del acto I. */
export const NIVEL_BRUMALTA = ZONAS.brumalta.nivel;
/** A partir de aquí los enemigos empiezan a escalar con el grupo. */
export const NIVEL_INICIO_ESCALADO = 10;
export const PRECIO_POSADA = 30;
/**
 * Parte del dinero que paga una anomalía contenida. El resto se cobra en
 * expedientes: contener enseña, eliminar paga.
 */
export const PAGA_POR_CONTENER = 0.4;
/** Consumibles con los que empieza una partida. */
const OBJETOS_INICIALES: Record<string, number> = { pocion: 3, 'tonico-cordura': 2, botiquin: 1, sales: 1 };

export interface PersonajeGuardado {
  id: string;
  nivel: number;
  /** Experiencia total acumulada. */
  experiencia: number;
  pv: number;
  pm: number;
  cordura: number;
  equipo: Record<RanuraEquipo, string>;
}

/**
 * Todo lo que se sabe de una partida, en un solo nivel. En disco va en tres
 * partes (guardado.ts): lo del grupo, que va con él a todas las zonas; la zona
 * que se está jugando; y cómo quedaron las anteriores.
 */
export interface Partida {
  version: number;
  grupo: PersonajeGuardado[];
  dinero: number;
  inventario: ObjetoInventario[];
  /** Ids de piezas de equipo que ya son del grupo, puestas o no. */
  equipoPoseido: string[];
  /** Reglas del Protocolo que el grupo ya conoce. */
  claves: string[];
  combatesGanados: number;
  /** Cuántas veces se ha contenido cada especie. */
  expedientes: Record<string, number>;
  /** Elementos ya probados o leídos de cada especie. */
  probados: Record<string, Elemento[]>;
  /** Lo que el juego ya ha explicado una vez y no hace falta repetir. */
  avisos: string[];

  /** La zona que se está jugando. */
  zona: IdZona;
  /** Cómo quedaron las zonas anteriores. */
  casos: Partial<Record<IdZona, Caso>>;
  /** Por dónde va la historia de esta zona. */
  fase: Fase;
  mapa: IdMapa;
  /** Casilla libre donde se reaparece al continuar. */
  posicion: Casilla;
  /** Ids de lo averiguado del caso (src/datos/caso.ts). */
  pistas: string[];
  /** Combates que solo pasan una vez, ya ganados. */
  resueltos: string[];
  /** Lo que falta para que algo salga al paso (src/mapa/tumores.ts). */
  encuentros: Cuenta;
  /** Lo demás que ya ha pasado: compuertas movidas, armarios vacíos… */
  marcas: string[];
  desenlace: Desenlace | null;
  /** Quién responde de la maleta declarada, mientras no se lo cobren. */
  responsable: string | null;
  /** Tiempo jugado en total, para saber cuánto dura de verdad. */
  segundos: number;
}

/** Dónde queda una partida de la versión 1: en el pueblo y con todo por averiguar. */
export const BRUMALTA_AL_LLEGAR: Pick<
  Partida, 'fase' | 'mapa' | 'posicion' | 'pistas' | 'resueltos' | 'marcas' | 'desenlace' | 'segundos'
> = {
  fase: 'investigacion', mapa: 'brumalta', posicion: INICIO,
  pistas: [], resueltos: [], marcas: [], desenlace: null, segundos: 0,
};

/** Una acción que alguien aprende, sea por nivel o por expedientes. */
export interface Aprendizaje { personaje: string; accion: string }

export interface Poder extends Aprendizaje {
  especie: string;
  /** Expedientes de esa especie que hacen falta. */
  expedientes: number;
}

/** Todos los poderes que se pueden aprender conteniendo anomalías. */
export const PODERES: Poder[] = Object.values(ESPECIES)
  .flatMap((e) => e.poderes.map((p) => ({ especie: e.id, ...p })));

export const poderesAprendidos = (partida: Pick<Partida, 'expedientes'>): Poder[] =>
  PODERES.filter((p) => (partida.expedientes[p.especie] ?? 0) >= p.expedientes);

/**
 * Los jefes que pueden acudir en combate. Sale de los expedientes, que van
 * en la partida con el nivel, el equipo y la bolsa: no hay nada más que
 * guardar, y da igual en qué zona se esté.
 */
export const invocacionesDe = (partida: Pick<Partida, 'expedientes'>): Invocacion[] =>
  INVOCACIONES.filter((i) => (partida.expedientes[i.especie] ?? 0) > 0);

/** Todo lo que el grupo ha aprendido: por nivel primero, por expedientes después. */
export const aprendido = (partida: Pick<Partida, 'expedientes' | 'grupo'>): Aprendizaje[] => [
  ...partida.grupo.flatMap((p) => personajePorId(p.id)!.aprende
    .filter((a) => a.nivel <= p.nivel).map(({ accion }) => ({ personaje: p.id, accion }))),
  ...poderesAprendidos(partida).map(({ personaje, accion }) => ({ personaje, accion })),
];

/** Estadísticas derivadas: base nivel 1 + crecimiento + bonos de equipo. */
export function estadisticasDe(personaje: PersonajeGuardado): Estadisticas {
  const { base, crecimiento } = personajePorId(personaje.id)!;
  const stats = { ...base };
  for (const clave of Object.keys(stats) as (keyof Estadisticas)[]) {
    stats[clave] += crecimiento[clave] * (personaje.nivel - 1);
  }
  for (const ranura of Object.keys(RANURAS) as RanuraEquipo[]) {
    const piezaEquipo = piezaPorId(personaje.equipo[ranura]);
    if (!piezaEquipo) continue;
    for (const [clave, bono] of Object.entries(piezaEquipo.bonos)) {
      stats[clave as keyof Estadisticas] += bono ?? 0;
    }
  }
  for (const clave of Object.keys(stats) as (keyof Estadisticas)[]) {
    stats[clave] = Math.round(stats[clave]);
  }
  return stats;
}

/** Experiencia total necesaria para alcanzar un nivel. Curva suave. */
export function experienciaParaNivel(nivel: number): number {
  if (nivel <= 1) return 0;
  return Math.round(40 * Math.pow(nivel - 1, 1.55));
}

export function nivelPorExperiencia(experiencia: number): number {
  let nivel = 1;
  while (experienciaParaNivel(nivel + 1) <= experiencia) nivel += 1;
  return nivel;
}

export const nivelMedioGrupo = (partida: Partida): number =>
  partida.grupo.reduce((s, p) => s + p.nivel, 0) / partida.grupo.length;

/**
 * Factor de experiencia decreciente: 1 si el grupo está en o bajo el
 * nivel recomendado de la zona; baja de forma inversamente proporcional
 * al superarlo. Grindear muy por encima deja de ser rentable, sin prohibir
 * a nadie subir lo que quiera.
 */
export function factorExperiencia(nivelGrupo: number, nivelZona: number = NIVEL_BRUMALTA): number {
  if (nivelGrupo <= nivelZona) return 1;
  return (nivelZona + 2) / (nivelGrupo + 2);
}

/**
 * Factor de escalado enemigo: 1 hasta el nivel 10 del grupo; después
 * crece con raíz parcial, siempre por debajo del crecimiento del grupo.
 * A nivel 25 vale ≈1,81 y a nivel 45 ≈2,66, mientras las estadísticas del
 * grupo desde el nivel 10 crecen mucho más: hay ventaja, no paseo.
 */
export function factorEscaladoEnemigo(nivelGrupo: number): number {
  if (nivelGrupo <= NIVEL_INICIO_ESCALADO) return 1;
  return Math.pow(nivelGrupo / NIVEL_INICIO_ESCALADO, 0.65);
}

/** Enemigos de la zona escalados al nivel del grupo (copias, no muta). */
export function enemigosEscalados(
  nivelGrupo: number,
  base: Combatiente[],
): Combatiente[] {
  const factor = factorEscaladoEnemigo(nivelGrupo);
  const extraOfensivo = Math.max(0, nivelGrupo - NIVEL_INICIO_ESCALADO) * 0.9;
  return base.map((e) => {
    if (factor === 1) return { ...e };
    const pvMax = Math.round(e.pvMax * factor);
    return {
      ...e,
      pv: pvMax,
      pvMax,
      fuerza: Math.round(e.fuerza * factor + extraOfensivo),
      inteligencia: Math.round(e.inteligencia * factor + extraOfensivo),
      defensa: Math.round(e.defensa * factor),
      agilidad: Math.round(e.agilidad * (1 + (factor - 1) * 0.4)),
      // Enemigo más duro, algo más de recompensa base; el factor
      // decreciente de experiencia sigue mandando en el neto.
      experiencia: Math.round(e.experiencia * (1 + 0.5 * (factor - 1))),
    };
  });
}

/** Experiencia neta que recibe cada personaje por una victoria. */
export function experienciaAjustada(
  experienciaBase: number,
  nivelGrupo: number,
  nivelZona: number = NIVEL_BRUMALTA,
): number {
  return Math.max(1, Math.round(experienciaBase * factorExperiencia(nivelGrupo, nivelZona)));
}

/** `semilla`: la de los encuentros al azar. Con la misma, salen los mismos y en los mismos pasos. */
export function partidaNueva(semilla = 1): Partida {
  const grupo = grupoInicial().map((c) => ({
    id: c.id,
    nivel: 1,
    experiencia: 0,
    pv: c.pvMax,
    pm: c.pmMax,
    cordura: c.corduraMax,
    equipo: {
      arma: `${c.id}-arma-0`,
      proteccion: `${c.id}-proteccion-0`,
      sello: `${c.id}-sello-0`,
    },
  }));
  return {
    version: 3,
    grupo,
    dinero: 60,
    inventario: OBJETOS.map(({ id, nombre }) => ({ id, nombre, cantidad: OBJETOS_INICIALES[id] ?? 0 })),
    equipoPoseido: grupo.flatMap((p) => Object.values(p.equipo)),
    claves: [],
    combatesGanados: 0,
    expedientes: {},
    probados: {},
    avisos: [],
    zona: 'brumalta',
    casos: {},
    fase: 'llegada',
    mapa: 'tren',
    // Con sitio detrás para que el grupo se vea en fila desde el principio.
    posicion: { tileX: 5, tileY: 4 },
    pistas: [],
    resueltos: [],
    encuentros: empezarCuenta(semilla),
    marcas: [],
    desenlace: null,
    responsable: null,
    segundos: 0,
  };
}

/**
 * Cerrada la zona que se jugaba, la siguiente. Lo del grupo va tal cual; lo
 * de la zona pasa a `casos`, donde se queda escrito, y se llega en tren.
 */
export function empezarZona(partida: Partida, zona: IdZona): Partida {
  if (partida.fase !== 'cerrada' || !partida.desenlace || zona === partida.zona) return partida;
  const { desenlace, pistas, resueltos, marcas } = partida;
  const { tren } = ZONAS[zona];
  return {
    ...partida,
    casos: { ...partida.casos, [partida.zona]: { desenlace, pistas, resueltos, marcas } },
    zona, fase: 'llegada', mapa: tren, posicion: { ...MAPAS[tren].entrada },
    pistas: [], resueltos: [], marcas: [], desenlace: null, responsable: null,
  };
}

/** La zona que viene después de la que se acaba de cerrar, si la hay. */
export const zonaSiguiente = (partida: Pick<Partida, 'zona' | 'fase'>): IdZona | null =>
  (partida.fase === 'cerrada' ? ORDEN_ZONAS[ORDEN_ZONAS.indexOf(partida.zona) + 1] ?? null : null);

/** Combatientes del grupo con nivel, equipo y estado actual de la partida. */
export function combatientesDesdePartida(partida: Partida): Combatiente[] {
  const base = grupoInicial();
  const nuevas = aprendido(partida);
  return partida.grupo.map((p) => {
    const plantilla = base.find((c) => c.id === p.id)!;
    const stats = estadisticasDe(p);
    return {
      ...plantilla,
      ...stats,
      ...efectosDeEquipo(p.equipo),
      acciones: [
        ...plantilla.acciones,
        ...nuevas.filter((a) => a.personaje === p.id).map((a) => a.accion),
      ],
      pv: Math.min(p.pv, stats.pvMax),
      pm: Math.min(p.pm, stats.pmMax),
      cordura: Math.min(p.cordura, stats.corduraMax),
      locura: p.cordura <= 0 && p.pv > 0,
    };
  });
}

export interface DetallePersonajeResultado {
  id: string;
  nombre: string;
  nivelAntes: number;
  nivelDespues: number;
  experienciaAntes: number;
  experienciaDespues: number;
  /** Experiencia que recibió este personaje (0 si cayó en combate). */
  experienciaGanada: number;
  statsAntes: Estadisticas;
  statsDespues: Estadisticas;
  cayo: boolean;
}

export interface ResultadoAplicado {
  partida: Partida;
  mensajes: string[];
  subidas: { id: string; nombre: string; nivel: number }[];
  experienciaRecibida: number;
  dineroRecibido: number;
  /** Dinero perdido (derrota); 0 en el resto de casos. */
  dineroPerdido: number;
  /** Expedientes, invocaciones, equipo y objetos de la victoria; vacío en huida/derrota. */
  botin: string[];
  /** Lo que se aprende justo ahora, por nivel o por expedientes. */
  aprendido: Aprendizaje[];
  /** Los jefes que se acaban de contener y desde ahora pueden acudir. */
  invocaciones: Invocacion[];
  /** Detalle por personaje para la pantalla de resultados estilo FF. */
  detalleGrupo: DetallePersonajeResultado[];
}

const clonarPartida = (p: Partida): Partida => JSON.parse(JSON.stringify(p)) as Partida;

/**
 * Aplica el fin de un combate a la partida: PV/PM/cordura e inventario
 * persisten tal cual quedaron, y lo descubierto (Protocolo, elementos), también.
 *
 * Victoria: experiencia ajustada para todos y, por cada anomalía, según
 * cómo acabó: contenida deja su expediente y paga menos; eliminada paga
 * entero y puede soltar equipo u objetos. Huida no da nada. Derrota:
 * despierta en la posada al 50% y cobra al menos lo que una noche, para
 * que caer nunca salga más barato que descansar.
 */
/** Lo que se lee tras una derrota. Sin haber bajado del tren, es en el propio vagón. */
export const dondeDespiertan = ({ zona, fase }: Partida): string =>
  (fase === 'llegada' ? 'Despertáis en el vagón, a media recuperación.' : ZONAS[zona].despertais);

export function aplicarResultadoCombate(
  partidaPrevia: Partida,
  estado: EstadoMotor,
  nivelZona: number = NIVEL_BRUMALTA,
  rng: () => number = Math.random,
): ResultadoAplicado {
  const partida = clonarPartida(partidaPrevia);
  const mensajes: string[] = [];
  const subidas: ResultadoAplicado['subidas'] = [];
  let experienciaRecibida = 0;
  let dineroRecibido = 0;
  let dineroPerdido = 0;
  const botin: string[] = [];
  const invocaciones: Invocacion[] = [];
  // Foto de antes para la pantalla de resultados: nivel, experiencia y
  // estadísticas tal como entraron al combate.
  const antesPorId = new Map(partidaPrevia.grupo.map((p) => [p.id, {
    nivel: p.nivel,
    experiencia: p.experiencia,
    stats: estadisticasDe(p),
  }]));

  // Estado e inventario quedan como salieron del combate.
  for (const guardado of partida.grupo) {
    const enCombate = estado.grupo.find((c) => c.id === guardado.id);
    if (!enCombate) continue;
    guardado.pv = enCombate.pv;
    guardado.pm = enCombate.pm;
    guardado.cordura = enCombate.cordura;
  }
  partida.inventario = estado.objetos.map((o) => ({ ...o }));
  partida.probados = { ...estado.probados };
  // Nombrado por la megafonía, el responsable de la maleta ya ha pagado. Si no le tocó, sigue debiéndolo.
  if (estado.protocolo.anuncia) partida.responsable = estado.responsable;
  // Ya se sabe cómo se llama a un jefe: no hace falta volver a explicarlo.
  if (estado.invocada && !partida.avisos.includes('invocado')) partida.avisos.push('invocado');
  if (estado.protocoloConocido && !partida.claves.includes(estado.protocolo.claveId)) {
    partida.claves.push(estado.protocolo.claveId);
  }

  if (estado.resultado === 'victoria') {
    const nivelGrupo = nivelMedioGrupo(partidaPrevia);
    experienciaRecibida = experienciaAjustada(estado.experienciaGanada, nivelGrupo, nivelZona);
    const factor = factorEscaladoEnemigo(nivelGrupo);
    dineroRecibido = Math.round(
      estado.enemigos.reduce((s, e) => s + e.dinero * (e.sellada ? PAGA_POR_CONTENER : 1), 0)
        * (1 + 0.5 * (factor - 1)),
    );
    partida.dinero += dineroRecibido;
    partida.combatesGanados += 1;
    for (const e of estado.enemigos) {
      if (e.sellada) partida.expedientes[e.especie] = (partida.expedientes[e.especie] ?? 0) + 1;
      else botin.push(...soltarBotin(partida, e.especie, rng));
    }
    const contenidas = estado.enemigos.filter((e) => e.sellada).map((e) => e.especie);
    for (const especie of [...new Set(contenidas)].reverse()) {
      botin.unshift(`Expediente: ${nombreExpediente(especie)} (${partida.expedientes[especie]})`);
    }
    invocaciones.push(...invocacionesDe(partida).filter((i) => !partidaPrevia.expedientes[i.especie]));
    botin.push(...invocaciones.map((i) => `Invocación: ${i.nombre}`));
    mensajes.push(
      `Experiencia: +${experienciaRecibida} para cada uno`
      + (factorExperiencia(nivelGrupo, nivelZona) < 1
        ? ' (ajustada: el grupo supera el nivel de la zona).'
        : '.'),
    );
    mensajes.push(`Dinero: +${dineroRecibido} monedas. Total: ${partida.dinero}.`);

    for (const guardado of partida.grupo) {
      if (guardado.pv <= 0) continue; // quien cae no aprende esta vez
      const statsAntes = estadisticasDe(guardado);
      guardado.experiencia += experienciaRecibida;
      const nivelNuevo = nivelPorExperiencia(guardado.experiencia);
      if (nivelNuevo > guardado.nivel) {
        guardado.nivel = nivelNuevo;
        const statsDespues = estadisticasDe(guardado);
        // La subida suma la diferencia de máximos al estado actual.
        guardado.pv = Math.min(statsDespues.pvMax, guardado.pv + (statsDespues.pvMax - statsAntes.pvMax));
        guardado.pm = Math.min(statsDespues.pmMax, guardado.pm + (statsDespues.pmMax - statsAntes.pmMax));
        guardado.cordura = Math.min(
          statsDespues.corduraMax,
          guardado.cordura + (statsDespues.corduraMax - statsAntes.corduraMax),
        );
        const nombre = nombreDe(guardado.id);
        subidas.push({ id: guardado.id, nombre, nivel: nivelNuevo });
        mensajes.push(
          `¡${nombre} sube al nivel ${nivelNuevo}! PV ${statsDespues.pvMax}, PM ${statsDespues.pmMax}, `
          + `cordura ${statsDespues.corduraMax}, fuerza ${statsDespues.fuerza}, defensa ${statsDespues.defensa}.`,
        );
      }
    }
  } else if (estado.resultado === 'derrota') {
    // Antes de bajar del tren no hay quien cobre: se despierta en el vagón.
    const enElTren = partida.fase === 'llegada';
    const perdido = enElTren ? 0 : Math.min(partida.dinero, Math.max(PRECIO_POSADA, Math.floor(partida.dinero * 0.1)));
    dineroPerdido = perdido;
    partida.dinero -= perdido;
    for (const guardado of partida.grupo) {
      const stats = estadisticasDe(guardado);
      guardado.pv = Math.ceil(stats.pvMax / 2);
      guardado.pm = Math.ceil(stats.pmMax / 2);
      guardado.cordura = Math.ceil(stats.corduraMax / 2);
    }
    mensajes.push(`${dondeDespiertan(partida)} ${enElTren ? 'Aquí no cobra nadie.' : ZONAS[partida.zona].cobra(perdido)}`);
  } else if (estado.resultado === 'huida') {
    mensajes.push('Sin experiencia ni dinero: huir también es una decisión.');
  }

  const detalleGrupo: DetallePersonajeResultado[] = partida.grupo.map((guardado) => {
    const antes = antesPorId.get(guardado.id)!;
    const enCombate = estado.grupo.find((c) => c.id === guardado.id);
    const cayo = (enCombate?.pv ?? guardado.pv) <= 0 && estado.resultado === 'victoria';
    return {
      id: guardado.id,
      nombre: nombreDe(guardado.id),
      nivelAntes: antes.nivel,
      nivelDespues: guardado.nivel,
      experienciaAntes: antes.experiencia,
      experienciaDespues: guardado.experiencia,
      experienciaGanada: guardado.experiencia - antes.experiencia,
      statsAntes: antes.stats,
      statsDespues: estadisticasDe(guardado),
      cayo,
    };
  });

  const yaSabian = new Set(aprendido(partidaPrevia).map((a) => a.accion));
  return {
    partida, mensajes, subidas, experienciaRecibida, dineroRecibido,
    dineroPerdido, botin, detalleGrupo,
    aprendido: aprendido(partida).filter((a) => !yaSabian.has(a.accion)),
    invocaciones,
  };
}

/** Lo que suelta una anomalía eliminada: equipo que falte, u objeto. */
function soltarBotin(partida: Partida, especie: string, rng: () => number): string[] {
  const { botin } = ESPECIES[especie];
  const nuevas = botin.piezas.filter((id) => !partida.equipoPoseido.includes(id));
  if (nuevas.length && rng() < botin.probabilidadPieza) {
    const encontrada = piezaPorId(nuevas[Math.floor(rng() * nuevas.length)] ?? nuevas[0])!;
    // Lo que ya se eligió no se cambia solo: espera en Grupo › Equipo.
    if (llevaLoInicial(partida, encontrada)) estrenar(partida, encontrada);
    else partida.equipoPoseido.push(encontrada.id);
    return [`${encontrada.nombre} (${nombreDe(encontrada.personajeId)})`];
  }
  if (rng() < botin.probabilidadObjeto) {
    sumarObjeto(partida, botin.objeto);
    return [objetoPorId(botin.objeto)!.nombre];
  }
  return [];
}

/** Suma un objeto a la bolsa. Cambia la partida que recibe. */
function sumarObjeto(partida: Partida, objetoId: string): void {
  const existente = partida.inventario.find((o) => o.id === objetoId);
  if (existente) existente.cantidad += 1;
  else partida.inventario.push({ id: objetoId, nombre: objetoPorId(objetoId)!.nombre, cantidad: 1 });
}

/** Lo que hay puesto en esa ranura, ¿es aún lo del primer día? */
const llevaLoInicial = (partida: Partida, { personajeId, ranura }: PiezaEquipo): boolean =>
  piezaPorId(partida.grupo.find((p) => p.id === personajeId)!.equipo[ranura])?.precio === 0;

/** Pone una pieza recién conseguida, con lo que sube. Cambia la partida que recibe. */
function estrenar(partida: Partida, piezaEquipo: PiezaEquipo, personajeId = piezaEquipo.personajeId): void {
  partida.equipoPoseido.push(piezaEquipo.id);
  const personaje = partida.grupo.find((p) => p.id === personajeId)!;
  const antes = estadisticasDe(personaje);
  personaje.equipo[piezaEquipo.ranura] = piezaEquipo.id;
  const despues = estadisticasDe(personaje);
  // Al caído no lo levanta un abrigo.
  if (personaje.pv > 0) {
    personaje.pv = Math.min(despues.pvMax, personaje.pv + Math.max(0, despues.pvMax - antes.pvMax));
  }
  personaje.pm = Math.min(despues.pmMax, personaje.pm + Math.max(0, despues.pmMax - antes.pmMax));
  personaje.cordura = Math.min(
    despues.corduraMax, personaje.cordura + Math.max(0, despues.corduraMax - antes.corduraMax),
  );
}

/** Quién lleva puesta esa pieza, o nadie: de cada una hay una sola. */
export const quienLleva = (partida: Pick<Partida, 'grupo'>, piezaId: string): string | null =>
  partida.grupo.find((p) => Object.values(p.equipo).includes(piezaId))?.id ?? null;

/**
 * Poner una pieza que ya es del grupo. Gratis, pero no cura: subir la
 * vida máxima no da vida, que si no bastaría con ponerse y quitarse el
 * abrigo.
 *
 * Si la llevaba otra persona, se la quita: a cambio se queda con la que
 * sobra o, si no la puede llevar, con la suya del primer día, y la que sobra
 * va a la bolsa. O pasa todo o no pasa nada.
 */
export function ponerPieza(
  partidaPrevia: Partida, piezaId: string, personajeId = piezaPorId(piezaId)?.personajeId ?? '',
): { partida: Partida; mensaje: string } {
  const piezaEquipo = piezaPorId(piezaId);
  if (!piezaEquipo || !partidaPrevia.equipoPoseido.includes(piezaId)) {
    return { partida: partidaPrevia, mensaje: 'Esa pieza no es vuestra.' };
  }
  const { nombre, ranura } = piezaEquipo;
  if (!puedeLlevar(piezaId, personajeId)) {
    return { partida: partidaPrevia, mensaje: `${nombre}: solo para ${nombreDe(piezaEquipo.personajeId)}.` };
  }
  const antes = quienLleva(partidaPrevia, piezaId);
  if (antes === personajeId) return { partida: partidaPrevia, mensaje: `${nombreDe(personajeId)} ya lleva: ${nombre}.` };
  const partida = clonarPartida(partidaPrevia);
  const deQuien = (id: string | null) => partida.grupo.find((p) => p.id === id);
  const [recibe, cede] = [deQuien(personajeId)!, deQuien(antes)];
  const sobra = recibe.equipo[ranura];
  recibe.equipo[ranura] = piezaId;
  if (cede) cede.equipo[ranura] = puedeLlevar(sobra, cede.id) ? sobra : piezaInicial(cede.id, ranura);
  for (const p of cede ? [recibe, cede] : [recibe]) {
    const stats = estadisticasDe(p);
    p.pv = Math.min(p.pv, stats.pvMax);
    p.pm = Math.min(p.pm, stats.pmMax);
    p.cordura = Math.min(p.cordura, stats.corduraMax);
  }
  return {
    partida,
    mensaje: `${nombreDe(personajeId)} lleva ahora: ${nombre}.`
      + (cede ? ` ${nombreDe(cede.id)}, ${piezaPorId(cede.equipo[ranura])!.nombre}.` : ''),
  };
}

const CARISMA_INICIAL = PERSONAJES.reduce((s, p) => s + p.base.carisma, 0);
const REGATEO_MAXIMO = 0.25;

/** Descuento en la tienda: un 1 % por cada punto de carisma ganado entre los tres. */
export const regateo = (partida: Partida): number => Math.min(REGATEO_MAXIMO, Math.max(0,
  (partida.grupo.reduce((s, p) => s + estadisticasDe(p).carisma, 0) - CARISMA_INICIAL) / 100));

export const precioPara = (partida: Partida, precio: number): number => Math.round(precio * (1 - regateo(partida)));

/** Comprar un objeto consumible. Devuelve partida nueva o error legible. */
export function comprarObjeto(partidaPrevia: Partida, objetoId: string): { partida: Partida; mensaje: string } {
  const articulo = objetoPorId(objetoId);
  if (!articulo || articulo.uso === 'caso') return { partida: partidaPrevia, mensaje: 'Eso no está en el catálogo.' };
  const precio = precioPara(partidaPrevia, articulo.precio);
  if (partidaPrevia.dinero < precio) {
    return { partida: partidaPrevia, mensaje: `No alcanza: ${articulo.nombre} cuesta ${precio} y tenéis ${partidaPrevia.dinero}.` };
  }
  const partida = clonarPartida(partidaPrevia);
  partida.dinero -= precio;
  sumarObjeto(partida, objetoId);
  return { partida, mensaje: `Compra: ${articulo.nombre}, ${precio} monedas. Quedan ${partida.dinero}.` };
}

/** Comprar y equipar al momento una mejora de equipo. */
export function comprarEquipo(
  partidaPrevia: Partida, piezaId: string, personajeId = piezaPorId(piezaId)?.personajeId ?? '',
): { partida: Partida; mensaje: string } {
  const piezaEquipo = piezaPorId(piezaId);
  if (!piezaEquipo) return { partida: partidaPrevia, mensaje: 'Esa pieza no existe en el expediente.' };
  if (!puedeLlevar(piezaId, personajeId)) {
    return { partida: partidaPrevia, mensaje: `${piezaEquipo.nombre}: solo para ${nombreDe(piezaEquipo.personajeId)}.` };
  }
  if (partidaPrevia.equipoPoseido.includes(piezaId)) {
    return { partida: partidaPrevia, mensaje: `${piezaEquipo.nombre} ya es vuestra.` };
  }
  const precio = precioPara(partidaPrevia, piezaEquipo.precio);
  if (partidaPrevia.dinero < precio) {
    return { partida: partidaPrevia, mensaje: `No alcanza: ${piezaEquipo.nombre} cuesta ${precio} y tenéis ${partidaPrevia.dinero}.` };
  }
  const partida = clonarPartida(partidaPrevia);
  partida.dinero -= precio;
  estrenar(partida, piezaEquipo, personajeId);
  const nombre = nombreDe(personajeId);
  return {
    partida,
    mensaje: `${nombre} se equipa ${piezaEquipo.nombre} (${piezaEquipo.descripcion}) por ${precio}. Quedan ${partida.dinero} monedas.`,
  };
}

/** Descansar en la posada: restaura PV/PM/cordura por PRECIO_POSADA. */
export function descansarEnPosada(partidaPrevia: Partida): { partida: Partida; mensaje: string } {
  const necesita = partidaPrevia.grupo.some((p) => {
    const s = estadisticasDe(p);
    return p.pv < s.pvMax || p.pm < s.pmMax || p.cordura < s.corduraMax;
  });
  const { entero, sinDinero, hecho } = ZONAS[partidaPrevia.zona].servicios.descanso;
  if (!necesita) {
    if (!rondasBebidas(partidaPrevia)) return { partida: partidaPrevia, mensaje: entero };
    // Enteros y con la tetera vacía: se rellena igual, y no se cobra por nada más.
    const llena = clonarPartida(partidaPrevia);
    rellenarTe(llena);
    return { partida: llena, mensaje: entero };
  }
  if (partidaPrevia.dinero < PRECIO_POSADA) {
    return { partida: partidaPrevia, mensaje: sinDinero(PRECIO_POSADA, partidaPrevia.dinero) };
  }
  const partida = clonarPartida(partidaPrevia);
  partida.dinero -= PRECIO_POSADA;
  for (const guardado of partida.grupo) {
    const stats = estadisticasDe(guardado);
    guardado.pv = stats.pvMax;
    guardado.pm = stats.pmMax;
    guardado.cordura = stats.corduraMax;
  }
  rellenarTe(partida);
  return { partida, mensaje: hecho(PRECIO_POSADA, partida.dinero) };
}

/** Parte de cada máximo que devuelve la silla: lo mismo que despertar tras caer, sin caer. */
const REPOSO_GRATIS = 0.5;

/**
 * La silla junto al fuego: gratis y hasta la mitad. Quien se queda sin
 * monedas ni vida siempre puede volver a intentarlo.
 */
export function reposarEnSilla(partidaPrevia: Partida): { partida: Partida; mensaje: string } {
  const partida = clonarPartida(partidaPrevia);
  for (const guardado of partida.grupo) {
    const stats = estadisticasDe(guardado);
    guardado.pv = Math.max(guardado.pv, Math.ceil(stats.pvMax * REPOSO_GRATIS));
    guardado.pm = Math.max(guardado.pm, Math.ceil(stats.pmMax * REPOSO_GRATIS));
    guardado.cordura = Math.max(guardado.cordura, Math.ceil(stats.corduraMax * REPOSO_GRATIS));
  }
  rellenarTe(partida);
  return { partida, mensaje: ZONAS[partida.zona].servicios.descanso.gratis.hecho };
}

/** ¿Le serviría la silla a alguien? */
export const cansados = (partida: Partida): boolean =>
  JSON.stringify(reposarEnSilla(partida).partida.grupo) !== JSON.stringify(partida.grupo);

/** El té de la sala segura del laberinto: cuántas rondas da la tetera y lo que devuelve cada una. Provisional. */
export const RONDAS_TE = { cuantas: 4, cordura: 12 };
const RONDA = /^ronda-te-\d$/;
export const rondasBebidas = ({ marcas }: Pick<Partida, 'marcas'>): number => marcas.filter((m) => RONDA.test(m)).length;
/** Para quien sigue en pie. Quita la locura, que es quedarse a cero. */
export function beberTe(partidaPrevia: Partida): Partida {
  const bebidas = rondasBebidas(partidaPrevia);
  if (bebidas >= RONDAS_TE.cuantas) return partidaPrevia;
  const partida = clonarPartida(partidaPrevia);
  partida.marcas.push(`ronda-te-${bebidas + 1}`);
  for (const a of partida.grupo) if (a.pv > 0) a.cordura = Math.min(estadisticasDe(a).corduraMax, a.cordura + RONDAS_TE.cordura);
  return partida;
}
/** Con cada descanso arriba, pagado o no, la tetera vuelve a estar llena. */
const rellenarTe = (partida: Partida): void => { partida.marcas = partida.marcas.filter((m) => !RONDA.test(m)); };

/** Suma objetos encontrados. Devuelve partida nueva. */
export function recoger(partidaPrevia: Partida, objetos: string[], monedas = 0): Partida {
  const partida = clonarPartida(partidaPrevia);
  for (const id of objetos) sumarObjeto(partida, id);
  partida.dinero += monedas;
  return partida;
}

/** Registrar una clave del Protocolo encontrada explorando. */
export function registrarClave(partidaPrevia: Partida, claveId: string): Partida {
  if (partidaPrevia.claves.includes(claveId)) return partidaPrevia;
  const partida = clonarPartida(partidaPrevia);
  partida.claves.push(claveId);
  return partida;
}
