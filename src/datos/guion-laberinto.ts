/**
 * Lo que se lee en los tres sectores del laberinto. Los enigmas y los castigos
 * están en guion-clasificadora.ts. Solo texto: cuándo sale cada cosa, en
 * src/historia/laberinto.ts.
 *
 * TODO ESTO ES PROVISIONAL, por validar por Javi. Lo de las uñas parte del
 * ejemplo de tono de la revisión 007. Las frases del trío, en guion-trio.ts.
 */
import type { Frase } from './guion';
import { MEGAFONIA } from './guion-clasificadora';

const megafonia = (texto: string): Frase => ({ quien: MEGAFONIA, texto });

/** La primera llamada del laberinto. Conoce a quien firmó; si no se sabe quién fue, a los tres. */
export const LLAMADA = (firmante: string | null): (string | Frase)[] => [
  'Al pie de las escaleras hay un altavoz. Carraspea antes de que lleguéis al último escalón.',
  megafonia(firmante ? `${firmante}. Su firma ha quedado preciosa. Pase por recepción, que le vamos a hacer otra.`
    : 'Ustedes tres. Pasen por recepción. Ya tenemos la ficha.'),
  'Se calla y espera. Se le oye respirar, por educación.',
];

// ---------- Recepción y clasificación ----------

export type IdEtiqueta = 'nombres' | 'loza' | 'blanco';
export const ETIQUETA_BUENA: IdEtiqueta = 'blanco';

export const RECEPCION = {
  llega: 'Mesas vacías, sellos y pilas de papel. Al fondo, un arco lee en voz alta lo que pasa por debajo.',
  arcoCerrado: [
    'El arco os lee antes de que deis el segundo paso: nombre, apellidos y peso. Baja la barrera.',
    'Junto a las mesas hay un baúl con ruedas. Cabéis detrás los tres, agachados.',
  ],
  pantalla: [
    'NORMA DEL ARCO. «Lo que consta con nombre se archiva.»',
    '«Lo que consta como objeto y respira se archiva dos veces.»',
    '«Lo que no consta no puede estar aquí. Si está, no se ve.»',
  ],
  casillero: [
    'Un casillero con etiquetas ya impresas. Alguien os esperaba: en una están vuestros tres nombres, sin una falta.',
    'Debajo, una que pone LOZA. Y un taco entero en blanco, sin tocar. Cogéis una de cada.',
  ],
  casilleroOtraVez: ['Quedan etiquetas de sobra. La de los nombres se ha vuelto a imprimir.'],
  baulSinEtiquetas: ['Un baúl con ruedas, sin etiqueta. El arco no deja pasar nada que no lleve una. Aunque no ponga nada.'],
  pregunta: '¿Con qué etiqueta pasa el baúl? Vais los tres detrás.',
  etiquetas: {
    nombres: { texto: 'Con vuestros nombres', detalle: 'Impresa antes de que llegarais' },
    loza: { texto: 'LOZA', detalle: 'En la ventanilla coló' },
    blanco: { texto: 'En blanco', detalle: 'No pone nada' },
  } satisfies Record<IdEtiqueta, { texto: string; detalle: string }>,
  resultado: {
    nombres: [megafonia('Fluxor, Pristel, Crawly. Les esperábamos detrás de ese baúl.'), 'La barrera no sube. El baúl vuelve solo, despacio, con los frenos puestos.'],
    loza: ['El arco acerca un micrófono al baúl. Escucha. La loza no respira.', 'Os lo devuelve con una pegatina: «RECLASIFICAR». Al menos no ha mirado detrás.'],
    blanco: ['El lector pasa una vez, dos, tres. «SIN DATOS.» Para lo que no consta no hay procedimiento.', 'La barrera sube para que os vayáis de ahí cuanto antes. El arco se queda apagado.'],
  } satisfies Record<IdEtiqueta, (string | Frase)[]>,
  baulDespues: ['El baúl, al otro lado del arco. En la etiqueta sigue sin poner nada.'],
  sello: [
    'Un sello de goma. Pone DEPÓSITO. La almohadilla está gastada por el centro.',
    'En el borde de la mesa, a boli: «Lo sellado baja. Lo que no lleva sello no ha entrado nunca».',
  ],
  /** El hallazgo: una rareza y algo para llevarse. */
  turnos: [
    'DISPENSADOR DE TURNO. Se mete el dedo y sale con el número impreso en la uña. Papel, cero.',
    'En la repisa hay uñas comidas hasta la carne. Los números siguen en la otra mano. Van por el anular.',
    'Distintivo verde de PEC: «Seis toneladas de papel ahorradas. Gracias por poner la mano».',
  ],
  cajon: ['El cajón de quien atendía: un peine, caramelos pegados y un tónico de cordura sin abrir. Estaba a mano.'],
  cajonVacio: ['Un peine y caramelos. Los caramelos son de 1994.'],
};

// ---------- Cintas transportadoras ----------

export const CINTAS = {
  llega: 'Cintas que salen de una pared y se meten en otra. En la compuerta del fondo hay una báscula y un piloto rojo.',
  palancas: {
    izquierda: 'PALANCA OESTE. «Mueve todo lo que haya a este lado. Un tramo cada vez.»',
    derecha: 'PALANCA ESTE. «Mueve todo lo que haya a este lado. Un tramo cada vez.»',
  },
  noAvanza: 'La cinta da un tirón y se para. Lo de este lado no avanza: o no hay nada, o tiene otra maleta delante.',
  despues: ['La palanca se ha quedado suelta. Las cintas ya van solas.'],
  taza: [
    'Una taza sobre una mesa, atada con cordel. Golpeáis dos veces.',
    'En la maleta azul, el asa salta dos veces. En la roja no se mueve nada.',
  ],
  roja: ['Etiqueta: SU NOMBRE. Así, sin más. Nadie lo cambió por el de nadie. Golpeáis y no contestan.'],
  azul: {
    antes: ['Sin etiqueta. Pesa como una persona, o como muchos libros.'],
    despues: ['Sin etiqueta. Golpeáis dos veces y el asa contesta dos veces. El dueño está dentro.'],
  },
  bascula: {
    vacia: ['COMPUERTA. «Se abre al peso de UNA PERSONA.» La báscula es el tramo de arriba, al oeste. Está vacía.'],
    roja: ['La báscula se lo piensa. «BULTOS: 1. PERSONAS: 0.» La compuerta no se mueve.', 'Lleva nombre, pero dentro no hay nadie.'],
    azul: [
      'La báscula tiembla un poco. «BULTOS: 1. PERSONAS: 1.» El piloto pasa a verde.',
      'La compuerta se abre. Golpeáis la maleta al pasar, para que sepa que habéis pasado. Contesta.',
    ],
  },
  /** El hallazgo: dice lo mismo que la tarjeta del campamento, y más claro. */
  expediente: [
    'Una carpeta caída de la cinta. FAMILIA CLASIFICADA EN 1987. Dentro hay una hoja por año, todas iguales.',
    '«¿Cuánto llevan esperando?» Y debajo, a máquina, año tras año, la misma respuesta: PENDIENTE.',
  ],
};
/** Lo que se enseña en vertical cuando algo se mueve: hay que ver dónde sale. */
export const MIRAR_CINTA = 1100;

// ---------- Depósito de personas ----------

export type IdCama = 'ramiro' | 'benita' | 'casilda';
export const AUTORIZACION_IMPOSIBLE: IdCama = 'casilda';

export const DEPOSITO = {
  llega: 'Literas hasta el techo. Hay gente, maletas y mantas, y desde la puerta no se distinguen. Hablan entre ellos.',
  /** Cada voz llama a otra. Por eso se sabe quién es cada cual sin que nadie diga su propio nombre. */
  camas: {
    ramiro: {
      titulo: 'Ramiro', voz: '«¿Casilda?»',
      texto: [
        'Una voz, desde la litera de arriba: «¿Casilda? ¿Sigues debajo de la manta verde? No la sueltes».',
        'Al pie, una hoja: «AUTORIZACIÓN DE SALIDA. Concedida para mañana». La fecha está corregida once mil veces.',
      ],
    },
    benita: {
      titulo: 'Benita', voz: '«Ramiro, baja la voz.»',
      texto: [
        'Una voz, desde la litera baja: «Ramiro, baja la voz, que desde ahí arriba se te oye todo».',
        'Al pie, una hoja: «AUTORIZACIÓN DE SALIDA. Motivo: error nuestro. En trámite». Lleva un sello de 1994.',
      ],
    },
    casilda: {
      titulo: 'Casilda', voz: '«Benita, no es a ti.»',
      texto: [
        'Una mano, fuera de una manta verde. Y una voz: «Benita, no contestes. No es a ti».',
        'Al pie, una hoja: «PERMISO PREMIUM. Abonado en su totalidad». El importe no cabía y sigue por detrás.',
      ],
    },
  } satisfies Record<IdCama, { titulo: string; voz: string; texto: string[] }>,
  control: [
    'CONTROL DE SALIDA. «Hay tres autorizaciones en la sala. Una no puede existir. Indique titular.»',
    'Sobre la puerta: «Con sello, pase al depósito. Sin sello, no consta que nadie haya entrado».',
  ],
  pregunta: 'Una de las tres autorizaciones no puede existir. ¿De quién es?',
  mal: {
    ramiro: 'El control lo consulta. «Mañana es una fecha válida. Siempre lo es.» La puerta sigue cerrada.',
    benita: 'El control lo consulta. «Error nuestro: conforme. En trámite: conforme.» La puerta sigue cerrada.',
  } satisfies Record<Exclude<IdCama, 'casilda'>, string>,
  bien: [
    '«Permiso abonado: imposible. No hay monedas para pagarlo.» El control anula la deuda, y a ella ni la nombra.',
    'Para corregir un error hay que abrir la puerta. La abre. Detrás, alguien se tapa otra vez con la manta.',
  ],
  taquilla: ['Taquilla 12: un abrigo, media barra de pan de otro siglo y un botiquín precintado. Os lleváis el botiquín.'],
  taquillaVacia: ['Taquilla 12. El abrigo sigue teniendo los bolsillos del revés.'],
};

/** La sala segura. Lo que cura y hasta cuándo, a la vista antes de beber. */
export const SALA_TAZAS = {
  titulo: 'Sala de las tazas',
  texto: (quedan: number) => (quedan ? 'Una mesa puesta, cuatro sillas y nadie. El té quema. Aquí no llega la megafonía.'
    : 'La tetera está vacía. En el asa pone «Café del puesto»: cuando descanséis arriba, alguien volverá a llenarla.'),
  beber: 'Beber una ronda',
  quedan: (n: number, cura: number) => (n ? `+${cura} de cordura a cada uno. Quedan ${n}` : 'No queda té'),
  salir: 'Salir al depósito',
};

export const MONTACARGAS = {
  titulo: 'Montacargas', texto: 'Una plataforma con botones. Solo se encienden los sitios en los que ya habéis estado.',
  puesto: { texto: 'Arriba, al puesto', detalle: 'Al pie de la máquina' },
  escaleras: 'Las escaleras bajan a recepción. Al lado, el montacargas: llega hasta donde hayáis llegado.',
};
