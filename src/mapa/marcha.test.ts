import { describe, expect, it } from 'vitest';
import { CUADRO_MAPA, RUMBOS, ZANCADA, fotogramaMapa } from '../arte/figuras';
import { QUIETO, Seguimiento, alPixel, marchar, type Marcha } from './marcha';

const VELOCIDAD = 78;
const HERCIOS = [30, 60, 75, 90, 120, 144];
/** Lo que dura cada fotograma en un segundo, con el temblor normal de un reloj de verdad. */
const reloj = (hz: number, temblor = 0): number[] =>
  Array.from({ length: hz }, (_, i) => (1000 / hz) * (1 + temblor * Math.sin(i * 12.9898)));
const fila = (m: Marcha): number => Math.floor(fotogramaMapa('left', m.andado) / RUMBOS.length) - CUADRO_MAPA.reposo;
const cambios = (n: number[]): number => n.filter((v, i) => i > 0 && v !== n[i - 1]).length;

describe('las piernas', () => {
  it('dan los mismos pasos por segundo a cualquier refresco, y con el reloj temblando', () => {
    for (const temblor of [0, 0.3]) {
      const veces = HERCIOS.map((hz) => {
        let m = QUIETO;
        return cambios(reloj(hz, temblor).map((ms) => fila(m = marchar(m, (VELOCIDAD * ms) / 1000, ms))));
      });
      for (const v of veces) expect(Math.abs(v - VELOCIDAD / ZANCADA), `${temblor}: ${veces}`).toBeLessThanOrEqual(1);
    }
  });

  it('pasan por todos los fotogramas, en orden', () => {
    let m = QUIETO;
    const vistas = reloj(120).map((ms) => fila(m = marchar(m, (VELOCIDAD * ms) / 1000, ms)));
    const orden = vistas.filter((v, i) => v !== vistas[i - 1]);
    orden.forEach((v, i) => expect(v).toBe(i % CUADRO_MAPA.pasos));
  });

  it('un fotograma sin avanzar no las para: con la física a 60 en una pantalla de 120 pasa en la mitad', () => {
    let m = QUIETO;
    const vistas = reloj(120).map((ms, i) => fila(m = marchar(m, i % 2 ? 0 : VELOCIDAD / 60, ms)));
    expect(Math.abs(cambios(vistas) - VELOCIDAD / ZANCADA)).toBeLessThanOrEqual(1);
  });

  it('al pararse o empujar una pared juntan los pies enseguida, y al volver a andar empiezan por el suyo', () => {
    for (const hz of HERCIOS) {
      const ms = 1000 / hz;
      let m = marchar(QUIETO, VELOCIDAD / hz, ms, 16);
      expect(m.andado).toBeCloseTo(16 + VELOCIDAD / hz);
      let tarda = 0;
      while (m.andado > 0) { m = marchar(m, 0, ms); tarda += ms; }
      expect(tarda, `${hz}`).toBeLessThan(100);
      expect(marchar(m, VELOCIDAD / hz, ms, 16).andado).toBeCloseTo(16 + VELOCIDAD / hz);
    }
  });
});

describe('la cámara', () => {
  /** Dónde se ve al líder respecto al centro de la pantalla, en píxeles de pantalla. */
  const enPantalla = (hz: number, aumento: number, [vx, vy]: [number, number], temblor = 0) => {
    const lider = { x: 100.3, y: 50.7 };
    const camara = new Seguimiento(lider);
    return [...reloj(hz, temblor), ...reloj(hz, temblor)].map((ms) => {
      lider.x += (vx * ms) / 1000;
      lider.y += (vy * ms) / 1000;
      const c = camara.seguir(lider, ms, aumento);
      return { x: (alPixel(lider.x, aumento) - c.x) * aumento, y: (alPixel(lider.y, aumento) - c.y) * aumento, c };
    });
  };

  it('a paso constante el líder no vibra: se queda en su píxel', () => {
    const d = VELOCIDAD * Math.SQRT1_2;
    for (const hz of HERCIOS) for (const aumento of [1, 2]) for (const v of [[VELOCIDAD, 0], [0, -VELOCIDAD], [-d, d]] as [number, number][]) {
      const lanzado = enPantalla(hz, aumento, v).slice(hz);
      for (const eje of ['x', 'y'] as const) {
        expect(cambios(lanzado.map((p) => Math.round(p[eje]))), `${hz} Hz ×${aumento} ${v} ${eje}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('ni con el reloj temblando', () => {
    for (const hz of [60, 90, 120]) {
      const x = enPantalla(hz, 2, [VELOCIDAD, 0], 0.3).slice(hz).map((p) => Math.round(p.x));
      expect(Math.max(...x) - Math.min(...x), `${hz}`).toBeLessThanOrEqual(1);
    }
  });

  it('el centro cae siempre en un píxel de la pantalla', () => {
    for (const aumento of [1, 2]) for (const { c } of enPantalla(90, aumento, [VELOCIDAD, 31])) {
      expect(c.x * aumento).toBeCloseTo(Math.round(c.x * aumento), 9);
      expect(c.y * aumento).toBeCloseTo(Math.round(c.y * aumento), 9);
    }
  });

  it('se queda atrás lo mismo a cualquier refresco, y al parar alcanza al líder', () => {
    const atras = HERCIOS.map((hz) => enPantalla(hz, 1, [VELOCIDAD, 0]).slice(-1)[0].x);
    expect(Math.max(...atras) - Math.min(...atras), `${atras}`).toBeLessThanOrEqual(2);
    const lider = { x: 0, y: 0 };
    const camara = new Seguimiento(lider);
    for (let i = 0; i < 60; i++) { lider.x += 1.3; camara.seguir(lider, 1000 / 60, 2); }
    let c = lider;
    for (let i = 0; i < 90; i++) c = camara.seguir(lider, 1000 / 60, 2);
    expect(Math.abs(c.x - lider.x)).toBeLessThanOrEqual(0.5);
  });

  it('centrar no deja retraso', () => {
    const camara = new Seguimiento({ x: 0, y: 0 });
    camara.seguir({ x: 40, y: 9 }, 16, 1);
    camara.centrar({ x: 40, y: 9 });
    expect(camara.seguir({ x: 40, y: 9 }, 16, 1)).toEqual({ x: 40, y: 9 });
  });
});
