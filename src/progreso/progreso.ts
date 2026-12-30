/**
 * Progresión clásica de Expediente 0: niveles, equipo, economía y guardado.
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
import type { Combatiente, EstadoMotor, ObjetoInventario } from '../combate/motor';
import { enemigosPrueba, grupoInicial } from '../combate/motor';

export const VERSION_GUARDADO = 1;
export const CLAVE_GUARDADO = 'expediente-0-partida';
/** Nivel para el que está pensada la zona del capítulo 1 (Brumalta). */
export const NIVEL_ZONA_CAP1 = 3;
/** A partir de aquí los enemigos empiezan a escalar con el grupo. */
export const NIVEL_INICIO_ESCALADO = 10;
export const PRECIO_POSADA = 30;

export type RanuraEquipo = 'arma' | 'proteccion' | 'sello';

export interface PiezaEquipo {
  id: string;
  nombre: string;
  personajeId: string;
  ranura: RanuraEquipo;
  precio: number;
  bonos: Partial<Record<'pvMax' | 'pmMax' | 'corduraMax' | 'fuerza' | 'defensa' | 'agilidad' | 'inteligencia' | 'carisma', number>>;
  descripcion: string;
}

const pieza = (p: PiezaEquipo): PiezaEquipo => p;

/** Equipo inicial (precio 0, ya equipado) y una mejora por ranura y personaje. */
export const CATALOGO_EQUIPO: PiezaEquipo[] = [
  pieza({ id: 'fluxor-arma-0', nombre: 'Pistola de servicio', personajeId: 'fluxor', ranura: 'arma', precio: 0, bonos: {}, descripcion: 'La reglamentaria. Huele a pólvora y a formulario.' }),
  pieza({ id: 'fluxor-arma-1', nombre: 'Pistola reglamentaria mejorada', personajeId: 'fluxor', ranura: 'arma', precio: 140, bonos: { fuerza: 3 }, descripcion: '+3 fuerza.' }),
  pieza({ id: 'fluxor-proteccion-0', nombre: 'Abrigo de investigador', personajeId: 'fluxor', ranura: 'proteccion', precio: 0, bonos: {}, descripcion: 'Bolsillos para expedientes, no para balas.' }),
  pieza({ id: 'fluxor-proteccion-1', nombre: 'Abrigo reforzado', personajeId: 'fluxor', ranura: 'proteccion', precio: 120, bonos: { defensa: 3, pvMax: 10 }, descripcion: '+3 defensa, +10 PV.' }),
  pieza({ id: 'fluxor-sello-0', nombre: 'Sello de investigador', personajeId: 'fluxor', ranura: 'sello', precio: 0, bonos: {}, descripcion: 'Firma y rúbrica. A veces basta.' }),
  pieza({ id: 'fluxor-sello-1', nombre: 'Sello de investigador mayor', personajeId: 'fluxor', ranura: 'sello', precio: 110, bonos: { carisma: 2, corduraMax: 8 }, descripcion: '+2 carisma, +8 cordura.' }),
  pieza({ id: 'pristel-arma-0', nombre: 'Maletín médico', personajeId: 'pristel', ranura: 'arma', precio: 0, bonos: {}, descripcion: 'Vendas, tinta y paciencia.' }),
  pieza({ id: 'pristel-arma-1', nombre: 'Bisturí de campo', personajeId: 'pristel', ranura: 'arma', precio: 130, bonos: { fuerza: 2, inteligencia: 2 }, descripcion: '+2 fuerza, +2 inteligencia.' }),
  pieza({ id: 'pristel-proteccion-0', nombre: 'Bata de consulta', personajeId: 'pristel', ranura: 'proteccion', precio: 0, bonos: {}, descripcion: 'Impecable, incluso en el archivo inundado.' }),
  pieza({ id: 'pristel-proteccion-1', nombre: 'Bata acolchada', personajeId: 'pristel', ranura: 'proteccion', precio: 120, bonos: { defensa: 3, pvMax: 8 }, descripcion: '+3 defensa, +8 PV.' }),
  pieza({ id: 'pristel-sello-0', nombre: 'Sello de consulta', personajeId: 'pristel', ranura: 'sello', precio: 0, bonos: {}, descripcion: '«Respire. Cuente hasta diez.»' }),
  pieza({ id: 'pristel-sello-1', nombre: 'Sello de calma', personajeId: 'pristel', ranura: 'sello', precio: 110, bonos: { inteligencia: 3, corduraMax: 12 }, descripcion: '+3 inteligencia, +12 cordura.' }),
  pieza({ id: 'crawly-arma-0', nombre: 'Athame gastado', personajeId: 'crawly', ranura: 'arma', precio: 0, bonos: {}, descripcion: 'Más años que los propios expedientes, como su dueño.' }),
  pieza({ id: 'crawly-arma-1', nombre: 'Athame umbrío', personajeId: 'crawly', ranura: 'arma', precio: 150, bonos: { inteligencia: 4 }, descripcion: '+4 inteligencia.' }),
  pieza({ id: 'crawly-proteccion-0', nombre: 'Manto raído', personajeId: 'crawly', ranura: 'proteccion', precio: 0, bonos: {}, descripcion: 'Huele a umbra y a tabaco de otra época.' }),
  pieza({ id: 'crawly-proteccion-1', nombre: 'Manto funerario', personajeId: 'crawly', ranura: 'proteccion', precio: 120, bonos: { defensa: 2, pmMax: 10 }, descripcion: '+2 defensa, +10 PM.' }),
  pieza({ id: 'crawly-sello-0', nombre: 'Sello ocultista', personajeId: 'crawly', ranura: 'sello', precio: 0, bonos: {}, descripcion: 'El Archivo finge no haberlo visto.' }),
  pieza({ id: 'crawly-sello-1', nombre: 'Sello nigromántico', personajeId: 'crawly', ranura: 'sello', precio: 130, bonos: { inteligencia: 3, pmMax: 10 }, descripcion: '+3 inteligencia, +10 PM.' }),
];

export const piezaPorId = (id: string): PiezaEquipo | undefined =>
  CATALOGO_EQUIPO.find((p) => p.id === id);

export interface ArticuloTienda {
  id: string;
  nombre: string;
  precio: number;
  descripcion: string;
  tipo: 'objeto' | 'equipo';
}

export const OBJETOS_TIENDA: ArticuloTienda[] = [
  { id: 'pocion', nombre: 'Poción', precio: 25, descripcion: 'Restaura 40 PV en combate.', tipo: 'objeto' },
  { id: 'tonico-cordura', nombre: 'Tónico de cordura', precio: 30, descripcion: 'Restaura 35 de cordura y cura la locura.', tipo: 'objeto' },
];

/** Dinero que suelta cada anomalía de prueba al eliminarla/contenerla. */
export const DINERO_POR_ENEMIGO: Record<string, number> = {
  archivero: 18,
  'sello-viviente': 14,
};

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

export interface Partida {
  version: number;
  grupo: PersonajeGuardado[];
  dinero: number;
  inventario: ObjetoInventario[];
  /** Ids de piezas de equipo compradas (las iniciales van incluidas). */
  equipoPoseido: string[];
  claves: string[];
  combatesGanados: number;
}

interface Crecimiento {
  pvMax: number; pmMax: number; corduraMax: number;
  fuerza: number; defensa: number; agilidad: number;
  inteligencia: number; carisma: number;
}

/** Crecimiento por nivel: Fluxor equilibrado, Pristel sanadora, Crawly mago. */
const CRECIMIENTO: Record<string, Crecimiento> = {
  fluxor: { pvMax: 9, pmMax: 2, corduraMax: 3, fuerza: 1.6, defensa: 1.1, agilidad: 1.2, inteligencia: 1.1, carisma: 1 },
  pristel: { pvMax: 7, pmMax: 3.5, corduraMax: 4, fuerza: 0.8, defensa: 0.9, agilidad: 1, inteligencia: 1.7, carisma: 1.3 },
  crawly: { pvMax: 6.5, pmMax: 4, corduraMax: 3.5, fuerza: 0.7, defensa: 0.8, agilidad: 0.9, inteligencia: 2, carisma: 0.7 },
};

export interface Estadisticas {
  pvMax: number; pmMax: number; corduraMax: number;
  fuerza: number; defensa: number; agilidad: number;
  inteligencia: number; carisma: number;
}

/** Estadísticas derivadas: base nivel 1 + crecimiento + bonos de equipo. */
export function estadisticasDe(personaje: PersonajeGuardado): Estadisticas {
  const base = grupoInicial().find((c) => c.id === personaje.id)!;
  const crece = CRECIMIENTO[personaje.id];
  const extra = personaje.nivel - 1;
  const stats: Estadisticas = {
    pvMax: base.pvMax + crece.pvMax * extra,
    pmMax: base.pmMax + crece.pmMax * extra,
    corduraMax: base.corduraMax + crece.corduraMax * extra,
    fuerza: base.fuerza + crece.fuerza * extra,
    defensa: base.defensa + crece.defensa * extra,
    agilidad: base.agilidad + crece.agilidad * extra,
    inteligencia: base.inteligencia + crece.inteligencia * extra,
    carisma: base.carisma + crece.carisma * extra,
  };
  for (const ranura of ['arma', 'proteccion', 'sello'] as RanuraEquipo[]) {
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
export function factorExperiencia(nivelGrupo: number, nivelZona: number = NIVEL_ZONA_CAP1): number {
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
  base: Combatiente[] = enemigosPrueba(),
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
  nivelZona: number = NIVEL_ZONA_CAP1,
): number {
  return Math.max(1, Math.round(experienciaBase * factorExperiencia(nivelGrupo, nivelZona)));
}

export function partidaNueva(): Partida {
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
    version: VERSION_GUARDADO,
    grupo,
    dinero: 60,
    inventario: [
      { id: 'pocion', nombre: 'Poción', cantidad: 3 },
      { id: 'tonico-cordura', nombre: 'Tónico de cordura', cantidad: 2 },
    ],
    equipoPoseido: grupo.flatMap((p) => Object.values(p.equipo)),
    claves: [],
    combatesGanados: 0,
  };
}

/** Combatientes del grupo con nivel, equipo y estado actual de la partida. */
export function combatientesDesdePartida(partida: Partida): Combatiente[] {
  const base = grupoInicial();
  return partida.grupo.map((p) => {
    const plantilla = base.find((c) => c.id === p.id)!;
    const stats = estadisticasDe(p);
    return {
      ...plantilla,
      ...stats,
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
  /** Botín narrativo/objetos de la victoria; vacío en huida/derrota. */
  botin: string[];
  /** Detalle por personaje para la pantalla de resultados estilo FF. */
  detalleGrupo: DetallePersonajeResultado[];
}

const clonarPartida = (p: Partida): Partida => JSON.parse(JSON.stringify(p)) as Partida;

/**
 * Aplica el fin de un combate a la partida: PV/PM/cordura e inventario
 * persisten tal cual quedaron; victoria suma experiencia ajustada y
 * dinero, con subidas de nivel; huida no da nada; derrota despierta en
 * la posada al 50% y pierde el 10% del dinero (penalización suave).
 */
export function aplicarResultadoCombate(
  partidaPrevia: Partida,
  estado: EstadoMotor,
  nivelZona: number = NIVEL_ZONA_CAP1,
): ResultadoAplicado {
  const partida = clonarPartida(partidaPrevia);
  const mensajes: string[] = [];
  const subidas: ResultadoAplicado['subidas'] = [];
  let experienciaRecibida = 0;
  let dineroRecibido = 0;
  let dineroPerdido = 0;
  const botin: string[] = [];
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

  if (estado.resultado === 'eliminado' || estado.resultado === 'contenido') {
    const nivelGrupo = nivelMedioGrupo(partidaPrevia);
    experienciaRecibida = experienciaAjustada(estado.experienciaGanada, nivelGrupo, nivelZona);
    const factor = factorEscaladoEnemigo(nivelGrupo);
    dineroRecibido = Math.round(
      estado.enemigos.reduce((s, e) => s + (DINERO_POR_ENEMIGO[e.id] ?? 10), 0)
        * (1 + 0.5 * (factor - 1)),
    );
    partida.dinero += dineroRecibido;
    partida.combatesGanados += 1;
    botin.push(estado.resultado === 'contenido'
      ? 'Expediente sellado y firmado (información para el Archivo)'
      : 'Papel mojado de las anomalías (y una sanción del Archivo)');
    mensajes.push(
      `Experiencia: +${experienciaRecibida} para cada uno`
      + (factorExperiencia(nivelGrupo, nivelZona) < 1
        ? ' (ajustada: el grupo supera el nivel de la zona).'
        : '.'),
    );
    mensajes.push(`Dinero del Archivo: +${dineroRecibido} monedas. Total: ${partida.dinero}.`);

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
        const nombre = grupoInicial().find((c) => c.id === guardado.id)?.nombre ?? guardado.id;
        subidas.push({ id: guardado.id, nombre, nivel: nivelNuevo });
        mensajes.push(
          `¡${nombre} sube al nivel ${nivelNuevo}! PV ${statsDespues.pvMax}, PM ${statsDespues.pmMax}, `
          + `cordura ${statsDespues.corduraMax}, fuerza ${statsDespues.fuerza}, defensa ${statsDespues.defensa}.`,
        );
      }
    }
  } else if (estado.resultado === 'derrota') {
    const perdido = Math.floor(partida.dinero * 0.1);
    dineroPerdido = perdido;
    partida.dinero -= perdido;
    for (const guardado of partida.grupo) {
      const stats = estadisticasDe(guardado);
      guardado.pv = Math.ceil(stats.pvMax / 2);
      guardado.pm = Math.ceil(stats.pmMax / 2);
      guardado.cordura = Math.ceil(stats.corduraMax / 2);
    }
    mensajes.push(
      `Despertáis en la posada de Brumalta, a media recuperación. `
      + `La posadera cobra ${perdido} monedas por las molestias.`,
    );
  } else if (estado.resultado === 'huida') {
    mensajes.push('Sin experiencia ni dinero: huir también es una decisión.');
  }

  const detalleGrupo: DetallePersonajeResultado[] = partida.grupo.map((guardado) => {
    const antes = antesPorId.get(guardado.id)!;
    const enCombate = estado.grupo.find((c) => c.id === guardado.id);
    const cayo = (enCombate?.pv ?? guardado.pv) <= 0
      && (estado.resultado === 'eliminado' || estado.resultado === 'contenido');
    return {
      id: guardado.id,
      nombre: grupoInicial().find((c) => c.id === guardado.id)?.nombre ?? guardado.id,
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

  return {
    partida, mensajes, subidas, experienciaRecibida, dineroRecibido,
    dineroPerdido, botin, detalleGrupo,
  };
}

/** Comprar un objeto consumible. Devuelve partida nueva o error legible. */
export function comprarObjeto(partidaPrevia: Partida, objetoId: string): { partida: Partida; mensaje: string } {
  const articulo = OBJETOS_TIENDA.find((a) => a.id === objetoId);
  if (!articulo) return { partida: partidaPrevia, mensaje: 'Eso no está en el catálogo.' };
  if (partidaPrevia.dinero < articulo.precio) {
    return { partida: partidaPrevia, mensaje: `No alcanza: ${articulo.nombre} cuesta ${articulo.precio} y tenéis ${partidaPrevia.dinero}.` };
  }
  const partida = clonarPartida(partidaPrevia);
  partida.dinero -= articulo.precio;
  const existente = partida.inventario.find((o) => o.id === objetoId);
  if (existente) existente.cantidad += 1;
  else partida.inventario.push({ id: objetoId, nombre: articulo.nombre, cantidad: 1 });
  return { partida, mensaje: `Compra: ${articulo.nombre}, ${articulo.precio} monedas. Quedan ${partida.dinero}.` };
}

/** Comprar y equipar al momento una mejora de equipo. */
export function comprarEquipo(partidaPrevia: Partida, piezaId: string): { partida: Partida; mensaje: string } {
  const piezaEquipo = piezaPorId(piezaId);
  if (!piezaEquipo) return { partida: partidaPrevia, mensaje: 'Esa pieza no existe en el expediente.' };
  if (partidaPrevia.equipoPoseido.includes(piezaId)) {
    return { partida: partidaPrevia, mensaje: `${piezaEquipo.nombre} ya es vuestra.` };
  }
  if (partidaPrevia.dinero < piezaEquipo.precio) {
    return { partida: partidaPrevia, mensaje: `No alcanza: ${piezaEquipo.nombre} cuesta ${piezaEquipo.precio} y tenéis ${partidaPrevia.dinero}.` };
  }
  const partida = clonarPartida(partidaPrevia);
  partida.dinero -= piezaEquipo.precio;
  partida.equipoPoseido.push(piezaId);
  const personaje = partida.grupo.find((p) => p.id === piezaEquipo.personajeId)!;
  const statsAntes = estadisticasDe(personaje);
  personaje.equipo[piezaEquipo.ranura] = piezaId;
  const statsDespues = estadisticasDe(personaje);
  personaje.pv = Math.min(statsDespues.pvMax, personaje.pv + Math.max(0, statsDespues.pvMax - statsAntes.pvMax));
  personaje.pm = Math.min(statsDespues.pmMax, personaje.pm + Math.max(0, statsDespues.pmMax - statsAntes.pmMax));
  personaje.cordura = Math.min(
    statsDespues.corduraMax,
    personaje.cordura + Math.max(0, statsDespues.corduraMax - statsAntes.corduraMax),
  );
  const nombre = grupoInicial().find((c) => c.id === personaje.id)?.nombre ?? personaje.id;
  return {
    partida,
    mensaje: `${nombre} se equipa ${piezaEquipo.nombre} (${piezaEquipo.descripcion}) por ${piezaEquipo.precio}. Quedan ${partida.dinero} monedas.`,
  };
}

/** Descansar en la posada: restaura PV/PM/cordura por PRECIO_POSADA. */
export function descansarEnPosada(partidaPrevia: Partida): { partida: Partida; mensaje: string } {
  const necesita = partidaPrevia.grupo.some((p) => {
    const s = estadisticasDe(p);
    return p.pv < s.pvMax || p.pm < s.pmMax || p.cordura < s.corduraMax;
  });
  if (!necesita) return { partida: partidaPrevia, mensaje: 'El grupo está entero. La posadera no cobra por mirar.' };
  if (partidaPrevia.dinero < PRECIO_POSADA) {
    return { partida: partidaPrevia, mensaje: `La posada cuesta ${PRECIO_POSADA} y tenéis ${partidaPrevia.dinero}. A seguir con lo puesto.` };
  }
  const partida = clonarPartida(partidaPrevia);
  partida.dinero -= PRECIO_POSADA;
  for (const guardado of partida.grupo) {
    const stats = estadisticasDe(guardado);
    guardado.pv = stats.pvMax;
    guardado.pm = stats.pmMax;
    guardado.cordura = stats.corduraMax;
  }
  return {
    partida,
    mensaje: `Noche en la posada por ${PRECIO_POSADA} monedas. PV, PM y cordura restaurados. Quedan ${partida.dinero}.`,
  };
}

/** Registrar una clave del Protocolo encontrada explorando. */
export function registrarClave(partidaPrevia: Partida, claveId: string): Partida {
  if (partidaPrevia.claves.includes(claveId)) return partidaPrevia;
  const partida = clonarPartida(partidaPrevia);
  partida.claves.push(claveId);
  return partida;
}

// ---------- Guardado ----------

export interface Almacen {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

export function serializarPartida(partida: Partida): string {
  return JSON.stringify(partida);
}

/**
 * Lee una partida guardada con validación y migración por versión.
 * Si el guardado es ilegible o de una versión futura, devuelve null y
 * el juego empieza partida nueva sin romperse.
 */
export function deserializarPartida(texto: string | null): Partida | null {
  if (!texto) return null;
  try {
    const datos = JSON.parse(texto) as Partial<Partida>;
    if (typeof datos.version !== 'number' || datos.version > VERSION_GUARDADO) return null;
    // Migraciones futuras: transformar datos de versiones anteriores aquí.
    const base = partidaNueva();
    if (!Array.isArray(datos.grupo) || datos.grupo.length !== base.grupo.length) return null;
    for (const guardado of datos.grupo) {
      const conocido = base.grupo.find((p) => p.id === guardado.id);
      if (!conocido) return null;
      if (![guardado.nivel, guardado.experiencia, guardado.pv, guardado.pm, guardado.cordura]
        .every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
      for (const ranura of ['arma', 'proteccion', 'sello'] as RanuraEquipo[]) {
        if (!piezaPorId(guardado.equipo?.[ranura] ?? '')) {
          guardado.equipo = { ...conocido.equipo };
          break;
        }
      }
      guardado.nivel = Math.max(1, Math.floor(guardado.nivel));
      guardado.experiencia = Math.max(0, guardado.experiencia);
      const stats = estadisticasDe(guardado);
      guardado.pv = Math.min(Math.max(0, guardado.pv), stats.pvMax);
      guardado.pm = Math.min(Math.max(0, guardado.pm), stats.pmMax);
      guardado.cordura = Math.min(Math.max(0, guardado.cordura), stats.corduraMax);
    }
    return {
      version: VERSION_GUARDADO,
      grupo: datos.grupo,
      dinero: typeof datos.dinero === 'number' ? Math.max(0, Math.floor(datos.dinero)) : base.dinero,
      inventario: Array.isArray(datos.inventario) && datos.inventario.length
        ? datos.inventario.filter((o) => typeof o?.cantidad === 'number')
        : base.inventario,
      equipoPoseido: Array.isArray(datos.equipoPoseido)
        ? datos.equipoPoseido.filter((id) => piezaPorId(id))
        : base.equipoPoseido,
      claves: Array.isArray(datos.claves) ? datos.claves.filter((c) => typeof c === 'string') : [],
      combatesGanados: typeof datos.combatesGanados === 'number' ? datos.combatesGanados : 0,
    };
  } catch {
    return null;
  }
}

export function cargarPartida(almacen: Almacen): Partida {
  try {
    return deserializarPartida(almacen.getItem(CLAVE_GUARDADO)) ?? partidaNueva();
  } catch {
    return partidaNueva();
  }
}

export function guardarPartida(almacen: Almacen, partida: Partida): void {
  try {
    almacen.setItem(CLAVE_GUARDADO, serializarPartida(partida));
  } catch {
    // Sin almacenamiento (modo privado, etc.) el juego sigue en memoria.
  }
}

export function borrarPartida(almacen: Almacen): Partida {
  try {
    almacen.removeItem(CLAVE_GUARDADO);
  } catch {
    // Igual que guardar: si no se puede, se sigue con partida nueva.
  }
  return partidaNueva();
}

/** Almacén real del navegador, con red de seguridad para entornos sin él. */
export function almacenLocal(): Almacen {
  try {
    return window.localStorage;
  } catch {
    const memoria = new Map<string, string>();
    return {
      getItem: (c) => memoria.get(c) ?? null,
      setItem: (c, v) => { memoria.set(c, v); },
      removeItem: (c) => { memoria.delete(c); },
    };
  }
}
