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
  // Dentro del Archivo: se ganan una vez y no vuelven.
  {
    id: 'recepcion',
    nombre: 'Archivero ahogado',
    presentacion: 'Un Archivero ahogado guarda el pasillo. No pide el nombre: ya lo tiene escrito.',
    anomalias: ['archivero'],
    protocolo: 'nunca-repitas',
    nivelZona: 3,
    unico: true,
  },
  {
    id: 'deposito',
    nombre: 'Sellos vivientes',
    presentacion: 'Dos Sellos vivientes estampan el aire. Aquí se guarda silencio.',
    anomalias: ['sello-viviente', 'sello-viviente'],
    protocolo: 'silencio',
    nivelZona: 3,
    unico: true,
  },
  {
    id: 'relojero',
    nombre: 'Anomalía 001 · El Relojero',
    presentacion: 'Anomalía 001. Clase: Sin expediente. El Relojero deja de coser y levanta la vista.',
    anomalias: ['relojero'],
    protocolo: 'nunca-repitas',
    nivelZona: 4,
    unico: true,
  },
];

export const ENCUENTROS: Record<string, Encuentro> = Object.fromEntries(LISTA.map((e) => [e.id, e]));
