/**
 * Lo que se lee en el campamento, en los muelles y en la cinta. Solo texto:
 * cuándo sale cada cosa está en src/historia/ciudad.ts.
 *
 * TODO ESTO ES PROVISIONAL, por validar por Javi: los vecinos, la familia
 * Ibarra (también sus nombres) y el narrador. El impreso del equipaje
 * acompañado y «Le veo mucho mejor» salen de la revisión 007, pendientes
 * también de él. Del jefe de estación y de su hija no hay aquí ni una frase:
 * lo que hacen lo cuenta el narrador. Las del trío, en guion-trio.ts.
 */
import type { Desenlace } from '../historia/tipos';
import type { Frase } from './guion';
import { MEGAFONIA } from './guion-clasificadora';

const dice = (quien: string) => (texto: string): Frase => ({ quien, texto });

// ---------- El campamento ----------

/** Quien vive aquí: uno de la cola, otra a su costa y otro que no piensa hacerla. */
export const VECINOS_COLA = {
  guarda: 'La que guarda sitios',
  tacha: 'El que tacha su turno',
  prisa: 'El de la maleta vacía',
} as const;
const [guarda, tacha, prisa] = Object.values(VECINOS_COLA).map(dice);

export const CAMPAMENTO = {
  llega: [
    'La cola empieza en el torno, da la vuelta al almacén y acaba aquí. Hace tiempo que le salieron tejados.',
    'Hay cuerdas para tender, una hoguera y una farola con tres nombres apuntados en la base.',
  ],
  /** Aprobado por Javi como rareza sin explicación: nadie la da, ni aquí ni después. */
  cola: [
    'Postes y cuerda, como en un banco. No llega a ninguna parte, pero nadie se cuela.',
    'Cogéis la cuerda. Tiene pulso. Si la soltáis, se acelera. Si la cogéis otra vez, se calma.',
    'Hay quien duerme atado a ella por la muñeca, para que los demás puedan dormir. A algunos ya no se les quita la marca.',
    'Chapa de PEC en el primer poste: «Catenaria homologada. Su mantenimiento corre a cargo del usuario».',
  ],
  olla: ['Una olla al fuego. Cada uno echa lo que tiene. Hoy, el caldo es de cordel de etiqueta.'],

  guarda: [
    guarda('Guardo sitios. La mitad por adelantado, y la otra mitad cuando os toque. De la otra mitad vivo mal, la verdad.'),
    guarda('Un consejo, y este es gratis: al que obedece a la megafonía le cuelgan una etiqueta. Con una aún se puede callar.'),
    guarda('Con dos ya no os guardo el sitio. Os guardo a vosotros.'),
  ],
  tacha: [
    tacha('Me tocaba el jueves. Ya lo he tachado. Al que llaman, pasa. Y a los que pasan los oigo por la pared.'),
    tacha('Mientras ponga PENDIENTE, no te tocan: no saben en qué cajón meterte. Es lo más parecido a estar a salvo.'),
    tacha('Y que no te pongan el sello. Miran el sello, no la cara. Sin sello puedes pasarles por delante.'),
  ],
  prisa: [
    prisa('Yo me largo hoy, por la cinta y metido aquí dentro. Dos años llevo mirando adónde da cada boca.'),
    prisa('No os lo voy a contar: sois competencia. Desde la calle de los muelles se ve, que para eso está el letrero.'),
    prisa('La ventanilla solo deja pasar mercancía. Le enseñas un albarán y se lo cree. Tomad tres, de unas cajas de loza.'),
    'Tenéis tres albaranes: LOZA. FRÁGIL. NO APILAR.',
  ],
  prisaOtraVez: [prisa('Hoy. En cuanto oscurezca. Siempre está oscuro, así que en cualquier momento.')],
  /** Con Varela ya desviado. */
  prisaDespues: [
    prisa('¿Que las demás contestan? ¿Todas?'),
    'Abre su maleta vacía, la mira un rato y la deja abierta, lejos de la cinta.',
    prisa('Hoy no. Ya me largo mañana.'),
  ],

  /** La tienda que ya es una casa: los hechos, y que cada uno saque la cuenta. */
  buzon: [
    'Una tienda con buzón, felpudo y número de portal: el 14. Dentro del buzón hay publicidad del 15.',
    'En el palo de la entrada han ido marcando la altura de alguien con un cuchillo. Empieza por debajo de la rodilla.',
    'La última marca queda a la altura de los ojos de quien lee. Al lado han empezado otra fila.',
  ],
};

export const DESPUES_CAMPAMENTO: Record<Desenlace, Record<'guarda' | 'tacha' | 'prisa' | 'buzon' | 'cola', (string | Frase)[]>> = {
  contencion: {
    guarda: [guarda('La cola sigue, pero ya no la lleva nadie. He subido el precio. Por la incertidumbre.')],
    tacha: [tacha('Han dejado de cambiar las fechas. He tachado la mía por costumbre.')],
    prisa: [prisa('La cinta está parada. Mañana miro la valla.')],
    buzon: ['El número 14. En el buzón, por primera vez, no hay nada.'],
    cola: ['Los postes siguen en su sitio. La cola, también. Nadie ha dicho que se pueda soltar la cuerda.', 'Sigue teniendo pulso. Se han apuntado turnos para esta noche.'],
  },
  eliminacion: {
    guarda: [guarda('Me he quedado sin oficio. Estoy la primera, eso sí.')],
    tacha: [tacha('Uno de los de la pared ha salido y me ha dado las gracias por hablar alto. Yo creía que hablaba solo.')],
    prisa: [prisa('Ahora se puede salir andando. Dos años estudiando la cinta, y andando.')],
    buzon: ['El número 14. Alguien ha dejado una nota: «Si llega algo, que lo abran».'],
    cola: ['Ya no la sujeta nadie, y late muy deprisa. La gente da un rodeo para no pasarle al lado.'],
  },
};

// ---------- La familia que no quiso pasar ----------

export const IBARRA = { padre: 'Tomás Ibarra', madre: 'Nieves Ibarra', hijo: 'Bruno', hija: 'Alma' } as const;
const [padre, madre, hijo, hija] = Object.values(IBARRA).map(dice);

export const FAMILIA_IBARRA = {
  /** Ante el torno, con los abuelos. */
  urnas: [
    'Dos sillas delante del torno. En cada una, una urna. Y en cada urna, un billete sujeto con una goma.',
    padre('Los mayores primero. La solicitud la firmaron ellos.'),
    'Enseña el primer billete. El torno, que no se mueve con nadie, se abre a la primera.',
    dice(MEGAFONIA)('Don Anselmo Ibarra, adelante. Le veo mucho mejor.'),
    'El hombre deja la urna al otro lado, con cuidado, y señala hacia el campamento. Faltan cuatro.',
    dice(MEGAFONIA)('Constan ustedes dos. Sus hijos no figuran en la solicitud original. Lo que no figura en una solicitud es equipaje.'),
    'Él vuelve a por la urna. Hace dos viajes al campamento: primero sus padres, después las sillas.',
  ],
  madre: {
    antes: [
      madre('Veintisiete años. Esta mañana nos han aprobado el permiso y ya tenemos la casa medio desmontada.'),
      madre('Mi marido está en el torno con sus padres. Son los que lo pidieron. Murieron aquí, pero se les guarda el turno.'),
    ],
    vuelta: [
      madre('Mis suegros pueden pasar. Llevan once años muertos. Mis hijos están vivos y no constan.'),
      madre('Hay una salida, dicen. Facturarlos. Me han dado el impreso y lo he dejado donde no lo vea.'),
      madre('Mientras tanto, volvemos a montar la casa. Era más fácil desmontarla: entonces sabíamos para qué.'),
    ],
  },
  padre: [
    padre('Solo había que esperar. Eso me dijo mi padre, y yo se lo he dicho a los míos.'),
    padre('No le he dicho al niño que el torno le abrió a su abuelo.'),
  ],
  /** Cada hijo, por separado, y cada uno con lo suyo: él quiere irse y ella se niega, como los llama su dibujo. */
  hijo: {
    antes: [
      hijo('Tengo catorce años y nunca he estado en un sitio sin cola. Me lo imagino muy ancho.'),
      hijo('Sé leer un impreso del revés, mientras lo rellenan. Aquí eso es un oficio. Allí, a lo mejor, solo es leer.'),
    ],
    vuelta: [
      hijo('He leído el nuestro del revés. Cuatro nombres. Busqué el mío por si lo habían escrito mal.'),
      hijo('Yo quiero pasar. Como sea. A mi madre no se lo digáis así. Decidle que me lo estoy pensando.'),
    ],
  },
  hija: {
    antes: [
      hija('Están todos despidiéndose de cosas. Yo no me despido de nada, porque no me voy.'),
      hija('Nací al lado de la olla. Si esto es un sitio de paso, que pasen los demás.'),
    ],
    vuelta: [
      hija('Han venido a medirnos. Yo quepo en la de mano, con las rodillas así. Al de la cinta métrica le he mordido.'),
      hija('Bruno no cabe. Dice que sí, que él se dobla. Nadie tiene tantas ganas de irse como Bruno.'),
    ],
  },
  solicitud: [
    'SOLICITUD DE PASO. Titulares: Anselmo Ibarra, Remedios Ibarra, Tomás Ibarra, Nieves Ibarra. APROBADA.',
    'Vivienda asignada al otro lado: dos habitaciones. Se reserva mientras el permiso esté en vigor.',
    'Al pie: «El permiso ampara a las personas que figuren en la solicitud, con independencia de su estado».',
    'Alguien ha escrito dos nombres más, a lápiz: Bruno y Alma. Los han borrado con una goma muy limpia.',
  ],
  tumbas: [
    'Dos cruces de madera entre las tiendas: Anselmo y Remedios. La tierra está removida desde esta mañana.',
  ],
  tumbasVuelta: [
    'Dos cruces: Anselmo y Remedios. La tierra está removida, y las urnas, encima, esperando a que alguien decida.',
  ],
  /** Después del jefe, si el grupo no llegó a enterarse de lo suyo: nadie ha decidido nada por ellos. */
  despues: {
    contencion: { padre: [padre('El torno está bloqueado para todos. Por una vez, nos tratan igual.')], madre: [madre('La casa vuelve a estar en pie. He puesto la mesa.')] },
    eliminacion: { padre: [padre('El torno está abierto y no pregunta. Llevo un rato mirándolo, por si se arrepiente.')], madre: [madre('Veintisiete años, y hoy la prisa la tengo yo.')] },
  } satisfies Record<Desenlace, unknown>,
};

// ---------- La retirada ----------

/** Lo que pasa en el andén en cuanto alguien firma en la consigna. */
export const RETIRADA: (string | Frase)[] = [
  dice(MEGAFONIA)('Con motivo de su declaración, se retira del andén el equipaje sin actividad. Gracias por su colaboración.'),
  'Un carro se para junto a las dos maletas del señor Varela. No lo empuja nadie.',
  'En la puerta del café, la hija del jefe golpea una taza. La maleta grande contesta: tres golpes seguidos y uno suelto.',
  'El asa salta con cada golpe. El carro le pasa un lector por encima y le pega otra etiqueta: «VACÍA».',
  'Detrás de la pared contesta otra maleta. Más abajo, otra. Y luego decenas, cada una a su ritmo.',
  'El carro echa las dos a la cinta de los almacenes, y la cinta se las lleva por la pared del este.',
  'La hija repite el ritmo de Varela en la barra: tres seguidos y uno suelto. Os mira, y señala la cinta.',
];

// ---------- Los muelles ----------

export const MUELLES = {
  cerrada: [
    'VENTANILLA DE LOS MUELLES. «Solo mercancía. Presente albarán.» La cinta entra por la pared de al lado.',
    'No sois mercancía. Todavía.',
  ],
  abre: [
    'Enseñáis los tres albaranes. La ventanilla lee: «LOZA. 3 CAJAS. FRÁGIL». Os mira un rato.',
    'Sube la barrera. Lo que declaráis, el sistema se lo cree.',
  ],
  bocas: {
    roja: ['BOCA ROJA. «Clasificación.» Detrás de la persiana, la cinta baja en cuesta. Se oye la máquina.'],
    azul: ['BOCA AZUL. «Destrucción certificada.» Por aquí entran maletas y salen certificados.'],
    verde: ['BOCA VERDE. «Devoluciones de loza.» Da a la cocina del café: huele a café quemado y a jabón.'],
  },
  bajadaCerrada: ['Una puerta oscura. Detrás pasan bultos, uno cada pocos segundos. Está cerrada por dentro.'],
  baja: ['La puerta se ha quedado abierta con el último bulto.'],
  /** El impreso es el de la revisión 007, pendiente de Javi. */
  aviso: [
    'EQUIPAJE ACOMPAÑADO. «Se permite facturar familiares directos sin coste adicional.»',
    '«Por favor, retire las pilas de los audífonos.»',
    '«Si durante el trayecto oye "mamá", compruebe que ha cerrado bien la cremallera.»',
  ],
  acompanado: [
    'Un bulto blando, con la cremallera echada hasta arriba. Etiqueta: EQUIPAJE ACOMPAÑADO.',
    'No hay nadie con él. Está templado.',
    'En el charco de al lado se ve a alguien pequeño, sentado, con las rodillas en la barbilla.',
  ],
  /** Aprobado por Javi como rareza que se deduce y sirve: el agua enseña a quien va dentro. Lo que se ve, sin la cuenta hecha. */
  charco: {
    agua: 'Un charco, y al lado un aviso de PEC: «Suelo mojado. El agua no es vinculante».',
    fila: 'En el agua hay más gente que en la calle. Van sentados, en fila. Detrás de esa pared pasa la cinta.',
    /** Mientras Varela va por ella. */
    varela: 'Uno lleva sombrero y tiene la mano levantada. En su etiqueta pone «VACÍA».',
    brocha: 'En el bordillo hay una brocha y una navaja, secas. Aquí se afeitaba alguien, hasta que dejó de verse.',
  },
  charcoDespues: {
    contencion: ['En el agua siguen sentados, en fila. Ninguno mira hacia arriba.'],
    eliminacion: ['En el agua estáis los tres, y nadie más. La brocha del bordillo está mojada.'],
  } satisfies Record<Desenlace, string[]>,
  acompanadoDespues: {
    contencion: ['El bulto sigue aquí, con la cremallera echada. Le habéis puesto un abrigo encima.'],
    eliminacion: ['La cremallera está abierta. Dentro queda un zapato pequeño, y fuera, las marcas del otro.'],
  } satisfies Record<Desenlace, string[]>,
};

// ---------- La cinta ----------

export type IdBulto = 'izquierda' | 'centro' | 'derecha';
export type IdBoca = 'roja' | 'azul' | 'verde';
/** La que lleva a Varela, y la boca que da a la cocina. */
export const BUENA: { bulto: IdBulto; boca: IdBoca } = { bulto: 'centro', boca: 'verde' };

export const CINTA = {
  llega: [
    'La cinta sale de una pared y se mete en la otra. Lo que pasa por encima va en fila y sin hacer ruido.',
    'Junto a la palanca del desvío hay alguien trajeado, dormido de pie. Encima de él hay un altavoz.',
  ],
  para: [
    'La cinta se para. Delante quedan tres maletas pardas, iguales, y dos de ellas con la etiqueta «VACÍA».',
    'La palanca del desvío está libre.',
  ],
  bultos: {
    izquierda: {
      nombre: 'Maleta de la izquierda', detalle: '«VARELA». El asa no se mueve',
      texto: ['Etiqueta: VARELA. Pesa poco. Golpeáis con los nudillos y el asa no se mueve. Dentro se arruga algo, como ropa.'],
    },
    centro: {
      nombre: 'Maleta del centro', detalle: '«VACÍA». El asa salta: tres y una',
      texto: ['Etiqueta: VACÍA. Hay otra debajo, tapada. Golpeáis, y el asa salta tres veces seguidas. Espera. Salta otra vez.'],
    },
    derecha: {
      nombre: 'Maleta de la derecha', detalle: '«VACÍA». El asa salta: dos y dos',
      texto: ['Etiqueta: VACÍA. Golpeáis, y el asa salta dos veces. Espera. Salta otras dos.'],
    },
  } satisfies Record<IdBulto, { nombre: string; detalle: string; texto: string[] }>,
  queBulto: 'La palanca desvía un solo bulto. ¿Cuál es el señor Varela?',
  queBoca: 'Hay tres bocas. Lo que entra por una sale en otro sitio.',
  bocas: {
    roja: { nombre: 'Boca roja', da: 'Baja a la máquina' },
    azul: { nombre: 'Boca azul', da: 'Destrucción certificada' },
    verde: { nombre: 'Boca verde', da: 'Cocina del café' },
  } satisfies Record<IdBoca, { nombre: string; da: string }>,
  sinVer: 'No sabéis adónde da',
  fallo: {
    roja: 'La boca roja está llena. Escupe la maleta, que da la vuelta entera y vuelve a salir por la pared.',
    azul: 'Se enciende un piloto: «FALTA CERTIFICADO». La maleta da la vuelta entera y vuelve a salir por la pared.',
    izquierda: 'Llega a la cocina y se abre sola: dos trajes planchados. Da la vuelta entera y vuelve a salir por la pared.',
    derecha: 'Contesta desde la cocina: dos y dos. No es él, pero le valdría. «DESTINATARIO ERRÓNEO»: vuelve a la cinta.',
  },
  acierto: [
    'La maleta da un tirón, entra por la boca verde y sale en la cocina del café, entre dos cajas de loza.',
    'La hija del jefe ya está ahí. Golpea una taza. Tres seguidos y uno suelto.',
    'La saca a la terraza y apunta el sitio en una servilleta. No la abre: nadie sabe todavía cómo se abre.',
    'La cinta arranca otra vez. Las otras dos maletas se van por la pared. Vienen más.',
  ],
  cocinaAbre: ['La puerta de la cocina tiene el cerrojo por este lado. Lo quitáis: por aquí se vuelve al café.'],
  cocinaCerrada: ['La puerta de la cocina. Al otro lado está el café.'],
  palancaDespues: ['La palanca se ha quedado en verde. Alguien la volverá a poner en su sitio.'],
  despues: {
    contencion: ['La cinta está parada. En la pared se ha quedado un bulto a medias.'],
    eliminacion: ['La cinta está parada. Encima quedan etiquetas sueltas, sin nadie.'],
  } satisfies Record<Desenlace, string[]>,
};

/** La maleta de Varela, ya en la terraza del café. */
export const VARELA_A_SALVO = [
  'Dos etiquetas, una encima de otra: VARELA y VACÍA. Respira más despacio que antes.',
  'Golpeáis con los nudillos y el asa salta: tres seguidos y uno suelto. Desde la barra, la hija del jefe asiente.',
];
/** Mientras se decide el traslado, la reja no se abre. */
export const REJA_TRASLADO = ['La llave gira, pero han colgado un cartel en la reja: «CERRADO POR TRASLADO EN CURSO».'];

/** Antes de bajar por primera vez. Lo que haga el trío, en guion-trio.ts. */
export const CONTESTAN = [
  'En la puerta del café, la hija del jefe golpea la taza, una sola vez. Se oye hasta aquí.',
  'Contesta una maleta. Después, otra más abajo. Después ya no se distinguen.',
  'Ella os las va contando con los dedos, para que lo veáis. Al rato baja la mano.',
];
/** Lo que se añade a la maleta de Fluxor: se equivoca siempre igual. */
export const SIEMPRE_IGUAL = 'Vuelve a empezar. Se equivoca siempre en la misma letra.';
