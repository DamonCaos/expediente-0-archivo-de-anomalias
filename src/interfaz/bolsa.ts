/** Lo que se lee en Grupo › Objetos y en la ficha de cada cual. Texto puro, con tests. */
import { objetoPorId } from '../datos/objetos';
import { nombreDe } from '../datos/personajes';
import { loQueSube, probarObjeto } from '../progreso/bolsa';
import { estadisticasDe, experienciaParaNivel, type Partida, type PersonajeGuardado } from '../progreso/progreso';

export interface FichaBolsa { id: string; texto: string; detalle: string; activo: boolean }

/** La bolsa, objeto a objeto. Lo agotado se ve apagado, con lo que hacía. */
export const fichasBolsa = (partida: Partida): FichaBolsa[] =>
  partida.inventario.filter((o) => objetoPorId(o.id)).map((o) => ({
    id: o.id, texto: `${o.nombre} ×${o.cantidad}`, detalle: objetoPorId(o.id)!.descripcion, activo: o.cantidad > 0,
  }));

/** A quién dárselo: qué recuperaría cada cual, o por qué no se puede. */
export const fichasDestino = (partida: Partida, objetoId: string): FichaBolsa[] =>
  partida.grupo.map((p) => {
    const prueba = probarObjeto(partida, objetoId, p.id);
    return {
      id: p.id, activo: prueba.motivo === null,
      texto: `${nombreDe(p.id)} · PV ${p.pv}/${estadisticasDe(p).pvMax}`,
      detalle: prueba.motivo ?? `COR ${p.cordura}/${estadisticasDe(p).corduraMax}. Recuperaría ${loQueSube(prueba)}.`,
    };
  });

/** Antes y después de dárselo, en una línea por recurso. */
export function lineasPrueba(partida: Partida, objetoId: string, personajeId: string): string[] {
  const p = partida.grupo.find((x) => x.id === personajeId)!;
  const { antes, despues } = probarObjeto(partida, objetoId, personajeId);
  const s = estadisticasDe(p);
  const linea = (sigla: string, a: number, b: number, max: number) => (a === b ? `${sigla} ${a}/${max}, igual` : `${sigla} ${a}/${max} → ${b}/${max}`);
  return [linea('PV', antes.pv, despues.pv, s.pvMax), linea('Cordura', antes.cordura, despues.cordura, s.corduraMax)];
}

/** «Nv 3 · EXP 131 (faltan 88)» */
export const lineaNivel = (p: PersonajeGuardado): string =>
  `Nv ${p.nivel} · EXP ${p.experiencia} (faltan ${experienciaParaNivel(p.nivel + 1) - p.experiencia})`;

/** «PV 60/86 · PM 18/18 · COR 40/40» */
export function lineaRecursos(p: PersonajeGuardado): string {
  const s = estadisticasDe(p);
  return `PV ${p.pv}/${s.pvMax} · PM ${p.pm}/${s.pmMax} · COR ${p.cordura}/${s.corduraMax}`;
}

export function lineaEstadisticas(p: PersonajeGuardado): string {
  const s = estadisticasDe(p);
  return `FUE ${s.fuerza}  DEF ${s.defensa}  AGI ${s.agilidad}  INT ${s.inteligencia}  CAR ${s.carisma}`;
}
