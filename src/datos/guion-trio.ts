/**
 * Las escenas del trío en La Clasificadora: las frases son de Javi y todavía
 * no están. Cada hueco dice dónde salta y la pregunta que tiene que contestar.
 * El momento ya está puesto en el juego y lo cuenta el narrador sin decir qué
 * siente nadie; en cuanto el hueco tenga frases, salen a continuación.
 *
 * No rellenar en su nombre: ni frases, ni gestos, ni quién reacciona.
 */
import type { Frase } from './guion';

export const ESCENAS_TRIO = {
  /** Campamento, tras leer el buzón de la tienda con número. ¿Quién se da cuenta de que aquí ha nacido una generación y quién quita hierro? */
  generacion: [] as Frase[],
  /** Sala de maletas, al oír por primera vez la maleta con la etiqueta de Fluxor. ¿Qué reconoce que los demás no han oído? */
  nombre: [] as Frase[],
  /** Al pie de la máquina, antes de bajar por primera vez, con la hija golpeando la taza. ¿Quién quiere volver arriba y qué se lo impide? */
  contestan: [] as Frase[],
};
export type EscenaTrio = keyof typeof ESCENAS_TRIO;
