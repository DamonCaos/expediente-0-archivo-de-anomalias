import type { Invocacion } from '../combate/tipos';

/**
 * Lo que cada jefe hace por el grupo si se le contuvo. Un jefe nuevo es una
 * entrada aquí: el motor, el menú, la barra, el Archivo y el guardado la
 * leen de esta lista. Si su efecto no existe todavía, se añade como
 * cualquier otro (`Efecto` en tipos.ts), no en el combate.
 *
 * Textos provisionales hasta que Javi los valide. «Devolver al remitente» es
 * nombre suyo.
 */
export const INVOCACIONES: Invocacion[] = [
  {
    id: 'parar-el-reloj',
    especie: 'relojero',
    nombre: 'Parar el reloj',
    breve: 'todas pierden un turno',
    descripcion: 'Ninguna anomalía actúa ni responde en toda la ronda.',
    texto: 'El Relojero acude y sujeta las agujas.',
    objetivo: 'enemigos',
    efectos: [{ tipo: 'poner-estado', estado: 'detenido', turnos: 1 }],
    congela: true,
  },
  {
    id: 'devolver-al-remitente',
    especie: 'burocratico-maximo',
    nombre: 'Devolver al remitente',
    breve: 'devuelve un golpe',
    descripcion: 'El siguiente golpe a uno solo del grupo le vuelve a quien lo da. Los que van a todos, no.',
    texto: 'La Clasificadora acude y cambia una etiqueta de sitio.',
    objetivo: 'uno-mismo',
    efectos: [{ tipo: 'devolver' }],
  },
];

export const invocacionPorId = (id: string): Invocacion | undefined => INVOCACIONES.find((i) => i.id === id);
