/**
 * Atajos para recorrer la segunda zona en las pruebas, sin abrir el juego:
 * desde Brumalta cerrada hasta cada punto de la historia, andando de verdad.
 */
import { expect } from 'vitest';
import { crearAnomalias } from '../combate/combatientes';
import { anunciar } from '../combate/llamada';
import { crearCombate } from '../combate/motor';
import type { EstadoMotor } from '../combate/tipos';
import { TRAMOS } from '../datos/clasificadora';
import { ENCUENTROS } from '../datos/encuentros';
import { BUENA, CINTA } from '../datos/guion-ciudad';
import { ENIGMAS } from '../datos/guion-clasificadora';
import { ANTES_DE_DECIDIR, SALIDAS, type Decision } from '../datos/guion-familia';
import { AUTORIZACION_IMPOSIBLE, DEPOSITO, ETIQUETA_BUENA, RECEPCION } from '../datos/guion-laberinto';
import { PROTOCOLOS } from '../datos/protocolos';
import { SECTORES, type IdSector } from '../datos/sectores';
import {
  aplicarResultadoCombate, combatientesDesdePartida, empezarZona, invocacionesDe, partidaNueva, type Partida,
} from '../progreso/progreso';
import { alLlegar, trasCombate, type Opcion, type Suceso } from './historia';
import { recargar, seguir, tocar } from './paseo';
import type { Desenlace } from './tipos';

export const RUTAS: Desenlace[] = ['contencion', 'eliminacion'];
/** Brumalta cerrada, con lo que deja cada final. */
export const cerrada = (fin: Desenlace): Partida => {
  const p = partidaNueva(7);
  return {
    ...p, fase: 'cerrada', mapa: 'tren', posicion: { tileX: 8, tileY: 4 }, desenlace: fin, pistas: ['reloj', 'pauta'],
    resueltos: ['recepcion', 'deposito', 'relojero'], marcas: ['billete-1', 'billete-2'], dinero: 300, claves: ['clave-nunca-repitas'],
    expedientes: fin === 'contencion' ? { archivero: 2, relojero: 1 } : { archivero: 1 },
  };
};
export const enElVagon = (fin: Desenlace = 'contencion') => empezarZona(cerrada(fin), 'clasificadora');

/** Lo que se lee al aparecer, hasta el final, y cómo queda la partida. */
export function leerTodo(s: Suceso | null, partida: Partida): { partida: Partida; lineas: unknown[] } {
  if (!s) return { partida, lineas: [] };
  const despues = s.despues;
  const queda = s.alLeer ?? s.partida;
  const sigue = despues && 'sigue' in despues ? leerTodo(despues.sigue, queda) : { partida: queda, lineas: [] };
  return { partida: sigue.partida, lineas: [...s.lineas, ...sigue.lineas] };
}
export const llegar = (p: Partida) => leerTodo(alLlegar(p), p).partida;
export const leido = (p: Partida, id: string) => leerTodo(tocar(p, id), p).partida;

/** Elige en una pregunta; falla si esa respuesta no está o va apagada. */
export function elegir(s: Suceso, ...textos: string[]): Suceso {
  return textos.reduce((suceso, texto) => {
    const { despues } = suceso;
    if (despues?.tipo !== 'pregunta') throw new Error(`Nadie pregunta: ${texto}`);
    const opcion = despues.opciones.find((o: Opcion) => o.texto === texto);
    expect(opcion, `${texto} entre ${despues.opciones.map((o: Opcion) => o.texto)}`).toBeDefined();
    expect(opcion!.activo ?? true, texto).toBe(true);
    return opcion!.hacer!();
  }, s);
}
/** Un combate de verdad, con su paga y su guardado, acabado como se diga. */
export function pelear(p: Partida, encuentro: string, fin: 'contenida' | 'eliminada' | 'derrota' | 'huida'): Partida {
  const { anomalias, protocolo, nivelZona } = ENCUENTROS[encuentro];
  let e: EstadoMotor = crearCombate(
    combatientesDesdePartida(p), crearAnomalias(anomalias), p.inventario, PROTOCOLOS[protocolo], true, {}, invocacionesDe(p).map((i) => i.id),
    { responsable: p.responsable },
  );
  e = anunciar(e, () => 0.3);
  e.resultado = fin === 'derrota' || fin === 'huida' ? fin : 'victoria';
  for (const x of e.enemigos) { if (fin === 'contenida') x.sellada = true; else if (fin === 'eliminada') x.pv = 0; }
  if (fin === 'derrota') for (const c of e.grupo) c.pv = 0;
  return recargar(trasCombate(aplicarResultadoCombate(p, e, nivelZona).partida, encuentro, e));
}
export const pelearCon = (p: Partida, id: string, encuentro: string, fin: Parameters<typeof pelear>[2] = 'contenida'): Partida => {
  const s = tocar(p, id);
  expect(s.despues).toEqual({ tipo: 'combate', encuentro });
  return pelear(s.partida, encuentro, fin);
};

export const enElPuesto = (fin: Desenlace = 'contencion'): Partida =>
  llegar(seguir(pelearCon(llegar(enElVagon(fin)), 'puerta', 'maleta-ajena'), 'puerta'));
export const trasElTorno = (fin?: Desenlace) => leido(enElPuesto(fin), 'torno');
/** Con la firma puesta y visto cómo PEC se lleva a Varela. */
export const conLlave = (fin?: Desenlace, quien = 'Crawly'): Partida => {
  const firma = elegir(tocar(trasElTorno(fin), 'consigna'), 'Maleta parda', 'Una persona', quien);
  return leerTodo(firma, firma.partida).partida;
};
/** Del puesto al pasillo de la cinta: el campamento, los albaranes y los muelles. */
export const aLaCinta = (p: Partida): Partida => {
  const conAlbaranes = seguir(llegar(seguir(p, 'campamento')), 'con-prisa', 'salida');
  return llegar(seguir(conAlbaranes, 'muelles', 'bajada'));
};
/** La maleta de Varela, por la boca buena, y de vuelta al puesto por la cocina. */
export const desviado = (p: Partida): Partida =>
  seguir(elegir(tocar(p, 'palanca'), CINTA.bultos[BUENA.bulto].nombre, CINTA.bocas[BUENA.boca].nombre).partida, 'cocina');
export const conPalanca = (fin?: Desenlace, como: Parameters<typeof pelear>[2] = 'contenida') =>
  llegar(pelearCon(aLaCinta(alPie(fin)), 'escaleras', 'escaleras', como));
export const alPie = (fin?: Desenlace) => seguir(conLlave(fin), 'jefe', 'hija');
/** Lo que se haga de más en el puesto, con Varela ya a salvo, antes de bajar. */
export type DeMas = (p: Partida) => Partida;
const nada: DeMas = (p) => p;
export const abajo = (fin?: Desenlace, deMas = nada): Partida => llegar(seguir(deMas(desviado(conPalanca(fin))), 'escaleras'));
export const buena = (n: number) => `puerta-${ENIGMAS[n].buena + 1}`;
/** Las palancas que llevan a la báscula la maleta que contesta, por el camino más corto. */
export const PALANCAS = ['este', 'oeste', 'este', 'oeste', 'este'].map((lado) => `palanca-${lado}`);
/** Lo que abre la salida de cada sector, hecho de verdad, sin cruzarla. */
export const ABRIR: Record<IdSector, (p: Partida) => Partida> = {
  'sector-recepcion': (p) => elegir(tocar(seguir(p, 'casillero'), 'baul'), RECEPCION.etiquetas[ETIQUETA_BUENA].texto).partida,
  'sector-cintas': (p) => tocar(PALANCAS.reduce(leido, leido(p, 'taza')), 'compuerta').partida,
  'sector-deposito': (p) => elegir(tocar(seguir(p, 'cama-ramiro', 'cama-benita', 'cama-casilda'), 'control'), DEPOSITO.camas[AUTORIZACION_IMPOSIBLE].titulo).partida,
};
const SALIDA_SECTOR: Record<IdSector, string> = { 'sector-recepcion': 'arco', 'sector-cintas': 'compuerta', 'sector-deposito': 'control' };
export const cruzar = (p: Partida, id: IdSector): Partida => llegar(seguir(ABRIR[id](p), SALIDA_SECTOR[id]));
/** En la sala de ese sector, recién llegado. */
export const enSector = (id: IdSector, fin?: Desenlace, deMas = nada): Partida => {
  const n = SECTORES.indexOf(id);
  return n ? llegar(seguir(enPasillo(2 * n - 1, fin, deMas), buena(2 * n - 1))) : abajo(fin, deMas);
};
/** Ante esa bifurcación, de 0 a 5. */
export const enPasillo = (n: number, fin?: Desenlace, deMas = nada): Partida =>
  (n % 2 ? llegar(seguir(enPasillo(n - 1, fin, deMas), buena(n - 1))) : cruzar(enSector(SECTORES[n / 2], fin, deMas), SECTORES[n / 2]));
export const anteElJefe = (fin?: Desenlace, deMas = nada): Partida =>
  llegar(seguir(enPasillo(TRAMOS.length - 1, fin, deMas), buena(TRAMOS.length - 1)));

// ---------- La familia Ibarra ----------

/** Visto lo del torno, leída la solicitud y oídos los dos, cada uno por su lado; y de vuelta al puesto. */
export const conLosIbarra: DeMas = (p) =>
  seguir(llegar(seguir(leido(p, 'padre'), 'campamento')), 'madre', 'solicitud', 'hija-pequena', 'hijo', 'salida');
/** Con el aviso del equipaje leído, que es lo que hace falta para facturar a nadie. */
export const conAviso: DeMas = (p) => {
  const albaranes = p.marcas.includes('albaranes') ? p : seguir(llegar(seguir(p, 'campamento')), 'con-prisa', 'salida');
  return seguir(albaranes, 'muelles', 'aviso-equipaje', 'salida');
};
/** Lo anterior y la firma. Queda en el puesto. */
export const firmarPor = (d: Decision): DeMas => (p) => {
  const casa = seguir(conAviso(conLosIbarra(p)), 'campamento');
  const firma = elegir(tocar(casa, 'madre'), SALIDAS[d].texto, ANTES_DE_DECIDIR.firmar);
  return seguir(recargar(leerTodo(firma, firma.partida).partida), 'salida');
};

export const resolver = (ruta: Desenlace, fin: Desenlace, deMas = nada): Partida => {
  const p = anteElJefe(ruta, deMas);
  expect(elegir(tocar(p, 'jefe-zona'), 'Acercarse').despues).toEqual({ tipo: 'combate', encuentro: 'burocratico-maximo' });
  return pelear(p, 'burocratico-maximo', fin === 'contencion' ? 'contenida' : 'eliminada');
};
