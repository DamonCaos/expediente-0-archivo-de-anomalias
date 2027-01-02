/**
 * La familia que no quiso pasar, desde que alguien tiene que firmar por ella:
 * lo que piensa cada hijo, lo que cuesta cada salida y qué es de ellos después.
 * Lo de antes de eso está en guion-ciudad.ts; cuándo sale cada cosa, en
 * src/historia/familia.ts.
 *
 * TODO ESTO ES PROVISIONAL, por validar por Javi. De la revisión 007 salen las
 * tres salidas, la tarjeta de «abuelo de sí mismo» y cómo acaba cada una. Lo
 * que cuesta no decidir (el permiso caduca y se pierde la casa del otro lado)
 * allí es solo un ejemplo: falta que Javi lo elija.
 */
import type { Desenlace } from '../historia/tipos';
import type { Frase } from './guion';
import { MEGAFONIA } from './guion-clasificadora';
import { IBARRA } from './guion-ciudad';

const dice = (quien: string) => (texto: string): Frase => ({ quien, texto });
const [padre, madre, hijo, hija] = Object.values(IBARRA).map(dice);
type Lineas = (string | Frase)[];

export type Decision = 'facturar' | 'duplicados' | 'quedarse';

/** Lo que dice la madre hasta que se puede decidir, y lo que pregunta entonces. */
export const ANTES_DE_DECIDIR = {
  faltanHijos: [madre('Preguntadles a ellos. Por separado: juntos, cada uno dice lo que cree que quiere el otro.')],
  faltaSolicitud: [madre('Leed la solicitud, está ahí clavada. Yo ya no sé si la leo o la recuerdo.')],
  pregunta: [
    madre('El impreso pide la firma de un testigo que no sea de la familia. Aquí todos somos ya de la familia de alguien.'),
    madre('El permiso vale mientras la máquina clasifique. Si se para, caduca, y la casa que nos dan allí pasa al siguiente.'),
  ],
  titulo: 'Familia Ibarra · Falta un testigo',
  texto: 'Cada salida cuesta algo, y se lee antes de firmar.',
  aunNo: { texto: 'Aún no', detalle: 'El permiso caduca si se para la máquina' },
  firmar: 'Firmar como testigos',
  noFirmar: 'No firmar',
};
/** Bruno, cuando ya se ha leído la solicitud: es él quien encuentra la salida rara. */
export const DUPLICADOS: Lineas = [
  hijo('He leído otro impreso del revés. «Duplicado por deterioro del titular.» Mis abuelos están bastante deteriorados.'),
  hijo('Si soy el duplicado de mi abuelo, el torno me abre. Habría que preguntarle a ella si quiere ser la abuela.'),
];

/** Cada salida: lo que dice de ella cada hijo, lo que cuesta y lo que pasa al firmar. */
export const SALIDAS: Record<Decision, { texto: string; detalle: string; falta?: string; antes: Lineas; coste: string[]; firmado: Lineas }> = {
  facturar: {
    texto: 'Facturar a los hijos', detalle: 'Pasan los cuatro. Dos, como bultos', falta: 'Sin leer el aviso de los muelles, no',
    antes: [
      hijo('Yo voy en la grande. Me doblo. Serán dos horas, ¿no? No pone cuántas, pero serán dos horas.'),
      hija('Yo no quiero. Pero él solo no va: se marea hasta en la cola. Si se mete, me meto. Con la cremallera abierta dos dedos.'),
      'El impreso no tiene casilla para los dos dedos. La madre vuelve a leer lo de «mamá» y no dice nada.',
    ],
    coste: [
      'LO QUE CUESTA. Bruno y Alma serán equipaje hasta que alguien los reclame al otro lado.',
      'En la sala de maletas no habéis visto a nadie reclamar nada.',
    ],
    firmado: [
      'Firmáis. El carro trae una maleta grande y una de mano. Bruno entra el primero, con prisa. Alma os mira a vosotros.',
      'La madre cierra la grande y deja la pequeña abierta dos dedos. El carro pasa por encima y la cierra.',
      dice(MEGAFONIA)('Equipaje acompañado, dos de dos. Ustedes ya pueden pasar. Su equipaje viaja aparte.'),
      'Los padres se van al torno. Está abierto para ellos. No pasan.',
    ],
  },
  duplicados: {
    texto: 'Pedir dos duplicados', detalle: 'Pasan con los nombres de sus abuelos', falta: 'Bruno ha leído algo. Preguntadle',
    antes: [
      hijo('Yo sería Anselmo. No es mi nombre, pero abre el torno. El mío no abre nada.'),
      hija('Yo no me quiero ir, y menos siendo la abuela. Si vamos todos, voy. Pero en casa me llamo Alma, y lo quiero por escrito.'),
      padre('Entonces mi hijo pasa a ser mi padre. Ya me regañaba como él.'),
    ],
    coste: [
      'LO QUE CUESTA. Bruno y Alma no constarán en ningún sitio. En los papeles cruzan dos ancianos muertos hace once años.',
      'El duplicado anula al original. No hay impreso para volver a ser quien se era.',
    ],
    firmado: [
      'Firmáis. Salen dos tarjetas, todavía calientes. En la de Bruno pone: ANSELMO IBARRA. DUPLICADO.',
      'Debajo, en pequeño: «Parentesco con el titular: abuelo de sí mismo».',
      'Desmontan la casa en diez minutos. Las urnas se quedan en la tierra: de cada nombre solo puede pasar uno.',
      dice(MEGAFONIA)('Don Anselmo Ibarra, adelante. Le veo mucho mejor.'),
      'Cruzan los cuatro. El último es el mayor de la familia. Tiene catorce años.',
    ],
  },
  quedarse: {
    texto: 'No pasar', detalle: 'Se quedan juntos. La casa de allí se pierde',
    antes: [
      hija('Yo me quedo. No es por miedo. Aquí sé quién es cada uno, y allí no sé ni cómo se llama la calle.'),
      hijo('Pues yo me quería ir. Mucho. Pero en una maleta no es irse, y solo tampoco.'),
    ],
    coste: [
      'LO QUE CUESTA. El permiso se devuelve. La casa del otro lado, con dos habitaciones, pasa al siguiente de la lista.',
      'Para volver a pedirla hay que ponerse a la cola. Por el final.',
    ],
    firmado: [
      'Firmáis la renuncia. Nadie la recoge: la ranura es para dar permisos, no para devolverlos.',
      'El padre dobla los dos billetes y los mete debajo de la mesa, donde cojea. Al rato, la casa vuelve a tener tejado.',
      'Bruno no ayuda con el tejado. Coge una silla y se pone a la cola. Por el final.',
    ],
  },
};

// ---------- Lo que es de ellos ----------

/** Ya firmado, o sin firmar y con el permiso caducado. */
export type Estado = Decision | 'caducado';
/** Antes de resolver la zona, o según cómo se resolvió. */
export type Momento = 'ahora' | Desenlace;
/** Lo que se toca de esta historia: los cuatro y lo que dejan. Dónde está cada cosa, en src/historia/cosas-familia.ts. */
export type IdIbarra = 'madre' | 'padre' | 'hijo' | 'hija-pequena' | 'solicitud' | 'tumbas' | 'solar' | 'postal'
  | 'maleta-bruno' | 'maleta-alma' | 'maletas-hijos' | 'sillas-libres';

const RESGUARDO = 'RESGUARDO. Familia Ibarra. Equipaje acompañado, dos bultos. Contenido: sin declarar.';
const TARJETA = 'TARJETA DE PASO, COPIA. Anselmo Ibarra. Edad: catorce años. Parentesco con el titular: abuelo de sí mismo.';
const URNAS_ENTERRADAS = 'Dos cruces: Anselmo y Remedios. Las urnas ya están enterradas. En la ventanilla constan como de viaje.';
const SIN_ENTERRAR = 'Dos cruces: Anselmo y Remedios. Las urnas siguen encima. Nadie ha tenido un rato para enterrarlas.';
const VUELTOS_A_ENTERRAR = 'Dos cruces: Anselmo y Remedios. Los han vuelto a enterrar. Se nota en la tierra, que ya no protesta.';
const SOLAR = 'El suelo está más claro donde estaba la casa.';

export const VIDA_IBARRA: Record<Estado, Partial<Record<Momento, Partial<Record<IdIbarra, Lineas>>>>> = {
  facturar: {
    ahora: {
      madre: [madre('Dicen que si oímos «mamá» es normal. No he oído nada. ¿Eso también es normal?')],
      padre: [padre('Nosotros ya podemos pasar. Está abierto. Estamos esperando a que pasen ellos.')],
      solicitud: [RESGUARDO, 'Al dorso, a lápiz: «La pequeña va con la cremallera abierta».'],
      tumbas: [SIN_ENTERRAR],
      'maleta-bruno': ['IBARRA, 1 de 2. Dentro, alguien lee la etiqueta en voz baja. Del revés.'],
      'maleta-alma': ['IBARRA, 2 de 2. La cremallera está cerrada. Por dentro la empujan dos dedos.'],
    },
    contencion: {
      madre: [
        madre('Sé cuál es cada una. Aquí ya no se las lleva nadie, pero tampoco hay quien sepa abrirlas.'),
        madre('Oigo «mamá» y no compruebo ninguna cremallera. Contesto.'),
      ],
      padre: [padre('Nos turnamos. Uno escucha y el otro duerme. Podíamos pasar, sí. También podíamos no pasar.')],
      solicitud: [RESGUARDO, 'Alguien ha añadido, a lápiz: «Sala de maletas, al fondo. Están sus padres».'],
      tumbas: [SIN_ENTERRAR],
      'maleta-bruno': ['IBARRA, 1 de 2. Golpeáis. Bruno contesta, y luego lee la etiqueta en voz alta, para que conste que está.'],
      'maleta-alma': ['IBARRA, 2 de 2. La cremallera ha cedido dos dedos. Más no se abre. Por el hueco, su madre le coge la mano.'],
    },
    eliminacion: {
      madre: [madre('Oí «mamá» y comprobé la cremallera, como ponía. La comprobé dos veces. Para pedir perdón por eso no hay impreso.')],
      padre: [padre('Salían a cientos. Los he encontrado porque él iba leyendo en voz alta las etiquetas del suelo.')],
      hijo: [hijo('Por dentro no pone nada. Ni del derecho ni del revés.')],
      'hija-pequena': [hija('No suelto el asa. Ya sé que no hace falta.')],
      'maletas-hijos': ['Una maleta grande y una de mano, abiertas. En la pequeña, la cremallera está forzada desde dentro.'],
      solicitud: [RESGUARDO, 'Está tachado con tanta fuerza que se ha roto el papel.'],
      tumbas: [SIN_ENTERRAR],
    },
  },
  duplicados: {
    ahora: {
      solicitud: [TARJETA, 'Al pie: «No se atienden reclamaciones del original».'],
      tumbas: [URNAS_ENTERRADAS],
      solar: [SOLAR, 'Ya hay una cuerda alrededor y un cartel: «OCUPADO».'],
    },
    contencion: {
      solicitud: [TARJETA, 'Sigue valiendo. No queda nadie que pueda anularla, ni corregirla.'],
      tumbas: [URNAS_ENTERRADAS],
      solar: [SOLAR, 'La cuerda sigue puesta. Dentro no ha entrado nadie.'],
      postal: [
        'Una postal. El matasellos es del mes que viene. «Hemos llegado. La casa tiene dos habitaciones.»',
        '«Alma no contesta cuando la llaman Remedios. Dicen que será la edad.»',
      ],
    },
    eliminacion: {
      solicitud: [TARJETA, 'En todo el puesto se han despegado las etiquetas. Esta tarjeta sigue pegada: el trámite ya estaba hecho.'],
      tumbas: [URNAS_ENTERRADAS],
      solar: [SOLAR, 'Alguien ha quitado la cuerda. Nadie ha puesto nada.'],
      postal: [
        'Una postal. El matasellos es del mes que viene. «Hemos llegado. Aquí también hay que enseñar la tarjeta.»',
        '«A Bruno no le dejan ir al colegio: consta que ya se jubiló. Ha ido a reclamar. Lee los impresos del revés.»',
      ],
    },
  },
  quedarse: {
    ahora: {
      madre: [madre('Veintisiete años tendiendo dentro, por si nos llamaban. Hoy he tendido fuera.')],
      padre: [padre('La mesa ya no cojea. Mis padres siempre decían que esos billetes servirían para algo.')],
      hijo: [hijo('No estoy enfadado. Estoy en la cola, que no es lo mismo. Mientras, leo impresos del revés. Pagan en caldo.')],
      'hija-pequena': [hija('Mi madre ha tendido fuera y mi padre silba. Somos tres contentos y uno que espera.')],
      solicitud: ['SOLICITUD DE PASO. Cruzada con una raya: «RENUNCIA». El sello dice que se ha recibido con extrañeza.'],
      tumbas: ['Dos cruces: Anselmo y Remedios. Las urnas ya están enterradas. Alguien ha puesto una silla al lado.'],
    },
    contencion: {
      madre: [madre('No es la salida que pedimos. Pero esta la hemos hecho nosotros, y no caduca.')],
      padre: [padre('Son cuatro tornillos y un cartel. Lo que pesaba era el cartel.')],
      hijo: [hijo('El letrero lo he escrito yo. Del derecho. Mañana me voy por ahí. Andando, y con mi nombre.')],
      'hija-pequena': [hija('El último tornillo lo he aflojado yo. Yo no me voy. Pero que se pueda.')],
      solicitud: ['SOLICITUD DE PASO. Por detrás han dibujado un torno desmontado, con las piezas numeradas.'],
      tumbas: ['Dos cruces: Anselmo y Remedios. Al lado hay una silla, y alguien la usa: la hierba está pisada.'],
    },
    eliminacion: {
      madre: [madre('Al otro lado no nos espera ninguna casa. Por suerte, la nuestra se pliega.')],
      padre: [padre('Mis padres vienen con nosotros. Esta vez van en brazos, y no en la lista.')],
      hijo: [hijo('En el registro hemos puesto cuatro nombres. El mío lo he escrito yo. Está bien escrito.')],
      'hija-pequena': [hija('Yo no me quería ir. Pero ahora también se puede volver. Así, sí.')],
      solicitud: ['SOLICITUD DE PASO. Por detrás, con cuatro letras distintas: «Tomás. Nieves. Bruno. Alma. Pasamos juntos».'],
      tumbas: ['Dos cruces y dos huecos en la tierra. Se los han llevado.'],
      solar: [SOLAR, 'Han dejado la olla buena, con una nota: «Para quien llegue».'],
      'sillas-libres': ['Dos sillas vacías delante del torno, mirando a la cola. En cada una hay un cartel: «LIBRE».'],
    },
  },
  caducado: {
    contencion: {
      madre: [madre('El permiso caducó al pararse la máquina. La casa de allí ya es del siguiente. He puesto la mesa en esta.')],
      padre: [padre('El torno está bloqueado para todos. Por una vez, nos tratan igual.')],
      hijo: [hijo('Al final no ha hecho falta que decida nadie. Yo ya había decidido.')],
      'hija-pequena': [hija('Nos quedamos. No ha sido porque lo dijera yo, pero nos quedamos.')],
      solicitud: ['SOLICITUD DE PASO. APROBADA. Encima, con otra tinta: «CADUCADA». Los dos sellos están bien puestos.'],
      tumbas: [VUELTOS_A_ENTERRAR],
    },
    eliminacion: {
      madre: [madre('Ahora se puede pasar, pero el permiso ha caducado y la casa de allí ya es del siguiente. Habrá que llevarse esta.')],
      padre: [padre('El torno está abierto y no pregunta. Llevo un rato mirándolo, por si se arrepiente.')],
      hijo: [hijo('Está abierto. Mi madre dice que mañana. Yo ya tengo los zapatos puestos.')],
      'hija-pequena': [hija('Bruno ya se ha puesto los zapatos. Le he escondido uno.')],
      solicitud: ['SOLICITUD DE PASO. APROBADA. Encima, con otra tinta: «CADUCADA». Los dos sellos se están despegando.'],
      tumbas: [VUELTOS_A_ENTERRAR],
    },
  },
};

/** Si se quedaron y no hay quien clasifique, el torno ya no hay que saltarlo. */
export const SALIDA_VECINAL = {
  rotulo: 'SALIDA VECINAL',
  cruza: [
    'El torno está en el suelo, en piezas, ordenadas por tamaño. Los Ibarra llevan veintisiete años desmontando una casa.',
    'En el hueco han colgado un cartel: SALIDA VECINAL. No hay que enseñar nada. Alguno enseña algo, por costumbre.',
  ],
  despues: 'El hueco donde estaba el torno. Hay quien da las gracias al pasar y quien pide perdón.',
};
