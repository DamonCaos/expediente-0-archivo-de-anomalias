/**
 * Una pulsación, una acción.
 *
 * Phaser repasa la cola entera de teclas cada vez que llega otra en el
 * mismo fotograma y vuelve a avisar de las que ya había tratado; y al
 * mantener una tecla, el sistema la repite sola. Con las dos cosas, una E
 * larga junto a un NPC abría, pasaba y cerraba su diálogo en bucle.
 */
export type EventoTecla = Pick<KeyboardEvent, 'repeat'>;

/** Envuelve una acción para que cada pulsación cuente una sola vez. */
export function porPulsacion(accion: () => void): (evento: EventoTecla) => void {
  const tratados = new WeakSet<EventoTecla>();
  return (evento) => {
    if (evento.repeat || tratados.has(evento)) return;
    tratados.add(evento);
    accion();
  };
}
