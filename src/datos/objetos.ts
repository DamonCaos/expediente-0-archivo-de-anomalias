import type { Objeto, Uso } from '../combate/tipos';

/** Consumibles: lo que hacen, dónde se pueden gastar y lo que cuestan en la tienda. */
export const OBJETOS: Objeto[] = [
  { id: 'pocion', nombre: 'Poción', precio: 25, uso: 'ambos', descripcion: 'Recupera hasta 40 PV.', efectos: [{ tipo: 'curar-pv', base: 40 }] },
  { id: 'tonico-cordura', nombre: 'Tónico de cordura', precio: 30, uso: 'ambos', descripcion: 'Recupera hasta 35 de cordura y quita la locura.', efectos: [{ tipo: 'curar-cordura', base: 35 }] },
  { id: 'botiquin', nombre: 'Botiquín', precio: 20, uso: 'ambos', descripcion: '+15 PV. En combate quita ceguera, mudez, veneno y trámite.', efectos: [{ tipo: 'quitar-estados' }, { tipo: 'curar-pv', base: 15 }] },
];

export const objetoPorId = (id: string): Objeto | undefined => OBJETOS.find((o) => o.id === id);

/** ¿Se puede gastar ahí? */
export const sirveEn = (id: string, donde: Extract<Uso, 'mapa' | 'combate'>): boolean => {
  const uso = objetoPorId(id)?.uso;
  return uso === 'ambos' || uso === donde;
};
