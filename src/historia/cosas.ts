/**
 * Qué hay en cada mapa según por dónde va la partida: vecinos, puertas,
 * papeles, compuertas y anomalías. Lógica pura: la escena pinta esta lista
 * y, al pulsar E, pregunta a historia.ts qué pasa.
 */
import {
  CLAVES, NPCS, POSADA, PUERTA_ARCHIVO, RELOJ, TAM_TILE, TIENDA, RADIO_INTERACCION,
} from '../datos/brumalta';
import { CIERRE, pistaPorId } from '../datos/caso';
import { ENCUENTROS } from '../datos/encuentros';
import { DESPUES } from '../datos/guion';
import { MAPAS, buscarLetra, esSolidoEn } from '../datos/mapas';
import type { Direccion8 } from '../mapa/direccion';
import type { Casilla, IdMapa } from '../mapa/tipos';
import type { Partida } from '../progreso/progreso';
import { LEVANTE_ABIERTA, PONIENTE_CERRADA, aguaBaja } from './agua';
import { yaEn } from './tipos';

export type TipoCosa = 'vecino' | 'nota' | 'mueble' | 'mecanismo' | 'puerta' | 'anomalia';

export interface Cosa extends Casilla {
  id: string;
  tipo: TipoCosa;
  nombre: string;
  /** Lo que ofrece el aviso: «Hablar», «Leer»… */
  verbo: string;
  /** Qué se pinta: de figuras.ts o REPARTO, un vecino; de ESPECIES, una anomalía; si no, un objeto de src/arte/objetos.ts. */
  dibujo?: string;
  rotulo?: string;
  /** Rutina de un vecino: hacia dónde mira, y lo que repite. */
  miradas?: Direccion8[];
  muletilla?: string;
  /** Id de src/datos/encuentros.ts. */
  encuentro?: string;
  /** Cierra el paso: hay que resolverlo para seguir. */
  bloquea?: true;
  /** Aquí queda algo por averiguar. */
  pendiente?: boolean;
}

const cosa = (
  id: string, tipo: TipoCosa, nombre: string, verbo: string, [tileX, tileY]: [number, number], resto: Partial<Cosa> = {},
): Cosa => ({ id, tipo, nombre, verbo, tileX, tileY, ...resto });

const enLetra = (mapa: IdMapa, letra: string, cual = 0): [number, number] => {
  const { tileX, tileY } = buscarLetra(MAPAS[mapa], letra)[cual];
  return [tileX, tileY];
};
const en = ({ tileX, tileY }: Casilla): [number, number] => [tileX, tileY];

/** Dónde se reaparece tras cada combate de dentro del Archivo: lejos de todo. */
export const VUELTAS: Record<string, { mapa: IdMapa; casilla: Casilla }> = {
  recepcion: { mapa: 'recepcion', casilla: { tileX: 14, tileY: 5 } },
  deposito: { mapa: 'deposito', casilla: { tileX: 12, tileY: 6 } },
  [CIERRE.jefe]: { mapa: 'antesala', casilla: { tileX: 8, tileY: 4 } },
};

const anomalia = (id: string, donde: [number, number]): Cosa =>
  cosa(id, 'anomalia', ENCUENTROS[id].nombre, 'Combatir', donde,
    { encuentro: id, bloquea: true, dibujo: ENCUENTROS[id].anomalias[0] });

const POR_MAPA: Record<IdMapa, (p: Partida) => Cosa[]> = {
  tren: (p) => {
    const puerta = cosa('puerta', 'puerta', 'Puerta del vagón', 'Abrir', enLetra('tren', 'D'));
    if (yaEn(p, 'salida')) {
      return [
        puerta,
        cosa('revisor', 'vecino', 'Revisor', 'Hablar', [20, 3], { dibujo: 'revisor' }),
        cosa('expediente', 'nota', 'Expediente en vuestro asiento', 'Leer', [7, 5], { dibujo: 'expediente', pendiente: true }),
      ];
    }
    const picado = p.marcas.includes('billete-1');
    return [
      puerta,
      cosa('revisor', 'vecino', 'Revisor', 'Hablar', picado ? [24, 3] : [9, 3],
        { dibujo: 'revisor', pendiente: !p.marcas.includes('billete-2') }),
    ];
  },

  brumalta: (p) => {
    const despues = p.desenlace && DESPUES[p.desenlace];
    return [
      ...NPCS.map((n) => cosa(n.id, 'vecino', n.nombre, 'Hablar', en(n), {
        dibujo: n.id,
        // Resuelto el caso, los vecinos dejan de repetirse.
        miradas: despues ? undefined : n.miradas,
        muletilla: despues ? despues.muletillas[n.id as keyof typeof despues.muletillas] : n.muletilla,
        pendiente: despues ? n.id === 'revisor' || (n.id === 'panadera' && !p.marcas.includes('pan'))
          : Boolean(pistaPorId(pistaDe(n.id))) && !p.pistas.includes(pistaDe(n.id)),
      })),
      cosa('reloj', 'mueble', 'Reloj de la torre', 'Mirar', en(RELOJ), { pendiente: !despues && !p.pistas.includes('reloj') }),
      ...CLAVES.map((c) => cosa(c.id, 'nota', c.titulo, 'Leer', en(c), { dibujo: 'nota' })),
      cosa('tienda', 'vecino', 'Tienda de Brumalta', 'Entrar', en(TIENDA), { dibujo: 'tienda', rotulo: 'TIENDA' }),
      cosa('posada', 'vecino', 'Posada de Brumalta', 'Entrar', en(POSADA), { dibujo: 'posada', rotulo: 'POSADA' }),
      cosa('archivo', 'puerta', 'Archivo municipal', yaEn(p, 'archivo') && !despues ? 'Entrar' : 'Mirar', en(PUERTA_ARCHIVO)),
    ];
  },

  recepcion: (p) => [
    cosa('salida', 'puerta', 'Salida a la plaza', 'Salir', enLetra('recepcion', 'S')),
    cosa('registro', 'nota', 'Registro de entradas', 'Leer', [9, 7], { dibujo: 'libro', pendiente: !p.pistas.includes('registro') }),
    cosa('armario-recepcion', 'mueble', 'Primeros auxilios', 'Abrir', enLetra('recepcion', 'A'),
      { pendiente: !p.marcas.includes('armario-recepcion') }),
    ...(p.resueltos.includes('recepcion') ? [] : [anomalia('recepcion', [10, 3])]),
    cosa('puerta-deposito', 'puerta', 'Depósito de legajos', 'Entrar', enLetra('recepcion', 'D')),
    cosa('rejilla-recepcion', 'puerta', 'Rejilla del desagüe', p.marcas.includes('rejilla') ? 'Entrar' : 'Mirar', enLetra('recepcion', 'R')),
  ],

  deposito: (p) => [
    cosa('salida', 'puerta', 'Vuelta a la recepción', 'Salir', enLetra('deposito', 'S')),
    cosa('parte-original', 'nota', 'Parte de aguas', 'Leer', [19, 19], { dibujo: 'nota' }),
    cosa('parte-duplicado', 'nota', 'Parte de aguas, duplicado', 'Leer', [12, 10], { dibujo: 'nota', pendiente: !p.pistas.includes('duplicado') }),
    cosa('poniente', 'mecanismo', 'Compuerta de poniente', p.marcas.includes(PONIENTE_CERRADA) ? 'Abrir' : 'Cerrar', enLetra('deposito', 'C', 0),
      { rotulo: p.marcas.includes(PONIENTE_CERRADA) ? 'PONIENTE · CERRADA' : 'PONIENTE · ABIERTA' }),
    cosa('levante', 'mecanismo', 'Compuerta de levante', p.marcas.includes(LEVANTE_ABIERTA) ? 'Cerrar' : 'Abrir', enLetra('deposito', 'C', 1),
      { rotulo: p.marcas.includes(LEVANTE_ABIERTA) ? 'LEVANTE · ABIERTA' : 'LEVANTE · CERRADA' }),
    cosa('caja-deposito', 'mueble', 'Caja de legajos', 'Abrir', [18, 10], { dibujo: 'caja', pendiente: !p.marcas.includes('caja-deposito') }),
    cosa('restitucion', 'nota', 'Orden de restitución', 'Leer', [3, 3], { dibujo: 'nota', pendiente: !p.pistas.includes('restitucion') }),
    ...(p.resueltos.includes('deposito') ? [] : [anomalia('deposito', [15, 3])]),
    cosa('puerta-antesala', 'puerta', 'Antesala del reloj', 'Entrar', enLetra('deposito', 'D')),
  ],

  antesala: (p) => [
    cosa('salida', 'puerta', 'Vuelta al depósito', 'Salir', enLetra('antesala', 'S')),
    cosa('rejilla-antesala', 'puerta', 'Desagüe', p.marcas.includes('rejilla') ? 'Entrar' : 'Abrir', enLetra('antesala', 'R')),
    cosa('armario-antesala', 'mueble', 'Primeros auxilios', 'Abrir', enLetra('antesala', 'A'),
      { pendiente: !p.marcas.includes('armario-antesala') }),
    cosa('reloj-pie', 'mecanismo', 'Reloj de pie', p.pistas.includes('pauta') ? 'Mirar' : 'Dar cuerda', [12, 5],
      { dibujo: 'reloj-pie', bloquea: true, pendiente: !p.pistas.includes('pauta') }),
    cosa('puerta-relojero', 'puerta', 'Puerta del Relojero', 'Abrir', enLetra('antesala', 'J')),
  ],
};

/** Letreros que no son de nadie. En casillas; la hora va bajo la esfera de la torre. */
export function rotulosDe(partida: Partida): { texto: string; x: number; y: number; tipo?: 'hora' }[] {
  if (partida.mapa !== 'brumalta') return [];
  const { desenlace } = partida;
  const hora = horaTorre(partida);
  return [
    { texto: desenlace === 'contencion' ? 'ARCHIVO · PRECINTADO' : desenlace ? 'SIN USO' : 'ARCHIVO MUNICIPAL', x: 22, y: 16.3 },
    { texto: 'ESTACIÓN', x: 7, y: 24.9 },
    ...(hora ? [{ texto: hora, x: 21, y: 8 - 46 / TAM_TILE, tipo: 'hora' as const }] : []),
  ];
}

/** Lo que marca la torre. Sin Relojero al que contener, no marca nada. */
export const horaTorre = ({ desenlace }: Pick<Partida, 'desenlace'>): string =>
  (desenlace === 'contencion' ? '7:07' : desenlace === 'eliminacion' ? '' : '6:66');

/** Qué pista del caso da cada vecino. */
export const pistaDe = (npc: string): string => ({ panadera: 'panadera', nino: 'dibujo' } as Record<string, string>)[npc] ?? '';

export const cosasDe = (partida: Partida): Cosa[] => POR_MAPA[partida.mapa](partida);

/** ¿Se puede pisar? Cuentan las paredes, el agua y lo que cierra el paso. */
export function sePisa(partida: Partida, tileX: number, tileY: number, cosas = cosasDe(partida)): boolean {
  return !esSolidoEn(MAPAS[partida.mapa], tileX, tileY, aguaBaja(partida))
    && !cosas.some((c) => c.bloquea && c.tileX === tileX && c.tileY === tileY);
}

/** ¿Se alcanza desde ahí? La misma medida que usa la escena, en casillas. */
export const alAlcance = (a: Casilla, b: Casilla): boolean =>
  Math.hypot(a.tileX - b.tileX, a.tileY - b.tileY) * TAM_TILE < RADIO_INTERACCION;

/**
 * La casilla donde está el grupo, o la más cercana en la que se pueda
 * aparecer sin nada al alcance: una E de más al cerrar los resultados no
 * tiene que hacer nada.
 */
export function casillaSegura(partida: Partida): Casilla {
  const cosas = cosasDe(partida);
  const cola: Casilla[] = [partida.posicion];
  const vistas = new Set<string>();
  const libre = ({ tileX, tileY }: Casilla) => sePisa(partida, tileX, tileY, cosas);
  for (const c of cola) {
    if (libre(c) && !cosas.some((x) => alAlcance(c, x))) return c;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const n = { tileX: c.tileX + dx, tileY: c.tileY + dy };
      const clave = `${n.tileX},${n.tileY}`;
      if (vistas.has(clave) || !libre(n)) continue;
      vistas.add(clave);
      cola.push(n);
    }
  }
  return MAPAS[partida.mapa].entrada;
}
