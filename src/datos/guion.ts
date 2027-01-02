/**
 * Lo que se lee en Brumalta. Solo texto: cuándo sale cada cosa está
 * en src/historia/historia.ts.
 *
 * De Fluxor, Pristel y Crawly solo hay frases literales de Javi
 * (docs/diseno.md §3): lo demás lo cuenta el narrador, y sus secretos y
 * relaciones no se tocan. Los desenlaces son una propuesta por validar.
 */

/** La frase del revisor es la misma, letra por letra, todas las veces. */
export const FRASE_REVISOR = 'Billetes, por favor. El tren de las seis sesenta y seis sale a su hora.';

/** La fecha de siempre, y la del expediente del grupo: diez años justos después. */
export const FECHA_BILLETE = '14 · 11 · 87';
export const FECHA_EXPEDIENTE = '14 · 11 · 97';

export const FLUXOR_AL_FONDO = 'Vamos, esto no va a quedar así, te aseguro que llegaré al fondo del asunto.';
export const PRISTEL_ADELANTE = 'Sigamos adelante, mindfulness y paso firme.';
export const CRAWLY_NI_CON_UN_PALO = '¿Qué cojones? No toco eso ni con un palo por wifi.';

/** Una intervención: `quien` es un id de personajes.ts o, si no es del grupo, su nombre tal cual. */
export interface Frase {
  quien: string;
  texto: string;
  /** El texto es una cifra que se escribe sola (src/interfaz/cifras.ts) y acaba en esto. Un toque la completa. */
  cifras?: string;
  /** Si no cabe en una línea, se parte detrás de estas palabras y no donde caiga. */
  corte?: string;
}

/**
 * Lo primero que se lee al empezar: quiénes son y a qué van. Texto de Javi,
 * tal cual; una caja por intervención. Al acabar, el revisor pide el billete.
 */
export const CONVERSACION_TREN: Frase[] = [
  { quien: 'fluxor', texto: '¿Alguien puede repetirme qué hacemos aquí?' },
  { quien: 'crawly', texto: 'Lo dice el informe, ¿no lo has leído?' },
  { quien: 'fluxor', texto: '¿En serio crees que he tenido tiempo? Llevo semanas redactando un resumen de aquel tipo que sangraba ácido, ¿te lo cuento?' },
  { quien: 'pristel', texto: 'Tiempo, justo eso que aquí en este pueblucho tienen de sobra. Parece ser que alguien dice que están como congelados.' },
  { quien: 'crawly', texto: 'Más bien detenidos. El tiempo es como un sitio más y a ellos les han puesto el freno.' },
  { quien: 'fluxor', texto: '¿Algo así como los votantes de derechas?' },
  { quien: 'pristel', texto: 'Parece ser que hace un par de meses apareció una de estas anomalías, un relojero que parece ser controla el tiempo.' },
  { quien: 'fluxor', texto: 'Pues habrá que darle cuerda a hostias.' },
  { quien: 'crawly', texto: 'Sabes que hay que contener todo lo que se pueda. Hay que sacar información de esas... cosas.' },
];

export const TREN = {
  puertaSinPicar: ['Entre estaciones no se abre. Al fondo del vagón, el revisor está picando billetes.'],
  billete1: [
    `El revisor pica el billete. Un agujero. Fecha: ${FECHA_BILLETE}.`,
    'Luego echa a andar hacia la puerta, al final del vagón.',
  ],
  tunel: 'El tren entra en un túnel. Se apagan las luces.',
  billete2: [
    'Pica el billete. Ahora tiene dos agujeros. Nadie recuerda haber oído el segundo.',
    'Por la ventanilla pasa una farola. Es la misma que antes del túnel.',
  ],
  /** Entre un billete y otro, si se intenta salir. */
  puertaRevisor: ['El revisor está delante de la puerta. Quiere ver los billetes. Otra vez.'],
  revisorDespues: ['Ya están picados. Dos veces. ¿No?'],
  asiento: ['Un asiento vacío. Alguien ha dejado el hueco caliente.'],
  bajar: ['El tren frena sin hacer ruido. En el andén, un cartel: BRUMALTA.'],
};

export const PUEBLO = {
  reloj: [
    'Las agujas marcan las seis y sesenta y seis. Ni tiemblan.',
    'Debajo, una placa: «RELOJ OFICIAL. Entrada del personal del Archivo Municipal: 6:66».',
    'Esperáis un minuto entero. El minuto no llega.',
  ],
  panadera: [
    'Buenos días. O tardes. Aquí ya no se sabe.',
    'Horneé para el funeral de mañana. Llevo un mes horneando para el funeral de mañana.',
    'Sale del Archivo, a las seis sesenta y seis. Lo pone el encargo. Ayer también lo ponía.',
    'Si ves al Relojero, dile que el pan se enfría. Como todo lo demás, supongo.',
  ],
  nino: [
    '¡Sois vosotros! Os dibujé ayer. Y anteayer. Siempre salís igual.',
    'En mi dibujo hay un señor con muchos relojes. Él no sale igual nunca.',
    'Es dentro del Archivo, a las seis sesenta y seis.',
    'Dice que si repetís lo mismo dos veces, se enfada. Yo no repito. Yo no repito.',
  ],
  ninoRegalo: 'Quedáoslo. Cuando sus agujas van al revés, vuelve el rato de antes. Yo lo veo venir un poco antes que los demás.',
  revisor: [
    FRASE_REVISOR,
    FRASE_REVISOR,
    'Perdone… ¿le he dicho ya lo del tren? Es que hoy todo suena a eco.',
  ],
  puertaCerrada: [
    'ARCHIVO MUNICIPAL. La puerta no tiene pomo: tiene un reloj de fichar, parado.',
    '«Personal, a la hora oficial. No se abre sin dos testimonios que coincidan en la hora.»',
  ],
  puertaAbre: [
    'Dos testimonios, la misma hora imposible. Ponéis el reloj de fichar en las 6:66.',
    'La ficha sale picada y la puerta cede. Dentro se oye agua.',
  ],
  testimonio: (cuantos: number, faltan: number) => (faltan > 0
    ? `Apuntado en Grupo › El caso. Testimonios sobre la hora: ${cuantos}.`
    : 'Apuntado en Grupo › El caso. Dos coinciden en la hora: la puerta del Archivo es un reloj de fichar.'),
  otroTestimonio: 'Apuntado en Grupo › El caso.',
  silla: 'Si no hay monedas, hay silla. Junto al fuego, hasta que se os pase el temblor.',
};

export const ARCHIVO = {
  registro: [
    `Registro de entradas. Treinta y un días. En todas las hojas, la misma fecha: ${FECHA_BILLETE}.`,
    'Entrada: 6:66. Salida: en blanco. La misma letra, treinta y una veces.',
    'En la última línea están vuestras tres firmas. La tinta aún moja.',
  ],
  armario: ['Armario de primeros auxilios. Alguien lo repuso ayer. Alguien lo repuso todos los ayeres.', 'Os lleváis una poción y un botiquín.'],
  armarioVacio: ['El armario está vacío. Lo gastado no vuelve a su sitio.'],
  rejillaCerrada: ['Una rejilla de desagüe, del ancho de una persona. Está atrancada por el otro lado.'],
  rejillaAbre: ['La rejilla del desagüe, ya sin agua. Le quitáis la tranca: al otro lado está la recepción.'],
  parteOriginal: [
    'PARTE DE AGUAS. Compuerta de poniente: ABIERTA. Compuerta de levante: CERRADA. Conforme.',
    'Lleva firma y sello, y el agua hasta las rodillas. Tiene que haber una copia.',
  ],
  parteDuplicado: [
    'PARTE DE AGUAS. DUPLICADO. Rectifica al original, que se firmó dos veces el mismo día.',
    '«Poniente mete el agua: CERRADA. Levante la saca: ABIERTA. El orden no importa. Que nadie firme esto otra vez.»',
  ],
  restitucion: [
    'ORDEN DE RESTITUCIÓN, para uso del reloj.',
    '«Se restituirá al funcionario a su estado anterior. El material gastado no será repuesto.»',
    'Al margen, a lápiz: «Lo que se le hace al reloj tampoco se restituye. No se lo digáis».',
  ],
  caja: ['Una caja de legajos seca. Entre los papeles, un tónico de cordura y quince monedas.'],
  cajaVacia: ['Solo quedan papeles. Todos dicen lo mismo.'],
  poniente: {
    cierra: 'Cerráis la compuerta de poniente. Deja de entrar agua.',
    abre: 'Abrís la compuerta de poniente. Vuelve a entrar agua.',
  },
  levante: {
    abre: 'Abrís la compuerta de levante. El canal empieza a tragar.',
    cierra: 'Cerráis la compuerta de levante. El agua ya no tiene por dónde salir.',
  },
  sigueAlta: 'El nivel no cambia. Falta la otra compuerta.',
  baja: 'El agua baja, sin prisa, hasta que asoma el suelo. Por el canal se puede pasar.',
  sube: 'El agua vuelve a subir y tapa el canal.',
  desdeElCauce: 'Con los pies en el canal, mejor no: el agua os llevaría por delante. Probad desde la orilla.',
};

export const ANTESALA = {
  reloj: [
    'Un reloj de pie sin números. La aguja da un paso adelante. Da otro. El tercero lo da hacia atrás.',
    'Y otra vez. Tiene la llave puesta: se le puede dar cuerda en los dos sentidos.',
  ],
  acierto: [
    'Adelante, adelante, atrás. El reloj os sigue, y por fin se calla.',
    'Es la pauta de quien hay detrás: cada tercera ronda se deshace para quien la ha trabajado.',
    'Lo gastado, gastado está. Y lo que se le haga a él, hecho queda.',
    'La cerradura de la puerta da una vuelta. Sola.',
  ],
  conDibujo: 'Es lo que hay en el dibujo del niño: con él delante, lo veréis venir una ronda antes.',
  fallo: 'La aguja vuelve al principio. No pasa nada: aquí nunca pasa nada.',
  relojCallado: ['El reloj ya no marca nada. Adelante, adelante, atrás: lo tenéis apuntado.'],
  puertaCerrada: ['Detrás de la puerta, un tictac que da dos pasos y desanda uno. No abre. El reloj de la sala lleva la llave.'],
  umbral: 'Contenerlo: barra llena y vida por debajo de la marca. Eliminarlo: hasta el final. Eso no se deshace.',
  volver: ['Quitáis la tranca del desagüe y salís por la recepción, en silencio, hasta la plaza.'],
};

export const DESPUES = {
  contencion: {
    llegada: [
      'El Relojero cabe en una carpeta. Pesa como un reloj de pared.',
      'En la torre, la aguja larga da un salto. Después, otro. Son las siete y siete.',
    ],
    reloj: ['La aguja avanza. Os quedáis mirando hasta que pasa un minuto entero. Pasa.'],
    panadera: [
      'El funeral era hoy. Y hoy ya ha sido. No ha venido nadie, gracias a Dios.',
      'Tomad, el pan del funeral. Para una vez que llega a su día.',
    ],
    pan: 'Lo compartís sentados en la plaza. Aún está caliente. PV, PM y cordura restaurados.',
    panaderaDespues: ['Mañana hago bollos. Mañana. Qué palabra.'],
    nino: ['Hoy no os he dibujado. Hoy me ha salido otra cosa. Es un perro.'],
    revisor: ['¡Hombre, ustedes! Este billete ya se lo piqué yo. Dos veces, además. No sé en qué estaría pensando.', 'El tren sale a su hora. Que hoy es una de verdad.'],
    archivo: ['La puerta está precintada, con sello y firma. Dentro ya no se oye agua.'],
    muletillas: { panadera: '«Mañana, bollos.»', nino: '«¡Un perro!»', revisor: '«Las siete y pico.»' },
  },
  eliminacion: {
    llegada: [
      'No queda nada que archivar: un puñado de agujas, y se deshacen al tocarlas.',
      'La torre ya no tiene hora. Donde estaban las agujas hay un círculo de piedra limpia.',
    ],
    reloj: ['No hay agujas. Tampoco hay marca de que las hubiera.'],
    panadera: [
      'He horneado toda la noche y no sé para quién. ¿Vosotros sabéis para quién era?',
      'Alguien se ha tenido que morir. Con este pan, alguien se ha tenido que morir.',
    ],
    pan: '',
    panaderaDespues: ['¿Vosotros sabéis para quién era?'],
    nino: ['La hoja está en blanco. Aquí había tres personas. ¿Las habéis visto?'],
    revisor: ['Dos perforaciones. Y este billete no figura en mi registro.', 'Suban, suban igual. El tren ya puede salir. Lo que no sé es desde cuándo estaba parado.'],
    archivo: ['La puerta está abierta y detrás hay una pared. Lleva ahí muchos años.'],
    muletillas: { panadera: '«¿Para quién era?»', nino: '«Aquí había tres…»', revisor: '«No figuran…»' },
  },
};

export const SALIDA = {
  sube: ['Subís. Nadie os pide el billete. Las puertas se cierran y Brumalta se queda atrás, despacio.'],
  revisor: {
    contencion: ['Siéntense donde quieran. Bueno: en su sitio. Se lo han dejado preparado.'],
    eliminacion: ['No les tengo apuntados. Pero hay un asiento con algo suyo.'],
  },
  puerta: ['El tren no para hasta el final.'],
};

/** El expediente del propio grupo. No explica quién lo escribe ni por qué: queda para Javi. */
export const EXPEDIENTE_FINAL = {
  titulo: 'EXPEDIENTE 0',
  clase: 'SIN EXPEDIENTE',
  sujetos: 'Fluxor · Pristel · Crawly',
  lugar: 'Tren nocturno, salida de Brumalta',
  hechos: {
    contencion: 'Los sujetos contienen a la Anomalía 001. El reloj de Brumalta vuelve a andar. Los sujetos suben al tren.',
    eliminacion: 'Los sujetos eliminan a la Anomalía 001. En Brumalta nadie recuerda el reloj. Los sujetos suben al tren.',
  },
  procedimiento: 'Dejar que lean hasta aquí.',
  narrador: [
    'Está en el asiento, atado con una cinta. Ya está redactado. Ya está sellado.',
    `El billete lleva fecha de ${FECHA_BILLETE}. El expediente, de ${FECHA_EXPEDIENTE}: dentro de diez años.`,
    'La clase está tachada. Debajo todavía se lee.',
  ],
};
