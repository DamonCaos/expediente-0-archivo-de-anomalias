/** La hoja que se lee al cerrar cada zona, y que se puede releer después. */
import type { Desenlace } from '../historia/tipos';
import type { IdZona } from '../mapa/tipos';
import { EXPEDIENTE_FINAL, FECHA_BILLETE, FECHA_EXPEDIENTE } from './guion';
import { HOJA_PUESTO } from './guion-clasificadora';

export interface Dato { rotulo: string; valor: string }

export interface Hoja {
  titulo: string;
  /** Arriba a la derecha, tachada: se tiene que poder leer debajo. */
  tachado?: string;
  /** Dos datos a la misma altura, grandes: para compararlos. */
  destacados: [Dato, Dato];
  /** El primero de los destacados, en rojo. */
  enRojo?: true;
  sujetos: string;
  lugar: string;
  hechos: string;
  ultimo: Dato;
  /** Lo que se cuenta antes de dejarla en las manos de quien juega: la primera, aún cerrada. */
  narrador: string[];
  /** Lo que pone al pie de la pantalla, fuera del papel. */
  cierre: string;
  resultado: string;
}

/** `fin`: cómo acabó esa zona. `antes`: cómo acabó la anterior, si la hubo. */
export const HOJAS: Record<IdZona, (fin: Desenlace, antes?: Desenlace) => Hoja> = {
  brumalta: (fin) => ({
    titulo: EXPEDIENTE_FINAL.titulo, tachado: EXPEDIENTE_FINAL.clase, enRojo: true,
    destacados: [{ rotulo: 'Fecha del expediente', valor: FECHA_EXPEDIENTE }, { rotulo: 'Fecha del billete', valor: FECHA_BILLETE }],
    sujetos: EXPEDIENTE_FINAL.sujetos, lugar: EXPEDIENTE_FINAL.lugar, hechos: EXPEDIENTE_FINAL.hechos[fin],
    ultimo: { rotulo: 'Procedimiento', valor: EXPEDIENTE_FINAL.procedimiento },
    narrador: EXPEDIENTE_FINAL.narrador,
    cierre: 'Brumalta, acto I', resultado: fin === 'eliminacion' ? 'Relojero eliminado' : 'Relojero contenido',
  }),
  clasificadora: (fin, antes) => ({
    titulo: HOJA_PUESTO.titulo,
    destacados: [
      { rotulo: 'Al llegar', valor: antes === 'eliminacion' ? 'BULTOS: 3' : 'VIAJEROS: 4' },
      { rotulo: 'Al salir', valor: fin === 'eliminacion' ? 'SIN CONTAR' : 'SIN CLASIFICAR' },
    ],
    sujetos: HOJA_PUESTO.sujetos, lugar: HOJA_PUESTO.lugar, hechos: HOJA_PUESTO.hechos[fin],
    ultimo: { rotulo: 'Siguiente destino', valor: HOJA_PUESTO.siguiente },
    narrador: HOJA_PUESTO.narrador,
    cierre: 'La Clasificadora, acto I', resultado: fin === 'eliminacion' ? 'Clasificadora eliminada' : 'Clasificadora contenida',
  }),
};
