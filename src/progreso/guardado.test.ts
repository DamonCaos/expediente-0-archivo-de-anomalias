import { describe, expect, it } from 'vitest';
import { azar } from '../combate/bots';
import { crearAnomalias } from '../combate/combatientes';
import { crearCombate } from '../combate/motor';
import { PROTOCOLOS } from '../datos/protocolos';
import { cosasDe, sePisa } from '../historia/cosas';
import { alLlegar, interactuar, objetivo } from '../historia/historia';
import { TUMORES } from '../datos/tumores';
import { empezarCuenta } from '../mapa/tumores';
import { alContinuar, opcionesTitulo, resumenPartida } from '../interfaz/titulo';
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

/** La misma partida tal como la escribía la versión 2: todo suelto y sin saber de otras zonas. */
const comoLaVersion2 = ({ zona, casos, responsable, avisos, ...suelta }: Partida) =>
  ({ ...suelta, version: 2, marcas: [...suelta.marcas, ...avisos] });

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
    expect(opcionesTitulo(otra.hayPartida, otra.problema).map((o) => o.texto)).toEqual(['Continuar', 'Nueva partida']);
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
    expect(opcionesTitulo(false, sesion.problema).map((o) => o.id)).toEqual(['nueva']);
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
    // Lo que tenía sigue igual, y lo que entonces no existía aparece a cero.
    const { inventario, ...elResto } = loDeAntes;
    expect(partida).toMatchObject(elResto);
    expect(partida.inventario).toEqual([...inventario, { id: 'sales', nombre: 'Sales de amoníaco', cantidad: 0 }]);
    expect(partida).toMatchObject({
      version: 3, zona: 'brumalta', casos: {}, responsable: null, avisos: [],
      fase: 'investigacion', mapa: 'brumalta', pistas: [], resueltos: [], marcas: [], desenlace: null,
    });
  });

  it.each(['contencion', 'eliminacion'] as const)('la versión 2, terminada por %s, se lee igual que era y con su final', (desenlace) => {
    const cerrada: Partida = {
      ...enBrumalta(), fase: 'cerrada', mapa: 'tren', posicion: { tileX: 8, tileY: 4 }, desenlace, segundos: 2741, dinero: 388,
      pistas: ['reloj', 'panadera', 'pauta'], resueltos: ['recepcion', 'deposito', 'relojero'], marcas: ['billete-1', 'rejilla', 'pan'],
      avisos: desenlace === 'contencion' ? ['invocado'] : [],
      expedientes: desenlace === 'contencion' ? { archivero: 2, relojero: 1 } : { archivero: 1 },
    };
    const leidaYa = leida(JSON.stringify(comoLaVersion2(cerrada)));
    expect(leidaYa).toEqual(cerrada);
    // Y una vez escrita a la manera de ahora, lo mismo.
    expect(leida(serializarPartida(leidaYa))).toEqual(cerrada);
    // «Continuar» sigue viaje.
    expect(alContinuar(leidaYa)).toEqual({ a: 'viaje', zona: 'clasificadora' });
  });

  it('en disco va por partes: lo del grupo, la zona que se juega y las que ya están cerradas', () => {
    const escrita = JSON.parse(serializarPartida({ ...enBrumalta(), avisos: ['invocado'], pistas: ['reloj'] }));
    expect(Object.keys(escrita)).toEqual(['version', 'compartido', 'zona', 'casos']);
    expect(Object.keys(escrita.compartido).sort()).toEqual([
      'avisos', 'claves', 'combatesGanados', 'dinero', 'equipoPoseido', 'expedientes', 'grupo', 'inventario', 'probados', 'segundos',
    ]);
    expect(escrita.zona).toMatchObject({ id: 'brumalta', fase: 'investigacion', mapa: 'brumalta', pistas: ['reloj'], desenlace: null });
    // Con una de las partes rota se pierde esa, no las demás.
    expect(leida(JSON.stringify({ ...escrita, zona: 'x', casos: 7 }))).toMatchObject({ avisos: ['invocado'], zona: 'brumalta', pistas: [] });
    expect(problema(JSON.stringify({ ...escrita, compartido: null }))).toBe('ilegible');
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
    expect(f({ fase: 'fase-9' as Partida['fase'] })).toBe('investigacion');
  });
});

describe('lo que falta para el próximo encuentro', () => {
  it('se guarda tal cual: recargar no lo adelanta, ni lo atrasa, ni lo vuelve a sortear', () => {
    const p = { ...enBrumalta(), encuentros: { semilla: 77, falta: 3.4375 } };
    let q = p;
    for (let i = 0; i < 20; i++) q = leida(serializarPartida(q));
    expect(q.encuentros).toEqual(p.encuentros);
  });

  it('una partida de antes de los tumores se lee entera y con una cuenta normal, siempre la misma', () => {
    const entera: Partida = { ...enBrumalta(), segundos: 640, resueltos: ['recepcion'], pistas: ['reloj'] };
    const { encuentros: _, ...vieja } = comoLaVersion2(entera);
    const q = leida(JSON.stringify(vieja));
    expect(q).toEqual({ ...entera, encuentros: empezarCuenta(641) });
    expect(leida(JSON.stringify(vieja))).toEqual(q);
    expect(leida(JSON.stringify(deLaVersion1())).encuentros.falta).toBeGreaterThanOrEqual(TUMORES.brumalta!.cada[0]);
  });

  it('cada partida nueva tiene sus encuentros', () => {
    const cuentas = Array.from({ length: 5 }, () => {
      const sesion = new Sesion(almacen().abrir);
      sesion.empezarDeCero();
      return sesion.partida.encuentros.falta;
    });
    expect(new Set(cuentas).size).toBeGreaterThan(1);
  });
});

describe('dos pestañas a la vez', () => {
  it('la que cede deja de escribir, y lo jugado en la otra queda', () => {
    const { datos, abrir } = almacen(serializarPartida(enBrumalta()));
    const [vieja, nueva] = [new Sesion(abrir), new Sesion(abrir)];
    expect(vieja.partida.dinero).toBe(60);
    nueva.guardar({ ...nueva.partida, dinero: 500 });
    vieja.ceder();
    // El autoguardado de por dónde anda el grupo, al esconderse o cada poco.
    vieja.guardar({ ...vieja.partida, posicion: { tileX: 17, tileY: 22 } });
    expect(vieja.cedida).toBe(true);
    expect(leida(datos.get(CLAVE_GUARDADO)!).dinero).toBe(500);
    // Al volver a ella se recarga la página, y entonces ya parte de lo último.
    expect(new Sesion(abrir).partida.dinero).toBe(500);
  });
});

describe('datos corruptos', () => {
  it('la bolsa vacía sigue vacía: recargar no regala los objetos del principio', () => {
    const con = (inventario: unknown) => serializarPartida({ ...enBrumalta(), inventario: inventario as Partida['inventario'] });
    expect(leida(con([])).inventario.every((o) => o.cantidad === 0)).toBe(true);
    expect(leida(con('x')).inventario).toEqual(partidaNueva().inventario);
  });

  it('lo que se lleva puesto es del grupo, aunque la lista no lo diga', () => {
    const p = enBrumalta();
    p.grupo[0].equipo.arma = 'fluxor-arma-1';
    expect(leida(serializarPartida(p)).equipoPoseido).toContain('fluxor-arma-1');
  });

  /**
   * Partidas de todas las fases, escritas como ahora y como la versión 2, con
   * hasta tres cosas cambiadas por basura: o se dice que no se puede leer, o
   * lo que sale se puede jugar.
   */
  it('con basura en cualquier sitio, o se rechaza o se puede jugar', () => {
    const rng = azar(20261231);
    const una = <T>(lista: T[]): T => lista[Math.floor(rng() * lista.length)];
    const basura = (): unknown => una([null, -1, 0, 1.5, 1e300, '', 'x', [], {}, true, [null], { a: 1 }, 'constructor', '__proto__', ['constructor']]);
    const rutas = (o: object, base: string[] = []): string[][] => Object.entries(o)
      .flatMap(([k, v]) => [[...base, k], ...(v && typeof v === 'object' ? rutas(v, [...base, k]) : [])]);
    let leidas = 0;
    for (let n = 0; n < 4000; n++) {
      const entera: Partida = {
        ...partidaNueva(), fase: una(['llegada', 'investigacion', 'archivo', 'resuelta', 'salida', 'cerrada']),
        mapa: una(['tren', 'brumalta', 'recepcion', 'deposito', 'antesala']), desenlace: una([null, 'contencion', 'eliminacion']),
        pistas: ['reloj', 'pauta'], marcas: ['billete-1', 'rejilla'], resueltos: ['recepcion'],
        expedientes: { archivero: 2 }, probados: { archivero: ['fuego'] },
      };
      const p = JSON.parse(n % 2 ? serializarPartida(entera) : JSON.stringify(comoLaVersion2(entera)));
      const tocadas: string[] = [];
      for (let k = una([1, 2, 3]); k > 0; k--) {
        const ruta = una(rutas(p));
        const dentro = ruta.slice(0, -1).reduce((o, clave) => o[clave], p);
        dentro[ruta[ruta.length - 1]] = basura();
        tocadas.push(ruta.join('.'));
      }
      const lectura = leerPartida(JSON.stringify(p));
      if ('problema' in lectura) continue;
      leidas++;
      const q = lectura.partida;
      const que = tocadas.join(', ');
      expect(sePisa(q, q.posicion.tileX, q.posicion.tileY), que).toBe(true);
      expect(leida(serializarPartida(q)), que).toEqual(q);
      const numeros = [q.dinero, q.combatesGanados, ...q.inventario.map((o) => o.cantidad),
        ...q.grupo.flatMap((c) => [c.nivel, c.experiencia, c.pv, c.pm, c.cordura])];
      expect(numeros.every((x) => Number.isInteger(x) && x >= 0), que).toBe(true);
      expect(q.encuentros.falta >= 0 && q.encuentros.falta < 100, que).toBe(true);
      for (const c of cosasDe(q)) expect(interactuar(q, c.id), que).not.toBeNull();
      alLlegar(q);
      expect(objetivo(q), que).toBeTruthy();
      const estado = crearCombate(combatientesDesdePartida(q), crearAnomalias(['archivero']), q.inventario, PROTOCOLOS.silencio);
      aplicarResultadoCombate(q, { ...estado, resultado: 'victoria', experienciaGanada: 40 }, 1, rng);
    }
    expect(leidas).toBeGreaterThan(1500);
  });
});

describe('título', () => {
  it('sin nada guardado, empieza; con algo, continúa o empieza otra, y nada más', () => {
    expect(opcionesTitulo(false, null).map((o) => o.texto)).toEqual(['Nueva partida']);
    expect(resumenPartida(partidaNueva(), false, null)).toBe('');
    expect(opcionesTitulo(true, null).map((o) => o.texto)).toEqual(['Continuar', 'Nueva partida']);
    expect(opcionesTitulo(true, 'ilegible').map((o) => o.texto)).toEqual(['Nueva partida']);
    expect(alContinuar(enBrumalta())).toEqual({ a: 'mapa' });
    const cerrada: Partida = { ...partidaNueva(), fase: 'cerrada', desenlace: 'contencion', segundos: 3900 };
    expect(alContinuar(cerrada)).toEqual({ a: 'viaje', zona: 'clasificadora' });
    expect(resumenPartida(cerrada, true, null)).toBe('Brumalta: zona terminada · 1 h 5 min');
    expect(resumenPartida({ ...enBrumalta(), segundos: 125 }, true, null)).toBe('Brumalta · Nv 1/1/1 · 2 min');
  });
});
