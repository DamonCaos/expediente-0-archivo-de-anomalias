/**
 * Lo que se lee en la segunda zona. Solo texto: cuándo sale cada cosa está en
 * src/historia/clasificadora.ts.
 *
 * La conversación del vagón, la megafonía de la llegada y lo que se dice al
 * bajar son literales de Javi: ni una coma cambiada. Las voces del jefe de
 * estación y de su hija y los enigmas son de Muse, provisionales. Lo demás lo
 * cuenta el narrador y está por validar; del trío no se inventa ninguna frase.
 */
import type { Desenlace } from '../historia/tipos';
import type { Frase } from './guion';

export const MEGAFONIA = 'Megafonía';
export const JEFE = 'Jefe de estación';
export const HIJA = 'La hija';

const dice = (quien: string) => (texto: string): Frase => ({ quien, texto });
const [fluxor, pristel, crawly, megafonia, jefe, hija] = ['fluxor', 'pristel', 'crawly', MEGAFONIA, JEFE, HIJA].map(dice);

// ---------- El vagón ----------

/** En el vagón Archivo, según cómo acabó lo del Relojero. De Javi, tal cual. */
export const CONVERSACION_VAGON: Record<Desenlace, Frase[]> = {
  contencion: [
    crawly('el informe del relojero y su archivo lo con tendremos aquí, en el vagón. Será más seguro.'),
    fluxor('Mejor, esto pesa una barbaridad... Además no para de hacer ese ruidito molesto.'),
    crawly('Es curioso como nos hemos acostumbrado a este trabajo y esas.... Cosas'),
    pristel('Al menos hemos podido aprender un poco el sistema temporal que usaba el...'),
    fluxor('Tengo jet-lag, podemos dormir un poco?'),
    pristel('si, hasta que lleguemos a destino tenemos aún unas horas, nos vendrá bien.'),
    crawly('Habéis recibido la comunicación del siguiente archivo?'),
  ],
  eliminacion: [
    fluxor('pues si que le hemos dado cuerda a hostias, pero parece ser que era de AliExpress.'),
    crawly('deberíamos haberlo contenido, pero al menos nos hemos quitado uno de encima.'),
    pristel('si, pero mira tú billete, sigue estando como raro, en plan, literal. Bro'),
    crawly('Que? Lo que sea, parece que para ti el tiempo ha pasado más rápido.'),
  ],
};

/** El permiso premium: sus 80 cifras, y de aquí sale todo lo que se ve. Es texto: como número, JavaScript pierde las últimas. */
export const PRECIO_PREMIUM = '38148264294719471947294666281937253726382462648264628476615552939293626392836263';

/** La bienvenida por megafonía. De Javi, tal cual; el precio, de Luci, aprobado por Javi. */
export const MEGAFONIA_LLEGADA: Frase[] = [
  megafonia('Bienvenidos al Puesto Electrónico de Clasificación'),
  fluxor('Todo es PEC?'),
  megafonia('Estan a punto de dejar brumalta, si todo está en orden, claro. Recuerden que serán clasificados debidamente para continuar su viaje, si todo está en orden, claro.'),
  megafonia('Recuerden que si todo está bien quiere decir que estará sujeto a las premisas estrictas de PEC.'),
  { ...megafonia('También pueden pagar el permiso premium por el módico precio de…'), corte: 'permiso premium' },
  { ...megafonia(PRECIO_PREMIUM), cifras: 'monedas.' },
  megafonia('Así podrá pasar por cualquier puesto y/o frontera libremente, porque abogamos por la libertad, obviamente.'),
  megafonia('IVA no incluido.'),
];

/** Al bajar del tren. De Javi, tal cual. */
export const AL_BAJAR: Frase[] = [
  dice('Fluxor y Pristel')('Pero tú lo sabías?'),
  crawly('en el momento que lo iba a sacar el tren se paró, que veis de raro?'),
  fluxor('iba a decir que yo no, pero no había leído nada, ni siquiera lo miré.'),
  pristel('...'),
];
export const INFORME_SALE = 'Crawly saca el informe del siguiente archivo. En la portada pone: LA CLASIFICADORA.';

export const VAGON = {
  /** Provisional, del narrador. Lo que haga el trío con esto, en guion-trio.ts. */
  ventanilla: {
    parado: ['Por la ventanilla se ve una cola. Da la vuelta a un edificio, sale por el otro lado y sigue. Nadie mira el tren.'],
    andando: ['Por la ventanilla no se ve nada. Lleva un rato sin verse nada, a bastante velocidad.'],
  },
  asiento: ['Os sentáis. Es la primera silla en todo el día en la que nadie os pide un papel.'],
  reservado: [
    'El tren coge velocidad. En los asientos de enfrente hay un cartel: «RESERVADO. DESTINO 3. TRES PLAZAS».',
    'Lleva el mismo sello que la lista. La tinta está seca. Vosotros acabáis de subir.',
  ],
  cajonContencion: [
    'El cajón del Relojero. En cuanto lo abrís, el tictac se para. La carpeta pesa como un reloj de pared.',
    'Si se le llama, acude: una vez por combate, con la barra de invocación llena.',
  ],
  cajonEliminacion: [
    'El cajón del Relojero. Solo hay un informe, con un sello: HISTÓRICO. No pesa nada.',
    'No hay carpeta ni nadie dentro. De aquí no va a acudir nadie.',
  ],
  releer: 'Dentro está también el expediente de Brumalta.',
  maletaBloquea: ['Delante de la puerta hay una maleta. No es de ninguno de los tres. Está mordiendo el asa.'],
  bajar: ['La puerta se abre sola. Fuera huele a cinta de goma y a café.'],
  cajonZona: {
    contencion: ['La carpeta de la Clasificadora. Está ordenada por dentro, y cada vez que la abrís, de otra manera.'],
    eliminacion: [
      'La carpeta de la Clasificadora está vacía. En la pestaña, a lápiz: «Hueco».',
      'Detrás hay un informe, con un sello: HISTÓRICO. Todas las maletas, abiertas. El paso, también. De aquí no acude nadie.',
    ],
  },
  releerZona: 'El informe es la copia del parte de salida.',
  puertaSalida: ['El tren no para hasta el siguiente destino. El de la lista.'],
};

// ---------- El puesto ----------

export const PUESTO = {
  torno: {
    contencion: [
      'El torno os cuenta al acercaros. VIAJEROS: 4.',
      'Cuenta otra vez, más despacio. Uno, dos, tres. Y la carpeta del vagón. VIAJEROS: 4.',
    ],
    eliminacion: [
      'El torno os cuenta al acercaros. VIAJEROS: 0.',
      'Una luz se lo piensa. BULTOS SIN RECLAMAR: 3.',
    ],
  },
  /** Cómo se aprende la regla: se ve en otro. */
  varela: [
    'Delante hay un hombre con sombrero y una maleta pequeña. Espera su turno con una sonrisa.',
    megafonia('Señor Varela, tenga la amabilidad de levantar la mano.'),
    'El señor Varela levanta la mano. De la muñeca le brota una etiqueta, con su cordel y todo.',
    'Una chica con delantal salta el mostrador del café, corre hasta él y tira del brazo hacia abajo.',
    megafonia('Gracias. Señor Varela, tenga la amabilidad de pasar.'),
    'Él dice «sí, soy yo» y da un paso al frente, como le han pedido.',
    'No llega a dar el segundo. Ya no hay ningún señor Varela: hay dos maletas. La grande respira.',
    hija('Si vais a bajar, no contestéis cuando os nombren. Ni por educación. La educación aquí te archiva.'),
    'Protocolo aprendido: «No contestes cuando te nombren». El torno cede.',
  ],
  tornoDespues: { contencion: 'VIAJEROS: 4. El torno ya no se mueve de ahí.', eliminacion: 'BULTOS SIN RECLAMAR: 3. El torno ya no se mueve de ahí.' },
  maletaVarela: [
    'Etiqueta: VARELA. Fecha de entrada: hoy. Fecha de olvido: en trámite.',
    'Respira deprisa, como quien acaba de correr. Se la ha llevado la chica a la sombra, lejos del torno.',
  ],

  jefe: [
    jefe('Cuarenta años de servicio impecable. Mi maleta sigue pendiente de reclamar. Yo también, pero eso no viene en el impreso.'),
    jefe('Si me reclaman, me voy. Si no me reclaman, me quedo. PEC llama a eso estabilidad laboral.'),
    jefe('No toquéis la megafonía. La última vez que alguien contestó a su nombre, tardamos tres años en encontrar la maleta. Respiraba, eso sí.'),
  ],
  maletaJefe: ['PENDIENTE DE RECLAMAR. Donde va el sello, el cartón está gastado de mirarlo.'],
  jefeMaleta: 'A su lado, una maleta azul. Etiqueta: PENDIENTE DE RECLAMAR. Le falta el sello. Le falta desde hace cuarenta años.',
  hija: [
    hija('Golpeo una taza y la otra contesta desde dentro de una maleta. Es el único servicio de atención al cliente que funciona en PEC.'),
    hija('Mi padre quiere salir. Yo quiero que salgan todos. En esta familia el egoísmo también se clasifica por orden alfabético.'),
    hija('Hay gente ahí dentro que lleva años practicando decir su nombre para no olvidarlo. No me hagáis elegir entre mi padre y ellos, porque ya elegí y no os va a gustar.'),
  ],
  hijaAltavoz: [
    'Detrás de la barra hay un micrófono con el cable remendado.',
    'Lo enchufa y da dos golpecitos: suenan en los altavoces de todo el puesto.',
    'Lo desenchufa. Por ahora solo lo usa para decir que hay café.',
  ],
  tazas: [
    'Dos tazas iguales. Falta una: la tiene alguien en la sala de maletas.',
    'Golpeáis la que queda. Tres golpes contestan desde allí, desde dentro de una maleta concreta. No es la que lleva su nombre.',
    'Con las maletas de ropa no contesta nadie. Solo contesta la gente viva.',
  ],

  cartel: [
    'OFICINA PEC DE OBJETOS PERDIDOS. «Hemos reducido las desapariciones un 100 %.»',
    'Debajo, en letra pequeña: «Las personas halladas en el recinto computan como equipaje».',
  ],
  norma: [
    'NORMA DE CONSIGNA. «Los objetos sin identificar se depositan y nadie tiene que venir.»',
    '«Las personas sin identificar deben presentarse en ventanilla. Si no pueden, se presenta quien tenga la llave.»',
  ],
  familia1987: [
    'Una tarjeta de turno plastificada, gastada por las esquinas: FAMILIA CLASIFICADA EN 1987.',
    'La tienda es más nueva. En la etiqueta de la lona pone 1994. Siete años de cola, y luego la tienda.',
  ],
  familiaManana: [
    'TURNO ASIGNADO: MAÑANA. Alguien ha ido tachando los días por detrás. No cabe ni uno más.',
    'Por «mañana» no ha salido nadie todavía: cuando llega, le cambian la fecha.',
  ],
  familiaPendiente: [
    'TIEMPO DE ESPERA: PENDIENTE. Es la única casilla de la tarjeta que no ha cambiado nunca.',
    'Los niños juegan a hacer cola. Se les da muy bien.',
  ],
};

/** La sala de maletas. */
export const MALETAS = {
  monton: [
    'Al fondo hay montañas de maletas enormes. Se mueven. Poco.',
    'Seguramente sea la ventilación. No hay ventilación.',
  ],
  respira: ['Una maleta sin cerrar del todo. Por la rendija sale vaho, entra, sale.', 'Dentro no hay ropa.'],
  practica: [
    'Etiqueta: GERMÁN OCHOA, de anteayer. Dentro practica su nombre. Le sale. A la tercera se le olvida el apellido.',
    'Empieza otra vez desde el principio, sin prisa.',
  ],
  fluxor: [
    'Etiqueta: FLUXOR. Fecha de olvido: mañana.',
    'Dentro, alguien practica decir «Fluxor». Le falta un poco. No es su voz, todavía.',
    'El cierre no cede. No se abre hasta mañana.',
  ],
};

// ---------- La consigna ----------

export type IdMaleta = 'roja' | 'verde' | 'parda';
export const CONSIGNA = {
  cerrada: [
    'CONSIGNA. La persiana está bajada. Detrás cuelga la llave de las escaleras.',
    '«El personal solo se presenta si hay alguien a quien atender.» En el mostrador han dejado tres maletas.',
  ],
  pregunta: 'El impreso pide una maleta y qué es. Lo que declaréis, el sistema se lo cree.',
  maletas: {
    roja: { texto: 'Maleta roja', detalle: '«R. Salas. Contiene: abrigos»' },
    verde: { texto: 'Maleta verde', detalle: '«Viuda de Ortega. Contiene: loza»' },
    parda: { texto: 'Maleta parda', detalle: 'Sin nombre. No pone qué contiene' },
  } satisfies Record<IdMaleta, { texto: string; detalle: string }>,
  queEs: (maleta: string) => `${maleta}. ¿Qué declaráis que es?`,
  tazas: {
    sin: 'Algo falta para saber si dentro hay alguien',
    gastada: 'Ya contestó la parda',
    lista: 'Gratis, una vez: contesta quien esté vivo',
  },
  golpe: [
    'Golpeáis la taza contra el mostrador. La roja, nada. La verde, nada.',
    'La parda contesta: tres golpes, con los nudillos. No lleva nombre, pero lleva a alguien.',
  ],
  error: {
    objeto: 'IDENTIFICADA COMO OBJETO. Se deposita. No tiene que presentarse nadie, y nadie se presenta.',
    conNombre: 'Ya tiene titular. Que venga el titular. El titular no viene.',
  },
  rectificar: 'DECLARACIÓN INCORRECTA. Para rectificar hay que pagar la tasa: o la cordura de los tres, o discutirlo en ventanilla.',
  pagada: 'Rellenáis la rectificación. Por triplicado, y las tres copias preguntan lo mismo de otra manera.',
  correcta: [
    'La maleta parda, persona. El sistema se queda pensando. Una persona sin identificar debe presentarse en ventanilla.',
    'Como no puede, tiene que venir quien lleve la llave. Solo falta la firma de un responsable.',
  ],
  quienFirma: 'Quien firme queda registrado como responsable de esa persona. La megafonía lo sabrá, y puede nombrarle el primero.',
  firmada: (quien: string) => [
    `${quien} firma. En el registro: «Responsable: ${quien}».`,
    'Se levanta la persiana. Un empleado sin nombre en la placa mira la maleta, mira la firma y suspira.',
    'Deja la llave en el mostrador, se lleva la maleta parda adentro, con cuidado, y vuelve a bajar la persiana.',
  ],
  despues: (quien: string | null) => [
    'La persiana está bajada. Detrás se oye hablar bajito a dos personas. Una de ellas está dentro de una maleta.',
    ...(quien ? [`En el registro sigue poniendo: «Responsable: ${quien}».`] : ['En el registro, la casilla del responsable está tachada: ya os han cobrado.']),
  ],
};

/** En la ficha de quien firmó, mientras no se lo cobren. */
export const RESPONSABLE = 'Responsable de una maleta: la megafonía le nombrará antes.';

// ---------- Las escaleras y el laberinto ----------

export const BAJADA = {
  cerrada: ['Unas escaleras bajan por debajo de la máquina. La reja está cerrada con llave.', 'En la reja: «Llaves, en consigna».'],
  faltaOir: [
    'La llave gira, pero la reja no cede. Hay un impreso atado con un cordel.',
    '«Antes de bajar se oirá a las partes.» Son dos: el jefe de estación y su hija.',
  ],
  abre: ['La llave gira. Abajo, los altavoces dicen nombres, uno detrás de otro, sin prisa.'],
  umbral: 'Al pie de la máquina, con un micrófono delante, hay alguien enorme que no para de hablar.',
  contener: 'Contener: el jefe de estación podrá irse, y los de las maletas se quedan dentro.',
  eliminar: 'Eliminar: saldrán todos, pero nadie sabe decir qué se pierde si esto se apaga.',
  elegir: 'Cómo acabe se decide peleando.',
};

/** Una bifurcación: lo que pone en el letrero y lo que pone en cada puerta, de izquierda a derecha. */
export interface Tramo { enigma: string; puertas: string[]; buena: number }

/** Los enigmas, de Muse; los rótulos de las puertas, por validar. Sin rótulo, la puerta no lleva nombre. */
export const ENIGMAS: Tramo[] = [
  { enigma: '«El que obedece a su nombre, entra. El que calla, pasa. ¿Por qué puerta va el que quiere salir?»', puertas: ['FLUXOR', '', 'PRISTEL'], buena: 1 },
  { enigma: '«Tres maletas: una respira, una practica un nombre y una lleva fecha de mañana. ¿Cuál no se abre?»', puertas: ['RESPIRA', 'PRACTICA', 'MAÑANA'], buena: 2 },
  { enigma: '«La taza golpea aquí y contesta dentro. ¿Dónde está el dueño?»', puertas: ['SU NOMBRE', 'LA QUE SUENA'], buena: 1 },
  { enigma: '«Familia clasificada en 1987, tienda montada en 1994, turno asignado mañana. ¿Cuánto llevan esperando?»', puertas: ['MAÑANA', 'PENDIENTE', '1994'], buena: 1 },
  { enigma: '«El permiso premium cuesta más monedas de las que existen. ¿Quién puede pagarlo?»', puertas: ['NADIE', 'PREMIUM'], buena: 0 },
  { enigma: '«Si todo está en orden, claro. ¿Qué falta?»', puertas: ['CON SELLO', 'EN ORDEN', 'SIN SELLO'], buena: 2 },
];

export const LABERINTO = {
  puertaSinNombre: 'Puerta sin nombre',
  llega: 'Al otro lado ya no hay pasillo. Hay una máquina que llega hasta el techo.',
  entrada: [
    'La puerta da a unas escaleras. Bajan, suben, y acaban donde empezabais.',
    megafonia('Vuelvan a la casilla de salida. Si todo está en orden, claro.'),
  ],
  combate: ['Detrás de la puerta había una cola. Y os habéis colado.'],
  locura: [
    'Detrás de la puerta estáis los tres, de espaldas, abriendo una puerta. Ninguno se da la vuelta.',
    'Las paredes empiezan a decir nombres. Algunos son vuestros.',
    'Cordura a cero, hasta que os curéis: en el café o con un tónico.',
  ],
  /** Lo que se oye mientras no se cura. */
  voces: ['«…usted…»', '«…siguiente…»', '«…está en orden…»', '«…su nombre…»', '«…levante la mano…»', '«…pendiente…»'],
};

// ---------- Después ----------

export const DESPUES_PUESTO = {
  contencion: {
    llegada: [
      'La Clasificadora cabe en una carpeta. Por dentro sigue poniendo las cosas en orden.',
      'La cinta se para. En el puesto no queda nadie que clasifique. El jefe de estación mira la salida.',
      jefe('¿Ya puedo salir? ¿Así, sin sello? Llevo cuarenta años esperando un sello y resulta que era una puerta.'),
      hija('Se quedan dentro, pero sé dónde está cada uno. Volveremos. Y si no volvemos, que conste que lo dije en voz alta.'),
      'Se van los dos, por la carretera, con una maleta azul y dos tazas. Nadie les pide nada.',
      'En la sala de maletas, alguien golpea una taza. Tres veces. Espera. Otras tres.',
    ],
    torno: [
      'El torno está bloqueado: SIN CLASIFICAR NO SE PASA. Y ya no hay quien clasifique.',
      'Lo saltáis de uno en uno, pasando la carpeta de mano en mano. Detrás, las familias os miran y toman nota.',
    ],
    tornoDespues: 'El torno sigue bloqueado. Una niña lo está saltando por tercera vez.',
    varela: ['Etiqueta: VARELA. Golpeáis con los nudillos. Contesta.', 'Hay una tiza al lado, y una cruz en el suelo: aquí está. Para cuando vuelvan.'],
    maletas: 'Golpea una taza, dentro. No se cansa.',
    fluxor: 'Etiqueta: FLUXOR. Fecha de olvido: pendiente. Dentro ya no practica nadie. Escucha.',
    familia: ['La tarjeta sigue diciendo PENDIENTE. Ya no queda nadie que pueda cambiarla.'],
  },
  eliminacion: {
    llegada: [
      'No queda nada que archivar. La cinta se para, y los cierres de todas las maletas saltan a la vez.',
      'Salen despacio, de uno en uno, tapándose la cara por la luz. Algunos dicen su nombre para comprobarlo.',
      'El jefe de estación echa a correr hacia el café. Cuarenta años sin moverse de su sitio, y corre.',
      'Abraza a su hija por encima de la barra. Ella tiene el micrófono enchufado. En el café no se oye nada.',
    ],
    altavoz: [
      hija('Papá.'),
      'Lo han oído en todo el puesto. En el café, en persona, no lo ha oído nadie.',
      hija('Bienvenidos al Puesto Electrónico de Clasificación. Salid en orden. Los que lleváis años dentro, primero. Si todo está en orden, claro.'),
    ],
    torno: ['Paso abierto. Nadie cuenta a nadie.', 'En la pantalla, pequeño, abajo: HUECO REGISTRADO: 1.'],
    tornoDespues: 'PASO ABIERTO. HUECO REGISTRADO: 1.',
    varela: ['La maleta del señor Varela está abierta. Dentro queda el sombrero.', 'Él está en la barra del café. Cuando alguien le llama, no contesta. Ha aprendido.'],
    maletas: 'Todas abiertas. Las montañas ya no se mueven.',
    fluxor: 'Etiqueta: FLUXOR. Está abierta, como todas. Y vacía. El forro todavía está caliente.',
    familia: ['Están desmontando la tienda. Después de tantos años, nadie se acuerda de cómo se doblaba.'],
  },
  jefe: 'El jefe de estación mira a la gente salir. Lleva la maleta azul en la mano, sin etiqueta.',
  hija: 'Va diciendo nombres por el micrófono, para que nadie se quede atrás. Hoy contestar no cuesta nada.',
  altavoces: 'Mientras dure la cola de salida, la voz del puesto es la suya.',
};

/** El bulto que enlaza con lo que viene. El destino no se dice: el sello tapa el nombre. */
export const LISTA = [
  'Entre las maletas del andén hay una con una etiqueta de tres iniciales. Dentro solo hay una lista: DESTINOS CLASIFICADOS.',
  'El primero es Brumalta. El segundo, este puesto. Los dos tachados, los dos con la fecha buena.',
  'El tercero ya está sellado. El sello tapa el nombre, y es de hace una semana. Aún no habíais decidido ir a ningún sitio.',
];
export const LISTA_DESPUES = ['DESTINOS CLASIFICADOS. El tercero sigue sellado. Sigue siendo el vuestro.'];
export const TREN_ESPERA = {
  faltaLista: ['En el andén queda un bulto a vuestro nombre. El tren no sale con bultos sin reclamar.'],
  sube: ['Subís. El tren arranca antes de que nadie diga a dónde.'],
};

/** La hoja que se lee al salir de la zona. */
export const HOJA_PUESTO = {
  titulo: 'PARTE DE SALIDA',
  sujetos: 'Fluxor · Pristel · Crawly',
  lugar: 'Puesto Electrónico de Clasificación',
  hechos: {
    contencion: 'Los sujetos contienen a la Clasificadora. Dos empleados abandonan el puesto. El equipaje vivo permanece en custodia.',
    eliminacion: 'Los sujetos eliminan a la Clasificadora. El equipaje sale por su propio pie. En el registro consta un hueco.',
  },
  siguiente: 'Sellado. Véase la lista.',
  narrador: [
    'Está en el asiento, encima de la lista. El papel es nuevo. La cinta, no.',
    'Lo han rellenado a máquina. Aún estabais bajando las escaleras cuando alguien escribió la última línea.',
  ],
};
