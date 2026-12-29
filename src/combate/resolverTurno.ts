import type { Accion, EstadoCombate, Protocolo } from './tipos';

/**
 * Protocolo del capítulo 1: «Nunca repitas».
 * La misma persona no puede usar la misma acción dos turnos seguidos.
 */
export const protocoloNuncaRepitas: Protocolo = {
  id: 'nunca-repitas',
  descripcion: 'Nunca repitas: nadie puede usar la misma acción dos turnos seguidos.',
  cumple: (accion, historial) => {
    const ultimaDelActor = [...historial].reverse().find((a) => a.actorId === accion.actorId);
    if (!ultimaDelActor) return true;
    return ultimaDelActor.tipo !== accion.tipo || ultimaDelActor.nombre !== accion.nombre;
  },
};

/**
 * Resuelve una acción y devuelve un estado nuevo (sin mutar el anterior).
 * Cumplir el protocolo carga Contención; romperlo enfurece a la anomalía
 * (sube su ataque) y cuenta como ruptura.
 */
export function resolverAccion(
  estado: EstadoCombate,
  accion: Accion,
  protocolo: Protocolo,
): EstadoCombate {
  const combatientes = estado.combatientes.map((c) => ({ ...c }));
  const actor = combatientes.find((c) => c.id === accion.actorId);
  const objetivo = combatientes.find((c) => c.id === accion.objetivoId);
  const registro = [...estado.registro];
  let contencion = estado.contencion;
  let rupturas = estado.rupturas;

  if (!actor || actor.pv <= 0) {
    registro.push('La acción no se ejecuta: el actor no puede actuar.');
    return { ...estado, combatientes, registro };
  }

  const cumpleProtocolo = actor.esAnomalia || protocolo.cumple(accion, estado.historial);
  if (!actor.esAnomalia) {
    if (cumpleProtocolo) {
      contencion = Math.min(100, contencion + 20);
      registro.push(`${actor.nombre} cumple el protocolo. Contención: ${contencion}%.`);
    } else {
      rupturas += 1;
      const anomalia = combatientes.find((c) => c.esAnomalia && c.pv > 0);
      if (anomalia) anomalia.ataque += 2;
      registro.push(`¡${actor.nombre} rompe el protocolo! La anomalía se enfurece.`);
    }
  }

  if ((accion.tipo === 'atacar' || accion.tipo === 'habilidad') && objetivo && objetivo.pv > 0) {
    const dano = Math.max(1, actor.ataque - objetivo.defensa);
    objetivo.pv = Math.max(0, objetivo.pv - dano);
    registro.push(`${actor.nombre} hace ${dano} de daño a ${objetivo.nombre}.`);
    if (objetivo.pv === 0) registro.push(`${objetivo.nombre} queda fuera de combate.`);
  }

  return {
    combatientes,
    contencion,
    rupturas,
    historial: [...estado.historial, accion],
    registro,
  };
}
