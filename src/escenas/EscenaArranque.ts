import Phaser from 'phaser';
import { entrarPantallaCompleta, esTactil } from '../interfaz/pantalla';
import { almacenLocal, cargarPartida } from '../progreso/progreso';
import { cargarArte, crearAnimaciones } from '../arte/cargar';
import { alCambiarTamano } from './vistaEscena';

/**
 * Escena de arranque (hito 1): título y aviso honesto de estado.
 * Carga el arte del pueblo; el título sigue dibujado por código.
 * En el hito 2, «pulsa para empezar» pasará a la escena del pueblo.
 */
export class EscenaArranque extends Phaser.Scene {
  constructor() {
    super('arranque');
  }

  preload(): void {
    const aviso = this.add.text(Math.floor(this.scale.width / 2), Math.floor(this.scale.height / 2), '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#9aa5b5',
    }).setOrigin(0.5);
    this.load.on('progress', (parte: number) => aviso.setText(`Abriendo el expediente… ${Math.round(parte * 100)} %`));
    this.load.once('complete', () => aviso.destroy());
    cargarArte(this);
  }

  create(): void {
    crearAnimaciones(this);
    const width = Math.floor(this.scale.width);
    const height = Math.floor(this.scale.height);
    // Al girar el móvil cambia el tamaño: se vuelve a pintar entera.
    alCambiarTamano(this, () => this.scene.restart());

    // Fondo: niebla de Vesperia con farolas de gas, dibujado por código.
    const fondo = this.add.graphics();
    fondo.fillGradientStyle(0x0b0e14, 0x0b0e14, 0x1a2233, 0x1a2233, 1);
    fondo.fillRect(0, 0, width, height);
    for (const x of [0.125, 0.3125, 0.6875, 0.875].map((f) => Math.round(f * width))) {
      fondo.fillStyle(0x2a2f3a, 1);
      fondo.fillRect(x, height - 90, 3, 70);
      fondo.fillStyle(0xffc46b, 0.9);
      fondo.fillCircle(x + 1, height - 95, 5);
      fondo.fillStyle(0xffc46b, 0.15);
      fondo.fillCircle(x + 1, height - 95, 16);
    }
    fondo.fillStyle(0x11151f, 1);
    fondo.fillRect(0, height - 22, width, 22);

    // Los rótulos, a media altura: de pie sobra mucho cielo.
    const alto = Math.round(height / 2);
    this.add
      .text(width / 2, alto - 65, 'EXPEDIENTE 0', {
        fontFamily: 'monospace',
        fontSize: '36px',
        color: '#e8e3d3',
      })
      .setOrigin(0.5);
    this.add
      .text(width / 2, alto - 33, 'Archivo de anomalías', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#9aa5b5',
      })
      .setOrigin(0.5);
    this.add
      .text(width / 2, alto - 3, '«Lo que está archivado, no puede tocarte.»', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#c9a86a',
      })
      .setOrigin(0.5);

    this.add.text(width / 2, height - 11, 'Arte del pueblo: TheTogi (Starter Village)', {
      fontFamily: 'monospace', fontSize: '8px', color: '#6e7686',
    }).setOrigin(0.5);

    const partida = cargarPartida(almacenLocal());
    const hayPartida = partida.combatesGanados > 0 || partida.grupo.some((p) => p.nivel > 1);
    const aviso = this.add
      .text(width / 2, height - 60, hayPartida
        ? `Partida guardada: grupo nivel ${partida.grupo.map((p) => p.nivel).join('/')}.\nPulsa para seguir en Brumalta`
        : 'Demo en obras: Brumalta, combate y progresión.\nPulsa para entrar en el pueblo', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#e8e3d3',
        align: 'center',
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: aviso, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    const empezar = () => this.scene.start('pueblo');
    // Al soltar y no al tocar: es cuando el navegador deja pasar a pantalla
    // completa, que en el móvil quita las barras y casi dobla el juego.
    this.input.once('pointerup', () => {
      if (esTactil()) void entrarPantallaCompleta();
      empezar();
    });
    this.input.keyboard?.once('keydown', empezar);
  }
}
