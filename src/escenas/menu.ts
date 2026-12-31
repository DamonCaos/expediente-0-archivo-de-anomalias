import Phaser from 'phaser';
import {
  MENU_PUEBLO, PANEL, PANEL_CONTENIDO_ANCHO, PANEL_CONTENIDO_X, PROFUNDIDAD_PANEL, ajustarTexto,
  paginaMenu, posicionCeldaPueblo, textoCeldaPueblo, unaLinea,
} from '../interfaz/paneles';
import type { Vista } from '../interfaz/vista';
import { alTocarFuera } from '../entrada/toque';
import { puntoDiseno } from './vistaEscena';

export interface ItemPanel {
  texto: string;
  detalle?: string;
  activo: boolean;
  /** Solo se lee: no se puede elegir, pero tampoco sale apagada. */
  info?: boolean;
  /** Lo que hace Escape: volver, salir o cerrar. */
  cancela?: boolean;
  accion: () => void;
}

export interface Caja { x: number; y: number; ancho: number; alto: number }

interface Celda {
  fondo: Phaser.GameObjects.Rectangle;
  texto: Phaser.GameObjects.Text;
  detalle: Phaser.GameObjects.Text;
}

/**
 * Dónde empieza el cursor: en lo primero que se pueda elegir, en lo que
 * cancela o, si es el mismo menú puesto al día, donde estaba. Ahí, si lo
 * suyo ya no se puede, también en lo que cancela: comprar una pieza y pulsar
 * E otra vez no puede comprar ni ponerse otra.
 */
type Inicio = 'primera' | 'cancelar' | 'sigue';
interface Opciones { pagina?: number; inicio?: Inicio }

/**
 * Panel de menú del juego: tienda, posada, Grupo, confirmaciones y título.
 *
 * Opaco y con objetos directos (sin Container: con cámara en movimiento la
 * zona táctil de botones dentro de un contenedor se desalinea y el dedo no
 * acierta, como le pasó a Javi con «Cerrar»), en PROFUNDIDAD_PANEL: nada
 * del mapa se pinta encima. Tocar fuera lo cierra; los botones confirman
 * al soltar.
 */
export class MenuPanel {
  abierto = false;
  private objetos: Phaser.GameObjects.GameObject[] = [];
  private items: ItemPanel[] = [];
  private celdas: Celda[] = [];
  private cajas: Caja[] = [];
  private cursor = 0;
  private pagina = 0;

  /**
   * `alPintar` recibe lo que se crea, para que la cámara del mapa no lo
   * pinte también; `alCerrar` avisa de que ya no hay panel.
   */
  constructor(
    private escena: Phaser.Scene,
    private vista: () => Vista,
    private alPintar: (objetos: Phaser.GameObjects.GameObject[]) => void = () => {},
  ) {}

  /** Menú corriente: título, un par de líneas y celdas en dos columnas. */
  mostrar(titulo: string, subtitulo: string, todos: ItemPanel[], opciones: Opciones = {}): void {
    const pagina = opciones.pagina ?? (opciones.inicio === 'sigue' ? this.pagina : 0);
    this.pagina = pagina;
    const { visibles, paginas } = paginaMenu(todos, pagina);
    const items = paginas === 1 ? visibles : [
      ...visibles,
      {
        texto: 'Más →', detalle: `Página ${pagina + 1} de ${paginas}`, activo: true,
        accion: () => this.mostrar(titulo, subtitulo, todos, { pagina: (pagina + 1) % paginas }),
      },
      todos[todos.length - 1],
    ];
    const D = PROFUNDIDAD_PANEL;
    this.montar(() => [
      this.escena.add.text(PANEL_CONTENIDO_X, PANEL.y + 12, unaLinea(titulo, PANEL_CONTENIDO_ANCHO, 14), {
        fontFamily: 'monospace', fontSize: '14px', color: '#c9a86a',
      }).setDepth(D + 2),
      this.escena.add.text(PANEL_CONTENIDO_X, PANEL.y + 34, ajustarTexto(subtitulo, PANEL_CONTENIDO_ANCHO, 10, 3), {
        fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3', lineSpacing: 1,
      }).setDepth(D + 2),
    ], items, items.map((_, i) => ({ ...posicionCeldaPueblo(i), ancho: MENU_PUEBLO.celdaAncho, alto: MENU_PUEBLO.celdaAlto })),
    opciones.inicio);
  }

  /** Panel con contenido propio: `pintar` lo crea y `cajas` dice dónde van los botones. */
  montar(
    pintar: () => Phaser.GameObjects.GameObject[], items: ItemPanel[], cajas: Caja[], inicio: Inicio = 'primera',
  ): void {
    this.cerrar();
    this.abierto = true;
    this.items = items;
    this.cajas = cajas;
    if (inicio !== 'sigue' || !items[this.cursor]?.activo) {
      this.cursor = Math.max(0, items.findIndex((i) => (inicio === 'primera' ? i.activo : i.cancela)));
    }
    const { add } = this.escena;
    const D = PROFUNDIDAD_PANEL;
    const hijos: Phaser.GameObjects.GameObject[] = [
      this.crearBloqueador(),
      add.rectangle(PANEL.x + PANEL.ancho / 2, PANEL.y + PANEL.alto / 2, PANEL.ancho, PANEL.alto, 0x0b0e14, 1)
        .setStrokeStyle(2, 0xc9a86a).setDepth(D + 1),
      ...pintar(),
    ];
    this.celdas = items.map((item, i) => {
      const { x, y, ancho, alto } = cajas[i];
      const fondo = add.rectangle(x + ancho / 2, y + alto / 2, ancho, alto, 0x1a2130, 1)
        .setStrokeStyle(1, 0x4a5468).setDepth(D + 2).setInteractive({ useHandCursor: item.activo });
      const texto = add.text(x + 8, y, '', {
        fontFamily: 'monospace', fontSize: `${MENU_PUEBLO.tituloFuente}px`, color: '#e8e3d3',
      }).setDepth(D + 3);
      const detalle = add.text(x + 8, y, '', {
        fontFamily: 'monospace', fontSize: `${MENU_PUEBLO.detalleFuente}px`, color: '#9aa5b5',
      }).setDepth(D + 3);
      let tocada = false;
      fondo.on('pointerdown', () => {
        if (!item.activo) return;
        tocada = true;
        this.cursor = i;
        this.pintar(true);
      });
      fondo.on('pointerout', () => { tocada = false; this.pintar(); });
      fondo.on('pointerup', () => {
        if (tocada && item.activo) item.accion();
        tocada = false;
      });
      hijos.push(fondo, texto, detalle);
      return { fondo, texto, detalle };
    });
    this.objetos = hijos;
    this.alPintar(hijos);
    this.pintar();
  }

  /**
   * Fondo a pantalla completa: traga toques para que no lleguen al joystick
   * ni al botón E de debajo, y cierra el menú si se toca fuera del panel.
   */
  private crearBloqueador(): Phaser.GameObjects.Rectangle {
    const bloqueador = this.escena.add.rectangle(240, 135, 3000, 3000, 0x000000, 0.55)
      .setDepth(PROFUNDIDAD_PANEL).setInteractive();
    const toque = alTocarFuera(PANEL, () => this.cerrar());
    for (const [evento, avisar] of [['pointerdown', toque.pulsar], ['pointerup', toque.soltar]] as const) {
      bloqueador.on(evento, (p: Phaser.Input.Pointer) => {
        const { x, y } = puntoDiseno(p, this.vista());
        avisar(p.id, x, y);
      });
    }
    return bloqueador;
  }

  private pintar(presionada = false): void {
    this.celdas.forEach((celda, i) => {
      const item = this.items[i];
      const { y, alto } = this.cajas[i];
      const textos = textoCeldaPueblo(item.texto, item.detalle, this.cajas[i]);
      const elegida = i === this.cursor && item.activo;
      const vivo = item.activo || item.info;
      celda.texto.setText(textos.titulo);
      celda.detalle.setText(textos.detalle);
      // Sin detalle, el título se centra en la celda.
      celda.texto.setY(item.detalle ? y + (alto < 40 ? 4 : 5) : y + alto / 2 - 6);
      celda.detalle.setY(y + 20);
      celda.texto.setColor(elegida ? '#14100c' : vivo ? '#e8e3d3' : '#5a6274');
      celda.detalle.setColor(elegida ? '#3a2f1a' : vivo ? '#9aa5b5' : '#5a6274');
      celda.fondo.setFillStyle(elegida ? (presionada ? 0xffc46b : 0xc9a86a) : 0x1a2130, 1);
      celda.fondo.setStrokeStyle(elegida ? 2 : 1, elegida ? 0xffc46b : 0x4a5468);
    });
  }

  mover(delta: number): void {
    if (!this.abierto || !this.items.length) return;
    for (let n = 0; n < this.items.length; n++) {
      this.cursor = (this.cursor + delta + this.items.length) % this.items.length;
      if (this.items[this.cursor].activo) break;
    }
    this.pintar();
  }

  confirmar(): void {
    const item = this.items[this.cursor];
    if (this.abierto && item?.activo) item.accion();
  }

  cancelar(): void {
    if (this.abierto) this.items.find((i) => i.cancela)?.accion();
  }

  cerrar(): void {
    for (const objeto of this.objetos) objeto.destroy();
    this.objetos = [];
    this.items = [];
    this.celdas = [];
    this.abierto = false;
  }
}
