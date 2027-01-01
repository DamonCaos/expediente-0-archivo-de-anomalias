/** El precio del permiso premium: entero, empezando en 38, y que quepa. */
import { describe, expect, it } from 'vitest';
import { PRECIO_PREMIUM } from '../datos/guion-clasificadora';
import { DURA_CIFRAS, PAUSA_CIFRAS, cifrasEn } from './cifras';
import { MARGEN_DIALOGO, cajaDialogo, caracteresQueCaben, partirEnLineas } from './paneles';
import { vistaDe } from './vista';

describe('el precio premium', () => {
  it('es texto, agrupado de tres en tres, y no pierde ni una cifra', () => {
    expect(PRECIO_PREMIUM).toBe('38 148 264 294 719 471 947 294 666 281 937 253 726 382 462 648 264 628 476 615 552 939 293 626 392 836 263 monedas');
    expect(PRECIO_PREMIUM).toMatch(/^\d{2}( \d{3})+ monedas$/);
    expect(cifrasEn(PRECIO_PREMIUM, 1e9)).toEqual({ texto: PRECIO_PREMIUM, entero: true });
    // Como número, no llegaría entero.
    const pegado = PRECIO_PREMIUM.replace(/\D/g, '');
    expect(BigInt(Math.round(Number(pegado))).toString()).not.toBe(pegado);
  });

  it('empieza en 38, se para un momento y luego llega todo lo demás, siempre por el final', () => {
    expect(cifrasEn(PRECIO_PREMIUM, 0)).toEqual({ texto: '38', entero: false });
    expect(cifrasEn(PRECIO_PREMIUM, PAUSA_CIFRAS - 1).texto).toBe('38');
    let antes = '';
    for (let ms = 0; ms <= PAUSA_CIFRAS + DURA_CIFRAS; ms += 16) {
      const { texto } = cifrasEn(PRECIO_PREMIUM, ms);
      expect(texto.startsWith(antes)).toBe(true);
      antes = texto;
    }
    expect(cifrasEn(PRECIO_PREMIUM, PAUSA_CIFRAS + DURA_CIFRAS).entero).toBe(true);
  });

  it('entero cabe en la caja de diálogo, sin mover nada de sitio', () => {
    const lineas = partirEnLineas(PRECIO_PREMIUM, caracteresQueCaben(cajaDialogo(vistaDe(0, 0)).ancho - MARGEN_DIALOGO, 11) - 1);
    expect(lineas.length).toBeLessThanOrEqual(2);
  });
});
