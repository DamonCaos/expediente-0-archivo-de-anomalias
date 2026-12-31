/**
 * Pantalla adaptable, como datos puros testeables.
 *
 * El juego se diseña sobre 480×270, pero el lienzo toma la forma de la
 * pantalla: nunca menos que eso y, lo que sobra, es más escenario en vez de
 * franjas negras (playtest de Javi en móvil: «se queda en medio, muy
 * pequeña»). Un móvil apaisado de 844×340 ve 670×270.
 *
 * Las coordenadas siguen siendo las de diseño: la zona 480×270 queda
 * centrada y la vista dice hasta dónde llega de verdad cada borde. Lo que
 * va pegado a un borde se coloca desde `izq`, `der`, `arr` y `aba`.
 */
export const ANCHO_LIENZO = 480;
export const ALTO_LIENZO = 270;

export interface Vista {
  izq: number;
  der: number;
  arr: number;
  aba: number;
  ancho: number;
  alto: number;
}

/** Lo que se ve con un lienzo de este tamaño, en coordenadas de diseño. */
export function vistaDe(anchoLienzo: number, altoLienzo: number): Vista {
  const ancho = Math.max(ANCHO_LIENZO, Math.floor(anchoLienzo));
  const alto = Math.max(ALTO_LIENZO, Math.floor(altoLienzo));
  const izq = 0 - Math.floor((ancho - ANCHO_LIENZO) / 2);
  const arr = 0 - Math.floor((alto - ALTO_LIENZO) / 2);
  return { izq, der: izq + ancho, arr, aba: arr + alto, ancho, alto };
}

/**
 * Aumento del mapa, siempre entero para no deformar los píxeles: con el
 * móvil de pie sobra tanto alto que el pueblo se vería diminuto.
 */
export function zoomMapa(vista: Vista): number {
  return Math.max(1, Math.floor(Math.min(vista.ancho / 240, vista.alto / ALTO_LIENZO)));
}

/**
 * Límites de la cámara: el mapa y, si la pantalla es mayor que él, lo que
 * falte repartido a los dos lados para que quede centrado. `sobre` es lo que
 * asoma por encima de la primera fila: también se ve.
 */
export function limitesCamara(
  vista: Vista, zoom: number, anchoMapa: number, altoSinAsomar: number, sobre = 0,
): { x: number; y: number; ancho: number; alto: number } {
  const altoMapa = altoSinAsomar + sobre;
  const ancho = Math.max(anchoMapa, Math.ceil(vista.ancho / zoom));
  const alto = Math.max(altoMapa, Math.ceil(vista.alto / zoom));
  return {
    x: 0 - Math.floor((ancho - anchoMapa) / 2),
    y: 0 - sobre - Math.floor((alto - altoMapa) / 2),
    ancho,
    alto,
  };
}
