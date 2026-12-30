import { describe, expect, it } from 'vitest';
import {
  ANCHO_TEXTO_ESTADO, BOTON_ATRAS, CAJA_MENU, CELDA_ALTO, CELDA_ANCHO, anchoEstimado, lineasEstado,
  MAX_ANOMALIAS, menuCabeEnCaja, posicionesAnomalias, posicionCeldaMenu, tiempoLecturaMensaje,
} from './interfaz';
import { grupoInicial } from './combatientes';

describe('interfaz de combate en móvil (playtest 2026-12-30)', () => {
  it('las celdas del menú son grandes para el dedo y caben en la caja', () => {
    // Antes las filas medían 13 px de alto; ahora la celda es casi el doble.
    expect(CELDA_ALTO).toBeGreaterThanOrEqual(24);
    expect(CELDA_ANCHO).toBeGreaterThanOrEqual(120);
    // Menú principal completo: 5 opciones + Contener = 6, en 2×3.
    expect(menuCabeEnCaja(6)).toBe(true);
    expect(menuCabeEnCaja(4)).toBe(true);
    // Las celdas vecinas no se solapan: hay separación entre columnas y filas.
    const a = posicionCeldaMenu(0);
    const b = posicionCeldaMenu(1);
    const c = posicionCeldaMenu(2);
    expect(b.x).toBeGreaterThan(a.x + CELDA_ANCHO);
    expect(c.y).toBeGreaterThan(a.y + CELDA_ALTO);
  });

  it('el botón de corregir se toca bien y no pisa el menú', () => {
    expect(BOTON_ATRAS.tactilAlto).toBeGreaterThanOrEqual(CELDA_ALTO);
    expect(BOTON_ATRAS.tactilY + BOTON_ATRAS.tactilAlto).toBeLessThan(posicionCeldaMenu(0).y);
    expect(BOTON_ATRAS.x + BOTON_ATRAS.ancho).toBeLessThan(CAJA_MENU.x + CAJA_MENU.ancho);
  });

  it('hasta cuatro anomalías caben en el campo y en el menú de objetivos', () => {
    expect(menuCabeEnCaja(MAX_ANOMALIAS + 1)).toBe(true); // con «Volver»
    for (let n = 1; n <= MAX_ANOMALIAS; n++) {
      const puestos = posicionesAnomalias(n);
      expect(puestos).toHaveLength(n);
      puestos.forEach((p, i) => {
        expect(p.x).toBeGreaterThanOrEqual(50);
        expect(p.x).toBeLessThanOrEqual(280); // el grupo empieza en 350
        // Dos nombres de 19 letras a la misma altura no se pisan.
        for (const q of puestos.slice(i + 1)) {
          if (Math.abs(p.y - q.y) < 12) expect(Math.abs(p.x - q.x)).toBeGreaterThan(anchoEstimado('Archivero ahogado A', 9));
        }
      });
    }
  });

  it('PV, PM y cordura caben en la caja de estado sin cortarse', () => {
    for (const p of grupoInicial()) {
      for (const linea of lineasEstado(p)) {
        expect(anchoEstimado(linea, 10)).toBeLessThanOrEqual(ANCHO_TEXTO_ESTADO);
      }
      // Incluso en locura y con valores de tres cifras la línea cabe.
      const peor = { ...p, pv: 999, pvMax: 999, pm: 999, pmMax: 999, cordura: 999, corduraMax: 999, locura: true };
      for (const linea of lineasEstado(peor)) {
        expect(anchoEstimado(linea, 10)).toBeLessThanOrEqual(ANCHO_TEXTO_ESTADO);
      }
      // La cordura aparece siempre, con su etiqueta.
      expect(lineasEstado(p)[1]).toContain(`COR ${p.cordura}/${p.corduraMax}`);
    }
  });

  it('los mensajes dan tiempo de sobra para leerlos', () => {
    expect(tiempoLecturaMensaje('Fluxor ataca.')).toBeGreaterThanOrEqual(2400);
    const largo = '¡Fluxor repite otra vez! Las anomalías se enfurecen (+2 fuerza) y su cordura tiembla.';
    expect(tiempoLecturaMensaje(largo)).toBeGreaterThan(4000);
    expect(tiempoLecturaMensaje('x'.repeat(500))).toBeLessThanOrEqual(6000);
  });
});
