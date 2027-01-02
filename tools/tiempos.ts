/**
 * Cuánto puede durar La Clasificadora: la zona entera jugada sin abrir el
 * juego, con un reloj que separa historia, conversación, exploración,
 * decisiones, combates y repeticiones. Lo lanza `npm run simular -- tiempos`.
 *
 * ES UNA SIMULACIÓN EN PAPEL, NO UNA PARTIDA. Sale del juego lo que se lee,
 * lo que se anda (78 píxeles por segundo, por el camino más corto), los
 * fundidos, lo que sale al paso, las rondas de cada combate (de bots) y lo que
 * tarda en pantalla cada mensaje. Es una SUPOSICIÓN todo lo de `RITMOS`:
 * a qué velocidad se lee, cuánto se duda y cuánto se da vueltas. No cuenta
 * mirar el equipo ni los menús de Grupo.
 *
 * El único dato real con el que contrastarlo: Javi hizo la zona anterior a la
 * ampliación en unos 10 minutos, sabiéndosela. Estas mismas cuentas, con el
 * ritmo `sabido` y aquella versión (41f1b48), daban 9,0.
 */
import { azar, finDe, jugar, type Estilo } from '../src/combate/bots';
import { tiempoLecturaMensaje, tiempoRutina } from '../src/combate/interfaz';
import { esNoticia } from '../src/combate/parte';
import { crearAnomalias } from '../src/combate/combatientes';
import { crearCombate } from '../src/combate/motor';
import { TRAMOS } from '../src/datos/clasificadora';
import { ENCUENTROS } from '../src/datos/encuentros';
import { BUENA, CINTA } from '../src/datos/guion-ciudad';
import { ENIGMAS } from '../src/datos/guion-clasificadora';
import { ANTES_DE_DECIDIR, SALIDAS } from '../src/datos/guion-familia';
import { AUTORIZACION_IMPOSIBLE, DEPOSITO, ETIQUETA_BUENA, RECEPCION, SALA_TAZAS } from '../src/datos/guion-laberinto';
import { HOJAS } from '../src/datos/hojas';
import { MAPAS } from '../src/datos/mapas';
import { PROTOCOLOS } from '../src/datos/protocolos';
import { alAlcance, cosasDe, sePisa } from '../src/historia/cosas';
import { alLlegar, interactuar, trasCombate, type Linea, type Suceso } from '../src/historia/historia';
import { tumoresEn } from '../src/historia/laberinto';
import { alLlegarA, andar } from '../src/mapa/tumores';
import {
  aplicarResultadoCombate, combatientesDesdePartida, descansarEnPosada, empezarZona, enemigosEscalados, estadisticasDe, invocacionesDe,
  nivelMedioGrupo, type Partida,
} from '../src/progreso/progreso';
import { CASILLAS_POR_SEGUNDO } from './laberinto';
import { PLANES, camino, recorrer } from './recorridos';
import { conBot } from './simulador';

export const PARTES = ['historia', 'conversación', 'exploración', 'decisiones', 'combates', 'repeticiones'] as const;
export type Parte = typeof PARTES[number];
/** Las de la ficha de la ampliación, con los minutos de referencia: principales y de desvío. */
export const ETAPAS = {
  'Tren y andén': [3, 2], Campamento: [5, 8], 'Calle industrial': [4, 5], 'Sala y consigna': [6, 4],
  'Incidente intermedio': [5, 0], Mazmorra: [12, 5], 'Jefe y regreso': [5, 0],
} as const;
export type Etapa = keyof typeof ETAPAS;

/** Cómo juega alguien. Todo supuesto. */
export interface Ritmo {
  /** Letras por segundo leyendo, y lo que se tarda en pasar cada caja. */
  letras: number;
  caja: number;
  /** Segundos por cada orden que se da en un combate. */
  orden: number;
  /** Segundos en una pregunta de botones, y ante un acertijo la primera vez. */
  elegir: number;
  pensar: number;
  /** Lo que se anda de más: 1 es ir siempre por el camino más corto. */
  vueltas: number;
}
export const RITMOS: Record<'sabido' | 'normal' | 'tranquilo', Ritmo> = {
  sabido: { letras: 40, caja: 0.3, orden: 2, elegir: 1.5, pensar: 2, vueltas: 1.1 },
  normal: { letras: 17, caja: 0.5, orden: 4, elegir: 4, pensar: 20, vueltas: 1.3 },
  tranquilo: { letras: 12, caja: 0.8, orden: 6, elegir: 7, pensar: 45, vueltas: 1.6 },
};
export type Ruta = 'directa' | 'con-fallos' | 'con-desvios';

/** Del apagado de un mapa al encendido del siguiente. */
const FUNDIDO = 0.5;
const RESULTADOS = 4;
const TIENDA = 40;
const FOTOGRAMA = CASILLAS_POR_SEGUNDO / 30;
/** Lo que mueve la historia o el laberinto: quien se para a mirar todo lo demás, esto lo deja para su momento. */
const DE_PASO = /^(puerta|salida|palanca|compuerta|baul|control|arco|jefe-zona|consigna|torno|escaleras|tren|expediente|maleta-iniciales|bajada|cocina|campamento|muelles|montacargas|sube|cafe|objetos|con-prisa|cama-|casillero|taza$|tetera)/;
const SALIDA_SECTOR: Record<string, string> = { 'sector-recepcion': 'arco', 'sector-cintas': 'compuerta', 'sector-deposito': 'control' };
const INTENTOS_JEFE = 6;

export interface Tiempos {
  partes: Record<Parte, number>;
  etapas: Record<Etapa, number>;
  total: number;
  combates: number;
  rondas: number;
  derrotas: number;
  letras: number;
  casillas: number;
  partida: Partida;
}

const suma = (n: number[]): number => n.reduce((a, b) => a + b, 0);
const textoDe = (l: Linea): string => (typeof l === 'string' ? l : l.texto);

/** Brumalta cerrada por un bot, con el nivel, el dinero y la bolsa que le queden. Una vez por semilla: lleva lo suyo. */
const CERRADAS = new Map<number, Partida>();
function cerrarBrumalta(semilla: number): Partida {
  for (let s = semilla; !CERRADAS.has(semilla); s += 104729) {
    const r = recorrer(PLANES.normal, conBot('contener', false), s);
    if (r.acaba === 'completo') CERRADAS.set(semilla, r.partida);
  }
  return CERRADAS.get(semilla)!;
}

export function medir(ruta: Ruta, ritmo: Ritmo, semilla: number, estilo: Estilo = 'contener'): Tiempos {
  const rng = azar(semilla);
  const buena = (n: number) => `puerta-${ENIGMAS[n].buena + 1}`;
  const mala = (n: number) => `puerta-${((ENIGMAS[n].buena + 1) % ENIGMAS[n].puertas.length) + 1}`;
  let p = empezarZona({ ...cerrarBrumalta(semilla), fase: 'cerrada' }, 'clasificadora');
  let resto = 0;
  let repite = false;
  const leidas = new Set<string>();
  const t: Tiempos = {
    partes: Object.fromEntries(PARTES.map((x) => [x, 0])) as Record<Parte, number>,
    etapas: Object.fromEntries(Object.keys(ETAPAS).map((x) => [x, 0])) as Record<Etapa, number>,
    total: 0, combates: 0, rondas: 0, derrotas: 0, letras: 0, casillas: 0, partida: p,
  };

  const etapa = (): Etapa => {
    if (p.fase === 'resuelta' || p.fase === 'salida' || p.mapa === 'clasificadora') return 'Jefe y regreso';
    if (p.fase === 'archivo' && p.mapa !== 'puesto') return 'Mazmorra';
    if (p.mapa === 'campamento') return 'Campamento';
    if (p.mapa === 'muelles') return 'Calle industrial';
    if (p.mapa === 'cinta') return 'Incidente intermedio';
    return p.mapa === 'vagon' || !p.marcas.includes('torno') ? 'Tren y andén' : 'Sala y consigna';
  };
  const pasa = (parte: Parte, segundos: number) => {
    t.partes[repite ? 'repeticiones' : parte] += segundos;
    t.etapas[etapa()] += segundos;
    t.total += segundos;
  };
  const leer = (texto: string, parte: Parte) => {
    t.letras += texto.length;
    // Lo ya leído se pasa de largo.
    const nuevo = !leidas.has(texto);
    leidas.add(texto);
    pasa(parte, ritmo.caja + (nuevo ? texto.length / ritmo.letras : 0));
  };

  /** Un combate entero, con lo que tarda en pantalla cada mensaje: nadie espera más de lo que tarda en leerlo. */
  const pelear = (encuentro: string): void => {
    const { anomalias, protocolo, presentacion, nivelZona } = ENCUENTROS[encuentro];
    const mensaje = (texto: string) => Math.min(tiempoLecturaMensaje(texto) / 1000, ritmo.caja + texto.length / ritmo.letras);
    let segundos = FUNDIDO + mensaje(presentacion) + mensaje(PROTOCOLOS[protocolo].consejo) + RESULTADOS;
    const inicial = crearCombate(
      combatientesDesdePartida(p), enemigosEscalados(nivelMedioGrupo(p), crearAnomalias(anomalias)), p.inventario, PROTOCOLOS[protocolo],
      p.claves.includes(PROTOCOLOS[protocolo].claveId), p.probados, invocacionesDe(p).map((i) => i.id), { responsable: p.responsable },
    );
    const estado = jugar(inicial, estilo, rng, undefined, (antes, despues, mensajes) => {
      if (!mensajes.length) return;
      const texto = mensajes.join(' ');
      segundos += esNoticia(antes, despues) ? mensaje(texto) : tiempoRutina(texto) / 1000;
    });
    segundos += estado.ronda * ritmo.orden * estado.grupo.length;
    t.combates++;
    t.rondas += estado.ronda;
    pasa('combates', segundos);
    const fin = finDe(estado);
    if (fin === 'limite') throw new Error(`${encuentro} no acaba`);
    p = trasCombate(aplicarResultadoCombate(p, estado, nivelZona, rng).partida, encuentro, estado);
    if (fin === 'derrota') t.derrotas++;
    llegar();
  };

  const contar = (s: Suceso, respuestas: string[]): void => {
    const habla = cosasDe(p).some((c) => c.tipo === 'vecino' && c.nombre === s.nombre);
    for (const l of s.lineas) leer(textoDe(l), typeof l !== 'string' || habla ? 'conversación' : 'historia');
    const cambia = (s.alLeer ?? s.partida).mapa !== p.mapa;
    p = s.alLeer ?? s.partida;
    if (cambia) { pasa('exploración', FUNDIDO); p = { ...p, encuentros: alLlegarA(tumoresEn(p), p.encuentros) }; }
    const { despues } = s;
    switch (despues?.tipo) {
      case undefined: return;
      case 'viaje': llegar(); return;
      case 'paron': case 'silencio':
        if (despues.tipo === 'silencio') pasa('historia', despues.milisegundos / 1000);
        contar(despues.sigue, respuestas); return;
      case 'interviene': tocar(despues.cosa); return;
      case 'combate': pelear(despues.encuentro); return;
      case 'tienda': pasa('decisiones', TIENDA); return;
      case 'posada': p = descansarEnPosada(p).partida; pasa('decisiones', ritmo.elegir); return;
      case 'pregunta': {
        leer(despues.texto, 'decisiones');
        const quiere = respuestas.shift();
        const elegida = quiere === undefined ? despues.opciones.find((o) => o.cancela) : despues.opciones.find((o) => o.texto === quiere);
        if (!elegida || elegida.activo === false) throw new Error(`«${quiere}» no se puede elegir en ${p.mapa}: ${despues.opciones.map((o) => o.texto)}`);
        pasa('decisiones', ritmo.elegir);
        if (elegida.hacer) contar(elegida.hacer(), respuestas);
        return;
      }
      default: return;
    }
  };
  const llegar = (): void => { const s = alLlegar(p); if (s) contar(s, []); };

  /** Anda hasta allí, peleando con lo que salga. */
  const ir = (id: string): void => {
    for (;;) {
      const puntos = camino(p, id);
      const zona = tumoresEn(p);
      let [{ tileX: x, tileY: y }] = puntos;
      let sale: string | undefined;
      let d = 0;
      const cosas = zona ? cosasDe(p) : [];
      for (const punto of puntos.slice(1)) {
        const falta = Math.hypot(punto.tileX - x, punto.tileY - y);
        if (!zona) { d += falta; ({ tileX: x, tileY: y } = punto); continue; }
        for (let hecho = 0; hecho < falta && !sale;) {
          const a = Math.min(FOTOGRAMA, falta - hecho) / falta;
          const hasta = { x: x + (punto.tileX - x) * (hecho / falta + a), y: y + (punto.tileY - y) * (hecho / falta + a) };
          const desde = { x: x + (punto.tileX - x) * (hecho / falta), y: y + (punto.tileY - y) * (hecho / falta) };
          hecho += a * falta; d += a * falta;
          if (cosas.some((c) => alAlcance({ tileX: hasta.x, tileY: hasta.y }, c))) continue;
          const paso = andar(zona, p.encuentros, resto, { x: desde.x + 0.5, y: desde.y + 0.5 }, { x: hasta.x + 0.5, y: hasta.y + 0.5 }, nivelMedioGrupo(p));
          resto = paso.resto;
          p = { ...p, encuentros: paso.cuenta };
          if (paso.sale) {
            sale = paso.sale.encuentro;
            const { casilla } = paso.sale;
            if (sePisa(p, casilla.tileX, casilla.tileY)) p = { ...p, posicion: casilla };
          }
        }
        if (sale) break;
        ({ tileX: x, tileY: y } = punto);
        p = { ...p, posicion: { tileX: x, tileY: y } };
      }
      t.casillas += d;
      pasa('exploración', (d * ritmo.vueltas) / CASILLAS_POR_SEGUNDO);
      if (!sale) { p = { ...p, posicion: puntos[puntos.length - 1] }; return; }
      const { mapa } = p;
      pelear(sale);
      if (p.mapa !== mapa) return;
    }
  };
  /** Va, lo toca y contesta eso a lo que pregunte. Sin respuestas, lo deja. */
  const tocar = (id: string, ...respuestas: string[]): void => {
    const { mapa } = p;
    ir(id);
    if (p.mapa !== mapa) throw new Error(`derrota camino de ${id}`);
    contar(interactuar(p, id, false, rng)!, respuestas);
  };
  const seguir = (...ids: string[]) => ids.forEach((id) => tocar(id));
  /** Todo lo que haya en este sitio que aún no se haya leído, de lo más cercano a lo más lejano. */
  const mirarTodo = (): void => {
    if (ruta !== 'con-desvios') return;
    const vistas = new Set<string>();
    for (;;) {
      const quedan = cosasDe(p).filter((c) => !DE_PASO.test(c.id) && !vistas.has(c.id)).flatMap((c) => {
        const s = interactuar(p, c.id);
        if (!s || (s.despues && s.despues.tipo !== 'pregunta') || s.partida.mapa !== p.mapa) return [];
        if (!s.lineas.some((l) => !leidas.has(textoDe(l))) && s.despues === undefined) return [];
        try { return [{ id: c.id, lejos: camino(p, c.id).length }]; } catch { return []; }
      });
      if (!quedan.length) return;
      const { id } = quedan.reduce((a, b) => (b.lejos < a.lejos ? b : a));
      vistas.add(id);
      tocar(id);
    }
  };
  const acertijo = () => pasa('decisiones', ritmo.pensar);
  /** Desde donde se esté del laberinto, con lo de cada sala ya hecho, hasta ese sitio. */
  const volverA = (mapa: string): void => {
    for (let i = 0; p.mapa !== mapa && i < 20; i++) {
      if (p.mapa === 'puesto') {
        const hasta = ['sector-deposito', 'sector-cintas'].find((s) => p.marcas.includes(`sube-${s}`));
        if (hasta) tocar('escaleras', MAPAS[hasta as 'sector-cintas'].nombre); else tocar('escaleras');
        continue;
      }
      const n = (TRAMOS as readonly string[]).indexOf(p.mapa);
      tocar(n < 0 ? SALIDA_SECTOR[p.mapa] : buena(n));
    }
  };
  /** Fallar, y lo que cueste volver a estar donde se falló. */
  const fallar = (hacer: () => void): void => {
    if (ruta !== 'con-fallos') return;
    const { mapa } = p;
    repite = true;
    hacer();
    volverA(mapa);
    repite = false;
  };
  const pasillo = (n: number): void => {
    tocar('letrero');
    acertijo();
    if (n === 1 || n === 4) fallar(() => tocar(mala(n)));
    tocar(buena(n));
  };
  const cansados = () => p.grupo.some((c) => c.pv < estadisticasDe(c).pvMax * 0.45 || c.cordura < estadisticasDe(c).corduraMax * 0.3);

  // ---------- El tren y el puesto ----------
  llegar();
  mirarTodo();
  tocar('puerta');
  tocar('puerta');
  tocar('torno');
  tocar('hija');
  mirarTodo();
  if (ruta === 'con-desvios') { tocar('puerta-maletas'); mirarTodo(); tocar('salida'); tocar('objetos'); }
  fallar(() => tocar('consigna', 'Maleta verde', 'Una persona', 'Pagar con cordura'));
  tocar('consigna', 'Golpear la taza', 'Maleta parda', 'Una persona', 'Crawly');
  tocar('jefe');
  if (cansados()) tocar('cafe');

  // ---------- El campamento, los muelles y la cinta ----------
  tocar('campamento');
  tocar('con-prisa');
  mirarTodo();
  tocar('salida');
  tocar('muelles');
  mirarTodo();
  if (ruta === 'con-desvios') {
    seguir('salida', 'campamento');
    mirarTodo();
    tocar('madre', SALIDAS.quedarse.texto, ANTES_DE_DECIDIR.firmar);
    mirarTodo();
    seguir('salida', 'muelles');
  }
  tocar('bajada');
  tocar('escaleras');
  mirarTodo();
  acertijo();
  fallar(() => tocar('palanca', CINTA.bultos[BUENA.bulto].nombre, CINTA.bocas[BUENA.boca === 'verde' ? 'roja' : 'verde'].nombre));
  tocar('palanca', CINTA.bultos[BUENA.bulto].nombre, CINTA.bocas[BUENA.boca].nombre);
  tocar('cocina');
  mirarTodo();
  if (cansados()) tocar('cafe');

  // ---------- El laberinto ----------
  tocar('escaleras');
  tocar('casillero');
  mirarTodo();
  acertijo();
  fallar(() => tocar('baul', RECEPCION.etiquetas.loza.texto));
  tocar('baul', RECEPCION.etiquetas[ETIQUETA_BUENA].texto);
  tocar('arco');
  pasillo(0);
  pasillo(1);
  tocar('taza');
  mirarTodo();
  acertijo();
  seguir(...['este', 'oeste', 'este', 'oeste', 'este'].map((lado) => `palanca-${lado}`), 'compuerta', 'compuerta');
  pasillo(2);
  pasillo(3);
  seguir('cama-ramiro', 'cama-benita', 'cama-casilda');
  mirarTodo();
  if (ruta === 'con-desvios') tocar('sala-tazas', SALA_TAZAS.beber, SALA_TAZAS.salir);
  acertijo();
  tocar('control', DEPOSITO.camas[AUTORIZACION_IMPOSIBLE].titulo);
  tocar('control');
  pasillo(4);
  pasillo(5);

  // ---------- El jefe, y al tren ----------
  for (let intento = 0; p.fase === 'archivo'; intento++) {
    if (intento === INTENTOS_JEFE) throw new Error('no puede con el jefe');
    repite = intento > 0;
    if (cansados()) {
      repite = true;
      if (p.mapa !== 'puesto') tocar('jefe-zona', 'Volver al café');
      tocar('cafe');
    }
    volverA('clasificadora');
    repite = intento > 0;
    tocar('jefe-zona', 'Acercarse');
  }
  repite = false;
  mirarTodo();
  if (ruta === 'con-desvios') { tocar('campamento'); mirarTodo(); seguir('salida', 'puerta-maletas'); mirarTodo(); tocar('salida'); }
  seguir('torno', 'maleta-iniciales', 'tren');
  mirarTodo();
  tocar('expediente');
  const hoja = HOJAS.clasificadora(p.desenlace!, p.casos.brumalta!.desenlace);
  for (const l of hoja.narrador) leer(l, 'historia');
  t.partida = p;
  return t;
}

/** La media de varias semillas, y entre qué dos cifras acaban ocho de cada diez. */
export function promediar(ruta: Ruta, ritmo: Ritmo, semillas: number[], estilo?: Estilo): Tiempos & { de: number; a: number } {
  const todos = semillas.map((s) => medir(ruta, ritmo, s, estilo));
  const media = (de: (t: Tiempos) => number) => suma(todos.map(de)) / todos.length;
  const totales = todos.map((t) => t.total).sort((a, b) => a - b);
  return {
    ...todos[0],
    partes: Object.fromEntries(PARTES.map((x) => [x, media((t) => t.partes[x])])) as Record<Parte, number>,
    etapas: Object.fromEntries(Object.keys(ETAPAS).map((x) => [x, media((t) => t.etapas[x as Etapa])])) as Record<Etapa, number>,
    total: media((t) => t.total), combates: media((t) => t.combates), rondas: media((t) => t.rondas), derrotas: media((t) => t.derrotas),
    letras: media((t) => t.letras), casillas: media((t) => t.casillas),
    de: totales[Math.floor(totales.length * 0.1)], a: totales[Math.ceil(totales.length * 0.9) - 1],
  };
}
