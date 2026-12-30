import { describe, expect, it } from 'vitest';
import { ENCUENTROS } from '../datos/encuentros';
import { PROTOCOLOS } from '../datos/protocolos';
import { azar, decidir, jugar, ordenar, type Estilo } from './bots';
import { crearAnomalias, grupoInicial } from './combatientes';
import { buscar, cerrarRonda, crearCombate, ejecutarOrden, porQueNo } from './motor';
import { disponibles, ordenesLegales, planificarRonda } from './ordenes';
import type { EstadoMotor, Orden } from './tipos';

const combate = (cantidad = 1, conocida = true): EstadoMotor => crearCombate(
  grupoInicial(), crearAnomalias(['archivero', 'sello-viviente']),
  [{ id: 'botiquin', nombre: 'Botiquín', cantidad }], PROTOCOLOS['nunca-repitas'], conocida,
);
const curar = (actorId: string): Orden => ({ actorId, tipo: 'objeto', clave: 'botiquin', objetivoId: 'fluxor' });
const claves = (ordenes: Orden[]) => [...new Set(ordenes.map((o) => o.clave))];
const sinAzar = () => 0;

describe('objetos reservados', () => {
  it('con un botiquín para tres, ordenarlo lo aparta; deshacer la orden lo devuelve', () => {
    const estado = combate(1);
    expect(claves(ordenesLegales(estado, [], 'fluxor'))).toContain('botiquin');
    const previas = [curar('fluxor')];
    expect(disponibles(estado, previas, 'botiquin')).toBe(0);
    expect(claves(ordenesLegales(estado, previas, 'pristel'))).not.toContain('botiquin');
    previas.pop();
    expect(claves(ordenesLegales(estado, previas, 'pristel'))).toContain('botiquin');
    // Apartar no gasta: la bolsa no cambia hasta que se usa.
    expect(estado.objetos[0].cantidad).toBe(1);
  });

  it('con dos, el tercero se queda sin', () => {
    const estado = combate(2);
    expect(claves(ordenesLegales(estado, [curar('fluxor')], 'pristel'))).toContain('botiquin');
    expect(claves(ordenesLegales(estado, [curar('fluxor'), curar('pristel')], 'crawly'))).not.toContain('botiquin');
  });
});

describe('órdenes imposibles', () => {
  const intacto = (antes: EstadoMotor, orden: Orden) => {
    const { estado } = ejecutarOrden(antes, orden, sinAzar);
    const foto = ({ contencion, rupturas, ultimaOrden, objetos }: EstadoMotor) => ({ contencion, rupturas, ultimaOrden, objetos });
    expect(foto(estado)).toEqual(foto(antes));
    expect(estado.grupo.map((c) => c.pm)).toEqual(antes.grupo.map((c) => c.pm));
  };

  it.each<[string, (e: EstadoMotor) => void, Orden]>([
    ['magia sin PM', (e) => { e.grupo[2].pm = 0; }, { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' }],
    ['magia sin voz', (e) => { e.grupo[2].estados = { mudez: 2 }; }, { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' }],
    ['objeto agotado', (e) => { e.objetos[0].cantidad = 0; }, curar('pristel')],
    ['objeto que no existe', () => {}, { ...curar('pristel'), clave: 'linterna' }],
    ['técnica que no sabe', () => {}, { actorId: 'fluxor', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' }],
    ['ataque sin objetivo', () => {}, { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar' }],
    ['ataque a un compañero', () => {}, { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'pristel' }],
    ['ayuda a quien ya ha caído', (e) => { e.grupo[0].pv = 0; }, curar('pristel')],
    ['sellar con la barra a medias', (e) => { e.contencion = 60; e.enemigos[0].pv = 5; }, { actorId: 'fluxor', tipo: 'contener', clave: 'contener', objetivoId: 'archivero' }],
  ])('%s: ni gasta, ni carga, ni cuenta', (_que, preparar, orden) => {
    const estado = combate();
    estado.contencion = 40;
    preparar(estado);
    // Ni aunque sea lo mismo que hizo antes: lo imposible no rompe nada.
    estado.ultimaOrden[orden.actorId] = { ...orden, ronda: 0 };
    intacto(estado, orden);
  });

  it('un golpe a ciegas que falla sí cuenta: la orden era posible', () => {
    const estado = combate();
    estado.grupo[0].estados = { ceguera: 2 };
    const r = ejecutarOrden(estado, { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'archivero' }, sinAzar);
    expect(r.mensajes.join(' ')).toContain('golpea al aire');
    expect(r.estado.contencion).toBe(20);
    expect(r.estado.ultimaOrden.fluxor.clave).toBe('atacar');
  });
});

describe('simulación fiel', () => {
  it('con 55 de 125 PV y la barra llena aún no se puede sellar, aunque haya un golpe ordenado', () => {
    const estado = combate();
    estado.contencion = 100;
    buscar(estado, 'archivero')!.pv = 55;
    const golpe: Orden = { actorId: 'fluxor', tipo: 'habilidad', clave: 'golpe-certero', objetivoId: 'archivero' };
    expect(claves(ordenesLegales(estado, [golpe], 'pristel'))).not.toContain('contener');
    expect(decidir(estado, [golpe], estado.grupo[1], 'contener').tipo).not.toBe('contener');
    buscar(estado, 'archivero')!.pv = 43;
    expect(decidir(estado, [golpe], estado.grupo[1], 'contener').tipo).toBe('contener');
  });

  it('los bots solo dan órdenes que el menú ofrece, turno a turno', () => {
    for (const estilo of ['a-lo-bruto', 'eliminar', 'contener'] as Estilo[]) {
      const rng = azar(99);
      let estado = combate(2, false);
      while (estado.resultado === 'en-curso' && estado.ronda < 30) {
        const ordenes = ordenar(estado, estilo);
        ordenes.forEach((orden, i) => {
          expect(ordenesLegales(estado, ordenes.slice(0, i), orden.actorId)).toContainEqual(orden);
          expect(porQueNo(estado, orden)).toBeNull();
        });
        for (const orden of planificarRonda(estado, ordenes, rng)) ({ estado } = ejecutarOrden(estado, orden, rng));
        ({ estado } = cerrarRonda(estado));
      }
      expect(estado.resultado).not.toBe('en-curso');
    }
  });

  it('la ronda va por agilidad y las anomalías deciden antes de que empiece', () => {
    const estado = combate();
    const ronda = planificarRonda(estado, ordenar(estado, 'eliminar'), azar(3));
    expect(ronda.map((o) => o.actorId)).toEqual(['sello-viviente', 'fluxor', 'pristel', 'crawly', 'archivero']);
  });

  it('la misma semilla repite la misma partida', () => {
    const partida = (semilla: number) => jugar(crearCombate(
      grupoInicial(), crearAnomalias(ENCUENTROS['calle-sur'].anomalias), [], PROTOCOLOS.silencio,
    ), 'contener', azar(semilla));
    expect(partida(41)).toEqual(partida(41));
    expect(partida(41)).not.toEqual(partida(42));
  });

  it('quien no conoce la regla no la adivina: inspecciona o la descubre rompiéndola', () => {
    const estado = combate(1, false);
    estado.ultimaOrden.crawly = { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero', ronda: 1 };
    expect(ordenar(estado, 'eliminar').map((o) => o.clave)).toContain('inspeccionar');
    expect(decidir(estado, [], estado.grupo[2], 'eliminar').clave).toBe('umbra');
    expect(decidir({ ...estado, protocoloConocido: true }, [], estado.grupo[2], 'eliminar').clave).not.toBe('umbra');
  });
});
