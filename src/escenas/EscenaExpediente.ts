import Phaser from 'phaser';
import { LAMINA, pintarLamina } from '../arte/laminas';
import { HOJAS, type Hoja } from '../datos/hojas';
import { ORDEN_ZONAS } from '../datos/zonas';
import { porPulsacion } from '../entrada/teclado';
import { HOJA_FINAL, cajaDialogo } from '../interfaz/paneles';
import { tiempoJugado } from '../interfaz/titulo';
import type { Vista } from '../interfaz/vista';
import type { IdZona } from '../mapa/tipos';
import { sesion } from '../progreso/guardado';
import { claveTelon, medidasTelon } from '../arte/telones';
import { alCambiarTamano, vistaDeEscena } from './vistaEscena';

export interface DatosExpediente {
  zona?: IdZona;
  /** Se acaba de encontrar: se lee paso a paso. Si no, se abre entero. */
  recienLeido?: boolean;
  /** A dónde se vuelve: al título o a donde se estaba andando. */
  volver?: 'arranque' | 'mapa';
}

/**
 * El cierre de una zona: la hoja que espera en el asiento.
 *
 * Al llegar desde el tren se lee paso a paso; al releerla, desde el título o
 * desde el vagón Archivo, se abre ya entera. No cambia nada de la partida:
 * solo la lee. Nada avanza solo: se queda en pantalla lo que haga falta.
 */
export class EscenaExpediente extends Phaser.Scene {
  /** Por qué frase va; con todas leídas, la hoja se queda con su botón. */
  private paso = 0;
  private zona: IdZona = 'brumalta';
  private volver: 'arranque' | 'mapa' = 'arranque';
  private hoja!: Hoja;

  constructor() {
    super('expediente');
  }

  init({ zona, recienLeido, volver }: DatosExpediente): void {
    const { partida } = sesion;
    const finDe = (z: IdZona | undefined) => (!z ? undefined : z === partida.zona ? partida.desenlace ?? undefined : partida.casos[z]?.desenlace);
    this.zona = zona ?? partida.zona;
    this.volver = volver ?? 'arranque';
    this.hoja = HOJAS[this.zona](finDe(this.zona) ?? 'contencion', finDe(ORDEN_ZONAS[ORDEN_ZONAS.indexOf(this.zona) - 1]));
    this.paso = recienLeido ? 0 : this.hoja.narrador.length;
  }

  create(): void {
    this.pintar();
    alCambiarTamano(this, () => this.pintar());
    this.cameras.main.fadeIn(500, 11, 14, 20);
    const kb = this.input.keyboard!;
    for (const n of ['E', 'ENTER', 'SPACE']) kb.on(`keydown-${n}`, porPulsacion(() => this.seguir(true)));
    for (const n of ['ESC', 'BACKSPACE']) kb.on(`keydown-${n}`, porPulsacion(() => { if (this.leido) this.cerrar(); }));
    this.input.on('pointerdown', () => this.seguir(false));
  }

  private get leido(): boolean { return this.paso >= this.hoja.narrador.length; }

  /** Un toque pasa de frase; salir, solo con el botón o con tecla. */
  private seguir(conTecla: boolean): void {
    if (this.leido) { if (conTecla) this.cerrar(); return; }
    this.paso += 1;
    this.pintar();
  }

  private cerrar(): void { this.scene.start(this.volver); }

  private pintar(): void {
    this.children.removeAll(true);
    const vista = vistaDeEscena(this);
    this.cameras.main.setSize(vista.ancho, vista.alto).setScroll(vista.izq, vista.arr);
    this.pintarVagon(vista);
    if (this.paso === 0) this.pintarCarpeta();
    else this.pintarHoja();
    if (this.leido) this.pintarBoton();
    else this.pintarFrase(vista, this.hoja.narrador[this.paso]);
  }

  private texto(x: number, y: number, contenido: string, tamano: number, color: string, estilo: Partial<Phaser.Types.GameObjects.Text.TextStyle> = {}) {
    return this.add.text(x, y, contenido, { fontFamily: 'monospace', fontSize: `${tamano}px`, color, ...estilo });
  }

  /** El vagón, a oscuras. */
  private pintarVagon(vista: Vista): void {
    const { izq, arr, ancho, alto } = vista;
    const { escala, x, y } = medidasTelon('vagon', vista);
    this.add.image(x, y, claveTelon('vagon')).setOrigin(0).setScale(escala);
    this.add.rectangle(izq, arr, ancho, alto, 0x07080f, 0.45).setOrigin(0);
  }

  private pintarCarpeta(): void {
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.4); g.fillRect(126, 38, 236, 156);
    g.fillStyle(0xb8955a); g.fillRect(120, 40, 236, 148); g.fillRect(120, 30, 90, 14);
    g.fillStyle(0xe8e3d3); g.fillRect(160, 70, 156, 52);
    g.fillStyle(0x8a2f3a); g.fillRect(232, 30, 10, 158); g.fillRect(120, 142, 236, 10);
    g.fillStyle(0xa83c48); g.fillCircle(237, 147, 13);
    this.texto(238, 84, this.hoja.titulo, 16, '#2a2018', { fontStyle: 'bold', backgroundColor: '#e8e3d3' }).setOrigin(0.5, 0);
  }

  private pintarHoja(): void {
    const H = HOJA_FINAL;
    const { hoja } = this;
    const tinta = '#2a2018';
    const suave = '#6b5a45';
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.4); g.fillRect(H.x + 6, H.y + 6, H.ancho, H.alto);
    g.fillStyle(0xe8e3d3); g.fillRect(H.x, H.y, H.ancho, H.alto);
    g.fillStyle(0x8a5a44); g.fillRect(H.x + H.margen, H.y + 32, H.ancho - H.margen * 2, 1);
    const x = H.x + H.margen;
    this.texto(x, H.y + 9, hoja.titulo, 17, tinta, { fontStyle: 'bold' });
    // La clase, tachada: se tiene que poder leer debajo.
    if (hoja.tachado) {
      const clase = this.texto(H.x + H.ancho - H.margen, H.y + 13, `Clase: ${hoja.tachado}`, 11, suave).setOrigin(1, 0);
      const largo = (clase.width * hoja.tachado.length) / clase.text.length;
      this.add.rectangle(clase.x + 2, clase.y + 7, largo + 5, 2, 0xb03a3a, 0.85).setOrigin(1, 0.5).setAngle(1);
    }
    // Los dos datos que hay que comparar, a la misma altura.
    hoja.destacados.forEach(({ rotulo, valor }, i) => {
      this.texto(x + i * 164, H.y + 40, rotulo, 9, suave);
      this.texto(x + i * 164, H.y + 51, valor, 16, i === 0 && hoja.enRojo ? '#b03a3a' : tinta, { fontStyle: 'bold' });
    });
    if (this.zona === 'brumalta') {
      const escala = 0.36;
      pintarLamina(this, 'billete-2').setScale(escala)
        .setPosition(H.x + H.ancho - 10 - (LAMINA.ancho * escala) / 2, H.y + 55).setAngle(4);
    }

    let y = H.y + 76;
    const ancho = H.ancho - H.margen * 2;
    const campo = (cx: number, rotulo: string, valor: string) => {
      this.texto(cx, y, rotulo, 9, suave);
      return this.texto(cx, y + 11, valor, H.fuente, tinta, { wordWrap: { width: ancho }, lineSpacing: 1 }).height + 16;
    };
    campo(x, 'Sujetos', hoja.sujetos);
    y += campo(x + 164, 'Lugar', hoja.lugar);
    y += campo(x, 'Hechos', hoja.hechos);
    campo(x, hoja.ultimo.rotulo, hoja.ultimo.valor);
  }

  private pintarFrase(vista: Vista, frase: string): void {
    const { x, y, ancho, alto } = cajaDialogo(vista);
    this.add.rectangle(x + ancho / 2, y + alto / 2, ancho, alto, 0x0b0e14, 1).setStrokeStyle(2, 0xc9a86a);
    this.texto(x + 12, y + 14, frase, 11, '#e8e3d3', { wordWrap: { width: ancho - 56 }, lineSpacing: 2 });
    this.texto(x + ancho - 16, y + alto - 12, '▼', 10, '#9aa5b5').setOrigin(1, 0.5);
  }

  private pintarBoton(): void {
    const { segundos } = sesion.partida;
    const volver = this.volver === 'mapa';
    this.add.rectangle(8, 220, 288, 47, 0x07080f, 0.72).setOrigin(0);
    this.texto(16, 226, volver ? `Releído · ${this.hoja.cierre}` : `Zona terminada · ${this.hoja.cierre}`, 11, '#c9a86a');
    this.texto(16, 242, `${this.hoja.resultado} · ${tiempoJugado(segundos)}`, 10, '#e8e3d3');
    this.texto(16, 254, sesion.soloEnSesion ? 'Solo en esta sesión: no se ha podido guardar.' : volver ? 'Se queda en el cajón, donde estaba.' : 'Queda guardado: se relee desde el título.', 10, '#9aa5b5');
    const fondo = this.add.rectangle(388, 245, 156, 36, 0xc9a86a).setStrokeStyle(2, 0xffc46b).setInteractive({ useHandCursor: true });
    this.texto(388, 245, volver ? 'Cerrar el cajón' : 'Volver al título', 13, '#14100c').setOrigin(0.5);
    let tocado = false;
    fondo.on('pointerdown', () => { tocado = true; fondo.setFillStyle(0xffc46b); });
    fondo.on('pointerout', () => { tocado = false; fondo.setFillStyle(0xc9a86a); });
    fondo.on('pointerup', () => { if (tocado) this.cerrar(); });
  }
}
