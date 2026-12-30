import type { Accion } from '../combate/tipos';

/**
 * Todo lo que se puede hacer en combate, del grupo y de las anomalías.
 * Una acción nueva es una entrada aquí más su clave en quien la use
 * (personajes.ts o anomalias.ts); el motor no se toca.
 */
const LISTA: Accion[] = [
  { clave: 'atacar', nombre: 'Atacar', tipo: 'atacar', costePm: 0, objetivo: 'enemigo', descripcion: 'Golpe básico con el arma equipada.', efectos: [{ tipo: 'dano-fisico', potencia: 1.6 }] },

  // Fluxor
  { clave: 'golpe-certero', nombre: 'Golpe certero', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', descripcion: 'Ataque físico fuerte de investigador de batalla.', efectos: [{ tipo: 'dano-fisico', potencia: 2.2 }] },
  { clave: 'inspeccionar', nombre: 'Inspeccionar', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', descripcion: 'Lee a la anomalía: revela datos y carga Contención.', efectos: [{ tipo: 'leer-expediente' }], carga: 30 },
  { clave: 'sello', nombre: 'Sello del Archivo', tipo: 'magia', costePm: 4, objetivo: 'enemigo', descripcion: 'Daño de sello oficial y carga Contención.', efectos: [{ tipo: 'dano-magico', potencia: 1.3 }], carga: 30 },

  // Pristel
  { clave: 'primeros-auxilios', nombre: 'Primeros auxilios', tipo: 'habilidad', costePm: 0, objetivo: 'aliado', descripcion: 'Cura PV sin gastar PM.', efectos: [{ tipo: 'curar-pv', base: 22, porInteligencia: 0.5 }] },
  { clave: 'terapia', nombre: 'Terapia de campo', tipo: 'habilidad', costePm: 0, objetivo: 'aliado', descripcion: 'Restaura cordura y cura la locura.', efectos: [{ tipo: 'curar-cordura', base: 25 }] },
  { clave: 'curar', nombre: 'Curar', tipo: 'magia', costePm: 5, objetivo: 'aliado', descripcion: 'Curación mayor de PV.', efectos: [{ tipo: 'curar-pv', base: 45, porInteligencia: 0.8 }] },
  { clave: 'calma', nombre: 'Calma', tipo: 'magia', costePm: 4, objetivo: 'aliado', descripcion: 'Restaura mucha cordura y cura la locura.', efectos: [{ tipo: 'curar-cordura', base: 45 }] },

  // Crawly
  { clave: 'alquimia', nombre: 'Frasco alquímico', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', descripcion: 'Daño alquímico sin gastar PM.', efectos: [{ tipo: 'dano-magico', potencia: 1.2 }] },
  { clave: 'umbra', nombre: 'Umbra', tipo: 'magia', costePm: 6, objetivo: 'enemigo', descripcion: 'Magia oscura de daño alto.', efectos: [{ tipo: 'dano-magico', potencia: 2 }] },
  { clave: 'pudrir', nombre: 'Pudrir', tipo: 'magia', costePm: 4, objetivo: 'enemigo', descripcion: 'Daño y baja la defensa enemiga.', efectos: [{ tipo: 'dano-magico', potencia: 1.1 }, { tipo: 'bajar-defensa', cantidad: 3 }] },

  // Anomalías
  { clave: 'susurro', nombre: 'Susurro', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', descripcion: 'Quita cordura.', efectos: [{ tipo: 'quitar-cordura', base: 14, azar: 6, texto: 'oye su nombre en un expediente que no existe' }] },
  { clave: 'estampado', nombre: 'Estampado', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', descripcion: 'Daño de sello viviente.', efectos: [{ tipo: 'dano-magico', potencia: 1.4 }] },
];

export const ACCIONES: Record<string, Accion> = Object.fromEntries(LISTA.map((a) => [a.clave, a]));
