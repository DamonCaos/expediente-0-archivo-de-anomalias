/**
 * Lo que se puede ordenar y en qué orden pasa. Lo comparten la escena, que
 * pinta con esto los menús, y los bots, que así no pueden hacer nada que no
 * se le ofrezca a quien juega. Puro, sin Phaser.
 */
import { ACCIONES, ACCIONES_COMUNES } from '../datos/acciones';
import { invocacionPorId } from '../datos/invocaciones';
import { esParaCaidos, objetoPorId } from '../datos/objetos';
import { buscar, ordenDeRonda, ordenEnemiga, porQueNo, vivos } from './motor';
import type { Alcance, EstadoMotor, Orden } from './tipos';

/**
 * Unidades que quedan por prometer. Una orden de usar un objeto lo aparta
 * desde que se da: con un botiquín no se puede curar a tres. Al deshacer
 * la orden vuelve solo, porque sale de contar las que hay.
 */
export function disponibles(estado: EstadoMotor, previas: Orden[], objetoId: string): number {
  const hay = estado.objetos.find((o) => o.id === objetoId)?.cantidad ?? 0;
  return Math.max(0, hay - previas.filter((o) => o.tipo === 'objeto' && o.clave === objetoId).length);
}

/** La invocación ya pedida esta ronda. Una que no se puede cumplir no cuenta: ni promete nada ni le quita el sitio a otra. */
export const invocacionPedida = (estado: EstadoMotor, previas: Orden[]): Orden | undefined =>
  previas.find((o) => o.tipo === 'invocar' && porQueNo(estado, o) === null);

/** Todo lo que ese personaje puede ordenar ahora, con las órdenes ya dadas esta ronda. */
export function ordenesLegales(estado: EstadoMotor, previas: Orden[], actorId: string): Orden[] {
  const actor = buscar(estado, actorId);
  if (!actor) return [];
  const contra = (orden: Orden, alcance: Alcance): Orden[] => {
    if (alcance !== 'enemigo' && alcance !== 'aliado') return [orden];
    return vivos(alcance === 'enemigo' ? estado.enemigos : estado.grupo).map((o) => ({ ...orden, objetivoId: o.id }));
  };
  return [
    ...[...ACCIONES_COMUNES, ...actor.acciones].flatMap((clave) =>
      contra({ actorId, tipo: ACCIONES[clave].tipo, clave }, ACCIONES[clave].objetivo)),
    ...estado.objetos.filter((o) => objetoPorId(o.id) && disponibles(estado, previas, o.id) > 0)
      .flatMap((o) => (esParaCaidos(o.id)
        ? estado.grupo.map(({ id }): Orden => ({ actorId, tipo: 'objeto', clave: o.id, objetivoId: id }))
        : contra({ actorId, tipo: 'objeto', clave: o.id }, 'aliado'))),
    { actorId, tipo: 'huir' as const, clave: 'huir' },
    // Un sello por ronda: gasta la barra entera.
    ...(previas.some((o) => o.tipo === 'contener') ? []
      : contra({ actorId, tipo: 'contener', clave: 'contener' }, 'enemigo')),
    ...(invocacionPedida(estado, previas) ? [] : estado.invocaciones)
      .flatMap((clave) => contra({ actorId, tipo: 'invocar', clave }, invocacionPorId(clave)!.objetivo)),
  ].filter((orden) => porQueNo(estado, orden) === null);
}

/**
 * Lo que va a pasar esta ronda, por turnos: las anomalías deciden a la vez
 * que el grupo, con lo que se ve antes de empezar, y actúa primero el más
 * ágil; una invocación, antes que nadie: por eso para la ronda entera la
 * llame quien la llame. Cada orden se juega con `ejecutarOrden` y al final, `cerrarRonda`.
 */
export function planificarRonda(estado: EstadoMotor, ordenes: Orden[], rng: () => number = Math.random): Orden[] {
  const turnos = ordenDeRonda(estado);
  const turno = (o: Orden) => (o.tipo === 'invocar' ? -1 : turnos.indexOf(o.actorId));
  return [...ordenes, ...vivos(estado.enemigos).map((e) => ordenEnemiga(estado, e.id, rng))]
    .sort((a, b) => turno(a) - turno(b));
}
