import type { Accion } from '../combate/tipos';

/**
 * Todo lo que se puede hacer en combate, del grupo y de las anomalías.
 * Una acción nueva es una entrada aquí más su clave en quien la use
 * (personajes.ts o anomalias.ts); el motor no se toca.
 */
const LISTA: Accion[] = [
  // De todos
  { clave: 'atacar', nombre: 'Atacar', tipo: 'atacar', costePm: 0, objetivo: 'enemigo', breve: 'daño', descripcion: 'Golpe básico con el arma equipada.', efectos: [{ tipo: 'dano-fisico', potencia: 1.6 }], ruido: true },
  { clave: 'defender', nombre: 'Defender', tipo: 'defender', costePm: 0, objetivo: 'uno-mismo', breve: 'mitad de daño', descripcion: 'Recibe la mitad de daño hasta su próximo turno.', efectos: [{ tipo: 'defenderse' }], carga: 10 },

  // Fluxor
  { clave: 'golpe-certero', nombre: 'Golpe certero', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'plomo, fuerte', descripcion: 'Ataque físico fuerte de investigador de batalla.', efectos: [{ tipo: 'dano-fisico', potencia: 2.2, elemento: 'plomo' }], ruido: true },
  { clave: 'inspeccionar', nombre: 'Inspeccionar', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'regla y puntos flacos', descripcion: 'Lee a la anomalía: descubre su Protocolo y qué teme, y carga Contención.', efectos: [{ tipo: 'leer-expediente' }], carga: 30 },
  { clave: 'sello', nombre: 'Sello del Archivo', tipo: 'magia', costePm: 4, objetivo: 'enemigo', breve: 'lacre, carga', descripcion: 'Daño de sello oficial y carga más Contención.', efectos: [{ tipo: 'dano-magico', potencia: 1.3, elemento: 'lacre' }], carga: 30 },

  // Pristel
  { clave: 'primeros-auxilios', nombre: 'Primeros auxilios', tipo: 'habilidad', costePm: 0, objetivo: 'aliado', breve: 'cura PV', descripcion: 'Cura PV sin gastar PM.', efectos: [{ tipo: 'curar-pv', base: 22, porInteligencia: 0.5 }] },
  { clave: 'terapia', nombre: 'Terapia de campo', tipo: 'habilidad', costePm: 0, objetivo: 'aliado', breve: 'cura cordura', descripcion: 'Restaura cordura y cura la locura.', efectos: [{ tipo: 'curar-cordura', base: 25 }] },
  { clave: 'curar', nombre: 'Curar', tipo: 'magia', costePm: 5, objetivo: 'aliado', breve: 'cura más PV', descripcion: 'Curación mayor de PV.', efectos: [{ tipo: 'curar-pv', base: 45, porInteligencia: 0.8 }] },
  { clave: 'calma', nombre: 'Calma', tipo: 'magia', costePm: 4, objetivo: 'aliado', breve: 'más cordura', descripcion: 'Restaura mucha cordura y cura la locura.', efectos: [{ tipo: 'curar-cordura', base: 45 }] },

  // Crawly
  { clave: 'alquimia', nombre: 'Frasco alquímico', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'fuego', descripcion: 'Fuego alquímico sin gastar PM.', efectos: [{ tipo: 'dano-magico', potencia: 1.2, elemento: 'fuego' }], ruido: true },
  { clave: 'umbra', nombre: 'Umbra', tipo: 'magia', costePm: 6, objetivo: 'enemigo', breve: 'umbra, alta', descripcion: 'Magia oscura de daño alto.', efectos: [{ tipo: 'dano-magico', potencia: 2, elemento: 'umbra' }] },
  { clave: 'pudrir', nombre: 'Pudrir', tipo: 'magia', costePm: 4, objetivo: 'enemigo', breve: 'umbra, −defensa', descripcion: 'Daño y baja la defensa enemiga.', efectos: [{ tipo: 'dano-magico', potencia: 1.1, elemento: 'umbra' }, { tipo: 'bajar-defensa', cantidad: 3 }] },

  // Aprendidas de los expedientes (campo `poderes` de cada anomalía)
  { clave: 'precinto', nombre: 'Precinto', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'plomo, no remata', descripcion: 'Golpe fuerte que nunca remata: deja a la anomalía lista para sellar.', efectos: [{ tipo: 'dano-fisico', potencia: 2.4, elemento: 'plomo', sinMatar: true }], ruido: true },
  { clave: 'marea-de-tinta', nombre: 'Marea de tinta', tipo: 'magia', costePm: 9, objetivo: 'enemigos', breve: 'tinta, a todas', descripcion: 'Daño a todas las anomalías a la vez.', efectos: [{ tipo: 'dano-magico', potencia: 1.5, elemento: 'tinta' }] },
  { clave: 'respirar-juntos', nombre: 'Respirar juntos', tipo: 'magia', costePm: 7, objetivo: 'grupo', breve: 'cura a todos', descripcion: 'Restaura PV y cordura a todo el grupo.', efectos: [{ tipo: 'curar-pv', base: 14, porInteligencia: 0.5 }, { tipo: 'curar-cordura', base: 15 }] },

  // Anomalías
  { clave: 'susurro', nombre: 'Susurro', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'quita cordura', descripcion: 'Quita cordura.', efectos: [{ tipo: 'quitar-cordura', base: 14, azar: 6, texto: 'oye su nombre en un expediente que no existe' }] },
  { clave: 'salpicadura', nombre: 'Salpicadura', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'tinta, ciega', descripcion: 'Tinta a los ojos: ciega.', efectos: [{ tipo: 'dano-magico', potencia: 0.9, elemento: 'tinta' }, { tipo: 'poner-estado', estado: 'ceguera', turnos: 3 }] },
  { clave: 'estampado', nombre: 'Estampado', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'lacre', descripcion: 'Lacre hirviendo.', efectos: [{ tipo: 'dano-magico', potencia: 1.4, elemento: 'lacre' }] },
  { clave: 'denegado', nombre: 'Denegado', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'lacre, enmudece', descripcion: 'Un sello en la boca: deja sin magias.', efectos: [{ tipo: 'dano-magico', potencia: 0.8, elemento: 'lacre' }, { tipo: 'poner-estado', estado: 'mudez', turnos: 3 }] },
];

export const ACCIONES: Record<string, Accion> = Object.fromEntries(LISTA.map((a) => [a.clave, a]));

/** Lo que cualquiera sabe hacer, esté o no en su ficha. */
export const ACCIONES_COMUNES = ['atacar', 'defender'];
