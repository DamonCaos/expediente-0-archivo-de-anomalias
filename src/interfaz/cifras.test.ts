/** El precio del permiso premium: sus dos líneas exactas, a qué ritmo llegan y que quepan. */
import { describe, expect, it } from 'vitest';
import { MEGAFONIA_LLEGADA, PRECIO_PREMIUM } from '../datos/guion-clasificadora';
import { cifrasEn, cifrasQuietas } from './cifras';
import { MARGEN_DIALOGO, cajaDialogo, caracteresQueCaben, conCorte, lineasDialogo } from './paneles';
import { vistaDe } from './vista';

/** Lo aprobado, a mano: nada de esto sale de las constantes del código. */
const ENTERO = `38 148 264 294 719 471 947 294 666 281 937 253 726 382
462 648 264 628 476 615 552 939 293 626 392 836 263 monedas.`;
const pagina = MEGAFONIA_LLEGADA.find((f) => f.cifras)!;
const a = (ms: number) => cifrasEn(pagina.texto, pagina.cifras!, ms);
const PANTALLAS = [vistaDe(390, 844), vistaDe(844, 390), vistaDe(0, 0)];

describe('el precio premium', () => {
  it('son 80 cifras en una sola cadena, y de ahí salen las dos líneas exactas, con su punto', () => {
    expect(PRECIO_PREMIUM).toBe('38148264294719471947294666281937253726382462648264628476615552939293626392836263');
    expect(PRECIO_PREMIUM).toMatch(/^\d{80}$/);
    expect(pagina.texto).toBe(PRECIO_PREMIUM);
    expect(a(2000)).toEqual({ texto: ENTERO, entero: true });
    expect(a(Infinity)).toEqual({ texto: ENTERO, entero: true });
    expect(ENTERO.replace(/\D/g, '')).toBe(PRECIO_PREMIUM);
    // Como número, no llegaría entero.
    expect(BigInt(Math.round(Number(PRECIO_PREMIUM))).toString()).not.toBe(PRECIO_PREMIUM);
  });

  it('38 durante medio segundo, y los 26 tríos en el segundo y medio siguiente', () => {
    for (const ms of [0, 16, 250, 499, 500]) expect(a(ms), String(ms)).toEqual({ texto: '38', entero: false });
    // A mitad de la lluvia, la mitad de los tríos.
    expect(a(1250).texto).toBe('38 148 264 294 719 471 947 294 666 281 937 253 726 382');
    expect(a(1400).texto).toBe('38 148 264 294 719 471 947 294 666 281 937 253 726 382\n462 648');
    expect(a(1999)).toEqual({ texto: ENTERO.replace(' 263 monedas.', ''), entero: false });
    expect(a(2000).entero).toBe(true);
  });

  it('crece siempre por el final, trío a trío, sin mover nada de línea; «monedas.» solo con la cifra entera', () => {
    let antes = '';
    const vistos = new Set<string>();
    for (let ms = 0; ms <= 2000; ms += 5) {
      const { texto, entero } = a(ms);
      expect(texto.startsWith(antes)).toBe(true);
      expect(texto.includes('monedas')).toBe(entero);
      expect(texto.replace(/\D/g, '').length % 3).toBe(2);
      vistos.add(antes = texto);
    }
    expect(vistos.size).toBe(27);
  });

  it('quien iba a completarlo y llegó tarde por los pelos no se lo salta', () => {
    for (const ms of [0, 1999, 2000, 2050, 2250]) expect(cifrasQuietas(ms), String(ms)).toBe(false);
    for (const ms of [2400, Infinity]) expect(cifrasQuietas(ms), String(ms)).toBe(true);
  });

  it('cada línea cabe sin partirse en vertical y en apaisado', () => {
    for (const vista of PANTALLAS) {
      const caben = caracteresQueCaben(cajaDialogo(vista).ancho - MARGEN_DIALOGO, 11) - 1;
      for (const linea of ENTERO.split('\n')) expect(linea.length).toBeLessThanOrEqual(caben);
      expect(lineasDialogo(ENTERO, vista)).toBe(2);
    }
  });

  it('la oferta no deja «de…» solo en la última línea, y se sigue leyendo igual', () => {
    const oferta = MEGAFONIA_LLEGADA.find((f) => f.corte)!;
    expect(oferta.texto).toBe('También pueden pagar el permiso premium por el módico precio de…');
    const [vertical, apaisado] = PANTALLAS.map((v) => conCorte(oferta.texto, oferta.corte!, v));
    expect(vertical).toBe('También pueden pagar el permiso premium\npor el módico precio de…');
    expect(apaisado).toBe(oferta.texto);
    expect(vertical.replace('\n', ' ')).toBe(oferta.texto);
  });
});
