/**
 * Las escenas del trío en La Clasificadora: las frases son de Javi y todavía
 * no están. Cada hueco dice dónde salta y la pregunta que tiene que contestar.
 * El momento ya está puesto en el juego y lo cuenta el narrador sin decir qué
 * siente nadie; en cuanto el hueco tenga frases, salen a continuación.
 *
 * No rellenar en su nombre: ni frases, ni gestos, ni quién reacciona.
 */
import type { Desenlace } from '../historia/tipos';
import type { Frase } from './guion';
import type { Decision } from './guion-familia';

export const ESCENAS_TRIO = {
  /** Campamento, tras leer el buzón de la tienda con número. ¿Quién se da cuenta de que aquí ha nacido una generación y quién quita hierro? */
  generacion: [] as Frase[],
  /** Sala de maletas, al oír por primera vez la maleta con la etiqueta de Fluxor. ¿Qué reconoce que los demás no han oído? */
  nombre: [] as Frase[],
  /** Al pie de la máquina, antes de bajar por primera vez, con la hija golpeando la taza. ¿Quién quiere volver arriba y qué se lo impide? */
  contestan: [] as Frase[],
  /** Al bajar por primera vez: el altavoz conoce a uno del grupo, el que firmó. ¿Cómo reacciona un compañero cuando le toca al otro? */
  llamada: [] as Frase[],
  /** Ante la puerta del Burocrático máximo, leído lo que cuesta cada final. ¿Qué está dispuesto a dejar dentro cada uno? */
  umbral: [] as Frase[],
  /** En el tren de salida: hay tres plazas reservadas a un destino que no han elegido. ¿Quién intenta una broma y por qué esta vez no funciona? */
  billete: [] as Frase[],
};
export type EscenaTrio = keyof typeof ESCENAS_TRIO;

/**
 * Comentarios al pasar: salen sobre la cabeza de quien habla, una vez, sin caja
 * ni parar la marcha, y se callan si se abre cualquier otra cosa. Una frase
 * corta cada uno, o dos si se contestan. Dónde salta cada uno, en
 * src/historia/al-pasar.ts. Ninguno puede dar una pista que haga falta.
 */
export const AL_PASAR = {
  /** Campamento, junto a la hoguera. ¿Qué les llama la atención de una cola con casas, que no sea grave? */
  hoguera: [] as Frase[],
  /** Calle de los muelles, entre las bocas. ¿Quién aguanta peor lo que entra por ahí y cómo lo disimula? */
  bocas: [] as Frase[],
  /** Sala de las cintas, al pasar entre ellas. ¿Quién se fija en los bultos y quién se niega a mirar? */
  cintas: [] as Frase[],
  /** Andén, ya de vuelta y con el tren delante. ¿Qué se dice cuando ya se puede uno ir? */
  vuelta: [] as Frase[],
};
export type AlPasar = keyof typeof AL_PASAR;

/** Cambian según lo que haya pasado. Salen detrás de lo que cuenta el narrador, una vez. */
export const REACCIONES = {
  /** Al ver a Varela a salvo en la terraza, según quién firmó por él. ¿Qué le dicen los otros dos, o qué no le dicen? */
  firmante: { fluxor: [], pristel: [], crawly: [] } as Record<string, Frase[]>,
  /** En el vagón de salida, al abrir el cajón de esta zona: con carpeta dentro o con un hueco. ¿Les pesa lo mismo que en Brumalta? */
  archivo: { contencion: [], eliminacion: [] } as Record<Desenlace, Frase[]>,
  /** Después de firmar por los Ibarra, según lo que se ha firmado. ¿Quién no está de acuerdo? */
  familia: { facturar: [], duplicados: [], quedarse: [] } as Record<Decision, Frase[]>,
};

/** Conversaciones del tren que solo salen si se buscan. No se pierde nada por no verlas. */
export const CHARLAS_TREN = {
  /** A la llegada, mirando por la ventanilla antes de bajar. ¿De qué hablan cuando aún creen que esto va a ser rápido? */
  ventanilla: [] as Frase[],
  /** A la salida, al sentarse. ¿De qué hablan para no hablar de lo que acaba de pasar? */
  asiento: [] as Frase[],
};
export type CharlaTren = keyof typeof CHARLAS_TREN;
