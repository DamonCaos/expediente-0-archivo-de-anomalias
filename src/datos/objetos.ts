import type { Objeto, Uso } from '../combate/tipos';

/** Consumibles: lo que hacen, dónde se pueden gastar y lo que cuestan en la tienda. */
export const OBJETOS: Objeto[] = [
  { id: 'pocion', nombre: 'Poción', precio: 25, uso: 'ambos', descripcion: 'Recupera hasta 40 PV.', efectos: [{ tipo: 'curar-pv', base: 40 }] },
  { id: 'tonico-cordura', nombre: 'Tónico de cordura', precio: 30, uso: 'ambos', descripcion: 'Recupera hasta 35 de cordura y quita la locura.', efectos: [{ tipo: 'curar-cordura', base: 35 }] },
  { id: 'botiquin', nombre: 'Botiquín', precio: 20, uso: 'ambos', descripcion: '+15 PV. En combate quita ceguera, mudez, veneno y trámite.', efectos: [{ tipo: 'quitar-estados' }, { tipo: 'curar-pv', base: 15 }] },
  // Provisional: el nombre, el precio y con cuánto levanta.
  { id: 'sales', nombre: 'Sales de amoníaco', precio: 40, uso: 'ambos', descripcion: 'Levanta a quien ha caído, con un tercio de sus PV.', efectos: [{ tipo: 'reanimar', parte: 1 / 3 }] },
];

export const objetoPorId = (id: string): Objeto | undefined => OBJETOS.find((o) => o.id === id);

/** ¿Es para quien ha caído? Lo demás solo sirve a quien sigue en pie. */
export const esParaCaidos = (id: string): boolean => Boolean(objetoPorId(id)?.efectos.some((e) => e.tipo === 'reanimar'));

/** Con cuántos PV se levanta alguien. */
export const pvAlLevantar = (pvMax: number, parte: number): number => Math.max(1, Math.round(pvMax * parte));

/** ¿Se puede gastar ahí? */
export const sirveEn = (id: string, donde: Extract<Uso, 'mapa' | 'combate'>): boolean => {
  const uso = objetoPorId(id)?.uso;
  return uso === 'ambos' || uso === donde;
};
