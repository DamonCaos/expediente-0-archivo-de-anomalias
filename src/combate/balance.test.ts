/**
 * El balance de Brumalta, jugado por bots con azar fijo. No fija números
 * exactos: fija lo que tiene que sentirse al jugar. Si un cambio en
 * src/datos lo rompe, o el cambio está mal o hay que decidirlo aquí.
 */
import { describe, expect, it } from 'vitest';
import { ENCUENTROS } from '../datos/encuentros';
import { PROTOCOLOS } from '../datos/protocolos';
import {
  combatientesDesdePartida, enemigosEscalados, estadisticasDe, experienciaParaNivel, partidaNueva,
} from '../progreso/progreso';
import { azar, jugar, type Estilo } from './bots';
import { crearAnomalias } from './combatientes';
import { crearCombate } from './motor';

const VECES = 150;

/** `sabe`: ¿llegan con la regla leída, o tienen que descubrirla peleando? */
function medir(encuentro: string, nivel: number, estilo: Estilo, sabe = false) {
  const partida = partidaNueva();
  for (const p of partida.grupo) {
    p.nivel = nivel;
    p.experiencia = experienciaParaNivel(nivel);
    const s = estadisticasDe(p);
    Object.assign(p, { pv: s.pvMax, pm: s.pmMax, cordura: s.corduraMax });
  }
  const { anomalias, protocolo } = ENCUENTROS[encuentro];
  const m = { gana: 0, rondas: 0, pv: 0, cordura: 0, selladas: 0 };
  for (let i = 0; i < VECES; i++) {
    // Sin objetos: lo que se mide es cómo se pelea.
    const fin = jugar(crearCombate(
      combatientesDesdePartida(partida), enemigosEscalados(nivel, crearAnomalias(anomalias)), [], PROTOCOLOS[protocolo], sabe,
    ), estilo, azar(i * 7919 + 1));
    const parte = (de: 'pv' | 'cordura', max: 'pvMax' | 'corduraMax') =>
      fin.grupo.reduce((s, c) => s + c[de], 0) / fin.grupo.reduce((s, c) => s + c[max], 0);
    m.gana += Number(fin.resultado === 'victoria') / VECES;
    m.rondas += fin.ronda / VECES;
    m.pv += parte('pv', 'pvMax') / VECES;
    m.cordura += parte('cordura', 'corduraMax') / VECES;
    m.selladas += fin.enemigos.filter((e) => e.sellada).length / anomalias.length / VECES;
  }
  return m;
}

describe('balance de Brumalta', () => {
  it.each(['archivo-exterior', 'callejon-oeste'])('%s: recién llegados y con cabeza se gana, en 4-7 rondas', (id) => {
    for (const [estilo, sabe] of [['eliminar', false], ['eliminar', true], ['contener', false], ['contener', true]] as const) {
      const m = medir(id, 1, estilo, sabe);
      expect(m.gana).toBeGreaterThan(0.9);
      expect(m.rondas).toBeGreaterThan(3.5);
      expect(m.rondas).toBeLessThan(7.5);
      // Pero cuesta: no se sale entero.
      expect(m.pv).toBeLessThan(0.9);
    }
  });

  it.each(Object.keys(ENCUENTROS))('%s: ignorar la regla sale claramente peor', (id) => {
    const bruto = medir(id, 1, 'a-lo-bruto');
    const atento = medir(id, 1, 'eliminar', true);
    expect(atento.pv + atento.cordura + atento.gana).toBeGreaterThan(bruto.pv + bruto.cordura + bruto.gana + 0.4);
  });

  it('la calle sur pide volver con algún nivel', () => {
    expect(medir('calle-sur', 1, 'eliminar').gana).toBeLessThan(0.8);
    expect(medir('calle-sur', 3, 'eliminar').gana).toBeGreaterThan(0.95);
  });

  it('quien quiere contenerlo todo puede, y tarda más', () => {
    // Con la regla leída: los bots ya no la saben de antemano, y a nivel 3
    // descubrirla peleando deja alguna anomalía muerta por el camino.
    for (const id of Object.keys(ENCUENTROS)) {
      const contener = medir(id, 3, 'contener', true);
      expect(contener.selladas).toBeGreaterThan(0.85);
      expect(contener.rondas).toBeGreaterThan(medir(id, 3, 'eliminar').rondas);
    }
  });
});
