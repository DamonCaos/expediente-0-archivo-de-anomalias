/**
 * Dónde vive la partida entre escenas y cómo se guarda. Hay una sola por
 * sesión: las escenas leen y escriben aquí, nunca directamente en el
 * navegador, así que lo último que ha pasado manda aunque no se pueda
 * escribir en disco. Puro, sin Phaser, con tests.
 */
import { BRUMALTA_AL_LLEGAR, estadisticasDe, partidaNueva, type Partida, type PersonajeGuardado } from './progreso';
import { ESPECIES } from '../datos/anomalias';
import { casillasDe } from '../datos/decorado';
import { ELEMENTOS } from '../datos/elementos';
import { RANURAS, piezaInicial, piezaPorId, puedeLlevar, type RanuraEquipo } from '../datos/equipo';
import { ENCUENTROS } from '../datos/encuentros';
import { MAPAS, esSolidoEn } from '../datos/mapas';
import { OBJETOS } from '../datos/objetos';
import { pistaPorId } from '../datos/caso';
import { personajePorId } from '../datos/personajes';
import { ORDEN_ZONAS, ZONAS } from '../datos/zonas';
import { FASES, yaEn, type Caso, type Desenlace, type Fase } from '../historia/tipos';
import { aguaBaja } from '../historia/agua';
import { piezasDe } from '../historia/cosas-ciudad';
import type { IdZona } from '../mapa/tipos';
import { leerCuenta } from '../mapa/tumores';

/** 2: Brumalta entera, con fase, mapa, pistas y desenlace. 3: varias zonas, en tres partes. */
export const VERSION_GUARDADO = 3;
export const CLAVE_GUARDADO = 'expediente-0-partida';
/** Aquí se aparta lo que no se sabe leer, antes de escribir encima. */
export const CLAVE_APARTADA = 'expediente-0-partida-apartada';

export interface Almacen {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

export const TEXTO_BORRAR = 'Se pierden niveles, equipo, dinero, pistas y expedientes. No hay expediente de respaldo.';

/** Por qué no se puede abrir lo que hay guardado. */
export type Problema = 'ilegible' | 'futura';
type Lectura = { partida: Partida } | { problema: Problema };

/**
 * En disco, por partes: `compartido` va con el grupo de zona en zona; `zona`
 * es la que se está jugando, y `casos`, cómo quedó cada una de las anteriores.
 * Lo que empieza una zona nueva no puede tocar lo de otra.
 */
export function serializarPartida(partida: Partida): string {
  const {
    version, casos, zona, fase, mapa, posicion, pistas, resueltos, encuentros, marcas, desenlace, responsable, ...compartido
  } = partida;
  return JSON.stringify({
    version, compartido,
    zona: { id: zona, fase, mapa, posicion, pistas, resueltos, encuentros, marcas, desenlace, responsable },
    casos,
  });
}

type Crudo = Omit<Partial<Partida>, 'zona'> & { zona?: unknown };
const esObjeto = (o: unknown): o is Record<string, unknown> => typeof o === 'object' && o !== null && !Array.isArray(o);

/** Las tres partes, otra vez en un solo nivel. Lo que falte o no sea lo que toca, se lee como si no estuviera. */
function aplanar({ version, compartido, zona, casos }: Record<string, unknown>): Crudo {
  const { id, ...resto } = esObjeto(zona) ? zona : {};
  return { ...(esObjeto(compartido) ? compartido : {}), ...resto, version: version as number, zona: id, casos: casos as Partida['casos'] };
}

const esNumero = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
/** Más no hay en ninguna partida de verdad, y con un número absurdo la cuenta del nivel no acababa. */
const TOPE = 999_999;
/** Un entero entre cero y el tope; lo que no sea un número, `si`. */
const entero = (n: unknown, si = 0): number => (esNumero(n) ? Math.min(TOPE, Math.max(0, Math.floor(n))) : si);
/** Con `in` colaban «constructor» y compañía, que tienen todos los objetos. */
const existeEn = (id: unknown, catalogo: object): boolean => typeof id === 'string' && Object.keys(catalogo).includes(id);
const textos = (lista: unknown): string[] =>
  (Array.isArray(lista) ? [...new Set(lista.filter((t): t is string => typeof t === 'string'))] : []);

/**
 * Lo de versiones anteriores, puesto al día. La 1 es de antes de la
 * investigación: ya se estaba en Brumalta. La 2 solo sabía de Brumalta: todo lo
 * suyo es esta zona, también su final, que se sigue pudiendo leer.
 */
function migrar(crudo: Record<string, unknown>): Crudo {
  if (crudo.version === VERSION_GUARDADO) return aplanar(crudo);
  const datos = crudo as Crudo;
  return {
    ...datos, ...(datos.version === 1 ? BRUMALTA_AL_LLEGAR : {}),
    zona: 'brumalta', casos: {}, responsable: null,
    avisos: textos(datos.marcas).filter((m) => m === 'invocado'),
    marcas: textos(datos.version === 1 ? [] : datos.marcas).filter((m) => m !== 'invocado'),
  };
}

const leerDesenlace = (d: unknown): Desenlace | null => (d === 'contencion' || d === 'eliminacion' ? d : null);

/** Cómo quedó una zona anterior. Si no consta, lo dice el expediente de su jefe: lo hay si se contuvo. */
function leerCaso(zona: IdZona, guardado: unknown, expedientes: Partida['expedientes']): Caso {
  const caso = esObjeto(guardado) ? guardado : {};
  return {
    desenlace: leerDesenlace(caso.desenlace) ?? (expedientes[ZONAS[zona].jefe] ? 'contencion' : 'eliminacion'),
    pistas: textos(caso.pistas).filter(pistaPorId), resueltos: textos(caso.resueltos).filter((id) => ENCUENTROS[id]?.unico),
    marcas: textos(caso.marcas),
  };
}

/** `puestas` son las piezas que ya lleva alguien: de cada una hay una sola. */
function leerPersonaje(guardado: PersonajeGuardado, puestas: Set<string>): PersonajeGuardado | null {
  const { id, nivel, experiencia, pv, pm, cordura } = guardado;
  if (![nivel, experiencia, pv, pm, cordura].every(esNumero)) return null;
  // Cada ranura por su cuenta: si lo de una no vale (de otra ranura, de quien
  // no puede llevarla o repetida), esa vuelve a lo inicial y las demás se quedan.
  const equipo = Object.fromEntries((Object.keys(RANURAS) as RanuraEquipo[]).map((ranura) => {
    const puesta = guardado.equipo?.[ranura] ?? '';
    const vale = piezaPorId(puesta)?.ranura === ranura && puedeLlevar(puesta, id) && !puestas.has(puesta);
    puestas.add(vale ? puesta : '');
    return [ranura, vale ? puesta : piezaInicial(id, ranura)];
  })) as Record<RanuraEquipo, string>;
  const leido: PersonajeGuardado = {
    id, nivel: Math.max(1, entero(nivel)), experiencia: entero(experiencia), pv, pm, cordura, equipo,
  };
  const s = estadisticasDe(leido);
  const entre = (n: number, max: number) => Math.min(entero(n), max);
  return { ...leido, pv: entre(pv, s.pvMax), pm: entre(pm, s.pmMax), cordura: entre(cordura, s.corduraMax) };
}

/** Dónde estaba el grupo; si ahí ya no se puede estar, en la entrada del mapa. */
function leerLugar(datos: Crudo, zona: IdZona, fase: Fase, marcas: string[]): Pick<Partida, 'mapa' | 'posicion'> {
  const { tren, calle, libres, dentro } = ZONAS[zona];
  const enTren = fase === 'llegada' || fase === 'salida' || fase === 'cerrada';
  const sitios = enTren ? [tren] : [calle, ...libres, ...(fase === 'archivo' ? dentro : [])];
  const cabe = sitios.includes(datos.mapa!);
  const mapa = cabe ? datos.mapa! : sitios[0];
  const p = datos.posicion;
  const pisable = cabe && p && Number.isInteger(p.tileX) && Number.isInteger(p.tileY)
    && !esSolidoEn(MAPAS[mapa], p.tileX, p.tileY, aguaBaja({ marcas }))
    // Ni donde la historia ha puesto algo desde que se guardó.
    && !piezasDe({ mapa, marcas, desenlace: datos.desenlace ?? null }).some((z) => casillasDe(z).some(([x, y]) => x === p.tileX && y === p.tileY));
  return { mapa, posicion: pisable ? { tileX: p.tileX, tileY: p.tileY } : { ...MAPAS[mapa].entrada } };
}

/** La bolsa, objeto a objeto: los de siempre, cada uno una vez y con lo que quede de él. */
function leerInventario(guardado: unknown, base: Partida['inventario']): Partida['inventario'] {
  if (!Array.isArray(guardado)) return base;
  return OBJETOS.map(({ id, nombre }) => ({ id, nombre, cantidad: entero(guardado.find((o) => o?.id === id)?.cantidad) }));
}

/** Lee una partida guardada, la pone al día y descarta lo que no exista. */
export function leerPartida(texto: string): Lectura {
  const ilegible: Lectura = { problema: 'ilegible' };
  try {
    const crudo = JSON.parse(texto) as unknown;
    if (!esObjeto(crudo) || !esNumero(crudo.version) || crudo.version < 1) return ilegible;
    if (crudo.version > VERSION_GUARDADO) return { problema: 'futura' };
    const datos = migrar(crudo);
    const base = partidaNueva();
    // Exactamente un Fluxor, una Pristel y un Crawly, y en ese orden.
    if (!Array.isArray(datos.grupo) || datos.grupo.length !== base.grupo.length) return ilegible;
    const puestas = new Set<string>();
    const grupo = base.grupo.map((conocido) => {
      const suyo = datos.grupo!.find((p) => p?.id === conocido.id);
      return suyo ? leerPersonaje(suyo, puestas) : null;
    });
    if (grupo.some((p) => !p)) return ilegible;

    const zona = existeEn(datos.zona, ZONAS) ? datos.zona as IdZona : 'brumalta';
    const desenlace = leerDesenlace(datos.desenlace);
    let fase: Fase = FASES.includes(datos.fase as Fase) ? datos.fase as Fase : 'investigacion';
    // Sin desenlace no se puede haber terminado, ni al revés.
    if (!desenlace && yaEn({ fase }, 'resuelta')) fase = 'archivo';
    if (desenlace && !yaEn({ fase }, 'resuelta')) fase = 'resuelta';
    const marcas = textos(datos.marcas);
    const expedientes = Object.fromEntries(Object.entries(datos.expedientes ?? {})
      .filter(([id, n]) => existeEn(id, ESPECIES) && Number.isInteger(n) && n > 0));
    const casos = esObjeto(datos.casos) ? datos.casos : {};
    return {
      partida: {
        version: VERSION_GUARDADO,
        grupo: grupo as PersonajeGuardado[],
        dinero: entero(datos.dinero, base.dinero),
        inventario: leerInventario(datos.inventario, base.inventario),
        // Lo del primer día y lo que se lleva puesto es del grupo, lo diga la
        // lista o no: si no, al cambiarlo se perdía.
        equipoPoseido: [...new Set([
          ...base.equipoPoseido,
          ...textos(datos.equipoPoseido).filter(piezaPorId),
          ...grupo.flatMap((p) => Object.values(p!.equipo)),
        ])],
        claves: textos(datos.claves),
        combatesGanados: entero(datos.combatesGanados),
        // Las partidas de antes de los expedientes y de los elementos no los traen.
        expedientes,
        probados: Object.fromEntries(Object.entries(datos.probados ?? {})
          .filter(([id, lista]) => existeEn(id, ESPECIES) && Array.isArray(lista))
          .map(([id, lista]) => [id, lista.filter((e) => existeEn(e, ELEMENTOS))])),
        avisos: textos(datos.avisos),
        zona,
        // Las de antes de esta, todas: sin su final no se podría estar aquí.
        casos: Object.fromEntries(ORDEN_ZONAS.slice(0, ORDEN_ZONAS.indexOf(zona))
          .map((id) => [id, leerCaso(id, casos[id], expedientes)])),
        fase,
        ...leerLugar(datos, zona, fase, marcas),
        pistas: textos(datos.pistas).filter(pistaPorId),
        resueltos: textos(datos.resueltos).filter((id) => ENCUENTROS[id]?.unico),
        // Las de antes de los tumores no la traen: el tiempo jugado hace de semilla.
        encuentros: leerCuenta(datos.encuentros, entero(datos.segundos) + 1),
        marcas,
        desenlace,
        responsable: typeof datos.responsable === 'string' && personajePorId(datos.responsable) ? datos.responsable : null,
        segundos: esNumero(datos.segundos) ? Math.max(0, datos.segundos) : 0,
      },
    };
  } catch {
    return ilegible;
  }
}

/**
 * La partida de esta sesión. Se lee del navegador una vez, al empezar, y
 * desde entonces manda la de memoria; cada cambio se intenta escribir, y si
 * no se puede se sabe (`soloEnSesion`) y se vuelve a intentar al siguiente.
 */
export class Sesion {
  private actual: Partida | null = null;
  private leida = false;
  private existe = false;
  private escrita = true;
  private pegas: Problema | null = null;
  /** No se pudo mirar qué había: puede haber una partida que no hemos visto. */
  private aCiegas = false;
  /** Milisegundos jugados que aún no hacen un segundo. */
  private suelto = 0;
  /** Otra pestaña ha guardado después: aquí ya no se escribe. */
  private cedidaA = false;

  /** `abrir` da el almacén del navegador; puede fallar si está bloqueado. */
  constructor(private abrir: () => Almacen, private semilla = () => Math.floor(Math.random() * 2 ** 32)) {}

  private leer(): void {
    if (this.leida) return;
    this.leida = true;
    let texto: string | null = null;
    try {
      texto = this.abrir().getItem(CLAVE_GUARDADO);
    } catch {
      this.escrita = false;
      this.aCiegas = true;
    }
    if (texto === null) return;
    const lectura = leerPartida(texto);
    if ('partida' in lectura) {
      this.actual = lectura.partida;
      this.existe = true;
    } else this.pegas = lectura.problema;
  }

  get partida(): Partida {
    this.leer();
    return this.actual ??= partidaNueva(this.semilla());
  }

  /** ¿Hay algo que continuar? Basta con que se haya guardado una vez. */
  get hayPartida(): boolean {
    this.leer();
    return this.existe;
  }

  /** Lo guardado no se sabe leer: no se toca hasta que alguien decida empezar de cero. */
  get problema(): Problema | null {
    this.leer();
    return this.pegas;
  }

  /** Lo último no está en disco: al cerrar la página se perdería. */
  get soloEnSesion(): boolean {
    this.leer();
    return !this.escrita || this.pegas !== null;
  }

  /**
   * Otra pestaña del mismo navegador acaba de guardar, y lo último es lo suyo.
   * Esta deja de escribir para no pisarlo; al volver a ella hay que releer.
   */
  ceder(): void { this.cedidaA = true; }
  get cedida(): boolean { return this.cedidaA; }

  /** Suma tiempo jugado. Va en la partida, y llega a disco con el siguiente guardado. */
  sumarTiempo(milisegundos: number): void {
    this.suelto += milisegundos;
    const segundos = Math.floor(this.suelto / 1000);
    if (!segundos || !this.actual) return;
    this.suelto -= segundos * 1000;
    this.actual = { ...this.actual, segundos: this.actual.segundos + segundos };
  }

  guardar(partida: Partida): void {
    this.leer();
    this.actual = partida;
    this.existe = true;
    if (this.pegas || this.cedidaA) return;
    this.escrita = this.intentar((almacen) => {
      if (this.aCiegas) apartar(almacen);
      this.aCiegas = false;
      almacen.setItem(CLAVE_GUARDADO, serializarPartida(partida));
    });
  }

  /**
   * Partida nueva en lugar de la que hubiera. Lo que no se supo leer se
   * aparta antes; si ni eso se puede, se juega sin escribir encima.
   */
  empezarDeCero(): Partida {
    this.leer();
    if (this.pegas && this.intentar(apartar)) this.pegas = null;
    this.guardar(partidaNueva(this.semilla()));
    return this.partida;
  }

  private intentar(hacer: (almacen: Almacen) => void): boolean {
    try {
      hacer(this.abrir());
      return true;
    } catch {
      return false;
    }
  }
}

/** Copia aparte de lo que hay guardado, antes de escribir encima. */
function apartar(almacen: Almacen): void {
  const texto = almacen.getItem(CLAVE_GUARDADO);
  if (texto !== null) almacen.setItem(CLAVE_APARTADA, texto);
}

/** La de verdad. Sin `window` (tests) o con el acceso bloqueado, vive en memoria. */
export const sesion = new Sesion(() => window.localStorage);
