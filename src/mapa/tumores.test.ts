/** Lo que sale al paso: cuenta lo andado, no el tiempo, y nunca donde no toca. */
import { describe, expect, it } from 'vitest';
import { CLAVES, FRENTE_ARCHIVO, INICIO, MAPA_BRUMALTA, NPCS, POSADA, TIENDA, VUELTA_DERROTA, esSolido } from '../datos/brumalta';
import { ESPECIES } from '../datos/anomalias';
import { ENCUENTROS } from '../datos/encuentros';
import { INVOCACIONES } from '../datos/invocaciones';
import { TUMORES } from '../datos/tumores';
import { alLlegarA, andar, empezarCuenta, formacionesPara, leerCuenta, sectorDe, trasHuirDe, type Cuenta, type Punto } from './tumores';

const ZONA = TUMORES.brumalta!;
const VELOCIDAD = 78 / 16;
const SUR = { tileX: 30, tileY: 23 };
/** Un paseo corto de verdad por una casilla: de lado a lado, sin salir de ella. */
const dentroDe = ({ tileX, tileY }: { tileX: number; tileY: number }, largo: number): [Punto, Punto] =>
  [{ x: tileX + 0.05, y: tileY + 0.5 }, { x: tileX + 0.05 + largo, y: tileY + 0.5 }];

/** Anda por esos puntos (en casillas) a tantos fotogramas por segundo, a la velocidad del juego. */
function recorrer(puntos: [number, number][], fps: number, cuenta: Cuenta, nivel = 1) {
  const salen: { encuentro: string; tileX: number; tileY: number }[] = [];
  let resto = 0;
  let total = 0;
  let [x, y] = puntos[0];
  for (const [mx, my] of puntos.slice(1)) {
    for (let falta = Math.hypot(mx - x, my - y); falta > 1e-9; falta = Math.hypot(mx - x, my - y)) {
      const d = Math.min(falta, VELOCIDAD / fps);
      const hasta = { x: x + ((mx - x) / falta) * d, y: y + ((my - y) / falta) * d };
      const r = andar(ZONA, cuenta, resto, { x, y }, hasta, nivel);
      ({ cuenta, resto } = r);
      ({ x, y } = hasta);
      total += d;
      if (!r.sale) continue;
      salen.push({ encuentro: r.sale.encuentro, ...r.sale.casilla });
      // Como en el juego: tras el combate se sigue desde el centro de la casilla.
      [x, y] = [r.sale.casilla.tileX + 0.5, r.sale.casilla.tileY + 0.5];
    }
  }
  return { salen, cuenta, total };
}
const VUELTA: [number, number][] = [[17.5, 12.5], [17.5, 7.5], [36.5, 7.5], [36.5, 16.5], [30.5, 23.5], [20.5, 23.5], [30.5, 23.5], [36.5, 16.5], [6.5, 16.5], [6.5, 8.5], [17.5, 7.5]];

describe('cuándo sale algo', () => {
  it('el mismo camino con la misma semilla da lo mismo a 30, 60 y 120 fotogramas: qué sale y en qué casilla', () => {
    let hay = 0;
    for (let semilla = 1; semilla <= 200; semilla++) {
      const [a, b, c, d] = [30, 60, 120, 144].map((fps) => recorrer(VUELTA, fps, empezarCuenta(semilla)));
      hay += a.salen.length;
      expect(b.salen, `semilla ${semilla}`).toEqual(a.salen);
      expect(c.salen, `semilla ${semilla}`).toEqual(a.salen);
      expect(d.salen, `semilla ${semilla}`).toEqual(a.salen);
    }
    expect(hay / 200).toBeGreaterThan(2);
  });

  it('en diagonal cuenta lo mismo que en recto: la distancia, no las casillas pisadas', () => {
    const inicial = { semilla: 1, falta: 1000 };
    const recto = recorrer([[20, 20], [30, 20]], 60, inicial);
    const diagonal = recorrer([[20, 19], [27.07, 23.9]], 60, inicial);
    for (const r of [recto, diagonal]) expect(Math.abs(1000 - r.cuenta.falta - r.total * sectorDe(ZONA, SUR)!.actividad)).toBeLessThan(0.13);
  });

  it('quieto no pasa nada, por mucho que se espere', () => {
    let cuenta: Cuenta = { semilla: 1, falta: 0.01 };
    const aqui = { x: 30.5, y: 23.5 };
    let resto = 0.06;
    for (let i = 0; i < 100000; i++) {
      const r = andar(ZONA, cuenta, resto, aqui, aqui, 1);
      expect(r.sale).toBeNull();
      ({ cuenta, resto } = r);
    }
    expect(cuenta).toEqual({ semilla: 1, falta: 0.01 });
  });

  it('del uno al siguiente hay siempre un mínimo, y nunca se juntan dos', () => {
    let cuenta = empezarCuenta(5);
    let andado = 0;
    const tramos: number[] = [];
    for (let i = 0; i < 4000; i++) {
      const r = andar(ZONA, cuenta, 0, ...dentroDe(SUR, 0.25), 3);
      cuenta = r.cuenta;
      andado += 0.25 * sectorDe(ZONA, SUR)!.actividad;
      if (r.sale) { tramos.push(andado); andado = 0; }
    }
    expect(ZONA.cada).toEqual([8, 16]);
    expect(tramos.length).toBeGreaterThan(50);
    expect(Math.min(...tramos)).toBeGreaterThanOrEqual(ZONA.cada[0]);
    expect(Math.max(...tramos)).toBeLessThanOrEqual(ZONA.cada[1] + 0.5);
    // Varía: no es un metrónomo.
    expect(new Set(tramos.map(Math.round)).size).toBeGreaterThan(7);
  });

  it('un tirón enorme da uno, no varios', () => {
    const r = andar(ZONA, { semilla: 1, falta: 5 }, 0, { x: 20, y: 23.5 }, { x: 38, y: 23.5 }, 1);
    expect(r.sale).not.toBeNull();
    expect(r.cuenta.falta).toBeGreaterThanOrEqual(ZONA.cada[0]);
  });
});

describe('dónde no sale nada', () => {
  const pasear = (casilla: { tileX: number; tileY: number }) => andar(ZONA, { semilla: 1, falta: 0.1 }, 0, ...dentroDe(casilla, 0.9), 1).sale;

  it('ni en la estación, ni al llegar, ni delante del Archivo', () => {
    for (const c of [INICIO, FRENTE_ARCHIVO, { tileX: 8, tileY: 22 }, { tileX: 22, tileY: 16 }]) expect(pasear(c)).toBeNull();
  });

  it('del Archivo al tren se vuelve sin sustos, y es un camino de verdad', () => {
    const meta = NPCS.find((n) => n.id === 'revisor')!;
    const cola = [FRENTE_ARCHIVO];
    const vistas = new Set([`${FRENTE_ARCHIVO.tileX},${FRENTE_ARCHIVO.tileY}`]);
    for (const { tileX, tileY } of cola) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { tileX: tileX + dx, tileY: tileY + dy };
      const clave = `${n.tileX},${n.tileY}`;
      if (vistas.has(clave) || esSolido(n.tileX, n.tileY) || sectorDe(ZONA, n)) continue;
      vistas.add(clave);
      cola.push(n);
    }
    expect(vistas).toContain(`${meta.tileX},${meta.tileY}`);
    expect(vistas).toContain(`${INICIO.tileX},${INICIO.tileY}`);
  });

  it('en los mapas sin tabla no hay encuentros al azar: ni el tren ni el Archivo', () => {
    expect(Object.keys(TUMORES)).toEqual(['brumalta']);
  });

  it('fuera de eso, por cualquier sitio que se pise puede salir algo', () => {
    const sin: string[] = [];
    MAPA_BRUMALTA.forEach((fila, tileY) => [...fila].forEach((_, tileX) => {
      if (esSolido(tileX, tileY) || ZONA.tranquilo.some(({ x, y }) => tileX >= x[0] && tileX <= x[1] && tileY >= y[0] && tileY <= y[1])) return;
      if (!sectorDe(ZONA, { tileX, tileY })) sin.push(`${tileX},${tileY}`);
    }));
    expect(sin).toEqual([]);
  });
});

describe('la cuenta se guarda y no se puede torcer', () => {
  it('al llegar hay unos pasos de respiro, y lo que faltaba no se acorta', () => {
    expect(alLlegarA(ZONA, { semilla: 3, falta: 0.2 })).toEqual({ semilla: 3, falta: ZONA.alLlegar });
    expect(alLlegarA(ZONA, { semilla: 3, falta: 15 }).falta).toBe(15);
    // Entrar y salir muchas veces no la baja ni la vuelve a sortear.
    let c: Cuenta = { semilla: 3, falta: 11 };
    for (let i = 0; i < 50; i++) c = alLlegarA(ZONA, c);
    expect(c).toEqual({ semilla: 3, falta: 11 });
    expect(alLlegarA(undefined, { semilla: 3, falta: 0.2 }).falta).toBe(0.2);
  });

  it('huir da un margen corto: ni se encadenan dos, ni se esconde el siguiente', () => {
    const [min, max] = ZONA.cada;
    for (const falta of [min, 11, max]) expect(trasHuirDe(ZONA, { semilla: 1, falta }).falta).toBe(falta + ZONA.trasHuir);
    // Lo peor que puede pasar: donde más salen, y con el sorteo más corto.
    const deprisa = Math.max(...ZONA.sectores.map((s) => s.actividad));
    expect((min + ZONA.trasHuir) / deprisa).toBeGreaterThanOrEqual(10);
    // Y el más largo no pasa de lo que tarda uno normal más un poco.
    expect(max + ZONA.trasHuir).toBeLessThanOrEqual(max * 1.25);
  });

  it('una partida vieja o tocada recibe una cuenta normal', () => {
    const [min, max] = ZONA.cada;
    for (const mala of [undefined, null, 7, 'x', {}, { semilla: 1 }, { semilla: 1.5, falta: 3 }, { semilla: 1, falta: -4 }, { semilla: 1, falta: null }]) {
      const c = leerCuenta(mala, 42);
      expect(c).toEqual(empezarCuenta(42));
      expect(c.falta).toBeGreaterThanOrEqual(min);
      expect(c.falta).toBeLessThanOrEqual(max);
    }
    expect(leerCuenta({ semilla: 9, falta: 12.5 }, 42)).toEqual({ semilla: 9, falta: 12.5 });
    // Ni una distancia imposible la deja sin encuentros para siempre.
    const tope = leerCuenta({ semilla: 9, falta: 1e12 }, 42).falta;
    expect(tope).toBe(ZONA.cada[1] + ZONA.trasHuir);
    // Ni una guardada cuando salían la mitad (hasta 46 casillas) se queda esperando.
    expect(leerCuenta({ semilla: 9, falta: 46 }, 42)).toEqual({ semilla: 9, falta: tope });
  });
});

describe('las tablas de cada zona', () => {
  for (const [id, zona] of Object.entries(TUMORES)) for (const sector of zona!.sectores) {
    describe(`${id}: ${sector.nombre}`, () => {
      it('siempre hay algo que pueda salir, y a nivel 1 nada de grupos grandes', () => {
        const alPrincipio = formacionesPara(sector, 1);
        // El nivel del grupo es una media: también los hay de 1,3 o de 2,7.
        for (let nivel = 1; nivel <= 9; nivel += 1 / 3) expect(formacionesPara(sector, nivel).length, `nivel ${nivel}`).toBeGreaterThan(1);
        for (const f of alPrincipio) expect(ENCUENTROS[f.encuentro].anomalias.length, f.encuentro).toBeLessThanOrEqual(2);
      });

      it('una sola regla por sector, la de su nota, y ningún encuentro único ni jefe', () => {
        const suyos = sector.formaciones.map((f) => ENCUENTROS[f.encuentro]);
        expect(new Set(suyos.map((e) => e.protocolo)).size).toBe(1);
        for (const e of suyos) {
          expect(e.unico, e.id).toBeUndefined();
          for (const a of e.anomalias) {
            expect(ESPECIES[a].clase, e.id).not.toBe('Sin expediente');
            expect(ESPECIES[a].rebobina, e.id).toBeUndefined();
            expect(INVOCACIONES.some((i) => i.especie === a), e.id).toBe(false);
          }
        }
        for (const f of sector.formaciones) expect(f.peso).toBeGreaterThan(0);
      });

      it('sale todo lo que dice, más o menos según su peso', () => {
        const casilla = { tileX: sector.tramo.x[1], tileY: sector.tramo.y[0] };
        expect(sectorDe(zona!, casilla)).toBe(sector);
        const vistas = new Set<string>();
        for (const nivel of [1, 2, 3, 9]) {
          const veces: Record<string, number> = {};
          let cuenta = empezarCuenta(11);
          for (let i = 0; i < 4000; i++) {
            const r = andar(zona!, { ...cuenta, falta: 0.1 }, 0, ...dentroDe(casilla, 0.9), nivel);
            cuenta = r.cuenta;
            veces[r.sale!.encuentro] = (veces[r.sale!.encuentro] ?? 0) + 1;
            vistas.add(r.sale!.encuentro);
          }
          const posibles = formacionesPara(sector, nivel);
          const pesos = posibles.reduce((s, f) => s + f.peso, 0);
          expect(Object.keys(veces).sort()).toEqual(posibles.map((f) => f.encuentro).sort());
          for (const f of posibles) expect(veces[f.encuentro] / 4000, `${f.encuentro}, nivel ${nivel}`).toBeCloseTo(f.peso / pesos, 1);
        }
        expect(vistas).toEqual(new Set(sector.formaciones.map((f) => f.encuentro)));
      });
    });
  }

  it('la plaza y la calle sur empiezan de uno en uno, y el callejón siempre va de dos en dos, como dice su nota', () => {
    const [callejon, sur, plaza] = ZONA.sectores;
    for (const s of [sur, plaza]) expect(formacionesPara(s, 1).every((f) => ENCUENTROS[f.encuentro].anomalias.length === 1), s.nombre).toBe(true);
    // Con el nivel con el que se sale de ver al Relojero ya no hay sueltos:
    // acababan antes de que diera tiempo a llamarlo.
    for (const s of ZONA.sectores) expect(formacionesPara(s, 3).every((f) => ENCUENTROS[f.encuentro].anomalias.length > 1), s.nombre).toBe(true);
    expect(callejon.formaciones.every((f) => ENCUENTROS[f.encuentro].anomalias.length === 2)).toBe(true);
    expect(CLAVES.find((c) => c.id === 'clave-no-mires')!.texto[0]).toContain('Dos sujetos');
  });

  it('el Archivero y el Sello se pueden seguir reuniendo, y las criaturas nuevas salen', () => {
    const salen = new Set(ZONA.sectores.flatMap((s) => s.formaciones).flatMap((f) => ENCUENTROS[f.encuentro].anomalias));
    expect(salen).toEqual(new Set(['archivero', 'sello-viviente', 'esqueleto-campanario', 'muerto-de-ayer']));
  });

  it('todos los combates que se repiten salen en alguna parte', () => {
    const enTabla = new Set(Object.values(TUMORES).flatMap((z) => z!.sectores).flatMap((s) => s.formaciones.map((f) => f.encuentro)));
    expect(enTabla).toEqual(new Set(Object.values(ENCUENTROS).filter((e) => !e.unico).map((e) => e.id)));
  });

  it('delante de la tienda, la posada y donde se despierta no se protege con un rectángulo: basta lo que hay al alcance', () => {
    for (const c of [TIENDA, POSADA, VUELTA_DERROTA]) expect(sectorDe(ZONA, c)).not.toBeNull();
  });
});
