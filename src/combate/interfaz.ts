/**
 * Geometría y ritmo de la interfaz de combate, como datos puros testeables.
 *
 * Nace del playtest en móvil de Javi (2026-12-30): filas de menú de 13 px
 * imposibles de tocar, mensajes que pasaban demasiado rápido y la cordura
 * cortada en el HUD. Aquí quedan fijadas las medidas que lo corrigen para
 * que un cambio futuro no las rompa sin que un test avise.
 */
import { caracteresQueCaben, partirEnLineas } from '../interfaz/paneles';
import { ALTO_LIENZO, ANCHO_LIENZO, type Vista } from '../interfaz/vista';
import { ESTADOS, LISTA_ESTADOS } from '../datos/estados';
import { debilitada } from './motor';
import type { Combatiente } from './tipos';

/** Más no caben en el campo ni en el menú de objetivos (6 celdas con «Volver»). */
export const MAX_ANOMALIAS = 4;

const FILAS_MENU = 3;
const SEPARACION_X = 4;
const SEPARACION_Y = 3;
const CABECERA_MENU = 22;
const BARRA_SUPERIOR = 22;

export interface Caja { x: number; y: number; ancho: number; alto: number }

/**
 * Medidas del combate para una pantalla dada: panel inferior de lado a
 * lado, menú a la izquierda y estado a la derecha.
 *
 * Celdas grandes para el dedo: antes eran filas de 13 px de alto. En
 * 480×270 miden 133×25 (unos 220×42 px CSS en un móvil apaisado); con más
 * ancho se ensanchan y con más alto (tableta, móvil de pie) crecen.
 */
export interface GeometriaCombate {
  vista: Vista;
  panelY: number;
  panelAlto: number;
  menu: Caja;
  estado: Caja;
  celdaAlto: number;
  /**
   * Botón para corregir la orden del personaje anterior, a la derecha del
   * título del menú. El área táctil es mayor que el dibujo: sube sobre el
   * campo de batalla, donde no hay nada que tocar.
   */
  atras: Caja & { tactilY: number; tactilAlto: number };
  /** Campo de batalla, entre la barra de arriba y el panel. */
  campo: { arr: number; aba: number };
}

export function geometriaCombate(vista: Vista): GeometriaCombate {
  const celdaAlto = Math.min(44, 25 + Math.floor((vista.alto - ALTO_LIENZO) / 8));
  const panelAlto = CABECERA_MENU + FILAS_MENU * (celdaAlto + SEPARACION_Y);
  const panelY = vista.aba - panelAlto - 2;
  const estado = { x: vista.der - 190, y: panelY, ancho: 186, alto: panelAlto };
  const menu = { x: vista.izq + 4, y: panelY, ancho: estado.x - 4 - (vista.izq + 4), alto: panelAlto };
  return {
    vista, panelY, panelAlto, menu, estado, celdaAlto,
    atras: {
      x: menu.x + menu.ancho - 86, y: panelY + 3, ancho: 80, alto: 17,
      tactilY: panelY - 10, tactilAlto: 31,
    },
    campo: { arr: vista.arr + BARRA_SUPERIOR, aba: panelY },
  };
}

/**
 * Celdas de un menú de `total` opciones. Con dos columnas caben los nombres
 * largos; con tres, el menú principal. Si sobran filas, crecen de alto.
 * Con `ultimaAncha`, la última ocupa ella sola la fila entera.
 */
export function celdasMenu(g: GeometriaCombate, total: number, columnas = 2, ultimaAncha = false): Caja[] {
  const filas = Math.max(2, Math.ceil(total / columnas));
  const altoTotal = FILAS_MENU * g.celdaAlto + (FILAS_MENU - 1) * SEPARACION_Y;
  const alto = Math.min(g.celdaAlto + 14, Math.floor((altoTotal - (filas - 1) * SEPARACION_Y) / filas));
  const ancho = Math.floor((g.menu.ancho - 12 - (columnas - 1) * SEPARACION_X) / columnas);
  return Array.from({ length: total }, (_, i) => ({
    x: g.menu.x + 6 + (i % columnas) * (ancho + SEPARACION_X),
    y: g.panelY + CABECERA_MENU + Math.floor(i / columnas) * (alto + SEPARACION_Y),
    ancho: ultimaAncha && i === total - 1 ? g.menu.ancho - 12 : ancho,
    alto,
  }));
}

export interface PuestosCombate {
  anomalias: { x: number; y: number }[];
  grupo: { x: number; y: number }[];
  escala: number;
  /** Hacia dónde mira el grupo para tener delante a las anomalías. */
  mira: 'left' | 'up';
  /** Donde acaba el cielo y empieza el suelo. */
  horizonte: number;
}

/**
 * Dónde va cada cual. Apaisado, unos frente a otros a lo ancho de toda la
 * pantalla; de pie, las anomalías arriba y el grupo abajo, más grandes.
 */
export function puestosCombate(g: GeometriaCombate, anomalias: number): PuestosCombate {
  const { vista, campo } = g;
  const altoCampo = campo.aba - campo.arr;
  if (altoCampo > 300) {
    const reparto = (n: number, y: number, salto: number) => Array.from({ length: n }, (_, i) => ({
      x: vista.izq + Math.round(vista.ancho * (i + 0.5) / n), y: Math.round(y + (i % 2 ? salto : 0)),
    }));
    return {
      anomalias: reparto(anomalias, campo.arr + altoCampo * 0.34, anomalias > 2 ? 110 : 40),
      grupo: reparto(3, campo.arr + altoCampo * 0.8, 24),
      escala: 1.6,
      mira: 'up',
      horizonte: Math.round(campo.arr + altoCampo * 0.5),
    };
  }
  // Medidas de diseño (480 de ancho, panel en y 162) estiradas a lo ancho.
  const x = (diseno: number) => vista.izq + Math.round(diseno * vista.ancho / ANCHO_LIENZO);
  const y = (diseno: number) => campo.arr + diseno - BARRA_SUPERIOR + Math.round((altoCampo - 140) * 0.6);
  const disenoAnomalias = (): { x: number; y: number }[] => {
    if (anomalias <= 1) return [{ x: 150, y: 90 }];
    if (anomalias === 2) return [{ x: 86, y: 82 }, { x: 172, y: 108 }];
    const x0 = anomalias === 3 ? 66 : 54;
    const paso = anomalias === 3 ? 88 : 73;
    return Array.from({ length: anomalias }, (_, i) => ({ x: x0 + i * paso, y: i % 2 ? 108 : 74 }));
  };
  return {
    anomalias: disenoAnomalias().map((p) => ({ x: x(p.x), y: y(p.y) })),
    // En diagonal: nadie tapa a nadie y se leen los nombres.
    grupo: [{ x: 436, y: 64 }, { x: 382, y: 88 }, { x: 328, y: 112 }].map((p) => ({ x: x(p.x), y: y(p.y) })),
    escala: 1,
    mira: 'left',
    horizonte: campo.aba - 22,
  };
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

/** Etiquetas de los estados de alguien, para pintarlas a su lado. */
export const etiquetasEstado = (c: Combatiente): { sigla: string; color: number }[] =>
  LISTA_ESTADOS.filter((e) => c.estados[e]).map((e) => ESTADOS[e]);

/**
 * Lo que se lee de una anomalía al elegir objetivo: vida, por cuánto se
 * multiplicaría el golpe si ya se sabe, y si está para sellar. Cabe en
 * 22 letras; si no hay sitio para todo, «agotada» se cae, que ya lo dice
 * su barra dorada.
 */
export function detalleAnomalia(c: Combatiente, afinidad?: number): string {
  const partes = [`PV ${c.pv}/${c.pvMax}`];
  if (afinidad !== undefined && afinidad !== 1) partes.push(`×${String(afinidad).replace('.', ',')}`);
  const entero = [...partes, 'agotada'].join(' · ');
  return debilitada(c) && entero.length <= 22 ? entero : partes.join(' · ');
}

/** Ancho útil de texto en la caja de estado, en píxeles del lienzo. */
export const ANCHO_TEXTO_ESTADO = 186 - 12;

/** Ancho estimado de un texto monospace: 0,6 × tamaño de fuente por carácter. */
export function anchoEstimado(texto: string, tamanoFuente: number): number {
  return texto.length * tamanoFuente * 0.6;
}

/** Texto del panel de mensajes: 12 px con 4 de separación. */
export const FUENTE_MENSAJE = 12;
export const LINEAS_MENSAJE = 4;

/**
 * Junta lo que pasa en una misma orden en el menor número de cajas, sin
 * que ninguna se desborde: una por frase eran cuatro o cinco toques por
 * turno. Cuenta con la pantalla más estrecha, para que girar el móvil a
 * media lectura no corte nada.
 */
export function paginarMensajes(mensajes: string[]): string[] {
  const anchoMinimo = geometriaCombate({
    izq: 0, der: ANCHO_LIENZO, arr: 0, aba: ALTO_LIENZO, ancho: ANCHO_LIENZO, alto: ALTO_LIENZO,
  }).menu.ancho - 20;
  const paginas: string[][] = [];
  let usadas = LINEAS_MENSAJE;
  for (const mensaje of mensajes) {
    const lineas = partirEnLineas(mensaje, caracteresQueCaben(anchoMinimo, FUENTE_MENSAJE));
    for (let i = 0; i < lineas.length; i += LINEAS_MENSAJE) {
      const trozo = lineas.slice(i, i + LINEAS_MENSAJE);
      if (usadas + trozo.length > LINEAS_MENSAJE) { paginas.push([]); usadas = 0; }
      paginas[paginas.length - 1].push(trozo.join(' '));
      usadas += trozo.length;
    }
  }
  return paginas.map((p) => p.join('\n'));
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

/** Lo que se para cada orden de rutina: lo que dura verla. Queda en el parte. */
export const tiempoRutina = (texto: string): number => Math.min(1700, 850 + texto.length * 9);

/** Botón «Parte», en la barra de arriba, entre el Protocolo y la Contención. */
export const cajaParte = (vista: Vista): Caja => ({ x: vista.der - 194, y: vista.arr + 2, ancho: 54, alto: 18 });
