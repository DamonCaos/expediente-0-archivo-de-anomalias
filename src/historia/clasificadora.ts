/**
 * La segunda zona, paso a paso: qué ocurre al tocar cada cosa del vagón, del
 * puesto y del laberinto, al llegar a un sitio y al salir de un combate.
 * Lógica pura, como historia.ts, que es quien la llama.
 */
import { ANDEN, DESPERTAR_PUESTO, FRENTE_ESCALERAS, FRENTE_MALETAS, TRAMOS, type IdTramo } from '../datos/clasificadora';
import {
  AL_BAJAR, BAJADA, CONSIGNA, CONVERSACION_VAGON, DESPUES_PUESTO, ENIGMAS, INFORME_SALE, LABERINTO, LISTA, LISTA_DESPUES, MALETAS,
  MEGAFONIA, MEGAFONIA_LLEGADA, PUESTO, TREN_ESPERA, VAGON, type IdMaleta,
} from '../datos/guion-clasificadora';
import { CONTESTAN, REJA_TRASLADO, SIEMPRE_IGUAL, VARELA_A_SALVO } from '../datos/guion-ciudad';
import { ESCENAS_TRIO } from '../datos/guion-trio';
import { MAPAS } from '../datos/mapas';
import { PERSONAJES, nombreDe } from '../datos/personajes';
import type { IdMapa } from '../mapa/tipos';
import { tirar } from '../mapa/tumores';
import { registrarClave, type Partida } from '../progreso/progreso';
import { HACER_CIUDAD, alCampamento, alLlegarCiudad, objetivoTraslado, porLaCocina, porton, retirar, urnas } from './ciudad';
import { faltaRetirada, trasladoPendiente } from './cosas-ciudad';
import { JEFE_ZONA2, idPuerta, type MapaZona2 } from './cosas-clasificadora';
import { apuntar, conMarca, conPista, decir, dejarlo, en, segun, sinMarca, viajar, type Hacer, type Linea, type Opcion, type Suceso } from './pasos';

// ---------- La consigna ----------

const CONSIGNA_NOMBRE = 'Consigna';
const ERROR = 'consigna-error';
/** Lo que cuesta rectificar en cordura, a cada uno. Nadie baja de 1: la locura la pone el laberinto. */
export const TASA_CORDURA = 12;
const enConsigna = (partida: Partida, lineas: Linea[], despues?: Suceso['despues']): Suceso => ({ partida, nombre: CONSIGNA_NOMBRE, lineas, despues });

const preguntarMaleta = (p: Partida): Suceso['despues'] => {
  const usada = p.marcas.includes('tazas');
  const puede = p.pistas.includes('tazas') && !usada;
  return {
    tipo: 'pregunta', titulo: 'Consigna · Declaración', texto: CONSIGNA.pregunta,
    opciones: [
      ...(Object.keys(CONSIGNA.maletas) as IdMaleta[]).map((id): Opcion => ({
        ...CONSIGNA.maletas[id], hacer: () => enConsigna(p, [], preguntarQueEs(p, id)),
      })),
      {
        texto: 'Golpear la taza', detalle: usada ? CONSIGNA.tazas.gastada : puede ? CONSIGNA.tazas.lista : CONSIGNA.tazas.sin, activo: puede,
        hacer: () => { const q = conMarca(p, 'tazas'); return enConsigna(q, CONSIGNA.golpe, preguntarMaleta(q)); },
      },
      dejarlo(),
    ],
  };
};

const preguntarQueEs = (p: Partida, id: IdMaleta): Suceso['despues'] => ({
  tipo: 'pregunta', titulo: 'Consigna · Declaración', texto: CONSIGNA.queEs(CONSIGNA.maletas[id].texto),
  opciones: [
    { texto: 'Un objeto', hacer: () => declarar(p, id, 'objeto') },
    { texto: 'Una persona', hacer: () => declarar(p, id, 'persona') },
    { texto: '← Otra maleta', cancela: true, hacer: () => enConsigna(p, [], preguntarMaleta(p)) },
  ],
});

/** Solo la que no lleva nombre, y como persona, obliga a alguien a presentarse. */
export function declarar(p: Partida, id: IdMaleta, que: 'objeto' | 'persona'): Suceso {
  if (id === 'parda' && que === 'persona') {
    return enConsigna(p, CONSIGNA.correcta, {
      tipo: 'pregunta', titulo: '¿Quién firma como responsable?', texto: CONSIGNA.quienFirma,
      opciones: [
        ...PERSONAJES.map((a): Opcion => ({ texto: a.nombre, detalle: 'Responsable de la maleta', hacer: () => firmar(p, a.id) })),
        dejarlo('Aún no'),
      ],
    });
  }
  const mal = conMarca(p, ERROR);
  return enConsigna(mal, [que === 'objeto' ? CONSIGNA.error.objeto : CONSIGNA.error.conNombre], rectificar(mal));
}

/** El coste: queda registrado, y la megafonía le nombra el primero en cuanto pueda. Y con la firma, PEC vacía el andén. */
export function firmar(p: Partida, quien: string): Suceso {
  const firmada = { ...conMarca(p, 'llave'), responsable: quien };
  return enConsigna(firmada, CONSIGNA.firmada(nombreDe(quien)), faltaRetirada(firmada) ? retirar(firmada) : undefined);
}

/** Equivocarse no cierra nada: cuesta, y quien juega elige de qué manera. */
const rectificar = (p: Partida): Suceso['despues'] => ({
  tipo: 'pregunta', titulo: 'Consigna · Rectificación', texto: CONSIGNA.rectificar,
  opciones: [
    {
      texto: 'Pagar con cordura', detalle: `−${TASA_CORDURA} a cada uno`,
      hacer: () => {
        const q = sinMarca({ ...p, grupo: p.grupo.map((a) => ({ ...a, cordura: Math.min(a.cordura, Math.max(1, a.cordura - TASA_CORDURA)) })) }, ERROR);
        return enConsigna(q, [CONSIGNA.pagada], preguntarMaleta(q));
      },
    },
    { texto: 'Discutirlo', detalle: 'Combate en la ventanilla', hacer: () => enConsigna(p, [], { tipo: 'combate', encuentro: 'reclamacion' }) },
    dejarlo('Luego'),
  ],
});

const consigna: Hacer = ({ partida }) => {
  if (partida.marcas.includes('llave')) return { partida, lineas: CONSIGNA.despues(partida.responsable && nombreDe(partida.responsable)) };
  if (partida.desenlace) return { partida, lineas: [CONSIGNA.cerrada[0]] };
  if (partida.marcas.includes(ERROR)) return { partida, lineas: [], despues: rectificar(partida) };
  return { partida, lineas: CONSIGNA.cerrada, despues: preguntarMaleta(partida) };
};

// ---------- El laberinto ----------

/** Una puerta que no era acaba en una de estas tres. Lo decide el azar de la partida, no quien juega. */
export type Castigo = 'entrada' | 'combate' | 'locura';
export const CASTIGOS: Castigo[] = ['entrada', 'combate', 'locura'];
const COLAS = ['pasillo-maletas', 'pasillo-tickets', 'pasillo-cola'];
/** La marca de que una cola espera: recargar no la quita de en medio. */
const colado = (encuentro: string): string => `colado-${encuentro}`;
const colaDe = (p: Partida): string | undefined => COLAS.find((id) => p.marcas.includes(colado(id)));

function castigar(previa: Partida): Omit<Suceso, 'nombre'> {
  const [cual, uno] = tirar(previa.encuentros);
  const [quienes, dos] = tirar(uno);
  // Con la tirada va gastada la suerte: recargar no saca otra cosa.
  const partida: Partida = { ...previa, encuentros: dos };
  switch (CASTIGOS[Math.floor(cual * CASTIGOS.length)]) {
    case 'entrada': return viajar(TRAMOS[0], MAPAS[TRAMOS[0]].entrada, LABERINTO.entrada)({ partida, enAgua: false });
    case 'combate': {
      const encuentro = COLAS[Math.floor(quienes * COLAS.length)];
      return { partida: conMarca(partida, colado(encuentro)), lineas: LABERINTO.combate, despues: { tipo: 'combate', encuentro } };
    }
    default: return { partida: { ...partida, grupo: partida.grupo.map((a) => ({ ...a, cordura: 0 })) }, lineas: LABERINTO.locura };
  }
}

const tramo = (n: number): Record<string, Hacer> => ({
  salida: n ? viajar(TRAMOS[n - 1], { tileX: 10, tileY: 5 }) : viajar('puesto', FRENTE_ESCALERAS),
  letrero: decir([ENIGMAS[n].enigma]),
  ...Object.fromEntries(ENIGMAS[n].puertas.map((_, i): [string, Hacer] => [idPuerta(i), (c) => {
    if (i !== ENIGMAS[n].buena) return castigar(c.partida);
    const sigue: IdMapa = n + 1 < TRAMOS.length ? TRAMOS[n + 1] : 'clasificadora';
    return viajar(sigue, MAPAS[sigue].entrada, sigue === 'clasificadora' ? [LABERINTO.llega] : [])(c);
  }])),
});

/** ¿Sigue alguien oyendo lo que no hay? Mientras no se cure, en cualquier sitio de la zona. */
export const oyeVoces = (p: Partida): boolean => p.zona === 'clasificadora' && p.grupo.some((a) => a.pv > 0 && a.cordura === 0);

// ---------- El puesto ----------

const torno: Hacer = ({ partida }) => {
  const fin = partida.desenlace;
  if (fin) {
    const { torno: cruza, tornoDespues } = DESPUES_PUESTO[fin];
    return partida.marcas.includes('paso') ? { partida, lineas: [tornoDespues] } : { partida: conMarca(partida, 'paso'), lineas: cruza };
  }
  const ruta = partida.casos.brumalta!.desenlace;
  if (partida.marcas.includes('torno')) return { partida, lineas: [PUESTO.tornoDespues[ruta]] };
  return {
    partida, lineas: [...PUESTO.torno[ruta], ...PUESTO.varela],
    alLeer: registrarClave(conPista(conMarca(partida, 'torno'), 'varela'), 'clave-no-contestes'),
  };
};

const TARJETAS = ['familia-1987', 'familia-manana', 'familia-pendiente'];
/** Entre las tres tarjetas cuentan lo que lleva esperando esta gente. */
const tarjeta = (id: string, lineas: string[]): Hacer => segun(({ partida }) => {
  const leida = conMarca(partida, id);
  return TARJETAS.every((t) => leida.marcas.includes(t)) ? apuntar('familias', lineas)({ partida: leida, enAgua: false }) : { partida: leida, lineas };
}, (fin) => DESPUES_PUESTO[fin].familia);

const escaleras: Hacer = (c) => {
  const { partida } = c;
  const { marcas, pistas, resueltos, desenlace } = partida;
  if (desenlace) return { partida, lineas: ['La reja está cerrada desde dentro. Ya no baja nadie.'] };
  if (!marcas.includes('llave')) return { partida, lineas: BAJADA.cerrada };
  // Sin desviar a Varela no se baja. Las partidas que ya habían abierto la reja, sí: no se les pide dos veces.
  if (trasladoPendiente(partida) || !resueltos.includes('escaleras')) return { partida, lineas: REJA_TRASLADO };
  if (!pistas.includes('reclamar') || !pistas.includes('tazas')) return { partida, lineas: BAJADA.faltaOir };
  const primera = partida.fase === 'investigacion' ? [...BAJADA.abre, ...CONTESTAN, ...ESCENAS_TRIO.contestan] : [];
  return viajar(TRAMOS[0], MAPAS[TRAMOS[0]].entrada, primera)({ ...c, partida: { ...partida, fase: 'archivo' } });
};

/** Lo que cuesta cada final se lee entero, caja a caja: en el menú no cabía. */
const umbral: Hacer = ({ partida }) => ({
  partida, lineas: [BAJADA.umbral, BAJADA.contener, BAJADA.eliminar],
  despues: {
    tipo: 'pregunta', titulo: 'Burocrático máximo · Sin expediente', texto: BAJADA.elegir,
    opciones: [
      { texto: 'Acercarse', detalle: 'Está hablando de sí mismo', hacer: () => ({ partida, nombre: '', lineas: [], despues: { tipo: 'combate', encuentro: JEFE_ZONA2 } }) },
      {
        texto: 'Volver al café', detalle: 'Habrá que bajar otra vez',
        hacer: () => ({ partida: en(partida, 'puesto', DESPERTAR_PUESTO), nombre: 'Escaleras', lineas: [], despues: { tipo: 'viaje' } }),
      },
      dejarlo('Aún no'),
    ],
  },
});

const cajon: Hacer = ({ partida }) => {
  const fin = partida.casos.brumalta!.desenlace;
  return {
    partida: conMarca(partida, 'cajon'), lineas: fin === 'contencion' ? VAGON.cajonContencion : VAGON.cajonEliminacion,
    despues: {
      tipo: 'pregunta', titulo: 'Cajón del Relojero', texto: VAGON.releer,
      opciones: [
        { texto: 'Releer el expediente', detalle: 'Cómo acabó Brumalta', hacer: () => ({ partida: conMarca(partida, 'cajon'), nombre: '', lineas: [], despues: { tipo: 'expediente', zona: 'brumalta' } }) },
        dejarlo('Cerrar el cajón'),
      ],
    },
  };
};

/** Contenida, su carpeta. Eliminada, el hueco y el informe: se lee y se deja, que no da nada. */
const cajonZona: Hacer = ({ partida }) => {
  const fin = partida.desenlace!;
  return {
    partida, lineas: VAGON.cajonZona[fin],
    ...(fin === 'eliminacion' && {
      despues: {
        tipo: 'pregunta', titulo: 'Cajón de la Clasificadora', texto: VAGON.releerZona,
        opciones: [
          { texto: 'Leer el informe', detalle: 'Cómo acabó el puesto', hacer: () => ({ partida, nombre: '', lineas: [], despues: { tipo: 'expediente', zona: 'clasificadora' } }) },
          dejarlo('Cerrar el cajón'),
        ],
      },
    }),
  };
};

const puertaVagon: Hacer = (c) => {
  const { partida } = c;
  if (partida.desenlace) return { partida, lineas: VAGON.puertaSalida };
  if (!partida.resueltos.includes('maleta-ajena')) {
    return { partida, lineas: VAGON.maletaBloquea, despues: { tipo: 'combate', encuentro: 'maleta-ajena' } };
  }
  return viajar('puesto', ANDEN, VAGON.bajar)({ ...c, partida: { ...partida, fase: 'investigacion' } });
};

const tren: Hacer = ({ partida }) => (partida.marcas.includes('lista')
  ? { partida: { ...en(partida, 'vagon', { tileX: 22, tileY: 4 }), fase: 'salida' }, lineas: TREN_ESPERA.sube, despues: { tipo: 'viaje' } }
  : { partida, lineas: TREN_ESPERA.faltaLista });

/** La primera vez, además, el hueco del trío. Lo que se apunta es lo de siempre. */
const maletaFluxor: Hacer = (c) => apuntar('manana', [
  ...MALETAS.fluxor, SIEMPRE_IGUAL, ...(c.partida.pistas.includes('manana') ? [] : ESCENAS_TRIO.nombre),
])(c);

export const HACER_CLASIFICADORA: Record<MapaZona2, Record<string, Hacer>> = {
  vagon: {
    puerta: puertaVagon, 'cajon-relojero': cajon,
    'cajon-clasificadora': cajonZona,
    expediente: ({ partida }) => ({ partida: { ...partida, fase: 'cerrada' }, lineas: [], despues: { tipo: 'expediente', zona: 'clasificadora' } }),
  },
  puesto: {
    torno, consigna, escaleras, tren,
    jefe: segun(apuntar('reclamar', [...PUESTO.jefe, PUESTO.jefeMaleta]), () => [DESPUES_PUESTO.jefe]),
    'maleta-jefe': decir(PUESTO.maletaJefe),
    hija: segun(apuntar('tazas', [...PUESTO.hija, ...PUESTO.hijaAltavoz]), () => [DESPUES_PUESTO.hija, DESPUES_PUESTO.altavoces]),
    tazas: segun(decir(PUESTO.tazas), () => ['En la barra hay marcas redondas de dos tazas. Ya no están las tazas.']),
    varela: segun(({ partida }) => ({ partida, lineas: partida.marcas.includes('traslado') ? VARELA_A_SALVO : PUESTO.maletaVarela }),
      (fin) => DESPUES_PUESTO[fin].varela),
    padre: urnas,
    campamento: alCampamento, muelles: porton, cocina: porLaCocina,
    cafe: ({ partida }) => ({ partida, lineas: [], despues: { tipo: 'posada' } }),
    objetos: ({ partida }) => ({ partida, lineas: [], despues: { tipo: 'tienda' } }),
    cartel: apuntar('cartel', PUESTO.cartel),
    norma: apuntar('norma', PUESTO.norma),
    'puerta-maletas': viajar('maletas', MAPAS.maletas.entrada),
    'maleta-iniciales': ({ partida }) => ({ partida: conMarca(partida, 'lista'), lineas: partida.marcas.includes('lista') ? LISTA_DESPUES : LISTA }),
  },
  ...HACER_CIUDAD,
  campamento: {
    ...HACER_CIUDAD.campamento,
    'familia-1987': tarjeta('familia-1987', PUESTO.familia1987),
    'familia-manana': tarjeta('familia-manana', PUESTO.familiaManana),
    'familia-pendiente': tarjeta('familia-pendiente', PUESTO.familiaPendiente),
  },
  maletas: {
    salida: viajar('puesto', FRENTE_MALETAS),
    monton: segun(decir(MALETAS.monton), (fin) => [DESPUES_PUESTO[fin].maletas]),
    'maleta-respira': segun(decir(MALETAS.respira), (fin) => [DESPUES_PUESTO[fin].maletas]),
    'maleta-practica': segun(decir(MALETAS.practica), (fin) => [DESPUES_PUESTO[fin].maletas]),
    'maleta-fluxor': segun(maletaFluxor, (fin) => [DESPUES_PUESTO[fin].fluxor]),
  },
  ...Object.fromEntries(TRAMOS.map((id, n) => [id, tramo(n)])) as Record<IdTramo, Record<string, Hacer>>,
  clasificadora: { salida: viajar('laberinto-6', { tileX: 10, tileY: 5 }), 'jefe-zona': umbral },
};

// ---------- Al llegar ----------

/** Lo que se cuenta solo al aparecer en un sitio. Lo que es largo se repite si se recarga a medias. */
export function alLlegarClasificadora(partida: Partida): Suceso | null {
  const { mapa, fase, marcas, desenlace } = partida;
  if (mapa === 'vagon' && fase === 'llegada' && !marcas.includes('megafonia')) {
    const parada = conMarca(partida, 'parada');
    const sigue: Suceso = { partida: parada, nombre: MEGAFONIA, lineas: MEGAFONIA_LLEGADA, alLeer: conPista(conMarca(parada, 'megafonia'), 'premium') };
    if (marcas.includes('parada')) return sigue;
    return { partida, nombre: 'Vagón Archivo', lineas: CONVERSACION_VAGON[partida.casos.brumalta!.desenlace], despues: { tipo: 'paron', sigue } };
  }
  if (mapa === 'puesto' && !desenlace && !marcas.includes('informe')) {
    return { partida, nombre: 'Andén', lineas: [INFORME_SALE, ...AL_BAJAR], alLeer: conMarca(partida, 'informe') };
  }
  if (mapa === 'puesto' && fase === 'resuelta' && desenlace && !marcas.includes('despues')) {
    const contado = conMarca(partida, 'despues');
    const { llegada } = DESPUES_PUESTO[desenlace];
    if (desenlace === 'contencion') return { partida, nombre: 'El puesto', lineas: llegada, alLeer: contado };
    const sigue: Suceso = { partida, nombre: 'Altavoces', lineas: DESPUES_PUESTO.eliminacion.altavoz, alLeer: contado };
    return { partida, nombre: 'El puesto', lineas: llegada, despues: { tipo: 'silencio', milisegundos: 3600, mira: DESPERTAR_PUESTO, sigue } };
  }
  // Quien ya había firmado antes de que existiera el traslado lo ve al volver.
  if (mapa === 'puesto' && faltaRetirada(partida)) return { partida, nombre: 'El puesto', lineas: [], despues: retirar(partida) };
  const ciudad = alLlegarCiudad(partida);
  if (ciudad) return ciudad;
  const cola = colaDe(partida);
  if (cola && (TRAMOS as readonly string[]).includes(mapa)) return { partida, nombre: 'Pasillo', lineas: [], despues: { tipo: 'combate', encuentro: cola } };
  const n = (TRAMOS as readonly string[]).indexOf(mapa);
  if (n < 0 || marcas.includes(mapa)) return null;
  return { partida: conMarca(partida, mapa), nombre: `Letrero · Pasillo ${n + 1}`, lineas: [ENIGMAS[n].enigma] };
}

/** Lo que un combate de la zona deja hecho además de lo de siempre. */
export function trasPelea(partida: Partida, encuentro: string, ganado: boolean): Partida {
  const sinCola = sinMarca(partida, colado(encuentro));
  return encuentro === 'reclamacion' && ganado ? sinMarca(sinCola, ERROR) : sinCola;
}

/** El siguiente paso. Va en pantalla. */
export function objetivoClasificadora(partida: Partida): string {
  const { fase, mapa, marcas, pistas, resueltos } = partida;
  const tiene = (m: string) => marcas.includes(m);
  switch (fase) {
    case 'llegada':
      return !tiene('megafonia') ? 'De camino al siguiente archivo'
        : resueltos.includes('maleta-ajena') ? 'El tren ha parado. La puerta, al final del vagón' : 'Una maleta que no es vuestra tapa la puerta';
    case 'investigacion':
      if (!tiene('torno')) return 'Al torno del control, en mitad del andén';
      if (!tiene('llave')) return 'La llave de las escaleras está en la consigna';
      if (trasladoPendiente(partida)) return objetivoTraslado(partida);
      if (!pistas.includes('reclamar')) return 'Falta oír al jefe de estación';
      if (!pistas.includes('tazas')) return 'Falta oír a la hija, en el café';
      return 'Las escaleras, al pie de la máquina';
    case 'archivo': {
      const n = (TRAMOS as readonly string[]).indexOf(mapa);
      if (oyeVoces(partida)) return 'Oís voces: curaos en el café o con un tónico';
      return n >= 0 ? `Clasificación · Pasillo ${n + 1} de ${TRAMOS.length}`
        : mapa === 'clasificadora' ? 'Hay alguien hablándole a un micrófono' : 'Las escaleras, al pie de la máquina';
    }
    case 'resuelta':
      return !tiene('paso') ? 'De vuelta al tren, por el control' : tiene('lista') ? 'El tren espera en el andén' : 'Queda un bulto en el andén';
    case 'salida': return 'Hay algo en vuestro asiento';
    default: return 'El puesto, terminado';
  }
}
