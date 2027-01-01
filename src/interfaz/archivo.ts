/**
 * Lo que el grupo sabe, para «Agentes» (técnicas) y «Archivo»: expedientes de cada
 * anomalía, qué temen, el próximo poder que enseñan y las reglas del
 * Protocolo.
 * Texto puro, con tests; lo pinta MenusMapa.
 */
import type { Invocacion } from '../combate/tipos';
import { ACCIONES } from '../datos/acciones';
import { ESPECIES, nombreExpediente } from '../datos/anomalias';
import { pistasDe } from '../datos/caso';
import { describirAfinidad } from '../datos/elementos';
import { INVOCACIONES } from '../datos/invocaciones';
import { nombreDe, personajePorId } from '../datos/personajes';
import { PROTOCOLOS } from '../datos/protocolos';
import { yaEn } from '../historia/tipos';
import { aprendido, type Aprendizaje, type Partida } from '../progreso/progreso';

export interface FichaArchivo {
  texto: string;
  detalle: string;
  /** Aún no se tiene: se pinta apagada. */
  pendiente?: true;
}

/** «Marea de tinta (Crawly)». */
export const nombrePoder = (p: Aprendizaje): string =>
  `${ACCIONES[p.accion].nombre} (${nombreDe(p.personaje)})`;

/** La línea de la pantalla de resultados: con más de dos, solo dice cuántas. */
export function textoAprendido(nuevas: Aprendizaje[]): string {
  if (!nuevas.length) return '';
  if (nuevas.length > 2) return `¡Se aprenden ${nuevas.length} técnicas! Están en Grupo › Agentes.`;
  return `¡Se aprende ${nuevas.map(nombrePoder).join(' y ')}!`;
}

/** Lo mismo con un jefe recién contenido, si no hay técnicas que contar: su nombre ya va en el botín. */
export const textoInvocable = (nuevas: Invocacion[]): string =>
  (nuevas.length ? `${nombreExpediente(nuevas[0].especie)} ya puede acudir: una vez por combate, con su barra llena.` : '');

/**
 * Lo que sabe hacer un agente y lo que aprenderá subiendo de nivel. Lo de
 * los expedientes no se adelanta aquí: está en el Archivo.
 */
export function fichasTecnicas(partida: Pick<Partida, 'expedientes' | 'grupo'>, personajeId: string): FichaArchivo[] {
  const ficha = personajePorId(personajeId)!;
  const { nivel } = partida.grupo.find((p) => p.id === personajeId)!;
  const sabe = [...ficha.acciones, ...aprendido(partida).filter((a) => a.personaje === personajeId).map((a) => a.accion)];
  return [
    ...sabe.map((clave) => ACCIONES[clave]).map((a) => ({
      texto: a.costePm ? `${a.nombre} · ${a.costePm} PM` : a.nombre, detalle: a.descripcion,
    })),
    ...ficha.aprende.filter((a) => a.nivel > nivel).map((a) => ({
      texto: `Nivel ${a.nivel}: ${ACCIONES[a.accion].nombre}`, detalle: ACCIONES[a.accion].descripcion, pendiente: true,
    })),
  ];
}

/** «Nv 3 · al 5, Poner en trámite», para saber qué se está ganando. */
export function proximaTecnica(personaje: Partida['grupo'][0]): string {
  const proxima = personajePorId(personaje.id)!.aprende.find((a) => a.nivel > personaje.nivel);
  return proxima ? `Próxima técnica, al nivel ${proxima.nivel}: ${ACCIONES[proxima.accion].nombre}` : 'Sabe todas sus técnicas';
}

/**
 * El caso de la zona: lo averiguado y, sin destripar nada, dónde mirar lo
 * que falta. Lo de dentro no se anuncia hasta haber entrado.
 */
export const fichasCaso = (partida: Pick<Partida, 'zona' | 'pistas' | 'fase'>): FichaArchivo[] => pistasDe(partida.zona)
  .filter((p) => partida.pistas.includes(p.id) || p.testimonio || p.aLaVista || yaEn(partida, 'archivo'))
  .map((p) => (partida.pistas.includes(p.id) ? { texto: p.titulo, detalle: p.resumen }
    : { texto: 'Por averiguar', detalle: p.donde, pendiente: true }));

export function fichasArchivo(partida: Pick<Partida, 'expedientes' | 'claves' | 'probados'>): FichaArchivo[] {
  // De lo que no tiene expediente no hay ficha que enseñar, hasta que se la hacen.
  const conFicha = Object.values(ESPECIES).filter((e) => e.clase !== 'Sin expediente' || partida.expedientes[e.id]);
  const anomalias = conFicha.map((e) => {
    const tiene = partida.expedientes[e.id] ?? 0;
    const proximo = e.poderes.find((p) => p.expedientes > tiene);
    const afinidad = describirAfinidad(e.afinidad, partida.probados[e.id] ?? []);
    const acude = tiene > 0 && INVOCACIONES.find((i) => i.especie === e.id);
    return {
      texto: e.numero ? `${e.numero} · ${e.nombre}` : `${nombreExpediente(e.id)} · ${tiene}`,
      detalle: [
        // Lo que hace por el grupo importa más que lo que teme: ya no se le combate.
        acude ? `${acude.nombre}: ${acude.descripcion}` : afinidad && `${afinidad}.`,
        acude ? '' : proximo ? `Con ${proximo.expedientes}: ${nombrePoder(proximo)}.` : e.poderes.length ? 'Ya no enseña más.'
          : `Clase: ${e.clase}${e.numero ? ', hasta hoy' : ''}.`,
      ].filter(Boolean).join(' '),
    };
  });
  const reglas = Object.values(PROTOCOLOS).map((p) => (partida.claves.includes(p.claveId)
    ? { texto: `«${p.corto ?? p.nombre}»`, detalle: p.resumen }
    : { texto: 'Protocolo sin descubrir', detalle: 'Lo dice una nota, o Inspeccionar en combate.' }));
  return [...anomalias, ...reglas];
}
