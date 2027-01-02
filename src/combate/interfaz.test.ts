import { describe, expect, it } from 'vitest';
import { vistaDe } from '../interfaz/vista';
import {
  ALTO_CABEZA, ANCHO_TEXTO_ESTADO, BARRA_ESTADO, MAX_ANOMALIAS, MEDIO_CUERPO, PIES, anchoEstimado, cajaInvocacion, celdaContener, celdaInvocar, celdasMenu, geometriaCombate,
  detalleAnomalia, etiquetasEstado, estadoPersonaje, jefeDe, paginarMensajes, puestosCombate, siguienteCelda, textoInvocacion,
  tiempoLecturaMensaje,
} from './interfaz';
import { caracteresQueCaben, partirEnLineas, tituloCelda } from '../interfaz/paneles';
import { INVOCACIONES } from '../datos/invocaciones';
import { ENCUENTROS } from '../datos/encuentros';
import { PROTOCOLOS } from '../datos/protocolos';
import { crearAnomalias, grupoInicial } from './combatientes';
import { crearCombate } from './motor';
import type { Combatiente } from './tipos';

/** Lienzos de pantallas de verdad: lo mínimo, móviles apaisados, tableta y móvil de pie. */
const LIENZOS: [string, number, number][] = [
  ['16:9', 480, 270], ['móvil', 584, 270], ['móvil con barras', 760, 270], ['tableta', 480, 360], ['de pie', 480, 980],
];
const PANTALLAS = LIENZOS.map(([nombre, ancho, alto]) => ({ nombre, vista: vistaDe(ancho, alto) }));

describe('interfaz de combate en cualquier pantalla', () => {
  it.each(PANTALLAS)('$nombre: el panel va de lado a lado y pegado abajo', ({ vista }) => {
    const g = geometriaCombate(vista);
    expect(g.menu.x).toBe(vista.izq + 4);
    expect(g.menu.x + g.menu.ancho).toBeLessThan(g.estado.x);
    expect(g.estado.x + g.estado.ancho).toBe(vista.der - 4);
    expect(g.panelY + g.panelAlto).toBe(vista.aba - 2);
  });

  it.each(PANTALLAS)('$nombre: las celdas son grandes para el dedo, no se pisan y caben', ({ vista }) => {
    const g = geometriaCombate(vista);
    // Dos columnas para listas (hasta 6) y tres para el menú principal (hasta 7).
    for (const [total, columnas] of [[2, 2], [4, 2], [6, 2], [6, 3], [7, 3]]) {
      const celdas = celdasMenu(g, total, columnas);
      celdas.forEach((c, i) => {
        expect(c.alto).toBeGreaterThanOrEqual(25); // antes, 13
        expect(c.ancho).toBeGreaterThanOrEqual(columnas === 2 ? 120 : 85);
        expect(c.x + c.ancho).toBeLessThanOrEqual(g.menu.x + g.menu.ancho - 4);
        expect(c.y + c.alto).toBeLessThanOrEqual(g.panelY + g.panelAlto);
        for (const otra of celdas.slice(i + 1)) {
          expect(c.x + c.ancho < otra.x || c.y + c.alto < otra.y || otra.x + otra.ancho < c.x).toBe(true);
        }
      });
    }
  });

  it.each(PANTALLAS)('$nombre: el botón de corregir se toca bien y no pisa el menú', ({ vista }) => {
    const g = geometriaCombate(vista);
    expect(g.atras.tactilAlto).toBeGreaterThanOrEqual(25);
    expect(g.atras.tactilY + g.atras.tactilAlto).toBeLessThan(celdasMenu(g, 6)[0].y);
    expect(g.atras.x + g.atras.ancho).toBeLessThan(g.menu.x + g.menu.ancho);
  });

  it.each(PANTALLAS)('$nombre: nadie flota, todos pisan por debajo del horizonte, y queda cielo', ({ vista }) => {
    const g = geometriaCombate(vista);
    for (let n = 1; n <= MAX_ANOMALIAS; n++) {
      const { anomalias, grupo, escala, horizonte } = puestosCombate(g, n);
      for (const p of anomalias) expect(p.y + PIES.anomalia * escala).toBeGreaterThan(horizonte);
      for (const p of grupo) expect(p.y + PIES.grupo * escala).toBeGreaterThan(horizonte);
      expect(horizonte - g.campo.arr).toBeGreaterThan(40);
    }
  });

  it.each(PANTALLAS)('$nombre: hasta cuatro anomalías y el grupo caben sin pisarse los nombres', ({ vista }) => {
    const g = geometriaCombate(vista);
    for (let n = 1; n <= MAX_ANOMALIAS; n++) {
      const { anomalias, grupo, escala } = puestosCombate(g, n);
      expect(anomalias).toHaveLength(n);
      for (const p of [...anomalias, ...grupo]) {
        expect(p.y - 38 * escala).toBeGreaterThanOrEqual(g.campo.arr - 8);
        expect(p.y + 50 * escala).toBeLessThanOrEqual(g.campo.aba + (p === grupo[2] ? 18 : 0));
        expect(p.x).toBeGreaterThan(vista.izq + 40);
        expect(p.x).toBeLessThan(vista.der - 40);
      }
      anomalias.forEach((p, i) => {
        for (const q of anomalias.slice(i + 1)) {
          if (Math.abs(p.y - q.y) < 12) {
            expect(Math.abs(p.x - q.x)).toBeGreaterThan(anchoEstimado('Archivero ahogado A', 9) * escala);
          }
        }
      });
    }
  });

  it('PV, PM y cordura caben en la caja de estado sin cortarse', () => {
    const { paso, ancho } = BARRA_ESTADO;
    expect(paso).toBeGreaterThan(ancho);
    for (const p of grupoInicial()) {
      // Incluso en locura y con valores de tres cifras.
      const peor = { ...p, pv: 999, pvMax: 999, pm: 999, pmMax: 999, cordura: 999, corduraMax: 999, locura: true };
      for (const uno of [p, peor]) {
        const { nombre, cifras, fuente } = estadoPersonaje(uno);
        expect(anchoEstimado(nombre, 10)).toBeLessThanOrEqual(ANCHO_TEXTO_ESTADO);
        expect(fuente).toBeGreaterThanOrEqual(9);
        // Cada cifra empieza en su barra y no llega a la siguiente ni al borde.
        cifras.forEach((c, i) => {
          if (i < 2) expect(anchoEstimado(c, fuente)).toBeLessThan(paso);
          else expect(i * paso + anchoEstimado(c, fuente)).toBeLessThan(ANCHO_TEXTO_ESTADO + 3);
        });
      }
      // En el orden de las barras, y la cordura siempre con su etiqueta.
      expect(estadoPersonaje(p).cifras).toEqual([
        `PV ${p.pv}/${p.pvMax}`, `PM ${p.pm}/${p.pmMax}`, `COR ${p.cordura}/${p.corduraMax}`,
      ]);
    }
  });

  it('la locura se anuncia en quien sigue en pie, no en quien ha caído', () => {
    const [p] = grupoInicial();
    expect(estadoPersonaje({ ...p, locura: true }).nombre).toContain('¡LOCURA!');
    expect(estadoPersonaje({ ...p, locura: true, pv: 0 }).nombre).toBe(p.nombre);
  });

  it('al elegir objetivo se lee vida, punto débil y si está agotada, sin cortarse (22 letras)', () => {
    const [archivero] = crearAnomalias(['archivero']);
    expect(detalleAnomalia(archivero)).toBe('PV 125/125');
    expect(detalleAnomalia(archivero, 1)).toBe('PV 125/125');
    expect(detalleAnomalia(archivero, 1.5)).toBe('PV 125/125 · ×1,5');
    expect(detalleAnomalia({ ...archivero, pv: 20 })).toBe('PV 20/125 · agotada');
    for (const c of [{ ...archivero, pv: 20 }, { ...archivero, pv: 100, pvMax: 332 }]) {
      expect(detalleAnomalia(c, 0.5)).toContain('×0,5');
      expect(detalleAnomalia(c, 0.5).length).toBeLessThanOrEqual(22);
    }
  });

  it('cada estado tiene su etiqueta', () => {
    const [archivero] = crearAnomalias(['archivero']);
    expect(etiquetasEstado(archivero)).toEqual([]);
    expect(etiquetasEstado({ ...archivero, estados: { mudez: 1, ceguera: 2 } }).map((e) => e.sigla)).toEqual(['CEG', 'MUD']);
  });

  it('los mensajes dan tiempo de sobra para leerlos', () => {
    expect(tiempoLecturaMensaje('Fluxor ataca.')).toBeGreaterThanOrEqual(2400);
    const largo = '¡Fluxor repite otra vez! Las anomalías se enfurecen (+2 fuerza) y su cordura tiembla.';
    expect(tiempoLecturaMensaje(largo)).toBeGreaterThan(4000);
    expect(tiempoLecturaMensaje('x'.repeat(500))).toBeLessThanOrEqual(6000);
  });
});

describe('mensajes de combate', () => {
  const lineas = (caja: string) => caja.split('\n')
    .flatMap((m) => partirEnLineas(m, caracteresQueCaben(262, 12))).length;

  it('lo que pasa en una orden va junto, y ninguna caja se desborda', () => {
    const golpe = ['Fluxor ataca a Archivero ahogado A.', 'Archivero ahogado A recibe 17 de daño.'];
    expect(paginarMensajes(golpe)).toEqual([golpe.join('\n')]);
    const largos = Object.values(PROTOCOLOS)
      .map((p) => [...golpe, `Protocolo descubierto: «${p.nombre}». ${p.consejo}`, p.textoCastigo('Fluxor')]);
    for (const mensajes of [...largos, Array(9).fill('Crawly recibe 12 de daño.')]) {
      const cajas = paginarMensajes(mensajes);
      for (const caja of cajas) expect(lineas(caja)).toBeLessThanOrEqual(4);
      // Y no se pierde ni una palabra.
      expect(cajas.join(' ').split(/\s+/)).toEqual(mensajes.join(' ').split(/\s+/));
    }
    expect(paginarMensajes([])).toEqual([]);
  });

  it('Contener ocupa él solo la última fila del menú principal', () => {
    const g = geometriaCombate(vistaDe(480, 270));
    const celdas = celdasMenu(g, 7, 3, 1);
    expect(celdas[6].ancho).toBe(g.menu.ancho - 12);
    expect(celdas[6].y).toBeGreaterThan(celdas[5].y);
  });
});

describe('a quién se ataca, en pantalla', () => {
  it('el nombre se lee entero, también con aviso: con dos Burocráticos delante hay que saber a cuál no contestar', () => {
    for (const { vista } of PANTALLAS) {
      for (const { anomalias } of Object.values(ENCUENTROS)) {
        const celdas = celdasMenu(geometriaCombate(vista), anomalias.length + 1);
        crearAnomalias(anomalias).forEach((a, i) => {
          const titulo = tituloCelda(`⚠ ${a.nombre}`, celdas[i].ancho - 10, celdas[i].alto);
          expect(titulo.replace('\n', ' ')).toBe(`⚠ ${a.nombre}`);
          // Con su detalle debajo, cabe en la celda.
          expect((titulo.split('\n').length + 1) * 12).toBeLessThanOrEqual(celdas[i].alto);
        });
      }
    }
  });
});

describe('invocar en pantalla', () => {
  const combate = (invocaciones = INVOCACIONES.map((i) => i.id)) => crearCombate(
    grupoInicial(), crearAnomalias(['archivero']), [], PROTOCOLOS['nunca-repitas'], true, {}, invocaciones,
  );

  it.each(PANTALLAS)('$nombre: Contener e Invocar se reparten la fila de abajo, y la barra no pisa a nadie', ({ vista }) => {
    const g = geometriaCombate(vista);
    const celdas = celdasMenu(g, 8, 3, 2);
    const [contener, invocar] = celdas.slice(6);
    expect(contener.y).toBe(invocar.y);
    expect(contener.y).toBeGreaterThan(celdas[5].y + celdas[5].alto);
    expect(invocar.y + invocar.alto).toBeLessThanOrEqual(g.panelY + g.panelAlto);
    expect(contener.x + contener.ancho).toBeLessThan(invocar.x);
    expect(invocar.x + invocar.ancho).toBeLessThanOrEqual(g.menu.x + g.menu.ancho - 4);
    for (const c of celdas) expect(c.alto).toBeGreaterThanOrEqual(25);
    const barra = cajaInvocacion(g);
    expect(barra.x).toBeGreaterThan(vista.izq);
    expect(barra.x + barra.ancho).toBeLessThan(vista.der);
    expect(barra.y).toBeGreaterThanOrEqual(g.campo.arr);
    const { grupo, escala } = puestosCombate(g, 3);
    for (const p of grupo) {
      const alLado = p.x + MEDIO_CUERPO * escala <= barra.x || p.x - MEDIO_CUERPO * escala >= barra.x + barra.ancho;
      expect(alLado || p.y - ALTO_CABEZA * escala >= barra.y + barra.alto - 1, JSON.stringify([p, barra])).toBe(true);
    }
  });

  it('sin jefe contenido no hay celda ni cambia Contener; con él, las dos dicen qué falta', () => {
    expect(celdaInvocar(combate([]), [], 'fluxor')).toBeNull();
    expect(celdaContener(combate([]), [], 'fluxor')).toEqual({ texto: 'Contener · barra al 0%', activo: false });
    const e = combate(['parar-el-reloj']);
    expect(celdaContener(e, [], 'fluxor')).toEqual({ texto: 'Contener', detalle: 'barra al 0%', activo: false });
    expect(celdaInvocar({ ...e, invocacion: 45 }, [], 'fluxor')).toEqual({ texto: 'Invocar', detalle: 'barra al 45%', activo: false });
    expect(celdaInvocar({ ...e, invocacion: 100 }, [], 'fluxor')).toEqual({ texto: '★ INVOCAR', detalle: 'El Relojero', activo: true });
    // Con los dos, cuántos: a quién, se elige en el menú siguiente.
    expect(celdaInvocar({ ...combate(['parar-el-reloj', 'devolver-al-remitente']), invocacion: 100 }, [], 'fluxor')!.detalle).toBe('2 jefes');
  });

  it('todo lo que pueden decir cabe en su celda más estrecha y en la barra', () => {
    const cabe = caracteresQueCaben(celdasMenu(geometriaCombate(vistaDe(0, 0)), 8, 3, 2)[7].ancho - 10, 9);
    const e = { ...combate(), contencion: 100, invocacion: 100 };
    const floja = { ...e, enemigos: e.enemigos.map((x) => ({ ...x, pv: 1 })) };
    const pedida = (tipo: 'contener' | 'invocar') => [{ actorId: 'pristel', tipo, clave: INVOCACIONES[0].id }];
    const con = (cambio: Partial<Combatiente>) => ({ ...e, grupo: e.grupo.map((c) => (c.id === 'crawly' ? { ...c, ...cambio } : c)) });
    const textos = [
      celdaContener(combate(), [], 'fluxor'), celdaContener(e, [], 'fluxor'), celdaContener(floja, [], 'fluxor'),
      celdaContener(floja, pedida('contener'), 'crawly'),
      celdaInvocar(combate(), [], 'crawly'), celdaInvocar(e, [], 'crawly'), celdaInvocar({ ...e, invocada: 'x' }, [], 'crawly'),
      celdaInvocar(e, pedida('invocar'), 'crawly'), celdaInvocar(con({ locura: true }), [], 'crawly'), celdaInvocar(con({ estados: { archivado: 1 } }), [], 'crawly'),
      ...INVOCACIONES.map((i) => ({ texto: jefeDe(i.id), detalle: i.breve })),
    ].flatMap((c) => [c!.texto, c!.detalle!]);
    for (const t of textos) expect(t.length, t).toBeLessThanOrEqual(cabe);
    for (const x of [{ ...e, invocacion: 99 }, e, { ...e, invocada: 'x' }]) {
      expect(anchoEstimado(textoInvocacion(x), 9)).toBeLessThan(cajaInvocacion(geometriaCombate(vistaDe(0, 0))).ancho - 8);
    }
  });

  it('las flechas llegan a las ocho celdas, y bajar nunca salta arriba si queda fila debajo', () => {
    expect([3, 4, 5].map((i) => siguienteCelda(i, 3, 8))).toEqual([6, 7, 7]);
    expect([3, 4, 5].map((i) => siguienteCelda(i, 3, 7))).toEqual([6, 6, 6]);
    expect(siguienteCelda(7, 1, 8)).toBe(0);
    expect(siguienteCelda(0, -1, 8)).toBe(7);
    for (const total of [2, 5, 6, 7, 8]) for (const delta of [1, -1, 2, -2, 3, -3]) for (let i = 0; i < total; i++) {
      expect(siguienteCelda(i, delta, total)).toBeGreaterThanOrEqual(0);
      expect(siguienteCelda(i, delta, total)).toBeLessThan(total);
    }
  });
});
