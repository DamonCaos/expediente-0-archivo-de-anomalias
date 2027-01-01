/**
 * Brumalta, paso a paso: qué ocurre al tocar cada cosa, al salir de un
 * combate y al llegar a un sitio. Lógica pura: recibe una partida y
 * devuelve otra, con lo que hay que leer. La escena solo lo enseña, así que
 * la zona entera se recorre en los tests sin abrir el juego.
 */
import { CLAVES, FRENTE_ARCHIVO, INICIO, NPCS, VUELTA_DERROTA } from '../datos/brumalta';
import { CIERRE, PISTAS, TESTIMONIOS_NECESARIOS } from '../datos/caso';
import { ENCUENTROS } from '../datos/encuentros';
import {
  ANTESALA, ARCHIVO, CONVERSACION_TREN, CRAWLY_NI_CON_UN_PALO, DESPUES, FLUXOR_AL_FONDO, FRASE_REVISOR, PRISTEL_ADELANTE, PUEBLO,
  SALIDA, TREN, type Frase,
} from '../datos/guion';
import { MAPAS } from '../datos/mapas';
import { TUMORES } from '../datos/tumores';
import { ZONAS } from '../datos/zonas';
import type { EstadoMotor } from '../combate/tipos';
import type { Casilla, IdMapa } from '../mapa/tipos';
import { trasHuirDe } from '../mapa/tumores';
import { estadisticasDe, recoger, registrarClave, type Partida } from '../progreso/progreso';
import { LEVANTE_ABIERTA, PONIENTE_CERRADA, aguaBaja } from './agua';
import { VUELTAS, casillaSegura, cosasDe, pistaDe } from './cosas';
import { yaEn } from './tipos';

/** Dibujos que acompañan a lo que se lee. */
export type Lamina = 'billete-1' | 'billete-2' | 'dibujo';

/** Lo que hace la escena cuando se termina de leer. */
export type Despues =
  /** La partida ya está en otro sitio: hay que cambiar de mapa. */
  | { tipo: 'viaje' }
  /** Alguien se mete en medio, sin que nadie vaya a buscarle: como tocar esa cosa. */
  | { tipo: 'interviene'; cosa: string }
  | { tipo: 'combate'; encuentro: string }
  | { tipo: 'tienda' } | { tipo: 'posada' }
  /** El tren pasa por un túnel. */
  | { tipo: 'apagon' }
  /** El agua acaba de cambiar de nivel. */
  | { tipo: 'agua' }
  /** El reloj de pie espera cuerda. */
  | { tipo: 'cuerda' }
  /** Delante de la puerta del jefe. */
  | { tipo: 'umbral' }
  /** ¿Subir al tren? */
  | { tipo: 'subir' }
  /** Leer el expediente final. */
  | { tipo: 'expediente' };

/** Lo que cabe en una caja: a nombre del suceso o, en una conversación, de quien lo dice. */
export type Linea = string | Frase;

export interface Suceso {
  partida: Partida;
  nombre: string;
  lineas: Linea[];
  lamina?: Lamina;
  despues?: Despues;
}

const conMarca = (p: Partida, marca: string): Partida =>
  (p.marcas.includes(marca) ? p : { ...p, marcas: [...p.marcas, marca] });
const sinMarca = (p: Partida, marca: string): Partida => ({ ...p, marcas: p.marcas.filter((m) => m !== marca) });
const conPista = (p: Partida, pista: string): Partida =>
  (p.pistas.includes(pista) ? p : { ...p, pistas: [...p.pistas, pista] });
const en = (p: Partida, mapa: IdMapa, posicion: Casilla): Partida => ({ ...p, mapa, posicion: { ...posicion } });

/** Cuántos testimonios sobre la hora se tienen ya. */
export const testimonios = (p: Pick<Partida, 'pistas'>): number =>
  PISTAS.filter((x) => x.testimonio && p.pistas.includes(x.id)).length;

/** Lo que se dice al apuntar una pista por primera vez; repetida, nada. */
function apunte(antes: Partida, pista: string): string[] {
  if (antes.pistas.includes(pista)) return [];
  if (!PISTAS.find((x) => x.id === pista)?.testimonio) return [PUEBLO.otroTestimonio];
  const cuantos = testimonios(antes) + 1;
  // Con el Archivo abierto ya no hace falta decir cómo se abre.
  return [yaEn(antes, 'archivo') || cuantos > TESTIMONIOS_NECESARIOS ? PUEBLO.otroTestimonio
    : PUEBLO.testimonio(cuantos, TESTIMONIOS_NECESARIOS - cuantos)];
}

type Contexto = { partida: Partida; enAgua: boolean };
type Hacer = (c: Contexto) => Omit<Suceso, 'nombre'> & { nombre?: string };

const leer = (pista: string, lineas: string[]): Hacer => ({ partida }) =>
  ({ partida: conPista(partida, pista), lineas: [...lineas, ...apunte(partida, pista)] });

const viajar = (mapa: IdMapa, casilla: Casilla, lineas: string[] = []): Hacer => ({ partida }) =>
  ({ partida: en(partida, mapa, casilla), lineas, despues: { tipo: 'viaje' } });

/** Un armario o una caja: se vacía una vez. */
const guardar = (marca: string, lineas: string[], vacio: string[], objetos: string[], monedas = 0): Hacer => ({ partida }) =>
  (partida.marcas.includes(marca) ? { partida, lineas: vacio }
    : { partida: conMarca(recoger(partida, objetos, monedas), marca), lineas });

/**
 * Las compuertas van y vienen, en cualquier orden. Solo se niegan a una
 * cosa: a soltar el agua encima de quien está dentro del canal.
 */
const mover = (marca: string, textos: { con: string; sin: string }): Hacer => ({ partida, enAgua }) => {
  const puesta = partida.marcas.includes(marca);
  const nueva = puesta ? sinMarca(partida, marca) : conMarca(partida, marca);
  const [antes, ahora] = [aguaBaja(partida), aguaBaja(nueva)];
  if (antes && !ahora && enAgua) return { partida, lineas: [ARCHIVO.desdeElCauce] };
  const nivel = antes === ahora ? (ahora ? [] : [ARCHIVO.sigueAlta]) : [ahora ? ARCHIVO.baja : ARCHIVO.sube];
  return {
    partida: nueva, lineas: [puesta ? textos.sin : textos.con, ...nivel],
    despues: antes === ahora ? undefined : { tipo: 'agua' },
  };
};

const EN_ANTESALA: Casilla = { tileX: 12, tileY: 9 };
const EN_DESAGUE: Casilla = { tileX: 17, tileY: 3 };

const REVISOR: Record<string, Hacer> = {
  primero: ({ partida }) => ({
    partida: conMarca(partida, 'billete-1'), lineas: [FRASE_REVISOR, ...TREN.billete1], lamina: 'billete-1',
    despues: { tipo: 'apagon' },
  }),
  segundo: ({ partida }) => ({
    partida: conMarca(partida, 'billete-2'), lineas: [FRASE_REVISOR, ...TREN.billete2], lamina: 'billete-2',
  }),
};

const TODO: Record<IdMapa, Record<string, Hacer>> = {
  tren: {
    revisor: (c) => {
      const { partida } = c;
      if (partida.desenlace) return { partida, lineas: SALIDA.revisor[partida.desenlace] };
      if (!partida.marcas.includes('billete-1')) return REVISOR.primero(c);
      if (!partida.marcas.includes('billete-2')) return REVISOR.segundo(c);
      return { partida, lineas: TREN.revisorDespues };
    },
    puerta: (c) => {
      const { partida } = c;
      if (partida.desenlace) return { partida, lineas: SALIDA.puerta };
      if (!partida.marcas.includes('billete-2')) {
        return { partida, lineas: partida.marcas.includes('billete-1') ? TREN.puertaRevisor : TREN.puertaSinPicar };
      }
      const llegada: Partida = { ...partida, fase: 'investigacion' };
      return viajar('brumalta', INICIO, TREN.bajar)({ ...c, partida: llegada });
    },
    expediente: ({ partida }) => ({ partida: { ...partida, fase: 'cerrada' }, lineas: [], despues: { tipo: 'expediente' } }),
  },

  brumalta: {
    tienda: ({ partida }) => ({ partida, lineas: [], despues: { tipo: 'tienda' } }),
    posada: ({ partida }) => ({ partida, lineas: [], despues: { tipo: 'posada' } }),
    reloj: (c) => (c.partida.desenlace ? { partida: c.partida, lineas: DESPUES[c.partida.desenlace].reloj }
      : leer('reloj', PUEBLO.reloj)(c)),
    archivo: (c) => {
      const { partida } = c;
      if (partida.desenlace) return { partida, lineas: DESPUES[partida.desenlace].archivo };
      const { entrada } = MAPAS.recepcion;
      if (yaEn(partida, 'archivo')) return viajar('recepcion', entrada)(c);
      if (testimonios(partida) < TESTIMONIOS_NECESARIOS) return { partida, lineas: PUEBLO.puertaCerrada };
      return viajar('recepcion', entrada, PUEBLO.puertaAbre)({ ...c, partida: { ...partida, fase: 'archivo' } });
    },
    ...Object.fromEntries(CLAVES.map((clave): [string, Hacer] => [clave.id, ({ partida }) =>
      ({ partida: registrarClave(partida, clave.id), lineas: clave.texto })])),
    ...Object.fromEntries(NPCS.map((n): [string, Hacer] => [n.id, (c) => hablar(n.id, n.dialogo, c)])),
  },

  recepcion: {
    salida: viajar('brumalta', FRENTE_ARCHIVO),
    registro: leer('registro', ARCHIVO.registro),
    'armario-recepcion': guardar('armario-recepcion', ARCHIVO.armario, ARCHIVO.armarioVacio, ['pocion', 'botiquin']),
    'puerta-deposito': viajar('deposito', MAPAS.deposito.entrada),
    'rejilla-recepcion': (c) => (c.partida.marcas.includes('rejilla') ? viajar('antesala', EN_ANTESALA)(c)
      : { partida: c.partida, lineas: ARCHIVO.rejillaCerrada }),
  },

  deposito: {
    salida: viajar('recepcion', { tileX: 10, tileY: 4 }),
    'parte-original': ({ partida }) => ({ partida, lineas: ARCHIVO.parteOriginal }),
    'parte-duplicado': leer('duplicado', ARCHIVO.parteDuplicado),
    restitucion: leer('restitucion', ARCHIVO.restitucion),
    'caja-deposito': guardar('caja-deposito', ARCHIVO.caja, ARCHIVO.cajaVacia, ['tonico-cordura'], 15),
    poniente: mover(PONIENTE_CERRADA, { con: ARCHIVO.poniente.cierra, sin: ARCHIVO.poniente.abre }),
    levante: mover(LEVANTE_ABIERTA, { con: ARCHIVO.levante.abre, sin: ARCHIVO.levante.cierra }),
    'puerta-antesala': viajar('antesala', MAPAS.antesala.entrada),
  },

  antesala: {
    salida: viajar('deposito', { tileX: 15, tileY: 3 }),
    'rejilla-antesala': (c) => (c.partida.marcas.includes('rejilla') ? viajar('recepcion', EN_DESAGUE)(c)
      : viajar('recepcion', EN_DESAGUE, ARCHIVO.rejillaAbre)({ ...c, partida: conMarca(c.partida, 'rejilla') })),
    'armario-antesala': guardar('armario-antesala', ARCHIVO.armario, ARCHIVO.armarioVacio, ['pocion', 'botiquin']),
    'reloj-pie': ({ partida }) => (partida.pistas.includes('pauta') ? { partida, lineas: ANTESALA.relojCallado }
      : { partida, lineas: ANTESALA.reloj, despues: { tipo: 'cuerda' } }),
    'puerta-relojero': ({ partida }) => (partida.pistas.includes('pauta') ? { partida, lineas: [], despues: { tipo: 'umbral' } }
      : { partida, lineas: ANTESALA.puertaCerrada }),
  },
};

function hablar(npc: string, dialogo: string[], c: Contexto): Omit<Suceso, 'nombre'> {
  const { partida } = c;
  if (partida.desenlace) return hablarDespues(npc, partida);
  const pista = pistaDe(npc);
  if (!pista) return { partida, lineas: dialogo };
  const nueva = !partida.pistas.includes(pista);
  const lineas = npc === 'nino' ? [...dialogo, PUEBLO.ninoRegalo] : dialogo;
  return { ...leer(pista, lineas)(c), lamina: npc === 'nino' && nueva ? 'dibujo' : undefined };
}

function hablarDespues(npc: string, partida: Partida): Omit<Suceso, 'nombre'> {
  const d = DESPUES[partida.desenlace!];
  if (npc === 'nino') return { partida, lineas: d.nino };
  if (npc === 'revisor') return { partida, lineas: d.revisor, lamina: 'billete-2', despues: { tipo: 'subir' } };
  if (partida.marcas.includes('pan')) return { partida, lineas: d.panaderaDespues };
  const marcada = conMarca(partida, 'pan');
  return { partida: d.pan ? enteros(marcada) : marcada, lineas: d.pan ? [...d.panadera, d.pan] : d.panadera };
}

/** El pan del funeral, compartido: como una noche en la posada. */
const enteros = (partida: Partida): Partida => ({
  ...partida,
  grupo: partida.grupo.map((p) => {
    const { pvMax, pmMax, corduraMax } = estadisticasDe(p);
    return { ...p, pv: pvMax, pm: pmMax, cordura: corduraMax };
  }),
});

/**
 * Lo que pasa al tocar esa cosa. `enAgua`: ¿está alguien del grupo pisando
 * el canal? Con la partida que devuelve ya se puede guardar: leer lo que
 * dice es aparte.
 */
export function interactuar(partida: Partida, id: string, enAgua = false): Suceso | null {
  const cosa = cosasDe(partida).find((c) => c.id === id);
  if (!cosa) return null;
  if (cosa.encuentro) {
    return { partida, nombre: cosa.nombre, lineas: [], despues: { tipo: 'combate', encuentro: cosa.encuentro } };
  }
  const suceso = TODO[partida.mapa][id]?.({ partida, enAgua });
  return suceso ? { nombre: cosa.nombre, ...suceso } : null;
}

/** Quién habla al pisar cada sitio por primera vez. Son frases literales de Javi: no se inventan otras. */
const VOCES: Partial<Record<IdMapa, [string, string]>> = {
  brumalta: ['Fluxor', FLUXOR_AL_FONDO],
  recepcion: ['Pristel', PRISTEL_ADELANTE],
  deposito: ['Crawly', CRAWLY_NI_CON_UN_PALO],
};

/** Lo que se cuenta al llegar a un sitio, una sola vez; o nada. */
export function alLlegar(partida: Partida): Suceso | null {
  // No deja marca: recargar a media conversación la empieza otra vez, y ya
  // no sale en cuanto el revisor pica el primer billete, que es lo siguiente.
  if (partida.mapa === 'tren' && partida.fase === 'llegada' && !partida.marcas.includes('billete-1')) {
    return { partida, nombre: 'Tren nocturno', lineas: CONVERSACION_TREN, despues: { tipo: 'interviene', cosa: 'revisor' } };
  }
  if (partida.fase === 'resuelta' && partida.mapa === 'brumalta' && !partida.marcas.includes('despues')) {
    return { partida: conMarca(partida, 'despues'), nombre: 'Brumalta', lineas: DESPUES[partida.desenlace!].llegada };
  }
  const voz = VOCES[partida.mapa];
  const marca = `llegada-${partida.mapa}`;
  if (!voz || partida.desenlace || partida.marcas.includes(marca)) return null;
  return { partida: conMarca(partida, marca), nombre: voz[0], lineas: [voz[1]] };
}

// ---------- Combates ----------

/**
 * Dónde queda el grupo tras un combate, y qué cambia en la historia. Se
 * llama una vez, con la partida que ya trae la experiencia y el botín.
 */
export function trasCombate(partida: Partida, encuentro: string, estado: Pick<EstadoMotor, 'resultado' | 'enemigos'>): Partida {
  if (estado.resultado === 'derrota') {
    const { calle, despertar } = ZONAS[partida.zona];
    return en(partida, calle, despertar);
  }
  if (!ENCUENTROS[encuentro].unico) {
    // Salió al paso: se sigue donde se estaba. Huir da un respiro.
    const sigue = en(partida, partida.mapa, casillaSegura(partida));
    return estado.resultado === 'huida' ? { ...sigue, encuentros: trasHuirDe(TUMORES[partida.mapa], partida.encuentros) } : sigue;
  }
  const { mapa, casilla } = VUELTAS[encuentro];
  if (estado.resultado !== 'victoria') return en(partida, mapa, casilla);
  const ganada: Partida = partida.resueltos.includes(encuentro) ? partida
    : { ...partida, resueltos: [...partida.resueltos, encuentro] };
  if (encuentro !== CIERRE.jefe) return en(ganada, mapa, casilla);
  return {
    ...en(ganada, 'brumalta', FRENTE_ARCHIVO), fase: 'resuelta',
    desenlace: estado.enemigos.every((e) => e.sellada) ? 'contencion' : 'eliminacion',
  };
}

// ---------- El reloj de pie ----------

export type Cuerda = 'adelante' | 'atras';
const PAUTA: Cuerda[] = ['adelante', 'adelante', 'atras'];

/** Un paso más de cuerda. Fallar solo devuelve la aguja al principio. */
export function darCuerda(partida: Partida, pasos: Cuerda[], gesto: Cuerda): { pasos: Cuerda[]; suceso: Suceso | null } {
  const nuevos = [...pasos, gesto];
  const nombre = 'Reloj de pie';
  if (PAUTA[pasos.length] !== gesto) return { pasos: [], suceso: { partida, nombre, lineas: [ANTESALA.fallo], despues: { tipo: 'cuerda' } } };
  if (nuevos.length < PAUTA.length) return { pasos: nuevos, suceso: null };
  const dibujo = partida.pistas.includes('dibujo') ? [ANTESALA.conDibujo] : [];
  return { pasos: [], suceso: { partida: conPista(partida, 'pauta'), nombre, lineas: [...ANTESALA.acierto, ...dibujo] } };
}

/** De la antesala a la posada por el desagüe, que ya queda abierto para volver. */
export const volverALaPosada = (partida: Partida): Suceso => ({
  partida: en(conMarca(partida, 'rejilla'), 'brumalta', VUELTA_DERROTA), nombre: 'Desagüe', lineas: ANTESALA.volver, despues: { tipo: 'viaje' },
});

export const subirAlTren = (partida: Partida): Suceso => ({
  partida: { ...en(partida, 'tren', { tileX: 22, tileY: 4 }), fase: 'salida' },
  nombre: 'Tren nocturno', lineas: SALIDA.sube, despues: { tipo: 'viaje' },
});

// ---------- Lo que falta ----------

/** El siguiente paso, dicho como se diría en Brumalta. Va en pantalla. */
export function objetivo(partida: Partida): string {
  const { fase, mapa, marcas, pistas, resueltos } = partida;
  switch (fase) {
    case 'llegada':
      return marcas.includes('billete-2') ? 'El tren ha parado. La puerta, al final del vagón'
        : marcas.includes('billete-1') ? 'El revisor vuelve a pedir los billetes' : 'De camino a Brumalta';
    case 'investigacion': {
      const n = testimonios(partida);
      return n < TESTIMONIOS_NECESARIOS ? `¿Qué hora es aquí? Testimonios: ${n} de ${TESTIMONIOS_NECESARIOS}`
        : 'Dos testimonios, la misma hora: a la puerta del Archivo';
    }
    case 'archivo':
      if (mapa === 'brumalta') return 'La puerta del Archivo sigue abierta';
      if (mapa === 'recepcion') return marcas.includes('rejilla') ? 'La rejilla del desagüe lleva a la antesala'
        : resueltos.includes('recepcion') ? 'Al fondo, el depósito de legajos' : 'Algo guarda el pasillo del depósito';
      if (mapa === 'antesala') return pistas.includes('pauta') ? 'El Relojero, detrás de la puerta' : 'El reloj de pie da pasos. ¿Cuáles?';
      if (!aguaBaja(partida)) return 'El agua corta el paso. Hay dos compuertas';
      return resueltos.includes('deposito') ? 'La antesala, al norte del depósito' : 'Por el canal, hacia el norte';
    case 'resuelta': return 'El tren ya puede salir: el revisor espera';
    case 'salida': return 'Hay algo en vuestro asiento';
    default: return 'Brumalta terminada';
  }
}
