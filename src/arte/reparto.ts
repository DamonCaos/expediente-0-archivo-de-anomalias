/**
 * Los vecinos que aún llevan un dibujo de Starter Village, y cuál. Se cambia
 * aquí, en una línea. Las carpetas están en public/assets/brumalta/personajes.
 * Están en su puerta y de frente: solo hace falta su reposo. Los demás tienen
 * dibujo propio, en figuras.ts.
 */
export const REPARTO: Record<string, string> = { tienda: 'mercader', posada: 'posadero' };

/** Medida de cada fotograma en las láminas, y a cuántos por segundo va el reposo. */
export const FOTOGRAMA = { ancho: 48, alto: 64, ritmo: 4 };

export const claveVecino = (quien: string): string => `vecino-${quien}`;
export const rutaVecino = (quien: string): string => `assets/brumalta/personajes/${REPARTO[quien]}/idle_down.png`;

export const claveRetrato = (id: string): string => `retrato-${id}`;
