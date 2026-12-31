import { describe, expect, it } from 'vitest';
import { direccion8De, direccionDe, type Direccion8 } from './direccion';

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

describe('con ocho dibujos', () => {
  const PASOS: [number, number, Direccion8][] = [
    [1, 0, 'right'], [1, 1, 'down-right'], [0, 1, 'down'], [-1, 1, 'down-left'],
    [-1, 0, 'left'], [-1, -1, 'up-left'], [0, -1, 'up'], [1, -1, 'up-right'],
  ];

  it('las ocho salen, vengan de donde vengan, y parado conserva la que llevaba', () => {
    for (const [dx, dy, espera] of PASOS) for (const [, , previa] of PASOS) {
      expect(direccion8De(dx, dy, previa), `${previa} → ${espera}`).toBe(espera);
      expect(direccion8De(0, 0, previa)).toBe(previa);
    }
  });

  it('en la raya entre dos no parpadea, y pasada la raya cambia', () => {
    const a = (grados: number) => [Math.cos(grados * Math.PI / 180), Math.sin(grados * Math.PI / 180)] as const;
    let d: Direccion8 = 'right';
    for (let i = 0; i < 20; i++) {
      d = direccion8De(...a(22.5 + (i % 2 ? 4 : -4)), d);
      expect(d).toBe('right');
    }
    expect(direccion8De(...a(35), d)).toBe('down-right');
    // Con el joystick apenas torcido, sigue mirando de frente.
    expect(direccion8De(...a(92), 'up')).toBe('down');
  });
});
