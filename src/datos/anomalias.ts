import type { Especie } from '../combate/tipos';
import { RESISTE, TEME } from './elementos';

/**
 * Fichas de anomalías. Su figura va en src/arte/figuras.ts.
 *
 * Contener o eliminar: contenida deja su expediente, y con varios el grupo
 * aprende un poder; eliminada paga más y puede soltar equipo u objetos. Un
 * jefe contenido, además, puede acudir en combate (invocaciones.ts).
 */
const LISTA: Especie[] = [
  {
    id: 'archivero',
    nombre: 'Archivero ahogado',
    clase: 'Archivable',
    base: { pvMax: 125, pmMax: 10, corduraMax: 30, fuerza: 15, defensa: 5, agilidad: 8, inteligencia: 9, carisma: 3 },
    experiencia: 30,
    dinero: 18,
    // Un expediente cerrado con lacre la aquieta; empapada, no arde.
    afinidad: { lacre: TEME, fuego: RESISTE },
    dibujo: 'archivero',
    conducta: [{ clave: 'susurro', probabilidad: 0.3 }, { clave: 'salpicadura', probabilidad: 0.15 }],
    botin: {
      piezas: ['fluxor-proteccion-1', 'pristel-proteccion-2', 'crawly-proteccion-1'],
      probabilidadPieza: 0.12, objeto: 'pocion', probabilidadObjeto: 0.3,
    },
    poderes: [
      { expedientes: 1, personaje: 'crawly', accion: 'marea-de-tinta' },
      { expedientes: 8, personaje: 'pristel', accion: 'respirar-juntos' },
    ],
  },
  {
    id: 'sello-viviente',
    nombre: 'Sello viviente',
    clase: 'Archivable',
    base: { pvMax: 84, pmMax: 10, corduraMax: 30, fuerza: 12, defensa: 8, agilidad: 13, inteligencia: 14, carisma: 3 },
    experiencia: 24,
    dinero: 14,
    // Es lacre: el fuego la derrite y más lacre no le hace nada.
    afinidad: { fuego: TEME, lacre: RESISTE },
    dibujo: 'sello-viviente',
    conducta: [{ clave: 'estampado', probabilidad: 0.3 }, { clave: 'denegado', probabilidad: 0.15 }],
    botin: {
      piezas: ['fluxor-sello-2', 'pristel-sello-1', 'crawly-sello-1'],
      probabilidadPieza: 0.12, objeto: 'tonico-cordura', probabilidadObjeto: 0.25,
    },
    poderes: [{ expedientes: 2, personaje: 'fluxor', accion: 'precinto' }],
  },
  // Los tumores de la anomalía de Brumalta: el día que se repite, y quien lo
  // cose. Nombres, números y dibujos provisionales. No enseñan poderes, y lo
  // de deshacer rondas es solo del Relojero.
  {
    id: 'esqueleto-campanario',
    nombre: 'Esqueleto del campanario',
    clase: 'Archivable',
    base: { pvMax: 90, pmMax: 0, corduraMax: 30, fuerza: 12, defensa: 7, agilidad: 14, inteligencia: 8, carisma: 3 },
    experiencia: 24,
    dinero: 14,
    // Las balas pasan entre las costillas; el lacre las pega, y no repican.
    afinidad: { lacre: TEME, plomo: RESISTE },
    dibujo: 'esqueleto-campanario',
    // Rápido y flojo, pero cuando repica lo oyen los tres.
    conducta: [{ clave: 'campanada', probabilidad: 0.35 }],
    botin: {
      piezas: ['fluxor-arma-2', 'pristel-sello-2', 'crawly-sello-2'],
      probabilidadPieza: 0.1, objeto: 'tonico-cordura', probabilidadObjeto: 0.25,
    },
    poderes: [],
  },
  {
    id: 'muerto-de-ayer',
    nombre: 'Muerto de ayer',
    clase: 'Archivable',
    base: { pvMax: 118, pmMax: 0, corduraMax: 30, fuerza: 16, defensa: 5, agilidad: 6, inteligencia: 6, carisma: 3 },
    experiencia: 28,
    dinero: 18,
    // Hilo seco y traje de entierro: arde. A la umbra ya la conoce.
    afinidad: { fuego: TEME, umbra: RESISTE },
    dibujo: 'muerto-de-ayer',
    // Lento y de uno en uno: pega fuerte y cose bocas.
    conducta: [{ clave: 'puntada', probabilidad: 0.35 }],
    botin: {
      piezas: ['fluxor-proteccion-2', 'pristel-proteccion-1', 'crawly-proteccion-2'],
      probabilidadPieza: 0.1, objeto: 'pocion', probabilidadObjeto: 0.3,
    },
    poderes: [],
  },
  {
    id: 'masa-madre',
    nombre: 'Masa madre',
    clase: 'Archivable',
    base: { pvMax: 117, pmMax: 0, corduraMax: 30, fuerza: 8, defensa: 8, agilidad: 5, inteligencia: 8, carisma: 3 },
    experiencia: 26,
    dinero: 15,
    // Al horno se acaba; lo demás lo absorbe.
    afinidad: { fuego: TEME, tinta: RESISTE },
    dibujo: 'masa-madre',
    // Cura a quien la acompaña. Sola, apenas pega.
    conducta: [{ clave: 'fermentar', probabilidad: 0.5 }, { clave: 'hincharse', probabilidad: 0.2 }],
    botin: {
      piezas: ['fluxor-proteccion-1', 'pristel-proteccion-2', 'crawly-proteccion-1'],
      probabilidadPieza: 0.1, objeto: 'pocion', probabilidadObjeto: 0.3,
    },
    poderes: [],
  },
  {
    id: 'borron',
    nombre: 'El borrón',
    clase: 'Archivable',
    base: { pvMax: 72, pmMax: 0, corduraMax: 30, fuerza: 10, defensa: 5, agilidad: 16, inteligencia: 10, carisma: 3 },
    experiencia: 24,
    dinero: 14,
    // El lacre le pone bordes. En la umbra, uno más.
    afinidad: { lacre: TEME, umbra: RESISTE },
    dibujo: 'borron',
    conducta: [{ clave: 'borrar-nombre', probabilidad: 0.4 }],
    sinTocar: { estado: 'borroso', texto: 'Nadie ha tocado a El borrón: pierde los bordes.' },
    botin: {
      piezas: ['fluxor-sello-1', 'pristel-sello-1', 'crawly-sello-1'],
      probabilidadPieza: 0.1, objeto: 'tonico-cordura', probabilidadObjeto: 0.3,
    },
    poderes: [],
  },
  {
    id: 'revisor-sin-billete',
    nombre: 'Revisor sin billete',
    clase: 'Archivable',
    base: { pvMax: 117, pmMax: 0, corduraMax: 30, fuerza: 12, defensa: 8, agilidad: 10, inteligencia: 8, carisma: 3 },
    experiencia: 26,
    dinero: 16,
    // De plomo es su perforadora. La tinta, su oficio.
    afinidad: { plomo: TEME, tinta: RESISTE },
    dibujo: 'revisor-sin-billete',
    conducta: [{ clave: 'perforar', probabilidad: 0.5 }],
    botin: {
      piezas: ['fluxor-sello-2', 'pristel-sello-2', 'crawly-sello-2'],
      probabilidadPieza: 0.1, objeto: 'botiquin', probabilidadObjeto: 0.3,
    },
    poderes: [],
  },
  {
    id: 'reloj-de-arena',
    nombre: 'Reloj de arena humano',
    clase: 'Archivable',
    base: { pvMax: 117, pmMax: 0, corduraMax: 30, fuerza: 11, defensa: 8, agilidad: 7, inteligencia: 8, carisma: 3 },
    experiencia: 30,
    dinero: 18,
    // La arena al fuego es vidrio. Una bala solo la remueve.
    afinidad: { fuego: TEME, plomo: RESISTE },
    dibujo: 'reloj-de-arena',
    // Solo ataca: lo suyo es la arena.
    conducta: [],
    arena: { cada: 3, cura: 0.12, texto: 'Cae el último grano y Reloj de arena humano se da la vuelta.' },
    botin: {
      piezas: ['fluxor-proteccion-2', 'pristel-proteccion-1', 'crawly-proteccion-2'],
      probabilidadPieza: 0.1, objeto: 'pocion', probabilidadObjeto: 0.3,
    },
    poderes: [],
  },
  {
    // Cose los días para que nadie envejezca ni salga. Jefe de Brumalta.
    id: 'relojero',
    nombre: 'El Relojero',
    numero: '001',
    clase: 'Sin expediente',
    base: { pvMax: 420, pmMax: 0, corduraMax: 60, fuerza: 21, defensa: 8, agilidad: 11, inteligencia: 16, carisma: 6 },
    experiencia: 90,
    dinero: 120,
    // Está cosido con hilo viejo. El papeleo no le dice nada: no tiene.
    afinidad: { fuego: TEME, lacre: RESISTE },
    dibujo: 'relojero',
    conducta: [
      { clave: 'aguja', probabilidad: 0.35 }, { clave: 'campanada', probabilidad: 0.35 }, { clave: 'puntada', probabilidad: 0.2 },
    ],
    rebobina: { cada: 3, texto: 'El Relojero tira del hilo. Las agujas desandan y la ronda se deshace para el grupo.' },
    observaciones: [
      { texto: 'Lleva la cuenta de lo que hace cada uno. Con los dedos. No le gusta contar lo mismo dos veces.' },
      { texto: 'No es un traje: está cosido. El hilo es viejo, y está seco como yesca.', revela: ['fuego'] },
      { texto: 'Dos pasos adelante y uno atrás. Cuando desanda, no se mira a sí mismo: os mira a vosotros.' },
    ],
    // Un arma segura, de las que nadie más suelta: contenerlo da una
    // invocación, así que eliminarlo también tiene que valer la pena.
    botin: {
      piezas: ['fluxor-arma-1', 'fluxor-arma-2', 'pristel-arma-1', 'pristel-arma-2', 'crawly-arma-1', 'crawly-arma-2'],
      probabilidadPieza: 1, objeto: 'tonico-cordura', probabilidadObjeto: 1,
    },
    poderes: [],
  },

  // Las del puesto. Las tres comunes y el jefe son de Javi; números y
  // conducta, provisionales: se miden con `npm run simular`.
  {
    id: 'maleta-mimico',
    nombre: 'Maleta mímico',
    clase: 'Archivable',
    base: { pvMax: 150, pmMax: 0, corduraMax: 30, fuerza: 19, defensa: 9, agilidad: 9, inteligencia: 6, carisma: 3 },
    experiencia: 42,
    dinero: 26,
    // Cuero viejo y forro de tela: arde. El plomo se lo traga.
    afinidad: { fuego: TEME, plomo: RESISTE },
    dibujo: 'maleta-mimico',
    conducta: [{ clave: 'mordisco', probabilidad: 0.35 }, { clave: 'lametazo', probabilidad: 0.25 }],
    botin: {
      piezas: ['fluxor-proteccion-2', 'pristel-proteccion-2', 'crawly-proteccion-2'],
      probabilidadPieza: 0.12, objeto: 'pocion', probabilidadObjeto: 0.35,
    },
    poderes: [],
  },
  {
    // Nunca viene uno: son el enjambre.
    id: 'enjambre-de-tickets',
    nombre: 'Ticket perdido',
    clase: 'Archivable',
    base: { pvMax: 68, pmMax: 0, corduraMax: 30, fuerza: 12, defensa: 5, agilidad: 17, inteligencia: 8, carisma: 3 },
    experiencia: 16,
    dinero: 9,
    // Papel: arde, y una bala solo le hace otro agujero.
    afinidad: { fuego: TEME, plomo: RESISTE },
    dibujo: 'enjambre-de-tickets',
    conducta: [{ clave: 'recorte', probabilidad: 0.25 }],
    botin: {
      piezas: ['fluxor-sello-2', 'pristel-sello-2', 'crawly-sello-2'],
      probabilidadPieza: 0.04, objeto: 'tonico-cordura', probabilidadObjeto: 0.15,
    },
    poderes: [],
  },
  {
    id: 'burocratico-fentanilo',
    nombre: 'Burocrático fentanilo',
    clase: 'Archivable',
    base: { pvMax: 165, pmMax: 0, corduraMax: 30, fuerza: 17, defensa: 8, agilidad: 14, inteligencia: 10, carisma: 3 },
    experiencia: 40,
    dinero: 30,
    // Un expediente cerrado es lo único que le para. La umbra la lleva de serie.
    afinidad: { lacre: TEME, umbra: RESISTE },
    dibujo: 'burocratico-fentanilo',
    conducta: [{ clave: 'coger-numero', probabilidad: 0.35 }, { clave: 'colarse', probabilidad: 0.25 }],
    botin: {
      piezas: ['fluxor-arma-2', 'pristel-arma-2', 'crawly-arma-2'],
      probabilidadPieza: 0.08, objeto: 'botiquin', probabilidadObjeto: 0.3,
    },
    poderes: [],
  },
  {
    id: 'burocratico-maximo',
    nombre: 'Burocrático máximo',
    expediente: 'La Clasificadora',
    clase: 'Sin expediente',
    base: { pvMax: 760, pmMax: 0, corduraMax: 60, fuerza: 27, defensa: 11, agilidad: 12, inteligencia: 18, carisma: 1 },
    experiencia: 180,
    dinero: 220,
    // Un sello bien puesto le baja los humos. La tinta la gasta él en firmarse libros.
    afinidad: { lacre: TEME, tinta: RESISTE },
    dibujo: 'burocratico-maximo',
    conducta: [
      { clave: 'consejo-del-dia', probabilidad: 0.3 }, { clave: 'hombre-de-alto-valor', probabilidad: 0.28 },
      { clave: 'no-me-interrumpas', probabilidad: 0.16 }, { clave: 'ducha-fria', probabilidad: 0.1 },
    ],
    observaciones: [
      { texto: 'Lleva el micrófono pegado con cinta. Hace rato que no habla para vosotros.' },
      { texto: 'Cada vez que alguien pone un sello en orden, se le corta la voz.', revela: ['lacre'] },
      { texto: 'La megafonía dice los nombres un instante antes de que él mueva los labios.' },
    ],
    botin: {
      piezas: ['fluxor-arma-1', 'fluxor-arma-2', 'pristel-arma-1', 'pristel-arma-2', 'crawly-arma-1', 'crawly-arma-2'],
      probabilidadPieza: 1, objeto: 'tonico-cordura', probabilidadObjeto: 1,
    },
    poderes: [],
  },
];

export const ESPECIES: Record<string, Especie> = Object.fromEntries(LISTA.map((e) => [e.id, e]));

/** Lo que pone en la carpeta de esa especie: su nombre o, si no es lo mismo, el del expediente. */
export const nombreExpediente = (especie: string): string => ESPECIES[especie].expediente ?? ESPECIES[especie].nombre;
