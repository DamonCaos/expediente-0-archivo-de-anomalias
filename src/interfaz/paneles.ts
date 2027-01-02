/**
 * Geometría y ajuste de texto de los paneles del pueblo y de la pantalla
 * de resultados tras combate, como datos puros testeables.
 *
 * Nace del playtest con capturas de Javi (2026-12-30): en la pantalla de
 * Grupo los botones tapaban las estadísticas de Crawly y el botón Cerrar
 * no reaccionaba; en la tienda las descripciones se salían de las celdas
 * y el pueblo se veía a través del panel, con personajes pintados encima.
 *
 * Causas que esto fija:
 *  - Los sprites del pueblo usan depth = y (hasta ~430) y los paneles
 *    iban a depth 40: los personajes se pintaban ENCIMA del panel.
 *    Ahora los paneles viven en PROFUNDIDAD_PANEL (1000+), opacos.
 *  - Los botones interactivos dentro de un Container con scrollFactor 0
 *    y cámara en movimiento desalinean su zona táctil. Los paneles se
 *    construyen con objetos directos, cada uno scrollFactor 0.
 *  - El texto de celda no tenía ajuste de línea. Aquí se parte en líneas
 *    que caben de verdad, con tests.
 */

import type { Estadisticas, ResultadoCombate } from '../combate/tipos';
import { ANCHO_LIENZO, type Vista } from './vista';

/** Profundidad de los paneles: por encima de cualquier sprite del pueblo. */
export const PROFUNDIDAD_PANEL = 1000;

/**
 * Profundidad del HUD y los controles táctiles: por debajo de los
 * paneles y por encima de los personajes, que usan depth = y.
 */
export const PROFUNDIDAD_HUD = 900;

/** Panel principal de pueblo (tienda, posada, grupo): casi pantalla completa. */
export const PANEL = { x: 8, y: 8, ancho: 464, alto: 254 };
export const PANEL_CONTENIDO_X = PANEL.x + 16;
export const PANEL_CONTENIDO_ANCHO = PANEL.ancho - 32;

/** Lo que no es texto a lo ancho de la caja de diálogo: el margen y el ▼. */
export const MARGEN_DIALOGO = 36;

/** Caja de diálogo: pegada abajo y a lo ancho, sin líneas kilométricas. Con más de dos, crece hacia arriba. */
export function cajaDialogo(vista: Vista, lineas = 2): { x: number; y: number; ancho: number; alto: number } {
  const ancho = Math.min(vista.ancho - 24, 640);
  const alto = 68 + 15 * Math.max(0, lineas - 2);
  return { x: ANCHO_LIENZO / 2 - ancho / 2, y: vista.aba - 6 - alto, ancho, alto };
}

/**
 * En cuántas líneas se parte un diálogo a 11 px, contando los saltos que ya
 * traiga. Con una letra de margen: Phaser cuenta también el espacio que queda al final.
 */
export const lineasDialogo = (texto: string, vista: Vista): number => texto.split('\n')
  .reduce((n, linea) => n + partirEnLineas(linea, caracteresQueCaben(cajaDialogo(vista).ancho - MARGEN_DIALOGO, 11) - 1).length, 0);

/** El título de un botón con detalle debajo, a 9 px: si no cabe y hay alto de sobra, en dos líneas antes que recortado. */
export function tituloCelda(titulo: string, ancho: number, alto: number): string {
  const lineas = partirEnLineas(titulo, caracteresQueCaben(ancho, 9));
  return lineas.length === 2 && alto >= 38 ? lineas.join('\n') : unaLinea(titulo, ancho, 9);
}

/** El mismo texto, partido detrás de `corte` si en esa pantalla no cabe en una línea. */
export const conCorte = (texto: string, corte: string, vista: Vista): string =>
  (lineasDialogo(texto, vista) > 1 ? texto.replace(`${corte} `, `${corte}\n`) : texto);

/** Ancho estimado de un texto monospace: 0,6 × tamaño por carácter. */
export function anchoEstimado(texto: string, tamanoFuente: number): number {
  return texto.length * tamanoFuente * 0.6;
}

/** Caracteres que caben en un ancho dado con fuente monospace. */
export function caracteresQueCaben(anchoPx: number, tamanoFuente: number): number {
  return Math.max(1, Math.floor(anchoPx / (tamanoFuente * 0.6)));
}

/**
 * Parte un texto en líneas que caben en `maxCaracteres`, por palabras.
 * Una palabra más larga que la línea se corta con guion suave (…).
 */
export function partirEnLineas(texto: string, maxCaracteres: number): string[] {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (!limpio) return [];
  const lineas: string[] = [];
  let actual = '';
  for (const palabraCruda of limpio.split(' ')) {
    const palabra = palabraCruda.length > maxCaracteres
      ? `${palabraCruda.slice(0, Math.max(1, maxCaracteres - 1))}…`
      : palabraCruda;
    if (!actual) {
      actual = palabra;
    } else if (actual.length + 1 + palabra.length <= maxCaracteres) {
      actual += ` ${palabra}`;
    } else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

/** Texto ajustado a un ancho en píxeles, con máximo de líneas (… si sobra). */
export function ajustarTexto(
  texto: string,
  anchoPx: number,
  tamanoFuente: number,
  maxLineas = Number.POSITIVE_INFINITY,
): string {
  const maxCaracteres = caracteresQueCaben(anchoPx, tamanoFuente);
  const lineas = partirEnLineas(texto, maxCaracteres);
  if (lineas.length <= maxLineas) return lineas.join('\n');
  const recortadas = lineas.slice(0, maxLineas);
  const ultima = recortadas[maxLineas - 1];
  recortadas[maxLineas - 1] = ultima.endsWith('…')
    ? ultima
    : `${ultima.slice(0, Math.max(1, maxCaracteres - 1)).trimEnd()}…`;
  return recortadas.join('\n');
}

/** Recorta a una sola línea que quepa en el ancho dado. */
export function unaLinea(texto: string, anchoPx: number, tamanoFuente: number): string {
  return ajustarTexto(texto, anchoPx, tamanoFuente, 1);
}

// ---------- Menú de pueblo (tienda / posada / confirmaciones) ----------

/**
 * Rejilla de 2 columnas con celdas altas: título en una línea y detalle
 * en hasta dos líneas ajustadas. Antes celdas de 34 px con el detalle
 * sin partir: «Tenéis 3. Restaura 40 PV en combate.» desbordaba.
 */
export const MENU_PUEBLO = {
  columnas: 2,
  celdaAncho: 212,
  celdaAlto: 46,
  separacionX: 8,
  separacionY: 6,
  x: PANEL_CONTENIDO_X,
  // Título (y 22) + subtítulo de hasta 2 líneas (y 44..68) y rejilla debajo.
  y: PANEL.y + 72,
  tituloFuente: 11,
  detalleFuente: 9,
  margenTexto: 8,
};

export function posicionCeldaPueblo(indice: number): { x: number; y: number } {
  const columna = indice % MENU_PUEBLO.columnas;
  const fila = Math.floor(indice / MENU_PUEBLO.columnas);
  return {
    x: MENU_PUEBLO.x + columna * (MENU_PUEBLO.celdaAncho + MENU_PUEBLO.separacionX),
    y: MENU_PUEBLO.y + fila * (MENU_PUEBLO.celdaAlto + MENU_PUEBLO.separacionY),
  };
}

/**
 * Con telón detrás, el panel mide lo que ocupa y se arrima abajo, para que se
 * vea algo por encima. `baja`, lo que se corre todo respecto al de siempre.
 */
export function panelConTelon(celdas: number): { marco: Caja; baja: number } {
  const ultima = posicionCeldaPueblo(Math.max(0, celdas - 1));
  const alto = Math.min(PANEL.alto, ultima.y + MENU_PUEBLO.celdaAlto + 10 - PANEL.y);
  const baja = PANEL.alto - alto;
  return { marco: { ...PANEL, y: PANEL.y + baja, alto }, baja };
}

/** Celdas que caben en el panel sin tocar el borde. */
export const CELDAS_PUEBLO = 6;

/**
 * Qué se ve de un menú largo. La última opción es siempre la salida
 * («Volver») y está en todas las páginas; el resto va de cuatro en cuatro
 * y queda un hueco para «Más».
 */
export function paginaMenu<T>(items: T[], pagina: number): { visibles: T[]; paginas: number } {
  if (items.length <= CELDAS_PUEBLO) return { visibles: items, paginas: 1 };
  const porPagina = CELDAS_PUEBLO - 2;
  return {
    visibles: items.slice(0, -1).slice(pagina * porPagina, (pagina + 1) * porPagina),
    paginas: Math.ceil((items.length - 1) / porPagina),
  };
}

/**
 * A qué celda va el cursor. ±1: la siguiente o la anterior que se pueda
 * elegir. ±2: la más cercana de la fila de abajo o de arriba, mirando dónde
 * está cada una, que no todas las pantallas tienen dos columnas; si no hay
 * más filas, da la vuelta.
 */
export function siguienteCelda(cajas: Caja[], activas: boolean[], cursor: number, delta: number): number {
  const total = cajas.length;
  if (Math.abs(delta) === 1) {
    for (let n = 1; n <= total; n++) {
      const i = (cursor + delta * n + total * n) % total;
      if (activas[i]) return i;
    }
    return cursor;
  }
  const centro = (c: Caja) => c.x + c.ancho / 2;
  const sentido = Math.sign(delta);
  const desde = cajas[cursor];
  const lejos = (i: number) => {
    const dy = (cajas[i].y - desde.y) * sentido;
    // Las del otro lado, detrás de todas: solo si no queda ninguna delante.
    return (dy > 0 ? dy : dy + 10000) * 1000 + Math.abs(centro(cajas[i]) - centro(desde));
  };
  const otras = cajas.map((_, i) => i).filter((i) => activas[i] && cajas[i].y !== desde.y);
  return otras.reduce((mejor, i) => (mejor === cursor || lejos(i) < lejos(mejor) ? i : mejor), cursor);
}

/** ¿Cabe un menú de `total` opciones dentro del panel, sin tocar el borde? */
export function menuPuebloCabe(total: number): boolean {
  if (total <= 0) return true;
  const ultima = posicionCeldaPueblo(total - 1);
  return (
    ultima.x + MENU_PUEBLO.celdaAncho <= PANEL.x + PANEL.ancho - 8 &&
    ultima.y + MENU_PUEBLO.celdaAlto <= PANEL.y + PANEL.alto - 8
  );
}

/** Título de celda en una línea que cabe; detalle en hasta dos líneas, o una en los botones bajos. */
export function textoCeldaPueblo(
  titulo: string, detalle?: string, { ancho, alto } = { ancho: MENU_PUEBLO.celdaAncho, alto: MENU_PUEBLO.celdaAlto },
): { titulo: string; detalle: string } {
  const anchoTexto = ancho - MENU_PUEBLO.margenTexto * 2;
  return {
    titulo: unaLinea(titulo, anchoTexto, MENU_PUEBLO.tituloFuente),
    detalle: detalle ? ajustarTexto(detalle, anchoTexto, MENU_PUEBLO.detalleFuente, alto < 40 ? 1 : 2) : '',
  };
}

// ---------- Pantalla de Grupo ----------

export interface Caja { x: number; y: number; ancho: number; alto: number }

/**
 * Pantalla de Grupo: una fila por persona, con su retrato; el dinero, si se
 * guarda, y dos filas de botones. Cada zona acaba antes de que empiece la
 * siguiente: filas 38..149, pie 154..176, botones 184..218 y 222..256.
 *
 * Hasta 2026-12-31 había una fila de cinco botones y cambiar de arma estaba
 * a tres pantallas; Equipo y Objetos van ahora los primeros (encargo de Javi).
 */
export const GRUPO_LAYOUT = {
  tituloY: PANEL.y + 8,
  filaY: PANEL.y + 30,
  filaAlto: 38,
  retrato: 34,
  textoX: PANEL_CONTENIDO_X + 44,
  linea2: 16,
  pieY: PANEL.y + 146,
  guardadaY: PANEL.y + 160,
  botonAlto: 34,
  separacion: 4,
};

/** Botones abajo, en filas de `porFila`, a todo el ancho; los de la última fila, pegados al borde. */
export function botonesAbajo(cuantos: number, porFila = 4): Caja[] {
  const { botonAlto: alto, separacion } = GRUPO_LAYOUT;
  const ancho = Math.floor((PANEL_CONTENIDO_ANCHO - separacion * (porFila - 1)) / porFila);
  const filas = Math.ceil(cuantos / porFila);
  const y0 = PANEL.y + PANEL.alto - 6 - filas * alto - (filas - 1) * separacion;
  return Array.from({ length: cuantos }, (_, i) => ({
    x: PANEL_CONTENIDO_X + (i % porFila) * (ancho + separacion),
    y: y0 + Math.floor(i / porFila) * (alto + separacion), ancho, alto,
  }));
}

/**
 * Equipo: a la izquierda, a quién; a la derecha, sus tres ranuras, y debajo
 * «Volver». Todo a la vista: se cambia de persona sin salir de la pantalla.
 */
export function celdasEquipo(personas: number, ranuras: number): Caja[] {
  const [anchoQuien, hueco, alto, y0] = [128, 8, 46, PANEL.y + 58];
  return [
    ...Array.from({ length: Math.max(personas, ranuras) }, (_, i) => [
      { x: PANEL_CONTENIDO_X, y: y0 + i * (alto + 4), ancho: anchoQuien, alto },
      { x: PANEL_CONTENIDO_X + anchoQuien + hueco, y: y0 + i * (alto + 4), ancho: PANEL_CONTENIDO_ANCHO - anchoQuien - hueco, alto },
    ]).flat(),
    ...botonesAbajo(1, 2),
  ];
}

/** Ficha de una persona: retrato y cifras arriba, sus tres piezas debajo y los botones al final. */
export const FICHA_LAYOUT = {
  tituloY: PANEL.y + 8, retrato: { x: PANEL_CONTENIDO_X, y: PANEL.y + 32, ancho: 60, alto: 68 },
  textoX: PANEL_CONTENIDO_X + 74, textoY: PANEL.y + 34, linea: 16,
  piezasY: PANEL.y + 112, piezaAlto: 30,
};

/** Comparar una pieza: una columna por persona afectada, y Confirmar y Cancelar abajo. */
export const CAMBIO_LAYOUT = { tituloY: PANEL.y + 8, avisoY: PANEL.y + 27, columnaY: PANEL.y + 46, linea: 13, hueco: 12, fin: PANEL.y + 206 };

/** Ancho de cada columna de la comparación. */
export const anchoCambio = (columnas: number): number =>
  Math.floor((PANEL_CONTENIDO_ANCHO - CAMBIO_LAYOUT.hueco * (columnas - 1)) / columnas);

/** «El caso»: título, objetivo y cuatro pistas por página, encima de los mismos botones. */
export const CASO_LAYOUT = {
  tituloY: PANEL.y + 8, objetivoY: PANEL.y + 27, bloqueY: PANEL.y + 46, bloqueAlto: 41, porPagina: 4,
};

/** La hoja del expediente final: acaba antes de la caja de diálogo y del botón. */
export const HOJA_FINAL = { x: 28, y: 8, ancho: 424, alto: 186, margen: 14, fuente: 10 };

/** ¿Las zonas de Grupo se suceden sin solaparse ni salir del panel? */
export function grupoSinSolapes(botones: number): boolean {
  const L = GRUPO_LAYOUT;
  const cajas = botonesAbajo(botones);
  return L.tituloY + 18 <= L.filaY
    && L.filaY + 3 * L.filaAlto + 2 <= L.pieY
    && L.pieY + 12 <= L.guardadaY
    && L.guardadaY + 11 <= cajas[0].y
    && cajas.every((c) => c.x + c.ancho <= PANEL.x + PANEL.ancho - 8 && c.y + c.alto <= PANEL.y + PANEL.alto - 6);
}

// ---------- Pantalla de resultados tras combate ----------

/**
 * Cabecera de resultados en líneas separadas, una por zona. Playtest
 * 2026-12-30 (primera captura de Javi): el subtítulo («Expediente
 * cerrado con sello y firma.») y el resumen («Experiencia +54… Dinero
 * +32…») compartían la misma Y y se superponían como texto fantasma.
 * Ahora: título 12, subtítulo 33, experiencia 47, dinero 62, botín 77 (dos
 * líneas: con tres anomalías no cabía en una y se cortaba), filas desde
 * 100 y botón 226..258. Sin textos duplicados detrás.
 *
 * Las estadísticas que suben van en su propia columna, dos por línea:
 * en dos líneas seguidas se cortaban y nunca se veía subir la agilidad,
 * la inteligencia ni el carisma.
 */
export const RESULTADOS_LAYOUT = {
  tituloY: 12,
  subtituloY: 33,
  experienciaY: 47,
  dineroY: 62,
  botinY: 77,
  botinFuente: 9,
  botinLineas: 2,
  filaY: 100,
  filaAlto: 41,
  filaExp: 13,
  filaBarra: 32,
  filaSubida: 0,
  filaSubidaAlto: 10,
  botonY: 242,
  botonAncho: 220,
  botonAlto: 32,
  barraX: 64,
  barraAncho: 226,
  barraAlto: 8,
  subidaX: 306,
  subidaAncho: 150,
};

/** ¿Las zonas de resultados se suceden sin solaparse ni salir del panel? */
export function resultadosSinSolapes(): boolean {
  const L = RESULTADOS_LAYOUT;
  const zonas: [number, number][] = [
    [L.tituloY, L.tituloY + 18],
    [L.subtituloY, L.subtituloY + 11],
    [L.experienciaY, L.experienciaY + 12],
    [L.dineroY, L.dineroY + 12],
    [L.botinY, L.botinY + L.botinLineas * 10],
    [L.filaY, L.filaY + 3 * L.filaAlto],
    [L.botonY - L.botonAlto / 2, L.botonY + L.botonAlto / 2],
  ];
  return zonas.every(([inicio, fin], i) =>
    inicio >= PANEL.y + 4 && fin <= PANEL.y + PANEL.alto - 4 &&
    (i === 0 || zonas[i - 1][1] + 3 <= inicio));
}

export interface ResumenResultados {
  resultado: ResultadoCombate;
  experienciaRecibida: number;
  dineroRecibido: number;
  dineroPerdido: number;
  /** Quién se lo queda: cambia con la zona. */
  cobrador: string;
  dineroTotal: number;
}

/**
 * Las dos líneas del resumen de resultados, separadas: experiencia en
 * una y dinero en otra (antes iban en una sola línea superpuesta al
 * subtítulo). Cada una cabe en el ancho del panel a 11 px.
 */
export function lineasResumenResultados(r: ResumenResultados): [string, string] {
  const ancho = PANEL_CONTENIDO_ANCHO;
  if (r.resultado === 'victoria') {
    return [
      unaLinea(`Experiencia +${r.experienciaRecibida} para cada superviviente`, ancho, 11),
      unaLinea(`Dinero +${r.dineroRecibido} monedas (total ${r.dineroTotal})`, ancho, 11),
    ];
  }
  if (r.resultado === 'derrota') {
    return [
      unaLinea(r.dineroPerdido ? `${r.cobrador} cobra ${r.dineroPerdido} monedas.` : 'Aquí no cobra nadie.', ancho, 11),
      unaLinea(`Quedan ${r.dineroTotal} monedas.`, ancho, 11),
    ];
  }
  return ['Huir también es una decisión.', 'Sin experiencia ni dinero esta vez.'];
}

/** Todo lo encontrado, sin cortar nada: lo repetido se cuenta. */
export function textoBotin(botin: string[]): string {
  if (!botin.length) return '';
  const veces = new Map<string, number>();
  for (const cosa of botin) veces.set(cosa, (veces.get(cosa) ?? 0) + 1);
  const texto = `Botín: ${[...veces].map(([cosa, n]) => (n > 1 ? `${cosa} ×${n}` : cosa)).join(' · ')}`;
  return ajustarTexto(texto, PANEL_CONTENIDO_ANCHO, RESULTADOS_LAYOUT.botinFuente, RESULTADOS_LAYOUT.botinLineas);
}

/** Fracción de progreso de experiencia dentro del nivel actual (0..1). */
export function fraccionExperiencia(
  experiencia: number,
  experienciaNivelActual: number,
  experienciaNivelSiguiente: number,
): number {
  const tramo = experienciaNivelSiguiente - experienciaNivelActual;
  if (tramo <= 0) return 1;
  return Math.min(1, Math.max(0, (experiencia - experienciaNivelActual) / tramo));
}

const ETIQUETAS_STATS: [keyof Estadisticas, string][] = [
  ['pvMax', 'PV'], ['pmMax', 'PM'], ['corduraMax', 'COR'],
  ['fuerza', 'FUE'], ['defensa', 'DEF'], ['agilidad', 'AGI'],
  ['inteligencia', 'INT'], ['carisma', 'CAR'],
];

/**
 * Subida de nivel estilo FF: solo las estadísticas que suben, dos por
 * línea («PV 86→95  PM 18→20»). Sin subida, lista vacía.
 */
export function lineasSubidaStats(
  antes: Estadisticas,
  despues: Estadisticas,
): string[] {
  const cambios = ETIQUETAS_STATS
    .filter(([clave]) => despues[clave] !== antes[clave])
    .map(([clave, etiqueta]) => `${etiqueta} ${antes[clave]}→${despues[clave]}`);
  const lineas: string[] = [];
  for (let i = 0; i < cambios.length; i += 2) lineas.push(cambios.slice(i, i + 2).join('  '));
  return lineas;
}
