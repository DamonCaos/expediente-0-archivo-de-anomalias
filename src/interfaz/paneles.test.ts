import { describe, expect, it } from 'vitest';
import {
  GRUPO_LAYOUT, MENU_PUEBLO, PANEL, PANEL_CONTENIDO_ANCHO, PROFUNDIDAD_PANEL,
  RESULTADOS_LAYOUT, ajustarTexto, anchoEstimado, fraccionExperiencia,
  grupoSinSolapes, menuPuebloCabe, partirEnLineas, resumenSubidaStats,
  textoCeldaPueblo, unaLinea,
} from './paneles';
import { OBJETOS_TIENDA, CATALOGO_EQUIPO } from '../progreso/progreso';

describe('paneles del pueblo (playtest con capturas de Javi)', () => {
  it('los paneles van por encima de cualquier sprite del pueblo (depth = y)', () => {
    // El mapa de Brumalta tiene ~27 filas de 16 px: depth máximo ~432.
    expect(PROFUNDIDAD_PANEL).toBeGreaterThan(500);
  });

  it('las descripciones de la tienda caben en su celda, en máximo 2 líneas', () => {
    for (const articulo of OBJETOS_TIENDA) {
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
    for (const total of [2, 3, 4, 5]) expect(menuPuebloCabe(total)).toBe(true);
  });

  it('la pantalla de Grupo no solapa contenido y botones', () => {
    expect(grupoSinSolapes(2)).toBe(true);
    const inicioBotones = GRUPO_LAYOUT.botonesY - GRUPO_LAYOUT.botonAlto / 2;
    const finUltimoBloque = GRUPO_LAYOUT.bloqueY + 3 * GRUPO_LAYOUT.bloqueAlto;
    expect(finUltimoBloque).toBeLessThan(inicioBotones);
    expect(GRUPO_LAYOUT.botonesY + GRUPO_LAYOUT.botonAlto / 2)
      .toBeLessThanOrEqual(PANEL.y + PANEL.alto - 8);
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
    expect(RESULTADOS_LAYOUT.barraX + RESULTADOS_LAYOUT.barraAncho).toBeLessThan(456);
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
    expect(resumenSubidaStats(antes, despues)).toBe('PV 86→95 · PM 18→20 · FUE 14→16');
    expect(resumenSubidaStats(antes, antes)).toBe('');
  });
});
