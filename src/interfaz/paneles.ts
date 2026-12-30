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

export const ANCHO_LIENZO = 480;
export const ALTO_LIENZO = 270;

/** Profundidad de los paneles: por encima de cualquier sprite del pueblo. */
export const PROFUNDIDAD_PANEL = 1000;

/** Panel principal de pueblo (tienda, posada, grupo): casi pantalla completa. */
export const PANEL = { x: 8, y: 8, ancho: 464, alto: 254 };
export const PANEL_CONTENIDO_X = PANEL.x + 16;
export const PANEL_CONTENIDO_ANCHO = PANEL.ancho - 32;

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

/** ¿Cabe un menú de `total` opciones dentro del panel, sin tocar el borde? */
export function menuPuebloCabe(total: number): boolean {
  if (total <= 0) return true;
  const ultima = posicionCeldaPueblo(total - 1);
  return (
    ultima.x + MENU_PUEBLO.celdaAncho <= PANEL.x + PANEL.ancho - 8 &&
    ultima.y + MENU_PUEBLO.celdaAlto <= PANEL.y + PANEL.alto - 8
  );
}

/** Título de celda en una línea que cabe; detalle en hasta dos líneas. */
export function textoCeldaPueblo(titulo: string, detalle?: string): { titulo: string; detalle: string } {
  const anchoTexto = MENU_PUEBLO.celdaAncho - MENU_PUEBLO.margenTexto * 2;
  return {
    titulo: unaLinea(titulo, anchoTexto, MENU_PUEBLO.tituloFuente),
    detalle: detalle ? ajustarTexto(detalle, anchoTexto, MENU_PUEBLO.detalleFuente, 2) : '',
  };
}

// ---------- Pantalla de Grupo ----------

/**
 * Layout de la pantalla de Grupo: tres bloques compactos, pie con
 * dinero/inventario y botones en su propia zona al final. Antes el texto
 * ocupaba hasta ~257 px y los botones (centro 238) tapaban a Crawly.
 */
export const GRUPO_LAYOUT = {
  tituloY: PANEL.y + 10,
  bloqueY: PANEL.y + 34,
  bloqueAlto: 44,
  pieY: PANEL.y + 34 + 3 * 44 + 6, // tras los tres bloques
  botonesY: PANEL.y + PANEL.alto - 30, // centro de los botones
  botonAlto: 38,
  botonAncho: 212,
};

/** ¿El contenido de Grupo termina antes de que empiecen los botones? */
export function grupoSinSolapes(lineasPie: number): boolean {
  const finBloques = GRUPO_LAYOUT.bloqueY + 3 * GRUPO_LAYOUT.bloqueAlto;
  const finPie = GRUPO_LAYOUT.pieY + lineasPie * 13;
  const inicioBotones = GRUPO_LAYOUT.botonesY - GRUPO_LAYOUT.botonAlto / 2;
  return finBloques <= GRUPO_LAYOUT.pieY && finPie <= inicioBotones - 4;
}

// ---------- Pantalla de resultados tras combate ----------

export const RESULTADOS_LAYOUT = {
  tituloY: 14,
  resumenY: 38,
  filaY: 84,
  filaAlto: 46,
  botonY: 242,
  botonAncho: 220,
  botonAlto: 38,
  barraX: 150,
  barraAncho: 190,
  barraAlto: 8,
};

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

export interface EstadisticasComparables {
  pvMax: number; pmMax: number; corduraMax: number;
  fuerza: number; defensa: number; agilidad: number;
  inteligencia: number; carisma: number;
}

const ETIQUETAS_STATS: [keyof EstadisticasComparables, string][] = [
  ['pvMax', 'PV'], ['pmMax', 'PM'], ['corduraMax', 'COR'],
  ['fuerza', 'FUE'], ['defensa', 'DEF'], ['agilidad', 'AGI'],
  ['inteligencia', 'INT'], ['carisma', 'CAR'],
];

/**
 * Resumen de subida de nivel estilo FF: solo las estadísticas que suben,
 * «PV 86→95 · FUE 14→16». Sin subida, cadena vacía.
 */
export function resumenSubidaStats(
  antes: EstadisticasComparables,
  despues: EstadisticasComparables,
): string {
  return ETIQUETAS_STATS
    .filter(([clave]) => despues[clave] !== antes[clave])
    .map(([clave, etiqueta]) => `${etiqueta} ${antes[clave]}→${despues[clave]}`)
    .join(' · ');
}
