/**
 * El laberinto, paso a paso: lo que se hace en la sala de cada sector, las
 * seis bifurcaciones y sus tres castigos, el montacargas y la sala de las
 * tazas. Lógica pura; clasificadora.ts la junta con el resto de la zona.
 */
import { CAMINO, FRENTE_ESCALERAS, TRAMOS, sectorDe, type IdTramo } from '../datos/clasificadora';
import { ENIGMAS, LABERINTO } from '../datos/guion-clasificadora';
import {
  AUTORIZACION_IMPOSIBLE, CINTAS, DEPOSITO, ETIQUETA_BUENA, LLAMADA, MIRAR_CINTA, MONTACARGAS, RECEPCION, SALA_TAZAS, type IdCama, type IdEtiqueta,
} from '../datos/guion-laberinto';
import { ESCENAS_TRIO } from '../datos/guion-trio';
import { MAPAS } from '../datos/mapas';
import { PERSONAJES, nombreDe } from '../datos/personajes';
import { FRENTE_SECTOR, SECTORES, type IdSector } from '../datos/sectores';
import { TUMORES, type ZonaTumores } from '../datos/tumores';
import type { Casilla } from '../mapa/tipos';
import { tirar } from '../mapa/tumores';
import { RONDAS_TE, beberTe, rondasBebidas, type Partida } from '../progreso/progreso';
import { ABIERTO, BASCULA, casillaTramo, conMaletas, idPuerta, maletasDe, type Maletas, type MapaLaberinto } from './cosas-laberinto';
import { apuntar, conMarca, conPista, decir, dejarlo, en, guardar, sinMarca, viajar, type Hacer, type Linea, type Opcion, type Suceso } from './pasos';

type Sitio = typeof CAMINO[number];
const esSector = (id: string): id is IdSector => (SECTORES as readonly string[]).includes(id);

// ---------- Ir de un sitio a otro ----------

/** Lo que viene después, por su entrada; y volver a lo de antes, delante de la puerta que se cruzó. */
const adelante = (desde: Sitio, lineas: Linea[] = []): Hacer => {
  const sigue = CAMINO[CAMINO.indexOf(desde) + 1];
  return viajar(sigue, MAPAS[sigue].entrada, lineas);
};
const atras = (desde: Sitio): Hacer => {
  const antes = CAMINO[CAMINO.indexOf(desde) - 1];
  if (!antes) return viajar('puesto', FRENTE_ESCALERAS);
  return viajar(antes, esSector(antes) ? FRENTE_SECTOR[antes] : { tileX: 10, tileY: 5 });
};

/** El montacargas para donde ya se ha estado. En recepción, siempre. */
const sube = (sector: IdSector): string => `sube-${sector}`;
const paradas = (p: Partida): IdSector[] => SECTORES.filter((id, i) => !i || p.marcas.includes(sube(id)));
/** Dónde se baja de él: a dos casillas, para que una E de más no lo vuelva a abrir. */
const AL_BAJAR: Record<IdSector, Casilla> = {
  'sector-recepcion': { tileX: 14, tileY: 4 }, 'sector-cintas': { tileX: 5, tileY: 5 }, 'sector-deposito': { tileX: 12, tileY: 10 },
};
const llevar = (p: Partida, sector: IdSector, donde: Casilla): Opcion => ({
  texto: MAPAS[sector].nombre, detalle: `Sector ${SECTORES.indexOf(sector) + 1} de ${SECTORES.length}`,
  hacer: () => ({ partida: en(p, sector, donde), nombre: '', lineas: [], despues: { tipo: 'viaje' } }),
});

const montacargas = (aqui: IdSector): Hacer => ({ partida }) => ({
  partida, lineas: [],
  despues: {
    tipo: 'pregunta', titulo: MONTACARGAS.titulo, texto: MONTACARGAS.texto,
    opciones: [
      { ...MONTACARGAS.puesto, hacer: () => ({ partida: en(partida, 'puesto', FRENTE_ESCALERAS), nombre: '', lineas: [], despues: { tipo: 'viaje' } }) },
      ...paradas(partida).filter((id) => id !== aqui).map((id) => llevar(partida, id, AL_BAJAR[id])),
      dejarlo(),
    ],
  },
});

/** Desde el puesto, habiendo bajado ya: a recepción andando o, si se ha llegado más lejos, hasta allí. */
export function bajarAlLaberinto(partida: Partida): Omit<Suceso, 'nombre'> {
  const hasta = paradas(partida);
  const { entrada } = MAPAS[SECTORES[0]];
  if (hasta.length === 1) return viajar(SECTORES[0], entrada)({ partida, enAgua: false });
  return {
    partida, lineas: [],
    despues: {
      tipo: 'pregunta', titulo: 'Escaleras de la máquina', texto: MONTACARGAS.escaleras,
      opciones: [...hasta.map((id, i) => llevar(partida, id, i ? AL_BAJAR[id] : entrada)), dejarlo()],
    },
  };
}

// ---------- Las puertas que no eran ----------

/** Una puerta que no era acaba en una de estas tres. Lo decide el azar de la partida, no quien juega. */
export type Castigo = 'entrada' | 'combate' | 'locura';
export const CASTIGOS: Castigo[] = ['entrada', 'combate', 'locura'];
const COLAS = ['pasillo-maletas', 'pasillo-tickets', 'pasillo-cola'];
/** La marca de que una cola espera: recargar no la quita de en medio. */
const colado = (encuentro: string): string => `colado-${encuentro}`;
const colaDe = (p: Partida): string | undefined => COLAS.find((id) => p.marcas.includes(colado(id)));
export const sinCola = (p: Partida, encuentro: string): Partida => sinMarca(p, colado(encuentro));

/**
 * Hasta dónde se vuelve con el castigo «a la entrada». DECISIÓN ABIERTA DE
 * JAVI: 'laberinto' es lo de siempre, desde el principio y con el montacargas
 * otra vez por ganar; 'sector', a la sala del sector en el que se falló. Lo
 * que cuesta cada uno, en docs/hoja-de-ruta.md. Lo resuelto no se repite en
 * ninguno de los dos.
 */
export type Regreso = 'laberinto' | 'sector';
export const REGRESO: Regreso = 'laberinto';
export function volverAEntrar(p: Partida, tramo: number, hasta: Regreso = REGRESO): Partida {
  if (hasta === 'sector') return en(p, sectorDe(tramo), MAPAS[sectorDe(tramo)].entrada);
  return en({ ...p, marcas: p.marcas.filter((m) => !SECTORES.some((id) => m === sube(id))) }, SECTORES[0], MAPAS[SECTORES[0]].entrada);
}

function castigar(previa: Partida, tramo: number): Omit<Suceso, 'nombre'> {
  const [cual, uno] = tirar(previa.encuentros);
  const [quienes, dos] = tirar(uno);
  // Con la tirada va gastada la suerte: recargar no saca otra cosa.
  const partida: Partida = { ...previa, encuentros: dos };
  switch (CASTIGOS[Math.floor(cual * CASTIGOS.length)]) {
    case 'entrada': return { partida: volverAEntrar(partida, tramo), lineas: LABERINTO.entrada, despues: { tipo: 'viaje' } };
    case 'combate': {
      const encuentro = COLAS[Math.floor(quienes * COLAS.length)];
      return { partida: conMarca(partida, colado(encuentro)), lineas: LABERINTO.combate, despues: { tipo: 'combate', encuentro } };
    }
    default: return { partida: { ...partida, grupo: partida.grupo.map((a) => ({ ...a, cordura: 0 })) }, lineas: LABERINTO.locura };
  }
}

const bifurcacion = (n: number): Record<string, Hacer> => ({
  salida: atras(TRAMOS[n]),
  letrero: decir([ENIGMAS[n].enigma]),
  ...Object.fromEntries(ENIGMAS[n].puertas.map((_, i): [string, Hacer] => [idPuerta(i),
    i === ENIGMAS[n].buena ? adelante(TRAMOS[n], n === TRAMOS.length - 1 ? [LABERINTO.llega] : []) : (c) => castigar(c.partida, n)])),
});

/** ¿Sigue alguien oyendo lo que no hay? Mientras no se cure, en cualquier sitio de la zona. */
export const oyeVoces = (p: Partida): boolean => p.zona === 'clasificadora' && p.grupo.some((a) => a.pv > 0 && a.cordura === 0);

// ---------- Recepción: qué circula sin ser identificado ----------

const etiquetar = (partida: Partida, id: IdEtiqueta): Suceso =>
  ({ partida: id === ETIQUETA_BUENA ? conMarca(partida, 'arco') : partida, nombre: 'Arco de lectura', lineas: RECEPCION.resultado[id] });

const baul: Hacer = ({ partida }) => {
  const { marcas } = partida;
  if (marcas.includes('arco')) return { partida, lineas: RECEPCION.baulDespues };
  if (!marcas.includes('etiquetas')) return { partida, lineas: RECEPCION.baulSinEtiquetas };
  return {
    partida, lineas: [],
    despues: {
      tipo: 'pregunta', titulo: 'Baúl con ruedas', texto: RECEPCION.pregunta,
      opciones: [
        ...(Object.keys(RECEPCION.etiquetas) as IdEtiqueta[]).map((id): Opcion => ({ ...RECEPCION.etiquetas[id], hacer: () => etiquetar(partida, id) })),
        dejarlo(),
      ],
    },
  };
};

// ---------- Cintas: mover una maleta desde donde no está ----------

/** Cada palanca mueve lo de su lado, un tramo. Lo que tiene otra delante espera. */
const DE_CADA_LADO = { oeste: [0, BASCULA], este: [2, 1] } as const;
export type Lado = keyof typeof DE_CADA_LADO;
export function moverCintas(m: Maletas, lado: Lado): Maletas {
  const queda = { ...m };
  for (const tramo of DE_CADA_LADO[lado]) {
    const cual = (['azul', 'roja'] as const).find((c) => m[c] === tramo);
    const sigue = (tramo + 1) % (BASCULA + 1);
    if (cual && queda.azul !== sigue && queda.roja !== sigue) queda[cual] = sigue;
  }
  return queda;
}

const palancaDe = (lado: Lado): Hacer => ({ partida }) => {
  if (partida.marcas.includes('compuerta')) return { partida, lineas: CINTAS.despues };
  const letrero = `leida-palanca-${lado}`;
  const lineas = partida.marcas.includes(letrero) ? [] : [CINTAS.palancas[lado === 'oeste' ? 'izquierda' : 'derecha']];
  const antes = maletasDe(partida);
  const ahora = moverCintas(antes, lado);
  const leida = conMarca(partida, letrero);
  const movida = (['roja', 'azul'] as const).filter((c) => ahora[c] !== antes[c]).pop();
  if (!movida) return { partida: leida, lineas: [...lineas, CINTAS.noAvanza] };
  const queda = conMaletas(leida, ahora);
  // La cámara va a donde sale: de pie no se ven los dos lados a la vez.
  return {
    partida: queda, lineas,
    despues: { tipo: 'silencio', milisegundos: MIRAR_CINTA, mira: casillaTramo(ahora[movida]), sigue: { partida: queda, nombre: '', lineas: [] } },
  };
};

const compuerta: Hacer = (c) => {
  const { partida } = c;
  if (partida.marcas.includes('compuerta')) return adelante('sector-cintas')(c);
  const { azul, roja } = maletasDe(partida);
  const hay = azul === BASCULA ? 'azul' : roja === BASCULA ? 'roja' : 'vacia';
  return { partida: hay === 'azul' ? conMarca(partida, 'compuerta') : partida, lineas: CINTAS.bascula[hay] };
};

// ---------- Depósito: quién es quién y qué no puede existir ----------

const control: Hacer = (c) => {
  const { partida } = c;
  if (partida.marcas.includes('control')) return adelante('sector-deposito')(c);
  const indicar = (id: IdCama): Suceso => ({
    partida: id === AUTORIZACION_IMPOSIBLE ? conMarca(partida, 'control') : partida, nombre: 'Control de salida',
    lineas: id === AUTORIZACION_IMPOSIBLE ? DEPOSITO.bien : [DEPOSITO.mal[id as keyof typeof DEPOSITO.mal]],
  });
  return {
    partida, lineas: DEPOSITO.control,
    despues: {
      tipo: 'pregunta', titulo: 'Control de salida', texto: DEPOSITO.pregunta,
      opciones: [
        ...(Object.keys(DEPOSITO.camas) as IdCama[]).map((id): Opcion => ({ texto: DEPOSITO.camas[id].titulo, hacer: () => indicar(id) })),
        dejarlo('Aún no'),
      ],
    },
  };
};

/** La sala segura: cordura para todos, cuatro rondas, y otra vez llenas tras descansar arriba. */
const salaTazas: Hacer = ({ partida }) => ({ partida, lineas: [], despues: mesa(partida) });
const mesa = (partida: Partida): Suceso['despues'] => {
  const quedan = RONDAS_TE.cuantas - rondasBebidas(partida);
  return {
    tipo: 'pregunta', titulo: SALA_TAZAS.titulo, texto: SALA_TAZAS.texto(quedan), telon: 'tazas',
    opciones: [
      {
        texto: SALA_TAZAS.beber, detalle: SALA_TAZAS.quedan(quedan, RONDAS_TE.cordura), activo: quedan > 0,
        hacer: () => { const q = beberTe(partida); return { partida: q, nombre: '', lineas: [], despues: mesa(q) }; },
      },
      dejarlo(SALA_TAZAS.salir),
    ],
  };
};

// ---------- Por sitios ----------

const unaVez = (marca: string, lineas: Linea[]): Hacer => ({ partida }) => ({ partida: conMarca(partida, marca), lineas });

export const HACER_LABERINTO: Record<MapaLaberinto, Record<string, Hacer>> = {
  'sector-recepcion': {
    salida: atras('sector-recepcion'), montacargas: montacargas('sector-recepcion'),
    arco: (c) => (c.partida.marcas.includes('arco') ? adelante('sector-recepcion')(c) : { partida: c.partida, lineas: RECEPCION.arcoCerrado }),
    pantalla: unaVez('norma-arco', RECEPCION.pantalla),
    casillero: ({ partida }) => ({
      partida: conMarca(partida, 'etiquetas'), lineas: partida.marcas.includes('etiquetas') ? RECEPCION.casilleroOtraVez : RECEPCION.casillero,
    }),
    baul, sello: decir(RECEPCION.sello), turnos: decir(RECEPCION.turnos),
    cajon: guardar('cajon-recepcion', RECEPCION.cajon, RECEPCION.cajonVacio, ['tonico-cordura']),
  },
  'sector-cintas': {
    salida: atras('sector-cintas'), montacargas: montacargas('sector-cintas'), compuerta,
    'palanca-oeste': palancaDe('oeste'), 'palanca-este': palancaDe('este'),
    taza: unaVez('taza-cintas', CINTAS.taza),
    'maleta-roja': decir(CINTAS.roja),
    'maleta-azul': ({ partida }) => ({ partida, lineas: CINTAS.azul[partida.marcas.includes('taza-cintas') ? 'despues' : 'antes'] }),
    'expediente-1987': (c) => apuntar('familias', CINTAS.expediente)({ ...c, partida: conMarca(c.partida, 'expediente-1987') }),
  },
  'sector-deposito': {
    salida: atras('sector-deposito'), montacargas: montacargas('sector-deposito'), control, 'sala-tazas': salaTazas,
    ...Object.fromEntries((Object.keys(DEPOSITO.camas) as IdCama[]).map((id) => [`cama-${id}`, unaVez(`cama-${id}`, DEPOSITO.camas[id].texto)])),
    taquilla: guardar('taquilla-deposito', DEPOSITO.taquilla, DEPOSITO.taquillaVacia, ['botiquin']),
  },
  ...Object.fromEntries(TRAMOS.map((id, n) => [id, bifurcacion(n)])) as Record<IdTramo, Record<string, Hacer>>,
};

/**
 * Lo que puede salir andando donde se está. En cada sala del laberinto, una
 * pelea y solo hasta abrir el paso: yendo de palanca a palanca se anda mucho,
 * y pensar no puede costar combates.
 */
const limpia = (sector: IdSector): string => `limpia-${sector}`;
export const tumoresEn = ({ mapa, marcas }: Pick<Partida, 'mapa' | 'marcas'>): ZonaTumores | undefined =>
  (esSector(mapa) && (marcas.includes(ABIERTO[mapa]) || marcas.includes(limpia(mapa))) ? undefined : TUMORES[mapa]);
/** Ganada o huida, la de esa sala ya ha salido. */
export const trasSalirAlPaso = (p: Partida): Partida => (esSector(p.mapa) ? conMarca(p, limpia(p.mapa)) : p);

// ---------- Al llegar ----------

const LLEGA: Record<IdSector, string> = { 'sector-recepcion': RECEPCION.llega, 'sector-cintas': CINTAS.llega, 'sector-deposito': DEPOSITO.llega };

/** Quien firmó por Varela. Las partidas de antes no lo apuntaban. */
export const firmanteDe = ({ marcas }: Partida): string | null => PERSONAJES.find((a) => marcas.includes(`firma-${a.id}`))?.id ?? null;

export function alLlegarLaberinto(partida: Partida): Suceso | null {
  const { mapa, marcas } = partida;
  const n = (TRAMOS as readonly string[]).indexOf(mapa);
  if (n >= 0) {
    const cola = colaDe(partida);
    if (cola) return { partida, nombre: 'Pasillo', lineas: [], despues: { tipo: 'combate', encuentro: cola } };
    return marcas.includes(mapa) ? null : { partida: conMarca(partida, mapa), nombre: `Letrero · Pasillo ${n + 1}`, lineas: [ENIGMAS[n].enigma] };
  }
  if (!esSector(mapa)) return null;
  const con = mapa === SECTORES[0] ? partida : conMarca(partida, sube(mapa));
  // La primera vez que se baja, el altavoz llama a quien firmó.
  const firmante = firmanteDe(partida);
  const llamada = marcas.includes('llamada') ? [] : [...LLAMADA(firmante && nombreDe(firmante)), ...ESCENAS_TRIO.llamada];
  const lineas = [...llamada, ...(marcas.includes(mapa) ? [] : [LLEGA[mapa]])];
  if (!lineas.length) return con === partida ? null : { partida: con, nombre: '', lineas };
  return { partida: con, nombre: MAPAS[mapa].nombre, lineas, alLeer: conMarca(conMarca(con, 'llamada'), mapa) };
}

/** El siguiente paso, ya abajo. Va en pantalla. */
export function objetivoLaberinto(partida: Partida): string {
  const { mapa, marcas } = partida;
  if (oyeVoces(partida)) {
    return marcas.includes(sube('sector-deposito')) ? 'Oís voces: té en el depósito, café o un tónico' : 'Oís voces: curaos en el café o con un tónico';
  }
  const n = (TRAMOS as readonly string[]).indexOf(mapa);
  if (n >= 0) return `Clasificación · Pasillo ${n + 1} de ${TRAMOS.length}`;
  if (mapa === 'clasificadora') return 'Hay alguien hablándole a un micrófono';
  if (!esSector(mapa)) return 'Las escaleras, al pie de la máquina';
  const hecho = marcas.includes(ABIERTO[mapa]);
  return {
    'sector-recepcion': hecho ? 'El arco ya no lee. Por él se sigue' : 'El arco lee a quien pasa. Que no os lea',
    'sector-cintas': hecho ? 'La compuerta está abierta' : 'La compuerta pide el peso de una persona',
    'sector-deposito': hecho ? 'El control está abierto' : 'Una de las tres autorizaciones no puede existir',
  }[mapa];
}
