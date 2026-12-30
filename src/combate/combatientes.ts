import { ESPECIES } from '../datos/anomalias';
import { PERSONAJES } from '../datos/personajes';
import type { Combatiente, Estadisticas } from './tipos';

/** De una ficha a alguien que puede pelear, entero de PV, PM y cordura. */
function combatiente(
  ficha: { especie: string; nombre: string; base: Estadisticas; acciones: string[] },
  resto: Pick<Combatiente, 'id' | 'esAnomalia'> & Partial<Combatiente>,
): Combatiente {
  const { base } = ficha;
  return {
    ...base,
    especie: ficha.especie,
    nombre: ficha.nombre,
    acciones: [...ficha.acciones],
    pv: base.pvMax,
    pm: base.pmMax,
    cordura: base.corduraMax,
    locura: false,
    sellada: false,
    defendiendo: false,
    estados: {},
    tramitado: false,
    afinidad: {},
    refuerza: {},
    inmune: [],
    experiencia: 0,
    dinero: 0,
    ...resto,
  };
}

/** El grupo a nivel 1 y sin equipo; lo demás lo suma la progresión. */
export function grupoInicial(): Combatiente[] {
  return PERSONAJES.map((p) => combatiente(
    { especie: p.id, nombre: p.nombre, base: p.base, acciones: p.acciones },
    { id: p.id, esAnomalia: false },
  ));
}

/**
 * Anomalías de un encuentro. Si se repite una especie, cada una lleva su
 * id y su letra: «Archivero ahogado A» y «Archivero ahogado B».
 */
export function crearAnomalias(especies: string[]): Combatiente[] {
  const vistas: Record<string, number> = {};
  return especies.map((id) => {
    const especie = ESPECIES[id];
    if (!especie) throw new Error(`No existe la anomalía «${id}»`);
    const numero = vistas[id] = (vistas[id] ?? 0) + 1;
    const repetida = especies.filter((otra) => otra === id).length > 1;
    return combatiente(
      {
        especie: id,
        nombre: repetida ? `${especie.nombre} ${String.fromCharCode(64 + numero)}` : especie.nombre,
        base: especie.base,
        acciones: especie.conducta.map((c) => c.clave),
      },
      {
        id: numero === 1 ? id : `${id}-${numero}`,
        esAnomalia: true,
        experiencia: especie.experiencia,
        dinero: especie.dinero,
        afinidad: { ...especie.afinidad },
      },
    );
  });
}
