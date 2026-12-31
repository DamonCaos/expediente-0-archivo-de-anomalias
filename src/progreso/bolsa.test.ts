import { afterEach, describe, expect, it } from 'vitest';
import { crearAnomalias } from '../combate/combatientes';
import { crearCombate, ejecutarOrden } from '../combate/motor';
import { ordenesLegales } from '../combate/ordenes';
import { OBJETOS } from '../datos/objetos';
import { PROTOCOLOS } from '../datos/protocolos';
import { leerPartida, serializarPartida } from './guardado';
import { loQueSube, probarObjeto, usarObjeto } from './bolsa';
import { aplicarResultadoCombate, combatientesDesdePartida, comprarObjeto, estadisticasDe, partidaNueva, type Partida } from './progreso';

const cuantos = (p: Partida, id: string) => p.inventario.find((o) => o.id === id)!.cantidad;
const con = (cambios: Partial<Partida['grupo'][number]>, bolsa: Record<string, number> = {}): Partida => {
  const p = partidaNueva();
  Object.assign(p.grupo[0], cambios);
  for (const o of p.inventario) o.cantidad = bolsa[o.id] ?? o.cantidad;
  return p;
};
const recargar = (p: Partida): Partida => (leerPartida(serializarPartida(p)) as { partida: Partida }).partida;
const combate = (p: Partida) => crearCombate(combatientesDesdePartida(p), crearAnomalias(['archivero']), p.inventario,
  PROTOCOLOS['nunca-repitas'], true, p.probados);

describe('la bolsa, andando', () => {
  it('Fluxor con 60/86 PV y tres pociones: una le deja entero y quedan dos; otra no se gasta', () => {
    const antes = con({ pv: 60 }, { pocion: 3 });
    const una = usarObjeto(antes, 'pocion', 'fluxor');
    expect([una.usado, una.partida.grupo[0].pv, cuantos(una.partida, 'pocion')]).toEqual([true, 86, 2]);
    expect(una.mensaje).toBe('Fluxor: +26 PV. Quedan 2.');
    const otra = usarObjeto(una.partida, 'pocion', 'fluxor');
    expect(otra.usado).toBe(false);
    expect(otra.partida).toBe(una.partida);
    expect(otra.mensaje).toContain('no se gasta');
    // La de antes no se ha tocado: cancelar es no llamar.
    expect([antes.grupo[0].pv, cuantos(antes, 'pocion')]).toEqual([60, 3]);
  });

  it('la previsualización dice lo mismo que pasa, y no gasta', () => {
    const p = con({ pv: 10, cordura: 3 });
    for (const { id } of OBJETOS) {
      const prueba = probarObjeto(p, id, 'fluxor');
      const { partida } = usarObjeto(p, id, 'fluxor');
      const { pv, pm, cordura } = partida.grupo[0];
      expect(prueba.despues, id).toEqual({ pv, pm, cordura });
    }
    expect(loQueSube(probarObjeto(p, 'pocion', 'fluxor'))).toBe('+40 PV');
    expect(loQueSube(probarObjeto(p, 'botiquin', 'fluxor'))).toBe('+15 PV');
    expect(loQueSube(probarObjeto(p, 'tonico-cordura', 'fluxor'))).toBe('+35 de cordura');
  });

  it('la última se gasta una sola vez, y con la bolsa vacía no pasa nada', () => {
    const p = con({ pv: 5 }, { pocion: 1 });
    const una = usarObjeto(p, 'pocion', 'fluxor');
    expect(una.mensaje).toContain('No quedan más.');
    const dos = usarObjeto(una.partida, 'pocion', 'fluxor');
    expect([dos.usado, dos.partida, cuantos(dos.partida, 'pocion')]).toEqual([false, una.partida, 0]);
  });

  it('a quien ha caído solo le hacen algo las sales: un tercio de sus PV, y la cordura como estaba', () => {
    const p = con({ pv: 0, cordura: 2 }, { sales: 2 });
    const una = usarObjeto(p, 'sales', 'fluxor');
    expect(una.mensaje).toBe('Fluxor se levanta: +29 PV. Queda 1.');
    expect([una.partida.grupo[0].pv, una.partida.grupo[0].cordura, cuantos(una.partida, 'sales')]).toEqual([29, 2, 1]);
    expect(recargar(una.partida).inventario).toEqual(una.partida.inventario);
    // Ya en pie, otra no se gasta.
    const otra = usarObjeto(una.partida, 'sales', 'fluxor');
    expect([otra.usado, otra.partida]).toEqual([false, una.partida]);
    expect(otra.mensaje).toContain('en pie');
    for (const { id } of OBJETOS.filter((o) => o.id !== 'sales')) {
      const r = usarObjeto(p, id, 'fluxor');
      expect([r.usado, r.partida], id).toEqual([false, p]);
      expect(r.mensaje).toContain('fuera de combate');
    }
  });

  it('con la cordura a cero se entra loco en combate; con un tónico antes, no', () => {
    const p = con({ cordura: 0 });
    expect(combatientesDesdePartida(p)[0].locura).toBe(true);
    const mejor = usarObjeto(p, 'tonico-cordura', 'fluxor').partida;
    expect([mejor.grupo[0].cordura, combatientesDesdePartida(mejor)[0].locura]).toEqual([35, false]);
  });

  it('lo gastado y lo curado son lo mismo en el menú, en combate, en los resultados y al recargar', () => {
    let p = con({ pv: 30, cordura: 12 }, { pocion: 2, 'tonico-cordura': 1, botiquin: 1 });
    for (const id of ['pocion', 'tonico-cordura', 'botiquin']) p = usarObjeto(p, id, 'fluxor').partida;
    const { pv, cordura } = p.grupo[0];
    expect([pv, cordura]).toEqual([85, 40]);
    const estado = combate(p);
    expect([estado.grupo[0].pv, estado.grupo[0].cordura]).toEqual([pv, cordura]);
    expect(estado.objetos).toEqual(p.inventario);
    const fuera = aplicarResultadoCombate(p, { ...estado, resultado: 'huida' }).partida;
    expect([fuera.grupo[0].pv, fuera.grupo[0].cordura, fuera.inventario]).toEqual([pv, cordura, p.inventario]);
    const leida = recargar(fuera);
    expect([leida.grupo, leida.inventario]).toEqual([fuera.grupo, fuera.inventario]);
  });

  it('cura lo mismo que en combate', () => {
    const p = con({ pv: 20, cordura: 1 });
    for (const { id } of OBJETOS) {
      const andando = usarObjeto(p, id, 'fluxor').partida.grupo[0];
      const { estado } = ejecutarOrden(combate(p), { actorId: 'fluxor', tipo: 'objeto', clave: id, objetivoId: 'fluxor' }, () => 0.5);
      const peleando = estado.grupo[0];
      expect([andando.pv, andando.cordura], id).toEqual([peleando.pv, peleando.cordura]);
    }
    const caido = con({ pv: 0 });
    const { estado } = ejecutarOrden(combate(caido), { actorId: 'pristel', tipo: 'objeto', clave: 'sales', objetivoId: 'fluxor' }, () => 0.5);
    expect(estado.grupo[0].pv).toBe(usarObjeto(caido, 'sales', 'fluxor').partida.grupo[0].pv);
  });

  it('nunca se pasa del máximo con el equipo puesto', () => {
    const p = con({ pv: 80, equipo: { arma: 'fluxor-arma-0', proteccion: 'fluxor-proteccion-1', sello: 'fluxor-sello-0' } });
    expect(usarObjeto(p, 'pocion', 'fluxor').partida.grupo[0].pv).toBe(estadisticasDe(p.grupo[0]).pvMax);
  });
});

describe('dónde se gasta cada objeto lo dicen los datos', () => {
  const uso = OBJETOS[0].uso;
  afterEach(() => { OBJETOS[0].uso = uso; });
  const enCombate = (p: Partida) => ordenesLegales(combate(p), [], 'fluxor').some((o) => o.clave === 'pocion');

  it('los de siempre, en los dos sitios', () => {
    expect(OBJETOS.map((o) => o.uso)).toEqual(OBJETOS.map(() => 'ambos'));
    expect(enCombate(con({ pv: 5 }))).toBe(true);
  });

  it('solo combate, solo mapa o del caso: donde no toca, ni se gasta ni se ofrece', () => {
    const p = con({ pv: 5 });
    OBJETOS[0].uso = 'combate';
    expect([usarObjeto(p, 'pocion', 'fluxor').mensaje, enCombate(p)]).toEqual(['Solo sirve en combate.', true]);
    OBJETOS[0].uso = 'mapa';
    expect([usarObjeto(p, 'pocion', 'fluxor').usado, enCombate(p)]).toEqual([true, false]);
    // Y una llave, un papel o una pista no se gastan ni se compran.
    OBJETOS[0].uso = 'caso';
    expect([usarObjeto(p, 'pocion', 'fluxor').partida, enCombate(p), comprarObjeto(p, 'pocion').partida]).toEqual([p, false, p]);
  });
});
