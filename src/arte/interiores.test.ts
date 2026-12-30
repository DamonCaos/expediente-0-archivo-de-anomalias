import { describe, expect, it } from 'vitest';
import { MAPAS } from '../datos/mapas';
import { LETRAS_INTERIOR } from './interiores';

describe('interiores', () => {
  it('cada letra de los mapas de interior tiene quien la pinte', () => {
    for (const { id, ambiente, filas } of Object.values(MAPAS)) {
      if (ambiente === 'noche') continue;
      for (const l of new Set(filas.join(''))) expect(LETRAS_INTERIOR, `«${l}» en ${id}`).toContain(l);
    }
  });
});
