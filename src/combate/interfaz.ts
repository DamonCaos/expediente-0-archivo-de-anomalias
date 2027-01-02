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
import { nombreExpediente } from '../datos/anomalias';
import { BILLETE_PICADO, ESTADOS, ETIQUETA, LISTA_ESTADOS } from '../datos/estados';
import { invocacionPorId } from '../datos/invocaciones';
import { buscar, debilitada, puedeContestar } from './motor';
import { invocacionPedida, ordenesLegales } from './ordenes';
import type { Combatiente, EstadoMotor, Orden } from './tipos';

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
 * Las `anchas` últimas se reparten la fila de abajo entera.
 */
export function celdasMenu(g: GeometriaCombate, total: number, columnas = 2, anchas = 0): Caja[] {
  const normales = total - anchas;
  const filas = Math.max(2, Math.ceil(normales / columnas) + (anchas ? 1 : 0));
  const altoTotal = FILAS_MENU * g.celdaAlto + (FILAS_MENU - 1) * SEPARACION_Y;
  const alto = Math.min(g.celdaAlto + 14, Math.floor((altoTotal - (filas - 1) * SEPARACION_Y) / filas));
  return Array.from({ length: total }, (_, i) => {
    const abajo = i >= normales;
    const enFila = abajo ? anchas : columnas;
    const ancho = Math.floor((g.menu.ancho - 12 - (enFila - 1) * SEPARACION_X) / enFila);
    return {
      x: g.menu.x + 6 + (abajo ? i - normales : i % columnas) * (ancho + SEPARACION_X),
      y: g.panelY + CABECERA_MENU + (abajo ? filas - 1 : Math.floor(i / columnas)) * (alto + SEPARACION_Y),
      ancho,
      alto,
    };
  });
}

/**
 * La celda a la que se llega desde `i`: de una en una o, si `delta` es una
 * fila entera, a la de abajo o la de arriba. Bajar desde una columna que no
 * llega a la última fila lleva a la última celda, no a la primera.
 */
export function siguienteCelda(i: number, delta: number, total: number): number {
  const fila = (n: number) => Math.floor(n / delta);
  if (delta > 1 && i + delta >= total && fila(i) < fila(total - 1)) return total - 1;
  return (((i + delta) % total) + total) % total;
}

/** Lo que ocupa alguien del grupo desde su puesto, a escala 1: a cada lado y hacia arriba. */
export const MEDIO_CUERPO = 26;
export const ALTO_CABEZA = 47;

/** Donde pisa cada cual, desde su puesto y a escala 1. */
export const PIES = { anomalia: 32, grupo: 22 };

export interface PuestosCombate {
  anomalias: { x: number; y: number }[];
  grupo: { x: number; y: number }[];
  escala: number;
  /** Hacia dónde mira el grupo para tener delante a las anomalías. */
  mira: 'left' | 'up';
  /** Donde acaba el cielo y empieza el suelo: por encima de todos los pies, que nadie flota. */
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
    // El grupo, cerca del panel; las anomalías, a la altura de la calle del
    // fondo mientras quede hueco entre unos y otras para los nombres.
    const yGrupo = campo.aba - Math.max(88, altoCampo * 0.14);
    return conSuelo({
      anomalias: reparto(anomalias, Math.min(campo.arr + altoCampo * 0.44, yGrupo - 211), anomalias > 2 ? 110 : 40),
      grupo: reparto(3, yGrupo, 24),
      escala: 1.6,
      mira: 'up',
    });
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
  return conSuelo({
    anomalias: disenoAnomalias().map((p) => ({ x: x(p.x), y: y(p.y) })),
    // En diagonal: nadie tapa a nadie y se leen los nombres.
    grupo: [{ x: 436, y: 69 }, { x: 382, y: 92 }, { x: 328, y: 115 }].map((p) => ({ x: x(p.x), y: y(p.y) })),
    escala: 1,
    mira: 'left',
  });
}

function conSuelo(p: Omit<PuestosCombate, 'horizonte'>): PuestosCombate {
  const pies = [...p.anomalias.map(({ y }) => y + PIES.anomalia * p.escala), ...p.grupo.map(({ y }) => y + PIES.grupo * p.escala)];
  return { ...p, horizonte: Math.round(Math.min(...pies) - 8 * p.escala) };
}

/** Las tres barras de cada personaje: cuánto miden y cada cuánto empieza una. */
export const BARRA_ESTADO = { ancho: 52, paso: 58 };

/**
 * Estado de un personaje: su nombre y tres cifras, cada una encima de su
 * barra. Con «PV» arriba y «PM» y «COR» debajo, la cifra de cordura caía
 * sobre la barra de PM: cordura 4/40 y, justo debajo, una barra llena.
 * Quien ha caído no grita locura: no puede hacer nada con ella.
 */
export function estadoPersonaje(p: Combatiente, etiquetado = false): { nombre: string; cifras: [string, string, string]; fuente: number } {
  const cifras: [string, string, string] = [
    `PV ${p.pv}/${p.pvMax}`, `PM ${p.pm}/${p.pmMax}`, `COR ${p.cordura}/${p.corduraMax}`,
  ];
  // Con valores de tres cifras hace falta una letra algo menor.
  const caben = cifras.every((c) => anchoEstimado(c, 10) < BARRA_ESTADO.paso);
  const avisos = p.pv > 0 ? `${p.locura ? ' ¡LOCURA!' : ''}${etiquetado ? ' ETIQUETA' : ''}` : '';
  return { nombre: `${p.nombre}${avisos}`, cifras, fuente: caben ? 10 : 9 };
}

/** Etiquetas de los estados de alguien, para pintarlas a su lado. */
export const etiquetasEstado = (c: Combatiente, etiquetados: string[] = []): { sigla: string; color: number; papel?: true }[] => [
  ...(etiquetados.includes(c.id) ? [ETIQUETA] : []),
  ...LISTA_ESTADOS.filter((e) => c.estados[e]).map((e) => ESTADOS[e]),
  // Mientras está en trámite ya se ve; después, queda la marca.
  ...(c.tramitado && !c.esAnomalia && !c.estados.tramite ? [BILLETE_PICADO] : []),
];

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

/** Lo que se lee en una celda del menú, y si se puede elegir. */
export interface TextoCelda { texto: string; detalle?: string; activo: boolean }

/** Quién del grupo ha pedido ya lo que solo se hace una vez por ronda. */
const quienPide = (estado: EstadoMotor, orden?: Orden): string | undefined => buscar(estado, orden?.actorId)?.nombre;

/**
 * Contener, siempre a la vista: cuando no se puede, dice qué falta. Ocupa la
 * fila de abajo entera o, si hay a quién invocar, la mitad.
 */
export function celdaContener(estado: EstadoMotor, previas: Orden[], actorId: string): TextoCelda {
  const media = estado.invocaciones.length > 0;
  const otro = quienPide(estado, previas.find((o) => o.tipo === 'contener'));
  const falta = otro ? `ya lo hace ${otro}` : estado.contencion < 100 ? `barra al ${estado.contencion}%`
    : ordenesLegales(estado, previas, actorId).some((o) => o.tipo === 'contener') ? null
      : media ? 'bájale más la vida' : 'baja su vida hasta la marca';
  if (media) return { texto: falta ? 'Contener' : '★ CONTENER', detalle: falta ?? 'a la agotada', activo: !falta };
  // En una línea: la fila es ancha y así se lee también apagada.
  return { texto: falta ? `Contener · ${falta}` : '★ CONTENER a la anomalía agotada', activo: !falta };
}

/** Invocar, igual: a quién o, si no se puede, por qué. Sin jefes contenidos, no hay celda. */
export function celdaInvocar(estado: EstadoMotor, previas: Orden[], actorId: string): TextoCelda | null {
  const { invocaciones, invocacion, invocada } = estado;
  if (!invocaciones.length) return null;
  const actor = buscar(estado, actorId)!;
  const otro = quienPide(estado, invocacionPedida(estado, previas));
  const falta = invocada ? 'uno por combate' : otro ? `ya llama ${otro}` : invocacion < 100 ? `barra al ${invocacion}%`
    : puedeContestar(actor) ? null : 'pierde el turno';
  // Oyendo voces se le puede ir el turno, y con él la llamada.
  const quien = actor.locura ? 'puede fallar: LOCURA' : invocaciones.length > 1 ? `${invocaciones.length} jefes` : jefeDe(invocaciones[0]);
  return { texto: falta ? 'Invocar' : '★ INVOCAR', detalle: falta ?? quien, activo: !falta };
}

/** El nombre del jefe que hace esa invocación. */
export const jefeDe = (id: string): string => nombreExpediente(invocacionPorId(id)!.especie);

/** Lo que dice la barra de invocación. */
export const textoInvocacion = ({ invocacion, invocada }: EstadoMotor): string =>
  (invocada ? 'Invocación gastada' : invocacion >= 100 ? 'INVOCACIÓN LLENA' : `Invocación ${invocacion}%`);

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

/**
 * Barra de invocación, bajo la de arriba. Solo está si hay a quién invocar.
 * De pie va debajo de la Contención; apaisado, ahí está la cara de Fluxor y
 * se corre a su izquierda, encima de Pristel, que queda más abajo.
 */
export function cajaInvocacion(g: GeometriaCombate): Caja {
  const { vista } = g;
  const caja = { y: vista.arr + 25, ancho: 122, alto: 12 };
  const { grupo, mira, escala } = puestosCombate(g, 1);
  return mira === 'up' ? { ...caja, x: vista.der - 128 }
    : { ...caja, x: Math.min(vista.der - 194, grupo[0].x - MEDIO_CUERPO * escala - 6 - caja.ancho) };
}

/**
 * Lo que pide la megafonía, en dos líneas de 10 px sobre el rótulo del
 * Protocolo, a la izquierda de «Parte»: ni el campo ni los menús la tapan.
 */
export const cajaFranja = (vista: Vista): Caja => ({ x: vista.izq, y: vista.arr, ancho: vista.ancho - 198, alto: 27 });

/** Botón «Parte», en la barra de arriba, entre el Protocolo y la Contención. */
export const cajaParte = (vista: Vista): Caja => ({ x: vista.der - 194, y: vista.arr + 2, ancho: 54, alto: 18 });
