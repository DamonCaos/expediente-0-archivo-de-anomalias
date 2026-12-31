import type { Combatiente, Elemento, Estadisticas, Estado } from '../combate/tipos';

export type RanuraEquipo = 'arma' | 'proteccion' | 'sello';
export const RANURAS: Record<RanuraEquipo, string> = { arma: 'Arma', proteccion: 'Protección', sello: 'Sello' };

export interface PiezaEquipo {
  id: string;
  nombre: string;
  personajeId: string;
  ranura: RanuraEquipo;
  precio: number;
  bonos: Partial<Estadisticas>;
  /** Solo armas: de qué son sus golpes físicos. */
  elemento?: Elemento;
  /** Por cuánto multiplica el daño que hace con cada elemento. */
  refuerza?: Partial<Record<Elemento, number>>;
  /** Por cuánto multiplica el que recibe. */
  afinidad?: Partial<Record<Elemento, number>>;
  /** Estados que no le hacen nada. */
  inmune?: Estado[];
  /** La puede llevar cualquiera del grupo, no solo su dueño. Hay una: si pasa a otro, el anterior se queda sin ella. */
  compartida?: true;
  descripcion: string;
}

const pieza = (p: PiezaEquipo): PiezaEquipo => p;

/**
 * Por ranura y personaje, la pieza inicial (precio 0, ya puesta) y dos
 * mejoras entre las que elegir: ninguna debe ser mejor que la otra en
 * todo (hay un test que lo vigila). Se cambian gratis en Grupo › Equipo.
 *
 * Todas son de alguien menos el Sello de testigo, que pasa de mano en mano:
 * es la prueba, provisional, de cómo se comparte una pieza.
 */
export const CATALOGO_EQUIPO: PiezaEquipo[] = [
  pieza({ id: 'fluxor-arma-0', nombre: 'Pistola de servicio', personajeId: 'fluxor', ranura: 'arma', precio: 0, bonos: {}, elemento: 'plomo', descripcion: 'La reglamentaria. Huele a pólvora y a formulario.' }),
  pieza({ id: 'fluxor-arma-1', nombre: 'Pistola mejorada', personajeId: 'fluxor', ranura: 'arma', precio: 140, bonos: { fuerza: 3 }, elemento: 'plomo', descripcion: '+3 fuerza.' }),
  pieza({ id: 'fluxor-arma-2', nombre: 'Revólver lacrado', personajeId: 'fluxor', ranura: 'arma', precio: 140, bonos: { fuerza: 1 }, elemento: 'lacre', descripcion: 'Atacar y Golpe certero, de lacre. +1 fuerza.' }),
  pieza({ id: 'fluxor-proteccion-0', nombre: 'Abrigo de investigador', personajeId: 'fluxor', ranura: 'proteccion', precio: 0, bonos: {}, descripcion: 'Bolsillos para expedientes, no para balas.' }),
  pieza({ id: 'fluxor-proteccion-1', nombre: 'Abrigo reforzado', personajeId: 'fluxor', ranura: 'proteccion', precio: 120, bonos: { defensa: 3, pvMax: 10 }, descripcion: '+3 defensa, +10 PV.' }),
  pieza({ id: 'fluxor-proteccion-2', nombre: 'Gabardina ligera', personajeId: 'fluxor', ranura: 'proteccion', precio: 120, bonos: { agilidad: 4, defensa: 1 }, descripcion: '+4 agilidad, +1 defensa.' }),
  pieza({ id: 'fluxor-sello-0', nombre: 'Sello de investigador', personajeId: 'fluxor', ranura: 'sello', precio: 0, bonos: {}, descripcion: 'Firma y rúbrica. A veces basta.' }),
  pieza({ id: 'fluxor-sello-1', nombre: 'Sello de investigador mayor', personajeId: 'fluxor', ranura: 'sello', precio: 110, bonos: { carisma: 6, corduraMax: 8 }, descripcion: '+6 carisma (regatea), +8 cordura.' }),
  pieza({ id: 'fluxor-sello-2', nombre: 'Sello de testigo', personajeId: 'fluxor', ranura: 'sello', precio: 110, bonos: { fuerza: 1 }, inmune: ['ceguera'], compartida: true, descripcion: 'Nada ciega a quien lo lleva, sea quien sea. +1 fuerza.' }),
  pieza({ id: 'pristel-arma-0', nombre: 'Maletín médico', personajeId: 'pristel', ranura: 'arma', precio: 0, bonos: {}, descripcion: 'Vendas, tinta y paciencia.' }),
  pieza({ id: 'pristel-arma-1', nombre: 'Bisturí de campo', personajeId: 'pristel', ranura: 'arma', precio: 130, bonos: { fuerza: 2, inteligencia: 2 }, descripcion: '+2 fuerza, +2 inteligencia.' }),
  pieza({ id: 'pristel-arma-2', nombre: 'Maletín de guardia', personajeId: 'pristel', ranura: 'arma', precio: 130, bonos: { pmMax: 16 }, descripcion: '+16 PM.' }),
  pieza({ id: 'pristel-proteccion-0', nombre: 'Bata de consulta', personajeId: 'pristel', ranura: 'proteccion', precio: 0, bonos: {}, descripcion: 'Impecable, incluso en el archivo inundado.' }),
  pieza({ id: 'pristel-proteccion-1', nombre: 'Bata acolchada', personajeId: 'pristel', ranura: 'proteccion', precio: 120, bonos: { defensa: 3, pvMax: 8 }, descripcion: '+3 defensa, +8 PV.' }),
  pieza({ id: 'pristel-proteccion-2', nombre: 'Bata de goma', personajeId: 'pristel', ranura: 'proteccion', precio: 120, bonos: { pvMax: 4 }, afinidad: { lacre: 0.5, tinta: 0.5 }, descripcion: 'Resiste el lacre y la tinta. +4 PV.' }),
  pieza({ id: 'pristel-sello-0', nombre: 'Sello de consulta', personajeId: 'pristel', ranura: 'sello', precio: 0, bonos: {}, descripcion: '«Respire. Cuente hasta diez.»' }),
  pieza({ id: 'pristel-sello-1', nombre: 'Sello de calma', personajeId: 'pristel', ranura: 'sello', precio: 110, bonos: { inteligencia: 3, corduraMax: 12 }, descripcion: '+3 inteligencia, +12 cordura.' }),
  pieza({ id: 'pristel-sello-2', nombre: 'Sello de voz firme', personajeId: 'pristel', ranura: 'sello', precio: 110, bonos: { corduraMax: 6 }, inmune: ['mudez'], descripcion: 'Nada le quita la voz. +6 cordura.' }),
  pieza({ id: 'crawly-arma-0', nombre: 'Athame gastado', personajeId: 'crawly', ranura: 'arma', precio: 0, bonos: {}, descripcion: 'Más años que los propios expedientes, como su dueño.' }),
  pieza({ id: 'crawly-arma-1', nombre: 'Athame umbrío', personajeId: 'crawly', ranura: 'arma', precio: 150, bonos: { inteligencia: 4 }, descripcion: '+4 inteligencia.' }),
  pieza({ id: 'crawly-arma-2', nombre: 'Athame de brasas', personajeId: 'crawly', ranura: 'arma', precio: 150, bonos: {}, refuerza: { fuego: 1.6 }, descripcion: 'Su fuego hace un 60 % más de daño.' }),
  pieza({ id: 'crawly-proteccion-0', nombre: 'Manto raído', personajeId: 'crawly', ranura: 'proteccion', precio: 0, bonos: {}, descripcion: 'Huele a umbra y a tabaco de otra época.' }),
  pieza({ id: 'crawly-proteccion-1', nombre: 'Manto funerario', personajeId: 'crawly', ranura: 'proteccion', precio: 120, bonos: { defensa: 2, pmMax: 10 }, descripcion: '+2 defensa, +10 PM.' }),
  pieza({ id: 'crawly-proteccion-2', nombre: 'Manto de ceniza', personajeId: 'crawly', ranura: 'proteccion', precio: 120, bonos: { defensa: 4, pvMax: 12 }, descripcion: '+4 defensa, +12 PV.' }),
  pieza({ id: 'crawly-sello-0', nombre: 'Sello ocultista', personajeId: 'crawly', ranura: 'sello', precio: 0, bonos: {}, descripcion: 'El Archivo finge no haberlo visto.' }),
  pieza({ id: 'crawly-sello-1', nombre: 'Sello nigromántico', personajeId: 'crawly', ranura: 'sello', precio: 130, bonos: { inteligencia: 3, pmMax: 10 }, descripcion: '+3 inteligencia, +10 PM.' }),
  pieza({ id: 'crawly-sello-2', nombre: 'Sello de sangre', personajeId: 'crawly', ranura: 'sello', precio: 130, bonos: { inteligencia: 6, corduraMax: -15 }, descripcion: '+6 inteligencia, −15 cordura.' }),
];

export const piezaPorId = (id: string): PiezaEquipo | undefined =>
  CATALOGO_EQUIPO.find((p) => p.id === id);

/** ¿La puede llevar esa persona? La suya, o una de las que se comparten. */
export const puedeLlevar = (piezaId: string, personajeId: string): boolean => {
  const p = piezaPorId(piezaId);
  return p !== undefined && (p.personajeId === personajeId || p.compartida === true);
};

/** Lo que cada cual llevaba el primer día: siempre es suyo y nunca se pierde. */
export const piezaInicial = (personajeId: string, ranura: RanuraEquipo): string =>
  CATALOGO_EQUIPO.find((p) => p.personajeId === personajeId && p.ranura === ranura && p.precio === 0)!.id;

/** Lo que el equipo puesto cambia en combate, además de las estadísticas. */
export function efectosDeEquipo(
  puesto: Record<RanuraEquipo, string>,
): Pick<Combatiente, 'arma' | 'refuerza' | 'afinidad' | 'inmune'> {
  const piezas = Object.values(puesto).map(piezaPorId).filter((p) => p !== undefined);
  return {
    arma: piezaPorId(puesto.arma)?.elemento,
    refuerza: Object.assign({}, ...piezas.map((p) => p.refuerza)),
    afinidad: Object.assign({}, ...piezas.map((p) => p.afinidad)),
    inmune: piezas.flatMap((p) => p.inmune ?? []),
  };
}
