/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { CONVERSACION_TREN } from '../datos/guion';
import { INTRO } from '../datos/guion-intro';
import {
  ANCHO_PLANO, DURACION, IDS_PLANOS, IMAGENES_INTRO, TEXTOS, TOMAS, afectados, cuerpoBase, cuerpoPegado, encuadrar, enPantalla, renglones, textosEn, verEn,
} from './intro';
import { ALTO_LIENZO, ANCHO_LIENZO, vistaDe } from './vista';

// Sin los tipos de Node en el proyecto, se pide por su nombre.
const { readFileSync } = await import('node:fs' as string);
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

/** Lo que se ve en cada milisegundo, calculado una vez para todas las pruebas de abajo. */
const MILESIMAS = Array.from({ length: DURACION * 1000 }, (_, ms) => ({ ms, ...verEn(ms / 1000) }));
const poseDe = (ms: number, imagen: string): number | undefined => verEn(ms / 1000).cuadro.piezas.find((p) => p.imagen === imagen)?.pose;

describe('lo que se mueve en la apertura', () => {
  it('cada plano declara justo las imágenes que llega a enseñar, a la milésima', () => {
    const salen = Object.fromEntries(IDS_PLANOS.map(({ id }) => [id, new Set<string>()]));
    for (const { id, cuadro } of MILESIMAS) for (const p of cuadro.piezas) salen[id].add(p.imagen);
    for (const { id, usa } of IDS_PLANOS) expect([...salen[id]].sort(), id).toEqual([...usa].sort());
  });

  it('las hojas miden lo que dice su toma, y de ninguna sobra ni falta una pose', () => {
    const vistas = Object.fromEntries(Object.keys(TOMAS).map((imagen) => [imagen, new Set<number>()]));
    for (const { ms, cuadro } of MILESIMAS) {
      for (const { imagen, pose } of cuadro.piezas) {
        expect(pose !== undefined, `${imagen} a los ${ms}`).toBe(imagen in TOMAS);
        if (pose !== undefined) vistas[imagen].add(pose);
      }
    }
    for (const [imagen, { ancho, alto, poses }] of Object.entries(TOMAS)) {
      const png = readFileSync(`public/assets/intro/${imagen}.png`);
      const [columnas, filas] = [png.readUInt32BE(16) / ancho, png.readUInt32BE(20) / alto];
      expect(Number.isInteger(columnas) && Number.isInteger(filas), imagen).toBe(true);
      expect(columnas * filas, imagen).toBeGreaterThanOrEqual(poses);
      expect(columnas * (filas - 1), imagen).toBeLessThan(poses);
      // Hay móviles que no pasan de ahí.
      expect(Math.max(png.readUInt32BE(16), png.readUInt32BE(20)), imagen).toBeLessThanOrEqual(2048);
      expect([...vistas[imagen]].sort((a, b) => a - b), imagen).toEqual(Array.from({ length: poses }, (_, n) => n));
    }
  });

  it('cada pose entra en su milisegundo, ni uno antes, y aguanta al menos dos fotogramas', () => {
    for (const [imagen, ms, pose] of [
      ['vecino', 5950, 1], ['vecino', 6600, 5], ['gato', 7300, 1], ['gato', 8450, 4], ['gato', 8750, 7], ['calcetin', 10350, 6], ['calcetin', 10650, 8],
      ['turista', 15050, 3], ['parpado', 16300, 1], ['mano-anillo', 29400, 2], ['vigilante', 34200, 4], ['vigilante', 35700, 13], ['vigilante', 35900, 15],
      ['mano-reloj', 40300, 7], ['empleado', 43560, 5], ['familia', 53180, 2], ['familia', 53360, 3], ['familia', 55050, 10], ['cabo', 54700, 5],
      ['precinto', 56450, 3], ['pristel-sombra', 57850, 9], ['mano', 74380, 2], ['billete', 78700, 3], ['luto-1', 84500, 3],
    ] as const) {
      expect(poseDe(ms, imagen), `${imagen} a los ${ms}`).toBe(pose);
      expect(poseDe(ms - 1, imagen), `${imagen} a los ${ms - 1}`).not.toBe(pose);
    }
    const llevan = new Map<string, { pose?: number; desde: number }>();
    for (const { ms, id, cuadro } of MILESIMAS) {
      if (id === 'rebobina') continue;  // Ahí va todo deprisa, que de eso se trata.
      for (const { imagen, pose } of cuadro.piezas) {
        const clave = `${id} ${imagen}`;
        const antes = llevan.get(clave);
        if (antes?.pose === pose) continue;
        if (antes) expect(ms - antes.desde, `${clave}, pose ${antes.pose}, a los ${ms}`).toBeGreaterThanOrEqual(33);
        llevan.set(clave, { pose, desde: ms });
      }
    }
  });

  it('los dos destellos saltan en su milisegundo: la foto de la noche y la de la familia', () => {
    const blanco = (ms: number) => Math.max(0, ...(verEn(ms / 1000).cuadro.manchas ?? []).filter((m) => m.color === 0xffffff && !m.caja).map((m) => m.alfa));
    for (const ms of [15200, 43600]) {
      expect(blanco(ms), `a los ${ms}`).toBeGreaterThanOrEqual(0.9);
      expect(blanco(ms - 1), `a los ${ms - 1}`).toBe(0);
    }
  });

  it('cada instante se basta solo: da igual en qué orden se pregunte', () => {
    const revueltos = INSTANTES.map((t, n) => ({ t, orden: (n * 7919) % INSTANTES.length })).sort((a, b) => a.orden - b.orden);
    const salteado = new Map(revueltos.map(({ t }) => [t, JSON.stringify([verEn(t), textosEn(t)])]));
    for (const t of INSTANTES) expect(JSON.stringify([verEn(t), textosEn(t)])).toBe(salteado.get(t));
  });

  it('nadie está dos veces ni aparece o se esfuma en el aire', () => {
    for (const { ms, id, cuadro } of MILESIMAS) {
      const nombres = cuadro.piezas.map((p) => p.imagen).filter((n) => n !== 'poste');
      expect(new Set(nombres).size, `${id} a los ${ms}`).toBe(nombres.length);
      if (['rescate', 'rebobina', 'la-baja', 'vitrina', 'dos-manos'].includes(id)) expect(cuadro.piezas.every((p) => p.alfa === undefined), `${id} a los ${ms}`).toBe(true);
    }
  });

  it('el gato apoya las patas en el alféizar hasta que salta, y se corta en el aire', () => {
    const PATAS = [45, 45, 45, 46];
    for (const { ms, id, cuadro } of MILESIMAS) {
      if (id !== 'balcon') continue;
      const gato = cuadro.piezas.find((p) => p.imagen === 'gato')!;
      if (ms < 8450) expect(gato.y + PATAS[gato.pose!], `a los ${ms}`).toBe(87);
    }
    const ultimo = verEn(8.799).cuadro.piezas.find((p) => p.imagen === 'gato')!;
    expect([ultimo.x + 16, ultimo.y + 51]).toEqual([159, 104]);
  });

  it('el reloj solo está en un sitio: en la muñeca o en la otra mano', () => {
    for (const { ms, id, cuadro } of MILESIMAS) {
      if (id !== 'dos-manos') continue;
      const [puesto, cogido] = [cuadro.piezas.find((p) => p.imagen === 'mano-reloj')!.pose! < 7, cuadro.piezas.find((p) => p.imagen === 'mano-anillo')!.pose! > 18];
      expect(puesto, `a los ${ms}`).toBe(!cogido);
    }
  });

  it('rebobinar es lo mismo al revés, y se queda en la mano de Pristel', () => {
    const piezas = (t: number) => verEn(t).cuadro.piezas;
    expect(piezas(59.6)).toEqual(piezas(59.599));
    for (let t = 59.6; t < 60.4; t += 0.01) expect(piezas(t), `a los ${t}`).toEqual(piezas(56 + Math.max(1.95, 3.6 - (t - 59.6) * 3.6)));
    expect(piezas(60.399)).toEqual(piezas(57.95));
  });

  it('la familia es la misma de un plano a otro', () => {
    const familia = (t: number) => verEn(t).cuadro.piezas.filter((p) => ['familia', 'precinto', 'cabo', 'empleado'].includes(p.imagen));
    expect(familia(52.6)).toEqual(familia(47.399));
    // Al ponerse de pie, cada una pasa a su propia capa, en el mismo sitio.
    const [juntas] = verEn(55.999).cuadro.piezas.filter((p) => p.imagen === 'familia');
    for (const quien of ['madre', 'hija']) expect(verEn(56).cuadro.piezas.find((p) => p.imagen === quien)).toEqual({ ...juntas, imagen: quien, pose: 0 });
  });

  it('en la plaza, el segundo paso no llega nunca: a la misma altura de cada vuelta, lo mismo', () => {
    const vuelta = 1 / 0.9;
    for (let t = 84.4; t < 85.5; t += 0.07) {
      for (const n of [1, 2]) expect(verEn(t + n * vuelta).cuadro.piezas, `a los ${t}`).toEqual(verEn(t).cuadro.piezas);
    }
    // Solo se mueve una; los demás, quietos.
    const quietos = new Set(MILESIMAS.filter((m) => m.id === 'plaza').map((m) => JSON.stringify(m.cuadro.piezas.filter((p) => p.imagen !== 'luto-1'))));
    expect(quietos.size).toBe(1);
  });

  it('no queda rastro de los dibujos descartados', () => {
    const preparacion = readFileSync('tools/intro_tomas.py', 'utf8') + readFileSync('tools/intro.py', 'utf8');
    expect(preparacion).not.toMatch(/['"/]apoyo/);
    const montaje = readFileSync('assets-source/pixellab/intro-gracias-por-su-colaboracion/movimiento-v03/montaje.csv', 'utf8');
    const elegidos = Object.keys(import.meta.glob('/assets-source/pixellab/intro-gracias-por-su-colaboracion/movimiento-v03/seleccion/*/*.png')).map((f) => f.split('/').slice(-3).join('/'));
    expect(elegidos).toHaveLength(67);
    for (const fichero of elegidos) expect(montaje, fichero).toContain(fichero);
    for (const fuera of ['01C/frame_003', '04C/frame_000', '04C/frame_001', '04C/frame_002', '04C/frame_003', '06B/frame_007', '08B/frame_004']) {
      expect(elegidos.some((f) => f.includes(fuera)), fuera).toBe(false);
    }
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
