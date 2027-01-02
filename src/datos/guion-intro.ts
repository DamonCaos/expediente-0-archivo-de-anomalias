/**
 * Lo que se lee en la apertura, «Gracias por su colaboración». Texto de Javi,
 * tal cual: aquí no se retoca. Cuándo sale cada cosa y qué se ve mientras
 * está en src/interfaz/intro.ts.
 */
export const LOCUTORA = 'Locutora PEC';

export const INTRO = {
  dentista: { quien: 'Dentista', texto: 'Un poquito más, Mari. Eso es.' },
  vecino: { quien: 'Vecino del segundo B', texto: '¡Mari, cierra la puta boca, que se me escapa el gato!' },
  anomalias: 'En la Tierra llevamos siglos conviviendo con fenómenos que nadie consigue explicar. Los llamamos anomalías.',
  empresa: 'Hace trescientos años contuvimos la primera. Así nació Progreso Equivalente Cerebral.',
  lema: ['PEC', 'Su tranquilidad es asunto nuestro.'],
  protocolo: 'Para volver a casa de una pieza, siga el protocolo.',
  cartel: ['TURNO DE NOCHE', 'NO LE DEVUELVA EL SALUDO'],
  empleo: ['EMPLEO LOCAL', '+1 incorporación'],
  resultados: 'Este año hemos reducido un 98,7 por ciento el número de ciudadanos afectados por anomalías.',
  categorias: ['Ciudadanos', 'Anomalía'],
  clausula: 'Los ciudadanos reclasificados como anomalías dejan de computar como ciudadanos.',
  nombres: ['FLUXOR', 'PRISTEL', 'CRAWLY'],
  buscados: ['FLUXOR · PRISTEL · CRAWLY', 'EXAGENTES · BUSCADOS POR DESERCIÓN'],
  exagentes: 'Estos tres exagentes se adelantan a nuestros equipos y contienen anomalías por su cuenta.',
  armados: 'Se los considera armados y manifiestamente insatisfechos con sus condiciones laborales.',
  gracias: ['GRACIAS POR SU COLABORACIÓN', 'Este mensaje no se puede omitir.'],
  billete: 'Hay que llegar antes que PEC.',
  portada: ['BRUMALTA', 'Población afectada · 100 %', 'Tiempo transcurrido · 1 día', 'Duración de la incidencia · 30 días'],
  manana: 'Brumalta lleva un mes esperando a mañana.',
  titulo: ['EXPEDIENTE 0', 'Archivo de anomalías'],
} as const;
