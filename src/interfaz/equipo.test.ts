import { describe, expect, it } from 'vitest';
import { CATALOGO_EQUIPO, piezaPorId } from '../datos/equipo';
import { leerPartida, serializarPartida } from '../progreso/guardado';
import { comprarEquipo, estadisticasDe, partidaNueva, ponerPieza, quienLleva, type Partida } from '../progreso/progreso';
import { compararPieza, fichasPiezas } from './equipo';

const SELLO = 'fluxor-sello-2';
const recargar = (p: Partida): Partida => (leerPartida(serializarPartida(p)) as { partida: Partida }).partida;
const conTodo = (): Partida => ({ ...partidaNueva(), dinero: 999, equipoPoseido: CATALOGO_EQUIPO.map((p) => p.id) });
const copias = (p: Partida, id: string) => p.grupo.flatMap((x) => Object.values(x.equipo)).filter((x) => x === id).length;
const de = (p: Partida, id: string) => p.grupo.find((x) => x.id === id)!;

describe('cambiar de equipo', () => {
  it('alternar dos protecciones veinte veces no cura, ni pierde, ni duplica nada', () => {
    let p = conTodo();
    Object.assign(p.grupo[0], { pv: 50, pm: 5, cordura: 9 });
    const antes = { ...p.grupo[0] };
    for (let i = 0; i < 20; i++) p = ponerPieza(p, `fluxor-proteccion-${i % 2 ? 0 : 1}`).partida;
    expect(p.grupo[0]).toEqual(antes);
    expect([p.dinero, p.equipoPoseido, p.inventario]).toEqual([999, conTodo().equipoPoseido, partidaNueva().inventario]);
  });

  it('con la vida llena, quitarse lo que la sube la baja, se avisa y no vuelve', () => {
    let p = ponerPieza(conTodo(), 'fluxor-proteccion-1').partida;
    p = { ...p, grupo: p.grupo.map((x, i) => (i ? x : { ...x, pv: 96 })) };
    const c = compararPieza(p, 'fluxor-proteccion-2', 'fluxor', 'poner')!;
    expect(c.agentes[0].avisos[0]).toBe('Pierde 10 PV, y no vuelve al cambiar otra vez.');
    expect(c.agentes[0].renglones.map((r) => r.texto)).toEqual(['PV 96/96 → 86/86', 'DEF 11 → 9', 'AGI 12 → 16']);
    const vuelta = ponerPieza(c.partida, 'fluxor-proteccion-1').partida;
    expect(vuelta.grupo[0].pv).toBe(86);
  });

  it('a quien ha caído no lo levanta ninguna pieza', () => {
    let p = conTodo();
    p.grupo[0].pv = 0;
    for (const { id } of CATALOGO_EQUIPO.filter((x) => x.personajeId === 'fluxor')) p = ponerPieza(p, id).partida;
    expect(p.grupo[0].pv).toBe(0);
  });

  it('las armas y lo demás siguen siendo personales', () => {
    const p = conTodo();
    const compartidas = CATALOGO_EQUIPO.filter((x) => x.compartida).map((x) => x.id);
    expect(compartidas).toEqual([SELLO]);
    for (const x of CATALOGO_EQUIPO.filter((y) => !y.compartida)) {
      for (const otro of p.grupo.filter((g) => g.id !== x.personajeId)) {
        expect(ponerPieza(p, x.id, otro.id).partida, x.id).toBe(p);
        expect(comprarEquipo(partidaNueva(), x.id, otro.id).mensaje).toMatch(/solo para|ya es vuestra/);
      }
    }
  });
});

describe('la comparación', () => {
  const texto = (p: Partida, pieza: string, quien: string) =>
    compararPieza(p, pieza, quien, 'poner')!.agentes[0].renglones.map((r) => `${r.tono}: ${r.texto}`);

  it('dice elemento, resistencias, inmunidades y lo que se pierde', () => {
    const p = conTodo();
    expect(texto(p, 'fluxor-arma-2', 'fluxor')).toEqual(['sube: FUE 14 → 15', 'sube: Golpes: de plomo a lacre']);
    expect(texto(p, 'pristel-proteccion-2', 'pristel')).toEqual([
      'sube: PV 64/64 → 64/68', 'sube: Recibe de lacre: ×1 → ×0,5', 'sube: Recibe de tinta: ×1 → ×0,5',
    ]);
    expect(texto(p, 'crawly-arma-2', 'crawly')).toEqual(['sube: Su daño de fuego: ×1 → ×1,6']);
    expect(texto(p, 'crawly-sello-2', 'crawly')).toEqual(['baja: COR 55/55 → 40/40', 'sube: INT 17 → 23']);
    const sin = ponerPieza(p, 'pristel-sello-2').partida;
    expect(texto(sin, 'pristel-sello-0', 'pristel')).toContain('baja: Ya no es inmune a la mudez');
  });

  it('compara el resultado real: lo que se confirma es lo que se ha enseñado', () => {
    const p = conTodo();
    for (const { id, personajeId } of CATALOGO_EQUIPO) {
      const c = compararPieza(p, id, personajeId, 'poner');
      if (!c) { expect(quienLleva(p, id)).toBe(personajeId); continue; }
      expect(c.partida).toEqual(ponerPieza(p, id, personajeId).partida);
    }
    // Comprar estrena: ahí sí se gana lo que sube, y se dice.
    const rica = { ...partidaNueva(), dinero: 500 };
    expect(compararPieza(rica, 'fluxor-proteccion-1', 'fluxor', 'comprar')!.agentes[0].renglones[0].texto).toBe('PV 86/86 → 96/96');
    expect(compararPieza({ ...rica, dinero: 5 }, 'fluxor-proteccion-1', 'fluxor', 'comprar')).toBeNull();
  });
});

describe('el sello que se comparte', () => {
  const conSello = () => {
    const p = ponerPieza(ponerPieza(conTodo(), SELLO).partida, 'pristel-sello-1').partida;
    p.grupo[0].equipo.arma = 'fluxor-arma-2';
    p.grupo[1].cordura = estadisticasDe(p.grupo[1]).corduraMax;
    return p;
  };

  it('cancelar no cambia nada; confirmar cambia a los dos a la vez, y recargar lo conserva', () => {
    const p = conSello();
    const copia = JSON.stringify(p);
    expect(fichasPiezas(p, 'pristel', 'sello', false).find((f) => f.id === SELLO)).toMatchObject({ gesto: 'pasar' });
    const c = compararPieza(p, SELLO, 'pristel', 'pasar')!;
    expect(JSON.stringify(p)).toBe(copia);
    expect(c.agentes.map((a) => [a.id, a.sale, a.entra])).toEqual([
      ['pristel', 'Sello de calma', 'Sello de testigo'], ['fluxor', 'Sello de testigo', 'Sello de investigador'],
    ]);
    expect(c.agentes[0].avisos[0]).toContain('12 de cordura');
    const leida = recargar(c.partida);
    expect(leida.grupo).toEqual(c.partida.grupo);
    expect(copias(leida, SELLO)).toBe(1);
    // Las demás ranuras, como estaban; y lo que ella llevaba, en la bolsa.
    expect([de(leida, 'fluxor').equipo.arma, de(leida, 'fluxor').equipo.sello]).toEqual(['fluxor-arma-2', 'fluxor-sello-0']);
    expect(quienLleva(leida, 'pristel-sello-1')).toBeNull();
    expect(leida.equipoPoseido).toContain('pristel-sello-1');
    expect(leida.equipoPoseido.length).toBe(new Set(leida.equipoPoseido).size);
  });

  it('da vueltas por los tres, veinte veces, y siempre hay uno', () => {
    let p = conSello();
    for (let i = 0; i < 20; i++) {
      const quien = ['pristel', 'crawly', 'fluxor'][i % 3];
      p = recargar(ponerPieza(p, SELLO, quien).partida);
      expect([copias(p, SELLO), quienLleva(p, SELLO)]).toEqual([1, quien]);
      for (const g of p.grupo) for (const [ranura, id] of Object.entries(g.equipo)) expect(piezaPorId(id)!.ranura).toBe(ranura);
    }
    expect(p.dinero).toBe(999);
  });

  it('una partida con el mismo sello en dos sitios se queda con uno, sin tocar lo demás', () => {
    const p = conSello();
    p.grupo[2].equipo = { arma: 'crawly-arma-1', proteccion: 'crawly-proteccion-2', sello: SELLO };
    const leida = recargar(p);
    expect(copias(leida, SELLO)).toBe(1);
    expect(de(leida, 'crawly').equipo).toEqual({ arma: 'crawly-arma-1', proteccion: 'crawly-proteccion-2', sello: 'crawly-sello-0' });
  });

  it('se compra para quien se elija, y estrenarla no regala nada a los demás', () => {
    const p = { ...partidaNueva(), dinero: 200 };
    const { partida } = comprarEquipo(p, SELLO, 'crawly');
    expect([quienLleva(partida, SELLO), partida.dinero]).toEqual(['crawly', 90]);
    expect(partida.grupo.slice(0, 2)).toEqual(p.grupo.slice(0, 2));
  });
});
