/**
 * Qué hay en cada sitio de la segunda zona, según por dónde va la partida.
 * Qué pasa al tocarlo está en clasificadora.ts.
 */
import { ESCALERAS, PUERTA_MALETAS, TORNO } from '../datos/clasificadora';
import { SALIDA_VECINAL } from '../datos/guion-familia';
import type { Casilla, IdMapa } from '../mapa/tipos';
import type { Partida } from '../progreso/progreso';
import { anomalia, cosa, en, type Cosa } from './cosa';
import {
  COSAS_CIUDAD, PASO_CAMPAMENTO, PORTON, PUERTA_COCINA, VUELTA_GUARDA, padreEnElTorno, type MapaCiudad,
} from './cosas-ciudad';
import { ibarraEn, salidaVecinal } from './cosas-familia';
import { COSAS_LABERINTO, type MapaLaberinto } from './cosas-laberinto';
import { yaEn } from './tipos';

export type MapaZona2 = 'vagon' | 'puesto' | MapaCiudad | 'maletas' | MapaLaberinto | 'clasificadora';
export const JEFE_ZONA2 = 'burocratico-maximo';

/** Dónde se queda el grupo tras cada combate fijo. */
export const VUELTAS_CLASIFICADORA: Record<string, { mapa: IdMapa; casilla: Casilla }> = {
  'maleta-ajena': { mapa: 'vagon', casilla: { tileX: 20, tileY: 3 } },
  escaleras: VUELTA_GUARDA,
  [JEFE_ZONA2]: { mapa: 'clasificadora', casilla: { tileX: 10, tileY: 8 } },
};

const vagon = (p: Partida): Cosa[] => {
  const fin = p.casos.brumalta!.desenlace;
  const puerta = cosa('puerta', 'puerta', 'Puerta del vagón', 'Abrir', [26, 4]);
  const cajon = cosa('cajon-relojero', 'mueble', fin === 'contencion' ? 'Cajón del Relojero' : 'Cajón del Relojero · histórico', 'Abrir', [18, 2],
    { pendiente: p.fase === 'llegada' && !p.marcas.includes('cajon') });
  // Para quien quiera quedarse un rato: no dan nada ni hacen falta.
  const ventanilla = cosa('ventanilla', 'mueble', 'Ventanilla', 'Mirar', [14, 2]);
  const asiento = cosa('asiento', 'mueble', 'Un asiento libre', 'Sentarse', [12, 5]);
  if (yaEn(p, 'salida')) {
    return [
      puerta, cajon, ventanilla, asiento,
      cosa('cajon-clasificadora', 'mueble', p.desenlace === 'contencion' ? 'Cajón de la Clasificadora' : 'Cajón de la Clasificadora · histórico', 'Abrir', [22, 5]),
      cosa('expediente', 'nota', 'Parte de salida en vuestro asiento', 'Leer', [7, 5], { dibujo: 'expediente', pendiente: true }),
    ];
  }
  // Nadie la ha visto subir: está ahí cuando vuelve la luz.
  const hay = p.marcas.includes('parada') && !p.resueltos.includes('maleta-ajena');
  return [puerta, cajon, ventanilla, ...(hay ? [anomalia('maleta-ajena', [24, 3])] : [])];
};

const puesto = (p: Partida): Cosa[] => {
  const falta = (pista: string) => !fin && !p.pistas.includes(pista);
  const marca = (m: string) => p.marcas.includes(m);
  const fin = p.desenlace;
  /** Contenida la Clasificadora, no queda quien abra el torno: hay que saltarlo. */
  const cerrado = fin ? !marca('paso') : !marca('torno');
  const gente: Cosa[] = fin === 'contencion' ? []
    : fin ? [
      cosa('jefe', 'vecino', 'Jefe de estación', 'Mirar', [26, 13], { dibujo: 'jefe-de-estacion' }),
      cosa('hija', 'vecino', 'La hija', 'Mirar', [27, 13], { dibujo: 'hija-del-jefe' }),
    ] : [
      cosa('jefe', 'vecino', 'Jefe de estación', 'Hablar', [19, 14],
        { dibujo: 'jefe-de-estacion', miradas: ['down', 'left', 'down', 'right'], pendiente: falta('reclamar') }),
      // Cuando él se va, se va con él. A tres casillas: más cerca, se mira la maleta al ir a hablarle.
      cosa('maleta-jefe', 'mueble', 'Maleta del jefe', 'Mirar', [16, 14], { dibujo: 'maleta-azul', bloquea: true }),
      cosa('hija', 'vecino', 'La hija del jefe', 'Hablar', [32, 13],
        { dibujo: 'hija-del-jefe', miradas: ['down', 'left'], pendiente: falta('tazas') }),
    ];
  return [
    salidaVecinal(p) ? cosa('torno', 'mueble', 'Salida vecinal', 'Pasar', en(TORNO), { dibujo: 'torno-abierto', bloquea: cerrado || undefined, pendiente: cerrado })
      : cosa('torno', 'mueble', 'Torno del control', fin === 'contencion' && cerrado ? 'Saltar' : 'Pasar', en(TORNO),
        { dibujo: cerrado ? 'torno-cerrado' : 'torno-abierto', bloquea: cerrado || undefined, pendiente: cerrado }),
    ...gente,
    ...padreEnElTorno(p), ...ibarraEn(p, 'puesto'),
    // En el andén hasta que PEC se la lleva; desviada, en la terraza, a la vista de la hija.
    ...(marca('torno') && (!marca('retirada') || marca('traslado') || fin)
      ? [cosa('varela', 'mueble', 'Maleta del señor Varela', 'Mirar', marca('traslado') ? [29, 14] : [22, 17],
        { dibujo: fin === 'eliminacion' ? 'maleta-abierta' : 'maleta-parda', golpes: fin === 'eliminacion' ? undefined : [3, 1] })] : []),
    cosa('cafe', 'puerta', 'Café del puesto', 'Entrar', [30, 12], { rotulo: 'CAFÉ' }),
    cosa('tazas', 'mueble', 'Dos tazas', 'Golpear', [35, 13], { dibujo: fin ? 'mesa-sin-tazas' : 'mesa-tazas' }),
    cosa('objetos', 'puerta', 'Objetos perdidos', 'Entrar', [15, 11]),
    cosa('consigna', 'puerta', 'Consigna', 'Mirar', [8, 11], { pendiente: !fin && !marca('llave') }),
    cosa('cartel', 'nota', 'Cartel de la oficina PEC', 'Leer', [18, 11], { dibujo: 'nota', pendiente: falta('cartel') }),
    cosa('norma', 'nota', 'Norma de consigna', 'Leer', [5, 11], { dibujo: 'nota', pendiente: falta('norma') }),
    cosa('campamento', 'puerta', 'El campamento', 'Ir', en(PASO_CAMPAMENTO), { rotulo: 'CAMPAMENTO', pendiente: falta('familias') }),
    cosa('muelles', 'puerta', 'Ventanilla de los muelles', 'Entrar', en(PORTON), { rotulo: 'MUELLES' }),
    ...(marca('cocina') ? [cosa('cocina', 'puerta', 'Cocina del café', 'Entrar', en(PUERTA_COCINA), { rotulo: 'COCINA' })] : []),
    cosa('puerta-maletas', 'puerta', 'Sala de maletas', 'Entrar', en(PUERTA_MALETAS), { pendiente: falta('manana') }),
    cosa('escaleras', 'puerta', 'Escaleras de la máquina', fin ? 'Mirar' : 'Bajar', en(ESCALERAS)),
    ...(fin ? [
      cosa('maleta-iniciales', 'mueble', 'Maleta con tres iniciales', 'Abrir', [14, 21], { dibujo: 'maleta-alta', pendiente: !marca('lista') }),
      cosa('tren', 'puerta', 'Tren nocturno', 'Subir', [9, 22], { pendiente: marca('lista') }),
    ] : []),
  ];
};

/** Con la madre al pie del montón, lo que se toca es a ella. */
const montonOIbarra = (p: Partida): Cosa[] => {
  const suyos = ibarraEn(p, 'maletas');
  return suyos.some((c) => c.id === 'madre') ? suyos : [...suyos, cosa('monton', 'mueble', 'Montaña de maletas', 'Mirar', [10, 5])];
};

export const COSAS_CLASIFICADORA: Record<MapaZona2, (p: Partida) => Cosa[]> = {
  vagon,
  puesto,
  ...COSAS_CIUDAD,
  maletas: (p) => [
    cosa('salida', 'puerta', 'Vuelta al puesto', 'Salir', [10, 11]),
    cosa('maleta-respira', 'mueble', 'Maleta que respira', 'Mirar', [7, 9]),
    cosa('maleta-practica', 'mueble', 'Maleta que habla', 'Escuchar', [11, 7]),
    cosa('maleta-fluxor', 'mueble', 'Maleta con etiqueta', 'Leer', [7, 7], { pendiente: !p.desenlace && !p.pistas.includes('manana') }),
    ...montonOIbarra(p),
  ],
  ...COSAS_LABERINTO,
  clasificadora: () => [
    cosa('salida', 'puerta', 'Pasillo anterior', 'Volver', [10, 10]),
    cosa('jefe-zona', 'anomalia', 'Burocrático máximo', 'Acercarse', [10, 5], { dibujo: JEFE_ZONA2, bloquea: true }),
  ],
};

/** Los letreros del puesto, y el número de portal de la tienda con buzón. En casillas. */
export const rotulosClasificadora = (p: Partida): { texto: string; x: number; y: number }[] => (p.mapa === 'campamento' ? [{ texto: '14', x: 28.2, y: 4.7 }] : [
  { texto: 'CONSIGNA', x: 8.5, y: 7.7 },
  { texto: 'OBJETOS PERDIDOS', x: 15.5, y: 7.7 },
  { texto: 'MALETAS', x: 24.5, y: 8 },
  { texto: 'CLASIFICACIÓN', x: 19.3, y: 1.8 },
  { texto: p.desenlace === 'contencion' ? 'SIN CLASIFICAR' : p.desenlace ? 'PASO ABIERTO'
    : p.casos.brumalta!.desenlace === 'contencion' ? 'VIAJEROS: 4' : 'BULTOS: 3', x: 18.5, y: 17.1 },
  ...(salidaVecinal(p) ? [{ texto: SALIDA_VECINAL.rotulo, x: 18.5, y: 20.2 }] : []),
]);
