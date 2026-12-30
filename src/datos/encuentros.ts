import type { Encuentro } from '../combate/tipos';

/** Combates del juego. El mapa los abre por su id. */
const LISTA: Encuentro[] = [
  {
    id: 'archivo-exterior',
    nombre: 'Anomalías del archivo',
    presentacion: '¡Anomalías menores junto al archivo!',
    anomalias: ['archivero', 'sello-viviente'],
    protocolo: 'nunca-repitas',
    nivelZona: 3,
  },
  {
    id: 'callejon-oeste',
    nombre: 'Anomalías del callejón',
    presentacion: 'Dos archiveros os miran sin parpadear.',
    anomalias: ['archivero', 'archivero'],
    protocolo: 'no-mires',
    nivelZona: 3,
  },
  {
    id: 'calle-sur',
    nombre: 'Anomalías de la calle sur',
    presentacion: 'La calle entera calla de golpe.',
    anomalias: ['sello-viviente', 'archivero', 'sello-viviente'],
    protocolo: 'silencio',
    nivelZona: 4,
  },
];

export const ENCUENTROS: Record<string, Encuentro> = Object.fromEntries(LISTA.map((e) => [e.id, e]));
