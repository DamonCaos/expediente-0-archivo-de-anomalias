import Phaser from 'phaser';
import { EscenaArranque } from './escenas/EscenaArranque';
import { EscenaExpediente } from './escenas/EscenaExpediente';
import { EscenaIntro } from './escenas/EscenaIntro';
import { EscenaMapa } from './escenas/EscenaMapa';
import { EscenaCombate } from './escenas/EscenaCombate';
import { prepararAvisoGirar } from './interfaz/pantalla';
import { ALTO_LIENZO, ANCHO_LIENZO } from './interfaz/vista';
import { CLAVE_GUARDADO, sesion } from './progreso/guardado';

/**
 * Configuración base: 480×270 como mínimo y el resto de la pantalla como
 * más escenario (EXPAND, ver interfaz/vista.ts), con pixel art, física Arcade lista para
 * las colisiones del pueblo (hito 2). Phaser de verdad desde el día uno:
 * escenas, y tilemaps/sprites cuando entren los mapas.
 */
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'juego',
  width: ANCHO_LIENZO,
  height: ALTO_LIENZO,
  backgroundColor: '#0b0e14',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.EXPAND,
  },
  // Dos dedos: con uno, que es lo que trae Phaser, el botón E no responde
  // mientras el otro pulgar sigue en el joystick.
  input: { activePointers: 2 },
  physics: {
    default: 'arcade',
    // El pueblo la mueve en su update, con lo que haya durado cada fotograma:
    // a 60 pasos fijos, en una pantalla de 120 Hz la mitad no avanzaban.
    arcade: { debug: false, customUpdate: true, fixedStep: false },
  },
  scene: [EscenaArranque, EscenaIntro, EscenaMapa, EscenaCombate, EscenaExpediente],
};

prepararAvisoGirar();
const juego = new Phaser.Game(config);

/**
 * Con el juego en dos pestañas manda la última en la que se ha jugado. La
 * otra deja de guardar y, al volver a ella, empieza desde lo guardado: si
 * no, apuntar por dónde andaba el grupo pisaba todo lo jugado después.
 */
const releer = (): void => { if (sesion.cedida && document.hasFocus()) window.location.reload(); };
window.addEventListener('storage', ({ key }) => {
  if (key !== CLAVE_GUARDADO && key !== null) return;
  sesion.ceder();
  releer();
});
window.addEventListener('focus', releer);
document.addEventListener('visibilitychange', releer);

/**
 * Al girar el móvil, Phaser 3.90 recalcula con el tamaño viejo, apunta el
 * nuevo y ya no vuelve a mirar: el juego se quedaba pequeño en medio de la
 * pantalla. Se vigila el hueco de verdad y se le pide que mida otra vez.
 */
juego.events.once(Phaser.Core.Events.READY, () => {
  const hueco = document.getElementById('juego')!;
  new ResizeObserver(() => {
    juego.scale.getParentBounds();
    juego.scale.refresh();
  }).observe(hueco);
});
