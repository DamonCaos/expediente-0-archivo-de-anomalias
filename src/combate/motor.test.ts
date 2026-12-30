import { describe, expect, it } from 'vitest';
import { OBJETOS } from '../datos/objetos';
import { PROTOCOLOS } from '../datos/protocolos';
import { crearAnomalias, grupoInicial } from './combatientes';
import {
  avisaRuptura, buscar, crearCombate, ejecutarOrden, ordenDeRonda, ordenEnemiga, rompeProtocolo, sellables, vivos,
} from './motor';
import type { EstadoMotor, Orden, Protocolo } from './tipos';

/** El combate de Brumalta: Archivero y Sello con «Nunca repitas». */
const combate = (
  anomalias = ['archivero', 'sello-viviente'],
  protocolo: Protocolo = PROTOCOLOS['nunca-repitas'],
  conocido = false,
) => crearCombate(
  grupoInicial(), crearAnomalias(anomalias),
  OBJETOS.map(({ id, nombre }) => ({ id, nombre, cantidad: 3 })), protocolo, conocido,
);

const atacarA = (objetivoId: string, actorId = 'fluxor'): Orden => ({ actorId, tipo: 'atacar', clave: 'atacar', objetivoId });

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
    expect(buscar(estado, 'archivero')!.pv).toBe(125 - 17);
    expect(estado.contencion).toBe(20);
    expect(buscar(inicial, 'archivero')!.pv).toBe(125);
    expect(inicial.contencion).toBe(0);
    expect(mensajes.join(' ')).toContain('17 de daño');
  });

  it('romper vacía la Contención: la primera vez avisa; la segunda enfurece y responden', () => {
    let estado = combate(undefined, undefined, true);
    const atacar = { actorId: 'fluxor', tipo: 'atacar' as const, clave: 'atacar', objetivoId: 'archivero' };
    estado = ejecutarOrden(estado, atacar, sinAzar).estado;
    const fuerzaAntes = buscar(estado, 'archivero')!.fuerza;
    const segunda = ejecutarOrden(estado, atacar, sinAzar);
    estado = segunda.estado;
    expect(estado.rupturas).toBe(1);
    expect(buscar(estado, 'archivero')!.fuerza).toBe(fuerzaAntes); // solo aviso
    expect(segunda.mensajes.join(' ')).toContain('solo avisa');
    expect(estado.contencion).toBe(0);
    const tercera = ejecutarOrden(estado, atacar, sinAzar);
    estado = tercera.estado;
    // Responde el Archivero con su Susurro, a quien ha roto la regla.
    expect(tercera.mensajes.join(' ')).toContain('responde con Susurro');
    expect(estado.rupturas).toBe(2);
    expect(buscar(estado, 'archivero')!.fuerza).toBe(fuerzaAntes + 2);
    expect(buscar(estado, 'fluxor')!.cordura).toBe(40 - 10 - 14);
  });

  it('cumplir llena la Contención, pero solo se sella a una anomalía debilitada', () => {
    let estado = combate();
    const claves = ['atacar', 'golpe-certero', 'inspeccionar', 'sello', 'atacar'];
    const tipos = ['atacar', 'habilidad', 'habilidad', 'magia', 'atacar'] as const;
    claves.forEach((clave, i) => {
      estado = ejecutarOrden(estado,
        { actorId: 'fluxor', tipo: tipos[i], clave, objetivoId: 'archivero' }, sinAzar).estado;
    });
    expect(estado.contencion).toBe(100);
    const contener = (objetivoId: string): Orden => ({ actorId: 'pristel', tipo: 'contener', clave: 'contener', objetivoId });
    estado.enemigos[0].pv = 60; // de 125: aún fuerte
    expect(sellables(estado)).toHaveLength(0);
    const pronto = ejecutarOrden(estado, contener('archivero'), sinAzar);
    expect(pronto.mensajes.join(' ')).toContain('demasiada fuerza');
    expect(pronto.estado.contencion).toBe(100);

    estado.enemigos[0].pv = 43; // 34 %
    expect(sellables(estado).map((e) => e.id)).toEqual(['archivero']);
    estado = ejecutarOrden(estado, contener('archivero'), sinAzar).estado;
    // Sella a una, gasta la barra y el combate sigue con la otra.
    expect(buscar(estado, 'archivero')!.sellada).toBe(true);
    expect(estado.contencion).toBe(0);
    expect(estado.resultado).toBe('en-curso');
    expect(ordenDeRonda(estado)).not.toContain('archivero');
    // A la sellada ya no se le pega: el golpe va a la que queda.
    const golpe = ejecutarOrden(estado, atacarA('archivero', 'crawly'), sinAzar).estado;
    expect(buscar(golpe, 'archivero')!.pv).toBe(43);
    expect(buscar(golpe, 'sello-viviente')!.pv).toBeLessThan(84);

    estado = { ...estado, contencion: 100 };
    estado.enemigos[1].pv = 10;
    const fin = ejecutarOrden(estado, contener('sello-viviente'), sinAzar).estado;
    expect(fin.resultado).toBe('victoria');
    expect(fin.experienciaGanada).toBe(54);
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
    expect(buscar(estado, 'sello-viviente')!.pv).toBeLessThan(84);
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
    expect(estado.resultado).toBe('victoria');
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
    expect(buscar(r.estado, 'sello-viviente')!.pv).toBeLessThan(84);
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
    expect(estado.enemigos.map((e) => e.pv)).toEqual([125, 125 - 17, 84]);
    // Y las dos se comportan como archiveros.
    expect(ordenEnemiga(estado, 'archivero-2', () => 0.1).clave).toBe('susurro');
    expect(ordenEnemiga(estado, 'archivero-2', () => 0.5).clave).toBe('atacar');
  });

  it('nadie usa lo que no sabe', () => {
    const r = ejecutarOrden(combate(),
      { actorId: 'fluxor', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' }, sinAzar);
    expect(r.mensajes.join(' ')).toContain('duda');
    expect(buscar(r.estado, 'archivero')!.pv).toBe(125);
  });

  it('otro Protocolo cambia la regla sin tocar el motor', () => {
    const nadieAtaca: Protocolo = {
      ...PROTOCOLOS['nunca-repitas'], id: 'nadie-ataca', carga: 10, avisos: 0, castigo: { fuerza: 5, cordura: 0 },
      rompe: (orden) => orden.tipo === 'atacar',
    };
    let estado = ejecutarOrden(combate(undefined, nadieAtaca),
      { actorId: 'fluxor', tipo: 'habilidad', clave: 'golpe-certero', objetivoId: 'archivero' }, sinAzar).estado;
    expect(estado.contencion).toBe(10);
    estado = ejecutarOrden(estado, atacarA('archivero'), sinAzar).estado;
    expect(estado.contencion).toBe(0);
    expect(buscar(estado, 'archivero')!.fuerza).toBe(20);
  });
});

describe('la regla empieza oculta', () => {
  it('sin conocerla, el menú no avisa y la primera ruptura solo da una pista', () => {
    let estado = ejecutarOrden(combate(), atacarA('archivero'), sinAzar).estado;
    const otraVez = atacarA('archivero');
    expect(rompeProtocolo(estado, otraVez)).toBe(true);
    expect(avisaRuptura(estado, otraVez)).toBe(false);
    const r = ejecutarOrden(estado, otraVez, sinAzar);
    expect(r.mensajes.join(' ')).toContain('Lo ha contado dos veces');
    expect(r.mensajes.join(' ')).not.toContain('Nunca repitas');
    expect(r.estado.protocoloConocido).toBe(false);
    // Con el primer castigo ya queda claro qué se ha roto.
    estado = ejecutarOrden(r.estado, otraVez, sinAzar).estado;
    expect(estado.protocoloConocido).toBe(true);
    expect(avisaRuptura(estado, otraVez)).toBe(true);
  });

  it('Inspeccionar la descubre', () => {
    const r = ejecutarOrden(combate(),
      { actorId: 'fluxor', tipo: 'habilidad', clave: 'inspeccionar', objetivoId: 'archivero' }, sinAzar);
    expect(r.estado.protocoloConocido).toBe(true);
    expect(r.mensajes.join(' ')).toContain('«Nunca repitas»');
  });
});

describe('Protocolos', () => {
  it('«No mires directamente»: dos veces seguidas a por la misma, no', () => {
    const base = combate(['archivero', 'archivero'], PROTOCOLOS['no-mires'], true);
    const estado = ejecutarOrden(base, atacarA('archivero'), sinAzar).estado;
    const golpe: Orden = { actorId: 'fluxor', tipo: 'habilidad', clave: 'golpe-certero' };
    expect(avisaRuptura(estado, { ...golpe, objetivoId: 'archivero' })).toBe(true);
    expect(avisaRuptura(estado, { ...golpe, objetivoId: 'archivero-2' })).toBe(false);
    // En el menú, sin objetivo elegido: hay a quién mirar, así que no avisa…
    expect(avisaRuptura(estado, golpe)).toBe(false);
    // …hasta que solo queda esa.
    estado.enemigos[1].pv = 0;
    expect(avisaRuptura(estado, golpe)).toBe(true);
    // Defender, curar u otra persona no miran.
    expect(rompeProtocolo(estado, { actorId: 'fluxor', tipo: 'defender', clave: 'defender' })).toBe(false);
    expect(rompeProtocolo(estado, atacarA('archivero', 'crawly'))).toBe(false);
    const cura: Orden = { actorId: 'pristel', tipo: 'magia', clave: 'curar', objetivoId: 'fluxor' };
    expect(rompeProtocolo(ejecutarOrden(estado, cura, sinAzar).estado, cura)).toBe(false);
  });

  it('un golpe desviado porque su objetivo acaba de caer no rompe la regla', () => {
    let estado = combate(['archivero', 'archivero'], PROTOCOLOS['no-mires'], true);
    estado = ejecutarOrden(estado, atacarA('archivero'), sinAzar).estado;
    estado.enemigos[1].pv = 0;
    const r = ejecutarOrden(estado, atacarA('archivero-2'), sinAzar).estado;
    expect(r.rupturas).toBe(0);
    expect(buscar(r, 'archivero')!.pv).toBeLessThan(buscar(estado, 'archivero')!.pv);
  });

  it('«Silencio en la sala»: solo quien abre la ronda, y solo con ruido', () => {
    let estado = combate(undefined, PROTOCOLOS.silencio, true);
    expect(avisaRuptura(estado, atacarA('archivero'))).toBe(true); // Fluxor es el más rápido
    expect(avisaRuptura(estado, atacarA('archivero', 'crawly'))).toBe(false);
    const sello: Orden = { actorId: 'fluxor', tipo: 'magia', clave: 'sello', objetivoId: 'archivero' };
    expect(avisaRuptura(estado, sello)).toBe(false);
    // Cuando ya ha actuado alguien, el ruido da igual.
    const despues = ejecutarOrden(estado, sello, sinAzar).estado;
    expect(rompeProtocolo(despues, atacarA('archivero', 'pristel'))).toBe(false);
    // En la ronda siguiente vuelve a contar, y si Fluxor cae abre Pristel.
    estado = { ...despues, ronda: 2 };
    expect(rompeProtocolo(estado, atacarA('archivero'))).toBe(true);
    estado.grupo[0].pv = 0;
    expect(rompeProtocolo(estado, atacarA('archivero', 'pristel'))).toBe(true);
    expect(rompeProtocolo(estado, atacarA('archivero', 'crawly'))).toBe(false);
  });
});

describe('Defender y los poderes de los expedientes', () => {
  const golpeA = (estado: EstadoMotor) =>
    ejecutarOrden(estado, atacarA('fluxor', 'archivero'), sinAzar).estado.grupo[0].pv;

  it('defender deja el daño en la mitad hasta el siguiente turno', () => {
    let estado = combate();
    const normal = 86 - golpeA(estado);
    estado = ejecutarOrden(estado, { actorId: 'fluxor', tipo: 'defender', clave: 'defender' }, sinAzar).estado;
    expect(86 - golpeA(estado)).toBe(normal / 2);
    expect(estado.contencion).toBe(10);
    estado = ejecutarOrden(estado, atacarA('archivero'), sinAzar).estado;
    expect(86 - golpeA(estado)).toBe(normal);
  });

  it('Precinto nunca remata; Marea de tinta da a todas; Respirar juntos cura a todos', () => {
    const estado = combate();
    estado.grupo[0].acciones.push('precinto');
    estado.grupo[1].acciones.push('respirar-juntos');
    estado.grupo[2].acciones.push('marea-de-tinta');
    estado.enemigos[0].pv = 5;
    const precinto = ejecutarOrden(estado,
      { actorId: 'fluxor', tipo: 'habilidad', clave: 'precinto', objetivoId: 'archivero' }, sinAzar).estado;
    expect(precinto.enemigos[0].pv).toBe(1);
    expect(vivos(precinto.enemigos)).toHaveLength(2);

    const antes = combate();
    antes.grupo[2].acciones.push('marea-de-tinta');
    const marea = ejecutarOrden(antes, { actorId: 'crawly', tipo: 'magia', clave: 'marea-de-tinta' }, sinAzar).estado;
    for (const e of marea.enemigos) expect(e.pv).toBeLessThan(e.pvMax);
    expect(marea.grupo[2].pm).toBe(36 - 9);

    estado.grupo.forEach((p) => { p.pv = 10; p.cordura = 5; });
    const juntos = ejecutarOrden(estado, { actorId: 'pristel', tipo: 'magia', clave: 'respirar-juntos' }, sinAzar).estado;
    for (const p of juntos.grupo) {
      expect(p.pv).toBeGreaterThan(10);
      expect(p.cordura).toBe(20);
    }
  });
});
