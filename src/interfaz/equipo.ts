/**
 * Lo que se lee al elegir equipo, en la tienda y en Grupo › Agentes. Es la
 * misma lista en los dos sitios: en la tienda se puede comprar lo que
 * falta y en Agentes solo se ve dónde está. Texto puro, con tests.
 */
import { CATALOGO_EQUIPO, type RanuraEquipo } from '../datos/equipo';
import { precioPara, type Partida } from '../progreso/progreso';

export interface FichaPieza {
  id: string;
  texto: string;
  detalle: string;
  /** Qué pasa al tocarla; null si ya está puesta o no se puede. */
  gesto: 'poner' | 'comprar' | null;
}

export function fichasPiezas(
  partida: Partida, personajeId: string, ranura: RanuraEquipo, enTienda: boolean,
): FichaPieza[] {
  const puesta = partida.grupo.find((p) => p.id === personajeId)!.equipo[ranura];
  return CATALOGO_EQUIPO.filter((p) => p.personajeId === personajeId && p.ranura === ranura).map((p) => {
    const precio = precioPara(partida, p.precio);
    const suya = partida.equipoPoseido.includes(p.id);
    const [estado, gesto]: [string, FichaPieza['gesto']] = p.id === puesta ? ['Puesta', null]
      : suya ? ['En la bolsa', 'poner']
        : enTienda ? [`${precio} monedas`, partida.dinero >= precio ? 'comprar' : null]
          : ['En la tienda', null];
    return { id: p.id, texto: p.nombre, detalle: `${estado}. ${p.descripcion}`, gesto };
  });
}
