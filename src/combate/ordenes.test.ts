import { describe, expect, it } from 'vitest';
import { ENCUENTROS } from '../datos/encuentros';
import { PROTOCOLOS } from '../datos/protocolos';
import { azar, decidir, jugar, ordenar, type Estilo } from './bots';
import { crearAnomalias, grupoInicial } from './combatientes';
import { buscar, cerrarRonda, crearCombate, ejecutarOrden, porQueNo } from './motor';
import { disponibles, ordenesLegales, planificarRonda } from './ordenes';
import type { EstadoMotor, Orden } from './tipos';

const combate = (cantidad = 1, conocida = true): EstadoMotor => crearCombate(
  grupoInicial(), crearAnomalias(['archivero', 'sello-viviente']),
  [{ id: 'botiquin', nombre: 'Botiquín', cantidad }], PROTOCOLOS['nunca-repitas'], conocida,
);
const curar = (actorId: string): Orden => ({ actorId, tipo: 'objeto', clave: 'botiquin', objetivoId: 'fluxor' });
const claves = (ordenes: Orden[]) => [...new Set(ordenes.map((o) => o.clave))];
const sinAzar = () => 0;

/** Todo lo que tiene que cumplirse siempre, juegue quien juegue y como juegue. */
function descuadres(e: EstadoMotor): string[] {
  const mal: string[] = [];
  const entre = (n: number, max: number, que: string) => {
    if (!Number.isInteger(n) || n < 0 || n > max) mal.push(`${que}: ${n} de ${max}`);
  };
  for (const c of [...e.grupo, ...e.enemigos]) {
    entre(c.pv, c.pvMax, `PV de ${c.id}`);
    entre(c.pm, c.pmMax, `PM de ${c.id}`);
    entre(c.cordura, c.corduraMax, `cordura de ${c.id}`);
  }
  for (const o of e.objetos) entre(o.cantidad, 99, o.id);
  entre(e.contencion, 100, 'Contención');
  entre(e.invocacion, 100, 'invocación');
  if (e.invocada && e.invocacion > 0) mal.push('la barra vuelve a subir después de invocar');
  if (e.grupo.every((c) => c.pv <= 0) !== (e.resultado === 'derrota')) mal.push(`grupo caído y ${e.resultado}`);
  if (!e.enemigos.some((c) => c.pv > 0 && !c.sellada) !== (e.resultado === 'victoria')) mal.push(`nadie enfrente y ${e.resultado}`);
  return mal;
}

describe('levantar a quien ha caído', () => {
  const conSales = (cantidad = 2): EstadoMotor => {
    const e = crearCombate(grupoInicial(), crearAnomalias(['archivero']), [{ id: 'sales', nombre: 'Sales de amoníaco', cantidad }], PROTOCOLOS['nunca-repitas'], true);
    Object.assign(buscar(e, 'crawly')!, { pv: 0, estados: { veneno: 2 }, defendiendo: true });
    return e;
  };
  const sales = (objetivoId: string, actorId = 'pristel'): Orden => ({ actorId, tipo: 'objeto', clave: 'sales', objetivoId });
  const quedan = (e: EstadoMotor) => e.objetos[0].cantidad;

  it('el menú solo ofrece a los caídos, y con todos en pie no ofrece nada', () => {
    const e = conSales();
    const destinos = (estado: EstadoMotor) => ordenesLegales(estado, [], 'pristel').filter((o) => o.clave === 'sales').map((o) => o.objetivoId);
    expect(destinos(e)).toEqual(['crawly']);
    buscar(e, 'crawly')!.pv = 1;
    expect(destinos(e)).toEqual([]);
    // Y quien ha caído no se las da a sí mismo.
    buscar(e, 'crawly')!.pv = 0;
    expect(ordenesLegales(e, [], 'crawly')).toEqual([]);
  });

  it('se levanta con un tercio, sin lo que llevaba encima, y no actúa hasta la ronda siguiente', () => {
    const e = conSales();
    const { estado, mensajes } = ejecutarOrden(e, sales('crawly'), sinAzar);
    const crawly = buscar(estado, 'crawly')!;
    expect([crawly.pv, crawly.estados, crawly.defendiendo, crawly.locura]).toEqual([Math.round(crawly.pvMax / 3), {}, false, false]);
    expect(mensajes).toContain(`Crawly se levanta con ${crawly.pv} PV.`);
    expect([quedan(estado), quedan(e), buscar(e, 'crawly')!.pv]).toEqual([1, 2, 0]);
    expect(planificarRonda(e, [sales('crawly')], sinAzar).map((o) => o.actorId)).not.toContain('crawly');
    expect(ordenesLegales(cerrarRonda(estado).estado, [], 'crawly').length).toBeGreaterThan(0);
  });

  it('sin cordura, vuelve oyendo voces: eso no lo arreglan unas sales', () => {
    const e = conSales();
    buscar(e, 'crawly')!.cordura = 0;
    const { estado, mensajes } = ejecutarOrden(e, sales('crawly'), sinAzar);
    expect(buscar(estado, 'crawly')!.locura).toBe(true);
    expect(mensajes.join(' ')).toContain('locura');
  });

  it('si otro se ha adelantado, no se gastan; y a una anomalía no se le dan', () => {
    const { estado } = ejecutarOrden(conSales(), sales('crawly'), sinAzar);
    const otra = ejecutarOrden(estado, sales('crawly', 'fluxor'), sinAzar);
    expect([otra.actua, quedan(otra.estado)]).toEqual([false, 1]);
    expect(otra.mensajes.join(' ')).toContain('ya está en pie');
    const enemiga = conSales();
    enemiga.enemigos[0].pv = 0;
    expect(porQueNo(enemiga, sales('archivero'))).toContain('a quién levantar');
  });

  it('los bots las usan en cuanto hace falta, pero no en la ronda que se va a deshacer', () => {
    const e = conSales();
    for (const estilo of ['a-lo-bruto', 'eliminar', 'contener'] as const) expect(decidir(e, [], buscar(e, 'fluxor')!, estilo).clave, estilo).toBe('sales');
    const jefe = { ...crearCombate(e.grupo, crearAnomalias(['relojero']), e.objetos, PROTOCOLOS['nunca-repitas'], true), ronda: 3 };
    expect(decidir(jefe, [], buscar(jefe, 'fluxor')!, 'eliminar').clave).not.toBe('sales');
    expect(decidir({ ...jefe, ronda: 4 }, [], buscar(jefe, 'fluxor')!, 'eliminar').clave).toBe('sales');
  });
});

describe('a lo que salga', () => {
  const acaban = new Set<string>();
  let llamadas = 0;
  it.each(Object.keys(ENCUENTROS))('%s: con órdenes al azar, nada se sale de su sitio y nada se regala', (encuentro) => {
    const { anomalias, protocolo } = ENCUENTROS[encuentro];
    for (let semilla = 1; semilla <= 60; semilla++) {
      const rng = azar(semilla);
      let e = crearCombate(
        grupoInicial(), crearAnomalias(anomalias), [{ id: 'botiquin', nombre: 'Botiquín', cantidad: 3 }],
        PROTOCOLOS[protocolo], semilla % 2 === 0, {}, ['parar-el-reloj'],
      );
      let suyas = 0;
      while (e.resultado === 'en-curso' && e.ronda <= 80) {
        const ordenes: Orden[] = [];
        for (const c of e.grupo.filter((g) => g.pv > 0)) {
          const legales = ordenesLegales(e, ordenes, c.id);
          // Huir, pocas veces: si no, no se ve lo demás.
          const elige = legales.filter((o) => o.tipo !== 'huir' || rng() < 0.05);
          ordenes.push(elige[Math.floor(rng() * elige.length)]);
        }
        for (const orden of planificarRonda(e, ordenes, rng)) {
          const antes = e;
          ({ estado: e } = ejecutarOrden(e, orden, rng));
          if (!antes.invocada && e.invocada) suyas++;
          expect(descuadres(e), `${encuentro}, semilla ${semilla}, ronda ${e.ronda}, ${orden.actorId} ${orden.clave}`).toEqual([]);
          // La bolsa solo baja, y de uno en uno.
          const gastado = antes.objetos[0].cantidad - e.objetos[0].cantidad;
          expect(gastado === 0 || (gastado === 1 && orden.tipo === 'objeto')).toBe(true);
          // Quien acaba, acaba: ni experiencia dos veces ni golpes de más.
          if (antes.resultado !== 'en-curso') expect(e).toEqual(antes);
        }
        ({ estado: e } = cerrarRonda(e));
        expect(descuadres(e), `${encuentro}, semilla ${semilla}, al cerrar la ronda ${e.ronda - 1}`).toEqual([]);
      }
      expect(suyas).toBeLessThanOrEqual(1);
      llamadas += suyas;
      acaban.add(e.resultado);
    }
  });

  it('y entre todos se ha visto ganar, perder, huir e invocar', () => {
    expect([...acaban].sort()).toEqual(['derrota', 'huida', 'victoria']);
    expect(llamadas).toBeGreaterThan(10);
  });
});

describe('objetos reservados', () => {
  it('con un botiquín para tres, ordenarlo lo aparta; deshacer la orden lo devuelve', () => {
    const estado = combate(1);
    expect(claves(ordenesLegales(estado, [], 'fluxor'))).toContain('botiquin');
    const previas = [curar('fluxor')];
    expect(disponibles(estado, previas, 'botiquin')).toBe(0);
    expect(claves(ordenesLegales(estado, previas, 'pristel'))).not.toContain('botiquin');
    previas.pop();
    expect(claves(ordenesLegales(estado, previas, 'pristel'))).toContain('botiquin');
    // Apartar no gasta: la bolsa no cambia hasta que se usa.
    expect(estado.objetos[0].cantidad).toBe(1);
  });

  it('con dos, el tercero se queda sin', () => {
    const estado = combate(2);
    expect(claves(ordenesLegales(estado, [curar('fluxor')], 'pristel'))).toContain('botiquin');
    expect(claves(ordenesLegales(estado, [curar('fluxor'), curar('pristel')], 'crawly'))).not.toContain('botiquin');
  });
});

describe('órdenes imposibles', () => {
  const intacto = (antes: EstadoMotor, orden: Orden) => {
    const { estado } = ejecutarOrden(antes, orden, sinAzar);
    const foto = ({ contencion, rupturas, ultimaOrden, objetos }: EstadoMotor) => ({ contencion, rupturas, ultimaOrden, objetos });
    expect(foto(estado)).toEqual(foto(antes));
    expect(estado.grupo.map((c) => c.pm)).toEqual(antes.grupo.map((c) => c.pm));
  };

  it.each<[string, (e: EstadoMotor) => void, Orden]>([
    ['magia sin PM', (e) => { e.grupo[2].pm = 0; }, { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' }],
    ['magia sin voz', (e) => { e.grupo[2].estados = { mudez: 2 }; }, { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' }],
    ['objeto agotado', (e) => { e.objetos[0].cantidad = 0; }, curar('pristel')],
    ['objeto que no existe', () => {}, { ...curar('pristel'), clave: 'linterna' }],
    ['técnica que no sabe', () => {}, { actorId: 'fluxor', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' }],
    ['ataque sin objetivo', () => {}, { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar' }],
    ['ataque a un compañero', () => {}, { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'pristel' }],
    ['ayuda a quien ya ha caído', (e) => { e.grupo[0].pv = 0; }, curar('pristel')],
    ['sellar con la barra a medias', (e) => { e.contencion = 60; e.enemigos[0].pv = 5; }, { actorId: 'fluxor', tipo: 'contener', clave: 'contener', objetivoId: 'archivero' }],
  ])('%s: ni gasta, ni carga, ni cuenta', (_que, preparar, orden) => {
    const estado = combate();
    estado.contencion = 40;
    preparar(estado);
    // Ni aunque sea lo mismo que hizo antes: lo imposible no rompe nada.
    estado.ultimaOrden[orden.actorId] = { ...orden, ronda: 0 };
    intacto(estado, orden);
  });

  it('un golpe a ciegas que falla sí cuenta: la orden era posible', () => {
    const estado = combate();
    estado.grupo[0].estados = { ceguera: 2 };
    const r = ejecutarOrden(estado, { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'archivero' }, sinAzar);
    expect(r.mensajes.join(' ')).toContain('golpea al aire');
    expect(r.estado.contencion).toBe(20);
    expect(r.estado.ultimaOrden.fluxor.clave).toBe('atacar');
  });
});

describe('simulación fiel', () => {
  it('con 55 de 125 PV y la barra llena aún no se puede sellar, aunque haya un golpe ordenado', () => {
    const estado = combate();
    estado.contencion = 100;
    buscar(estado, 'archivero')!.pv = 55;
    const golpe: Orden = { actorId: 'fluxor', tipo: 'habilidad', clave: 'golpe-certero', objetivoId: 'archivero' };
    expect(claves(ordenesLegales(estado, [golpe], 'pristel'))).not.toContain('contener');
    expect(decidir(estado, [golpe], estado.grupo[1], 'contener').tipo).not.toBe('contener');
    buscar(estado, 'archivero')!.pv = 43;
    expect(decidir(estado, [golpe], estado.grupo[1], 'contener').tipo).toBe('contener');
  });

  it('los bots solo dan órdenes que el menú ofrece, turno a turno', () => {
    for (const estilo of ['a-lo-bruto', 'eliminar', 'contener'] as Estilo[]) {
      const rng = azar(99);
      let estado = combate(2, false);
      while (estado.resultado === 'en-curso' && estado.ronda < 30) {
        const ordenes = ordenar(estado, estilo);
        ordenes.forEach((orden, i) => {
          expect(ordenesLegales(estado, ordenes.slice(0, i), orden.actorId)).toContainEqual(orden);
          expect(porQueNo(estado, orden)).toBeNull();
        });
        for (const orden of planificarRonda(estado, ordenes, rng)) ({ estado } = ejecutarOrden(estado, orden, rng));
        ({ estado } = cerrarRonda(estado));
      }
      expect(estado.resultado).not.toBe('en-curso');
    }
  });

  it('la ronda va por agilidad y las anomalías deciden antes de que empiece', () => {
    const estado = combate();
    const ronda = planificarRonda(estado, ordenar(estado, 'eliminar'), azar(3));
    expect(ronda.map((o) => o.actorId)).toEqual(['sello-viviente', 'fluxor', 'pristel', 'crawly', 'archivero']);
  });

  it('la misma semilla repite la misma partida', () => {
    const partida = (semilla: number) => jugar(crearCombate(
      grupoInicial(), crearAnomalias(ENCUENTROS['calle-sur'].anomalias), [], PROTOCOLOS.silencio,
    ), 'contener', azar(semilla));
    expect(partida(41)).toEqual(partida(41));
    expect(partida(41)).not.toEqual(partida(42));
  });

  it('quien no conoce la regla no la adivina: inspecciona o la descubre rompiéndola', () => {
    const estado = combate(1, false);
    estado.ultimaOrden.crawly = { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero', ronda: 1 };
    expect(ordenar(estado, 'eliminar').map((o) => o.clave)).toContain('inspeccionar');
    expect(decidir(estado, [], estado.grupo[2], 'eliminar').clave).toBe('umbra');
    expect(decidir({ ...estado, protocoloConocido: true }, [], estado.grupo[2], 'eliminar').clave).not.toBe('umbra');
  });
});
