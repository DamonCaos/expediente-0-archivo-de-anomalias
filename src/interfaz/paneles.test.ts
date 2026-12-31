import { describe, expect, it } from 'vitest';
import {
  CASO_LAYOUT, CELDAS_PUEBLO, GRUPO_LAYOUT, MARGEN_DIALOGO, MENU_PUEBLO, PANEL, PANEL_CONTENIDO_ANCHO, PROFUNDIDAD_HUD, PROFUNDIDAD_PANEL,
  RESULTADOS_LAYOUT, ajustarTexto, anchoEstimado, cajaDialogo, caracteresQueCaben,
  fraccionExperiencia, grupoSinSolapes, lineasResumenResultados, lineasSubidaStats,
  menuPuebloCabe, paginaMenu, partirEnLineas, resultadosSinSolapes,
  textoBotin, textoCeldaPueblo, unaLinea,
} from './paneles';
import { vistaDe } from './vista';
import { estadisticasDe, partidaNueva } from '../progreso/progreso';
import { ESPECIES } from '../datos/anomalias';
import { ENCUENTROS } from '../datos/encuentros';
import { CATALOGO_EQUIPO, piezaPorId } from '../datos/equipo';
import { OBJETOS, objetoPorId } from '../datos/objetos';
import { nombreDe } from '../datos/personajes';
import { CLAVES, MAPA_BRUMALTA, NPCS, TAM_TILE } from '../datos/brumalta';
import { PISTAS } from '../datos/caso';
import * as GUION from '../datos/guion';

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

  it('los cinco botones de Grupo caben a lo ancho', () => {
    const { botonAncho, botonSeparacion } = GRUPO_LAYOUT;
    expect(5 * botonAncho + 4 * botonSeparacion).toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
    for (const detalle of ['Pistas', 'Equipo', 'Expedientes', 'Título']) {
      expect(anchoEstimado(detalle, 9)).toBeLessThanOrEqual(botonAncho - 12);
    }
  });

  it('en «El caso» cada pista se lee entera, y la página acaba antes de los botones', () => {
    for (const p of PISTAS) {
      for (const texto of [p.resumen, p.donde]) {
        expect(ajustarTexto(texto, PANEL_CONTENIDO_ANCHO, 10, 2), p.id).not.toContain('…');
      }
    }
    expect(CASO_LAYOUT.bloqueY + CASO_LAYOUT.porPagina * CASO_LAYOUT.bloqueAlto)
      .toBeLessThanOrEqual(GRUPO_LAYOUT.botonesY - GRUPO_LAYOUT.botonAlto / 2 + 2);
  });

  it('la pantalla de Grupo no solapa contenido y botones', () => {
    expect(grupoSinSolapes(2)).toBe(true);
    const inicioBotones = GRUPO_LAYOUT.botonesY - GRUPO_LAYOUT.botonAlto / 2;
    const finUltimoBloque = GRUPO_LAYOUT.bloqueY + 3 * GRUPO_LAYOUT.bloqueAlto;
    expect(finUltimoBloque).toBeLessThan(inicioBotones);
    expect(GRUPO_LAYOUT.botonesY + GRUPO_LAYOUT.botonAlto / 2)
      .toBeLessThanOrEqual(PANEL.y + PANEL.alto - 6);
  });

  it('Grupo: la línea de guardado queda entera sobre los botones (captura de Javi)', () => {
    // Antes guardadaY caía dentro de la zona de botones y quedaba tapada.
    const inicioBotones = GRUPO_LAYOUT.botonesY - GRUPO_LAYOUT.botonAlto / 2;
    expect(GRUPO_LAYOUT.guardadaY + 10).toBeLessThanOrEqual(inicioBotones - 8);
    const finPie = GRUPO_LAYOUT.pieY + 2 * GRUPO_LAYOUT.pieLineaAlto;
    expect(finPie + 4).toBeLessThanOrEqual(GRUPO_LAYOUT.guardadaY);
    // La línea de guardado cabe en el ancho de contenido sin recorte.
    const guardada = 'Partida guardada automáticamente en este dispositivo.';
    expect(anchoEstimado(guardada, 9)).toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
    // Cada bloque: sus 3 líneas terminan antes del bloque siguiente.
    expect(GRUPO_LAYOUT.bloqueLinea3 + 10).toBeLessThanOrEqual(GRUPO_LAYOUT.bloqueAlto);
  });

  it('todo lo que se lee en la caja de diálogo cabe en 2 líneas sin pisar el indicador', () => {
    // La caja más estrecha, a 11 px, con una letra de margen: al partir, Phaser
    // cuenta también el espacio que queda a final de línea.
    const maxCaracteres = caracteresQueCaben(cajaDialogo(vistaDe(0, 0)).ancho - MARGEN_DIALOGO, 11) - 1;
    const textosDe = (v: unknown): string[] => (typeof v === 'string' ? [v]
      : v && typeof v === 'object' ? Object.values(v).flatMap(textosDe) : []);
    const lineas = [...NPCS.flatMap((n) => n.dialogo), ...CLAVES.flatMap((c) => c.texto), ...textosDe({ ...GUION })];
    expect(lineas.length).toBeGreaterThan(80);
    for (const linea of lineas) {
      expect(partirEnLineas(linea, maxCaracteres).length).toBeLessThanOrEqual(2);
    }
  });

  it('la línea larga de personaje de Grupo cabe en el ancho de contenido', () => {
    const linea = 'Pristel  Nv 25  EXP 12345 (faltan 678)   PV 234/234  PM 123/123  COR 123/123';
    expect(anchoEstimado(unaLinea(linea, PANEL_CONTENIDO_ANCHO, 10), 10))
      .toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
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
      dineroRecibido: 32, dineroPerdido: 0, dineroTotal: 124,
    });
    expect(experiencia).toBe('Experiencia +54 para cada superviviente');
    expect(dinero).toBe('Dinero +32 monedas (total 124)');
    for (const linea of [experiencia, dinero]) {
      expect(anchoEstimado(linea, 11)).toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
    }
    const derrota = lineasResumenResultados({
      resultado: 'derrota', experienciaRecibida: 0,
      dineroRecibido: 0, dineroPerdido: 12, dineroTotal: 112,
    });
    expect(derrota[0]).toContain('12');
    expect(derrota[1]).toContain('112');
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
