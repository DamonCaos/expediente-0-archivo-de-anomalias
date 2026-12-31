/**
 * Gastar la bolsa andando, desde Grupo › Objetos. Los efectos son los de
 * src/datos/objetos.ts, los mismos que en combate; aquí se aplican a la
 * partida, donde no hay turnos, ni estados, ni protocolo. Puro, con tests.
 */
import type { Efecto } from '../combate/tipos';
import { objetoPorId, sirveEn } from '../datos/objetos';
import { nombreDe } from '../datos/personajes';
import { estadisticasDe, type Partida, type PersonajeGuardado } from './progreso';

type Recursos = Pick<PersonajeGuardado, 'pv' | 'pm' | 'cordura'>;

export interface Prueba {
  /** Por qué no se puede gastar; null si se puede. */
  motivo: string | null;
  antes: Recursos;
  despues: Recursos;
}

/** Lo que cada efecto hace andando. El que no está aquí, no hace nada fuera de un combate. */
const ANDANDO: { [T in Efecto['tipo']]?: (e: Extract<Efecto, { tipo: T }>, p: PersonajeGuardado) => void } = {
  'curar-pv': (e, p) => { p.pv = Math.min(estadisticasDe(p).pvMax, p.pv + e.base); },
  // La locura no se guarda: sale de tener la cordura a cero al empezar un combate.
  'curar-cordura': (e, p) => { p.cordura = Math.min(estadisticasDe(p).corduraMax, p.cordura + e.base); },
};

const recursos = ({ pv, pm, cordura }: PersonajeGuardado): Recursos => ({ pv, pm, cordura });

/** Qué pasaría al dárselo. No gasta nada. */
export function probarObjeto(partida: Partida, objetoId: string, personajeId: string): Prueba {
  const objeto = objetoPorId(objetoId);
  const quien = partida.grupo.find((p) => p.id === personajeId);
  if (!objeto || !quien) return { motivo: 'Eso no está en la bolsa.', antes: { pv: 0, pm: 0, cordura: 0 }, despues: { pv: 0, pm: 0, cordura: 0 } };
  const antes = recursos(quien);
  const no = (motivo: string): Prueba => ({ motivo, antes, despues: antes });
  if (!(partida.inventario.find((o) => o.id === objetoId)?.cantidad ?? 0)) return no(`${objeto.nombre}: no queda ninguna unidad.`);
  if (!sirveEn(objetoId, 'mapa')) return no(objeto.uso === 'caso' ? 'Es del caso: no se gasta.' : 'Solo sirve en combate.');
  const nombre = nombreDe(personajeId);
  if (quien.pv <= 0) return no(`${nombre} está fuera de combate. Esto no levanta a nadie: la posada, sí.`);
  const copia = { ...quien };
  for (const e of objeto.efectos) (ANDANDO[e.tipo] as ((e: Efecto, p: PersonajeGuardado) => void) | undefined)?.(e, copia);
  const despues = recursos(copia);
  if (despues.pv === antes.pv && despues.cordura === antes.cordura && despues.pm === antes.pm) {
    return no(`A ${nombre} no le haría nada: no se gasta.`);
  }
  return { motivo: null, antes, despues };
}

/** Lo que se recupera, dicho: «+26 PV, +12 de cordura». */
export const loQueSube = ({ antes, despues }: Prueba): string => [
  [despues.pv - antes.pv, 'PV'], [despues.pm - antes.pm, 'PM'], [despues.cordura - antes.cordura, 'de cordura'],
].filter(([n]) => n as number > 0).map(([n, que]) => `+${n} ${que}`).join(', ');

/** Dárselo: una unidad menos y lo recuperado, juntos, o nada y por qué. */
export function usarObjeto(
  partidaPrevia: Partida, objetoId: string, personajeId: string,
): { partida: Partida; mensaje: string; usado: boolean } {
  const prueba = probarObjeto(partidaPrevia, objetoId, personajeId);
  if (prueba.motivo) return { partida: partidaPrevia, mensaje: prueba.motivo, usado: false };
  const partida: Partida = {
    ...partidaPrevia,
    grupo: partidaPrevia.grupo.map((p) => (p.id === personajeId ? { ...p, ...prueba.despues } : p)),
    inventario: partidaPrevia.inventario.map((o) => (o.id === objetoId ? { ...o, cantidad: o.cantidad - 1 } : o)),
  };
  const queda = partida.inventario.find((o) => o.id === objetoId)!.cantidad;
  return {
    partida, usado: true,
    mensaje: `${nombreDe(personajeId)}: ${loQueSube(prueba)}. ${queda ? `Quedan ${queda}.` : 'No quedan más.'}`,
  };
}
