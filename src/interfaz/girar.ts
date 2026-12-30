/**
 * Aviso de girar el móvil. De pie, el juego ocupa una cuarta parte de la
 * pantalla y las celdas del menú quedan por debajo de lo que un dedo
 * acierta. Cuándo se ve lo decide el CSS de index.html; aquí solo van los
 * botones.
 */
export function prepararAvisoGirar(): void {
  const completa = document.getElementById('girar-completa');
  const seguir = document.getElementById('girar-seguir');
  if (!completa || !seguir) return;
  seguir.addEventListener('click', () => { document.body.dataset.vertical = ''; });

  // Girar por código exige pantalla completa y no existe en iPhone: allí
  // el botón no se ofrece y queda girar el móvil a mano.
  const orientacion = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  if (!document.fullscreenEnabled || !orientacion?.lock) return;
  completa.hidden = false;
  completa.addEventListener('click', () => {
    void (async () => {
      try {
        await document.documentElement.requestFullscreen();
        await orientacion.lock!('landscape');
      } catch {
        // Sin permiso para girar la pantalla: el aviso sigue ahí.
      }
    })();
  });
}
