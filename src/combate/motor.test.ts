import { describe, expect, it } from 'vitest';
import { OBJETOS } from '../datos/objetos';
import { PROTOCOLOS } from '../datos/protocolos';
import { crearAnomalias, grupoInicial } from './combatientes';
import {
  buscar, crearCombate, ejecutarOrden, ordenDeRonda, ordenEnemiga, rompeProtocolo,
} from './motor';
import type { Orden, Protocolo } from './tipos';

/** El combate de Brumalta: Archivero y Sello con «Nunca repitas». */
const combate = (
  anomalias = ['archivero', 'sello-viviente'],
  protocolo: Protocolo = PROTOCOLOS['nunca-repitas'],
) => crearCombate(
  grupoInicial(), crearAnomalias(anomalias),
  OBJETOS.map(({ id, nombre }) => ({ id, nombre, cantidad: 3 })), protocolo,
);

const sinAzar = () => 0; // rng determinista: variación mínima

describe('motor de combate clásico con Protocolo', () => {
  it('el orden de ronda sigue la agilidad', () => {
    const orden = ordenDeRonda(combate());
    // Sello 13, Fluxor 12, Pristel 11, Crawly 9, Archivero 8
    expect(orden).toEqual(['sello-viviente', 'fluxor', 'pristel', 'crawly', 'archivero']);
  });

  it('atacar hace daño clásico y carga Contención sin mutar el estado', () => {
    const inicial = combate();
    const { estado, mensajes } = ejecutarOrden(inicial,
      { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'archivero' }, sinAzar);
    // daño = round(14*1.6 - 5 + 0) = 17
    expect(buscar(estado, 'archivero')!.pv).toBe(70 - 17);
    expect(estado.contencion).toBe(20);
    expect(buscar(inicial, 'archivero')!.pv).toBe(70);
    expect(mensajes.join(' ')).toContain('Contención: 20%');
  });

  it('primera ruptura del Protocolo avisa sin castigo; la segunda enfurece', () => {
    let estado = combate();
    const atacar = { actorId: 'fluxor', tipo: 'atacar' as const, clave: 'atacar', objetivoId: 'archivero' };
    estado = ejecutarOrden(estado, atacar, sinAzar).estado;
    const fuerzaAntes = buscar(estado, 'archivero')!.fuerza;
    const segunda = ejecutarOrden(estado, atacar, sinAzar);
    estado = segunda.estado;
    expect(estado.rupturas).toBe(1);
    expect(buscar(estado, 'archivero')!.fuerza).toBe(fuerzaAntes); // solo aviso
    expect(segunda.mensajes.join(' ')).toContain('solo avisa');
    estado = ejecutarOrden(estado, atacar, sinAzar).estado;
    expect(estado.rupturas).toBe(2);
    expect(buscar(estado, 'archivero')!.fuerza).toBe(fuerzaAntes + 2);
    expect(buscar(estado, 'fluxor')!.cordura).toBe(30);
  });

  it('alternar acciones carga Contención hasta poder Contener', () => {
    let estado = combate();
    const claves = ['atacar', 'golpe-certero', 'inspeccionar', 'sello', 'atacar'];
    const tipos = ['atacar', 'habilidad', 'habilidad', 'magia', 'atacar'] as const;
    claves.forEach((clave, i) => {
      estado = ejecutarOrden(estado,
        { actorId: 'fluxor', tipo: tipos[i], clave, objetivoId: 'archivero' }, sinAzar).estado;
    });
    expect(estado.contencion).toBe(100);
    const fin = ejecutarOrden(estado, { actorId: 'pristel', tipo: 'contener', clave: 'contener' }, sinAzar);
    expect(fin.estado.resultado).toBe('contenido');
    expect(fin.estado.experienciaGanada).toBe(54);
  });

  it('Pristel cura PV y cordura; Crawly gasta PM en Umbra', () => {
    let estado = combate();
    estado.grupo[0].pv = 30;
    estado.grupo[0].cordura = 5;
    estado.grupo[0].locura = true;
    estado = ejecutarOrden(estado,
      { actorId: 'pristel', tipo: 'magia', clave: 'curar', objetivoId: 'fluxor' }, sinAzar).estado;
    expect(buscar(estado, 'fluxor')!.pv).toBe(86); // cura 57, con tope en pvMax
    expect(buscar(estado, 'pristel')!.pm).toBe(25);
    estado = ejecutarOrden(estado,
      { actorId: 'pristel', tipo: 'habilidad', clave: 'terapia', objetivoId: 'fluxor' }, sinAzar).estado;
    expect(buscar(estado, 'fluxor')!.cordura).toBe(30);
    expect(buscar(estado, 'fluxor')!.locura).toBe(false);
    const pmAntes = buscar(estado, 'crawly')!.pm;
    estado = ejecutarOrden(estado,
      { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'sello-viviente' }, sinAzar).estado;
    expect(buscar(estado, 'crawly')!.pm).toBe(pmAntes - 6);
    expect(buscar(estado, 'sello-viviente')!.pv).toBeLessThan(48);
  });

  it('objetos consumen cantidad y curan', () => {
    let estado = combate();
    estado.grupo[2].pv = 10;
    estado = ejecutarOrden(estado,
      { actorId: 'fluxor', tipo: 'objeto', clave: 'pocion', objetivoId: 'crawly' }, sinAzar).estado;
    expect(buscar(estado, 'crawly')!.pv).toBe(50);
    expect(estado.objetos.find((o) => o.id === 'pocion')!.cantidad).toBe(2);
  });

  it('el susurro enemigo baja la cordura y puede causar locura', () => {
    let estado = combate();
    estado.grupo[0].cordura = 10;
    estado = ejecutarOrden(estado,
      { actorId: 'archivero', tipo: 'habilidad', clave: 'susurro', objetivoId: 'fluxor' }, sinAzar).estado;
    expect(buscar(estado, 'fluxor')!.cordura).toBe(0);
    expect(buscar(estado, 'fluxor')!.locura).toBe(true);
  });

  it('eliminar a todos los enemigos da experiencia; huir puede funcionar', () => {
    let estado = combate();
    estado.enemigos.forEach((e) => { e.pv = 1; });
    estado = ejecutarOrden(estado,
      { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'archivero' }, sinAzar).estado;
    expect(estado.resultado).toBe('en-curso');
    estado = ejecutarOrden(estado,
      { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'sello-viviente' }, sinAzar).estado;
    expect(estado.resultado).toBe('eliminado');
    expect(estado.experienciaGanada).toBe(54);

    const huida = ejecutarOrden(combate(),
      { actorId: 'fluxor', tipo: 'huir', clave: 'huir' }, sinAzar);
    expect(huida.estado.resultado).toBe('huida');
  });

  it('si el objetivo ya ha caído, el golpe va a otro enemigo', () => {
    const estado = combate();
    estado.enemigos[0].pv = 0;
    const r = ejecutarOrden(estado,
      { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'archivero' }, sinAzar);
    expect(buscar(r.estado, 'sello-viviente')!.pv).toBeLessThan(48);
    // Y al revés: la anomalía tampoco se queda pegando a un caído.
    const otro = combate();
    otro.grupo[0].pv = 0;
    const s = ejecutarOrden(otro,
      { actorId: 'archivero', tipo: 'atacar', clave: 'atacar', objetivoId: 'fluxor' }, sinAzar);
    expect(buscar(s.estado, 'pristel')!.pv).toBeLessThan(64);
  });

  it('curar a un aliado que acaba de caer no gasta objeto ni PM', () => {
    const estado = combate();
    estado.grupo[2].pv = 0;
    const pocion = ejecutarOrden(estado,
      { actorId: 'fluxor', tipo: 'objeto', clave: 'pocion', objetivoId: 'crawly' }, sinAzar);
    expect(pocion.estado.objetos.find((o) => o.id === 'pocion')!.cantidad).toBe(3);
    const curar = ejecutarOrden(estado,
      { actorId: 'pristel', tipo: 'magia', clave: 'curar', objetivoId: 'crawly' }, sinAzar);
    expect(buscar(curar.estado, 'pristel')!.pm).toBe(30);
    expect(curar.mensajes.join(' ')).toContain('ya ha caído');
  });

  it('la IA enemiga elige objetivos vivos del grupo', () => {
    const estado = combate();
    estado.grupo[0].pv = 0;
    const orden = ordenEnemiga(estado, 'archivero', () => 0.99);
    expect(orden.objetivoId).not.toBe('fluxor');
  });

  it('dos anomalías iguales son dos: cada una con su id, su letra y su vida', () => {
    let estado = combate(['archivero', 'archivero', 'sello-viviente']);
    expect(estado.enemigos.map((e) => e.id)).toEqual(['archivero', 'archivero-2', 'sello-viviente']);
    expect(estado.enemigos.map((e) => e.nombre))
      .toEqual(['Archivero ahogado A', 'Archivero ahogado B', 'Sello viviente']);
    estado = ejecutarOrden(estado,
      { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'archivero-2' }, sinAzar).estado;
    expect(estado.enemigos.map((e) => e.pv)).toEqual([70, 70 - 17, 48]);
    // Y las dos se comportan como archiveros.
    expect(ordenEnemiga(estado, 'archivero-2', () => 0.1).clave).toBe('susurro');
    expect(ordenEnemiga(estado, 'archivero-2', () => 0.5).clave).toBe('atacar');
  });

  it('nadie usa lo que no sabe', () => {
    const r = ejecutarOrden(combate(),
      { actorId: 'fluxor', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' }, sinAzar);
    expect(r.mensajes.join(' ')).toContain('duda');
    expect(buscar(r.estado, 'archivero')!.pv).toBe(70);
  });

  it('otro Protocolo cambia la regla sin tocar el motor', () => {
    // «No mires directamente», del diseño: no golpear dos veces al mismo.
    const noMires: Protocolo = {
      ...PROTOCOLOS['nunca-repitas'], id: 'no-mires', nombre: 'No mires directamente',
      carga: 10, avisos: 0, castigo: { fuerza: 5, cordura: 0 },
      rompe: (orden, estado) => estado.ultimaOrden[orden.actorId]?.objetivoId === orden.objetivoId,
    };
    const alArchivero: Orden = { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'archivero' };
    let estado = ejecutarOrden(combate(undefined, noMires), alArchivero, sinAzar).estado;
    expect(estado.contencion).toBe(10);
    // Repetir acción contra otro ya no rompe; repetir objetivo, sí, y sin aviso.
    expect(rompeProtocolo(estado, { ...alArchivero, objetivoId: 'sello-viviente' })).toBe(false);
    expect(rompeProtocolo(estado, { ...alArchivero, tipo: 'habilidad', clave: 'golpe-certero' })).toBe(true);
    estado = ejecutarOrden(estado, alArchivero, sinAzar).estado;
    expect(buscar(estado, 'archivero')!.fuerza).toBe(16);
  });
});
