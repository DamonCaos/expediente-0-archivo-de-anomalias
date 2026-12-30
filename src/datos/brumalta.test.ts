import { describe, expect, it } from 'vitest';
import {
  ANOMALIAS, CLAVES, INICIO, MAPA_BRUMALTA, NPCS, POSADA, RADIO_INTERACCION, TAM_TILE,
  TIENDA, VUELTA_DERROTA, esSolido,
} from './brumalta';
import { ENCUENTROS } from './encuentros';
import { PROTOCOLOS } from './protocolos';

describe('datos de Brumalta', () => {
  it('el mapa es rectangular y el inicio es caminable', () => {
    const ancho = MAPA_BRUMALTA[0].length;
    expect(MAPA_BRUMALTA.every((f) => f.length === ancho)).toBe(true);
    expect(esSolido(INICIO.tileX, INICIO.tileY)).toBe(false);
  });

  it('a todo se llega andando desde el inicio', () => {
    const vistos = new Set([`${INICIO.tileX},${INICIO.tileY}`]);
    const cola = [[INICIO.tileX, INICIO.tileY]];
    for (const [x, y] of cola) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const clave = `${x + dx},${y + dy}`;
        if (vistos.has(clave) || esSolido(x + dx, y + dy)) continue;
        vistos.add(clave);
        cola.push([x + dx, y + dy]);
      }
    }
    for (const c of [...NPCS, ...CLAVES, ...ANOMALIAS, ...ANOMALIAS.map((a) => a.vuelta), TIENDA, POSADA, VUELTA_DERROTA]) {
      expect(vistos, `${c.tileX},${c.tileY}`).toContain(`${c.tileX},${c.tileY}`);
    }
  });

  it('cada anomalía del pueblo tiene su combate, y cada Protocolo su nota', () => {
    for (const a of ANOMALIAS) expect(ENCUENTROS).toHaveProperty(a.encuentro);
    const reglas = ANOMALIAS.map((a) => PROTOCOLOS[ENCUENTROS[a.encuentro].protocolo]);
    for (const regla of reglas) {
      const nota = CLAVES.find((c) => c.id === regla.claveId);
      expect(nota?.texto.join(' ').toLowerCase(), regla.nombre).toContain(regla.nombre.toLowerCase());
    }
  });

  it('se reaparece en suelo libre y lejos de todo: una pulsación de más no hace nada', () => {
    const conAccion = [...NPCS, ...CLAVES, TIENDA, POSADA, ...ANOMALIAS];
    for (const punto of [INICIO, VUELTA_DERROTA, ...ANOMALIAS.map((a) => a.vuelta)]) {
      expect(esSolido(punto.tileX, punto.tileY)).toBe(false);
      for (const otro of conAccion) {
        const d = Math.hypot(punto.tileX - otro.tileX, punto.tileY - otro.tileY) * TAM_TILE;
        expect(d).toBeGreaterThan(RADIO_INTERACCION);
      }
    }
  });

  it('las rondas de los vecinos son un bucle en línea recta y por suelo libre', () => {
    for (const { id, ronda, tileX, tileY } of NPCS) {
      expect(ronda[0], id).toEqual({ tileX, tileY });
      ronda.forEach((a, i) => {
        const b = ronda[(i + 1) % ronda.length];
        const [dx, dy] = [b.tileX - a.tileX, b.tileY - a.tileY];
        expect(dx === 0 || dy === 0, id).toBe(true);
        const pasos = Math.abs(dx + dy);
        for (let n = 0; n <= pasos; n++) {
          expect(esSolido(a.tileX + Math.sign(dx) * n, a.tileY + Math.sign(dy) * n), `${id} ${n}`).toBe(false);
        }
      });
    }
  });

  it('fuera del mapa es sólido', () => {
    expect(esSolido(-1, 0)).toBe(true);
    expect(esSolido(0, 999)).toBe(true);
  });
});
