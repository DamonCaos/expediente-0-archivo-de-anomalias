import Phaser from 'phaser';
import { LOCUTORA } from '../datos/guion-intro';
import { porPulsacion } from '../entrada/teclado';
import {
  DURACION, IMAGENES_INTRO, TOMAS, afectados, cuerpoBase, cuerpoPegado, encuadrar, textosEn, verEn,
  type Encuadre, type Mancha, type Pieza, type TextoIntro,
} from '../interfaz/intro';
import { avisoGirarAbierto } from '../interfaz/pantalla';
import type { Vista } from '../interfaz/vista';
import { alCambiarTamano, vistaDeEscena } from './vistaEscena';

const clave = (imagen: string): string => `intro-${imagen}`;
const LETRA = { fontFamily: 'monospace' };
/** Por encima de todas las piezas del plano. */
const ENCIMA = 50;
/** Lo que tarda en irse a negro. Mientras, no atiende a nada: el toque que la salta no pasa la primera frase del tren. */
const FUNDIDO = 260;

/**
 * La apertura. Sale al empezar una partida, se puede saltar desde el primer
 * fotograma, también mientras carga, y acaba en el tren, con la conversación
 * de siempre. Qué se ve y qué se lee en cada instante: src/interfaz/intro.ts.
 */
export class EscenaIntro extends Phaser.Scene {
  private vista!: Vista;
  private plano!: Phaser.Cameras.Scene2D.Camera;
  private interfaz!: Phaser.Cameras.Scene2D.Camera;
  /** Las del plano: se reutilizan de un fotograma a otro. */
  private imagenes: Phaser.GameObjects.Image[] = [];
  private tinta!: Phaser.GameObjects.Graphics;
  private caja!: Phaser.GameObjects.Graphics;
  private retrato!: Phaser.GameObjects.Image;
  private textos: Phaser.GameObjects.Text[] = [];
  private saltar!: { fondo: Phaser.GameObjects.Rectangle; texto: Phaser.GameObjects.Text };
  private segundos = 0;
  private lista = false;
  private acabando = false;
  /** Lo que hay escrito: las cajas solo se rehacen cuando cambia. */
  private puesto = '';

  constructor() {
    super('intro');
  }

  init(): void {
    this.imagenes = [];
    this.pegados = [];
    this.textos = [];
    this.segundos = 0;
    this.lista = false;
    this.acabando = false;
    this.puesto = '';
  }

  create(): void {
    this.tinta = this.add.graphics().setDepth(ENCIMA);
    this.caja = this.add.graphics().setDepth(100);
    this.retrato = this.add.image(0, 0, '').setOrigin(0).setDepth(101).setVisible(false);
    // El plano tiene su cámara, que recorta lo que se sale; el texto y el botón, otra por encima.
    this.plano = this.cameras.main;
    this.interfaz = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.interfaz.ignore(this.tinta);
    this.plano.ignore([this.caja, this.retrato]);
    this.ponerSaltar();
    this.colocar();
    alCambiarTamano(this, () => this.colocar());

    const kb = this.input.keyboard!;
    for (const n of ['E', 'ENTER', 'SPACE', 'ESC']) kb.on(`keydown-${n}`, porPulsacion(() => this.acabar()));

    // Si algo no llega, no hay apertura a medias: se va al tren.
    this.load.once('loaderror', () => this.acabar());
    this.load.once('complete', () => { if (!this.acabando) this.lista = true; });
    for (const imagen of IMAGENES_INTRO) {
      if (this.textures.exists(clave(imagen))) continue;
      const [ruta, pose] = [`assets/intro/${imagen}.png`, TOMAS[imagen]];
      if (pose) this.load.spritesheet(clave(imagen), ruta, { frameWidth: pose.ancho, frameHeight: pose.alto });
      else this.load.image(clave(imagen), ruta);
    }
    this.load.start();
    // Solo hacían falta aquí.
    this.events.once('shutdown', () => { for (const imagen of IMAGENES_INTRO) this.textures.remove(clave(imagen)); });
  }

  update(_tiempo: number, delta: number): void {
    if (!this.lista || this.acabando || avisoGirarAbierto()) return;
    // Un tirón no se come un plano entero.
    this.segundos += Math.min(delta, 100) / 1000;
    if (this.segundos >= DURACION) { this.acabar(); return; }
    this.pintar();
  }

  private pintar(): void {
    const t = this.segundos;
    const visto = verEn(t);
    const e = encuadrar(this.vista, visto);
    const { piezas, manchas, fondo } = visto.cuadro;
    this.plano.setViewport(e.x - this.vista.izq, e.y - this.vista.arr, e.ancho, e.alto).setZoom(e.aumento).centerOn(e.cx, e.cy)
      .setBackgroundColor(fondo ?? 0x000000);
    piezas.forEach((p, i) => {
      if (!this.imagenes[i]) {
        this.imagenes[i] = this.add.image(0, 0, clave(p.imagen)).setDepth(i);
        this.interfaz.ignore(this.imagenes[i]);
      }
      const [ox, oy] = p.eje ?? [0, 0];
      this.imagenes[i].setTexture(clave(p.imagen), p.pose).setOrigin(ox, oy).setPosition(p.x, p.y).setAngle(p.giro ?? 0)
        .setScale(p.ex ?? 1, p.ey ?? 1).setAlpha(p.alfa ?? 1).setVisible(true);
    });
    for (const sobra of this.imagenes.slice(piezas.length)) sobra.setVisible(false);
    this.tinta.clear();
    for (const mancha of manchas ?? []) this.manchar(mancha, visto.alto);
    const textos = textosEn(t);
    this.pegar(textos.filter((x) => x.tipo === 'pegado'), piezas, e);
    this.escribir(textos.filter((x) => x.tipo !== 'pegado'), e);
  }

  private manchar({ color, alfa, caja, borde }: Mancha, alto: number): void {
    if (!alfa) return;
    const [x, y, ancho, largo] = caja ?? [0, 0, 344, alto];
    // Un marco son cuatro listones: las líneas de Phaser no caen igual en WebGL y en el lienzo.
    const lados = borde ? [[x, y, ancho, 2], [x, y + largo - 2, ancho, 2], [x, y, 2, largo], [x + ancho - 2, y, 2, largo]] : [[x, y, ancho, largo]];
    this.tinta.fillStyle(color, alfa);
    for (const [a, b, c, d] of lados) this.tinta.fillRect(a, b, c, d);
  }

  // ---------- Lo que se lee ----------

  private escribir(textos: TextoIntro[], e: Encuadre): void {
    const cuantos = afectados(this.segundos);
    const ahora = JSON.stringify([textos.map((x) => x.lineas), cuantos, this.vista.ancho, this.vista.alto]);
    if (ahora === this.puesto) return;
    this.puesto = ahora;
    this.caja.clear();
    this.retrato.setVisible(false);
    for (const texto of this.textos) texto.setVisible(false);
    this.usados = 0;
    const hablado = textos.find((x) => x.tipo === 'hablado');
    const alto = hablado ? this.hablar(hablado, e) : 0;
    for (const x of textos) {
      if (x.tipo === 'rotulo') this.rotular(x, e, alto);
      else if (x.tipo === 'pleno') this.llenar(x.lineas[0]);
      else if (x.tipo === 'titulo') this.titular(x.lineas);
    }
    if (cuantos !== null) this.contar(cuantos, e);
  }

  private usados = 0;
  /** El siguiente texto libre: se reutilizan, que crear uno en cada fotograma no sale gratis. */
  private texto(contenido: string, x: number, y: number, cuerpo: number, color: string, ancho = 0): Phaser.GameObjects.Text {
    let t = this.textos[this.usados];
    if (!t) {
      t = this.add.text(0, 0, '', LETRA).setDepth(102);
      this.plano.ignore(t);
      this.textos.push(t);
    }
    this.usados += 1;
    if (t.style.fontSize !== `${cuerpo}px`) t.setFontSize(cuerpo);
    if (t.style.wordWrapWidth !== (ancho || null)) t.setWordWrapWidth(ancho || null);
    if (t.style.color !== color) t.setColor(color);
    if (t.text !== contenido) t.setText(contenido);
    return t.setOrigin(0).setAlign('left').setLineSpacing(Math.round(cuerpo * 0.25)).setPosition(Math.round(x), Math.round(y)).setVisible(true);
  }

  /** La franja de abajo: quién habla y qué dice. Devuelve lo que ocupa. */
  private hablar({ lineas, quien }: TextoIntro, e: Encuadre): number {
    const cuerpo = cuerpoBase(this.vista);
    const ancho = Math.min(this.vista.ancho - 16, 560);
    const x = this.vista.izq + (this.vista.ancho - ancho) / 2;
    const cara = quien === LOCUTORA ? 48 : 0;
    const margen = 8;
    const dentro = x + margen + (cara ? cara + margen : 0);
    const cabe = x + ancho - margen - dentro;
    const nombre = quien ? this.texto(quien, dentro, 0, cuerpo - 2, '#e8b84c') : null;
    const frase = this.texto(lineas[0], dentro, 0, cuerpo, '#f4f1e6', cabe);
    const altoNombre = nombre ? nombre.height + 2 : 0;
    const alto = Math.max(cara, altoNombre + frase.height) + margen * 2;
    const y = e.debajo ? e.y + Math.max(e.alto, 280) + 12 : this.vista.aba - alto - 6;
    nombre?.setY(Math.round(y + margen));
    frase.setY(Math.round(y + margen + altoNombre));
    if (!quien) frase.setX(Math.round(x + (ancho - frase.width) / 2));
    this.caja.fillStyle(0x0c1830, 0.94).fillRect(x, y, ancho, alto);
    this.caja.fillStyle(quien === LOCUTORA ? 0xe8b84c : 0x6a7690, 1).fillRect(x, y, ancho, 1);
    if (cara) this.retrato.setTexture(clave('locutora')).setPosition(Math.round(x + margen), Math.round(y + margen)).setVisible(true);
    return e.debajo ? 0 : alto + 6;
  }

  private rotular({ lineas, arriba }: TextoIntro, e: Encuadre, ocupado: number): void {
    const cuerpo = cuerpoBase(this.vista);
    const titular = this.texto(lineas[0], 0, 0, arriba ? cuerpo : cuerpo + 5, '#e8b84c');
    const pie = this.texto(lineas[1], 0, 0, arriba ? cuerpo - 1 : cuerpo, '#f4f1e6');
    const alto = titular.height + pie.height + 14;
    const ancho = Math.max(titular.width, pie.width) + 36;
    const x = this.vista.izq + (this.vista.ancho - ancho) / 2;
    const y = arriba ? (e.debajo ? e.y - alto - 10 : this.vista.arr + 4) : e.debajo ? e.y + Math.max(e.alto, 280) + 12 : this.vista.aba - alto - 10 - ocupado;
    titular.setPosition(Math.round(x + (ancho - titular.width) / 2), Math.round(y + 6));
    pie.setPosition(Math.round(x + (ancho - pie.width) / 2), Math.round(y + 8 + titular.height));
    this.caja.fillStyle(0x0c1830, 0.94).fillRect(x, y, ancho, alto);
    this.caja.fillStyle(0xe8b84c, 1).fillRect(x, y, ancho, 2).fillRect(x, y + alto - 2, ancho, 2);
  }

  /** Lo escrito en las cosas: va con ellas, así que se mueve, se recorta y se tapa como ellas. */
  private pegados: Phaser.GameObjects.Text[] = [];
  private pegar(textos: TextoIntro[], piezas: Pieza[], e: Encuadre): void {
    textos.forEach(({ lineas, sitio, tinta, sobre }, i) => {
      if (!this.pegados[i]) {
        this.pegados[i] = this.add.text(0, 0, '', { ...LETRA, align: 'center' }).setOrigin(0.5);
        this.interfaz.ignore(this.pegados[i]);
      }
      const t = this.pegados[i];
      const cuerpo = cuerpoPegado(lineas, sitio!, e.aumento);
      if (t.style.fontSize !== `${cuerpo}px`) t.setFontSize(cuerpo);
      if (t.style.color !== tinta) t.setColor(tinta!);
      const texto = lineas.join('\n');
      if (t.text !== texto) t.setText(texto);
      // Sale del tamaño de su letra, y no ampliada con el plano.
      t.setScale(1 / e.aumento).setPosition(sitio!.x, sitio!.y).setVisible(true)
        .setDepth(sobre ? piezas.findIndex((p) => p.imagen === sobre) + 0.5 : ENCIMA + 1);
    });
    for (const sobra of this.pegados.slice(textos.length)) sobra.setVisible(false);
  }

  private contar(cuantos: number, e: Encuadre): void {
    const cuerpo = cuerpoBase(this.vista);
    const t = this.texto(`Afectados: ${cuantos}`, 0, 0, cuerpo + 1, cuantos ? '#f4f1e6' : '#9be08a');
    const [x, y] = [e.x + 10, e.y + 10];
    t.setPosition(x + 8, y + 5);
    this.caja.fillStyle(0x0c1830, 0.94).fillRect(x, y, t.width + 16, t.height + 10);
  }

  /** La aclaración, a toda pantalla y a letra bien grande. */
  private llenar(texto: string): void {
    const { izq, arr, ancho, alto } = this.vista;
    this.caja.fillStyle(0x16294a, 1).fillRect(izq, arr, ancho, alto);
    const cabe = Math.min(ancho - 48, 470);
    const t = this.texto(texto, 0, 0, alto > ancho ? 30 : 23, '#ffffff', cabe).setAlign('center');
    t.setPosition(Math.round(izq + (ancho - t.width) / 2), Math.round(arr + (alto - t.height) / 2));
  }

  private titular(lineas: readonly string[]): void {
    const medio = this.vista.izq + this.vista.ancho / 2;
    const y = this.vista.arr + this.vista.alto / 2;
    const titulo = this.texto(lineas[0], 0, 0, 36, '#e8e3d3');
    const pie = this.texto(lineas[1], 0, 0, this.vista.alto > this.vista.ancho ? 18 : 14, '#9aa5b5');
    titulo.setPosition(Math.round(medio - titulo.width / 2), Math.round(y - titulo.height));
    pie.setPosition(Math.round(medio - pie.width / 2), Math.round(y + 8));
  }

  // ---------- Saltar ----------

  private ponerSaltar(): void {
    const fondo = this.add.rectangle(0, 0, 10, 10, 0x0b0e14, 0.9).setStrokeStyle(1, 0xc9a86a).setDepth(110).setInteractive({ useHandCursor: true });
    const texto = this.add.text(0, 0, 'Saltar', { ...LETRA, fontSize: '13px', color: '#e8e3d3' }).setOrigin(0.5).setDepth(111);
    this.saltar = { fondo, texto };
    this.plano.ignore([fondo, texto]);
    // Al soltar y habiendo empezado aquí: el dedo que pulsó «Empezar» todavía puede estar puesto.
    let tocado = false;
    fondo.on('pointerdown', () => { tocado = true; });
    fondo.on('pointerout', () => { tocado = false; });
    fondo.on('pointerup', () => { if (tocado) this.acabar(); });
  }

  private colocar(): void {
    this.vista = vistaDeEscena(this);
    const { ancho, alto, izq, arr, der } = this.vista;
    this.interfaz.setSize(ancho, alto).setScroll(izq, arr);
    const [an, al] = alto > ancho ? [120, 56] : [88, 34];
    this.saltar.fondo.setPosition(der - 8 - an / 2, arr + 8 + al / 2).setSize(an, al).setOrigin(0.5);
    this.saltar.fondo.input!.hitArea.setSize(an, al);
    this.saltar.texto.setPosition(der - 8 - an / 2, arr + 8 + al / 2).setFontSize(cuerpoBase(this.vista));
    this.puesto = '';
    if (this.lista) this.pintar();
  }

  /** Por las buenas o saltándola, se acaba igual: en el tren. */
  private acabar(): void {
    if (this.acabando) return;
    this.acabando = true;
    this.interfaz.once('camerafadeoutcomplete', () => this.scene.start('mapa'));
    this.interfaz.fadeOut(FUNDIDO, 0, 0, 0);
  }
}
