import { describe, expect, it } from 'vitest';
import {
  CAMBIO_LAYOUT, CASO_LAYOUT, CELDAS_PUEBLO, FICHA_LAYOUT, GRUPO_LAYOUT, MARGEN_DIALOGO, MENU_PUEBLO, PANEL, PANEL_CONTENIDO_ANCHO,
  PANEL_CONTENIDO_X, PROFUNDIDAD_HUD, PROFUNDIDAD_PANEL, RESULTADOS_LAYOUT, ajustarTexto, anchoCambio, anchoEstimado, botonesAbajo,
  cajaDialogo, caracteresQueCaben, celdasEquipo, fraccionExperiencia, grupoSinSolapes, lineasDialogo, lineasResumenResultados, lineasSubidaStats,
  menuPuebloCabe, paginaMenu, partirEnLineas, resultadosSinSolapes, siguienteCelda, textoBotin, textoCeldaPueblo, panelConTelon, posicionCeldaPueblo,
} from './paneles';
import { fichasBolsa, fichasDestino, lineaEstadisticas, lineaNivel, lineaRecursos, lineasPrueba } from './bolsa';
import { compararPieza, ranurasDe } from './equipo';
import { vistaDe } from './vista';
import { estadisticasDe, partidaNueva, ponerPieza, type Partida } from '../progreso/progreso';
import { ESPECIES } from '../datos/anomalias';
import { ENCUENTROS } from '../datos/encuentros';
import { CATALOGO_EQUIPO, piezaPorId, puedeLlevar } from '../datos/equipo';
import { OBJETOS, objetoPorId } from '../datos/objetos';
import { nombreDe } from '../datos/personajes';
import { CLAVES, MAPA_BRUMALTA, NPCS, TAM_TILE } from '../datos/brumalta';
import { PISTAS } from '../datos/caso';
import { ZONAS } from '../datos/zonas';
import * as GUION from '../datos/guion';
import * as CIUDAD from '../datos/guion-ciudad';
import * as FAMILIA from '../datos/guion-familia';
import * as ZONA2 from '../datos/guion-clasificadora';
import type { Frase } from '../datos/guion';

describe('paneles del pueblo (playtest con capturas de Javi)', () => {
  it('los paneles van por encima de cualquier sprite del pueblo (depth = y)', () => {
    // El mapa de Brumalta tiene ~27 filas de 16 px: depth máximo ~432.
    expect(PROFUNDIDAD_PANEL).toBeGreaterThan(500);
    // El HUD queda entre los personajes y los paneles.
    expect(PROFUNDIDAD_HUD).toBeGreaterThan(MAPA_BRUMALTA.length * TAM_TILE);
    expect(PROFUNDIDAD_HUD).toBeLessThan(PROFUNDIDAD_PANEL);
  });

  it('las descripciones de la tienda caben en su celda, en máximo 2 líneas', () => {
    for (const articulo of OBJETOS) {
      const detalle = `Tenéis 3. ${articulo.descripcion}`;
      const textos = textoCeldaPueblo(`${articulo.nombre} · ${articulo.precio}`, detalle);
      const anchoTexto = MENU_PUEBLO.celdaAncho - MENU_PUEBLO.margenTexto * 2;
      expect(anchoEstimado(textos.titulo, MENU_PUEBLO.tituloFuente)).toBeLessThanOrEqual(anchoTexto);
      const lineas = textos.detalle.split('\n');
      expect(lineas.length).toBeLessThanOrEqual(2);
      for (const linea of lineas) {
        expect(anchoEstimado(linea, MENU_PUEBLO.detalleFuente)).toBeLessThanOrEqual(anchoTexto);
      }
      // Sin recorte con …: la descripción entera sigue legible.
      expect(textos.detalle.replace(/\n/g, ' ')).toBe(detalle);
    }
  });

  it('los nombres y descripciones de equipo caben en su celda', () => {
    for (const pieza of CATALOGO_EQUIPO.filter((p) => p.precio > 0)) {
      const textos = textoCeldaPueblo(`${pieza.nombre} · ${pieza.precio}`, pieza.descripcion);
      const anchoTexto = MENU_PUEBLO.celdaAncho - MENU_PUEBLO.margenTexto * 2;
      expect(anchoEstimado(textos.titulo, MENU_PUEBLO.tituloFuente)).toBeLessThanOrEqual(anchoTexto);
      for (const linea of textos.detalle.split('\n')) {
        expect(anchoEstimado(linea, MENU_PUEBLO.detalleFuente)).toBeLessThanOrEqual(anchoTexto);
      }
    }
  });

  it('todos los menús del pueblo caben en el panel (tienda 5, equipo 4, objetos 3)', () => {
    for (const total of [2, 3, 4, 5, 6]) expect(menuPuebloCabe(total)).toBe(true);
    expect(menuPuebloCabe(CELDAS_PUEBLO)).toBe(true);
    expect(menuPuebloCabe(CELDAS_PUEBLO + 1)).toBe(false);
  });

  it('un menú largo va por páginas, sin perder nada y con «Volver» siempre aparte', () => {
    const menu = (n: number) => [...Array.from({ length: n }, (_, i) => `t${i}`), 'Volver'];
    expect(paginaMenu(menu(5), 0)).toEqual({ visibles: menu(5), paginas: 1 });
    for (const n of [6, 8, 9, 13]) {
      const { paginas } = paginaMenu(menu(n), 0);
      const vistas = Array.from({ length: paginas }, (_, i) => paginaMenu(menu(n), i).visibles);
      expect(vistas.flat()).toEqual(menu(n).slice(0, -1));
      // Con «Más» y «Volver», cada página cabe.
      for (const v of vistas) expect(v.length + 2).toBeLessThanOrEqual(CELDAS_PUEBLO);
      expect(vistas[paginas - 1].length).toBeGreaterThan(0);
    }
  });

  it('los botones de Grupo caben a lo ancho, con dedo y sin cortar su texto', () => {
    const cajas = botonesAbajo(7);
    for (const c of cajas) {
      expect(c.x + c.ancho).toBeLessThanOrEqual(PANEL_CONTENIDO_X + PANEL_CONTENIDO_ANCHO);
      expect(c.alto).toBeGreaterThanOrEqual(34);
    }
    for (const [titulo, detalle] of [['Equipo', 'Ver y cambiar'], ['Objetos', '999 en la bolsa'], ['Agentes', 'Ficha, técnicas'],
      ['Archivo', 'Expedientes'], ['Partida', 'Título, borrar'], ['← Cancelar', 'No cambia nada'], ['Técnicas', 'Qué sabe hacer']]) {
      const celda = textoCeldaPueblo(titulo, detalle, cajas[0]);
      expect([celda.titulo, celda.detalle]).toEqual([titulo, detalle]);
    }
  });

  it('con las flechas se llega a todas las celdas, y arriba y abajo cambian de fila', () => {
    for (const cajas of [botonesAbajo(7), celdasEquipo(3, 3), botonesAbajo(2, 2)]) {
      const activas = cajas.map(() => true);
      const vistas = new Set([0]);
      for (const i of vistas) for (const d of [-1, 1, -2, 2]) vistas.add(siguienteCelda(cajas, activas, i, d));
      expect(vistas.size).toBe(cajas.length);
    }
    const grupo = botonesAbajo(7);
    const todas = grupo.map(() => true);
    expect([siguienteCelda(grupo, todas, 1, 2), siguienteCelda(grupo, todas, 5, -2), siguienteCelda(grupo, todas, 5, 2)]).toEqual([5, 1, 1]);
    // Lo apagado se salta, y con una sola opción no se mueve de ella.
    expect(siguienteCelda(grupo, todas.map((_, i) => i !== 5), 1, 2)).toBe(4);
    expect(siguienteCelda(grupo, todas.map((_, i) => i === 3), 3, 1)).toBe(3);
    expect(siguienteCelda(grupo, todas.map((_, i) => i === 3), 3, -2)).toBe(3);
  });

  it('en «El caso» cada pista se lee entera, y la página acaba antes de los botones', () => {
    for (const p of PISTAS) {
      for (const texto of [p.resumen, p.donde]) {
        expect(ajustarTexto(texto, PANEL_CONTENIDO_ANCHO, 10, 2), p.id).not.toContain('…');
      }
    }
    expect(CASO_LAYOUT.bloqueY + CASO_LAYOUT.porPagina * CASO_LAYOUT.bloqueAlto)
      .toBeLessThanOrEqual(botonesAbajo(2)[0].y + 2);
  });

  it('en Grupo nada se solapa y la línea de guardado queda entera sobre los botones (capturas de Javi)', () => {
    expect(grupoSinSolapes(7)).toBe(true);
    for (const guardada of ['Partida guardada automáticamente en este dispositivo.',
      'Solo en esta sesión: el navegador no deja guardar. Al cerrar, se pierde.']) {
      expect(anchoEstimado(guardada, 9)).toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
    }
  });

  it('en Equipo se ve todo a la vez: personas, ranuras y «Volver», sin pisarse', () => {
    const cajas = celdasEquipo(3, 3);
    expect(cajas).toHaveLength(7);
    cajas.forEach((a, i) => cajas.slice(i + 1).forEach((b) => {
      expect(a.x + a.ancho <= b.x || b.x + b.ancho <= a.x || a.y + a.alto <= b.y || b.y + b.alto <= a.y).toBe(true);
    }));
    expect(cajas.every((c) => c.y + c.alto <= PANEL.y + PANEL.alto - 6)).toBe(true);
  });

  it('todo lo que se lee en la caja de diálogo cabe en 2 líneas sin pisar el indicador', () => {
    // La caja más estrecha, a 11 px, con una letra de margen: al partir, Phaser
    // cuenta también el espacio que queda a final de línea.
    const maxCaracteres = caracteresQueCaben(cajaDialogo(vistaDe(0, 0)).ancho - MARGEN_DIALOGO, 11) - 1;
    const frasesDe = (v: unknown): Frase[] => (v && typeof v === 'object'
      ? 'quien' in v && 'texto' in v ? [v as Frase] : Object.values(v).flatMap(frasesDe) : []);
    const textosDe = (v: unknown): string[] => (typeof v === 'string' ? [v]
      : v && typeof v === 'object' ? Object.values(v).flatMap(textosDe) : []);
    const lineas = [...NPCS.flatMap((n) => n.dialogo), ...CLAVES.flatMap((c) => c.texto), ...textosDe({ ...GUION })];
    expect(lineas.length).toBeGreaterThan(80);
    for (const linea of lineas) {
      expect(partirEnLineas(linea, maxCaracteres).length).toBeLessThanOrEqual(2);
      expect(lineasDialogo(linea, vistaDe(0, 0))).toBe(partirEnLineas(linea, maxCaracteres).length);
    }
    // En la segunda zona hay intervenciones enteras de Javi y de Muse que no
    // se parten: piden tres, y la caja crece. Lo del narrador sigue en dos.
    const dichas = new Set(Object.values(ZONA2).flatMap(frasesDe).map((f) => f.texto));
    for (const linea of [...textosDe({ ...ZONA2 }), ...textosDe({ ...CIUDAD }), ...textosDe({ ...FAMILIA })]) {
      expect(lineasDialogo(linea, vistaDe(0, 0)), linea).toBeLessThanOrEqual(dichas.has(linea) ? 3 : 2);
    }
    const [normal, alta] = [cajaDialogo(vistaDe(0, 0)), cajaDialogo(vistaDe(0, 0), 3)];
    expect(alta.y + alta.alto).toBe(normal.y + normal.alto);
    // Desde y + 22, tres líneas de 15: dentro de la caja.
    expect(22 + 3 * 15).toBeLessThanOrEqual(alta.alto);
  });

  it('las preguntas del puesto caben en dos líneas: la tercera quedaba debajo de los botones', () => {
    const { BAJADA, CONSIGNA, VAGON } = ZONA2;
    const preguntas = [CIUDAD.CINTA.queBulto, CIUDAD.CINTA.queBoca, BAJADA.elegir, CONSIGNA.pregunta, CONSIGNA.quienFirma, CONSIGNA.rectificar, VAGON.releer,
      FAMILIA.ANTES_DE_DECIDIR.texto, ...Object.values(FAMILIA.SALIDAS).map((s) => s.coste[0]),
      ...Object.values(CONSIGNA.maletas).map((m) => CONSIGNA.queEs(m.texto))];
    for (const texto of preguntas) {
      const puesto = ajustarTexto(texto, PANEL_CONTENIDO_ANCHO, 10, 3);
      expect(puesto.split('\n').length, texto).toBeLessThanOrEqual(2);
      expect(puesto.replace(/\n/g, ' ')).toBe(texto);
    }
  });

  it('en cada respuesta de los Ibarra se lee entero lo que cuesta o lo que falta', () => {
    const { aunNo, firmar, noFirmar } = FAMILIA.ANTES_DE_DECIDIR;
    const celdas = [[aunNo.texto, aunNo.detalle], [firmar, 'No se deshace'], [noFirmar, 'Volver a pensarlo'],
      ...Object.values(FAMILIA.SALIDAS).flatMap(({ texto, detalle, falta }) => [[texto, detalle], [texto, falta ?? detalle]])];
    for (const [titulo, detalle] of celdas) {
      const celda = textoCeldaPueblo(titulo, detalle);
      expect([celda.titulo, celda.detalle.replace(/\n/g, ' ')]).toEqual([titulo, detalle]);
    }
  });

  it('las cifras de cada persona caben, con el nivel más alto y todo el equipo', () => {
    const partida = partidaNueva();
    for (const p of partida.grupo) Object.assign(p, { nivel: 45, experiencia: 123456, pv: 0 });
    for (const p of partida.grupo) {
      const ancho = PANEL.x + PANEL.ancho - 8 - GRUPO_LAYOUT.textoX;
      expect(anchoEstimado(`${nombreDe(p.id)} · ${lineaNivel(p)}`, 11)).toBeLessThanOrEqual(ancho);
      expect(anchoEstimado(`${lineaRecursos(p)} · Fuera de combate`, 11)).toBeLessThanOrEqual(ancho);
      expect(anchoEstimado(lineaEstadisticas(p), 10)).toBeLessThanOrEqual(PANEL.x + PANEL.ancho - 8 - FICHA_LAYOUT.textoX);
      for (const pieza of CATALOGO_EQUIPO.filter((x) => puedeLlevar(x.id, p.id))) {
        p.equipo[pieza.ranura] = pieza.id;
        for (const r of ranurasDe(p)) {
          const celda = textoCeldaPueblo(r.texto, r.detalle, celdasEquipo(3, 3)[1]);
          expect(celda.titulo + celda.detalle, pieza.id).not.toContain('…');
          expect(anchoEstimado(r.detalle, 9), pieza.id).toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
        }
      }
    }
    expect(FICHA_LAYOUT.piezasY + 3 * FICHA_LAYOUT.piezaAlto).toBeLessThanOrEqual(botonesAbajo(4)[0].y);
  });

  it('comparar cualquier pieza con cualquier otra cabe entero encima de los botones', () => {
    const { columnaY, linea, fin } = CAMBIO_LAYOUT;
    let peor = 0;
    for (const persona of partidaNueva().grupo) {
      const suyas = CATALOGO_EQUIPO.filter((x) => puedeLlevar(x.id, persona.id));
      for (const de of suyas) for (const a of suyas.filter((x) => x.ranura === de.ranura && x.id !== de.id)) {
        let partida: Partida = { ...partidaNueva(), equipoPoseido: CATALOGO_EQUIPO.map((x) => x.id) };
        partida = ponerPieza(partida, de.id, persona.id).partida;
        // El peor caso del sello compartido: que lo tenga otro.
        for (const otro of [null, ...partida.grupo.filter((g) => a.compartida && g.id !== persona.id)]) {
          const antes = otro ? ponerPieza(partida, a.id, otro.id).partida : partida;
          const cambio = compararPieza(antes, a.id, persona.id, 'poner')!;
          const ancho = anchoCambio(cambio.agentes.length);
          expect(cambio.agentes.length).toBeLessThanOrEqual(2);
          for (const c of cambio.agentes) {
            const alto = [c.nombre, `Deja: ${c.sale}`, `Lleva: ${c.entra}`, ...c.renglones.map((r) => r.texto), ...c.avisos]
              .reduce((s, t) => s + ajustarTexto(t, ancho, 10).split('\n').length, 0) * linea;
            expect(ajustarTexto(`Lleva: ${c.entra}`, ancho, 10)).not.toContain('…');
            peor = Math.max(peor, columnaY + alto);
          }
        }
      }
    }
    expect(peor).toBeLessThanOrEqual(fin);
    expect(fin).toBeLessThanOrEqual(botonesAbajo(2, 2)[0].y);
  });

  it('la bolsa se lee entera, con cada motivo por el que no se puede gastar', () => {
    const sana = partidaNueva();
    const herida = partidaNueva();
    for (const p of herida.grupo) Object.assign(p, { pv: 1, cordura: 0 });
    const caida = partidaNueva();
    for (const p of caida.grupo) p.pv = 0;
    const vacia = { ...herida, inventario: herida.inventario.map((o) => ({ ...o, cantidad: 0 })) };
    for (const partida of [sana, herida, caida, vacia]) {
      for (const f of [...fichasBolsa(partida), ...OBJETOS.flatMap((o) => fichasDestino(partida, o.id))]) {
        const celda = textoCeldaPueblo(f.texto, f.detalle);
        expect(celda.titulo + celda.detalle, f.detalle).not.toContain('…');
      }
      for (const o of OBJETOS) for (const p of partida.grupo) {
        const lineas = [...lineasPrueba(partida, o.id, p.id), 'Hay 99: quedarían 98.'].join(' · ');
        expect(ajustarTexto(lineas, PANEL_CONTENIDO_ANCHO, 10, 2)).not.toContain('…');
      }
    }
    expect(fichasBolsa(vacia).every((f) => !f.activo)).toBe(true);
    expect(fichasDestino(caida, 'pocion').every((f) => !f.activo)).toBe(true);
    expect(fichasDestino(herida, 'pocion').every((f) => f.activo)).toBe(true);
  });

  it('ajustarTexto parte por palabras y nunca desborda el ancho', () => {
    const texto = 'Tenéis 3. Restaura 40 PV en combate.';
    const lineas = partirEnLineas(texto, 20);
    expect(lineas.join(' ')).toBe(texto);
    for (const linea of lineas) expect(linea.length).toBeLessThanOrEqual(20);
    const ajustado = ajustarTexto(texto, 100, 10, 2);
    for (const linea of ajustado.split('\n')) {
      expect(anchoEstimado(linea, 10)).toBeLessThanOrEqual(100);
    }
  });
});

describe('pantalla de resultados tras combate', () => {
  it('las tres filas y el botón caben sin solaparse', () => {
    const finFilas = RESULTADOS_LAYOUT.filaY + 3 * RESULTADOS_LAYOUT.filaAlto;
    const inicioBoton = RESULTADOS_LAYOUT.botonY - RESULTADOS_LAYOUT.botonAlto / 2;
    expect(finFilas).toBeLessThanOrEqual(inicioBoton);
    expect(RESULTADOS_LAYOUT.botonY + RESULTADOS_LAYOUT.botonAlto / 2).toBeLessThanOrEqual(262);
    expect(RESULTADOS_LAYOUT.barraX + RESULTADOS_LAYOUT.barraAncho)
      .toBeLessThan(RESULTADOS_LAYOUT.subidaX);
    expect(RESULTADOS_LAYOUT.subidaX + RESULTADOS_LAYOUT.subidaAncho).toBeLessThanOrEqual(456);
  });

  it('la cabecera de resultados va en líneas separadas, sin texto fantasma (captura de Javi)', () => {
    // Antes subtítulo y resumen compartían Y: «Expediente cerrado…» se
    // superponía a «Experiencia +54… Dinero +32…».
    expect(resultadosSinSolapes()).toBe(true);
    expect(RESULTADOS_LAYOUT.subtituloY + 11 + 3)
      .toBeLessThanOrEqual(RESULTADOS_LAYOUT.experienciaY);
    expect(RESULTADOS_LAYOUT.experienciaY + 12 + 3)
      .toBeLessThanOrEqual(RESULTADOS_LAYOUT.dineroY);
    expect(RESULTADOS_LAYOUT.dineroY + 12 + 3)
      .toBeLessThanOrEqual(RESULTADOS_LAYOUT.botinY);
    expect(RESULTADOS_LAYOUT.botinY + 11 + 3)
      .toBeLessThanOrEqual(RESULTADOS_LAYOUT.filaY);
  });

  it('el resumen de victoria separa experiencia y dinero, y ambas caben', () => {
    const [experiencia, dinero] = lineasResumenResultados({
      resultado: 'victoria', experienciaRecibida: 54,
      dineroRecibido: 32, dineroPerdido: 0, dineroTotal: 124, cobrador: 'El posadero',
    });
    expect(experiencia).toBe('Experiencia +54 para cada superviviente');
    expect(dinero).toBe('Dinero +32 monedas (total 124)');
    for (const linea of [experiencia, dinero]) {
      expect(anchoEstimado(linea, 11)).toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
    }
  });

  it('en la derrota cobra quien os recoge, que no es el mismo en todas partes; y en el tren, nadie', () => {
    const derrota = (cobrador: string, dineroPerdido = 12) => lineasResumenResultados({
      resultado: 'derrota', experienciaRecibida: 0, dineroRecibido: 0, dineroPerdido, dineroTotal: 112, cobrador,
    });
    expect(derrota(ZONAS.brumalta.cobrador)).toEqual(['El posadero cobra 12 monedas.', 'Quedan 112 monedas.']);
    expect(derrota(ZONAS.clasificadora.cobrador)[0]).toBe('El café cobra 12 monedas.');
    expect(derrota('El posadero', 0)[0]).toBe('Aquí no cobra nadie.');
  });

  it('la fracción de experiencia se acota entre 0 y 1', () => {
    expect(fraccionExperiencia(0, 0, 40)).toBe(0);
    expect(fraccionExperiencia(20, 0, 40)).toBe(0.5);
    expect(fraccionExperiencia(54, 40, 117)).toBeCloseTo(14 / 77);
    expect(fraccionExperiencia(999, 0, 40)).toBe(1);
  });

  it('el resumen de subida solo lista estadísticas que cambian, antes→después', () => {
    const antes = {
      pvMax: 86, pmMax: 18, corduraMax: 40, fuerza: 14,
      defensa: 8, agilidad: 12, inteligencia: 11, carisma: 12,
    };
    const despues = { ...antes, pvMax: 95, pmMax: 20, fuerza: 16 };
    expect(lineasSubidaStats(antes, despues)).toEqual(['PV 86→95  PM 18→20', 'FUE 14→16']);
    expect(lineasSubidaStats(antes, antes)).toEqual([]);
  });

  it('al subir de nivel se ven todas las estadísticas, sin cortar ninguna', () => {
    const L = RESULTADOS_LAYOUT;
    for (const personaje of partidaNueva().grupo) {
      for (const nivel of [1, 24, 98]) {
        const antes = estadisticasDe({ ...personaje, nivel });
        const lineas = lineasSubidaStats(antes, estadisticasDe({ ...personaje, nivel: nivel + 2 }));
        expect(lineas.join(' ')).toContain('INT');
        expect(lineas.length * L.filaSubidaAlto).toBeLessThanOrEqual(L.filaAlto);
        for (const linea of lineas) {
          expect(anchoEstimado(linea, 9)).toBeLessThanOrEqual(L.subidaAncho);
        }
      }
    }
  });
});

describe('botín de los resultados', () => {
  /** Todas las formas de elegir una cosa de cada lista. */
  const combinar = (listas: string[][]): string[][] =>
    listas.reduce<string[][]>((acc, l) => acc.flatMap((a) => l.map((x) => [...a, x])), [[]]);

  it('nunca se corta, sea lo que sea lo que suelte cada anomalía', () => {
    for (const { anomalias } of Object.values(ENCUENTROS)) {
      const suelta = (id: string) => {
        const { nombre, botin } = ESPECIES[id];
        const piezas = botin.piezas.map((p) => piezaPorId(p)!).map((p) => `${p.nombre} (${nombreDe(p.personajeId)})`);
        return [`Expediente: ${nombre} (99)`, objetoPorId(botin.objeto)!.nombre,
          // El Relojero no suelta piezas.
          piezas.reduce((a, b) => (a.length > b.length ? a : b), '')].filter(Boolean);
      };
      for (const botin of combinar(anomalias.map(suelta))) {
        const texto = textoBotin([...new Set(botin)]);
        expect(texto).not.toContain('…');
        expect(texto.split('\n').every((l) => anchoEstimado(l, 9) <= PANEL_CONTENIDO_ANCHO)).toBe(true);
      }
    }
  });

  it('lo repetido se cuenta en vez de repetirse, y sin nada no dice nada', () => {
    expect(textoBotin(['Poción', 'Tónico de cordura', 'Poción'])).toBe('Botín: Poción ×2 · Tónico de cordura');
    expect(textoBotin([])).toBe('');
  });
});

describe('panel con telón', () => {
  it('se arrima abajo sin salirse del de siempre, y dentro caben su texto y sus celdas', () => {
    for (let celdas = 1; celdas <= CELDAS_PUEBLO; celdas++) {
      const { marco, baja } = panelConTelon(celdas);
      expect(marco.y + marco.alto).toBe(PANEL.y + PANEL.alto);
      expect(marco.y).toBeGreaterThanOrEqual(PANEL.y);
      // La cabecera ocupa lo mismo que en el panel corriente.
      expect(posicionCeldaPueblo(0).y + baja - marco.y).toBe(MENU_PUEBLO.y - PANEL.y);
      expect(posicionCeldaPueblo(celdas - 1).y + baja + MENU_PUEBLO.celdaAlto).toBeLessThanOrEqual(marco.y + marco.alto - 8);
    }
    // Con lo que ofrece la posada, queda a la vista un buen trozo de escena.
    expect(panelConTelon(2).marco.y).toBeGreaterThan(100);
  });
});
