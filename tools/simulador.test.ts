/**
 * El simulador no puede mentir: un combate sin acabar no es una derrota, y
 * los bots no se quedan cubriéndose para siempre.
 */
import { describe, expect, it } from 'vitest';
import { finDe, jugar } from '../src/combate/bots';
import type { EstadoMotor } from '../src/combate/tipos';
import { TUMORES } from '../src/datos/tumores';
import { formacionesPara } from '../src/mapa/tumores';
import { partidaNueva } from '../src/progreso/progreso';
import { PLANES, percentil, recorrer } from './recorridos';
import { conBot, semillaDe, simularSuelto, simularVuelta, type Pelea } from './simulador';

const RUTA = ['recepcion', 'deposito', 'relojero'];
const con = (resultado: EstadoMotor['resultado']): Pelea => (partida, encuentro, rng) =>
  ({ ...conBot('eliminar', true)(partida, encuentro, rng), resultado });

describe('cómo acaba un combate simulado', () => {
  it('distingue victoria, derrota, huida y límite', () => {
    const estado = simularSuelto('hornada', 1, conBot('eliminar', true), 1);
    expect((['victoria', 'derrota', 'huida', 'en-curso'] as const).map((resultado) => finDe({ ...estado, resultado })))
      .toEqual(['victoria', 'derrota', 'huida', 'limite']);
  });

  it('jugar vuelve sin acabar al llegar a su límite, y eso no es una derrota', () => {
    const inicial = simularSuelto('calle-sur', 1, (partida, encuentro, rng) => {
      const pelea = conBot('eliminar', true)(partida, encuentro, rng);
      return { ...pelea, grupo: pelea.inicioRonda, enemigos: pelea.enemigos.map((e) => ({ ...e, pv: e.pvMax })), resultado: 'en-curso', ronda: 1 };
    }, 1);
    expect(finDe(jugar(inicial, 'eliminar', () => 0.5, 1))).toBe('limite');
  });
});

describe('una vuelta entera', () => {
  it('el límite la corta: ni cobra, ni manda a dormir, ni gasta la bolsa', () => {
    let antes: string | undefined;
    const v = simularVuelta(RUTA, (partida, encuentro, rng) => {
      if (encuentro === 'deposito') { antes = JSON.stringify(partida); return con('en-curso')(partida, encuentro, rng); }
      return conBot('eliminar', true)(partida, encuentro, rng);
    }, 1);
    expect(v).toMatchObject({ acaba: 'cortada', en: 'deposito', finales: { victoria: 1, derrota: 0, huida: 0, limite: 1 } });
    expect(JSON.stringify(v.partida)).toBe(antes);
    expect(v.jefe).toBeUndefined();
  });

  it('las derrotas de verdad sí cuestan, y a la quinta se da por atascada', () => {
    const v = simularVuelta(RUTA, con('derrota'), 1);
    expect(v).toMatchObject({ acaba: 'atascada', en: 'recepcion', finales: { victoria: 0, derrota: 5, limite: 0 } });
    expect(v.partida.dinero).toBeLessThan(75);
  });

  it('huir no es caer: no cuesta dinero, pero tampoco se avanza', () => {
    const v = simularVuelta(RUTA, con('huida'), 1);
    expect(v).toMatchObject({ acaba: 'atascada', en: 'recepcion', finales: { huida: 5, derrota: 0 } });
  });

  it('la misma semilla da la misma vuelta', () => {
    const una = () => simularVuelta(RUTA, conBot('contener', false), semillaDe(7));
    expect(una()).toEqual(una());
    expect(una()).not.toEqual(simularVuelta(RUTA, conBot('contener', false), semillaDe(8)));
  });
});

// Sin monedas, sin objetos y arrastrándose: queda la silla de la posada, que
// es gratis. Con cinco intentos por combate y sin ir a subir de nivel.
describe('quien llega al Archivo sin nada', () => {
  it.each(['eliminar', 'contener'] as const)('puede acabar igual (%s)', (estilo) => {
    let acaban = 0;
    for (let i = 0; i < 100; i++) {
      const p = partidaNueva();
      p.dinero = 0;
      for (const o of p.inventario) o.cantidad = 0;
      for (const c of p.grupo) Object.assign(c, { pv: 1, pm: 0, cordura: 1 });
      acaban += Number(simularVuelta(RUTA, conBot(estilo, false), semillaDe(i), p).acaba === 'completa');
    }
    expect(acaban).toBeGreaterThan(90);
  });
});

describe('los bots no dan vueltas para siempre', () => {
  // Semilla 1, depósito: con Crawly en el suelo, Fluxor y Pristel se cubrían
  // por turnos hasta la ronda 60, y se contaba como derrota.
  it('el combate atascado que se encontró en la auditoría acaba', () => {
    const v = simularVuelta(RUTA, conBot('eliminar', false), 1);
    expect(v.acaba).toBe('completa');
    expect(v.finales.limite).toBe(0);
  });

  it('ninguna ruta se queda a medias, elija lo que elija', () => {
    for (const estilo of ['eliminar', 'contener'] as const) for (const sabe of [false, true]) {
      for (let i = 0; i < 200; i++) expect(simularVuelta(RUTA, conBot(estilo, sabe), semillaDe(i)).finales.limite, `${estilo}, ${i}`).toBe(0);
    }
  });

  // Pristel sola contra tres, sin poder atacar sin romper «Silencio».
  it('ni el más difícil del pueblo a nivel 1, donde queda uno solo en pie', () => {
    for (const estilo of ['eliminar', 'contener'] as const) for (const sabe of [false, true]) {
      for (let i = 0; i < 200; i++) expect(finDe(simularSuelto('calle-sur', 1, conBot(estilo, sabe), semillaDe(i))), `${estilo}, ${i}`).not.toBe('limite');
    }
  });
});

describe('andando de tren a tren', () => {
  const andar = (plan: keyof typeof PLANES, n = 60) =>
    Array.from({ length: n }, (_, i) => recorrer(PLANES[plan], conBot('contener', false), semillaDe(i)));
  const media = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;

  it('la misma semilla da el mismo recorrido, y otra no', () => {
    const una = () => recorrer(PLANES.rodeos, conBot('eliminar', false), semillaDe(3));
    expect(una()).toEqual(una());
    expect(una()).not.toEqual(recorrer(PLANES.rodeos, conBot('eliminar', false), semillaDe(4)));
  });

  // El objetivo de Javi (2026-12-31): dos o tres peleas al azar en una
  // investigación normal. Hasta entonces eran una o dos, y jugando no salía
  // ninguna: por eso ahora también se pide que nadie se vaya sin ver una.
  it('investigar con normalidad trae dos o tres peleas, y nadie se queda sin ninguna', () => {
    const cuantas = (plan: 'corto' | 'normal' | 'rodeos') => {
      // Yendo derecho se llega al Archivo a nivel 1, y el bot que cae allí vuelve sin curarse ni
      // entrenar: con mala suerte, cinco veces. Con 60 recorridos se pedía que no le pasara a
      // ninguno; medido con 1.400, le pasa a uno. Ahora se miran 300 y se admite uno.
      const rs = andar(plan, plan === 'corto' ? 300 : 60);
      const enteros = rs.filter((r) => r.acaba === 'completo');
      expect(rs.length - enteros.length, plan).toBeLessThanOrEqual(plan === 'corto' ? 1 : 0);
      const n = enteros.map((r) => r.salen.length);
      expect(Math.min(...n), plan).toBeGreaterThanOrEqual(1);
      return n;
    };
    const normal = cuantas('normal');
    expect(media(normal)).toBeGreaterThan(2);
    expect(media(normal)).toBeLessThan(3);
    expect(percentil(normal, 0.95)).toBeLessThanOrEqual(4);
    // Con rodeos se anda más, y salen más; sin entretenerse, menos.
    expect(media(cuantas('rodeos'))).toBeLessThan(4);
    expect(media(cuantas('corto'))).toBeLessThan(2);
  });

  it('con el Relojero contenido, pasar por la posada y la tienda da para llamarlo', () => {
    const rs = andar('despedida');
    const contenido = rs.filter((r) => r.partida.desenlace === 'contencion');
    expect(contenido.length).toBeGreaterThan(55);
    const llamado = contenido.filter((r) => r.salen.some((s) => s.cuando === 'despues' && s.acude));
    expect(llamado.length / contenido.length).toBeGreaterThan(0.9);
    for (const r of rs) expect(r.salen.filter((s) => s.cuando !== 'despues' && s.acude)).toEqual([]);
  });

  it('a nivel 1 lo que sale al paso no es un castigo', () => {
    const sale = TUMORES.brumalta!.sectores.flatMap((s) => formacionesPara(s, 1).map((f) => f.encuentro));
    for (const encuentro of new Set(sale)) for (const estilo of ['a-lo-bruto', 'eliminar', 'contener'] as const) {
      // Con 60 combates, tres derrotas de mala suerte daban un 95 % donde hay un 98,7.
      const ganados = Array.from({ length: 200 }, (_, i) => finDe(simularSuelto(encuentro, 1, conBot(estilo, false), semillaDe(i), false)))
        .filter((fin) => fin === 'victoria').length;
      expect(ganados / 200, `${encuentro}, ${estilo}`).toBeGreaterThan(estilo === 'a-lo-bruto' ? 0.9 : 0.95);
    }
  });

  it('sin entrenar se acaba igual, y del Archivo al tren no sale nada', () => {
    const rs = andar('corto');
    expect(rs.filter((r) => r.acaba === 'completo').length).toBeGreaterThan(55);
    for (const r of [...rs, ...andar('entero', 20)]) {
      expect(r.salen.filter((s) => s.cuando === 'despues')).toEqual([]);
      if (r.acaba === 'completo') expect([r.partida.mapa, r.partida.fase]).toEqual(['tren', 'salida']);
    }
  });

  it('quien va a la calle sur a subir de nivel, sube', () => {
    for (const r of andar('entrenar', 20)) expect(r.nivelJefe).toBeGreaterThanOrEqual(3);
  });
});
