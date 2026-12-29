import { describe, expect, it } from 'vitest';
import { protocoloNuncaRepitas, resolverAccion } from './resolverTurno';
import type { EstadoCombate } from './tipos';

function estadoInicial(): EstadoCombate {
  return {
    combatientes: [
      { id: 'vera', nombre: 'Vera', pv: 40, pvMax: 40, ataque: 12, defensa: 4, velocidad: 10, esAnomalia: false },
      { id: 'relojero', nombre: 'El Relojero', pv: 60, pvMax: 60, ataque: 10, defensa: 5, velocidad: 8, esAnomalia: true },
    ],
    contencion: 0,
    rupturas: 0,
    historial: [],
    registro: [],
  };
}

describe('resolverAccion con el protocolo «Nunca repitas»', () => {
  it('atacar hace daño = ataque - defensa y carga contención', () => {
    const estado = resolverAccion(
      estadoInicial(),
      { actorId: 'vera', tipo: 'atacar', objetivoId: 'relojero' },
      protocoloNuncaRepitas,
    );
    const relojero = estado.combatientes.find((c) => c.id === 'relojero')!;
    expect(relojero.pv).toBe(53); // 60 - (12 - 5)
    expect(estado.contencion).toBe(20);
    expect(estado.rupturas).toBe(0);
  });

  it('repetir la misma acción rompe el protocolo y enfurece a la anomalía', () => {
    let estado = resolverAccion(
      estadoInicial(),
      { actorId: 'vera', tipo: 'atacar', objetivoId: 'relojero' },
      protocoloNuncaRepitas,
    );
    estado = resolverAccion(
      estado,
      { actorId: 'vera', tipo: 'atacar', objetivoId: 'relojero' },
      protocoloNuncaRepitas,
    );
    const relojero = estado.combatientes.find((c) => c.id === 'relojero')!;
    expect(estado.rupturas).toBe(1);
    expect(relojero.ataque).toBe(12); // 10 + 2 por la ruptura
  });

  it('alternar acciones cumple el protocolo y no muta el estado anterior', () => {
    const inicial = estadoInicial();
    let estado = resolverAccion(
      inicial,
      { actorId: 'vera', tipo: 'atacar', objetivoId: 'relojero' },
      protocoloNuncaRepitas,
    );
    estado = resolverAccion(
      estado,
      { actorId: 'vera', tipo: 'habilidad', nombre: 'Sellar', objetivoId: 'relojero' },
      protocoloNuncaRepitas,
    );
    expect(estado.rupturas).toBe(0);
    expect(estado.contencion).toBe(40);
    expect(inicial.combatientes[1].pv).toBe(60); // sin mutación
  });
});
