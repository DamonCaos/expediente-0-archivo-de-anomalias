/**
 * Geometría y ritmo de la interfaz de combate, como datos puros testeables.
 *
 * Nace del playtest en móvil de Javi (2026-12-30): filas de menú de 13 px
 * imposibles de tocar, mensajes que pasaban demasiado rápido y la cordura
 * cortada en el HUD. Aquí quedan fijadas las medidas que lo corrigen para
 * que un cambio futuro no las rompa sin que un test avise.
 */
import type { Combatiente } from './tipos';

/** Lienzo del juego. Todo el layout de combate se calcula sobre esto. */
export const ANCHO_LIENZO = 480;
export const ALTO_LIENZO = 270;

/** Panel inferior de combate: menú/mensaje a la izquierda, estado a la derecha. */
export const PANEL_Y = 162;
export const PANEL_ALTO = ALTO_LIENZO - PANEL_Y - 2; // 106
export const CAJA_MENU = { x: 4, ancho: 282 };
export const CAJA_ESTADO = { x: 290, ancho: 186 };

/**
 * Menú en rejilla de 2 columnas con celdas grandes para el dedo.
 * Antes: filas de 13 px de alto a todo el ancho. Ahora: celdas de
 * 133×25 px con separación, que en un móvil apaisado (~800 px CSS de
 * ancho, escala ≈1,66) son unos 220×42 px CSS por opción.
 */
export const MENU_COLUMNAS = 2;
export const CELDA_ANCHO = 133;
export const CELDA_ALTO = 25;
export const CELDA_SEPARACION_X = 4;
export const CELDA_SEPARACION_Y = 3;
export const MENU_X = CAJA_MENU.x + 6;
export const MENU_Y = PANEL_Y + 22;

/**
 * Botón para corregir la orden del personaje anterior, a la derecha del
 * título del menú. El área táctil es mayor que el dibujo: sube sobre el
 * campo de batalla, donde no hay nada que tocar.
 */
export const BOTON_ATRAS = { x: 200, y: PANEL_Y + 3, ancho: 80, alto: 17, tactilY: PANEL_Y - 10, tactilAlto: 31 };

/** Más no caben en el campo ni en el menú de objetivos (6 celdas con «Volver»). */
export const MAX_ANOMALIAS = 4;

/** Dónde se coloca cada anomalía según cuántas haya, sin tapar los nombres. */
export function posicionesAnomalias(total: number): { x: number; y: number }[] {
  if (total <= 1) return [{ x: 150, y: 90 }];
  if (total === 2) return [{ x: 86, y: 82 }, { x: 172, y: 108 }];
  const x0 = total === 3 ? 66 : 54;
  const paso = total === 3 ? 88 : 73;
  return Array.from({ length: total }, (_, i) => ({ x: x0 + i * paso, y: i % 2 ? 108 : 74 }));
}

/** Pies del grupo en el campo de batalla: en zigzag para que se lean los nombres. */
export const POSICIONES_GRUPO = [{ x: 416, y: 52 }, { x: 350, y: 86 }, { x: 416, y: 120 }];

/** Esquina superior izquierda de la celda `indice` del menú. */
export function posicionCeldaMenu(indice: number): { x: number; y: number } {
  const columna = indice % MENU_COLUMNAS;
  const fila = Math.floor(indice / MENU_COLUMNAS);
  return {
    x: MENU_X + columna * (CELDA_ANCHO + CELDA_SEPARACION_X),
    y: MENU_Y + fila * (CELDA_ALTO + CELDA_SEPARACION_Y),
  };
}

/** ¿Cabe un menú de `total` opciones dentro de la caja izquierda? */
export function menuCabeEnCaja(total: number): boolean {
  if (total <= 0) return true;
  const ultima = posicionCeldaMenu(total - 1);
  return (
    ultima.x + CELDA_ANCHO <= CAJA_MENU.x + CAJA_MENU.ancho &&
    ultima.y + CELDA_ALTO <= PANEL_Y + PANEL_ALTO
  );
}

/**
 * Estado de un personaje en dos líneas cortas, para que PV, PM y cordura
 * quepan siempre en la caja derecha (186 px). Antes iba todo en una línea
 * de ~205 px y la cordura se cortaba en pantalla.
 * Con fuente monospace de 10 px cada carácter mide ≈6 px: la línea más
 * larga posible (con locura) son 25 caracteres ≈150 px < 174 útiles.
 */
export function lineasEstado(p: Combatiente): [string, string] {
  const linea1 = `${p.nombre}  PV ${p.pv}/${p.pvMax}${p.locura ? ' ¡LOCURA!' : ''}`;
  const linea2 = `PM ${p.pm}/${p.pmMax}  COR ${p.cordura}/${p.corduraMax}`;
  return [linea1, linea2];
}

/** Ancho útil de texto en la caja de estado, en píxeles del lienzo. */
export const ANCHO_TEXTO_ESTADO = CAJA_ESTADO.ancho - 12;

/** Ancho estimado de un texto monospace: 0,6 × tamaño de fuente por carácter. */
export function anchoEstimado(texto: string, tamanoFuente: number): number {
  return texto.length * tamanoFuente * 0.6;
}

/**
 * Tiempo que un mensaje de combate queda en pantalla si nadie toca:
 * base generosa más tiempo por carácter, con techo. El jugador puede
 * avanzar antes con un toque o tecla; esto solo evita que se pierda
 * información si no toca nada. Antes: 1500 ms fijos para todo el bloque.
 */
export function tiempoLecturaMensaje(texto: string): number {
  return Math.min(6000, Math.max(2400, 1600 + texto.length * 45));
}
