import type Phaser from 'phaser';
import { CUADRO_COMBATE, FIGURAS, claveCombate, type GestoCombate, type Lado } from './figuras';

/**
 * Alguien de figuras.ts en combate. Reposa mientras no le pasa nada y, hecho
 * un gesto, vuelve solo al reposo, salvo que haya caído o esté contenido.
 */
export class FiguraCombate {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly sombra: Phaser.GameObjects.Ellipse;
  private fuera = false;
  private marcha = 1;

  /** `suelo`: donde pisa, desde el centro de su puesto. `desfase`: para que no respiren todos a la vez. */
  constructor(escena: Phaser.Scene, readonly quien: string, private readonly lado: Lado, suelo: number, desfase = 0) {
    this.sombra = escena.add.ellipse(0, suelo - 2, FIGURAS[quien].medio * 1.8, 9, 0x000000, 0.35);
    this.sprite = escena.add.sprite(0, suelo, this.clave('idle'))
      .setOrigin(0.5, CUADRO_COMBATE.pies / CUADRO_COMBATE.lado)
      .play({ key: this.clave('idle'), startFrame: desfase % CUADRO_COMBATE.fotogramas })
      .on('animationcomplete', () => this.reposar());
  }

  private clave(gesto: GestoCombate): string { return claveCombate(this.quien, gesto, this.lado); }

  get objetos(): Phaser.GameObjects.GameObject[] { return [this.sombra, this.sprite]; }

  private get reposando(): boolean { return this.sprite.anims.getName() === this.clave('idle'); }

  /** Un gesto de los suyos. Quien ha caído o está contenido no se mueve. */
  hacer(gesto: GestoCombate): void {
    if (this.fuera || !FIGURAS[this.quien].gestos.includes(gesto)) return;
    this.sprite.anims.timeScale = 1;
    this.sprite.play(this.clave(gesto));
  }

  private reposar(): void {
    if (this.fuera) return;
    const clave = this.clave('idle');
    this.sprite.anims.timeScale = Math.abs(this.marcha);
    if (this.marcha < 0) this.sprite.playReverse(clave);
    else this.sprite.play(clave);
  }

  /** A qué paso va el reposo; en negativo, hacia atrás. En el Relojero es el reloj que lleva por cara. */
  alPaso(marcha: number): void {
    if (marcha === this.marcha) return;
    this.marcha = marcha;
    if (this.reposando) this.reposar();
  }

  /** Cae y ahí se queda. `yaEstaba`: sin volver a verlo. */
  caer(yaEstaba = false): void {
    if (this.fuera) return;
    if (yaEstaba) this.quedarse(this.clave('muerte'), CUADRO_COMBATE.fotogramas - 1);
    else this.hacer('muerte');
    this.fuera = true;
  }

  /** Se pone en pie: la caída, al revés. */
  levantarse(): void {
    if (!this.fuera) return;
    this.fuera = false;
    this.sprite.anims.timeScale = 1;
    this.sprite.playReverse(this.clave('muerte'));
  }

  /** Contenida: de pie y quieta. */
  detener(): void {
    if (this.fuera) return;
    this.quedarse(this.clave('idle'), 0);
    this.fuera = true;
  }

  private quedarse(clave: string, fotograma: number): void {
    this.sprite.anims.stop();
    this.sprite.setTexture(clave, fotograma);
  }

  /** Se le ve más o menos: quien no tiene bordes, menos. */
  difuminar(alfa: number): void { this.sprite.setAlpha(alfa); }

  /** A quién le toca: se le enciende el suelo. No se le agranda, que deshace el píxel. */
  destacar(si: boolean): void {
    if (si) this.sombra.setFillStyle(0xffc46b, 0.6);
    else this.sombra.setFillStyle(0x000000, 0.35);
  }
}
