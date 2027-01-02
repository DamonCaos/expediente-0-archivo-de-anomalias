/**
 * El campamento, los muelles y la cinta, paso a paso: los vecinos, la familia
 * Ibarra y el traslado de la maleta de Varela. Lógica pura, como lo demás de
 * la zona; clasificadora.ts la junta con el puesto y el laberinto.
 */
import { COCINA, ENTRADA_CAMPAMENTO, ENTRADA_CINTA, ENTRADA_MUELLES, FRENTE_BAJADA } from '../datos/ciudad';
import {
  BUENA, CAMPAMENTO, CINTA, DESPUES_CAMPAMENTO, FAMILIA_IBARRA, MUELLES, RETIRADA, type IdBoca, type IdBulto,
} from '../datos/guion-ciudad';
import { MEGAFONIA } from '../datos/guion-clasificadora';
import { ESCENAS_TRIO } from '../datos/guion-trio';
import type { Partida } from '../progreso/progreso';
import {
  FRENTE_CAMPAMENTO, FRENTE_COCINA, FRENTE_PORTON, GUARDA, trasladoPendiente, type MapaCiudad,
} from './cosas-ciudad';
import { apuntar, conMarca, conPista, decir, dejarlo, segun, viajar, type Hacer, type Linea, type Opcion, type Suceso } from './pasos';

/** La maleta de Varela espera en el andén, a la sombra de la valla. */
const MALETA_VARELA = { tileX: 22, tileY: 17 };

// ---------- La retirada ----------

/** Al firmar, PEC limpia el andén: se le ve llevarse a Varela. Recargar a medias lo repite; leído, no vuelve. */
export const retirar = (partida: Partida): NonNullable<Suceso['despues']> => ({
  tipo: 'silencio', milisegundos: 1400, mira: MALETA_VARELA,
  sigue: { partida, nombre: MEGAFONIA, lineas: RETIRADA, alLeer: conPista(conMarca(partida, 'retirada'), 'ritmo') },
});

// ---------- El campamento ----------

/** Lo que dice un vecino: antes de resolver la zona y después. */
const vecino = (id: 'guarda' | 'tacha'): Hacer => segun(decir(CAMPAMENTO[id]), (fin) => DESPUES_CAMPAMENTO[fin][id]);

const conPrisa: Hacer = segun(({ partida }) => {
  const { marcas } = partida;
  if (marcas.includes('traslado')) return { partida, lineas: CAMPAMENTO.prisaDespues };
  return { partida: conMarca(partida, 'albaranes'), lineas: marcas.includes('albaranes') ? CAMPAMENTO.prisaOtraVez : CAMPAMENTO.prisa };
}, (fin) => DESPUES_CAMPAMENTO[fin].prisa);

/** La primera vez, detrás de lo que se ve, el hueco del trío. */
const buzon: Hacer = segun(({ partida }) => ({
  partida: conMarca(partida, 'buzon'),
  lineas: partida.marcas.includes('buzon') ? CAMPAMENTO.buzon : [...CAMPAMENTO.buzon, ...ESCENAS_TRIO.generacion],
}), (fin) => DESPUES_CAMPAMENTO[fin].buzon);

/** La escena del torno: el padre, los abuelos y la puerta que solo se abre a uno de los tres. */
export const urnas: Hacer = ({ partida }) => ({ partida, lineas: FAMILIA_IBARRA.urnas, alLeer: conMarca(partida, 'urnas') });

const ibarra = (quien: 'madre' | 'hijo' | 'hija'): Hacer => ({ partida }) =>
  ({ partida, lineas: FAMILIA_IBARRA[quien][partida.marcas.includes('urnas') ? 'vuelta' : 'antes'] });

// ---------- La cinta ----------

const IDS_BULTO = Object.keys(CINTA.bultos) as IdBulto[];
const IDS_BOCA = Object.keys(CINTA.bocas) as IdBoca[];
const enPalanca = (partida: Partida, lineas: Linea[], despues?: Suceso['despues']): Suceso => ({ partida, nombre: 'Palanca del desvío', lineas, despues });

/** Un bulto y una boca. Equivocarse no cuesta: la cinta da la vuelta y se prueba otra vez. */
export function desviar(partida: Partida, bulto: IdBulto, boca: IdBoca): Suceso {
  if (bulto === BUENA.bulto && boca === BUENA.boca) return enPalanca(conMarca(partida, 'traslado'), CINTA.acierto);
  const { fallo } = CINTA;
  return enPalanca(partida, [boca !== BUENA.boca ? fallo[boca as 'roja' | 'azul'] : fallo[bulto as 'izquierda' | 'derecha']]);
}

const palanca: Hacer = ({ partida }) => {
  if (partida.desenlace) return { partida, lineas: CINTA.despues[partida.desenlace] };
  if (!trasladoPendiente(partida)) return { partida, lineas: CINTA.palancaDespues };
  const cualBoca = (bulto: IdBulto): Suceso => enPalanca(partida, [], {
    tipo: 'pregunta', titulo: `${CINTA.bultos[bulto].nombre} · Desvío`, texto: CINTA.queBoca,
    opciones: [
      ...IDS_BOCA.map((id): Opcion => ({
        // Adónde da cada una se ve desde la calle: aquí solo se recuerda lo que se ha mirado.
        texto: CINTA.bocas[id].nombre, detalle: partida.marcas.includes(`boca-${id}`) ? CINTA.bocas[id].da : CINTA.sinVer,
        hacer: () => desviar(partida, bulto, id),
      })),
      dejarlo(),
    ],
  });
  return {
    partida, lineas: [],
    despues: {
      tipo: 'pregunta', titulo: 'Palanca del desvío', texto: CINTA.queBulto,
      opciones: [
        ...IDS_BULTO.map((id): Opcion => ({ texto: CINTA.bultos[id].nombre, detalle: CINTA.bultos[id].detalle, hacer: () => cualBoca(id) })),
        dejarlo(),
      ],
    },
  };
};

const cocina: Hacer = (c) => viajar('puesto', FRENTE_COCINA, c.partida.marcas.includes('cocina') ? [] : CINTA.cocinaAbre)(
  { ...c, partida: conMarca(c.partida, 'cocina') });

// ---------- Por sitios ----------

export const HACER_CIUDAD: Record<MapaCiudad, Record<string, Hacer>> = {
  campamento: {
    salida: viajar('puesto', FRENTE_CAMPAMENTO),
    'guarda-sitios': vecino('guarda'), 'tacha-turnos': vecino('tacha'), 'con-prisa': conPrisa,
    cola: segun(decir(CAMPAMENTO.cola), (fin) => DESPUES_CAMPAMENTO[fin].cola),
    olla: decir(CAMPAMENTO.olla),
    buzon,
    madre: segun(ibarra('madre'), (fin) => FAMILIA_IBARRA.despues[fin].madre),
    padre: segun(decir(FAMILIA_IBARRA.padre), (fin) => FAMILIA_IBARRA.despues[fin].padre),
    hijo: ibarra('hijo'), 'hija-pequena': ibarra('hija'),
    solicitud: apuntar('solicitud', FAMILIA_IBARRA.solicitud),
    tumbas: ({ partida }) => ({ partida, lineas: partida.marcas.includes('urnas') ? FAMILIA_IBARRA.tumbasVuelta : FAMILIA_IBARRA.tumbas }),
  },
  muelles: {
    salida: viajar('puesto', FRENTE_PORTON),
    bajada: (c) => {
      const { marcas, desenlace } = c.partida;
      if (!marcas.includes('retirada') && !desenlace) return { partida: c.partida, lineas: MUELLES.bajadaCerrada };
      return viajar('cinta', ENTRADA_CINTA, marcas.includes('bajada') ? [] : MUELLES.baja)({ ...c, partida: conMarca(c.partida, 'bajada') });
    },
    ...Object.fromEntries(IDS_BOCA.map((id): [string, Hacer] => [`boca-${id}`, ({ partida }) =>
      ({ partida: conMarca(partida, `boca-${id}`), lineas: MUELLES.bocas[id] })])),
    'aviso-equipaje': apuntar('equipaje', MUELLES.aviso),
    acompanado: segun(decir(MUELLES.acompanado), (fin) => MUELLES.acompanadoDespues[fin]),
  },
  cinta: {
    salida: viajar('muelles', FRENTE_BAJADA),
    cocina, palanca,
    ...Object.fromEntries(IDS_BULTO.map((id): [string, Hacer] => [`bulto-${id}`, ({ partida }) =>
      ({ partida: conMarca(partida, `bulto-${id}`), lineas: CINTA.bultos[id].texto })])),
  },
};

/** La ventanilla de los muelles y la puerta de la cocina, desde el puesto. */
export const porton: Hacer = (c) => {
  const { marcas } = c.partida;
  if (!marcas.includes('albaranes') && !c.partida.desenlace) return { partida: c.partida, lineas: MUELLES.cerrada };
  return viajar('muelles', ENTRADA_MUELLES, marcas.includes('porton') ? [] : MUELLES.abre)({ ...c, partida: conMarca(c.partida, 'porton') });
};
export const porLaCocina: Hacer = viajar('cinta', COCINA);
export const alCampamento: Hacer = viajar('campamento', ENTRADA_CAMPAMENTO);

/** Lo que se cuenta al llegar a estos tres sitios, una vez. */
export function alLlegarCiudad(partida: Partida): Suceso | null {
  const { mapa, marcas, resueltos, desenlace } = partida;
  if (desenlace) return null;
  const una = (marca: string, nombre: string, lineas: Linea[]): Suceso | null =>
    (marcas.includes(marca) ? null : { partida: conMarca(partida, marca), nombre, lineas });
  if (mapa === 'campamento') return una('llegada-campamento', 'El campamento', CAMPAMENTO.llega);
  if (mapa !== 'cinta' || !trasladoPendiente(partida)) return null;
  return resueltos.includes(GUARDA) ? una('cinta-parada', 'Pasillo de la cinta', CINTA.para) : una('llegada-cinta', 'Pasillo de la cinta', CINTA.llega);
}

/** El siguiente paso mientras Varela va por la cinta. */
export function objetivoTraslado({ mapa, marcas, resueltos }: Partida): string {
  if (!marcas.includes('albaranes')) return 'PEC se lleva a Varela. Preguntad en el campamento';
  if (mapa === 'muelles') return 'Las bocas de la cinta, y la puerta oscura';
  if (mapa !== 'cinta') return 'La cinta se mete en los muelles, al este';
  return resueltos.includes(GUARDA) ? 'Tres maletas iguales. En una va el señor Varela' : 'Alguien guarda la palanca de la cinta';
}
