import type { Protocolo } from '../combate/tipos';
import { ACCIONES } from './acciones';

/**
 * Reglas del Protocolo (docs/diseno.md §4). Cada una dice qué orden la
 * rompe mirando el estado del combate; el motor pone la Contención, los
 * avisos y los castigos, y el menú marca con ⚠ lo que la rompería, pero
 * solo si el grupo ya la conoce.
 */
const LISTA: Protocolo[] = [
  {
    id: 'nunca-repitas',
    nombre: 'Nunca repitas',
    resumen: 'Nadie hace lo mismo dos veces seguidas.',
    consejo: 'Que nadie haga lo mismo dos veces seguidas. ⚠ marca lo que se repetiría.',
    pista: (nombre) => `Algo ha contado el gesto de ${nombre}. Lo ha contado dos veces.`,
    claveId: 'clave-nunca-repitas',
    rompe: (orden, estado) => estado.ultimaOrden[orden.actorId]?.clave === orden.clave,
    carga: 20,
    avisos: 1,
    castigo: { fuerza: 2, cordura: 10 },
    textoAviso: (nombre) => `¡${nombre} repite! La anomalía lo cuenta. Esta vez solo avisa.`,
    textoCastigo: (nombre) => `¡${nombre} repite! Las anomalías se enfurecen.`,
  },
  {
    id: 'no-mires',
    nombre: 'No mires directamente',
    resumen: 'Nadie va dos veces seguidas a por la misma.',
    consejo: 'Que nadie vaya dos veces seguidas a por la misma anomalía. ⚠ marca a cuál no. Defender o ayudar también corta la mirada.',
    pista: (nombre) => `La anomalía le devuelve la mirada a ${nombre}. Se ha quedado con su cara.`,
    claveId: 'clave-no-mires',
    rompe: (orden, estado) => orden.objetivoId !== undefined
      && estado.enemigos.some((e) => e.id === orden.objetivoId)
      && estado.ultimaOrden[orden.actorId]?.objetivoId === orden.objetivoId,
    carga: 20,
    avisos: 1,
    castigo: { fuerza: 2, cordura: 10 },
    textoAviso: (nombre) => `¡${nombre} mira demasiado! La anomalía se gira. Esta vez solo avisa.`,
    textoCastigo: (nombre) => `¡${nombre} vuelve a mirar! Las anomalías se enfurecen.`,
  },
  {
    id: 'silencio',
    nombre: 'Silencio en la sala',
    resumen: 'Quien abre la ronda no hace ruido.',
    consejo: 'El primero del grupo en actuar no puede hacer ruido: ni ataques ni frascos. ⚠ marca lo que suena.',
    pista: (nombre) => `El ruido de ${nombre} rompe el silencio con el que empezaba todo.`,
    claveId: 'clave-silencio',
    // Abre la ronda el más rápido de los que quedan, si nadie ha actuado aún.
    rompe: (orden, estado) => {
      if (!ACCIONES[orden.clave]?.ruido) return false;
      if (Object.values(estado.ultimaOrden).some((o) => o.ronda === estado.ronda)) return false;
      const enPie = estado.grupo.filter((c) => c.pv > 0);
      return enPie.every((c) => c.id === orden.actorId
        || c.agilidad < enPie.find((a) => a.id === orden.actorId)!.agilidad
        || (c.agilidad === enPie.find((a) => a.id === orden.actorId)!.agilidad && c.id > orden.actorId));
    },
    carga: 20,
    avisos: 1,
    castigo: { fuerza: 2, cordura: 10 },
    textoAviso: (nombre) => `¡${nombre} hace ruido el primero! Algo levanta la cabeza. Esta vez solo avisa.`,
    textoCastigo: (nombre) => `¡${nombre} rompe el silencio! Las anomalías se enfurecen.`,
  },
  {
    id: 'no-contestes',
    nombre: 'No contestes cuando te nombren',
    corto: 'No contestes',
    resumen: 'Cuando te nombren. Hacer lo que te piden es contestar.',
    consejo: 'La megafonía nombra a uno de vosotros y le pide algo. Que haga cualquier otra cosa. ⚠ marca lo que sería contestar.',
    pista: (nombre) => `Han dicho «${nombre}», y ${nombre} ha hecho justo lo que le pedían.`,
    claveId: 'clave-no-contestes',
    anuncia: true,
    // Las tres cosas a la vez: esa persona, eso y contra eso. Si ya no está en pie, no hay a qué contestar.
    rompe: ({ actorId, clave, objetivoId }, { llamada, congelada, ronda, grupo, enemigos }) => llamada !== null && !congelada
      && llamada.ronda === ronda && llamada.agente === actorId && llamada.clave === clave && llamada.objetivoId === objetivoId
      && [...grupo, ...enemigos].some((c) => c.id === objetivoId && c.pv > 0 && !c.sellada),
    carga: 20,
    avisos: 1,
    // Nadie se enfurece: lo que cuesta es la etiqueta.
    castigo: { fuerza: 0, cordura: 0 },
    textoAviso: (nombre) => `¡${nombre} contesta! Le brota una etiqueta de la muñeca.`,
    textoCastigo: (nombre) => `¡${nombre} contesta otra vez! Queda en archivo: no estará en toda la próxima ronda.`,
  },
];

export const PROTOCOLOS: Record<string, Protocolo> = Object.fromEntries(LISTA.map((p) => [p.id, p]));
