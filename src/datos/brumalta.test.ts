import { describe, expect, it } from 'vitest';
import { CLAVE_PROTOCOLO, INICIO, MAPA_BRUMALTA, NPCS, esSolido } from './brumalta';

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

  it('fuera del mapa es sólido', () => {
    expect(esSolido(-1, 0)).toBe(true);
    expect(esSolido(0, 999)).toBe(true);
  });
});
