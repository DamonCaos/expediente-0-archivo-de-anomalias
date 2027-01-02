/**
 * Qué hay en el campamento, en los muelles y en la cinta, según por dónde va
 * la partida. Qué pasa al tocarlo está en ciudad.ts.
 */
import { ALTURA_CINTA, FRENTE_PALANCA, PULSO } from '../datos/ciudad';
import type { Puesto } from '../datos/decorado';
import { CINTA, IBARRA, VECINOS_COLA, type IdBoca, type IdBulto } from '../datos/guion-ciudad';
import type { Casilla, IdMapa } from '../mapa/tipos';
import type { Partida } from '../progreso/progreso';
import { anomalia, cosa, type Cosa } from './cosa';
import { estadoDe, ibarraEn, ibarraPendiente, piezasIbarra } from './cosas-familia';

export type MapaCiudad = 'campamento' | 'muelles' | 'cinta';
type Estado = Pick<Partida, 'marcas' | 'resueltos' | 'desenlace'>;

/** Quien guarda la palanca del desvío: la primera pelea con megafonía. */
export const GUARDA = 'escaleras';
/** PEC se ha llevado la maleta de Varela y todavía no se ha desviado. Las partidas de antes de esto no lo tienen pendiente. */
export const trasladoPendiente = ({ marcas, desenlace }: Estado): boolean =>
  !desenlace && marcas.includes('retirada') && !marcas.includes('traslado');
/** Ya firmado y sin que haya pasado: las partidas que estaban a medias lo ven al volver al puesto. */
export const faltaRetirada = ({ marcas, resueltos, desenlace }: Estado): boolean =>
  !desenlace && marcas.includes('llave') && !marcas.includes('retirada') && !resueltos.includes(GUARDA);
/** Con quien la guarda fuera de combate se para, y vuelve a andar cuando se desvía el bulto. Tras el jefe, no anda ninguna. */
export const cintaEnMarcha = (p: Estado): boolean => !p.desenlace && !(trasladoPendiente(p) && p.resueltos.includes(GUARDA));

// ---------- Lo que pone la historia y no se toca ----------

/** De momento, solo lo de los Ibarra: su casa y las dos sillas del torno. */
export const piezasDe = (p: Pick<Partida, 'mapa' | 'marcas' | 'desenlace'>): Puesto[] => piezasIbarra(p);

/** El padre, mientras está ante el torno con las urnas. */
export const padreEnElTorno = (p: Partida): Cosa[] => (p.desenlace || p.marcas.includes('urnas') ? []
  : [cosa('padre', 'vecino', IBARRA.padre, 'Hablar', [13, 18], { dibujo: 'padre', miradas: ['right', 'right', 'down'], pendiente: true })]);

// ---------- Por sitios ----------

const campamento = (p: Partida): Cosa[] => {
  const fin = p.desenlace;
  const marca = (m: string) => p.marcas.includes(m);
  const falta = (pista: string) => !fin && !p.pistas.includes(pista);
  const vuelta = marca('urnas') || Boolean(fin);
  return [
    cosa('salida', 'puerta', 'Vuelta al puesto', 'Ir', [32, 10], { rotulo: 'AL PUESTO' }),

    cosa('guarda-sitios', 'vecino', VECINOS_COLA.guarda, 'Hablar', [14, 11],
      { dibujo: 'guarda-sitios', miradas: ['left', 'down', 'left', 'up'], muletilla: '«Está ocupado.»' }),
    cosa('tacha-turnos', 'vecino', VECINOS_COLA.tacha, 'Hablar', [9, 13],
      { dibujo: 'tacha-turnos', miradas: ['down', 'down', 'right'], muletilla: '«El jueves, no.»' }),
    cosa('con-prisa', 'vecino', VECINOS_COLA.prisa, 'Hablar', marca('traslado') || fin ? [6, 13] : [27, 11],
      { dibujo: 'con-prisa', miradas: ['right', 'up', 'left', 'down'], pendiente: !fin && !marca('albaranes') }),
    cosa('cola', 'mueble', 'La cuerda de la cola', 'Coger', [7, 10], { pulso: fin === 'eliminacion' ? PULSO.suelta : PULSO.cogida }),
    cosa('olla', 'mueble', 'La olla', 'Mirar', [7, 15]),

    cosa('familia-1987', 'nota', 'Tarjeta de turno', 'Leer', [3, 7], { dibujo: 'nota', pendiente: falta('familias') }),
    cosa('familia-manana', 'nota', 'Tarjeta de turno', 'Leer', [4, 16], { dibujo: 'nota', pendiente: falta('familias') && !marca('familia-manana') }),
    cosa('familia-pendiente', 'nota', 'Tarjeta de turno', 'Leer', [30, 17], { dibujo: 'nota', pendiente: falta('familias') && !marca('familia-pendiente') }),
    cosa('buzon', 'mueble', 'Tienda número 14', 'Mirar', [26, 8], { pendiente: !fin && !marca('buzon') }),

    ...(estadoDe(p) ? ibarraEn(p, 'campamento') : [
      cosa('madre', 'vecino', IBARRA.madre, 'Hablar', [19, 9],
        { dibujo: 'madre', miradas: ['up', 'down', 'up', 'left'], pendiente: ibarraPendiente(p) }),
      ...(vuelta ? [cosa('padre', 'vecino', IBARRA.padre, 'Hablar', [16, 7], { dibujo: 'padre', miradas: ['right', 'down'] })] : []),
      cosa('hijo', 'vecino', IBARRA.hijo, 'Hablar', [23, 12],
        { dibujo: 'hijo', miradas: ['down', 'left', 'down'], pendiente: ibarraPendiente(p) && !marca('ibarra-impreso') }),
      cosa('hija-pequena', 'vecino', IBARRA.hija, 'Hablar', [18, 14],
        { dibujo: 'hija-pequena', miradas: ['right', 'up', 'left'], pendiente: ibarraPendiente(p) && !marca('oida-hija') }),
      cosa('solicitud', 'nota', 'Solicitud de paso', 'Leer', [22, 9], { dibujo: 'nota', pendiente: falta('solicitud') }),
      cosa('tumbas', 'mueble', 'Dos cruces', 'Mirar', [25, 16]),
    ]),
  ];
};

const BOCAS: [IdBoca, [number, number]][] = [['roja', [11, 5]], ['azul', [14, 6]], ['verde', [17, 7]]];
const muelles = (p: Partida): Cosa[] => {
  const fin = p.desenlace;
  return [
    cosa('salida', 'puerta', 'Ventanilla de los muelles', 'Salir', [1, 4], { rotulo: 'AL PUESTO' }),
    cosa('bajada', 'puerta', 'Puerta oscura', 'Bajar', [5, 3], { rotulo: 'CINTA', pendiente: trasladoPendiente(p) }),
    ...BOCAS.map(([id, donde]) => cosa(`boca-${id}`, 'mueble', CINTA.bocas[id].nombre, 'Mirar', donde,
      { dibujo: `boca-${id}`, alza: 8, pendiente: trasladoPendiente(p) && !p.marcas.includes(`boca-${id}`) })),
    cosa('aviso-equipaje', 'nota', 'Aviso de equipaje', 'Leer', [5, 8], { dibujo: 'nota', pendiente: !fin && !p.pistas.includes('equipaje') }),
    cosa('acompanado', 'mueble', 'Bulto sin acompañar', 'Mirar', [7, 10], {
      dibujo: fin === 'eliminacion' ? 'bolsa-abierta' : 'bolsa-cerrada', bloquea: true,
      reflejo: fin === 'eliminacion' ? undefined : { dibujo: 'reflejo-uno', x: 73, y: 147 },
    }),
    // En el charco grande, delante de la última boca: por detrás de esa pared va la cinta.
    cosa('charco', 'mueble', 'Charco', 'Mirar', [18, 10], {
      pendiente: trasladoPendiente(p) && !p.marcas.includes('charco'),
      reflejo: fin === 'eliminacion' ? undefined : { dibujo: trasladoPendiente(p) ? 'reflejo-fila-varela' : 'reflejo-fila', x: 314, y: 184 },
    }),
  ];
};

/** Lo que va en la cinta se ve en lo alto y se toca desde el pasillo. */
const ALZA = 8 * 16 + 8 + 6 - ALTURA_CINTA;
const BULTOS: [IdBulto, number, number[]?][] = [['izquierda', 5], ['centro', 9, [3, 1]], ['derecha', 15, [2, 2]]];
const cinta = (p: Partida): Cosa[] => {
  const quieta = trasladoPendiente(p) && p.resueltos.includes(GUARDA);
  return [
    cosa('salida', 'puerta', 'Vuelta a los muelles', 'Subir', [1, 10], { rotulo: 'MUELLES' }),
    cosa('cocina', 'puerta', 'Puerta de la cocina', p.marcas.includes('cocina') ? 'Entrar' : 'Abrir', [19, 9], { rotulo: 'COCINA' }),
    ...(quieta ? BULTOS.map(([id, x, golpes]) => cosa(`bulto-${id}`, 'mueble', CINTA.bultos[id].nombre, 'Golpear', [x, 8],
      { dibujo: 'bulto-pardo', alza: ALZA, golpes, pendiente: !p.marcas.includes(`bulto-${id}`) })) : []),
    // Quien la guarda está delante de la palanca: mientras siga ahí, lo que se toca es a él.
    !p.desenlace && !p.resueltos.includes(GUARDA) && p.marcas.includes('retirada') ? anomalia(GUARDA, [12, 9])
      : cosa('palanca', 'mueble', 'Palanca del desvío', quieta ? 'Mover' : 'Mirar', [12, 8], { dibujo: 'palanca' }),
  ];
};

export const COSAS_CIUDAD: Record<MapaCiudad, (p: Partida) => Cosa[]> = { campamento, muelles, cinta };

/** Dónde se sale de cada uno al puesto: a dos casillas de la puerta, para que una E de más no devuelva dentro. */
export const PASO_CAMPAMENTO: Casilla = { tileX: 1, tileY: 13 };
export const FRENTE_CAMPAMENTO: Casilla = { tileX: 3, tileY: 13 };
export const PORTON: Casilla = { tileX: 35, tileY: 6 };
export const FRENTE_PORTON: Casilla = { tileX: 35, tileY: 8 };
export const PUERTA_COCINA: Casilla = { tileX: 34, tileY: 11 };
export const FRENTE_COCINA: Casilla = { tileX: 34, tileY: 9 };

/** Tras pelear con quien guarda la palanca. */
export const VUELTA_GUARDA: { mapa: IdMapa; casilla: Casilla } = { mapa: 'cinta', casilla: FRENTE_PALANCA };
