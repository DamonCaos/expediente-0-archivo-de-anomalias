/** Lo propio de las cuatro criaturas de las calles: lo que hacen, cómo se anuncia y cómo se contesta. */
import { describe, expect, it } from 'vitest';
import { ACCIONES } from '../datos/acciones';
import { ESPECIES } from '../datos/anomalias';
import { ENCUENTROS } from '../datos/encuentros';
import { OBJETOS } from '../datos/objetos';
import { PROTOCOLOS } from '../datos/protocolos';
import { crearAnomalias, grupoInicial } from './combatientes';
import { etiquetasEstado } from './interfaz';
import {
  agilidadDe, arenaDe, buscar, cerrarRonda, crearCombate, defensaDe, ejecutarOrden, ordenDeRonda, ordenEnemiga, sellables,
} from './motor';
import { esNoticia } from './parte';
import type { EstadoMotor, Orden } from './tipos';

const NUEVAS = ['masa-madre', 'borron', 'revisor-sin-billete', 'reloj-de-arena'];
const combate = (anomalias: string[], protocolo = 'nunca-repitas', conocido = false): EstadoMotor => crearCombate(
  grupoInicial(), crearAnomalias(anomalias), OBJETOS.map(({ id, nombre }) => ({ id, nombre, cantidad: 3 })), PROTOCOLOS[protocolo], conocido,
);
const sinAzar = () => 0;
/** El objetivo, el primero; la acción, según la segunda tirada. */
const tiradas = (...n: number[]) => { let i = 0; return () => n[i++] ?? 0; };
const hace = (actorId: string, clave: string, objetivoId?: string): Orden => ({ actorId, tipo: ACCIONES[clave].tipo, clave, objetivoId });
const siglas = (e: EstadoMotor, id: string) => etiquetasEstado(buscar(e, id)!).map((t) => t.sigla);

describe('las cuatro fichas', () => {
  it('cada número, respecto al Esqueleto del campanario', () => {
    const E = ESPECIES['esqueleto-campanario'].base;
    const veces = (id: string) => (['pvMax', 'fuerza', 'defensa'] as const)
      .map((k) => Math.round((ESPECIES[id].base[k] / E[k]) * 10) / 10);
    // Los de la ficha, salvo lo que pidió el simulador: la vida de Masa madre
    // (era 1,2: saltarse su regla salía gratis) y la vida y la defensa del
    // Revisor (eran 1 y 1: a nivel 2 no llegaba a levantar la perforadora).
    expect(Object.fromEntries(NUEVAS.map((id) => [id, veces(id)]))).toEqual({
      'masa-madre': [1.3, 0.7, 1.1], borron: [0.8, 0.8, 0.7], 'revisor-sin-billete': [1.3, 1, 1.1], 'reloj-de-arena': [1.3, 0.9, 1.1],
    });
    expect(ESPECIES.borron.base.agilidad).toBeGreaterThan(Math.max(...grupoInicial().map((p) => p.agilidad), E.agilidad));
  });

  it('un punto débil y una resistencia cada una, y ningún poder nuevo: solo expediente', () => {
    const afinidades = Object.fromEntries(NUEVAS.map((id) => {
      const a = Object.entries(ESPECIES[id].afinidad);
      return [id, [a.filter(([, n]) => n > 1).map(([e]) => e), a.filter(([, n]) => n < 1).map(([e]) => e)]];
    }));
    expect(afinidades).toEqual({
      'masa-madre': [['fuego'], ['tinta']], borron: [['lacre'], ['umbra']],
      'revisor-sin-billete': [['plomo'], ['tinta']], 'reloj-de-arena': [['fuego'], ['plomo']],
    });
    for (const id of NUEVAS) {
      expect(ESPECIES[id].poderes, id).toEqual([]);
      expect(ESPECIES[id].botin.probabilidadObjeto, id).toBeGreaterThan(0);
    }
  });

  it('lo que hacen se lee antes de que lo hagan', () => {
    for (const id of NUEVAS) for (const { clave } of ESPECIES[id].conducta) expect(ACCIONES[clave].anticipo, clave).toBeDefined();
    const { mensajes } = ejecutarOrden(combate(['revisor-sin-billete']), hace('revisor-sin-billete', 'perforar', 'pristel'), sinAzar);
    expect(mensajes[0]).toBe('Revisor sin billete levanta la perforadora hacia Pristel.');
    expect(mensajes[1]).toContain('usa Perforar sobre Pristel');
  });

  it('si alguien rompe la regla, ninguna contesta curando a las suyas', () => {
    for (const [id, responde] of [['masa-madre', 'Atacar'], ['borron', 'Borrar un nombre'], ['revisor-sin-billete', 'Perforar'], ['reloj-de-arena', 'Atacar']]) {
      let estado = combate([id], 'nunca-repitas', true);
      let mensajes: string[] = [];
      for (let i = 0; i < 3; i++) ({ estado, mensajes } = ejecutarOrden(estado, hace('fluxor', 'atacar', id), sinAzar));
      expect(mensajes.join(' '), id).toContain(`responde con ${responde}`);
    }
  });
});

describe('Masa madre', () => {
  const pareja = () => combate(ENCUENTROS.hornada.anomalias, 'no-mires');

  it('Fermentar cura a la otra, nunca a sí misma, y solo si le falta vida', () => {
    const entera = pareja();
    expect(ordenEnemiga(entera, 'masa-madre', tiradas(0, 0))).toMatchObject({ clave: 'atacar', objetivoId: 'fluxor' });
    buscar(entera, 'masa-madre')!.pv = 1;
    expect(ordenEnemiga(entera, 'masa-madre', tiradas(0, 0)).clave).toBe('atacar');
    buscar(entera, 'esqueleto-campanario')!.pv = 50;
    const orden = ordenEnemiga(entera, 'masa-madre', tiradas(0, 0));
    expect(orden).toMatchObject({ clave: 'fermentar', objetivoId: 'esqueleto-campanario' });
    const { estado, mensajes } = ejecutarOrden(entera, orden, sinAzar);
    expect(buscar(estado, 'esqueleto-campanario')!.pv).toBe(64);
    expect(mensajes[0]).toBe('Masa madre burbujea.');
  });

  it('entre varias, a la que menos vida le queda; ni a la caída ni a la contenida', () => {
    const e = combate(['masa-madre', 'esqueleto-campanario', 'muerto-de-ayer', 'muerto-de-ayer']);
    buscar(e, 'esqueleto-campanario')!.pv = 40;
    buscar(e, 'muerto-de-ayer')!.pv = 30;
    buscar(e, 'muerto-de-ayer-2')!.pv = 0;
    const aQuien = () => ordenEnemiga(e, 'masa-madre', tiradas(0, 0)).objetivoId;
    expect(aQuien()).toBe('muerto-de-ayer');
    buscar(e, 'muerto-de-ayer')!.sellada = true;
    expect(aQuien()).toBe('esqueleto-campanario');
  });

  it('sola, solo le queda hincharse o pegar flojo', () => {
    const sola = combate(['masa-madre']);
    buscar(sola, 'masa-madre')!.pv = 20;
    const claves = new Set(Array.from({ length: 100 }, (_, i) => ordenEnemiga(sola, 'masa-madre', tiradas(0, i / 100)).clave));
    expect(claves).toEqual(new Set(['atacar', 'hincharse']));
  });

  it('hinchada le entra menos, lo que queda de ronda y la siguiente entera', () => {
    let e = pareja();
    const golpe = (de: EstadoMotor) => buscar(de, 'masa-madre')!.pv
      - buscar(ejecutarOrden(de, hace('fluxor', 'atacar', 'masa-madre'), sinAzar).estado, 'masa-madre')!.pv;
    const normal = golpe(e);
    const fuego = (de: EstadoMotor) => buscar(de, 'masa-madre')!.pv
      - buscar(ejecutarOrden(de, hace('crawly', 'umbra', 'masa-madre'), sinAzar).estado, 'masa-madre')!.pv;
    const magia = fuego(e);
    ({ estado: e } = ejecutarOrden(e, { actorId: 'masa-madre', tipo: 'habilidad', clave: 'hincharse' }, sinAzar));
    expect(siglas(e, 'masa-madre')).toEqual(['HIN']);
    expect(golpe(e)).toBe(normal - 6);
    // A la magia le importa la mitad.
    expect(fuego(e)).toBe(magia - 3);
    ({ estado: e } = cerrarRonda(e));
    expect(golpe(e)).toBe(normal - 6);
    ({ estado: e } = cerrarRonda(e));
    expect(siglas(e, 'masa-madre')).toEqual([]);
    expect(defensaDe(buscar(e, 'masa-madre')!)).toBe(ESPECIES['masa-madre'].base.defensa);
  });
});

describe('El borrón', () => {
  const pareja = () => combate(ENCUENTROS.borrado.anomalias, 'silencio');

  it('Borrar un nombre quita cordura y deja sin magias un turno entero', () => {
    const { estado } = ejecutarOrden(pareja(), hace('borron', 'borrar-nombre', 'pristel'), sinAzar);
    const pristel = buscar(estado, 'pristel')!;
    expect(pristel.corduraMax - pristel.cordura).toBe(9);
    expect(siglas(estado, 'pristel')).toEqual(['MUD']);
  });

  it('si nadie le hace daño en una ronda, en la siguiente le fallan golpes, no magias', () => {
    let e = pareja();
    const cierre = cerrarRonda(e);
    expect(cierre.mensajes.join(' ')).toContain('Nadie ha tocado a El borrón');
    expect(esNoticia(e, cierre.estado)).toBe(true);
    e = cierre.estado;
    expect(siglas(e, 'borron')).toEqual(['BOR']);
    const vida = (clave: string, actor: string, tirada: number) =>
      buscar(ejecutarOrden(e, hace(actor, clave, 'borron'), () => tirada).estado, 'borron')!.pv;
    expect(vida('atacar', 'fluxor', 0.39)).toBe(72);
    expect(vida('atacar', 'fluxor', 0.41)).toBeLessThan(72);
    expect(vida('umbra', 'crawly', 0.1)).toBeLessThan(72);
    // Al que va con él no le pasa.
    expect(siglas(e, 'muerto-de-ayer')).toEqual([]);
    // Dura esa ronda, si en ella se le acierta.
    const tocado = ejecutarOrden(e, hace('crawly', 'umbra', 'borron'), sinAzar).estado;
    const despues = cerrarRonda(tocado);
    expect(siglas(despues.estado, 'borron')).toEqual([]);
    expect(despues.mensajes.join(' ')).toContain('vuelve a tener bordes');
  });

  it('basta con un golpe, o con el veneno, para que no pase; y cada ronda se cuenta de nuevo', () => {
    let e = ejecutarOrden(pareja(), hace('fluxor', 'atacar', 'borron'), sinAzar).estado;
    ({ estado: e } = cerrarRonda(e));
    expect(siglas(e, 'borron')).toEqual([]);
    expect(e.tocadas).toEqual([]);
    buscar(e, 'borron')!.estados.veneno = 3;
    e = ejecutarOrden(e, hace('borron', 'atacar', 'fluxor'), sinAzar).estado;
    ({ estado: e } = cerrarRonda(e));
    expect(siglas(e, 'borron')).toEqual(['VEN']);
    // Darle al otro no cuenta.
    buscar(e, 'borron')!.estados = {};
    e = ejecutarOrden(e, hace('fluxor', 'atacar', 'muerto-de-ayer'), sinAzar).estado;
    expect(siglas(cerrarRonda(e).estado, 'borron')).toEqual(['BOR']);
  });
});

describe('Revisor sin billete', () => {
  const perfora = (e: EstadoMotor, a = 'pristel') => ejecutarOrden(e, hace('revisor-sin-billete', 'perforar', a), sinAzar);
  const vida = (e: EstadoMotor, id = 'pristel') => buscar(e, id)!.pv;

  it('la primera pica: pierde el turno, y la marca se queda a la vista', () => {
    const inicial = combate(['revisor-sin-billete']);
    let { estado } = perfora(inicial);
    expect(siglas(estado, 'pristel')).toEqual(['TRÁ']);
    const turno = ejecutarOrden(estado, hace('pristel', 'atacar', 'revisor-sin-billete'), sinAzar);
    expect(turno.actua).toBe(false);
    estado = turno.estado;
    expect(siglas(estado, 'pristel')).toEqual(['PIC']);
    // Solo es un turno.
    expect(ejecutarOrden(estado, hace('pristel', 'atacar', 'revisor-sin-billete'), sinAzar).actua).toBe(true);
  });

  it('la segunda, al mismo, duele mucho más, le quita la marca y no le quita el turno', () => {
    const inicial = combate(['revisor-sin-billete']);
    const una = perfora(inicial).estado;
    const primera = vida(inicial) - vida(una);
    const dos = perfora(una);
    expect(vida(una) - vida(dos.estado)).toBeGreaterThan(primera * 3);
    expect(dos.mensajes.join(' ')).toContain('ya estaba picado');
    expect(siglas(dos.estado, 'pristel')).toEqual([]);
    expect(ejecutarOrden(dos.estado, hace('pristel', 'atacar', 'revisor-sin-billete'), sinAzar).actua).toBe(true);
  });

  it('a otro distinto solo lo pica: la marca es de cada cual', () => {
    const e = perfora(perfora(combate(['revisor-sin-billete'])).estado, 'crawly').estado;
    expect([siglas(e, 'pristel'), siglas(e, 'crawly'), siglas(e, 'fluxor')]).toEqual([['TRÁ'], ['TRÁ'], []]);
  });

  it('el Botiquín quita el trámite y también la marca', () => {
    let e = perfora(combate(['revisor-sin-billete'])).estado;
    e = ejecutarOrden(e, { actorId: 'fluxor', tipo: 'objeto', clave: 'botiquin', objetivoId: 'pristel' }, sinAzar).estado;
    expect(siglas(e, 'pristel')).toEqual([]);
    expect(perfora(e).mensajes.join(' ')).not.toContain('ya estaba picado');
  });

  it('a una anomalía en trámite no le sale la marca, y sigue colando una sola vez', () => {
    const e = ejecutarOrden(combate(['revisor-sin-billete']), hace('fluxor', 'poner-en-tramite', 'revisor-sin-billete'), sinAzar).estado;
    buscar(e, 'revisor-sin-billete')!.estados = {};
    expect(siglas(e, 'revisor-sin-billete')).toEqual([]);
  });
});

describe('Reloj de arena humano', () => {
  const solo = () => combate(ENCUENTROS.arena.anomalias, 'no-mires');
  const ID = 'reloj-de-arena';

  it('cae un grano al cerrar cada ronda, a la tercera se da la vuelta y vuelta a empezar', () => {
    let e = solo();
    buscar(e, ID)!.pv = 60;
    const visto: unknown[] = [];
    for (let i = 0; i < 6; i++) {
      const { quedan } = arenaDe(e, buscar(e, ID)!)!;
      const { estado, vueltas, mensajes, deshecha } = cerrarRonda(e);
      visto.push([quedan, vueltas.length, buscar(estado, ID)!.pv, siglas(estado, ID).join()]);
      expect(deshecha).toBe(false);
      expect(mensajes.length).toBeGreaterThan(0);
      e = estado;
    }
    // Cura el 12 % de 117 y la prisa le dura una ronda.
    expect(visto).toEqual([[3, 0, 60, ''], [2, 0, 60, ''], [1, 1, 74, 'VEL'], [3, 0, 74, ''], [2, 0, 74, ''], [1, 1, 88, 'VEL']]);
  });

  it('con prisa actúa antes que todos; sin ella, el último', () => {
    let e = solo();
    expect(ordenDeRonda(e).pop()).toBe(ID);
    for (let i = 0; i < 3; i++) ({ estado: e } = cerrarRonda(e));
    expect(ordenDeRonda(e)[0]).toBe(ID);
    expect(agilidadDe(buscar(e, ID)!)).toBe(ESPECIES[ID].base.agilidad + 10);
    ({ estado: e } = cerrarRonda(e));
    expect(ordenDeRonda(e).pop()).toBe(ID);
  });

  it('no cura de más, ni a quien ya ha caído o está contenida', () => {
    const casi = solo();
    casi.ronda = 3;
    buscar(casi, ID)!.pv = 110;
    expect(buscar(cerrarRonda(casi).estado, ID)!.pv).toBe(117);
    for (const fuera of [{ pv: 0 }, { sellada: true, pv: 30 }]) {
      const e = combate([ID, 'esqueleto-campanario'], 'no-mires');
      e.ronda = 3;
      Object.assign(buscar(e, ID)!, fuera);
      const { estado, vueltas, mensajes } = cerrarRonda(e);
      expect([buscar(estado, ID)!.pv, vueltas, mensajes]).toEqual([fuera.pv, [], []]);
      expect(arenaDe(e, buscar(e, ID)!)).toBeNull();
    }
  });

  it('cuenta rondas, no tiempo: mirar, pensar o intentar huir no la mueven', () => {
    const e = solo();
    for (let i = 0; i < 50; i++) { arenaDe(e, buscar(e, ID)!); sellables(e); ordenDeRonda(e); }
    expect(arenaDe(e, buscar(e, ID)!)!.quedan).toBe(3);
    const huye = ejecutarOrden(e, { actorId: 'fluxor', tipo: 'huir', clave: 'huir' }, () => 0.99).estado;
    expect(huye.resultado).toBe('en-curso');
    expect(arenaDe(huye, buscar(huye, ID)!)!.quedan).toBe(3);
    // Y quien se va, se va: el combate siguiente empieza con toda la arena.
    expect(ejecutarOrden(e, { actorId: 'fluxor', tipo: 'huir', clave: 'huir' }, sinAzar).estado.resultado).toBe('huida');
    expect(arenaDe(solo(), buscar(solo(), ID)!)!.quedan).toBe(3);
  });
});
