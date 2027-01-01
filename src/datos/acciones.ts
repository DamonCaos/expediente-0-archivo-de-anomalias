import type { Accion } from '../combate/tipos';

/**
 * Todo lo que se puede hacer en combate, del grupo y de las anomalías.
 * Una acción nueva es una entrada aquí más su clave en quien la use
 * (personajes.ts o anomalias.ts); el motor no se toca.
 */
const LISTA: Accion[] = [
  // De todos
  { clave: 'atacar', nombre: 'Atacar', tipo: 'atacar', costePm: 0, objetivo: 'enemigo', breve: 'daño', descripcion: 'Golpe básico, del elemento de su arma.', efectos: [{ tipo: 'dano-fisico', potencia: 1.6, elemento: 'arma' }], ruido: true },
  { clave: 'defender', nombre: 'Defender', tipo: 'defender', costePm: 0, objetivo: 'uno-mismo', breve: 'mitad de daño', descripcion: 'Recibe la mitad de daño hasta su próximo turno.', efectos: [{ tipo: 'defenderse' }], carga: 10 },

  // Fluxor
  { clave: 'golpe-certero', nombre: 'Golpe certero', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'con el arma, fuerte', descripcion: 'Golpe fuerte, del elemento de su arma.', efectos: [{ tipo: 'dano-fisico', potencia: 2.2, elemento: 'arma' }], ruido: true },
  { clave: 'inspeccionar', nombre: 'Inspeccionar', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'regla y puntos flacos', descripcion: 'Descubre su Protocolo y qué teme. Carga más Contención.', efectos: [{ tipo: 'leer-expediente' }], carga: 30 },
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

  // Aprendidas al subir de nivel (campo `aprende` de cada personaje)
  { clave: 'bengala', nombre: 'Bengala', tipo: 'habilidad', costePm: 3, objetivo: 'enemigo', breve: 'fuego, ciega', descripcion: 'Fuego a la cara: ciega 3 turnos.', efectos: [{ tipo: 'dano-magico', potencia: 1.2, elemento: 'fuego' }, { tipo: 'poner-estado', estado: 'ceguera', turnos: 3 }], ruido: true },
  { clave: 'poner-en-tramite', nombre: 'Poner en trámite', tipo: 'magia', costePm: 6, objetivo: 'enemigo', breve: 'pierde un turno', descripcion: 'La anomalía pierde un turno. Solo cuela una vez con cada una.', efectos: [{ tipo: 'poner-estado', estado: 'tramite', turnos: 1 }], carga: 30 },
  { clave: 'alta-medica', nombre: 'Alta médica', tipo: 'magia', costePm: 6, objetivo: 'grupo', breve: 'cura estados', descripcion: 'Quita los estados a todo el grupo y cura algo.', efectos: [{ tipo: 'quitar-estados' }, { tipo: 'curar-pv', base: 8, porInteligencia: 0.3 }] },
  { clave: 'sedante', nombre: 'Sedante', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'la deja sin artes', descripcion: 'Sin daño: durante 3 turnos la anomalía solo puede atacar.', efectos: [{ tipo: 'poner-estado', estado: 'mudez', turnos: 3 }] },
  { clave: 'tinta-negra', nombre: 'Tinta negra', tipo: 'magia', costePm: 5, objetivo: 'enemigo', breve: 'tinta, envenena', descripcion: 'Envenena 4 turnos. El veneno nunca remata.', efectos: [{ tipo: 'dano-magico', potencia: 0.8, elemento: 'tinta' }, { tipo: 'poner-estado', estado: 'veneno', turnos: 4 }] },
  { clave: 'pacto-de-umbra', nombre: 'Pacto de umbra', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'umbra por cordura', descripcion: 'Daño muy alto sin PM. Cuesta 18 de cordura.', efectos: [{ tipo: 'pagar-cordura', cantidad: 18 }, { tipo: 'dano-magico', potencia: 2.4, elemento: 'umbra' }] },

  // Aprendidas de los expedientes (campo `poderes` de cada anomalía)
  { clave: 'precinto', nombre: 'Precinto', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'plomo, no remata', descripcion: 'Golpe fuerte que nunca remata: deja a la anomalía lista para sellar.', efectos: [{ tipo: 'dano-fisico', potencia: 2.4, elemento: 'plomo', sinMatar: true }], ruido: true },
  { clave: 'marea-de-tinta', nombre: 'Marea de tinta', tipo: 'magia', costePm: 9, objetivo: 'enemigos', breve: 'tinta, a todas', descripcion: 'Daño a todas las anomalías a la vez.', efectos: [{ tipo: 'dano-magico', potencia: 1.5, elemento: 'tinta' }] },
  { clave: 'respirar-juntos', nombre: 'Respirar juntos', tipo: 'magia', costePm: 7, objetivo: 'grupo', breve: 'cura a todos', descripcion: 'Restaura PV y cordura a todo el grupo.', efectos: [{ tipo: 'curar-pv', base: 14, porInteligencia: 0.5 }, { tipo: 'curar-cordura', base: 15 }] },

  // Anomalías
  { clave: 'susurro', nombre: 'Susurro', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'quita cordura', descripcion: 'Quita cordura.', efectos: [{ tipo: 'quitar-cordura', base: 14, azar: 6, texto: 'oye su nombre en un expediente que no existe' }] },
  { clave: 'salpicadura', nombre: 'Salpicadura', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'tinta, ciega', descripcion: 'Tinta a los ojos: ciega.', efectos: [{ tipo: 'dano-magico', potencia: 0.9, elemento: 'tinta' }, { tipo: 'poner-estado', estado: 'ceguera', turnos: 3 }] },
  { clave: 'estampado', nombre: 'Estampado', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'lacre', descripcion: 'Lacre hirviendo.', efectos: [{ tipo: 'dano-magico', potencia: 1.4, elemento: 'lacre' }] },
  { clave: 'denegado', nombre: 'Denegado', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'lacre, enmudece', descripcion: 'Un sello en la boca: deja sin magias.', efectos: [{ tipo: 'dano-magico', potencia: 0.8, elemento: 'lacre' }, { tipo: 'poner-estado', estado: 'mudez', turnos: 3 }] },
  { clave: 'aguja', nombre: 'Aguja', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'daño fuerte', descripcion: 'La aguja larga, de punta.', efectos: [{ tipo: 'dano-fisico', potencia: 2.6 }] },
  { clave: 'puntada', nombre: 'Puntada', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'cose la boca', descripcion: 'Una puntada en los labios: deja sin magias.', efectos: [{ tipo: 'dano-fisico', potencia: 1.5 }, { tipo: 'poner-estado', estado: 'mudez', turnos: 2 }] },
  { clave: 'campanada', nombre: 'Campanada', tipo: 'habilidad', costePm: 0, objetivo: 'enemigos', breve: 'a todos, y cordura', descripcion: 'Da una hora que no existe: daño y cordura a todos.', efectos: [{ tipo: 'dano-magico', potencia: 1.2 }, { tipo: 'quitar-cordura', base: 5, azar: 4, texto: 'cuenta una campanada de más' }] },
  // Lo que dura por rondas se pone con 2: lo que queda de esta y la siguiente entera.
  { clave: 'fermentar', nombre: 'Fermentar', tipo: 'habilidad', costePm: 0, objetivo: 'aliado', breve: 'cura a la más herida', descripcion: 'Cura a otra anomalía.', efectos: [{ tipo: 'curar-pv', base: 14 }], anticipo: (n) => `${n} burbujea.` },
  { clave: 'hincharse', nombre: 'Hincharse', tipo: 'habilidad', costePm: 0, objetivo: 'uno-mismo', breve: 'más defensa', descripcion: 'Más defensa hasta el final de la ronda siguiente.', efectos: [{ tipo: 'poner-estado', estado: 'hinchazon', turnos: 2 }], anticipo: (n) => `${n} sube, y sube.` },
  { clave: 'borrar-nombre', nombre: 'Borrar un nombre', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'cordura y mudez', descripcion: 'Quita cordura y deja sin magias.', efectos: [{ tipo: 'quitar-cordura', base: 9, azar: 4, texto: 'no encuentra su nombre en ninguna parte' }, { tipo: 'poner-estado', estado: 'mudez', turnos: 2 }], anticipo: (n) => `La silueta se deshace: ${n} va a borrar algo.` },
  { clave: 'perforar', nombre: 'Perforar', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'pica el billete', descripcion: 'Deja en trámite. Con el billete ya picado, mucho daño.', efectos: [{ tipo: 'dano-fisico', potencia: 0.9 }, { tipo: 'picar-billete', potencia: 2 }], anticipo: (n, a) => `${n} levanta la perforadora hacia ${a}.` },

  // Las del puesto. Textos provisionales.
  { clave: 'mordisco', nombre: 'Mordisco', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'daño fuerte', descripcion: 'Se cierra de golpe.', efectos: [{ tipo: 'dano-fisico', potencia: 2.3 }], anticipo: (n) => `${n} se abre de par en par. Hay más dientes que forro.` },
  { clave: 'lametazo', nombre: 'Lametazo', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'daño, −defensa', descripcion: 'Daño y baja la defensa.', efectos: [{ tipo: 'dano-fisico', potencia: 1.3 }, { tipo: 'bajar-defensa', cantidad: 2 }], anticipo: (n) => `${n} saca la lengua. No se acaba nunca.` },
  { clave: 'recorte', nombre: 'Recorte', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'daño, ciega', descripcion: 'El canto del papel, a los ojos.', efectos: [{ tipo: 'dano-fisico', potencia: 1.4 }, { tipo: 'poner-estado', estado: 'ceguera', turnos: 2 }] },
  // Lo suyo es la cola: da número, se cuela y vuelve a dar número.
  { clave: 'coger-numero', nombre: 'Coger número', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'daño y trámite', descripcion: 'Deja en trámite.', efectos: [{ tipo: 'dano-fisico', potencia: 1.1 }, { tipo: 'poner-estado', estado: 'tramite', turnos: 1 }], anticipo: (n, a) => `${n} le pone un número en la mano a ${a}. Van por el 3.` },
  { clave: 'colarse', nombre: 'Colarse', tipo: 'habilidad', costePm: 0, objetivo: 'uno-mismo', breve: 'más agilidad', descripcion: 'La ronda siguiente actúa antes.', efectos: [{ tipo: 'poner-estado', estado: 'prisa', turnos: 2 }], anticipo: (n) => `${n} mira tres relojes a la vez y se cuela.` },
  // Y lo suyo, el pódcast: consejos que nadie ha pedido y que solo le retratan a él.
  { clave: 'consejo-del-dia', nombre: 'Consejo del día', tipo: 'habilidad', costePm: 0, objetivo: 'enemigos', breve: 'a todos, y cordura', descripcion: 'Lo oyen todos: daño y cordura.', efectos: [{ tipo: 'dano-magico', potencia: 1.1 }, { tipo: 'quitar-cordura', base: 5, azar: 4, texto: 'escucha el episodio entero sin querer' }], anticipo: () => '«Ellas solo miran el dinero. A mí no me mira ninguna, así que tiene que ser eso. Dadle a la campanita.»' },
  { clave: 'hombre-de-alto-valor', nombre: 'Hombre de alto valor', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'daño fuerte', descripcion: 'Un puñetazo con mucha confianza.', efectos: [{ tipo: 'dano-fisico', potencia: 2.4 }], anticipo: () => '«Soy un hombre de alto valor. Lo pone en la taza que me regalé yo.»' },
  { clave: 'ducha-fria', nombre: 'Ducha fría', tipo: 'habilidad', costePm: 0, objetivo: 'uno-mismo', breve: 'más defensa', descripcion: 'Más defensa hasta el final de la ronda siguiente.', efectos: [{ tipo: 'poner-estado', estado: 'hinchazon', turnos: 2 }], anticipo: () => '«Ducha fría a las cuatro de la mañana. Si lloras, es agua. Yo lloro todos los días, y es agua.»' },
  { clave: 'no-me-interrumpas', nombre: 'No me interrumpas', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', breve: 'cordura y mudez', descripcion: 'Quita cordura y deja sin magias.', efectos: [{ tipo: 'quitar-cordura', base: 9, azar: 4, texto: 'intenta contestar y le suben la música' }, { tipo: 'poner-estado', estado: 'mudez', turnos: 2 }], anticipo: (_n, a) => `«${a}, no me interrumpas: esto es un debate conmigo mismo, y voy ganando.»` },
];

export const ACCIONES: Record<string, Accion> = Object.fromEntries(LISTA.map((a) => [a.clave, a]));

/** Lo que cualquiera sabe hacer, esté o no en su ficha. */
export const ACCIONES_COMUNES = ['atacar', 'defender'];
