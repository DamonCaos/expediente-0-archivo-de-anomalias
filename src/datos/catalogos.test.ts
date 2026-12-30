import { describe, expect, it } from 'vitest';
import { DIBUJOS_ANOMALIA } from '../arte/anomalias';
import { MAX_ANOMALIAS } from '../combate/interfaz';
import { ACCIONES } from './acciones';
import { ESPECIES } from './anomalias';
import { ANOMALIA } from './brumalta';
import { ENCUENTROS } from './encuentros';
import { PERSONAJES } from './personajes';
import { PROTOCOLOS } from './protocolos';

/** Un nombre mal escrito en los datos tiene que fallar aquí, no jugando. */
describe('los catálogos de combate encajan entre sí', () => {
  it('personajes y anomalías solo usan acciones que existen', () => {
    for (const p of PERSONAJES) for (const clave of p.acciones) expect(ACCIONES, p.id).toHaveProperty(clave);
    for (const e of Object.values(ESPECIES)) {
      for (const c of e.conducta) expect(ACCIONES, e.id).toHaveProperty(c.clave);
      expect(e.conducta.reduce((s, c) => s + c.probabilidad, 0)).toBeLessThanOrEqual(1);
    }
  });

  it('cada anomalía tiene su dibujo', () => {
    for (const e of Object.values(ESPECIES)) expect(DIBUJOS_ANOMALIA, e.id).toHaveProperty(e.dibujo);
  });

  it('los encuentros llevan anomalías y Protocolo que existen, y caben en pantalla', () => {
    for (const e of Object.values(ENCUENTROS)) {
      for (const id of e.anomalias) expect(ESPECIES, e.id).toHaveProperty(id);
      expect(PROTOCOLOS, e.id).toHaveProperty(e.protocolo);
      expect(e.anomalias.length).toBeGreaterThan(0);
      expect(e.anomalias.length).toBeLessThanOrEqual(MAX_ANOMALIAS);
    }
    expect(ENCUENTROS).toHaveProperty(ANOMALIA.encuentro);
  });
});
