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

/** Caja de diálogo: pegada abajo y a lo ancho, sin líneas kilométricas. */
export function cajaDialogo(vista: Vista): { x: number; y: number; ancho: number; alto: number } {
  const ancho = Math.min(vista.ancho - 24, 640);
  return { x: ANCHO_LIENZO / 2 - ancho / 2, y: vista.aba - 74, ancho, alto: 68 };
}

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

/**
 * Layout de la pantalla de Grupo: tres bloques compactos, pie con
 * dinero/inventario, línea de guardado y botones en su propia zona al
 * final, con márgenes entre zonas. Playtest 2026-12-30 (segunda captura
 * de Javi): la línea «Partida guardada automáticamente…» quedaba bajo
 * los botones Cerrar/Borrar. Ahora cada zona termina antes de que
 * empiece la siguiente y todo se lee completo sin scroll: bloques
 * 40..160, pie 164..188, guardado 193..203, botones 220..256.
 */
export const GRUPO_LAYOUT = {
  tituloY: PANEL.y + 8,
  bloqueY: PANEL.y + 32,
  bloqueAlto: 40,
  bloqueLinea2: 13,
  bloqueLinea3: 25,
  pieY: PANEL.y + 32 + 3 * 40 + 4,
  pieLineaAlto: 12,
  guardadaY: PANEL.y + 32 + 3 * 40 + 33,
  botonesY: PANEL.y + PANEL.alto - 24, // centro de los botones
  botonAlto: 36,
  /** Cinco botones: Cerrar, El caso, Agentes, Archivo y Partida. */
  botonAncho: 80,
  botonSeparacion: 8,
};

/** «El caso»: título, objetivo y cuatro pistas por página, encima de los mismos botones. */
export const CASO_LAYOUT = {
  tituloY: PANEL.y + 8, objetivoY: PANEL.y + 27, bloqueY: PANEL.y + 46, bloqueAlto: 41, porPagina: 4,
};

/** La hoja del expediente final: acaba antes de la caja de diálogo y del botón. */
export const HOJA_FINAL = { x: 28, y: 8, ancho: 424, alto: 186, margen: 14, fuente: 10 };

/** ¿El contenido de Grupo termina antes de que empiecen los botones? */
export function grupoSinSolapes(lineasPie: number): boolean {
  const finBloques = GRUPO_LAYOUT.bloqueY + 3 * GRUPO_LAYOUT.bloqueAlto;
  const finPie = GRUPO_LAYOUT.pieY + lineasPie * GRUPO_LAYOUT.pieLineaAlto;
  const finGuardada = GRUPO_LAYOUT.guardadaY + 10;
  const inicioBotones = GRUPO_LAYOUT.botonesY - GRUPO_LAYOUT.botonAlto / 2;
  const finBotones = GRUPO_LAYOUT.botonesY + GRUPO_LAYOUT.botonAlto / 2;
  return (
    finBloques + 4 <= GRUPO_LAYOUT.pieY &&
    finPie + 4 <= GRUPO_LAYOUT.guardadaY &&
    finGuardada + 8 <= inicioBotones &&
    finBotones <= PANEL.y + PANEL.alto - 6
  );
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
      unaLinea(`La posadera cobra ${r.dineroPerdido} monedas.`, ancho, 11),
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
