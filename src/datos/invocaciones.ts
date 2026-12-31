import type { Invocacion } from '../combate/tipos';

/**
 * Lo que cada jefe hace por el grupo si se le contuvo. Un jefe nuevo es una
 * entrada aquí: el motor, el menú, la barra, el Archivo y el guardado la
 * leen de esta lista. Si su efecto no existe todavía, se añade como
 * cualquier otro (`Efecto` en tipos.ts), no en el combate.
 *
 * Nombre y textos del Relojero, provisionales hasta que Javi los valide.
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
  },
];

export const invocacionPorId = (id: string): Invocacion | undefined => INVOCACIONES.find((i) => i.id === id);
