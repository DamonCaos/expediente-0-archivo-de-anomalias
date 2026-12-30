import type { Objeto } from '../combate/tipos';

/** Consumibles: lo que hacen en combate y lo que cuestan en la tienda. */
export const OBJETOS: Objeto[] = [
  { id: 'pocion', nombre: 'Poción', precio: 25, descripcion: 'Restaura 40 PV en combate.', efectos: [{ tipo: 'curar-pv', base: 40 }] },
  { id: 'tonico-cordura', nombre: 'Tónico de cordura', precio: 30, descripcion: 'Restaura 35 de cordura y cura la locura.', efectos: [{ tipo: 'curar-cordura', base: 35 }] },
];

export const objetoPorId = (id: string): Objeto | undefined => OBJETOS.find((o) => o.id === id);
