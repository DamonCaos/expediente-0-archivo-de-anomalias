/**
 * Dónde está cada Ibarra, y qué queda de su casa, según lo que se firmó por
 * ellos y cómo acabó la zona. Qué dicen está en src/datos/guion-familia.ts y
 * qué pasa al tocarlos, en familia.ts.
 */
import { HUELLA_CASA, SOLAR } from '../datos/ciudad';
import type { Puesto } from '../datos/decorado';
import { IBARRA } from '../datos/guion-ciudad';
import type { Decision, Estado, IdIbarra, Momento } from '../datos/guion-familia';
import type { IdMapa } from '../mapa/tipos';
import type { Partida } from '../progreso/progreso';
import { cosa, type Cosa } from './cosa';

type Huella = Pick<Partida, 'marcas' | 'desenlace'>;

export const DECISIONES: Decision[] = ['facturar', 'duplicados', 'quedarse'];
export const marcaDe = (d: Decision): string => `ibarra-${d}`;
/** Lo que firmó el grupo, si firmó algo. */
export const decisionDe = ({ marcas }: Pick<Partida, 'marcas'>): Decision | null =>
  DECISIONES.find((d) => marcas.includes(marcaDe(d))) ?? null;
/**
 * En qué ha quedado lo suyo. `null`, mientras siga pendiente o si el grupo no
 * llegó a enterarse: entonces nadie le atribuye nada.
 */
export function estadoDe({ marcas, desenlace }: Huella): { estado: Estado; momento: Momento } | null {
  const decision = decisionDe({ marcas });
  if (decision) return { estado: decision, momento: desenlace ?? 'ahora' };
  return desenlace && marcas.includes('urnas') ? { estado: 'caducado', momento: desenlace } : null;
}
/** Falta hablar con uno de los dos, leer la solicitud o firmar. */
export const ibarraPendiente = (p: Huella): boolean => !p.desenlace && p.marcas.includes('urnas') && !decisionDe(p);

// ---------- Quién está dónde ----------

type Sitio = [id: IdIbarra, donde: [number, number], resto?: Partial<Cosa>];
type Mapas = Partial<Record<IdMapa, Sitio[]>>;

const PERSONAS: Partial<Record<IdIbarra, Pick<Cosa, 'nombre' | 'verbo' | 'dibujo' | 'miradas'>>> = {
  madre: { nombre: IBARRA.madre, verbo: 'Hablar', dibujo: 'madre', miradas: ['up', 'down', 'up', 'left'] },
  padre: { nombre: IBARRA.padre, verbo: 'Hablar', dibujo: 'padre', miradas: ['right', 'down'] },
  hijo: { nombre: IBARRA.hijo, verbo: 'Hablar', dibujo: 'hijo', miradas: ['down', 'left', 'down'] },
  'hija-pequena': { nombre: IBARRA.hija, verbo: 'Hablar', dibujo: 'hija-pequena', miradas: ['right', 'up', 'left'] },
};
const OBJETOS: Partial<Record<IdIbarra, Partial<Cosa> & Pick<Cosa, 'tipo' | 'nombre' | 'verbo'>>> = {
  solicitud: { tipo: 'nota', nombre: 'Solicitud de paso', verbo: 'Leer', dibujo: 'nota' },
  tumbas: { tipo: 'mueble', nombre: 'Dos cruces', verbo: 'Mirar' },
  solar: { tipo: 'mueble', nombre: 'Un solar', verbo: 'Mirar' },
  postal: { tipo: 'nota', nombre: 'Una postal', verbo: 'Leer', dibujo: 'nota' },
  'maleta-bruno': { tipo: 'mueble', nombre: 'Maleta grande', verbo: 'Golpear', dibujo: 'maleta-alta', golpes: [1, 2] },
  'maleta-alma': { tipo: 'mueble', nombre: 'Maleta de mano', verbo: 'Golpear', dibujo: 'maleta-roja', golpes: [2] },
  'maletas-hijos': { tipo: 'mueble', nombre: 'Dos maletas abiertas', verbo: 'Mirar', dibujo: 'maleta-abierta' },
  'sillas-libres': { tipo: 'mueble', nombre: 'Dos sillas', verbo: 'Mirar' },
};

const SOLICITUD: Sitio = ['solicitud', [22, 9]];
const TUMBAS: Sitio = ['tumbas', [25, 16]];
/** En su casa, los cuatro. Al lado de la hoguera, a donde va ella siempre. */
const EN_CASA: Sitio[] = [['madre', [19, 9]], ['padre', [16, 7]], ['hijo', [23, 12]], ['hija-pequena', [18, 14]], SOLICITUD, TUMBAS];
const LEVANTADO: Sitio[] = [SOLICITUD, TUMBAS, ['solar', [18, 7]]];
/** Al fondo de la sala de maletas, una a cada lado. */
const FACTURADOS: Sitio[] = [['maleta-bruno', [7, 10]], ['maleta-alma', [12, 10]]];

const SITIOS: Record<Estado, Partial<Record<Momento, Mapas>>> = {
  facturar: {
    ahora: {
      campamento: [SOLICITUD, TUMBAS], maletas: FACTURADOS,
      puesto: [['padre', [14, 18]], ['madre', [12, 18], { miradas: ['right', 'up', 'right'] }]],
    },
    contencion: {
      campamento: [SOLICITUD, TUMBAS], maletas: [...FACTURADOS, ['madre', [10, 5], { miradas: ['down', 'left', 'down'] }]],
      puesto: [['padre', [26, 13]]],
    },
    eliminacion: {
      campamento: [SOLICITUD, TUMBAS],
      puesto: [['madre', [7, 13]], ['padre', [9, 13]], ['hijo', [11, 13]], ['hija-pequena', [13, 13]], ['maletas-hijos', [15, 14]]],
    },
  },
  duplicados: {
    ahora: { campamento: LEVANTADO },
    contencion: { campamento: [...LEVANTADO, ['postal', [20, 7]]] },
    eliminacion: { campamento: [...LEVANTADO, ['postal', [20, 7]]] },
  },
  quedarse: {
    // Él, otra vez en la cola. Por el final.
    ahora: { campamento: EN_CASA.map((s) => (s[0] === 'hijo' ? ['hijo', [11, 11], { miradas: ['left', 'down', 'left'] }] : s)) },
    contencion: {
      campamento: EN_CASA.filter(([id]) => ['madre', 'solicitud', 'tumbas'].includes(id)),
      puesto: [['padre', [15, 18]], ['hijo', [21, 18]], ['hija-pequena', [13, 18]]],
    },
    eliminacion: {
      campamento: LEVANTADO,
      puesto: [['sillas-libres', [15, 17]], ['hija-pequena', [20, 20]], ['hijo', [22, 21]], ['madre', [25, 21]], ['padre', [27, 21]]],
    },
  },
  caducado: { contencion: { campamento: EN_CASA }, eliminacion: { campamento: EN_CASA } },
};

/** Lo de los Ibarra que hay en ese mapa. Solo con lo suyo ya decidido o caducado. */
export function ibarraEn(p: Partida, mapa: IdMapa): Cosa[] {
  const de = estadoDe(p);
  const sitios = de ? SITIOS[de.estado][de.momento]?.[mapa] ?? [] : [];
  return sitios.map(([id, donde, resto]) => {
    const { tipo = 'vecino', nombre, verbo, ...como } = { ...OBJETOS[id], ...PERSONAS[id] } as Cosa;
    return cosa(id, tipo, nombre, verbo, donde, { ...como, ...resto });
  });
}

// ---------- La casa ----------

const [X, Y] = SOLAR;
const ENTERA: Puesto[] = [['casa-familia', X, Y]];
const A_MEDIAS: Puesto[] = [['casa-a-medias', X, Y], ['tejado-suelto', X + HUELLA_CASA[0], Y]];

/** Por detrás de la cinta, que le tapa los pies a todo lo que se ponga pegado a ella. */
const SILLAS: [number, number] = [14, 17];

/** La casa, a medio montar mientras no se sabe si se van; las dos sillas, ante el torno. */
export function piezasIbarra({ mapa, marcas, desenlace }: Pick<Partida, 'mapa' | 'marcas' | 'desenlace'>): Puesto[] {
  const de = estadoDe({ marcas, desenlace });
  if (mapa === 'puesto') {
    if (de) return de.estado === 'quedarse' && de.momento === 'eliminacion' ? [['sillas-libres', ...SILLAS]] : [];
    return !desenlace && !marcas.includes('urnas') ? [['sillas-urnas', ...SILLAS]] : [];
  }
  if (mapa !== 'campamento') return [];
  if (!de) return desenlace ? ENTERA : A_MEDIAS;
  // Facturados los hijos, nadie la termina. Plegada, se la llevan.
  if (de.estado === 'facturar') return A_MEDIAS;
  if (de.estado === 'duplicados') return [];
  return de.estado === 'quedarse' && de.momento === 'eliminacion' ? [] : ENTERA;
}

/** Quedándose, y sin nadie que clasifique, lo desmontan: por ahí ya no hay que saltar. */
export const salidaVecinal = (p: Huella): boolean => p.desenlace === 'contencion' && decisionDe(p) === 'quedarse';
