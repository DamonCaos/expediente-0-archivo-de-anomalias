/**
 * «No contestes cuando te nombren» y «Devolver al remitente». Los casos son
 * los que pide CLAUDE.md: la persona, la acción y el objetivo exactos, la
 * desobediencia que limpia, la ronda entera en archivo, el último en pie, la
 * llamada congelada y el golpe devuelto, sin área, sin Protocolo y sin rebotes.
 */
import { describe, expect, it } from 'vitest';
import { PROTOCOLOS } from '../datos/protocolos';
import { azar } from './bots';
import { crearAnomalias, grupoInicial } from './combatientes';
import { estadoPersonaje, etiquetasEstado } from './interfaz';
import { anunciar, conPrevias, textoLlamada } from './llamada';
import { avisaRuptura, buscar, cerrarRonda, crearCombate, ejecutarOrden, puedeContestar, rompeProtocolo } from './motor';
import { ordenesLegales } from './ordenes';
import type { EstadoMotor, Llamada, Orden } from './tipos';

const combate = (anomalias = ['burocratico-fentanilo', 'maleta-mimico'], opciones: Parameters<typeof crearCombate>[7] = {}): EstadoMotor => crearCombate(
  grupoInicial(), crearAnomalias(anomalias), [{ id: 'pocion', nombre: 'Poción', cantidad: 3 }], PROTOCOLOS['no-contestes'], true, {},
  ['parar-el-reloj', 'devolver-al-remitente'], opciones,
);
/** Que no falle ni esquive nadie, ni salga nada especial. */
const fijo = () => 0.999;
const nombra = (e: EstadoMotor, l: Partial<Llamada> = {}): EstadoMotor => ({
  ...e, llamada: { agente: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: e.enemigos[0].id, ronda: e.ronda, ...l },
});
const atacar = (actorId: string, objetivoId: string): Orden => ({ actorId, tipo: 'atacar', clave: 'atacar', objetivoId });
const hacer = (e: EstadoMotor, orden: Orden) => ejecutarOrden(e, orden, fijo).estado;

describe('contestar es hacer justo lo que piden', () => {
  it('solo cuenta si coinciden la persona, la acción y el objetivo', () => {
    const e = nombra(combate());
    const [uno, otro] = e.enemigos.map((x) => x.id);
    expect(rompeProtocolo(e, atacar('fluxor', uno))).toBe(true);
    for (const orden of [
      atacar('pristel', uno), atacar('fluxor', otro),
      { actorId: 'fluxor', tipo: 'defender', clave: 'defender' },
      ...ordenesLegales(e, [], 'fluxor').filter((o) => o.objetivoId === uno && o.clave !== 'atacar'),
    ] as Orden[]) expect(rompeProtocolo(e, orden), JSON.stringify(orden)).toBe(false);
    // Lo que el menú marca es lo mismo que cuesta.
    expect([avisaRuptura(e, atacar('fluxor', uno)), avisaRuptura(e, atacar('fluxor', otro))]).toEqual([true, false]);
  });

  it('la primera vez, etiqueta y Contención vacía; nadie se enfurece ni pierde cordura', () => {
    const e = { ...nombra(combate()), contencion: 60 };
    const despues = hacer(e, atacar('fluxor', e.enemigos[0].id));
    expect([despues.etiquetados, despues.contencion, despues.rupturas]).toEqual([['fluxor'], 0, 1]);
    expect(despues.enemigos[0].pv).toBeLessThan(e.enemigos[0].pv);
    expect(despues.enemigos.map((x) => x.fuerza)).toEqual(e.enemigos.map((x) => x.fuerza));
    expect(despues.grupo.map((x) => [x.pv, x.cordura])).toEqual(e.grupo.map((x) => [x.pv, x.cordura]));
    expect(despues.grupo.every((x) => !x.estados.archivado)).toBe(true);
  });

  it('con la etiqueta puesta, al archivo la ronda siguiente entera, y la etiqueta se gasta', () => {
    let e = { ...nombra(combate()), etiquetados: ['fluxor', 'pristel'] };
    e = hacer(e, atacar('fluxor', e.enemigos[0].id));
    // La marca es de cada cual: la de Pristel sigue en su muñeca.
    expect(e.etiquetados).toEqual(['pristel']);
    e = cerrarRonda(e).estado;
    expect(buscar(e, 'fluxor')!.estados.archivado).toBeTruthy();
    expect(puedeContestar(buscar(e, 'fluxor')!)).toBe(false);
    const r = ejecutarOrden(e, atacar('fluxor', e.enemigos[0].id), fijo);
    expect([r.actua, r.estado.enemigos[0].pv]).toEqual([false, e.enemigos[0].pv]);
    e = cerrarRonda(r.estado).estado;
    expect(buscar(e, 'fluxor')!.estados.archivado).toBeFalsy();
    expect(ejecutarOrden(e, atacar('fluxor', e.enemigos[0].id), fijo).actua).toBe(true);
  });

  it('del archivo no se sale con una cura: hay que esperar', () => {
    const e = combate();
    buscar(e, 'fluxor')!.estados = { archivado: 1, veneno: 2 };
    const cura = ordenesLegales({ ...e, objetos: [{ id: 'botiquin', nombre: 'Botiquín', cantidad: 1 }] }, [], 'pristel')
      .find((o) => o.clave === 'botiquin' && o.objetivoId === 'fluxor');
    expect(cura).toBeDefined();
    const despues = hacer({ ...e, objetos: [{ id: 'botiquin', nombre: 'Botiquín', cantidad: 1 }] }, cura!);
    expect(buscar(despues, 'fluxor')!.estados.archivado).toBe(1);
  });

  it('desobedecer quita la etiqueta y carga como siempre; perder el turno no la quita', () => {
    const e = { ...nombra(combate()), etiquetados: ['fluxor'] };
    const otra = hacer(e, atacar('fluxor', e.enemigos[1].id));
    expect([otra.etiquetados, otra.contencion]).toEqual([[], PROTOCOLOS['no-contestes'].carga]);
    // Huir también es no contestar, aunque salga mal.
    expect(hacer(e, { actorId: 'fluxor', tipo: 'huir', clave: 'huir' }).etiquetados).toEqual([]);
    // Que otro haga algo no le quita la suya a nadie.
    expect(hacer(e, atacar('pristel', e.enemigos[0].id)).etiquetados).toEqual(['fluxor']);
    const parado = { ...e, grupo: e.grupo.map((c) => (c.id === 'fluxor' ? { ...c, estados: { tramite: 1 } } : c)) };
    expect(hacer(parado, atacar('fluxor', e.enemigos[1].id)).etiquetados).toEqual(['fluxor']);
  });

  it('si cae quien era el objetivo, ya no hay a qué contestar', () => {
    const e = { ...nombra(combate()), etiquetados: ['fluxor'] };
    e.enemigos[0].pv = 0;
    expect(rompeProtocolo(e, atacar('fluxor', e.enemigos[0].id))).toBe(false);
    // Ni a qué desobedecer: la etiqueta sigue.
    const despues = hacer(e, atacar('fluxor', e.enemigos[0].id));
    expect([despues.etiquetados, despues.rupturas]).toEqual([['fluxor'], 0]);
  });

  it('que archiven al último que queda en pie no es perder', () => {
    let e = { ...nombra(combate()), etiquetados: ['fluxor'] };
    for (const c of e.grupo) if (c.id !== 'fluxor') c.pv = 0;
    e = cerrarRonda(hacer(e, atacar('fluxor', e.enemigos[0].id))).estado;
    expect(e.resultado).toBe('en-curso');
    // Esa ronda no hay a quién nombrar, y la pantalla lo sabe.
    e = anunciar(e, azar(1));
    expect([e.llamada, textoLlamada(e)]).toEqual([null, null]);
    e = cerrarRonda(hacer(e, atacar('fluxor', e.enemigos[0].id))).estado;
    expect(anunciar(e, azar(1)).llamada!.agente).toBe('fluxor');
  });
});

describe('a quién nombra y qué pide', () => {
  it('siempre algo que esa persona puede hacer de verdad, y que apetece', () => {
    for (let semilla = 1; semilla < 300; semilla++) {
      const e = anunciar(combate(), azar(semilla));
      const l = e.llamada!;
      const legal = ordenesLegales(e, [], l.agente).some((o) => o.clave === l.clave && o.objetivoId === l.objetivoId);
      expect(legal, JSON.stringify(l)).toBe(true);
      // Con todo el mundo entero, no pide curas.
      expect(buscar(e, l.objetivoId)!.esAnomalia).toBe(true);
      // Y es exactamente lo que costaría.
      expect(rompeProtocolo(e, { actorId: l.agente, tipo: l.tipo, clave: l.clave, objetivoId: l.objetivoId })).toBe(true);
    }
  });

  it('una por ronda: preguntar otra vez no la cambia', () => {
    const e = anunciar(combate(), azar(3));
    expect(anunciar(e, azar(99))).toBe(e);
    expect(anunciar(cerrarRonda(e).estado, azar(5)).llamada!.ronda).toBe(2);
  });

  it('a quien firmó por la maleta, el primero; si está en el suelo, le espera', () => {
    for (let semilla = 1; semilla < 40; semilla++) {
      const e = anunciar(combate(undefined, { responsable: 'crawly' }), azar(semilla));
      expect([e.llamada!.agente, e.responsable]).toEqual(['crawly', null]);
    }
    const caido = combate(undefined, { responsable: 'crawly' });
    buscar(caido, 'crawly')!.pv = 0;
    const e = anunciar(caido, azar(1));
    expect(e.llamada!.agente).not.toBe('crawly');
    expect(e.responsable).toBe('crawly');
  });

  it('donde no hay megafonía no llama nadie, y el responsable sigue pendiente', () => {
    const e = crearCombate(grupoInicial(), crearAnomalias(['maleta-mimico']), [], PROTOCOLOS['nunca-repitas'], true, {}, [], { responsable: 'crawly' });
    expect(anunciar(e, azar(1))).toBe(e);
    expect(e.responsable).toBe('crawly');
  });

  it('a quien ya lleva etiqueta le llama más', () => {
    let veces = 0;
    for (let s = 1; s <= 400; s++) veces += Number(anunciar({ ...combate(), etiquetados: ['pristel'] }, azar(s * 31)).llamada!.agente === 'pristel');
    expect(veces / 400).toBeGreaterThan(0.45);
  });
});

describe('se ve sin sonido y sin distinguir el rojo', () => {
  it('en dos líneas: a quién; y qué, y contra quién', () => {
    const e = nombra(combate());
    expect(textoLlamada(e)).toEqual({ quien: 'Megafonía: Fluxor', que: 'Atacar → Burocrático fentanilo' });
    expect(textoLlamada({ ...e, etiquetados: ['fluxor'] })!.quien).toBe('Megafonía: Fluxor · ETIQUETA PUESTA');
    expect(textoLlamada({ ...e, congelada: true })!.quien).toBe('Megafonía congelada · Fluxor');
  });

  it('la etiqueta se lee al lado de quien la lleva y en su estado, y solo ahí', () => {
    const e = { ...combate(), etiquetados: ['pristel'] };
    const [fluxor, pristel] = ['fluxor', 'pristel'].map((id) => buscar(e, id)!);
    expect(etiquetasEstado(pristel, e.etiquetados)).toMatchObject([{ sigla: 'ETI', papel: true }]);
    expect(etiquetasEstado(fluxor, e.etiquetados)).toEqual([]);
    expect(estadoPersonaje(pristel, true).nombre).toBe('Pristel ETIQUETA');
  });
});

describe('«Parar el reloj» con la megafonía en marcha', () => {
  const invocar = (clave: string): Orden => ({ actorId: 'crawly', tipo: 'invocar', clave });

  it('congela la llamada y las etiquetas esa ronda, y a la siguiente sigue siendo la misma', () => {
    let e: EstadoMotor = { ...nombra(combate()), invocacion: 100, etiquetados: ['fluxor'] };
    const orden = atacar('fluxor', e.enemigos[0].id);
    // Ya al pedirlo, el menú deja de marcar lo que sería contestar.
    expect(avisaRuptura(conPrevias(e, [invocar('parar-el-reloj')]), orden)).toBe(false);
    expect(avisaRuptura(conPrevias(e, [invocar('devolver-al-remitente')]), orden)).toBe(true);
    const { llamada } = e;
    e = hacer(e, invocar('parar-el-reloj'));
    expect([e.congelada, e.invocada]).toEqual([true, 'parar-el-reloj']);
    e = hacer(e, orden);
    expect([e.etiquetados, e.rupturas, e.contencion]).toEqual([['fluxor'], 0, PROTOCOLOS['no-contestes'].carga]);
    // Tampoco se quita desobedeciendo: está parada.
    expect(hacer(e, atacar('fluxor', e.enemigos[1].id)).etiquetados).toEqual(['fluxor']);
    e = anunciar(cerrarRonda(e).estado, azar(7));
    expect(e.congelada).toBe(false);
    expect(e.llamada).toEqual({ ...llamada, ronda: 2 });
    expect(rompeProtocolo(e, orden)).toBe(true);
  });

  it('una invocación por combate, sea la que sea', () => {
    const e: EstadoMotor = { ...nombra(combate()), invocacion: 100 };
    const despues = { ...hacer(e, invocar('devolver-al-remitente')), invocacion: 100 };
    expect(ordenesLegales(despues, [], 'fluxor').some((o) => o.tipo === 'invocar')).toBe(false);
    expect(ejecutarOrden(despues, invocar('parar-el-reloj'), fijo).estado.congelada).toBe(false);
  });
});

describe('«Devolver al remitente»', () => {
  const armado = (anomalias?: string[]): EstadoMotor => ({ ...combate(anomalias), devolucion: true });
  const golpe = (e: EstadoMotor, clave: string, objetivoId?: string, actorId = e.enemigos[0].id): Orden =>
    ({ actorId, tipo: clave === 'atacar' ? 'atacar' : 'habilidad', clave, objetivoId });

  it('el siguiente golpe a uno solo le vuelve a quien lo da, una vez', () => {
    let e = armado();
    const [pv, suyo] = [e.grupo[0].pv, e.enemigos[0].pv];
    e = hacer(e, golpe(e, 'atacar', 'fluxor'));
    expect([e.grupo[0].pv, e.devolucion]).toEqual([pv, false]);
    expect(e.enemigos[0].pv).toBeLessThan(suyo);
    e = hacer(e, golpe(e, 'atacar', 'fluxor'));
    expect(e.grupo[0].pv).toBeLessThan(pv);
  });

  it('con el golpe vuelve también lo que traía', () => {
    const e = hacer(armado(), golpe(armado(), 'coger-numero', 'fluxor'));
    expect(e.grupo[0].estados.tramite).toBeFalsy();
    expect(e.enemigos[0].estados.tramite).toBeTruthy();
  });

  it('los que van a todos no se devuelven, ni lo que no es un golpe: sigue esperando', () => {
    const jefe = armado(['burocratico-maximo']);
    const aTodos = hacer(jefe, golpe(jefe, 'consejo-del-dia'));
    expect(aTodos.devolucion).toBe(true);
    expect(aTodos.grupo.every((c, i) => c.pv < jefe.grupo[i].pv)).toBe(true);
    expect(aTodos.enemigos[0].pv).toBe(jefe.enemigos[0].pv);
    expect(hacer(jefe, golpe(jefe, 'no-me-interrumpas', 'fluxor')).devolucion).toBe(true);
    expect(hacer(jefe, golpe(jefe, 'ducha-fria')).devolucion).toBe(true);
  });

  it('los golpes del grupo no lo gastan, ni lo que cuesta romper un Protocolo', () => {
    const e = armado();
    expect(hacer(e, atacar('fluxor', e.enemigos[0].id)).devolucion).toBe(true);
    // Con una regla que sí castiga a golpes: la represalia llega a su sitio.
    let r: EstadoMotor = { ...crearCombate(grupoInicial(), crearAnomalias(['masa-madre', 'masa-madre']), [], PROTOCOLOS['no-mires'], true), devolucion: true };
    for (let i = 0; i < 6 && r.rupturas < 2; i++) r = hacer(r, atacar('fluxor', r.enemigos[0].id));
    expect(r.rupturas).toBeGreaterThanOrEqual(2);
    expect(r.devolucion).toBe(true);
    expect(buscar(r, 'fluxor')!.pv + buscar(r, 'fluxor')!.cordura).toBeLessThan(grupoInicial()[0].pv + grupoInicial()[0].cordura);
  });

  it('no rebota: lo que vuelve no se vuelve a devolver, y puede acabar con quien lo dio', () => {
    const e = armado(['burocratico-fentanilo']);
    e.enemigos[0].pv = 1;
    const fin = ejecutarOrden(e, golpe(e, 'atacar', 'fluxor'), fijo);
    expect([fin.estado.enemigos[0].pv, fin.estado.resultado, fin.estado.grupo[0].pv]).toEqual([0, 'victoria', e.grupo[0].pv]);
    expect(fin.mensajes.filter((m) => m.includes('remite'))).toHaveLength(1);
  });
});
