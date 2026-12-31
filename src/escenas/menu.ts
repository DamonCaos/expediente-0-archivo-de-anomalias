import Phaser from 'phaser';
import {
  MENU_PUEBLO, PANEL, PANEL_CONTENIDO_ANCHO, PANEL_CONTENIDO_X, PROFUNDIDAD_PANEL, ajustarTexto,
  paginaMenu, panelConTelon, posicionCeldaPueblo, siguienteCelda, textoCeldaPueblo, unaLinea, type Caja,
} from '../interfaz/paneles';
import type { Vista } from '../interfaz/vista';
import { claveTelon, medidasTelon, type NombreTelon } from '../arte/telones';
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
interface Opciones {
  pagina?: number;
  inicio?: Inicio;
  /** Con nombre, el panel recuerda dónde se dejó el cursor: al volver a él sigue ahí. */
  nombre?: string;
  /** Lo que se ve detrás. */
  telon?: NombreTelon;
}
/** El panel, si no es el de siempre. */
interface Montaje extends Opciones { marco?: Caja }

/**
 * Lo que tarda un panel recién abierto en hacer caso. El segundo toque de un
 * doble toque caía en lo que acababa de aparecer debajo del dedo.
 */
const RESPIRO = 180;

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
  private nombre?: string;
  private recuerdo = new Map<string, { cursor: number; pagina: number }>();
  private abiertoEn = 0;
  private colocarTelon?: () => void;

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
    const antes = opciones.pagina === undefined ? this.recordado(opciones.nombre) : undefined;
    const pedida = opciones.pagina ?? (opciones.inicio === 'sigue' ? this.pagina : antes?.pagina ?? 0);
    // La lista puede haberse acortado desde entonces.
    const pagina = Math.min(pedida, paginaMenu(todos, 0).paginas - 1);
    const { visibles, paginas } = paginaMenu(todos, pagina);
    const items = paginas === 1 ? visibles : [
      ...visibles,
      {
        texto: 'Más →', detalle: `Página ${pagina + 1} de ${paginas}`, activo: true,
        accion: () => this.mostrar(titulo, subtitulo, todos, { ...opciones, inicio: undefined, pagina: (pagina + 1) % paginas }),
      },
      todos[todos.length - 1],
    ];
    const D = PROFUNDIDAD_PANEL;
    const { marco, baja } = opciones.telon ? panelConTelon(items.length) : { marco: PANEL, baja: 0 };
    this.montar(() => [
      this.escena.add.text(PANEL_CONTENIDO_X, marco.y + 12, unaLinea(titulo, PANEL_CONTENIDO_ANCHO, 14), {
        fontFamily: 'monospace', fontSize: '14px', color: '#c9a86a',
      }).setDepth(D + 2),
      this.escena.add.text(PANEL_CONTENIDO_X, marco.y + 34, ajustarTexto(subtitulo, PANEL_CONTENIDO_ANCHO, 10, 3), {
        fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3', lineSpacing: 1,
      }).setDepth(D + 2),
    ], items, items.map((_, i) => {
      const { x, y } = posicionCeldaPueblo(i);
      return { x, y: y + baja, ancho: MENU_PUEBLO.celdaAncho, alto: MENU_PUEBLO.celdaAlto };
    }), { ...opciones, pagina, marco });
  }

  private recordado(nombre?: string): { cursor: number; pagina: number } | undefined {
    if (nombre && nombre === this.nombre && this.abierto) return { cursor: this.cursor, pagina: this.pagina };
    return nombre ? this.recuerdo.get(nombre) : undefined;
  }

  /** Olvida dónde estaba cada cursor: lo que se abre desde el mapa empieza de nuevo. */
  olvidar(): void { this.recuerdo.clear(); }

  /** Panel con contenido propio: `pintar` lo crea y `cajas` dice dónde van los botones. */
  montar(
    pintar: () => Phaser.GameObjects.GameObject[], items: ItemPanel[], cajas: Caja[],
    { inicio = 'primera', nombre, pagina = 0, telon, marco = PANEL }: Montaje = {},
  ): void {
    const antes = this.recordado(nombre);
    this.cerrar();
    this.abierto = true;
    this.abiertoEn = this.escena.time.now;
    this.items = items;
    this.cajas = cajas;
    const vuelve = antes?.pagina === pagina;
    if (vuelve) this.cursor = antes.cursor;
    Object.assign(this, { nombre, pagina });
    if (!(vuelve || inicio === 'sigue') || !items[this.cursor]?.activo) {
      const primera = inicio === 'primera' && !vuelve;
      this.cursor = Math.max(0, items.findIndex((i) => (primera ? i.activo : i.cancela)));
    }
    const { add } = this.escena;
    const D = PROFUNDIDAD_PANEL;
    const hijos: Phaser.GameObjects.GameObject[] = [
      this.crearBloqueador(marco),
      ...(telon ? this.crearTelon(telon, marco) : []),
      add.rectangle(marco.x + marco.ancho / 2, marco.y + marco.alto / 2, marco.ancho, marco.alto, 0x0b0e14, 1)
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
        if (!item.activo || this.reciente) return;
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
  private crearBloqueador(marco: Caja): Phaser.GameObjects.Rectangle {
    const bloqueador = this.escena.add.rectangle(240, 135, 3000, 3000, 0x000000, 0.55)
      .setDepth(PROFUNDIDAD_PANEL).setInteractive();
    const toque = alTocarFuera(marco, () => this.cerrar());
    for (const [evento, avisar] of [['pointerdown', toque.pulsar], ['pointerup', toque.soltar]] as const) {
      bloqueador.on(evento, (p: Phaser.Input.Pointer) => {
        const { x, y } = puntoDiseno(p, this.vista());
        avisar(p.id, x, y);
      });
    }
    return bloqueador;
  }

  /** La escena de detrás. No recoge toques: eso es cosa del bloqueador. */
  private crearTelon(nombre: NombreTelon, marco: Caja): Phaser.GameObjects.GameObject[] {
    const { add } = this.escena;
    const tapa = add.rectangle(240, 135, 3000, 3000, 0x07080f, 1).setDepth(PROFUNDIDAD_PANEL + 0.2);
    const imagen = add.image(0, 0, claveTelon(nombre)).setOrigin(0).setDepth(PROFUNDIDAD_PANEL + 0.4);
    this.colocarTelon = () => {
      // De arriba al borde del panel; si es apaisada, asoma también por los lados.
      const { escala, x, y } = medidasTelon(nombre, this.vista(), marco.y + 8);
      imagen.setPosition(x, y).setScale(escala);
    };
    this.colocarTelon();
    return [tapa, imagen];
  }

  /** Al girar la pantalla, el panel se queda en su sitio, pero el telón ha de volver a cubrirla. */
  recolocar(): void { this.colocarTelon?.(); }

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

  /** ±1, a los lados; ±2, arriba o abajo. */
  mover(delta: number): void {
    if (!this.abierto || !this.items.length) return;
    this.cursor = siguienteCelda(this.cajas, this.items.map((i) => i.activo), this.cursor, delta);
    this.pintar();
  }

  private get reciente(): boolean { return this.escena.time.now - this.abiertoEn < RESPIRO; }

  confirmar(): void {
    const item = this.items[this.cursor];
    if (this.abierto && !this.reciente && item?.activo) item.accion();
  }

  cancelar(): void {
    if (this.abierto) this.items.find((i) => i.cancela)?.accion();
  }

  cerrar(): void {
    if (this.abierto && this.nombre) this.recuerdo.set(this.nombre, { cursor: this.cursor, pagina: this.pagina });
    this.nombre = undefined;
    for (const objeto of this.objetos) objeto.destroy();
    this.objetos = [];
    this.colocarTelon = undefined;
    this.items = [];
    this.celdas = [];
    this.abierto = false;
  }
}
