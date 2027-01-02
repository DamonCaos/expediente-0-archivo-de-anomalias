/** El reloj de la segunda zona. Que cuadre y llegue al final; cuánto dura de verdad solo lo dice jugarla. */
import { describe, expect, it } from 'vitest';
import { RITMOS, medir, type Ruta } from './tiempos';

const suma = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

describe('los tiempos de La Clasificadora, en papel', () => {
  const de = Object.fromEntries((['directa', 'con-fallos', 'con-desvios'] as Ruta[]).map((r) => [r, medir(r, RITMOS.normal, 7920)])) as Record<Ruta, ReturnType<typeof medir>>;

  it('las tres rutas llegan al parte del asiento, y cada segundo está en una parte y en una etapa', () => {
    for (const [ruta, t] of Object.entries(de)) {
      expect([t.partida.fase, t.partida.desenlace, t.derrotas], ruta).toEqual(['cerrada', 'contencion', 0]);
      expect(suma(t.partes), ruta).toBeCloseTo(t.total, 6);
      expect(suma(t.etapas), ruta).toBeCloseTo(t.total, 6);
    }
  });

  it('solo se repite si se falla, y solo quien se desvía llega a firmar por la familia', () => {
    expect(de.directa.partes.repeticiones).toBe(0);
    expect(de['con-desvios'].partes.repeticiones).toBe(0);
    expect(de['con-fallos'].partes.repeticiones).toBeGreaterThan(60);
    expect(Object.entries(de).filter(([, t]) => t.partida.marcas.includes('ibarra-quedarse')).map(([r]) => r)).toEqual(['con-desvios']);
  });

  it('la misma semilla da lo mismo, y leer más despacio solo alarga lo que se lee y se decide', () => {
    expect(medir('directa', RITMOS.normal, 7920)).toEqual(de.directa);
    const lento = medir('directa', RITMOS.tranquilo, 7920);
    expect([lento.combates, lento.rondas, lento.casillas, lento.letras]).toEqual([de.directa.combates, de.directa.rondas, de.directa.casillas, de.directa.letras]);
    expect(lento.total).toBeGreaterThan(de.directa.total);
  });
});
