import { describe, expect, it } from 'vitest';
import { vistaDe } from '../interfaz/vista';
import {
  ANCHO_TEXTO_ESTADO, MAX_ANOMALIAS, anchoEstimado, celdasMenu, geometriaCombate, lineasEstado,
  detalleAnomalia, etiquetasEstado, paginarMensajes, puestosCombate, tiempoLecturaMensaje,
} from './interfaz';
import { caracteresQueCaben, partirEnLineas } from '../interfaz/paneles';
import { PROTOCOLOS } from '../datos/protocolos';
import { crearAnomalias, grupoInicial } from './combatientes';

/** Lienzos de pantallas de verdad: lo mínimo, móviles apaisados, tableta y móvil de pie. */
const LIENZOS: [string, number, number][] = [
  ['16:9', 480, 270], ['móvil', 584, 270], ['móvil con barras', 760, 270], ['tableta', 480, 360], ['de pie', 480, 980],
];
const PANTALLAS = LIENZOS.map(([nombre, ancho, alto]) => ({ nombre, vista: vistaDe(ancho, alto) }));

describe('interfaz de combate en cualquier pantalla', () => {
  it.each(PANTALLAS)('$nombre: el panel va de lado a lado y pegado abajo', ({ vista }) => {
    const g = geometriaCombate(vista);
    expect(g.menu.x).toBe(vista.izq + 4);
    expect(g.menu.x + g.menu.ancho).toBeLessThan(g.estado.x);
    expect(g.estado.x + g.estado.ancho).toBe(vista.der - 4);
    expect(g.panelY + g.panelAlto).toBe(vista.aba - 2);
  });

  it.each(PANTALLAS)('$nombre: las celdas son grandes para el dedo, no se pisan y caben', ({ vista }) => {
    const g = geometriaCombate(vista);
    // Dos columnas para listas (hasta 6) y tres para el menú principal (hasta 7).
    for (const [total, columnas] of [[2, 2], [4, 2], [6, 2], [6, 3], [7, 3]]) {
      const celdas = celdasMenu(g, total, columnas);
      celdas.forEach((c, i) => {
        expect(c.alto).toBeGreaterThanOrEqual(25); // antes, 13
        expect(c.ancho).toBeGreaterThanOrEqual(columnas === 2 ? 120 : 85);
        expect(c.x + c.ancho).toBeLessThanOrEqual(g.menu.x + g.menu.ancho - 4);
        expect(c.y + c.alto).toBeLessThanOrEqual(g.panelY + g.panelAlto);
        for (const otra of celdas.slice(i + 1)) {
          expect(c.x + c.ancho < otra.x || c.y + c.alto < otra.y || otra.x + otra.ancho < c.x).toBe(true);
        }
      });
    }
  });

  it.each(PANTALLAS)('$nombre: el botón de corregir se toca bien y no pisa el menú', ({ vista }) => {
    const g = geometriaCombate(vista);
    expect(g.atras.tactilAlto).toBeGreaterThanOrEqual(25);
    expect(g.atras.tactilY + g.atras.tactilAlto).toBeLessThan(celdasMenu(g, 6)[0].y);
    expect(g.atras.x + g.atras.ancho).toBeLessThan(g.menu.x + g.menu.ancho);
  });

  it.each(PANTALLAS)('$nombre: hasta cuatro anomalías y el grupo caben sin pisarse los nombres', ({ vista }) => {
    const g = geometriaCombate(vista);
    for (let n = 1; n <= MAX_ANOMALIAS; n++) {
      const { anomalias, grupo, escala } = puestosCombate(g, n);
      expect(anomalias).toHaveLength(n);
      for (const p of [...anomalias, ...grupo]) {
        expect(p.y - 38 * escala).toBeGreaterThanOrEqual(g.campo.arr - 8);
        expect(p.y + 50 * escala).toBeLessThanOrEqual(g.campo.aba + (p === grupo[2] ? 18 : 0));
        expect(p.x).toBeGreaterThan(vista.izq + 40);
        expect(p.x).toBeLessThan(vista.der - 40);
      }
      anomalias.forEach((p, i) => {
        for (const q of anomalias.slice(i + 1)) {
          if (Math.abs(p.y - q.y) < 12) {
            expect(Math.abs(p.x - q.x)).toBeGreaterThan(anchoEstimado('Archivero ahogado A', 9) * escala);
          }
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

  it('al elegir objetivo se lee vida, punto débil y si está agotada, sin cortarse (22 letras)', () => {
    const [archivero] = crearAnomalias(['archivero']);
    expect(detalleAnomalia(archivero)).toBe('PV 125/125');
    expect(detalleAnomalia(archivero, 1)).toBe('PV 125/125');
    expect(detalleAnomalia(archivero, 1.5)).toBe('PV 125/125 · ×1,5');
    expect(detalleAnomalia({ ...archivero, pv: 20 })).toBe('PV 20/125 · agotada');
    for (const c of [{ ...archivero, pv: 20 }, { ...archivero, pv: 100, pvMax: 332 }]) {
      expect(detalleAnomalia(c, 0.5)).toContain('×0,5');
      expect(detalleAnomalia(c, 0.5).length).toBeLessThanOrEqual(22);
    }
  });

  it('cada estado tiene su etiqueta', () => {
    const [archivero] = crearAnomalias(['archivero']);
    expect(etiquetasEstado(archivero)).toEqual([]);
    expect(etiquetasEstado({ ...archivero, estados: { mudez: 1, ceguera: 2 } }).map((e) => e.sigla)).toEqual(['CEG', 'MUD']);
  });

  it('los mensajes dan tiempo de sobra para leerlos', () => {
    expect(tiempoLecturaMensaje('Fluxor ataca.')).toBeGreaterThanOrEqual(2400);
    const largo = '¡Fluxor repite otra vez! Las anomalías se enfurecen (+2 fuerza) y su cordura tiembla.';
    expect(tiempoLecturaMensaje(largo)).toBeGreaterThan(4000);
    expect(tiempoLecturaMensaje('x'.repeat(500))).toBeLessThanOrEqual(6000);
  });
});

describe('mensajes de combate', () => {
  const lineas = (caja: string) => caja.split('\n')
    .flatMap((m) => partirEnLineas(m, caracteresQueCaben(262, 12))).length;

  it('lo que pasa en una orden va junto, y ninguna caja se desborda', () => {
    const golpe = ['Fluxor ataca a Archivero ahogado A.', 'Archivero ahogado A recibe 17 de daño.'];
    expect(paginarMensajes(golpe)).toEqual([golpe.join('\n')]);
    const largos = Object.values(PROTOCOLOS)
      .map((p) => [...golpe, `Protocolo descubierto: «${p.nombre}». ${p.consejo}`, p.textoCastigo('Fluxor')]);
    for (const mensajes of [...largos, Array(9).fill('Crawly recibe 12 de daño.')]) {
      const cajas = paginarMensajes(mensajes);
      for (const caja of cajas) expect(lineas(caja)).toBeLessThanOrEqual(4);
      // Y no se pierde ni una palabra.
      expect(cajas.join(' ').split(/\s+/)).toEqual(mensajes.join(' ').split(/\s+/));
    }
    expect(paginarMensajes([])).toEqual([]);
  });

  it('Contener ocupa él solo la última fila del menú principal', () => {
    const g = geometriaCombate(vistaDe(480, 270));
    const celdas = celdasMenu(g, 7, 3, true);
    expect(celdas[6].ancho).toBe(g.menu.ancho - 12);
    expect(celdas[6].y).toBeGreaterThan(celdas[5].y);
  });
});
