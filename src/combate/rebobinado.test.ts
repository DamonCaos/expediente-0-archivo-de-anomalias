/** El rebobinado de la Anomalía 001, tal como lo pide docs/diseno.md §8. */
import { describe, expect, it } from 'vitest';
import { ESPECIES } from '../datos/anomalias';
import { OBJETOS } from '../datos/objetos';
import { PROTOCOLOS } from '../datos/protocolos';
import { aplicarResultadoCombate, partidaNueva } from '../progreso/progreso';
import { crearAnomalias, grupoInicial } from './combatientes';
import { avisaRuptura, avisoRebobinado, buscar, cerrarRonda, crearCombate, ejecutarOrden } from './motor';
import type { EstadoMotor, Orden } from './tipos';

const sinAzar = () => 0;
const JEFE = 'relojero';

/** Contra el Relojero, al empezar la ronda que se diga. */
function enRonda(ronda: number, preparar: (e: EstadoMotor) => void = () => {}, anomalias = [JEFE]): EstadoMotor {
  let estado = crearCombate(
    grupoInicial(), crearAnomalias(anomalias),
    OBJETOS.map(({ id, nombre }) => ({ id, nombre, cantidad: 2 })), PROTOCOLOS['nunca-repitas'], true,
  );
  while (estado.ronda < ronda) ({ estado } = cerrarRonda(estado));
  preparar(estado);
  // Lo preparado es como empieza la ronda: entra en la foto.
  estado.inicioRonda = estado.grupo.map((c) => ({ ...c, estados: { ...c.estados } }));
  return estado;
}
const hacer = (estado: EstadoMotor, ...ordenes: Orden[]): EstadoMotor =>
  ordenes.reduce((e, o) => ejecutarOrden(e, o, sinAzar).estado, estado);
/** Para tocar al grupo sin tocar la foto de partida. */
const copia = (e: EstadoMotor): EstadoMotor => ({ ...e, grupo: e.grupo.map((c) => ({ ...c, estados: { ...c.estados } })) });
const quien = (e: EstadoMotor, id: string) => buscar(e, id)!;

const ataque: Orden = { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: JEFE };
const pocion: Orden = { actorId: 'pristel', tipo: 'objeto', clave: 'pocion', objetivoId: 'crawly' };
const cantidad = (e: EstadoMotor, id: string) => e.objetos.find((o) => o.id === id)!.cantidad;

describe('el Relojero deshace cada tercera ronda', () => {
  it('prueba de aceptación: la cura se deshace, la poción no vuelve y el daño se queda', () => {
    const antes = enRonda(3, (e) => { quien(e, 'crawly').pv = 10; });
    const vidaJefe = quien(antes, JEFE).pv;
    const jugada = hacer(antes, pocion, ataque);
    expect(quien(jugada, 'crawly').pv).toBe(50);
    const { estado, mensajes } = cerrarRonda(jugada);

    expect(quien(estado, 'crawly').pv).toBe(10);
    expect(cantidad(estado, 'pocion')).toBe(1);
    expect(quien(estado, JEFE).pv).toBeLessThan(vidaJefe);
    expect(quien(estado, JEFE).pv).toBe(quien(jugada, JEFE).pv);
    expect(estado.ronda).toBe(4);
    expect(mensajes.join(' ')).toContain('Crawly: PV 50 → 10');
    // En la cuarta, el ataque de Fluxor sigue contando como repetido.
    expect(avisaRuptura(estado, ataque)).toBe(true);
    const repetida = ejecutarOrden(estado, ataque, sinAzar);
    expect(repetida.estado.rupturas).toBe(1);
  });

  it('levantar a alguien en la ronda que se deshace es tirar las sales', () => {
    const sales: Orden = { actorId: 'pristel', tipo: 'objeto', clave: 'sales', objetivoId: 'crawly' };
    const jugada = hacer(enRonda(3, (e) => { quien(e, 'crawly').pv = 0; }), sales);
    expect(quien(jugada, 'crawly').pv).toBeGreaterThan(0);
    const { estado, mensajes } = cerrarRonda(jugada);
    expect([quien(estado, 'crawly').pv, cantidad(estado, 'sales')]).toEqual([0, 1]);
    expect(mensajes.join(' ')).toContain('Crawly vuelve a caer');
    // En cualquier otra, se queda en pie.
    expect(quien(cerrarRonda(hacer(estado, sales)).estado, 'crawly').pv).toBeGreaterThan(0);
  });

  it('pasa en la 3, la 6 y la 9; en las demás, nunca', () => {
    for (let ronda = 1; ronda <= 9; ronda++) {
      const herido = enRonda(ronda, (e) => { quien(e, 'fluxor').pv = 80; });
      quien(herido, 'fluxor').pv = 30;
      const { estado, mensajes } = cerrarRonda(herido);
      const toca = ronda % 3 === 0;
      expect(quien(estado, 'fluxor').pv, `ronda ${ronda}`).toBe(toca ? 80 : 30);
      expect(mensajes.length > 0, `ronda ${ronda}`).toBe(toca);
    }
  });

  it('una sola vez: la ronda siguiente empieza de lo restaurado, no de más atrás', () => {
    const tercera = enRonda(3, (e) => { quien(e, 'fluxor').pv = 80; });
    quien(tercera, 'fluxor').pv = 20;
    const cuarta = cerrarRonda(tercera).estado;
    quien(cuarta, 'fluxor').pv = 55;
    const quinta = cerrarRonda(cuarta).estado;
    expect(quien(quinta, 'fluxor').pv).toBe(55);
    expect(quinta.inicioRonda.find((c) => c.id === 'fluxor')!.pv).toBe(55);
  });

  it('vuelve todo lo del grupo: PM, cordura, locura, guardia, estados, y quien cayó', () => {
    const antes = enRonda(3, (e) => { quien(e, 'crawly').estados = { veneno: 2 }; quien(e, 'pristel').defendiendo = true; });
    const foto = JSON.stringify(antes.grupo);
    const peor = copia(antes);
    Object.assign(quien(peor, 'fluxor'), { pv: 0 });
    Object.assign(quien(peor, 'pristel'), { pm: 1, cordura: 0, locura: true, defendiendo: false, estados: { mudez: 2 } });
    Object.assign(quien(peor, 'crawly'), { estados: {}, defendiendo: true });
    const { estado, mensajes } = cerrarRonda(peor);
    expect(JSON.stringify(estado.grupo)).toBe(foto);
    expect(mensajes.join(' ')).toContain('Fluxor se levanta');
  });

  it('lo que no es del grupo no se deshace: jefe, bolsa, barra, reglas, historial y lo aprendido', () => {
    const antes = enRonda(3);
    const jugada = hacer(antes, ataque,
      { actorId: 'crawly', tipo: 'magia', clave: 'pudrir', objetivoId: JEFE },
      { actorId: 'fluxor', tipo: 'habilidad', clave: 'inspeccionar', objetivoId: JEFE }, ataque, ataque);
    quien(jugada, JEFE).estados = { veneno: 3 };
    quien(jugada, 'fluxor').tramitado = true;
    const { estado } = cerrarRonda(jugada);
    for (const clave of ['enemigos', 'objetos', 'contencion', 'rupturas', 'ultimaOrden', 'probados', 'observadas', 'protocoloConocido'] as const) {
      expect(estado[clave], clave).toEqual(jugada[clave]);
    }
    expect(estado.rupturas).toBe(1);
    // El trámite cuela una vez por combate: ni deshaciendo la ronda.
    expect(quien(estado, 'fluxor').tramitado).toBe(true);
  });

  it('ganar, contener, caer o huir en la tercera acaban el combate: nada se deshace', () => {
    const casi = enRonda(3, (e) => { quien(e, JEFE).pv = 1; quien(e, 'pristel').pv = 5; });
    const eliminado = hacer(casi, pocion, ataque);
    const sellado = hacer({ ...casi, contencion: 100 }, { actorId: 'crawly', tipo: 'contener', clave: 'contener', objetivoId: JEFE });
    const huida = ejecutarOrden(casi, { actorId: 'fluxor', tipo: 'huir', clave: 'huir' }, sinAzar).estado;
    const golpe: Orden = { actorId: JEFE, tipo: 'atacar', clave: 'atacar', objetivoId: 'pristel' };
    const solos = copia(casi);
    for (const id of ['fluxor', 'crawly']) quien(solos, id).pv = 0;
    const derrota = hacer(solos, golpe);
    expect([eliminado, sellado, huida, derrota].map((e) => e.resultado)).toEqual(['victoria', 'victoria', 'huida', 'derrota']);
    for (const fin of [eliminado, sellado, huida, derrota]) {
      const cerrada = cerrarRonda(fin);
      expect(cerrada.estado).toBe(fin);
      expect(cerrada.mensajes).toEqual([]);
      expect(avisoRebobinado(fin, true)).toBeNull();
      // Ni se reabre ni vuelve a hacer nada quien lo intente.
      expect(ejecutarOrden(fin, ataque, sinAzar).mensajes).toEqual([]);
    }
  });

  it('no regala nada: el botín se cobra una vez y con lo gastado ya gastado', () => {
    const partida = partidaNueva();
    const fin = hacer(enRonda(3, (e) => { quien(e, JEFE).pv = 1; }), pocion, ataque);
    const r = aplicarResultadoCombate(partida, fin, 4, () => 0);
    expect(r.partida.dinero).toBe(partida.dinero + ESPECIES.relojero.dinero);
    expect(r.partida.inventario.find((o) => o.id === 'pocion')!.cantidad).toBe(1);
  });

  it('avisa en la ronda que se deshace, y con el dibujo, una antes', () => {
    const aviso = (ronda: number, conDibujo: boolean) => avisoRebobinado(enRonda(ronda), conDibujo);
    expect([1, 2, 3, 4, 5, 6].map((r) => aviso(r, false))).toEqual([null, null, 'ahora', null, null, 'ahora']);
    expect([1, 2, 3, 4, 5, 6].map((r) => aviso(r, true))).toEqual([null, 'proxima', 'ahora', null, 'proxima', 'ahora']);
  });

  it('lo decide la ficha, no el nombre: sin ella, ninguna ronda se deshace', () => {
    const estado = enRonda(3, () => {}, ['archivero']);
    quien(estado, 'fluxor').pv = 12;
    expect(avisoRebobinado(estado, true)).toBeNull();
    expect(quien(cerrarRonda(estado).estado, 'fluxor').pv).toBe(12);
    // Y si quien lo hacía ya no está en pie, tampoco.
    const acompanado = enRonda(3, (e) => { quien(e, JEFE).sellada = true; }, [JEFE, 'archivero']);
    expect(avisoRebobinado(acompanado, true)).toBeNull();
  });
});

describe('mirar a quien no tiene expediente', () => {
  const mirar = (estado: EstadoMotor) =>
    // Sin historial: aquí se mira, no se mide la repetición.
    ejecutarOrden({ ...estado, protocoloConocido: false, ultimaOrden: {} }, { actorId: 'fluxor', tipo: 'habilidad', clave: 'inspeccionar', objetivoId: JEFE }, sinAzar);

  it('da una observación cada vez, y nunca la regla ni cada cuánto se deshace', () => {
    let estado = enRonda(1);
    const vistas: string[] = [];
    for (const { texto } of ESPECIES.relojero.observaciones!) {
      const r = mirar(estado);
      expect(r.mensajes).toContain(texto);
      expect(r.estado.protocoloConocido).toBe(false);
      vistas.push(...r.mensajes);
      estado = r.estado;
    }
    expect(vistas.join(' ')).not.toMatch(/nunca repitas|tercera|tres rondas/i);
    expect(estado.probados.relojero).toEqual(['fuego']);
    expect(mirar(estado).mensajes.join(' ')).toContain('No hay nada más que ver');
  });

  it('al flaquear, lo dice una vez: es cuando se puede contener', () => {
    const casi = enRonda(1, (e) => { quien(e, JEFE).pv = Math.ceil(quien(e, JEFE).pvMax * 0.35) + 2; });
    const r = ejecutarOrden(casi, ataque, sinAzar);
    expect(r.mensajes.join(' ')).toContain('flaquea');
    const otra = ejecutarOrden(r.estado, { ...ataque, actorId: 'pristel' }, sinAzar);
    expect(otra.mensajes.join(' ')).not.toContain('flaquea');
  });
});
