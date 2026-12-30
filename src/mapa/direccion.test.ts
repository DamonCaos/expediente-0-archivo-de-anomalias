import { describe, expect, it } from 'vitest';
import { direccionDe } from './direccion';

describe('hacia dónde mira quien camina', () => {
  it('las cuatro direcciones, y parado conserva la que llevaba', () => {
    expect(direccionDe(1, 0, 'down')).toBe('right');
    expect(direccionDe(-1, 0, 'down')).toBe('left');
    expect(direccionDe(0, -1, 'down')).toBe('up');
    expect(direccionDe(0, 1, 'up')).toBe('down');
    expect(direccionDe(0, 0, 'left')).toBe('left');
  });

  it('en diagonal no parpadea entre dos lados', () => {
    let d = direccionDe(1, 0, 'down');
    for (let i = 0; i < 20; i++) {
      d = direccionDe(0.7 + (i % 2 ? 0.02 : -0.02), 0.7, d);
      expect(d).toBe('right');
    }
  });

  it('una diagonal muy tumbada gana a la dirección anterior', () => {
    expect(direccionDe(1, 0.2, 'down')).toBe('right');
    expect(direccionDe(0.2, -1, 'right')).toBe('up');
    // Y la contraria nunca se conserva.
    expect(direccionDe(-1, -1, 'right')).toBe('left');
  });
});
