import type { Encuentro } from '../combate/tipos';

/** Combates del juego. El mapa los abre por su id. */
const LISTA: Encuentro[] = [
  {
    id: 'archivo-exterior',
    nombre: 'Anomalías menores',
    presentacion: '¡Anomalías menores junto al archivo!',
    anomalias: ['archivero', 'sello-viviente'],
    protocolo: 'nunca-repitas',
    nivelZona: 3,
  },
];

export const ENCUENTROS: Record<string, Encuentro> = Object.fromEntries(LISTA.map((e) => [e.id, e]));
