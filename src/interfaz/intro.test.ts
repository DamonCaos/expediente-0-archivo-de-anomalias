/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { CONVERSACION_TREN } from '../datos/guion';
import { INTRO } from '../datos/guion-intro';
import {
  ANCHO_PLANO, DURACION, IDS_PLANOS, IMAGENES_INTRO, TEXTOS, afectados, cuerpoBase, cuerpoPegado, encuadrar, enPantalla, renglones, textosEn, verEn,
} from './intro';
import { ALTO_LIENZO, ANCHO_LIENZO, vistaDe } from './vista';

const VENTANAS: [number, number][] = [[844, 390], [844, 300], [740, 360], [667, 375], [1024, 768], [1920, 1080], [2560, 1080], [390, 844], [360, 740], [768, 1024]];
const vistas = VENTANAS.map(([ancho, alto]) => {
  const escala = Math.min(ancho / ANCHO_LIENZO, alto / ALTO_LIENZO);
  return { ventana: `${ancho}×${alto}`, css: escala, vista: vistaDe(ancho / escala, alto / escala) };
});
const INSTANTES = Array.from({ length: DURACION * 10 }, (_, n) => n / 10);
const TEXTO_ENTERO = [
  'Un poquito más, Mari. Eso es.',
  '¡Mari, cierra la puta boca, que se me escapa el gato!',
  'En la Tierra llevamos siglos conviviendo con fenómenos que nadie consigue explicar. Los llamamos anomalías.',
  'Hace trescientos años contuvimos la primera. Así nació Progreso Equivalente Cerebral.',
  'PEC / Su tranquilidad es asunto nuestro.',
  'Para volver a casa de una pieza, siga el protocolo.',
  'TURNO DE NOCHE / NO LE DEVUELVA EL SALUDO',
  'EMPLEO LOCAL / +1 incorporación',
  'Este año hemos reducido un 98,7 por ciento el número de ciudadanos afectados por anomalías.',
  'Ciudadanos',
  'Anomalía',
  'Los ciudadanos reclasificados como anomalías dejan de computar como ciudadanos.',
  'FLUXOR · PRISTEL · CRAWLY / EXAGENTES · BUSCADOS POR DESERCIÓN',
  'FLUXOR', 'PRISTEL', 'CRAWLY',
  'Estos tres exagentes se adelantan a nuestros equipos y contienen anomalías por su cuenta.',
  'Se los considera armados y manifiestamente insatisfechos con sus condiciones laborales.',
  'GRACIAS POR SU COLABORACIÓN / Este mensaje no se puede omitir.',
  'Hay que llegar antes que PEC.',
  'BRUMALTA / Población afectada · 100 % / Tiempo transcurrido · 1 día / Duración de la incidencia · 30 días',
  'Brumalta lleva un mes esperando a mañana.',
  'EXPEDIENTE 0 / Archivo de anomalías',
];
const dura = (trozo: string): number => {
  const texto = TEXTOS.find((x) => x.lineas.join(' / ').includes(trozo))!;
  return Math.round((texto.a - texto.de) * 100) / 100;
};

describe('la apertura', () => {
  it('dice lo que escribió Javi, letra por letra y en su orden', () => {
    expect(TEXTOS.map((x) => x.lineas.join(' / '))).toEqual(TEXTO_ENTERO);
    expect(INTRO.dentista.quien).toBe('Dentista');
    expect(INTRO.vecino.quien).toBe('Vecino del segundo B');
  });

  it('dura noventa segundos, sin un hueco entre planos', () => {
    expect(DURACION).toBe(90);
    expect(IDS_PLANOS[0].de).toBe(0);
    for (const [i, { de }] of IDS_PLANOS.entries()) if (i) expect(de).toBeGreaterThan(IDS_PLANOS[i - 1].de);
    expect(Math.max(...TEXTOS.map((x) => x.a))).toBe(DURACION);
  });

  it('cada escena empieza en su segundo', () => {
    const empieza = Object.fromEntries(IDS_PLANOS.map(({ id, de }) => [id, de]));
    expect(empieza).toMatchObject({ consulta: 0, mirador: 11, vitrina: 29, familia: 42, rescate: 56, tele: 71, plaza: 84, titulo: 88 });
  });

  it('reserva cinco segundos a la aclaración, cinco a la portada y cuatro a la frase de Brumalta', () => {
    expect(dura('reclasificados')).toBeGreaterThanOrEqual(5);
    expect(dura('Población afectada')).toBeGreaterThanOrEqual(4.9);
    expect(dura('esperando a mañana')).toBeGreaterThanOrEqual(4);
  });

  it('da tiempo a leerlo todo: nunca más de 20 letras por segundo', () => {
    for (const { lineas, de, a, tipo } of TEXTOS) {
      if (tipo === 'titulo' || tipo === 'pegado' && lineas.length === 4) continue;
      expect(lineas.join(' ').length / (a - de), lineas.join(' / ')).toBeLessThanOrEqual(20);
    }
    // Y en conjunto: lo que coincide en pantalla, también se lee.
    for (const [de, a] of [[0, 11], [11, 21], [21, 29], [29, 42], [42, 56], [56, 71], [71, 79], [79, 90]]) {
      const letras = TEXTOS.filter((x) => x.de >= de && x.de < a && !['FLUXOR', 'PRISTEL', 'CRAWLY'].includes(x.lineas[0]))
        .reduce((suma, x) => suma + x.lineas.join(' ').length, 0);
      expect(letras / (a - de), `de ${de} a ${a}`).toBeLessThanOrEqual(20);
    }
  });

  it('usa todas las imágenes de su carpeta, y no le falta ninguna', () => {
    const ficheros = Object.keys(import.meta.glob('/public/assets/intro/*.png')).map((f) => f.split('/').pop()!.replace('.png', ''));
    expect(ficheros.sort()).toEqual([...IMAGENES_INTRO].sort());
  });

  it('al reclasificarlos, los afectados bajan a cero', () => {
    const cuenta = INSTANTES.map(afectados).filter((n) => n !== null);
    expect([...new Set(cuenta)]).toEqual([2, 1, 0]);
    expect(TEXTOS.find((x) => x.lineas[0] === 'Anomalía')!.de).toBeLessThan(INSTANTES.find((t) => afectados(t) === 0)!);
  });

  it('acaba donde empezaba el juego: la conversación del tren no se ha tocado', () => {
    expect(CONVERSACION_TREN).toHaveLength(9);
    expect(CONVERSACION_TREN[0]).toEqual({ quien: 'fluxor', texto: '¿Alguien puede repetirme qué hacemos aquí?' });
  });
});

describe.each(vistas)('la apertura en $ventana', ({ vista, css }) => {
  it('cada plano llena su hueco sin enseñar lo que hay detrás', () => {
    for (const t of INSTANTES) {
      const visto = verEn(t);
      if (!visto.cuadro.piezas.length) continue;
      const e = encuadrar(vista, visto);
      expect(e.x).toBeGreaterThanOrEqual(vista.izq);
      expect(e.y, `${visto.id} a los ${t}`).toBeGreaterThanOrEqual(vista.arr);
      expect(e.y + e.alto).toBeLessThanOrEqual(vista.aba);
      const [medioX, medioY] = [e.ancho / e.aumento / 2, e.alto / e.aumento / 2];
      expect(e.cx - medioX, `${visto.id} a los ${t}`).toBeGreaterThanOrEqual(-0.01);
      expect(e.cx + medioX).toBeLessThanOrEqual(ANCHO_PLANO + 0.01);
      expect(e.cy - medioY).toBeGreaterThanOrEqual(-0.01);
      expect(e.cy + medioY).toBeLessThanOrEqual(visto.alto + 0.01);
    }
  });

  it('quieto, el aumento es entero: los píxeles no se deforman', () => {
    for (const { id, de } of IDS_PLANOS) {
      const visto = verEn(de + 0.01);
      if (!visto.cuadro.acerca) expect(Number.isInteger(encuadrar(vista, visto).aumento), id).toBe(true);
    }
  });

  it('lo escrito en las cosas se ve entero y a un cuerpo que se lee', () => {
    for (const { de, a, tipo, lineas } of TEXTOS) {
      if (tipo !== 'pegado') continue;
      // A mitad de su tiempo, ya quieto; el cartel, mientras la cámara lo mira a él.
      const t = lineas[0] === INTRO.cartel[0] ? 31 : (de + a) / 2;
      const { sitio } = textosEn(t).find((x) => x.lineas === lineas || x.lineas[0] === lineas[0])!;
      const e = encuadrar(vista, verEn(t));
      const cuerpo = cuerpoPegado(lineas, sitio!, e.aumento);
      expect(cuerpo * css, `«${lineas[0]}», en píxeles de la pantalla`).toBeGreaterThanOrEqual(11);
      const ancho = Math.max(...lineas.map((l) => l.length)) * cuerpo * 0.602;
      const { x } = enPantalla(e, sitio!.x, sitio!.y);
      expect(x - ancho / 2, lineas[0]).toBeGreaterThanOrEqual(e.x);
      expect(x + ancho / 2, lineas[0]).toBeLessThanOrEqual(e.x + e.ancho);
    }
  });

  it('lo que se dice cabe debajo del plano, o encima sin taparlo entero', () => {
    const cuerpo = cuerpoBase(vista);
    expect(cuerpo * css).toBeGreaterThanOrEqual(13);
    for (const { de, lineas, tipo } of TEXTOS) {
      if (tipo !== 'hablado') continue;
      const e = encuadrar(vista, verEn(de + 0.1));
      const ancho = Math.min(vista.ancho - 16, 560) - 72;
      const alto = renglones(lineas[0], cuerpo, ancho) * cuerpo * 1.5 + cuerpo * 1.4 + 16;
      if (e.debajo) expect(e.y + Math.max(e.alto, 280) + 12 + alto, lineas[0]).toBeLessThanOrEqual(vista.aba);
      else expect(alto / vista.alto, lineas[0]).toBeLessThanOrEqual(0.35);
    }
  });
});
