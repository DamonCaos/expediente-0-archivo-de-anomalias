import { describe, expect, it } from 'vitest';
import { crearAnomalias } from '../combate/combatientes';
import { crearCombate } from '../combate/motor';
import { PROTOCOLOS } from '../datos/protocolos';
import { opcionesTitulo, resumenPartida } from '../interfaz/titulo';
import {
  CLAVE_APARTADA, CLAVE_GUARDADO, Sesion, VERSION_GUARDADO, leerPartida, serializarPartida, type Almacen,
} from './guardado';
import {
  aplicarResultadoCombate, combatientesDesdePartida, comprarObjeto, estadisticasDe, experienciaParaNivel,
  partidaNueva, registrarClave, type Partida,
} from './progreso';

/** Almacén de pega: se puede llenar (no escribe) o bloquear (no deja ni mirar). */
const almacen = (inicial?: string) => {
  const datos = new Map<string, string>(inicial === undefined ? [] : [[CLAVE_GUARDADO, inicial]]);
  const estado = { lleno: false, bloqueado: false };
  const local: Almacen = {
    getItem: (c) => datos.get(c) ?? null,
    setItem: (c, v) => { if (estado.lleno) throw new Error('QuotaExceededError'); datos.set(c, v); },
    removeItem: (c) => { datos.delete(c); },
  };
  return {
    datos, estado,
    abrir: () => { if (estado.bloqueado) throw new Error('SecurityError'); return local; },
  };
};

const enBrumalta = (): Partida => ({
  ...partidaNueva(), fase: 'investigacion', mapa: 'brumalta', posicion: { tileX: 16, tileY: 22 },
});
const leida = (texto: string): Partida => {
  const lectura = leerPartida(texto);
  if ('problema' in lectura) throw new Error(lectura.problema);
  return lectura.partida;
};
const problema = (texto: string) => {
  const lectura = leerPartida(texto);
  return 'problema' in lectura ? lectura.problema : null;
};

/** Una partida tal como la escribía la versión 1, avanzada. */
const deLaVersion1 = () => {
  const grupo = partidaNueva().grupo.map((p) => {
    const q = { ...p, nivel: 4, experiencia: experienciaParaNivel(4) + 7 };
    const s = estadisticasDe(q);
    return { ...q, pv: s.pvMax - 11, pm: s.pmMax, cordura: s.corduraMax };
  });
  grupo[0].equipo = { ...grupo[0].equipo, arma: 'fluxor-arma-1' };
  return {
    version: 1, grupo, dinero: 312,
    inventario: [
      { id: 'pocion', nombre: 'Poción', cantidad: 5 }, { id: 'tonico-cordura', nombre: 'Tónico de cordura', cantidad: 0 },
      { id: 'botiquin', nombre: 'Botiquín', cantidad: 2 },
    ],
    equipoPoseido: [...partidaNueva().equipoPoseido, 'fluxor-arma-1'],
    claves: ['clave-no-mires'], combatesGanados: 9,
    expedientes: { archivero: 3 }, probados: { archivero: ['lacre'] },
  };
};

describe('partida de sesión', () => {
  it('el tiempo jugado se suma por segundos enteros y llega a disco al guardar', () => {
    const disco = almacen();
    const sesion = new Sesion(disco.abrir);
    sesion.guardar(sesion.partida);
    for (let i = 0; i < 100; i++) sesion.sumarTiempo(16.7);
    expect(sesion.partida.segundos).toBe(1);
    sesion.sumarTiempo(400);
    sesion.guardar(sesion.partida);
    expect(new Sesion(disco.abrir).partida.segundos).toBe(2);
  });

  it('con el disco lleno y otra partida en él, lo comprado, lo leído y lo peleado se conservan', () => {
    const disco = almacen(serializarPartida(enBrumalta()));
    disco.estado.lleno = true;
    const sesion = new Sesion(disco.abrir);
    sesion.guardar(comprarObjeto(sesion.partida, 'pocion').partida);
    expect(sesion.soloEnSesion).toBe(true);
    sesion.guardar(registrarClave(sesion.partida, 'clave-silencio'));

    const combate = crearCombate(combatientesDesdePartida(sesion.partida), crearAnomalias(['archivero']),
      sesion.partida.inventario, PROTOCOLOS.silencio, true);
    combate.resultado = 'huida';
    sesion.guardar(aplicarResultadoCombate(sesion.partida, combate).partida);

    expect(sesion.partida.dinero).toBe(35);
    expect(sesion.partida.inventario.find((o) => o.id === 'pocion')!.cantidad).toBe(4);
    expect(sesion.partida.claves).toEqual(['clave-silencio']);
    // Y en cuanto se puede escribir, se escribe todo.
    disco.estado.lleno = false;
    sesion.guardar(sesion.partida);
    expect(sesion.soloEnSesion).toBe(false);
    expect(new Sesion(disco.abrir).partida).toEqual(sesion.partida);
  });

  it('con el acceso bloqueado se juega igual, y se sabe que no queda guardado', () => {
    const disco = almacen();
    disco.estado.bloqueado = true;
    const sesion = new Sesion(disco.abrir);
    expect([sesion.hayPartida, sesion.soloEnSesion]).toEqual([false, true]);
    sesion.guardar({ ...sesion.partida, dinero: 777 });
    expect([sesion.partida.dinero, sesion.hayPartida, sesion.soloEnSesion]).toEqual([777, true, true]);
    disco.estado.bloqueado = false;
    sesion.guardar({ ...sesion.partida, dinero: 778 });
    expect(sesion.soloEnSesion).toBe(false);
    expect(leida(disco.datos.get(CLAVE_GUARDADO)!).dinero).toBe(778);
  });

  it('si al abrir no se pudo mirar y había una partida, se aparta antes de escribir encima', () => {
    const vieja = serializarPartida({ ...enBrumalta(), dinero: 999 });
    const disco = almacen(vieja);
    disco.estado.bloqueado = true;
    const sesion = new Sesion(disco.abrir);
    sesion.guardar(sesion.partida);
    disco.estado.bloqueado = false;
    sesion.guardar(sesion.partida);
    expect(disco.datos.get(CLAVE_APARTADA)).toBe(vieja);
  });

  it('borrar con el disco lleno empieza de cero en la sesión y lo dice', () => {
    const disco = almacen(serializarPartida({ ...enBrumalta(), dinero: 500 }));
    const sesion = new Sesion(disco.abrir);
    expect(sesion.partida.dinero).toBe(500);
    disco.estado.lleno = true;
    expect(sesion.empezarDeCero()).toMatchObject({ dinero: 60, fase: 'llegada', mapa: 'tren' });
    expect([sesion.partida.dinero, sesion.soloEnSesion]).toEqual([60, true]);
  });

  it('una nota leída ya es una partida que continuar', () => {
    const disco = almacen();
    expect(new Sesion(disco.abrir).hayPartida).toBe(false);
    const sesion = new Sesion(disco.abrir);
    sesion.guardar(registrarClave(enBrumalta(), 'clave-silencio'));
    const otra = new Sesion(disco.abrir);
    expect(otra.hayPartida).toBe(true);
    expect(opcionesTitulo(otra.partida, otra.hayPartida, otra.problema).map((o) => o.texto)).toEqual(['Continuar', 'Partida nueva']);
  });
});

describe('lo que no se sabe leer no se pisa', () => {
  it.each([
    ['ilegible', '{esto no es json'], ['ilegible', 'null'], ['ilegible', JSON.stringify({ version: 'dos' })],
    ['futura', JSON.stringify({ version: VERSION_GUARDADO + 1, sorpresa: true })],
  ])('%s: se avisa, y jugar no escribe encima', (que, texto) => {
    const disco = almacen(texto);
    const sesion = new Sesion(disco.abrir);
    expect([sesion.problema, sesion.hayPartida]).toEqual([que, false]);
    expect(opcionesTitulo(sesion.partida, false, sesion.problema).map((o) => o.id)).toEqual(['nueva']);
    expect(resumenPartida(sesion.partida, false, sesion.problema)).toContain('No se toca');
    sesion.guardar({ ...sesion.partida, dinero: 1 });
    expect(disco.datos.get(CLAVE_GUARDADO)).toBe(texto);
    expect(sesion.soloEnSesion).toBe(true);
    // Solo al decidirlo se empieza otra, y con copia.
    sesion.empezarDeCero();
    expect(disco.datos.get(CLAVE_APARTADA)).toBe(texto);
    expect(leida(disco.datos.get(CLAVE_GUARDADO)!).fase).toBe('llegada');
    expect([sesion.problema, sesion.soloEnSesion]).toEqual([null, false]);
  });

  it('si la copia no se puede hacer, lo que había sigue en su sitio', () => {
    const disco = almacen('roto');
    disco.estado.lleno = true;
    const sesion = new Sesion(disco.abrir);
    sesion.empezarDeCero();
    disco.estado.lleno = false;
    sesion.guardar(sesion.partida);
    expect(disco.datos.get(CLAVE_GUARDADO)).toBe('roto');
    expect(sesion.soloEnSesion).toBe(true);
  });
});

describe('leer una partida', () => {
  it('guardar y leer devuelve la misma, con todo lo del capítulo', () => {
    const partida: Partida = {
      ...enBrumalta(), fase: 'archivo', mapa: 'recepcion', posicion: { tileX: 10, tileY: 12 },
      pistas: ['reloj', 'dibujo'], marcas: ['poniente-cerrada'], segundos: 431,
    };
    expect(leida(serializarPartida(partida))).toEqual(partida);
  });

  it('la versión 1 conserva todo y queda en Brumalta con el caso por investigar', () => {
    const vieja = deLaVersion1();
    const partida = leida(JSON.stringify(vieja));
    const { version, ...loDeAntes } = vieja;
    expect(version).toBe(1);
    expect(partida).toMatchObject(loDeAntes);
    expect(partida).toMatchObject({
      version: 2, fase: 'investigacion', mapa: 'brumalta', pistas: [], resueltos: [], marcas: [], desenlace: null,
    });
  });

  it('las de antes de los expedientes también, y lo que no existe se descarta', () => {
    const { expedientes, probados, ...sinEso } = deLaVersion1();
    expect(expedientes && probados).toBeTruthy();
    expect(leida(JSON.stringify(sinEso))).toMatchObject({ expedientes: {}, probados: {}, dinero: 312 });
    const rara = leida(JSON.stringify({
      ...sinEso, expedientes: { archivero: 2, 'sello-viviente': 'x', inventada: 9 },
      probados: { archivero: ['lacre', 'queso'], inventada: ['fuego'], 'sello-viviente': 3 },
    }));
    expect([rara.expedientes, rara.probados]).toEqual([{ archivero: 2 }, { archivero: ['lacre'] }]);
  });

  it('el grupo son exactamente Fluxor, Pristel y Crawly', () => {
    const { grupo } = enBrumalta();
    const con = (g: unknown) => serializarPartida({ ...enBrumalta(), grupo: g as Partida['grupo'] });
    expect(problema(con([grupo[0], grupo[0], grupo[2]]))).toBe('ilegible');
    expect(problema(con(grupo.slice(0, 2)))).toBe('ilegible');
    expect(problema(con([...grupo, grupo[0]]))).toBe('ilegible');
    expect(problema(con([{ ...grupo[0], pv: 'mucha' }, grupo[1], grupo[2]]))).toBe('ilegible');
    // Desordenados sí valen: se ponen en fila.
    expect(leida(con([grupo[2], grupo[0], grupo[1]])).grupo.map((p) => p.id)).toEqual(['fluxor', 'pristel', 'crawly']);
  });

  it('una pieza de otro o de otra ranura vuelve a lo inicial, y la vida no pasa del máximo', () => {
    const rara = enBrumalta();
    rara.grupo[0].equipo.arma = 'crawly-sello-2';
    rara.grupo[0].pv = 9999;
    const { equipo, pv } = leida(serializarPartida(rara)).grupo[0];
    expect([equipo.arma, pv]).toEqual(['fluxor-arma-0', 86]);
  });

  it('nunca se reaparece dentro de una pared, bajo el agua ni en un sitio sin abrir', () => {
    const en = (cambios: Partial<Partida>) => {
      const { mapa, posicion } = leida(serializarPartida({ ...enBrumalta(), ...cambios }));
      return [mapa, posicion.tileX, posicion.tileY];
    };
    expect(en({ posicion: { tileX: 0, tileY: 0 } })).toEqual(['brumalta', 16, 22]);
    expect(en({ posicion: { tileX: 1.5, tileY: Number.NaN } })).toEqual(['brumalta', 16, 22]);
    expect(en({ mapa: 'deposito', posicion: { tileX: 15, tileY: 20 } })[0]).toBe('brumalta');
    expect(en({ fase: 'archivo', mapa: 'deposito', posicion: { tileX: 15, tileY: 9 } })).toEqual(['deposito', 15, 19]);
    expect(en({
      fase: 'archivo', mapa: 'deposito', posicion: { tileX: 15, tileY: 9 }, marcas: ['poniente-cerrada', 'levante-abierta'],
    })).toEqual(['deposito', 15, 9]);
    expect(en({ fase: 'llegada', mapa: 'brumalta' })[0]).toBe('tren');
  });

  it('fase y desenlace no se contradicen', () => {
    const f = (cambios: Partial<Partida>) => leida(serializarPartida({ ...enBrumalta(), ...cambios })).fase;
    expect(f({ fase: 'cerrada' })).toBe('archivo');
    expect(f({ fase: 'archivo', desenlace: 'contencion' })).toBe('resuelta');
    expect(f({ fase: 'cerrada', desenlace: 'eliminacion' })).toBe('cerrada');
    expect(f({ fase: 'capitulo-9' as Partida['fase'] })).toBe('investigacion');
  });
});

describe('título', () => {
  it('sin nada guardado, empieza; con la demo terminada, enseña cómo acabó', () => {
    expect(opcionesTitulo(partidaNueva(), false, null).map((o) => o.texto)).toEqual(['Empezar']);
    const cerrada: Partida = { ...partidaNueva(), fase: 'cerrada', desenlace: 'contencion', segundos: 3900 };
    expect(opcionesTitulo(cerrada, true, null)[0].texto).toBe('Ver el desenlace');
    expect(resumenPartida(cerrada, true, null)).toBe('Capítulo 1 terminado · 1 h 5 min');
    expect(resumenPartida({ ...enBrumalta(), segundos: 125 }, true, null)).toBe('Brumalta · Nv 1/1/1 · 2 min');
  });
});
