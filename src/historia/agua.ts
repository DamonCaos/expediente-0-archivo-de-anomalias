/** El agua del Archivo: dos compuertas, cada una abierta o cerrada. */

/** Las dos empiezan abiertas a medias: entra por poniente, no sale por levante. */
export const PONIENTE_CERRADA = 'poniente-cerrada';
export const LEVANTE_ABIERTA = 'levante-abierta';

/**
 * Baja solo si deja de entrar y puede salir. No hay orden ni error: cada
 * compuerta se mueve las veces que haga falta.
 */
export const aguaBaja = ({ marcas }: { marcas: string[] }): boolean =>
  marcas.includes(PONIENTE_CERRADA) && marcas.includes(LEVANTE_ABIERTA);
