import { describe, expect, it } from 'vitest';
import {
  ANOMALIA, CLAVE_PROTOCOLO, INICIO, MAPA_BRUMALTA, NPCS, POSADA, RADIO_INTERACCION, TAM_TILE,
  TIENDA, VUELTA_COMBATE, VUELTA_DERROTA, esSolido,
} from './brumalta';

describe('datos de Brumalta', () => {
  it('el mapa es rectangular y el inicio es caminable', () => {
    const ancho = MAPA_BRUMALTA[0].length;
    expect(MAPA_BRUMALTA.every((f) => f.length === ancho)).toBe(true);
    expect(esSolido(INICIO.tileX, INICIO.tileY)).toBe(false);
  });

  it('los NPCs y la clave están en tiles caminables', () => {
    for (const npc of NPCS) expect(esSolido(npc.tileX, npc.tileY)).toBe(false);
    expect(esSolido(CLAVE_PROTOCOLO.tileX, CLAVE_PROTOCOLO.tileY)).toBe(false);
    expect(NPCS).toHaveLength(3);
    expect(CLAVE_PROTOCOLO.texto.join(' ')).toContain('NUNCA REPITAS');
  });

  it('se reaparece en suelo libre y lejos de todo: una pulsación de más no hace nada', () => {
    const conAccion = [...NPCS, CLAVE_PROTOCOLO, TIENDA, POSADA, ANOMALIA];
    for (const punto of [INICIO, VUELTA_COMBATE, VUELTA_DERROTA]) {
      expect(esSolido(punto.tileX, punto.tileY)).toBe(false);
      for (const otro of conAccion) {
        const d = Math.hypot(punto.tileX - otro.tileX, punto.tileY - otro.tileY) * TAM_TILE;
        expect(d).toBeGreaterThan(RADIO_INTERACCION);
      }
    }
  });

  it('fuera del mapa es sólido', () => {
    expect(esSolido(-1, 0)).toBe(true);
    expect(esSolido(0, 999)).toBe(true);
  });
});
