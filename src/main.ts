import Phaser from 'phaser';
import { EscenaArranque } from './escenas/EscenaArranque';
import { EscenaPueblo } from './escenas/EscenaPueblo';
import { EscenaCombate } from './escenas/EscenaCombate';
import { prepararAvisoGirar } from './interfaz/girar';

/**
 * Configuración base: 480×270 con pixel art, física Arcade lista para
 * las colisiones del pueblo (hito 2). Phaser de verdad desde el día uno:
 * escenas, y tilemaps/sprites cuando entren los mapas.
 */
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'juego',
  width: 480,
  height: 270,
  backgroundColor: '#0b0e14',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scene: [EscenaArranque, EscenaPueblo, EscenaCombate],
};

prepararAvisoGirar();
new Phaser.Game(config);
