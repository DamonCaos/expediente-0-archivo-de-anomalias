import { describe, expect, it } from 'vitest';
import { ACCIONES } from '../datos/acciones';
import { efectosDeEquipo } from '../datos/equipo';
import { ESTADOS } from '../datos/estados';
import { OBJETOS } from '../datos/objetos';
import { PROTOCOLOS } from '../datos/protocolos';
import { crearAnomalias, grupoInicial } from './combatientes';
import {
  afinidadConocida, avisaRuptura, buscar, cerrarRonda, crearCombate, ejecutarOrden, ordenDeRonda, ordenEnemiga, rompeProtocolo, sellables, vivos,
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

  it('dice si la orden llegó a hacerse, para no enseñar un gesto que no ha ocurrido', () => {
    const atacar = { actorId: 'fluxor', tipo: 'atacar' as const, clave: 'atacar', objetivoId: combate().enemigos[0].id };
    expect(ejecutarOrden(combate(), atacar, sinAzar).actua).toBe(true);
    // Con locura y mala suerte se pierde el turno.
    const loco = combate();
    loco.grupo[0].locura = true;
    expect(ejecutarOrden(loco, atacar, sinAzar).actua).toBe(false);
    expect(ejecutarOrden(loco, atacar, () => 0.9).actua).toBe(true);
    // Parado por un trámite, sin PM o ya caído, tampoco.
    const parado = combate();
    parado.grupo[0].estados.tramite = 1;
    expect(ejecutarOrden(parado, atacar, sinAzar).actua).toBe(false);
    const seco = combate();
    seco.grupo[2].pm = 0;
    expect(ejecutarOrden(seco, { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: atacar.objetivoId }, sinAzar).actua).toBe(false);
    const caido = combate();
    caido.grupo[0].pv = 0;
    expect(ejecutarOrden(caido, atacar, sinAzar).actua).toBe(false);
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
    let estado = ejecutarOrden(combate(undefined, nadieAtaca, true),
      { actorId: 'fluxor', tipo: 'habilidad', clave: 'golpe-certero', objetivoId: 'archivero' }, sinAzar).estado;
    expect(estado.contencion).toBe(10);
    estado = ejecutarOrden(estado, atacarA('archivero'), sinAzar).estado;
    expect(estado.contencion).toBe(0);
    expect(buscar(estado, 'archivero')!.fuerza).toBe(20);
  });
});

describe('la regla empieza oculta', () => {
  it('sin conocerla, el menú no avisa y romperla vacía la barra y la enseña', () => {
    const estado = ejecutarOrden(combate(), atacarA('archivero'), sinAzar).estado;
    const otraVez = atacarA('archivero');
    expect(rompeProtocolo(estado, otraVez)).toBe(true);
    expect(avisaRuptura(estado, otraVez)).toBe(false);
    const r = ejecutarOrden(estado, otraVez, sinAzar);
    expect(r.mensajes.join(' ')).toContain('Lo ha contado dos veces');
    expect(r.mensajes.join(' ')).toContain('«Nunca repitas»');
    expect(r.estado).toMatchObject({ protocoloConocido: true, contencion: 0, rupturas: 1 });
    expect(avisaRuptura(r.estado, otraVez)).toBe(true);
  });

  it('las tres repeticiones de quien no la conocía no traen represalia; la siguiente, ya sabiéndola, sí', () => {
    const todosAtacan = (estado: EstadoMotor) => ['fluxor', 'pristel', 'crawly'].reduce((a, id) => {
      const r = ejecutarOrden(a.estado, atacarA('archivero', id), sinAzar);
      return { estado: r.estado, mensajes: [...a.mensajes, ...r.mensajes] };
    }, { estado, mensajes: [] as string[] });
    const fuerza = (e: EstadoMotor) => buscar(e, 'archivero')!.fuerza;

    // Sin haberla leído.
    let ronda = todosAtacan(cerrarRonda(todosAtacan(combate()).estado).estado);
    expect(ronda.estado).toMatchObject({ rupturas: 3, contencion: 0, protocoloConocido: true });
    expect(ronda.mensajes.join(' ')).not.toContain('responde con');
    expect(ronda.mensajes.filter((m) => m.includes('ya estaba dada'))).toHaveLength(2);
    expect(fuerza(ronda.estado)).toBe(15);
    // Ya se sabe: la siguiente decisión sí se paga.
    ronda = todosAtacan(cerrarRonda(ronda.estado).estado);
    expect(ronda.mensajes.join(' ')).toContain('responde con');
    expect(fuerza(ronda.estado)).toBeGreaterThan(15);

    // Leída antes: un aviso, y las otras dos ya se pagan.
    ronda = todosAtacan(cerrarRonda(todosAtacan(combate(undefined, undefined, true)).estado).estado);
    expect(ronda.mensajes.filter((m) => m.includes('solo avisa'))).toHaveLength(1);
    expect(ronda.mensajes.filter((m) => m.includes('responde con'))).toHaveLength(2);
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

describe('elementos', () => {
  const frasco = (objetivoId: string): Orden => ({ actorId: 'crawly', tipo: 'habilidad', clave: 'alquimia', objetivoId });

  it('el mismo golpe hace más a quien lo teme y menos a quien lo resiste, y se aprende al probarlo', () => {
    const inicial = combate();
    // round((17*1.2 − media defensa) × afinidad)
    const alSello = ejecutarOrden(inicial, frasco('sello-viviente'), sinAzar);
    expect(84 - buscar(alSello.estado, 'sello-viviente')!.pv).toBe(Math.round((20.4 - 4) * 1.5));
    expect(alSello.mensajes.join(' ')).toContain('¡Punto débil!');
    const alArchivero = ejecutarOrden(inicial, frasco('archivero'), sinAzar);
    expect(125 - buscar(alArchivero.estado, 'archivero')!.pv).toBe(Math.round((20.4 - 2.5) * 0.5));
    expect(alArchivero.mensajes.join(' ')).toContain('Resiste.');

    // Antes de probarlo no se avisa; después, solo de ese elemento.
    const sello = buscar(inicial, 'sello-viviente')!;
    const crawly = buscar(inicial, 'crawly')!;
    expect(afinidadConocida(inicial, crawly, 'alquimia', sello)).toBeUndefined();
    expect(afinidadConocida(alSello.estado, crawly, 'alquimia', sello)).toBe(1.5);
    expect(afinidadConocida(alSello.estado, crawly, 'sello', sello)).toBeUndefined();
    expect(inicial.probados).toEqual({});
  });

  it('Inspeccionar dice todo lo que teme y resiste', () => {
    const { estado, mensajes } = ejecutarOrden(combate(),
      { actorId: 'fluxor', tipo: 'habilidad', clave: 'inspeccionar', objetivoId: 'archivero' }, sinAzar);
    expect(mensajes.join(' ')).toContain('Teme el lacre y resiste el fuego.');
    expect(afinidadConocida(estado, buscar(estado, 'fluxor')!, 'sello', buscar(estado, 'archivero')!)).toBe(1.5);
  });
});

describe('estados alterados', () => {
  /** El combate de siempre, con alguien ya tocado. */
  const con = (id: string, estados: EstadoMotor['grupo'][0]['estados'], pv?: number): EstadoMotor => {
    const estado = combate();
    Object.assign(buscar(estado, id)!, { estados, ...(pv ? { pv } : {}) });
    return estado;
  };
  const defender = (actorId: string): Orden => ({ actorId, tipo: 'defender', clave: 'defender' });

  it('el veneno gasta vida al acabar el turno, caduca y nunca remata', () => {
    let estado = con('archivero', { veneno: 2 });
    estado = ejecutarOrden(estado, { ...atacarA('fluxor', 'archivero') }, sinAzar).estado;
    expect(buscar(estado, 'archivero')!.pv).toBe(125 - 10);
    estado = ejecutarOrden(estado, { ...atacarA('fluxor', 'archivero') }, sinAzar).estado;
    expect(buscar(estado, 'archivero')!.pv).toBe(125 - 20);
    expect(buscar(estado, 'archivero')!.estados).toEqual({});
    expect(buscar(ejecutarOrden(con('fluxor', { veneno: 3 }, 4), defender('fluxor'), sinAzar).estado, 'fluxor')!.pv).toBe(1);
  });

  it('a ciegas fallan golpes, pero no magias', () => {
    const estado = con('fluxor', { ceguera: 3 });
    const fallo = ejecutarOrden(estado, atacarA('archivero'), () => 0.2);
    expect(buscar(fallo.estado, 'archivero')!.pv).toBe(125);
    expect(fallo.mensajes.join(' ')).toContain('golpea al aire');
    expect(buscar(ejecutarOrden(estado, atacarA('archivero'), () => 0.8).estado, 'archivero')!.pv).toBeLessThan(125);
    const sello: Orden = { actorId: 'fluxor', tipo: 'magia', clave: 'sello', objetivoId: 'archivero' };
    expect(buscar(ejecutarOrden(estado, sello, () => 0.2).estado, 'archivero')!.pv).toBeLessThan(125);
  });

  it('sin voz no hay magia, ni se gasta PM ni carga; una anomalía solo ataca', () => {
    const curar: Orden = { actorId: 'pristel', tipo: 'magia', clave: 'curar', objetivoId: 'fluxor' };
    const { estado, mensajes } = ejecutarOrden(con('pristel', { mudez: 2 }), curar, sinAzar);
    expect(mensajes.join(' ')).toContain('no sale nada');
    expect([buscar(estado, 'pristel')!.pm, estado.contencion, estado.ultimaOrden]).toEqual([30, 0, {}]);
    // A cada cual se le dice lo suyo.
    expect(ESTADOS.mudez.alPoner('Pristel', false)).toContain('sus habilidades siguen');
    expect(ESTADOS.mudez.alPoner('El Sello', true)).toContain('solo sabrá atacar');

    const muda = con('archivero', { mudez: 2 });
    expect(ordenEnemiga(muda, 'archivero', sinAzar).clave).toBe('atacar');
    // Y si ya iba a susurrar cuando la callan, ataca.
    const susurro: Orden = { actorId: 'archivero', tipo: 'habilidad', clave: 'susurro', objetivoId: 'fluxor' };
    const golpe = ejecutarOrden(muda, susurro, sinAzar);
    expect(golpe.mensajes[0]).toBe('Archivero ahogado ataca a Fluxor.');
    expect(buscar(golpe.estado, 'fluxor')!.cordura).toBe(40);
  });

  it('en trámite se pierde un turno, y solo una vez por combate', () => {
    const accion = ACCIONES.salpicadura;
    const antes = accion.efectos;
    accion.efectos = [{ tipo: 'poner-estado', estado: 'tramite', turnos: 1 }];
    try {
      const tramitar: Orden = { actorId: 'archivero', tipo: 'habilidad', clave: 'salpicadura', objetivoId: 'fluxor' };
      let { estado } = ejecutarOrden(combate(), tramitar, sinAzar);
      const perdido = ejecutarOrden(estado, atacarA('archivero'), sinAzar);
      expect(perdido.mensajes.join(' ')).toContain('espera su número');
      expect(buscar(perdido.estado, 'archivero')!.pv).toBe(125);
      estado = ejecutarOrden(perdido.estado, atacarA('archivero'), sinAzar).estado;
      expect(buscar(estado, 'archivero')!.pv).toBeLessThan(125);
      const otra = ejecutarOrden(estado, tramitar, sinAzar);
      expect(otra.mensajes.join(' ')).toContain('no cuela dos veces');
      expect(buscar(otra.estado, 'fluxor')!.estados).toEqual({});
    } finally { accion.efectos = antes; }
  });

  it('quien está en trámite no responde al romper el Protocolo', () => {
    const inicial = combate(['archivero'], undefined, true);
    inicial.rupturas = 1;
    inicial.ultimaOrden.fluxor = { ...atacarA('archivero'), ronda: 1 };
    expect(ejecutarOrden(inicial, atacarA('archivero'), sinAzar).mensajes.join(' ')).toContain('responde con');
    buscar(inicial, 'archivero')!.estados = { tramite: 1 };
    expect(ejecutarOrden(inicial, atacarA('archivero'), sinAzar).mensajes.join(' ')).not.toContain('responde con');
  });

  it('las anomalías ciegan y enmudecen, y el botiquín lo quita', () => {
    const golpe = (actorId: string, clave: string) => ejecutarOrden(combate(),
      { actorId, tipo: 'habilidad', clave, objetivoId: 'pristel' }, sinAzar).estado;
    expect(buscar(golpe('archivero', 'salpicadura'), 'pristel')!.estados).toEqual({ ceguera: 3 });
    const muda = golpe('sello-viviente', 'denegado');
    expect(buscar(muda, 'pristel')!.estados).toEqual({ mudez: 3 });
    const { estado } = ejecutarOrden(muda, { actorId: 'fluxor', tipo: 'objeto', clave: 'botiquin', objetivoId: 'pristel' }, sinAzar);
    expect(buscar(estado, 'pristel')!.estados).toEqual({});
    // Y el combate anterior no se ha tocado.
    expect(buscar(muda, 'pristel')!.estados).toEqual({ mudez: 3 });
  });
});

describe('técnicas de nivel', () => {
  const con = (clave: string, actorId: string, objetivoId?: string, previo = combate()) => {
    buscar(previo, actorId)!.acciones.push(clave);
    return ejecutarOrden(previo, { actorId, tipo: ACCIONES[clave].tipo, clave, objetivoId }, sinAzar);
  };

  it('Pacto de umbra se paga con cordura, y sin ella llega la locura', () => {
    const { estado } = con('pacto-de-umbra', 'crawly', 'archivero');
    const crawly = buscar(estado, 'crawly')!;
    expect([crawly.cordura, crawly.pm, crawly.locura]).toEqual([55 - 18, 36, false]);
    expect(125 - buscar(estado, 'archivero')!.pv).toBe(Math.round(17 * 2.4 - 2.5));
    const limite = combate();
    buscar(limite, 'crawly')!.cordura = 10;
    expect(buscar(con('pacto-de-umbra', 'crawly', 'archivero', limite).estado, 'crawly')!.locura).toBe(true);
  });

  it('Bengala ciega, Sedante enmudece y Tinta negra envenena', () => {
    expect(buscar(con('bengala', 'fluxor', 'archivero').estado, 'archivero')!.estados).toEqual({ ceguera: 3 });
    expect(buscar(con('sedante', 'pristel', 'archivero').estado, 'archivero')!.estados).toEqual({ mudez: 3 });
    expect(buscar(con('tinta-negra', 'crawly', 'archivero').estado, 'archivero')!.estados).toEqual({ veneno: 4 });
  });

  it('Poner en trámite le quita el turno, y Alta médica limpia a todo el grupo', () => {
    const { estado } = con('poner-en-tramite', 'fluxor', 'archivero');
    const { mensajes } = ejecutarOrden(estado, ordenEnemiga(estado, 'archivero', sinAzar), sinAzar);
    expect(mensajes).toEqual(['Archivero ahogado espera su número. El trámite se lleva el turno.']);
    const tocados = combate();
    for (const p of tocados.grupo) p.estados = { ceguera: 3, veneno: 2 };
    const alta = con('alta-medica', 'pristel', undefined, tocados).estado;
    expect(alta.grupo.map((p) => p.estados)).toEqual([{}, {}, {}]);
  });
});

describe('equipo que cambia cómo se pelea', () => {
  /** Daño de una acción de Fluxor o Crawly con esa pieza puesta. */
  const dano = (actorId: string, clave: string, objetivoId: string, piezas: Record<string, string> = {}) => {
    const previo = combate();
    const actor = buscar(previo, actorId)!;
    Object.assign(actor, efectosDeEquipo({
      arma: `${actorId}-arma-0`, proteccion: `${actorId}-proteccion-0`, sello: `${actorId}-sello-0`, ...piezas,
    }));
    const { estado } = ejecutarOrden(previo, { actorId, tipo: ACCIONES[clave].tipo, clave, objetivoId }, sinAzar);
    return buscar(previo, objetivoId)!.pv - buscar(estado, objetivoId)!.pv;
  };

  it('el arma decide de qué es el golpe: el revólver lacrado, contra el Archivero y no contra el Sello', () => {
    for (const clave of ['atacar', 'golpe-certero']) {
      const lacrado = { arma: 'fluxor-arma-2' };
      expect(dano('fluxor', clave, 'archivero', lacrado)).toBeGreaterThan(dano('fluxor', clave, 'archivero'));
      expect(dano('fluxor', clave, 'sello-viviente', lacrado)).toBeLessThan(dano('fluxor', clave, 'sello-viviente'));
    }
  });

  it('el athame de brasas solo refuerza el fuego', () => {
    const brasas = { arma: 'crawly-arma-2' };
    expect(dano('crawly', 'alquimia', 'sello-viviente', brasas)).toBe(Math.round((20.4 - 4) * 1.5 * 1.6));
    expect(dano('crawly', 'umbra', 'sello-viviente', brasas)).toBe(dano('crawly', 'umbra', 'sello-viviente'));
  });

  it('hay sellos que evitan un estado y batas que resisten un elemento', () => {
    const previo = combate();
    const pristel = buscar(previo, 'pristel')!;
    const denegar: Orden = { actorId: 'sello-viviente', tipo: 'habilidad', clave: 'denegado', objetivoId: 'pristel' };
    const sinNada = 64 - buscar(ejecutarOrden(previo, denegar, sinAzar).estado, 'pristel')!.pv;
    Object.assign(pristel, efectosDeEquipo({
      arma: 'pristel-arma-0', proteccion: 'pristel-proteccion-2', sello: 'pristel-sello-2',
    }));
    const { estado, mensajes } = ejecutarOrden(previo, denegar, sinAzar);
    expect(buscar(estado, 'pristel')!.estados).toEqual({});
    expect(mensajes.join(' ')).toContain('ni lo nota');
    expect(64 - buscar(estado, 'pristel')!.pv).toBeLessThan(sinNada);
  });
});
