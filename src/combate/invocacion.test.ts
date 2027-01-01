/** Un jefe contenido acude una vez por combate, si se ha llenado su barra. */
import { afterEach, describe, expect, it } from 'vitest';
import { ESPECIES } from '../datos/anomalias';
import { ENCUENTROS } from '../datos/encuentros';
import { INVOCACIONES, invocacionPorId } from '../datos/invocaciones';
import { PROTOCOLOS } from '../datos/protocolos';
import { textoInvocable } from '../interfaz/archivo';
import { PANEL_CONTENIDO_ANCHO, anchoEstimado, textoBotin } from '../interfaz/paneles';
import { leerPartida, serializarPartida } from '../progreso/guardado';
import { aplicarResultadoCombate, invocacionesDe, partidaNueva, type Partida } from '../progreso/progreso';
import { crearAnomalias, grupoInicial } from './combatientes';
import { avisaRuptura, buscar, cerrarRonda, crearCombate, ejecutarOrden, porQueNo, vivos } from './motor';
import { ordenesLegales, planificarRonda } from './ordenes';
import { esNoticia } from './parte';
import type { EstadoMotor, Orden } from './tipos';

const RELOJ = 'parar-el-reloj';
const combate = (anomalias = ['archivero', 'sello-viviente'], invocaciones = [RELOJ], sabe = true): EstadoMotor =>
  crearCombate(grupoInicial(), crearAnomalias(anomalias), [], PROTOCOLOS['nunca-repitas'], sabe, {}, invocaciones);
const orden = (actorId: string, clave: string, objetivoId?: string): Orden => ({
  actorId, clave, objetivoId,
  tipo: clave === RELOJ ? 'invocar' : clave === 'atacar' || clave === 'defender' ? clave : 'habilidad',
});
const sinAzar = () => 0;
const llena = (e: EstadoMotor): EstadoMotor => ({ ...e, invocacion: 100 });

/** La ronda entera, como la juega la escena. */
function ronda(estado: EstadoMotor, ordenes: Orden[]): { estado: EstadoMotor; mensajes: string[] } {
  const dicho: string[] = [];
  for (const o of planificarRonda(estado, ordenes, sinAzar)) {
    const r = ejecutarOrden(estado, o, sinAzar);
    estado = r.estado;
    dicho.push(...r.mensajes);
  }
  return { estado: cerrarRonda(estado).estado, mensajes: dicho };
}

describe('barra de invocación', () => {
  it('empieza vacía en cada combate, y sin jefe contenido no existe', () => {
    expect(combate().invocacion).toBe(0);
    let sin = combate(undefined, []);
    sin = ejecutarOrden(sin, orden('fluxor', 'atacar', 'archivero'), sinAzar).estado;
    sin = ejecutarOrden(sin, orden('archivero', 'atacar', 'fluxor'), sinAzar).estado;
    expect(sin.invocacion).toBe(0);
    expect(ordenesLegales({ ...sin, invocacion: 100 }, [], 'fluxor').some((o) => o.tipo === 'invocar')).toBe(false);
  });

  it('sube al cumplir el Protocolo; romperlo con aviso la deja igual, y con castigo la baja', () => {
    const uno = ejecutarOrden(combate(), orden('fluxor', 'atacar', 'archivero'), sinAzar).estado;
    expect(uno.invocacion).toBe(8);
    expect(ejecutarOrden(uno, orden('fluxor', 'defender'), sinAzar).estado.invocacion).toBe(12);
    // Repetir: solo avisa la primera vez. La Contención se vacía; esta, no.
    const repite = ejecutarOrden(uno, orden('fluxor', 'atacar', 'archivero'), sinAzar).estado;
    expect([repite.contencion, repite.invocacion]).toEqual([0, 8]);
    const castigo = ejecutarOrden({ ...repite, invocacion: 50 }, orden('fluxor', 'atacar', 'archivero'), sinAzar);
    expect(castigo.estado.invocacion).toBe(30);
    expect(castigo.mensajes.join(' ')).toContain('La invocación baja');
  });

  it('el daño que se hace no cuenta: un golpe el doble de fuerte la llena igual', () => {
    const fuerte = combate();
    buscar(fuerte, 'fluxor')!.fuerza *= 2;
    const [a, b] = [combate(), fuerte].map((e) => ejecutarOrden(e, orden('fluxor', 'atacar', 'archivero'), sinAzar).estado);
    expect(buscar(b, 'archivero')!.pv).toBeLessThan(buscar(a, 'archivero')!.pv);
    expect(b.invocacion).toBe(a.invocacion);
  });

  it('sube con los golpes recibidos, más cuanto más duelen, y la represalia no cuenta', () => {
    const golpe = (fuerza: number) => {
      const e = combate();
      buscar(e, 'archivero')!.fuerza = fuerza;
      return ejecutarOrden(e, orden('archivero', 'atacar', 'crawly'), sinAzar).estado;
    };
    expect(golpe(15).invocacion).toBeGreaterThan(5);
    expect(golpe(30).invocacion).toBeGreaterThan(golpe(15).invocacion);
    // Tres veces lo mismo: a la tercera responden, y duele, pero no la llena.
    let e = combate(['sello-viviente']);
    for (let i = 0; i < 2; i++) e = ejecutarOrden(e, orden('fluxor', 'atacar', 'sello-viviente'), sinAzar).estado;
    const { pv } = buscar(e, 'fluxor')!;
    e = ejecutarOrden(e, orden('fluxor', 'atacar', 'sello-viviente'), sinAzar).estado;
    expect(buscar(e, 'fluxor')!.pv).toBeLessThan(pv);
    expect(e.invocacion).toBe(0);
  });

  it('se anuncia una vez al llenarse, y se para a leer', () => {
    const casi = { ...combate(), invocacion: 95 };
    const r = ejecutarOrden(casi, orden('fluxor', 'atacar', 'archivero'), sinAzar);
    expect(r.estado.invocacion).toBe(100);
    expect(r.mensajes.join(' ')).toContain('El Relojero puede acudir');
    expect(esNoticia(casi, r.estado)).toBe(true);
    const otra = ejecutarOrden(r.estado, orden('pristel', 'atacar', 'archivero'), sinAzar);
    expect(otra.mensajes.join(' ')).not.toContain('puede acudir');
  });
});

describe('invocar', () => {
  it('El Relojero para a todas las anomalías la ronda entera, lo llame quien lo llame', () => {
    // El Sello es el más rápido de todos y Crawly, casi el más lento.
    const antes = llena(combate());
    const { estado, mensajes } = ronda(antes, [
      orden('fluxor', 'atacar', 'archivero'), orden('pristel', 'defender'), orden('crawly', RELOJ),
    ]);
    expect(estado.grupo.map((c) => [c.pv, c.cordura])).toEqual(antes.grupo.map((c) => [c.pv, c.cordura]));
    expect(mensajes[0]).toContain('Crawly invoca. El Relojero acude');
    expect(mensajes.filter((m) => m.includes('se queda sin turno'))).toHaveLength(2);
    // El resto del grupo sí actúa, y a la siguiente ronda todo vuelve a andar.
    expect(buscar(estado, 'archivero')!.pv).toBeLessThan(buscar(antes, 'archivero')!.pv);
    expect(estado.enemigos.every((e) => !e.estados.detenido)).toBe(true);
    const luego = ronda(estado, [orden('fluxor', 'defender')]).estado;
    expect(vivos(luego.grupo).some((c, i) => c.pv < estado.grupo[i].pv || c.cordura < estado.grupo[i].cordura)).toBe(true);
  });

  it('paradas, tampoco responden a quien rompe la regla', () => {
    let e = combate();
    for (let i = 0; i < 2; i++) e = ejecutarOrden(e, orden('fluxor', 'atacar', 'archivero'), sinAzar).estado;
    e = ejecutarOrden(llena(e), orden('crawly', RELOJ), sinAzar).estado;
    expect(e.rupturas).toBe(1);
    const pv = buscar(e, 'fluxor')!.pv;
    const r = ejecutarOrden(e, orden('fluxor', 'atacar', 'archivero'), sinAzar);
    expect(r.mensajes.join(' ')).not.toContain('responde');
    expect(buscar(r.estado, 'fluxor')!.pv).toBe(pv);
  });

  it('una por combate: gasta la barra, no vuelve a llenarse y ya no se ofrece', () => {
    let e = ejecutarOrden(llena(combate()), orden('crawly', RELOJ), sinAzar).estado;
    expect([e.invocacion, e.invocada]).toEqual([0, RELOJ]);
    e = ronda(e, [orden('fluxor', 'atacar', 'archivero')]).estado;
    e = ronda(e, [orden('fluxor', 'defender')]).estado;
    expect(e.invocacion).toBe(0);
    expect(porQueNo(llena(e), orden('fluxor', RELOJ))).toContain('uno por combate');
    expect(ordenesLegales(llena(e), [], 'fluxor').some((o) => o.tipo === 'invocar')).toBe(false);
    // Y en la misma ronda, no lo pueden pedir dos.
    const listo = llena(combate());
    expect(ordenesLegales(listo, [], 'pristel').filter((o) => o.tipo === 'invocar')).toHaveLength(1);
    expect(ordenesLegales(listo, [orden('fluxor', RELOJ)], 'pristel').filter((o) => o.tipo === 'invocar')).toHaveLength(0);
  });

  it('sin la barra llena o sin haberlo contenido no acude, y pedirlo no gasta nada', () => {
    for (const [e, falta] of [[{ ...combate(), invocacion: 99 }, '99%'], [llena(combate(undefined, [])), 'no acude']] as const) {
      const r = ejecutarOrden(e, orden('fluxor', RELOJ), sinAzar);
      expect(r.mensajes.join(' ')).toContain(falta);
      expect([r.estado.invocada, r.estado.invocacion, r.estado.contencion]).toEqual([null, e.invocacion, 0]);
    }
  });

  it('es una decisión del grupo, como contener: ninguna regla la mira', () => {
    for (const protocolo of Object.values(PROTOCOLOS)) {
      const e = llena({ ...combate(), protocolo, ultimaOrden: { fluxor: { ...orden('fluxor', RELOJ), ronda: 0 } } });
      expect(avisaRuptura(e, orden('fluxor', RELOJ)), protocolo.id).toBe(false);
      const r = ejecutarOrden(e, orden('fluxor', RELOJ), sinAzar).estado;
      expect([r.rupturas, r.contencion], protocolo.id).toEqual([0, 0]);
    }
  });

  it('deshacer la ronda no la devuelve', () => {
    let e = llena(combate(['relojero']));
    e.ronda = 3;
    const r = ronda(e, [orden('fluxor', RELOJ)]);
    e = r.estado;
    expect([e.ronda, e.invocada, e.invocacion]).toEqual([4, RELOJ, 0]);
  });
});

describe('lo que se lleva el grupo', () => {
  const vencer = (partida: Partida, sellada: boolean) => {
    const e = crearCombate(grupoInicial(), crearAnomalias(['relojero']), [], PROTOCOLOS['nunca-repitas']);
    Object.assign(e.enemigos[0], sellada ? { pv: 50, sellada } : { pv: 0 });
    return aplicarResultadoCombate(partida, { ...e, resultado: 'victoria', experienciaGanada: 90 }, 3, sinAzar);
  };

  it('contener al Relojero lo deja disponible; eliminarlo, no', () => {
    expect(vencer(partidaNueva(), true).invocaciones.map((i) => i.id)).toEqual([RELOJ]);
    expect(vencer(partidaNueva(), false).invocaciones).toEqual([]);
    // Se lee en los resultados, y cabe.
    const { botin, invocaciones } = vencer(partidaNueva(), true);
    expect(botin).toEqual(['Expediente: El Relojero (1)', 'Invocación: Parar el reloj']);
    expect(textoBotin(botin)).not.toContain('…');
    expect(anchoEstimado(textoInvocable(invocaciones), 10)).toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
    // Se anuncia una vez.
    expect(vencer(vencer(partidaNueva(), true).partida, true).invocaciones).toEqual([]);
  });

  it('la explicación de cómo se llama deja de salir en cuanto se ha hecho una vez', () => {
    const { partida } = vencer(partidaNueva(), true);
    const e = { ...crearCombate(grupoInicial(), crearAnomalias(['archivero']), [], PROTOCOLOS['nunca-repitas']), resultado: 'huida' as const };
    expect(aplicarResultadoCombate(partida, e).partida.avisos).not.toContain('invocado');
    const usada = aplicarResultadoCombate(partida, { ...e, invocada: RELOJ }).partida;
    expect(aplicarResultadoCombate(usada, { ...e, invocada: RELOJ }).partida.avisos.filter((m) => m === 'invocado')).toHaveLength(1);
  });

  it('sobrevive a recargar y no depende de la zona, la fase ni nada del capítulo', () => {
    const { partida } = vencer(partidaNueva(), true);
    const lectura = leerPartida(serializarPartida(partida));
    expect('partida' in lectura && invocacionesDe(lectura.partida).map((i) => i.id)).toEqual([RELOJ]);
    // Otra zona empieza con su propio recorrido: lo del grupo viaja entero.
    const { mapa, posicion, fase } = partidaNueva();
    const otraZona: Partida = { ...partida, mapa, posicion, fase, pistas: [], resueltos: [], marcas: [], desenlace: null };
    expect(invocacionesDe(otraZona).map((i) => i.id)).toEqual([RELOJ]);
    // Y quien ya lo contuvo antes de que existieran las invocaciones, la tiene.
    expect(invocacionesDe({ expedientes: { relojero: 1 } })).toHaveLength(1);
  });
});

describe('contener o eliminar a un jefe: duele en los dos sentidos', () => {
  const jefes = Object.values(ENCUENTROS).filter((e) => INVOCACIONES.some((i) => e.anomalias.includes(i.especie)));

  it.each(jefes.map((e) => [e.id, e.anomalias[0]]))('%s: eliminarlo paga más del doble y deja equipo seguro; contenerlo, la invocación', (_id, especie) => {
    const fin = (sellada: boolean, suerte: number) => {
      const e = crearCombate(grupoInicial(), crearAnomalias([especie]), [], PROTOCOLOS['nunca-repitas']);
      Object.assign(e.enemigos[0], sellada ? { pv: 1, sellada } : { pv: 0 });
      const partida = partidaNueva();
      const r = aplicarResultadoCombate(partida, { ...e, resultado: 'victoria' }, 3, () => suerte);
      return { ...r, piezas: r.partida.equipoPoseido.length - partida.equipoPoseido.length };
    };
    for (const suerte of [0, 0.5, 0.999]) {
      const [contenido, eliminado] = [fin(true, suerte), fin(false, suerte)];
      expect(eliminado.dineroRecibido).toBeGreaterThan(contenido.dineroRecibido * 2);
      expect([eliminado.piezas, contenido.piezas]).toEqual([1, 0]);
      expect([eliminado.invocaciones.length, contenido.invocaciones.length]).toEqual([0, 1]);
    }
  });
});

describe('el catálogo', () => {
  afterEach(() => { INVOCACIONES.length = 1; });

  it('cada invocación es de un jefe: alguien que solo se vence una vez', () => {
    const jefes = Object.values(ENCUENTROS).filter((e) => e.unico && e.anomalias.length === 1).map((e) => e.anomalias[0]);
    for (const i of INVOCACIONES) {
      expect(jefes, i.id).toContain(i.especie);
      expect(ESPECIES[i.especie], i.id).toBeDefined();
      expect(i.efectos.length, i.id).toBeGreaterThan(0);
    }
    expect(new Set(INVOCACIONES.map((i) => i.id)).size).toBe(INVOCACIONES.length);
    expect(new Set(INVOCACIONES.map((i) => i.especie)).size).toBe(INVOCACIONES.length);
  });

  it('otro jefe con otra invocación es solo una entrada más: se elige entre las dos y sigue siendo una', () => {
    INVOCACIONES.push({
      id: 'de-prueba', especie: 'archivero', nombre: 'De prueba', breve: 'cura', descripcion: 'Cura a todos.', texto: 'Acude.',
      objetivo: 'grupo', efectos: [{ tipo: 'curar-pv', base: 20 }],
    });
    const tiene = invocacionesDe({ expedientes: { relojero: 1, archivero: 1 } }).map((i) => i.id);
    expect(tiene).toEqual([RELOJ, 'de-prueba']);
    const e = llena(combate(undefined, tiene));
    e.grupo.forEach((c) => { c.pv = 10; });
    const legales = ordenesLegales(e, [], 'fluxor').filter((o) => o.tipo === 'invocar');
    expect(legales.map((o) => o.clave)).toEqual(tiene);
    const r = ejecutarOrden(e, legales[1], sinAzar);
    expect(r.estado.grupo.map((c) => c.pv)).toEqual([30, 30, 30]);
    expect(r.estado.invocada).toBe('de-prueba');
    expect(porQueNo(llena(r.estado), legales[0])).not.toBeNull();
    expect(invocacionPorId('de-prueba')!.nombre).toBe('De prueba');
  });
});
