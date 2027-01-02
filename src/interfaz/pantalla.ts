/**
 * Pantalla completa y aviso de girar el móvil.
 *
 * El navegador solo deja pasar a pantalla completa con un toque o una
 * tecla, y puede negarse (iPhone no lo ofrece en páginas web): en ese caso
 * se sigue jugando igual, que el lienzo ya ocupa toda la ventana.
 */
type Orientacion = ScreenOrientation & { lock?: (o: string) => Promise<void> };

export const puedePantallaCompleta = (): boolean => document.fullscreenEnabled === true;

export const enPantallaCompleta = (): boolean => document.fullscreenElement !== null;

export const esTactil = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/** Entra en pantalla completa y, en el móvil, lo deja apaisado. */
export async function entrarPantallaCompleta(): Promise<void> {
  if (!puedePantallaCompleta() || enPantallaCompleta()) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (esTactil()) await (screen.orientation as Orientacion | undefined)?.lock?.('landscape');
  } catch {
    // Sin permiso para una cosa o la otra: se juega en la ventana.
  }
}

export async function alternarPantallaCompleta(): Promise<void> {
  if (!enPantallaCompleta()) { await entrarPantallaCompleta(); return; }
  try {
    await document.exitFullscreen();
  } catch {
    // Ya se había salido por otro lado.
  }
}

/** ¿Está el aviso de girar tapando el juego? */
export const avisoGirarAbierto = (): boolean => {
  const aviso = document.getElementById('girar');
  return aviso !== null && getComputedStyle(aviso).display !== 'none';
};

/**
 * Aviso de girar. Cuándo se ve lo decide el CSS de index.html; aquí solo
 * van los botones.
 */
export function prepararAvisoGirar(): void {
  const completa = document.getElementById('girar-completa');
  const seguir = document.getElementById('girar-seguir');
  if (!completa || !seguir) return;
  // Phaser escucha en toda la ventana: sin esto, el toque que descarta el
  // aviso pulsaba también el menú que hubiera debajo.
  for (const suceso of ['touchstart', 'touchend', 'mousedown', 'mouseup']) {
    document.getElementById('girar')?.addEventListener(suceso, (e) => e.stopPropagation());
  }
  seguir.addEventListener('click', () => { document.body.dataset.vertical = ''; });

  // Girar por código exige pantalla completa y no existe en iPhone: allí
  // el botón no se ofrece y queda girar el móvil a mano.
  if (!puedePantallaCompleta() || !(screen.orientation as Orientacion | undefined)?.lock) return;
  completa.hidden = false;
  completa.addEventListener('click', () => { void entrarPantallaCompleta(); });
}
