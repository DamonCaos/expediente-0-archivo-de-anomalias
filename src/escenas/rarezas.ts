/** Lo que enrarece un sitio: la luz de aviso de un tren parado y lo que oye y ve quien ha perdido la cordura. */
import Phaser from 'phaser';
import { mirarA, vestir } from '../arte/cargar';
import { SOBRE_EL_MAPA } from '../arte/interiores';
import { PROFUNDIDAD_NOCHE, PROFUNDIDAD_ROTULO } from '../arte/noche';
import { LABERINTO } from '../datos/guion-clasificadora';
import type { Punto } from '../mapa/estela';

const ROJO = 0xb3201c;
/** Cada cuánto se oye algo, en ms, y cuánto tarda en irse. */
const CADA_VOZ = 1700;
const DURA_VOZ = 2400;

export class Rarezas {
  private voces: Phaser.GameObjects.Text[] = [];
  private copia: Phaser.GameObjects.Sprite | null = null;
  private rato = 0;
  private cual = 0;

  /** `enElMapa`: que la cámara de la interfaz no pinte esto otra vez. */
  constructor(private escena: Phaser.Scene, private enElMapa: (objetos: Phaser.GameObjects.GameObject[]) => void) {}

  /** Sobre el vagón y lo que asoma por encima: fuera sigue siendo de noche. */
  private velo(color: number, alfa: number): Phaser.GameObjects.Rectangle {
    const { width, height } = this.escena.physics.world.bounds;
    const alto = SOBRE_EL_MAPA.vagon!;
    // La chapa del vagón empieza a unos píxeles del borde del mapa.
    const velo = this.escena.add.rectangle(13, -alto, width - 26, height + alto - 12, color, alfa).setOrigin(0).setDepth(PROFUNDIDAD_NOCHE + 2);
    this.enElMapa([velo]);
    return velo;
  }

  /** Late despacio: avisa sin deslumbrar. */
  luzRoja(): void {
    const velo = this.velo(ROJO, 0.3);
    this.escena.tweens.add({ targets: velo, alpha: 0.6, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** El parón: la sacudida, las luces que titubean y la roja que se queda. `aOscuras`, lo que cambia mientras no se ve. */
  frenazo(aOscuras: () => void, listo: () => void): void {
    this.escena.cameras.main.shake(460, 0.012);
    const apagon = this.velo(0x05060c, 0.72).setVisible(false);
    [120, 210, 420, 500, 760].forEach((cuando, i) =>
      this.escena.time.delayedCall(cuando, () => apagon.setVisible(i % 2 === 0)));
    this.escena.time.delayedCall(900, aOscuras);
    this.escena.time.delayedCall(1150, () => { apagon.destroy(); this.luzRoja(); });
    this.escena.time.delayedCall(1700, listo);
  }

  /** Cada tanto, una voz cerca; y de vez en cuando, alguien del grupo donde no está. */
  oir(delta: number, { x, y }: Punto, quienes: string[]): void {
    this.rato += delta;
    if (this.rato < CADA_VOZ) return;
    this.rato = 0;
    this.cual += 1;
    const lado = this.cual % 2 ? 1 : -1;
    const [lejos, alto] = [46 + Math.random() * 60, Math.random() * 70 - 40];
    this.susurrar(x + lado * lejos, y + alto);
    if (this.cual % 3 === 0) this.aparecer(quienes[this.cual % quienes.length], x - lado * (40 + Math.random() * 40), y + Math.random() * 40 - 20, lado);
  }

  private susurrar(x: number, y: number): void {
    const i = this.cual % 3;
    if (!this.voces[i]) {
      this.voces[i] = this.escena.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', color: '#d8c8ef' })
        .setOrigin(0.5).setDepth(PROFUNDIDAD_ROTULO);
      this.enElMapa([this.voces[i]]);
    }
    const voz = this.voces[i];
    this.escena.tweens.killTweensOf(voz);
    voz.setText(LABERINTO.voces[Math.floor(Math.random() * LABERINTO.voces.length)]).setPosition(Math.round(x), Math.round(y)).setAlpha(0);
    this.escena.tweens.add({ targets: voz, alpha: 0.95, duration: DURA_VOZ / 2, yoyo: true });
  }

  private aparecer(quien: string, x: number, y: number, lado: number): void {
    if (!this.copia) {
      this.copia = this.escena.add.sprite(0, 0, '');
      this.enElMapa([this.copia]);
    }
    const { copia } = this;
    vestir(copia, quien, lado > 0 ? 'right' : 'left');
    mirarA(copia, lado > 0 ? 'right' : 'left', 0, 0);
    this.escena.tweens.killTweensOf(copia);
    copia.setPosition(Math.round(x), Math.round(y)).setDepth(y).setAlpha(0);
    this.escena.tweens.add({ targets: copia, alpha: 0.5, duration: 500, hold: 300, yoyo: true });
  }
}
