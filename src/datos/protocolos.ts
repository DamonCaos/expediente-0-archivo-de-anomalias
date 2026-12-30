import type { Protocolo } from '../combate/tipos';

/**
 * Reglas del Protocolo. Cada una dice qué orden la rompe mirando el
 * estado del combate; el motor pone la Contención, los avisos y los
 * castigos, y el menú marca con ⚠ lo que la rompería.
 */
const LISTA: Protocolo[] = [
  {
    id: 'nunca-repitas',
    nombre: 'Nunca repitas',
    consejo: 'Alterna las acciones de cada personaje para cargar la Contención. ⚠ marca la que se repetiría.',
    rompe: (orden, estado) => estado.ultimaOrden[orden.actorId]?.clave === orden.clave,
    carga: 20,
    avisos: 1,
    castigo: { fuerza: 2, cordura: 10 },
    textoAviso: (nombre) => `¡${nombre} repite! La anomalía lo cuenta… Primera ruptura: solo avisa. «Nunca repitas.»`,
    textoCastigo: (nombre, castigo) => `¡${nombre} repite otra vez! Las anomalías se enfurecen (+${castigo.fuerza} fuerza) y su cordura tiembla.`,
  },
];

export const PROTOCOLOS: Record<string, Protocolo> = Object.fromEntries(LISTA.map((p) => [p.id, p]));
