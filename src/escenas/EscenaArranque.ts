import Phaser from 'phaser';
import { entrarPantallaCompleta, esTactil } from '../interfaz/pantalla';
import { opcionesTitulo, resumenPartida, type OpcionTitulo } from '../interfaz/titulo';
import type { Vista } from '../interfaz/vista';
import { TEXTO_BORRAR, sesion } from '../progreso/guardado';
import { cargarArte, crearAnimaciones } from '../arte/cargar';
import { TELON, claveTelon, medidasTelon } from '../arte/telones';
import { porPulsacion } from '../entrada/teclado';
import { empezarZona } from '../progreso/progreso';
import type { DatosExpediente } from './EscenaExpediente';
import { MenuPanel } from './menu';
import { alCambiarTamano, vistaDeEscena } from './vistaEscena';

/** Título: continuar, empezar o releer cómo acabó. Aquí se carga el arte. */
export class EscenaArranque extends Phaser.Scene {
  private menu!: MenuPanel;
  private opciones: OpcionTitulo[] = [];
  private botones: { fondo: Phaser.GameObjects.Rectangle; texto: Phaser.GameObjects.Text }[] = [];
  private cursor = 0;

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
    const vista = vistaDeEscena(this);
    this.cameras.main.setSize(vista.ancho, vista.alto).setScroll(vista.izq, vista.arr);
    // Al girar el móvil cambia el tamaño: se vuelve a pintar entera.
    alCambiarTamano(this, () => this.scene.restart());
    this.pintarFondo(vista);

    const rotulo = (y: number, texto: string, tamano: number, color: string) => this.add
      .text(240, y, texto, { fontFamily: 'monospace', fontSize: `${tamano}px`, color, align: 'center' }).setOrigin(0.5);
    rotulo(64, 'EXPEDIENTE 0', 36, '#e8e3d3');
    rotulo(96, 'Archivo de anomalías', 14, '#9aa5b5');
    rotulo(120, '«Lo que está archivado, no puede tocarte.»', 11, '#c9a86a');
    rotulo(vista.aba - 11, 'Personajes y entornos: PixelLab · Árboles y objetos: TheTogi (Starter Village)', 8, '#9aa5b5');

    this.opciones = opcionesTitulo(sesion.partida, sesion.hayPartida, sesion.problema);
    rotulo(146, resumenPartida(sesion.partida, sesion.hayPartida, sesion.problema), 10,
      sesion.problema ? '#ffc46b' : '#e8e3d3');
    if (sesion.soloEnSesion && !sesion.problema) {
      rotulo(vista.aba - 26, 'Solo en esta sesión: el navegador no deja guardar.', 9, '#ffc46b');
    }

    this.menu = new MenuPanel(this, () => vista);
    this.cursor = 0;
    this.botones = this.opciones.map((opcion, i) => {
      const y = (this.opciones.length > 2 ? 172 : 178) + i * (this.opciones.length > 2 ? 31 : 34);
      const fondo = this.add.rectangle(240, y, 220, 28, 0x1a2130, 0.95).setInteractive({ useHandCursor: true });
      const texto = this.add.text(240, y, opcion.texto, { fontFamily: 'monospace', fontSize: '13px' }).setOrigin(0.5);
      let tocado = false;
      fondo.on('pointerdown', () => { tocado = true; this.cursor = i; this.pintarBotones(true); });
      fondo.on('pointerout', () => { tocado = false; this.pintarBotones(); });
      // Al soltar y no al tocar: es cuando el navegador deja pasar a pantalla
      // completa, que en el móvil quita las barras y casi dobla el juego.
      fondo.on('pointerup', () => {
        if (!tocado) return;
        tocado = false;
        if (esTactil()) void entrarPantallaCompleta();
        this.elegir(i);
      });
      return { fondo, texto };
    });
    this.pintarBotones();

    const kb = this.input.keyboard!;
    const mover = (delta: number) => {
      if (this.menu.abierto) { this.menu.mover(delta); return; }
      this.cursor = (this.cursor + delta + this.botones.length) % this.botones.length;
      this.pintarBotones();
    };
    for (const n of ['UP', 'W', 'LEFT', 'A']) kb.on(`keydown-${n}`, porPulsacion(() => mover(-1)));
    for (const n of ['DOWN', 'S', 'RIGHT', 'D']) kb.on(`keydown-${n}`, porPulsacion(() => mover(1)));
    for (const n of ['E', 'ENTER', 'SPACE']) {
      kb.on(`keydown-${n}`, porPulsacion(() => { if (this.menu.abierto) this.menu.confirmar(); else this.elegir(this.cursor); }));
    }
    for (const n of ['ESC', 'BACKSPACE']) kb.on(`keydown-${n}`, porPulsacion(() => this.menu.cancelar()));
  }

  private elegir(i: number): void {
    const opcion = this.opciones[i];
    if (opcion.id === 'continuar') this.scene.start('mapa');
    else if (opcion.id === 'releer') this.scene.start('expediente', { zona: opcion.zona } satisfies DatosExpediente);
    else if (opcion.id === 'viaje') {
      sesion.guardar(empezarZona(sesion.partida, opcion.zona));
      this.scene.start('mapa');
    } else if (!sesion.hayPartida && !sesion.problema) this.empezar();
    else this.confirmarNueva();
  }

  private empezar(): void {
    sesion.empezarDeCero();
    this.scene.start('intro');
  }

  /** Nadie borra una partida, y menos una terminada, con dos pulsaciones seguidas. */
  private confirmarNueva(): void {
    this.menu.mostrar('¿Empezar de cero?', sesion.problema
      ? 'Se guarda aparte una copia de lo que hay, sin tocarla, y se empieza una partida nueva.'
      : TEXTO_BORRAR, [
      { texto: 'Sí, empezar de cero', activo: true, accion: () => this.empezar() },
      { texto: 'No, conservar', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ], { inicio: 'cancelar' });
  }

  private pintarBotones(presionado = false): void {
    this.botones.forEach(({ fondo, texto }, i) => {
      const elegido = i === this.cursor;
      fondo.setFillStyle(elegido ? (presionado ? 0xffc46b : 0xc9a86a) : 0x1a2130, 0.95)
        .setStrokeStyle(elegido ? 2 : 1, elegido ? 0xffc46b : 0x4a5468);
      texto.setColor(elegido ? '#14100c' : '#e8e3d3');
    });
  }

  /** El tren, parado en Brumalta. Más oscuro arriba, donde va el título. */
  private pintarFondo(vista: Vista): void {
    const { izq, arr, ancho, alto, aba } = vista;
    // De pie sobra cielo: el tren, abajo, y por encima la misma noche.
    const desde = Math.max(arr, Math.min(60, aba - TELON.alto * 2));
    const { escala, x, y } = medidasTelon('titulo', vista, aba, desde);
    this.add.rectangle(izq, arr, ancho, alto, CIELO).setOrigin(0);
    this.add.image(x, y, claveTelon('titulo')).setOrigin(0).setScale(escala);
    // Por franjas: el degradado de Phaser solo existe en WebGL.
    const velo = this.add.graphics();
    const franjas = 24;
    const hasta = 176;
    for (let i = 0; i < franjas; i++) {
      const [a, b] = [i, i + 1].map((n) => Math.round(y + ((hasta - y) * n) / franjas));
      velo.fillStyle(CIELO, (desde > arr ? 1 : 0.86) * (1 - i / franjas) ** 0.8);
      velo.fillRect(izq, a, ancho, b - a);
    }
    velo.fillStyle(0x07080f, 0.25);
    velo.fillRect(izq, arr, ancho, alto);
    // Detrás de las letras, más oscuro y sin borde que se note: el humo y las ventanillas no dejaban leer el lema.
    for (let i = 0; i < 7; i++) { velo.fillStyle(0x0c0d1c, 0.13); velo.fillRect(70 + i * 7, 34 + i * 4, 340 - i * 14, 132 - i * 4); }
    velo.fillStyle(0x07080f, 0.6);
    velo.fillRect(izq, aba - 21, ancho, 21);
  }
}

/** El de la propia escena. */
const CIELO = 0x20213e;
