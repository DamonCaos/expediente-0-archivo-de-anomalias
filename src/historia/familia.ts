/**
 * La familia que no quiso pasar: lo que hace falta saber antes de firmar por
 * ellos, las tres salidas, y lo que dicen después. Es opcional: no da premio,
 * no cambia el final de la zona y no hace falta para nada.
 */
import { FAMILIA_IBARRA } from '../datos/guion-ciudad';
import {
  ANTES_DE_DECIDIR, DUPLICADOS, SALIDAS, VIDA_IBARRA, type Decision, type IdIbarra,
} from '../datos/guion-familia';
import { REACCIONES } from '../datos/guion-trio';
import type { Partida } from '../progreso/progreso';
import { DECISIONES, estadoDe, marcaDe } from './cosas-familia';
import { apuntar, conMarca, dejarlo, type Hacer, type Linea, type Opcion, type Suceso } from './pasos';

const NOMBRE = 'Familia Ibarra';

/** Qué falta para que se pueda firmar una salida. */
export function falta(p: Partida, d: Decision): boolean {
  if (d === 'facturar') return !p.pistas.includes('equipaje');
  return d === 'duplicados' && !p.marcas.includes('ibarra-impreso');
}

/** Lo que dice cada hijo y lo que cuesta, entero, antes de firmar. Firmado, no se deshace; leído a medias, se repite. */
function proponer(partida: Partida, d: Decision): Suceso {
  const { texto, antes, coste, firmado } = SALIDAS[d];
  return {
    partida, nombre: NOMBRE, lineas: [...antes, ...coste],
    despues: {
      tipo: 'pregunta', titulo: texto, texto: coste[0], sinVuelta: true,
      opciones: [
        {
          texto: ANTES_DE_DECIDIR.firmar, detalle: 'No se deshace',
          hacer: () => ({ partida, nombre: NOMBRE, lineas: [...firmado, ...REACCIONES.familia[d]], alLeer: conMarca(partida, marcaDe(d)) }),
        },
        { texto: ANTES_DE_DECIDIR.noFirmar, detalle: 'Volver a pensarlo', cancela: true, hacer: () => decidir(partida) },
      ],
    },
  };
}

const decidir = (partida: Partida): Suceso => ({
  partida, nombre: NOMBRE, lineas: [],
  despues: {
    tipo: 'pregunta', titulo: ANTES_DE_DECIDIR.titulo, texto: ANTES_DE_DECIDIR.texto,
    opciones: [
      ...DECISIONES.map((d): Opcion => ({
        texto: SALIDAS[d].texto, detalle: falta(partida, d) ? SALIDAS[d].falta : SALIDAS[d].detalle, activo: !falta(partida, d),
        hacer: () => proponer(partida, d),
      })),
      { ...dejarlo(ANTES_DE_DECIDIR.aunNo.texto), detalle: ANTES_DE_DECIDIR.aunNo.detalle },
    ],
  },
});

/** Con los dos hijos oídos, cada uno por su lado, y la solicitud leída, pide que alguien firme. */
const madre: Hacer = ({ partida }) => {
  const { marcas, pistas } = partida;
  const { antes, vuelta } = FAMILIA_IBARRA.madre;
  if (!marcas.includes('urnas')) return { partida, lineas: antes };
  const ya = marcas.includes('oida-madre');
  const oida = conMarca(partida, 'oida-madre');
  const cuenta: Linea[] = ya ? [] : vuelta;
  if (!marcas.includes('oido-hijo') || !marcas.includes('oida-hija')) return { partida: oida, lineas: [...cuenta, ...ANTES_DE_DECIDIR.faltanHijos] };
  if (!pistas.includes('solicitud')) return { partida: oida, lineas: [...cuenta, ...ANTES_DE_DECIDIR.faltaSolicitud] };
  return { partida: oida, lineas: [...cuenta, ...ANTES_DE_DECIDIR.pregunta], despues: decidir(oida).despues };
};

const hijo: Hacer = ({ partida }) => {
  const { antes, vuelta } = FAMILIA_IBARRA.hijo;
  if (!partida.marcas.includes('urnas')) return { partida, lineas: antes };
  const oido = conMarca(partida, 'oido-hijo');
  return partida.pistas.includes('solicitud')
    ? { partida: conMarca(oido, 'ibarra-impreso'), lineas: [...vuelta, ...DUPLICADOS] } : { partida: oido, lineas: vuelta };
};
const hija: Hacer = ({ partida }) => {
  const { antes, vuelta } = FAMILIA_IBARRA.hija;
  return partida.marcas.includes('urnas') ? { partida: conMarca(partida, 'oida-hija'), lineas: vuelta } : { partida, lineas: antes };
};

/** Lo de siempre mientras no haya nada decidido. Sin haberse enterado de lo suyo, después del jefe nadie le atribuye nada al grupo. */
const DE_SIEMPRE: Partial<Record<IdIbarra, Hacer>> = {
  madre: (c) => (c.partida.desenlace ? { partida: c.partida, lineas: FAMILIA_IBARRA.despues[c.partida.desenlace].madre } : madre(c)),
  padre: ({ partida }) => ({ partida, lineas: partida.desenlace ? FAMILIA_IBARRA.despues[partida.desenlace].padre : FAMILIA_IBARRA.padre }),
  hijo, 'hija-pequena': hija,
  solicitud: apuntar('solicitud', FAMILIA_IBARRA.solicitud),
  tumbas: ({ partida }) => ({ partida, lineas: partida.marcas.includes('urnas') ? FAMILIA_IBARRA.tumbasVuelta : FAMILIA_IBARRA.tumbas }),
};
/** Lo que se lee de ellos en cualquier mapa: lo decidido manda; si no, lo de siempre. */
export const ibarra = (id: IdIbarra): Hacer => (c) => {
  const de = estadoDe(c.partida);
  const suyo = de && VIDA_IBARRA[de.estado][de.momento]?.[id];
  return suyo ? { partida: c.partida, lineas: suyo } : DE_SIEMPRE[id]!(c);
};
export const HACER_IBARRA = (...ids: IdIbarra[]): Record<string, Hacer> => Object.fromEntries(ids.map((id) => [id, ibarra(id)]));
