import { describe, expect, it } from 'vitest';
import { porPulsacion } from './teclado';

describe('una pulsación, una acción', () => {
  it('el mismo evento repasado por Phaser no cuenta dos veces', () => {
    let veces = 0;
    const alPulsar = porPulsacion(() => { veces += 1; });
    const evento = { repeat: false };
    alPulsar(evento);
    alPulsar(evento);
    expect(veces).toBe(1);
    alPulsar({ repeat: false });
    expect(veces).toBe(2);
  });

  it('mantener la tecla no repite la acción', () => {
    let veces = 0;
    const alPulsar = porPulsacion(() => { veces += 1; });
    alPulsar({ repeat: false });
    for (let i = 0; i < 20; i++) alPulsar({ repeat: true });
    expect(veces).toBe(1);
  });
});
