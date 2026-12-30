import type { Elemento } from '../combate/tipos';

/**
 * Los elementos del Archivo. Cuánto le afecta cada uno a una anomalía va
 * en su ficha (`afinidad`): 1,5 lo teme, 0,5 lo resiste.
 */
export const ELEMENTOS: Record<Elemento, string> = {
  plomo: 'el plomo',
  lacre: 'el lacre',
  fuego: 'el fuego',
  tinta: 'la tinta',
  umbra: 'la umbra',
};

export const TEME = 1.5;
export const RESISTE = 0.5;

const enumerar = (lista: string[]): string => (lista.length < 2 ? lista.join('')
  : `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`);

/** «Teme el lacre y resiste el fuego», con lo que se sepa. Vacío si nada. */
export function describirAfinidad(afinidad: Partial<Record<Elemento, number>>, conocidos: Elemento[]): string {
  const los = (cumple: (n: number) => boolean) =>
    enumerar(conocidos.filter((e) => cumple(afinidad[e] ?? 1)).map((e) => ELEMENTOS[e]));
  const teme = los((n) => n > 1);
  const resiste = los((n) => n < 1);
  return enumerar([teme && `teme ${teme}`, resiste && `resiste ${resiste}`].filter(Boolean))
    .replace(/^./, (c) => c.toUpperCase());
}
