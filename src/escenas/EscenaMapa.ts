import Phaser from 'phaser';
import { ESCALA_ARTE, mirarA, texturaDe, vestir } from '../arte/cargar';
import { arranque } from '../arte/figuras';
import {
  ALZADO, FOTOGRAMAS_AGUA, SOBRE_EL_MAPA, claveInterior, pintarAgua, pintarInterior, pintarMuebles, tieneMuebles, type PiezaInterior,
} from '../arte/interiores';
import { LAMINA, pintarLamina } from '../arte/laminas';
import { COLOR_FONDO, PROFUNDIDAD_ROTULO, pintarNoche, pintarPenumbra, ponerLuz } from '../arte/noche';
import { crearObjetos } from '../arte/objetos';
import { LAMINA_SALA, laminaDe } from '../arte/salas';
import { pintarSuelo, ruido } from '../arte/suelo';
import { ESPECIES } from '../datos/anomalias';
import { RADIO_INTERACCION, TAM_TILE } from '../datos/brumalta';
import { ALTURA_CINTA, EN_LA_CINTA, PULSO, TRAMOS_CUERDA } from '../datos/ciudad';
import { RESPIRAN } from '../datos/clasificadora';
import { DIBUJOS, TORRE_SIN_AGUJAS, type Puesto } from '../datos/decorado';
import { ANTESALA, TREN } from '../datos/guion';
import { AL_PASAR } from '../datos/guion-trio';
import type { Frase } from '../datos/guion';
import { MAPAS } from '../datos/mapas';
import { nombreDe } from '../datos/personajes';
import { porPulsacion } from '../entrada/teclado';
import { aguaBaja } from '../historia/agua';
import { alPasar, loQueDura, yaDicho } from '../historia/al-pasar';
import { oyeVoces, tumoresEn } from '../historia/laberinto';
import { cintaEnMarcha, piezasDe } from '../historia/cosas-ciudad';
import { cosasDe, horaTorre, rotulosDe, sePisa, type Cosa } from '../historia/cosas';
import {
  alLlegar, darCuerda, interactuar, objetivo, subirAlTren, volverALaPosada,
  type Cuerda, type Despues, type Linea, type Suceso,
} from '../historia/historia';
import { cifrasEn, cifrasQuietas } from '../interfaz/cifras';
import { MARGEN_DIALOGO, PROFUNDIDAD_HUD, PROFUNDIDAD_PANEL, cajaDialogo, conCorte, lineasDialogo, unaLinea } from '../interfaz/paneles';
import { alternarPantallaCompleta, esTactil, puedePantallaCompleta } from '../interfaz/pantalla';
import { limitesCamara, zoomMapa, type Vista } from '../interfaz/vista';
import { direccion8De, type Direccion8 } from '../mapa/direccion';
import { Estela, SEPARACION_FILA, colaInicial, type Punto } from '../mapa/estela';
import { QUIETO, Seguimiento, alPixel, marchar, type Marcha } from '../mapa/marcha';
import type { Casilla, Mapa } from '../mapa/tipos';
import { alLlegarA, andar, type AlPaso, type Cuenta } from '../mapa/tumores';
import { sesion } from '../progreso/guardado';
import { nivelMedioGrupo, type Partida } from '../progreso/progreso';
import type { DatosCombate } from './EscenaCombate';
import type { DatosExpediente } from './EscenaExpediente';
import { MenusMapa } from './MenusMapa';
import { MenuPanel } from './menu';
import { Rarezas } from './rarezas';
import { alCambiarTamano, puntoDiseno, vistaDeEscena } from './vistaEscena';

/**
 * Cualquier sitio por el que se anda: el vagón, Brumalta y el Archivo.
 *
 * Qué mapa es, dónde está el grupo y qué hay en él sale de la partida y de
 * src/historia; aquí solo se pinta, se anda y se pregunta «¿qué pasa si toco
 * esto?». Al cambiar de mapa, la escena se vuelve a abrir.
 */

const VELOCIDAD = 78;
/** Lo más que avanza el mundo de una vez, en ms: tras un parón no se atraviesan paredes. */
const FOTOGRAMA_MAX = 50;
/** Lo que tarda un vecino en volver a lo mismo, y lo que dura su muletilla, en ms. */
const VUELTA_VECINO = 8000;
/** Lo que le dura el susto a la cuerda de la cola después de soltarla, en ms. */
const TARDA_EN_CALMARSE = 6000;
const DURA_MULETILLA = 2600;
/** Cada cuánto se apunta dónde está el grupo, si se ha movido. */
const CADA_APUNTE = 2500;
/** Lo que avanza la cinta, en píxeles por milisegundo. */
const VELOCIDAD_CINTA = 0.022;
const GRUPO_MAPA = ['fluxor', 'pristel', 'crawly'];
const FONDO: Record<Mapa['ambiente'], number> = { noche: COLOR_FONDO, tren: 0x0a0a14, archivo: 0x070b14, puesto: 0x000000 };
const centro = (tile: number): number => tile * TAM_TILE + TAM_TILE / 2;

/** Una cosa del mapa, ya pintada. */
interface Ficha {
  cosa: Cosa;
  /** Si esto no cambia, no hace falta volver a pintarla. */
  firma: string;
  x: number;
  y: number;
  objetos: Phaser.GameObjects.GameObject[];
  vecino?: Phaser.GameObjects.Sprite;
  marca?: Phaser.GameObjects.Image;
  bocadillo?: Phaser.GameObjects.Text;
  /** Hacia dónde mira un vecino, y por dónde va de lo que repite, en ms. */
  mira: Direccion8;
  rato: number;
}

interface Dialogo { nombre: string; lineas: Linea[]; indice: number; alCerrar: () => void }

export class EscenaMapa extends Phaser.Scene {
  private mapa!: Mapa;
  /** Dónde está el grupo: los pies de Fluxor, que son lo que choca. No se ve. */
  private lider!: Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.Body };
  /** Los tres dibujos, de quien lidera al último, siempre en un píxel entero de la pantalla. */
  private grupo: Phaser.GameObjects.Sprite[] = [];
  private seguimiento!: Seguimiento;
  /** La cámara va con el grupo, salvo cuando enseña otra cosa. */
  private siguiendo = true;
  /** Hacia dónde mira cada uno: el líder y los que le siguen. */
  private miradas: Direccion8[] = [];
  private estela!: Estela;
  private farol!: Phaser.GameObjects.Image;
  private capa!: Phaser.Tilemaps.TilemapLayer;
  private agua: Phaser.GameObjects.Image | null = null;
  private papeles: Phaser.GameObjects.Image[] = [];
  /** Lo que va pasando por las ventanillas de un tren en marcha. */
  private pasando: Phaser.Tweens.Tween[] = [];
  private fichas = new Map<string, Ficha>();
  /** Decorado que depende de la historia, y los bultos que van por la cinta. */
  private piezas: { firma: string; objetos: Phaser.GameObjects.Image[] } = { firma: '[]', objetos: [] };
  private bultos: Phaser.GameObjects.Image[] = [];
  private cintaAnda = true;
  /** La cuerda de la cola: sus tramos, por dónde va el latido y lo que le falta para calmarse. */
  private pulso: { tramos: Phaser.GameObjects.Image[]; rato: number; suelta: number } = { tramos: [], rato: 0, suelta: 0 };
  private teclas!: Record<string, Phaser.Input.Keyboard.Key>;
  /** Joystick y botón E. */
  private mandos: (Phaser.GameObjects.Arc | Phaser.GameObjects.Text)[] = [];
  private joy = { activo: false, dx: 0, dy: 0, id: -1 };
  private dialogo: Dialogo | null = null;
  private lamina: Phaser.GameObjects.Container | null = null;
  private cajaObjetos: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text)[] = [];
  private textoDialogo!: Phaser.GameObjects.Text;
  private textoNombre!: Phaser.GameObjects.Text;
  /** Un número que se está escribiendo solo, y lo que lleva. */
  private cifras: { rato: number } | null = null;
  private rarezas!: Rarezas;
  private aviso!: Phaser.GameObjects.Text;
  /** Señala a quién del grupo le toca hablar. */
  private habla!: Phaser.GameObjects.Text;
  /** Lo que comentan de paso, sin parar: lo que queda por decir, quién habla y cuánto le queda al globo, en ms. */
  private dePaso: { frases: Frase[]; quien: number; rato: number; globo: Phaser.GameObjects.Text } | null = null;
  private vista!: Vista;
  /** Interfaz aparte del mapa: ni se desplaza ni aumenta con él. */
  private camaraInterfaz!: Phaser.Cameras.Scene2D.Camera;
  /** Lo que va pegado a un borde: se recoloca al cambiar la pantalla. */
  private anclados: { objeto: Phaser.GameObjects.Components.Transform; x: (v: Vista) => number; y: (v: Vista) => number }[] = [];
  private menu!: MenuPanel;
  private menus!: MenusMapa;
  private hud!: Phaser.GameObjects.Text;
  /** Algo se está moviendo solo (agua, túnel, cambio de mapa): no se atiende a nadie. */
  private ocupado = false;
  /** Lo andado desde que se abrió la escena, para saber si ya se sabe andar. */
  private andado = 0;
  /** Cómo va el paso de cada uno, del líder al último: mueve las piernas. */
  private marchas: Marcha[] = [QUIETO, QUIETO, QUIETO];
  private reloj = { apunte: 0, agua: 0, fotograma: 0 };
  /** Lo que falta para el próximo encuentro. Llega a la partida al guardar, no en cada fotograma. */
  private cuenta!: Cuenta;
  /** Dónde estaba el líder en el fotograma anterior, en casillas: lo andado de verdad es la diferencia. */
  private antes = { x: 0, y: 0 };
  /** Dónde está cada uno del grupo, sin redondear. */
  private sitios: Punto[] = [];
  private restoPaso = 0;

  constructor() {
    super('mapa');
  }

  init(): void {
    this.dialogo = null;
    this.dePaso = null;
    this.cifras = null;
    this.lamina = null;
    this.fichas = new Map();
    this.piezas = { firma: '[]', objetos: [] };
    this.bultos = [];
    this.cintaAnda = true;
    this.pulso = { tramos: [], rato: 0, suelta: 0 };
    this.grupo = [];
    this.siguiendo = true;
    this.anclados = [];
    this.papeles = [];
    this.pasando = [];
    this.agua = null;
    this.ocupado = false;
    this.andado = 0;
    this.marchas = [QUIETO, QUIETO, QUIETO];
    this.reloj = { apunte: 0, agua: 0, fotograma: 0 };
    this.joy = { activo: false, dx: 0, dy: 0, id: -1 };
  }

  private get partida(): Partida { return sesion.partida; }

  create(): void {
    this.mapa = MAPAS[this.partida.mapa];
    this.menu = new MenuPanel(this, () => this.vista, (objetos) => this.soloInterfaz(objetos));
    this.menus = new MenusMapa(this, this.menu, (p) => this.guardar(p), (escena) => {
      this.apuntarSitio();
      this.menu.cerrar();
      this.scene.start(escena);
    });
    crearObjetos(this);
    const { filas, ambiente } = this.mapa;
    const [ancho, alto] = [filas[0].length * TAM_TILE, filas.length * TAM_TILE];

    if (ambiente === 'noche') this.pintarPueblo(ancho, alto);
    else if (ambiente === 'puesto') this.pintarLaminaSala();
    else this.pintarSala(ancho, alto);
    // Se choca con una rejilla que no se ve: el dibujo va por su cuenta.
    const rejilla = this.make.tilemap({
      data: filas.map((fila) => [...fila].map(() => 0)), tileWidth: TAM_TILE, tileHeight: TAM_TILE,
    });
    this.capa = rejilla.createLayer(0, rejilla.addTilesetImage('suelo-piezas')!, 0, 0)!.setVisible(false);
    this.capa.setCollision(1);
    this.ponerParedes();
    for (const { texto, x, y, tipo } of rotulosDe(this.partida)) this.rotulo(x * TAM_TILE, y * TAM_TILE, texto, tipo === 'hora');

    const { tileX, tileY } = this.partida.posicion;
    this.crearGrupo(centro(tileX), centro(tileY));
    this.cuenta = alLlegarA(tumoresEn(this.partida), this.partida.encuentros);
    this.antes = this.enCasillas();
    this.restoPaso = 0;
    this.physics.world.setBounds(0, 0, ancho, alto);
    this.cameras.main.setBackgroundColor(FONDO[ambiente]);
    if (ambiente === 'noche') pintarNoche(this, this.mapa.decorado, ancho, alto, TAM_TILE);
    else pintarPenumbra(this, this.mapa, TAM_TILE);
    // La suya alumbra el suelo que pisan: por encima, blanqueaba los dibujos.
    this.farol = ponerLuz(this, this.lider.x, this.lider.y, ambiente === 'archivo' ? 58 : 46, 0.8, 0xffffff, 0);

    this.camaraInterfaz = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.camaraInterfaz.ignore(this.children.list);
    this.rarezas = new Rarezas(this, (objetos) => this.camaraInterfaz.ignore(objetos));
    if (trenParado(this.partida)) this.rarezas.luzRoja();
    this.ponerCosas();
    const mapaListo = this.children.length;
    this.crearInterfaz();
    this.soloInterfaz(this.children.list.slice(mapaListo));
    this.colocar();
    this.seguimiento = new Seguimiento(this.lider);
    const camara = this.cameras.main;
    // Todo se pinta en píxeles enteros de la pantalla. Lo que hace Phaser con
    // `roundPixels` es redondear además la cámara y a cada cual en píxeles del
    // mapa: con aumento, el pueblo avanzaba a saltos de dos.
    camara.setRoundPixels(false);
    camara.on('prerender', () => { (camara as { renderRoundPixels: boolean }).renderRoundPixels = true; });
    camara.centerOn(this.lider.x, this.lider.y);
    camara.fadeIn(260, 11, 14, 20);
    alCambiarTamano(this, () => this.colocar());
    const apuntar = () => this.apuntarSitio();
    this.game.events.on('hidden', apuntar);
    this.events.on('postupdate', this.moverGrupo, this);
    this.events.once('shutdown', () => {
      this.game.events.off('hidden', apuntar);
      this.events.off('postupdate', this.moverGrupo, this);
    });

    const llegada = alLlegar(this.partida);
    if (llegada) this.contar(llegada);
  }

  private crearInterfaz(): void {
    this.crearControles();
    this.crearCajaDialogo();
    this.hud = this.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3', lineSpacing: 2,
        backgroundColor: '#0b0e14f4', padding: { x: 6, y: 3 } })
      .setDepth(PROFUNDIDAD_HUD);
    this.anclar(this.hud, (v) => v.izq + 8, (v) => v.arr + 8);
    const botonGrupo = this.add.rectangle(0, 0, 76, 26, 0x0b0e14, 0.88)
      .setStrokeStyle(1, 0xc9a86a).setDepth(PROFUNDIDAD_HUD)
      .setInteractive({ useHandCursor: true });
    const rotuloGrupo = this.add.text(0, 0, 'GRUPO', { fontFamily: 'monospace', fontSize: '11px', color: '#c9a86a' })
      .setOrigin(0.5).setDepth(PROFUNDIDAD_HUD + 1);
    for (const o of [botonGrupo, rotuloGrupo]) this.anclar(o, (v) => v.der - 42, (v) => v.arr + 16);
    botonGrupo.on('pointerdown', () => { if (this.libre) this.menus.abrirGrupo(); });
    this.refrescarHud();
    this.aviso = this.add
      .text(240, 0, '', { fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3',
        backgroundColor: '#0b0e14f4', padding: { x: 6, y: 3 } })
      .setOrigin(0.5).setDepth(PROFUNDIDAD_HUD);
    this.anclar(this.aviso, () => 240, (v) => v.aba - 14);
    if (puedePantallaCompleta()) this.crearBotonPantalla();
  }

  /** ¿Se puede empezar algo nuevo? */
  private get libre(): boolean { return !this.dialogo && !this.menu.abierto && !this.ocupado; }

  /** La cámara del mapa no pinta la interfaz; la otra no pinta el mapa. */
  private soloInterfaz(objetos: Phaser.GameObjects.GameObject[]): void {
    this.cameras.main.ignore(objetos);
  }

  private anclar(
    objeto: Phaser.GameObjects.Components.Transform, x: (v: Vista) => number, y: (v: Vista) => number,
  ): void {
    this.anclados.push({ objeto, x, y });
  }

  /** Ajusta cámaras y bordes a la pantalla de ahora. */
  private colocar(): void {
    this.vista = vistaDeEscena(this);
    const { ancho, alto, izq, arr } = this.vista;
    const zoom = zoomMapa(this.vista);
    const { filas } = this.mapa;
    const limites = limitesCamara(this.vista, zoom, filas[0].length * TAM_TILE, filas.length * TAM_TILE, SOBRE_EL_MAPA[this.mapa.id]);
    this.cameras.main.setSize(ancho, alto).setZoom(zoom).setBounds(limites.x, limites.y, limites.ancho, limites.alto);
    this.camaraInterfaz.setSize(ancho, alto).setScroll(izq, arr);
    for (const { objeto, x, y } of this.anclados) objeto.setPosition(x(this.vista), y(this.vista));
    this.colocarCajaDialogo();
    this.menu?.recolocar();
  }

  private crearBotonPantalla(): void {
    const fondo = this.add.rectangle(0, 0, 26, 26, 0x0b0e14, 0.88)
      .setStrokeStyle(1, 0xc9a86a).setDepth(PROFUNDIDAD_HUD).setInteractive({ useHandCursor: true });
    // Cuatro esquinas dibujadas: el símbolo ⛶ no está en todas las fuentes.
    const icono = this.add.graphics().setDepth(PROFUNDIDAD_HUD + 1);
    icono.fillStyle(0xc9a86a);
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      icono.fillRect(sx < 0 ? -7 : 2, sy < 0 ? -7 : 5, 5, 2);
      icono.fillRect(sx < 0 ? -7 : 5, sy < 0 ? -7 : 2, 2, 5);
    }
    for (const o of [fondo, icono]) this.anclar(o, (v) => v.der - 99, (v) => v.arr + 16);
    // Al soltar: con solo tocar, el navegador no deja.
    fondo.on('pointerup', () => { if (this.libre) void alternarPantallaCompleta(); });
  }

  // ---------- Andar ----------

  /** Grupo: Fluxor lidera; Pristel y Crawly siguen en fila. */
  private crearGrupo(x: number, y: number): void {
    const mira: Direccion8 = this.mapa.ambiente === 'archivo' ? 'up' : this.mapa.ambiente === 'tren' ? 'right' : 'down';
    this.miradas = [mira, mira, mira];
    this.lider = this.physics.add.existing(this.add.zone(x, y, 10, 8)) as typeof this.lider;
    // Solo chocan los pies: 10×8, desde medio píxel por encima de su (x, y).
    // Caben en la casilla: medio píxel de más, y al aparecer se enganchaba con
    // lo de abajo.
    this.lider.body.setOffset(0, 3.5).setCollideWorldBounds(true);
    this.physics.add.collider(this.lider, this.capa);
    this.grupo = GRUPO_MAPA.map((id) => {
      const sprite = this.add.sprite(x, y, '');
      vestir(sprite, id, mira);
      return sprite;
    });
    this.habla = this.add.text(0, 0, '…', {
      fontFamily: 'monospace', fontSize: '9px', color: '#14100c', backgroundColor: '#e8e3d3', padding: { x: 4, y: 1 },
    }).setOrigin(0.5).setDepth(PROFUNDIDAD_ROTULO).setVisible(false);
    const largoFila = SEPARACION_FILA * (this.grupo.length - 1);
    this.estela = new Estela({ x, y }, largoFila, colaInicial(
      { x, y }, largoFila, (cx, cy) => sePisa(this.partida, Math.floor(cx / TAM_TILE), Math.floor(cy / TAM_TILE)),
    ));
    // En su sitio ya: si se abre hablando, la fila no se mueve hasta que se calla.
    this.sitios = this.grupo.map((s, i) => {
      const p = i ? this.estela.aDistancia(i * SEPARACION_FILA) : { x, y };
      s.setPosition(p.x, p.y).setDepth(p.y);
      return p;
    });
  }

  update(ahora: number, delta: number): void {
    this.contarTiempo(delta);
    this.moverAgua(delta);
    this.pasarBultos(delta);
    this.latir(delta);
    this.escribirCifras(delta);
    if (oyeVoces(this.partida) && !this.ocupado) this.rarezas.oir(delta, this.lider, GRUPO_MAPA);
    if (!this.libre) {
      this.antes = this.enCasillas();
      this.lider.body.setVelocity(0, 0);
      this.callarDePaso();
      return;
    }
    let dx = 0;
    let dy = 0;
    const k = this.teclas;
    if (k.izq.isDown || k.a.isDown) dx -= 1;
    if (k.der.isDown || k.d.isDown) dx += 1;
    if (k.arr.isDown || k.w.isDown) dy -= 1;
    if (k.aba.isDown || k.s.isDown) dy += 1;
    if (dx === 0 && dy === 0 && this.joy.activo) {
      dx = this.joy.dx;
      dy = this.joy.dy;
    }
    const magnitud = Math.hypot(dx, dy);
    if (magnitud > 0.15) {
      this.lider.body.setVelocity((dx / magnitud) * VELOCIDAD, (dy / magnitud) * VELOCIDAD);
      this.miradas[0] = direccion8De(dx, dy, this.miradas[0]);
      this.andado += (VELOCIDAD * delta) / 1000;
    } else this.lider.body.setVelocity(0, 0);
    this.physics.world.update(ahora, Math.min(delta, FOTOGRAMA_MAX));
    const cercana = this.cosaCercana();
    for (const f of this.fichas.values()) if (f.vecino) this.atenderVecino(f, delta, f === cercana);
    this.mostrarAviso(cercana);
    this.comentar(delta);
    this.contarPasos(cercana !== null);
  }

  /** Lo que el trío dice de paso: sobre la cabeza de quien habla y sin parar a nadie. Una vez, y si se abre otra cosa, se calla. */
  private comentar(delta: number): void {
    const { dePaso } = this;
    if (dePaso) {
      dePaso.rato -= delta;
      if (dePaso.rato > 0) return;
      this.callarDePaso();
      if (dePaso.frases.length) this.decirDePaso(dePaso.frases);
      return;
    }
    const { x, y } = this.enCasillas();
    const id = alPasar(this.partida, { tileX: Math.floor(x), tileY: Math.floor(y) });
    if (!id) return;
    this.guardar(yaDicho(this.partida, id));
    this.decirDePaso(AL_PASAR[id]);
  }

  private decirDePaso([{ quien, texto }, ...frases]: Frase[]): void {
    const globo = this.add.text(0, 0, texto, {
      fontFamily: 'monospace', fontSize: '8px', color: '#14100c', backgroundColor: '#e8e3d3ee', padding: { x: 4, y: 2 },
      wordWrap: { width: 150 }, align: 'center',
    }).setOrigin(0.5, 1).setDepth(PROFUNDIDAD_ROTULO);
    this.camaraInterfaz.ignore(globo);
    this.dePaso = { frases, quien: GRUPO_MAPA.indexOf(quien), rato: loQueDura(texto), globo };
  }

  private callarDePaso(): void {
    this.dePaso?.globo.destroy();
    this.dePaso = null;
  }

  /**
   * Descuenta lo que el líder ha avanzado, ya resueltos los choques: empujar
   * una pared no suma. Con algo al alcance tampoco: antes es hablar que pelear.
   */
  private contarPasos(algoCerca: boolean): void {
    const { antes } = this;
    this.antes = this.enCasillas();
    const zona = tumoresEn(this.partida);
    if (!zona || algoCerca) return;
    const { cuenta, resto, sale } = andar(zona, this.cuenta, this.restoPaso, antes, this.antes, nivelMedioGrupo(this.partida));
    this.cuenta = cuenta;
    this.restoPaso = resto;
    if (sale) this.salirAlPaso(sale);
  }

  private enCasillas(): { x: number; y: number } { return { x: this.lider.x / TAM_TILE, y: this.lider.y / TAM_TILE }; }

  /** Un tumor corta el paso. Lo que falta para el siguiente ya va guardado: recargar no trae otro. */
  private salirAlPaso({ encuentro, casilla }: AlPaso): void {
    this.apuntarSitio(casilla);
    this.lider.body.setVelocity(0, 0);
    this.aviso.setVisible(false);
    this.cameras.main.shake(180, 0.006);
    const datos: DatosCombate = { encuentro };
    this.cambiarDeSitio(() => this.scene.start('combate', datos), [58, 32, 78]);
  }

  /**
   * Con el líder ya en su sitio de este fotograma: la fila por su camino, a
   * distancia fija, las piernas de cada uno, el farol y la cámara.
   */
  private moverGrupo(ahora: number, delta: number): void {
    const aumento = this.cameras.main.zoom;
    this.estela.avanzar(this.lider.x, this.lider.y);
    this.grupo.forEach((s, i) => {
      const p = i ? this.estela.aDistancia(i * SEPARACION_FILA) : { x: this.lider.x, y: this.lider.y };
      const [mx, my] = [p.x - this.sitios[i].x, p.y - this.sitios[i].y];
      this.sitios[i] = p;
      this.marchas[i] = this.libre ? marchar(this.marchas[i], Math.hypot(mx, my), delta, arranque(i)) : QUIETO;
      // El líder mira a donde se le manda, aunque choque; los demás, a donde van.
      if (i && this.marchas[i].parado === 0) this.miradas[i] = direccion8De(mx, my, this.miradas[i]);
      // Quietos, cada uno respira a su aire.
      mirarA(s, this.miradas[i], this.marchas[i].andado, ahora + i * 400);
      s.setPosition(alPixel(p.x, aumento), alPixel(p.y, aumento)).setDepth(p.y);
    });
    if (this.dePaso) {
      const { x, y } = this.grupo[this.dePaso.quien];
      this.dePaso.globo.setPosition(Math.round(x), Math.round(y) - 26);
    }
    this.farol.setPosition(this.grupo[0].x, this.grupo[0].y - 6);
    for (const { vecino, mira, x } of this.fichas.values()) if (vecino) mirarA(vecino, mira, 0, ahora + x * 10);
    if (!this.siguiendo) return;
    const { x, y } = this.seguimiento.seguir(this.lider, delta, aumento);
    this.cameras.main.centerOn(x, y);
  }

  // ---------- Vecinos ----------

  /**
   * Repite lo suyo desde su sitio: suelta su muletilla mirando al frente y
   * luego mira a donde siempre. Si el grupo se le acerca, le mira a él.
   */
  private atenderVecino(f: Ficha, delta: number, conGrupo: boolean): void {
    const { miradas, muletilla } = f.cosa;
    f.rato = (f.rato + delta) % VUELTA_VECINO;
    const habla = f.rato < DURA_MULETILLA;
    f.bocadillo?.setVisible(!conGrupo && habla && Boolean(muletilla));
    if (conGrupo) f.mira = direccion8De(this.lider.x - f.x, this.lider.y - f.y, f.mira);
    else if (habla || !miradas) f.mira = 'down';
    else f.mira = miradas[Math.floor((f.rato - DURA_MULETILLA) / (VUELTA_VECINO - DURA_MULETILLA) * miradas.length)];
  }

  // ---------- Lo que hay en el mapa ----------

  /** Pinta lo que haya según la partida, y quita lo que ya no está. */
  private ponerCosas(): void {
    const cosas = cosasDe(this.partida);
    for (const [id, f] of this.fichas) {
      const ahora = cosas.find((c) => c.id === id);
      if (ahora && firma(ahora) === f.firma) {
        f.cosa = ahora;
        f.marca?.setVisible(Boolean(ahora.pendiente));
      } else {
        for (const o of [...f.objetos, f.vecino, f.marca, f.bocadillo]) o?.destroy();
        this.fichas.delete(id);
      }
    }
    for (const cosa of cosas) if (!this.fichas.has(cosa.id)) this.fichas.set(cosa.id, this.pintarCosa(cosa));
    this.ponerPiezas();
    if (this.mapa.id === 'cinta') this.moverCinta(cintaEnMarcha(this.partida));
    this.ponerParedes();
  }

  /** Lo que la historia pone y quita del decorado: la casa a medias, las sillas del torno. */
  private ponerPiezas(): void {
    const piezas = piezasDe(this.partida);
    const ahora = JSON.stringify(piezas);
    if (ahora === this.piezas.firma) return;
    for (const o of this.piezas.objetos) o.destroy();
    this.piezas = { firma: ahora, objetos: piezas.map((p) => this.pintarPieza(p)) };
    this.camaraInterfaz.ignore(this.piezas.objetos);
  }

  private ponerParedes(): void {
    const cosas = cosasDe(this.partida);
    this.mapa.filas.forEach((fila, y) => [...fila].forEach((_, x) => {
      const indice = sePisa(this.partida, x, y, cosas) ? 0 : 1;
      if (this.capa.getTileAt(x, y).index !== indice) this.capa.putTileAt(indice, x, y);
    }));
  }

  private pintarCosa(cosa: Cosa): Ficha {
    const [x, y] = [centro(cosa.tileX), centro(cosa.tileY)];
    const antes = this.children.length;
    const f: Ficha = { cosa, firma: firma(cosa), x, y, objetos: [], mira: 'down', rato: 0 };
    const flotar = (objeto: Phaser.GameObjects.Components.Transform, duracion = 600) =>
      this.tweens.add({ targets: objeto, y: '-=3', duration: duracion, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    let alturaMarca = 24;
    switch (cosa.tipo) {
      case 'vecino':
        f.vecino = this.add.sprite(x, y, '').setDepth(y);
        vestir(f.vecino, cosa.dibujo!);
        alturaMarca = 38;
        if (cosa.muletilla) {
          f.bocadillo = this.add.text(x, y - 34, cosa.muletilla, {
            fontFamily: 'monospace', fontSize: '8px', color: '#14100c', backgroundColor: '#e8e3d3dd', padding: { x: 3, y: 1 },
          }).setOrigin(0.5).setDepth(PROFUNDIDAD_ROTULO).setVisible(false);
        }
        break;
      case 'nota': {
        const enAlto = cosa.dibujo === 'nota' ? 0 : -6;
        const nota = this.add.image(x, y + enAlto, cosa.dibujo!).setDepth(y + 9);
        if (cosa.dibujo === 'nota') flotar(nota);
        f.objetos.push(nota, ponerLuz(this, x, y - 2, 16, 0.6));
        break;
      }
      case 'anomalia': {
        const quien = this.add.sprite(x, y, '').setDepth(y);
        vestir(quien, ESPECIES[cosa.dibujo!].dibujo);
        // En el suelo, como el farol: por encima lo dejaba blanco.
        const luz = ponerLuz(this, x, y - 4, 40, 0.95, 0xb070ff, 0);
        this.tweens.add({ targets: luz, alpha: 0.5, duration: 650, yoyo: true, repeat: -1 });
        f.objetos.push(quien, luz);
        break;
      }
      case 'mecanismo': {
        const compuerta = cosa.dibujo === undefined;
        const clave = compuerta ? `compuerta-${cosa.rotulo!.endsWith('ABIERTA') ? 'abierta' : 'cerrada'}` : cosa.dibujo!;
        f.objetos.push(this.add.image(x, y + 8, clave).setOrigin(0.5, 1).setDepth(y + 7));
        alturaMarca = 42;
        break;
      }
      case 'mueble':
        if (cosa.dibujo) f.objetos.push(this.add.image(x, y + 6, cosa.dibujo).setOrigin(0.5, 1).setDepth(y + 5));
        break;
      case 'puerta':
        if (cosa.dibujo) f.objetos.push(this.add.image(x, y + 8, cosa.dibujo).setOrigin(0.5, 1).setDepth(y - 8));
        break;
    }
    if (cosa.alza) {
      for (const o of f.objetos as Phaser.GameObjects.Image[]) o.y -= cosa.alza;
      alturaMarca += cosa.alza;
    }
    if (cosa.reflejo) {
      // En el agua, así que por debajo de todo el mundo; y el agua no está quieta.
      const reflejo = this.add.image(cosa.reflejo.x, cosa.reflejo.y, cosa.reflejo.dibujo).setOrigin(0.5, 1).setDepth(-3);
      this.tweens.add({ targets: reflejo, alpha: 0.7, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      f.objetos.push(reflejo);
    }
    if (cosa.pulso) f.objetos.push(...this.ponerPulso());
    if (cosa.golpes) this.contestar(f.objetos[0] as Phaser.GameObjects.Image, cosa.golpes);
    if (cosa.rotulo) f.objetos.push(this.rotulo(x, y - (cosa.tipo === 'mecanismo' ? 24 : 33), cosa.rotulo));
    if (cosa.pendiente !== undefined) {
      f.marca = this.add.image(x, y - alturaMarca, 'marca').setDepth(PROFUNDIDAD_ROTULO + 1).setVisible(cosa.pendiente);
      flotar(f.marca, 700);
    }
    this.camaraInterfaz.ignore(this.children.list.slice(antes));
    return f;
  }

  /** Quien va dentro contesta con el asa: se ve el ritmo sin tener que oírlo. */
  private contestar(maleta: Phaser.GameObjects.Image, golpes: number[]): void {
    const { y } = maleta;
    const salto = (pausa: number): Phaser.Types.Tweens.TweenBuilderConfig =>
      ({ targets: maleta, y: y - 3, duration: 70, yoyo: true, hold: 40, ease: 'Quad.easeOut', completeDelay: pausa });
    const cadena = this.tweens.chain({
      targets: maleta, loop: -1, loopDelay: 1500,
      tweens: golpes.flatMap((n) => Array.from({ length: n }, (_, i) => salto(i === n - 1 ? 620 : 70))),
    });
    maleta.once('destroy', () => cadena.destroy());
  }

  /** La cuerda de la cola, encima de sí misma y un píxel más abajo: por donde pasa el latido, se hincha. */
  private ponerPulso(): Phaser.GameObjects.Image[] {
    const cuerdas = this.mapa.decorado.filter(([dibujo]) => dibujo === 'cola-cuerda');
    return this.pulso.tramos = cuerdas.flatMap((puesto) => TRAMOS_CUERDA.map(([x, ancho]) => {
      const tramo = this.pintarPieza(puesto);
      return tramo.setY(tramo.y + 1).setCrop(x, 0, ancho, tramo.height).setVisible(false);
    }));
  }

  /** El latido va de un poste al siguiente. Mientras se lee está cogida; al soltarla se acelera un rato. */
  private latir(delta: number): void {
    const { pulso } = this;
    const cada = this.fichas.get('cola')?.cosa.pulso;
    if (!cada) return;
    if (this.libre) pulso.suelta = Math.max(0, pulso.suelta - delta);
    pulso.rato = (pulso.rato + delta) % (this.libre && pulso.suelta ? PULSO.suelta : cada);
    pulso.tramos.forEach((tramo, i) => tramo.setVisible(pulso.rato >= i * 60 && pulso.rato < i * 60 + 120));
  }

  private cosaCercana(): Ficha | null {
    let mejor: Ficha | null = null;
    let distancia = RADIO_INTERACCION;
    for (const f of this.fichas.values()) {
      const d = Phaser.Math.Distance.Between(this.lider.x, this.lider.y, f.x, f.y);
      if (d < distancia) {
        distancia = d;
        mejor = f;
      }
    }
    return mejor;
  }

  /** Abajo, entre el joystick y el botón E: arriba tapaba el dinero. */
  private mostrarAviso(cercana: Ficha | null): void {
    const texto = cercana ? `[E] ${cercana.cosa.verbo}: ${cercana.cosa.nombre}` : this.ensenar();
    this.aviso.setVisible(texto !== '');
    if (texto) this.aviso.setText(unaLinea(texto, 290, 10));
  }

  /** En el tren, lo justo para saber andar y hablar: el segundo billete hay que ir a enseñarlo. */
  private ensenar(): string {
    if (this.mapa.id !== 'tren' || this.partida.fase !== 'llegada' || this.partida.marcas.includes('billete-2')) return '';
    if (this.andado > 40) return esTactil() ? 'Acércate al revisor: el botón E habla' : 'Acércate al revisor: la tecla E habla';
    return esTactil() ? 'Arrastra el pulgar por la izquierda para andar' : 'Flechas o WASD para andar';
  }

  // ---------- Hablar, abrir, leer ----------

  private accion(): void {
    if (this.ocupado) return;
    if (this.dialogo) { this.pasarLinea(); return; }
    if (this.menu.abierto) { this.menu.confirmar(); return; }
    const cercana = this.cosaCercana();
    if (!cercana) return;
    this.lider.body.setVelocity(0, 0);
    if (cercana.cosa.pulso) this.pulso.suelta = TARDA_EN_CALMARSE;
    const suceso = interactuar(this.partida, cercana.cosa.id, this.alguienEnElAgua());
    if (suceso) this.contar(suceso);
  }

  private alguienEnElAgua(): boolean {
    return this.sitios.some((s) =>
      this.mapa.filas[Math.floor(s.y / TAM_TILE)]?.[Math.floor(s.x / TAM_TILE)] === 'w');
  }

  /** Guarda lo que ha pasado y lo cuenta; al terminar de leer, lo que venga después. */
  private contar(suceso: Suceso): void {
    if (suceso.partida !== this.partida) this.guardar(suceso.partida);
    const seguir = () => {
      if (suceso.alLeer) this.guardar({ ...suceso.alLeer, segundos: this.partida.segundos });
      if (suceso.despues) this.despues(suceso.despues);
    };
    if (!suceso.lineas.length) {
      // Nada que leer ni que hacer: si se estaba mirando a otro lado, se vuelve.
      if (!suceso.despues) this.volverAlGrupo();
      seguir();
      return;
    }
    this.dialogo = { nombre: suceso.nombre, lineas: suceso.lineas, indice: 0, alCerrar: seguir };
    this.pintarLinea();
    this.mostrarCajaDialogo(true);
    if (suceso.lamina) {
      this.lamina = pintarLamina(this, suceso.lamina).setDepth(PROFUNDIDAD_PANEL);
      this.soloInterfaz([this.lamina]);
      this.colocarCajaDialogo();
    }
    this.aviso.setVisible(false);
  }

  /** En una conversación, cada caja lleva el nombre de quien habla, y sobre su cabeza, la señal. */
  private pintarLinea(): void {
    const { nombre, lineas, indice } = this.dialogo!;
    const linea = lineas[indice];
    const frase = typeof linea === 'string' ? null : linea;
    this.textoNombre.setText(frase ? nombreDe(frase.quien) : nombre);
    this.cifras = frase?.cifras ? { rato: 0 } : null;
    this.colocarCajaDialogo();
    const quien = this.grupo[GRUPO_MAPA.indexOf(frase?.quien ?? '')];
    this.habla.setVisible(Boolean(quien));
    if (quien) this.habla.setPosition(quien.x, quien.y - 30);
  }

  private escribirCifras(delta: number): void {
    if (!this.cifras) return;
    this.cifras.rato += delta;
    this.textoDialogo.setText(this.textoLinea());
    if (cifrasQuietas(this.cifras.rato)) this.cifras = null;
  }

  /** Lo que se lee ahora en la caja, compuesto para esta pantalla; `entera`, cuando se haya escrito del todo. */
  private textoLinea(entera = false): string {
    const linea = this.dialogo?.lineas[this.dialogo.indice] ?? '';
    if (typeof linea === 'string') return linea;
    if (linea.cifras) return cifrasEn(linea.texto, linea.cifras, entera || !this.cifras ? Infinity : this.cifras.rato).texto;
    return linea.corte ? conCorte(linea.texto, linea.corte, this.vista) : linea.texto;
  }

  private pasarLinea(): void {
    // El primer toque lo completa; el siguiente pasa.
    if (this.cifras) { this.escribirCifras(Infinity); return; }
    const d = this.dialogo!;
    d.indice += 1;
    if (d.indice < d.lineas.length) { this.pintarLinea(); return; }
    this.dialogo = null;
    this.habla.setVisible(false);
    this.lamina?.destroy();
    this.lamina = null;
    this.mostrarCajaDialogo(false);
    this.volverAlGrupo();
    d.alCerrar();
  }

  private despues(d: Despues): void {
    this.menus.enGrupo = false;
    switch (d.tipo) {
      case 'viaje': this.cambiarDeSitio(() => this.scene.restart()); break;
      case 'interviene': {
        const suceso = interactuar(this.partida, d.cosa);
        if (suceso) this.contar(suceso);
        break;
      }
      case 'combate': {
        // Si se recarga en plena pelea, se vuelve aquí y no unos pasos atrás.
        this.apuntarSitio();
        const datos: DatosCombate = { encuentro: d.encuentro };
        this.scene.start('combate', datos);
        break;
      }
      case 'expediente': {
        // La hoja del asiento cierra la zona. Sacada de un cajón solo se consulta, y se sigue donde se estaba.
        const cierra = d.zona === this.partida.zona && this.partida.fase === 'cerrada';
        const datos: DatosExpediente = { zona: d.zona, recienLeido: cierra, volver: cierra ? 'arranque' : 'mapa' };
        this.apuntarSitio();
        this.cambiarDeSitio(() => this.scene.start('expediente', datos));
        break;
      }
      case 'pregunta': this.preguntar(d); break;
      case 'paron': this.frenar(d.sigue); break;
      case 'silencio': this.callar(d); break;
      case 'tienda': this.menus.abrirTienda(); break;
      case 'posada': this.menus.abrirPosada(); break;
      case 'apagon': this.pasarTunel(); break;
      case 'agua': this.cambiarNivel(); break;
      case 'cuerda': this.abrirCuerda([]); break;
      case 'umbral': this.abrirUmbral(); break;
      case 'subir': this.abrirSubida(); break;
    }
  }

  private cambiarDeSitio(ir: () => void, [r, g, b] = [11, 14, 20]): void {
    this.ocupado = true;
    this.cameras.main.fadeOut(220, r, g, b);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, ir);
  }

  /** Se va la luz, y al volver el revisor está en otro sitio. */
  private pasarTunel(): void {
    this.ocupado = true;
    this.cameras.main.fadeOut(260, 0, 0, 0);
    this.time.delayedCall(700, () => {
      this.ponerCosas();
      this.refrescarHud();
      this.cameras.main.fadeIn(420, 0, 0, 0);
      this.ocupado = false;
      this.contar({ partida: this.partida, nombre: 'Tren nocturno', lineas: [TREN.tunel] });
    });
  }

  /** Elegir entre lo que ofrece un suceso. Lo que pasa al elegir es otro suceso. */
  private preguntar({ titulo, texto, opciones, telon, sinVuelta }: Extract<Despues, { tipo: 'pregunta' }>): void {
    this.menu.mostrar(titulo, texto, opciones.map((o) => ({
      texto: o.texto, detalle: o.detalle, activo: o.activo ?? true, cancela: o.cancela,
      accion: () => { this.menu.cerrar(); if (o.hacer) this.contar(o.hacer()); },
    })), { telon, inicio: sinVuelta && 'cancelar' });
  }

  /** El tren se para en seco: sacudida, las luces titubean y queda la de aviso. */
  private frenar(sigue: Suceso): void {
    this.ocupado = true;
    for (const t of this.pasando) t.stop();
    this.rarezas.frenazo(
      () => this.guardar({ ...sigue.partida, segundos: this.partida.segundos }),
      () => { this.ocupado = false; this.contar({ ...sigue, partida: this.partida }); },
    );
  }

  /** Nadie habla. La cámara, mientras, mira a donde nadie habla. */
  private callar({ milisegundos, mira, sigue }: Extract<Despues, { tipo: 'silencio' }>): void {
    this.ocupado = true;
    this.siguiendo = false;
    this.cameras.main.pan(centro(mira.tileX), centro(mira.tileY), 900, 'Sine.easeInOut');
    this.time.delayedCall(milisegundos, () => { this.ocupado = false; this.contar(sigue); });
  }

  /** Si la cámara se había ido a mirar otra cosa, vuelve con el grupo. */
  private volverAlGrupo(): void {
    if (this.siguiendo) return;
    this.cameras.main.pan(this.lider.x, this.lider.y, 450, 'Sine.easeInOut');
    this.time.delayedCall(470, () => { this.seguimiento.centrar(this.lider); this.siguiendo = true; });
  }

  private abrirCuerda(pasos: Cuerda[]): void {
    const dar = (gesto: Cuerda) => {
      const r = darCuerda(this.partida, pasos, gesto);
      if (!r.suceso) { this.abrirCuerda(r.pasos); return; }
      this.menu.cerrar();
      this.contar(r.suceso);
    };
    const dibujo = pasos.map((p) => (p === 'adelante' ? '→' : '←')).join(' ');
    this.menu.mostrar('Reloj de pie', dibujo ? `Le habéis dado: ${dibujo}` : ANTESALA.reloj[0], [
      { texto: 'Adelante →', detalle: 'Un paso', activo: true, accion: () => dar('adelante') },
      { texto: '← Atrás', detalle: 'Un paso', activo: true, accion: () => dar('atras') },
      { texto: 'Dejarlo', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ]);
  }

  /** Última parada: qué hay detrás, las dos formas de acabar y por dónde volver. */
  private abrirUmbral(): void {
    this.menu.mostrar('Anomalía 001 · Sin expediente', `${ANTESALA.umbral} ${sesion.soloEnSesion
      ? 'El navegador no deja guardar: solo queda en esta sesión.' : 'La partida está guardada aquí.'}`, [
      { texto: 'Entrar', detalle: 'El Relojero espera', activo: true, accion: () => this.despues({ tipo: 'combate', encuentro: 'relojero' }) },
      {
        texto: 'Volver a la posada', detalle: 'Por el desagüe. La puerta no se mueve', activo: true,
        accion: () => { this.menu.cerrar(); this.contar(volverALaPosada(this.partida)); },
      },
      { texto: 'Aún no', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ]);
  }

  private abrirSubida(): void {
    this.menu.mostrar('¿Subir al tren?', 'No hay tren de vuelta: Brumalta se queda como la habéis dejado.', [
      { texto: 'Subir', detalle: 'Salir de Brumalta', activo: true, accion: () => { this.menu.cerrar(); this.contar(subirAlTren(this.partida)); } },
      { texto: 'Aún no', detalle: 'Dar una vuelta más', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ], { inicio: 'cancelar' });
  }

  // ---------- Controles ----------

  private crearControles(): void {
    const kb = this.input.keyboard!;
    this.teclas = {
      izq: kb.addKey('LEFT'), der: kb.addKey('RIGHT'),
      arr: kb.addKey('UP'), aba: kb.addKey('DOWN'),
      a: kb.addKey('A'), d: kb.addKey('D'), w: kb.addKey('W'), s: kb.addKey('S'),
    };
    kb.on('keydown-F', porPulsacion(() => { void alternarPantallaCompleta(); }));
    kb.on('keydown-G', porPulsacion(() => {
      if (this.menu.abierto && this.menus.enGrupo) this.menu.cerrar();
      else if (this.libre) this.menus.abrirGrupo();
    }));
    const mover: [string[], number][] = [
      [['LEFT', 'A'], -1], [['RIGHT', 'D'], 1], [['UP', 'W'], -2], [['DOWN', 'S'], 2],
    ];
    for (const [nombres, delta] of mover) {
      for (const n of nombres) kb.on(`keydown-${n}`, porPulsacion(() => this.menu.mover(delta)));
    }
    for (const n of ['E', 'SPACE', 'ENTER']) kb.on(`keydown-${n}`, porPulsacion(() => this.accion()));
    for (const n of ['ESC', 'BACKSPACE']) kb.on(`keydown-${n}`, porPulsacion(() => this.menu.cancelar()));

    // Joystick virtual (izquierda) + botón de acción (derecha), táctil.
    const base = this.add.circle(0, 0, 30, 0x0b0e14, 0.45)
      .setStrokeStyle(2, 0x9aa5b5, 0.7).setDepth(PROFUNDIDAD_HUD);
    const pomo = this.add.circle(0, 0, 13, 0xe8e3d3, 0.75)
      .setDepth(PROFUNDIDAD_HUD + 1);
    const boton = this.add.circle(0, 0, 24, 0xc9a86a, 0.8)
      .setStrokeStyle(2, 0xe8e3d3, 0.9).setDepth(PROFUNDIDAD_HUD)
      .setInteractive({ useHandCursor: true });
    const letra = this.add.text(0, 0, 'E', { fontFamily: 'monospace', fontSize: '16px', color: '#0b0e14' })
      .setOrigin(0.5).setDepth(PROFUNDIDAD_HUD + 1);
    const reposo = (v: Vista) => ({ x: v.izq + 52, y: v.aba - 52 });
    this.mandos = [base, pomo, boton, letra];
    for (const o of [base, pomo]) this.anclar(o, (v) => reposo(v).x, (v) => reposo(v).y);
    for (const o of [boton, letra]) this.anclar(o, (v) => v.der - 52, (v) => v.aba - 52);

    // Todos los toques pasan por aquí, también los del botón E: con el
    // diálogo abierto avanza cualquier toque (antes el lado derecho, el
    // del ▼, no respondía) y nunca cuenta dos veces.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, encima: Phaser.GameObjects.GameObject[]) => {
      if (this.menu.abierto || this.ocupado) return;
      if (this.dialogo || encima.includes(boton)) {
        this.accion();
        return;
      }
      // Ya hay un pulgar en el joystick: el segundo dedo no se lo quita.
      if (this.joy.activo) return;
      // El joystick nace donde cae el pulgar: tercio izquierdo, media altura abajo.
      const { x, y } = puntoDiseno(p, this.vista);
      if (x < this.vista.izq + Math.max(150, this.vista.ancho / 3) && y > this.vista.aba - 120) {
        this.joy = { activo: true, dx: 0, dy: 0, id: p.id };
        base.setPosition(x, y);
        pomo.setPosition(x, y);
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.joy.activo || p.id !== this.joy.id) return;
      const { x, y } = puntoDiseno(p, this.vista);
      const dx = x - base.x;
      const dy = y - base.y;
      const d = Math.min(Math.hypot(dx, dy), 26);
      const ang = Math.atan2(dy, dx);
      pomo.setPosition(base.x + Math.cos(ang) * d, base.y + Math.sin(ang) * d);
      this.joy.dx = Math.cos(ang) * (d / 26);
      this.joy.dy = Math.sin(ang) * (d / 26);
      if (d < 5) { this.joy.dx = 0; this.joy.dy = 0; }
    });
    const soltar = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.joy.id) return;
      this.joy.activo = false;
      this.joy.dx = 0;
      this.joy.dy = 0;
      const { x, y } = reposo(this.vista);
      base.setPosition(x, y);
      pomo.setPosition(x, y);
    };
    this.input.on('pointerup', soltar);
    this.input.on('pointerupoutside', soltar);
  }

  // ---------- Caja de diálogo ----------

  private crearCajaDialogo(): void {
    // Objetos directos opacos en capa alta: nada del mapa se pinta encima
    // ni se ve a través (playtest con capturas de Javi, 2026-12-30).
    const fondo = this.add.rectangle(0, 0, 456, 68, 0x0b0e14, 1)
      .setStrokeStyle(2, 0xc9a86a).setDepth(PROFUNDIDAD_PANEL);
    this.textoNombre = this.add.text(0, 0, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#c9a86a',
    }).setDepth(PROFUNDIDAD_PANEL + 1);
    this.textoDialogo = this.add.text(0, 0, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#e8e3d3', lineSpacing: 2,
      wordWrap: { width: 456 - MARGEN_DIALOGO },
    }).setDepth(PROFUNDIDAD_PANEL + 1);
    const seguir = this.add.text(0, 0, '▼', {
      fontFamily: 'monospace', fontSize: '10px', color: '#9aa5b5',
    }).setOrigin(1, 0.5).setDepth(PROFUNDIDAD_PANEL + 1);
    this.cajaObjetos = [fondo, this.textoNombre, this.textoDialogo, seguir];
    this.mostrarCajaDialogo(false);
  }

  private colocarCajaDialogo(): void {
    // Del tamaño de lo que se está leyendo, entero desde el principio aunque se escriba solo.
    const { x, y, ancho, alto } = cajaDialogo(this.vista, lineasDialogo(this.textoLinea(true), this.vista));
    const [fondo, nombre, texto, seguir] = this.cajaObjetos;
    (fondo as Phaser.GameObjects.Rectangle).setPosition(x + ancho / 2, y + alto / 2).setSize(ancho, alto);
    nombre.setPosition(x + 12, y + 6);
    (texto as Phaser.GameObjects.Text).setPosition(x + 12, y + 22).setWordWrapWidth(ancho - MARGEN_DIALOGO).setText(this.textoLinea());
    seguir.setPosition(x + ancho - 16, y + alto - 12);
    this.lamina?.setPosition(240, y - LAMINA.alto / 2 - 10);
  }

  private mostrarCajaDialogo(visible: boolean): void {
    for (const objeto of this.cajaObjetos) objeto.setVisible(visible);
    // Asomaban por encima de la caja, y con ella abierta no hacen falta:
    // sigue cualquier toque.
    for (const mando of this.mandos) mando.setVisible(!visible);
  }

  // ---------- Guardar ----------

  private refrescarHud(): void {
    const niveles = this.partida.grupo.map((p) => p.nivel).join('/');
    const estado = `Nv ${niveles} · ${this.partida.dinero} monedas${sesion.soloEnSesion ? ' · Solo en esta sesión' : ''}`;
    this.hud.setText(`${estado}\n▸ ${objetivo(this.partida)}`);
  }

  /** Lo que ha pasado manda desde ya; y si aún se está en este mapa, se ve. */
  private guardar(partida: Partida): void {
    const enTunel = partida.marcas.includes('billete-1') && !this.partida.marcas.includes('billete-1');
    // Los pasos los cuenta la escena.
    sesion.guardar({ ...partida, encuentros: this.cuenta });
    // Con el primer billete en la mano, ni el revisor se ha ido al fondo ni
    // hay que decir que vuelve a pedirlo: eso, al salir del túnel.
    if (enTunel) return;
    this.refrescarHud();
    if (partida.mapa === this.mapa.id) this.ponerCosas();
  }

  /** Apunta en qué casilla está el grupo, si se puede volver a aparecer en ella, y lo que falta para el próximo encuentro. */
  private apuntarSitio(salta?: Casilla): void {
    const p = this.partida;
    if (p.mapa !== this.mapa.id || this.ocupado) return;
    const { tileX, tileY } = salta ?? { tileX: Math.floor(this.lider.x / TAM_TILE), tileY: Math.floor(this.lider.y / TAM_TILE) };
    const posicion = sePisa(p, tileX, tileY) ? { tileX, tileY } : p.posicion;
    if (!salta && p.posicion.tileX === posicion.tileX && p.posicion.tileY === posicion.tileY) return;
    sesion.guardar({ ...p, posicion, encuentros: this.cuenta });
  }

  private contarTiempo(delta: number): void {
    sesion.sumarTiempo(delta);
    this.reloj.apunte += delta;
    if (this.reloj.apunte < CADA_APUNTE) return;
    this.reloj.apunte = 0;
    this.apuntarSitio();
  }

  // ---------- Agua ----------

  private moverAgua(delta: number): void {
    if (!this.agua?.visible) return;
    this.reloj.agua += delta;
    if (this.reloj.agua < 280) return;
    this.reloj.agua = 0;
    this.reloj.fotograma = (this.reloj.fotograma + 1) % FOTOGRAMAS_AGUA;
    this.agua.setTexture(`agua-${this.mapa.id}-${this.reloj.fotograma}`);
  }

  /** El nivel sube o baja a la vista: la cámara va al canal y vuelve. */
  private cambiarNivel(): void {
    if (!this.agua) return;
    const baja = aguaBaja(this.partida);
    this.ocupado = true;
    const camara = this.cameras.main;
    this.siguiendo = false;
    const canal = { x: (this.mapa.filas[0].length * TAM_TILE) / 2, y: centro(9) };
    camara.pan(canal.x, canal.y, 550, 'Sine.easeInOut');
    this.agua.setVisible(true).setAlpha(baja ? ALFA_AGUA : 0).setY(baja ? 0 : 3);
    for (const p of this.papeles) this.flotarPapel(p, !baja);
    this.tweens.add({
      targets: this.agua, alpha: baja ? 0 : ALFA_AGUA, y: baja ? 3 : 0, delay: 500, duration: 1500, ease: 'Sine.easeInOut',
      onComplete: () => {
        this.agua!.setVisible(!baja);
        this.ponerParedes();
        camara.pan(this.lider.x, this.lider.y, 450, 'Sine.easeInOut');
        this.time.delayedCall(470, () => {
          this.seguimiento.centrar(this.lider);
          this.siguiendo = true;
          this.ocupado = false;
        });
      },
    });
  }

  /** Con agua, a la deriva; sin ella, pegado al fondo. */
  private flotarPapel(papel: Phaser.GameObjects.Image, flota: boolean): void {
    this.tweens.killTweensOf(papel);
    papel.setAlpha(flota ? 1 : 0.75);
    if (!flota) return;
    const n = ruido(papel.x, papel.y);
    this.tweens.add({
      targets: papel, x: papel.x + (n > 0.5 ? 7 : -7), y: papel.y + 3, angle: papel.angle + 25,
      duration: 2600 + n * 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }

  // ---------- Pintar el sitio ----------

  private rotulo(x: number, y: number, texto: string, hora = false): Phaser.GameObjects.Text {
    const rotulo = this.add.text(x, y, texto, hora ? {
      fontFamily: 'monospace', fontSize: '10px', fontStyle: 'bold', color: '#ffd98a',
      backgroundColor: '#0b0e14cc', padding: { x: 2, y: 0 },
    } : {
      fontFamily: 'monospace', fontSize: '8px', color: '#e8e3d3', backgroundColor: '#0b0e14aa', padding: { x: 3, y: 1 },
    }).setOrigin(0.5).setDepth(PROFUNDIDAD_ROTULO);
    // Junto al borde se corre hacia dentro: fuera del mapa no se ve.
    const ancho = MAPAS[this.partida.mapa].filas[0].length * TAM_TILE;
    return rotulo.setX(Phaser.Math.Clamp(x, rotulo.width / 2 + 2, ancho - rotulo.width / 2 - 2));
  }

  /** Pinta una vez en un lienzo y lo guarda para las siguientes visitas. */
  private lienzo(clave: string, ancho: number, alto: number, pintar: (ctx: CanvasRenderingContext2D) => void): string {
    if (!this.textures.exists(clave)) {
      const lienzo = this.textures.createCanvas(clave, ancho, alto)!;
      pintar(lienzo.getContext());
      lienzo.refresh();
    }
    return clave;
  }

  private lamina32(clave: string): HTMLImageElement {
    return this.textures.get(clave).getSourceImage() as HTMLImageElement;
  }

  /** El suelo, en un solo lienzo; encima, casas y objetos ordenados por su base. */
  private pintarPueblo(ancho: number, alto: number): void {
    this.add.image(0, 0, this.lienzo(`suelo-${this.mapa.id}`, ancho, alto, (ctx) =>
      pintarSuelo(ctx, this.lamina32('suelo-piezas'), this.mapa.filas, TAM_TILE))).setOrigin(0).setDepth(-1);
    for (const puesto of this.mapa.decorado) this.pintarPieza(puesto);
  }

  private pintarPieza([dibujo, tileX, tileY]: Puesto): Phaser.GameObjects.Image {
    const { huella, eje, asoma = 0, tira } = DIBUJOS[dibujo];
    const base = (tileY + 1) * TAM_TILE;
    const x = (tileX + huella[0] / 2) * TAM_TILE;
    // Dos píxeles más abajo: lo que ocupa la sombra que ya trae el dibujo.
    if (eje === undefined) return this.add.image(x, base + 2, texturaDe(dibujo)).setOrigin(0.5, 1).setScale(ESCALA_ARTE).setDepth(base - 2);
    if (tira) return this.add.sprite(x - eje, base + asoma, dibujo).setOrigin(0, 1).setDepth(base - 2).play(dibujo);
    const clave = dibujo === 'torre' && !horaTorre(this.partida) ? TORRE_SIN_AGUJAS : dibujo;
    return this.add.image(x - eje, base + asoma, clave).setOrigin(0, 1).setDepth(base - 2);
  }

  /** Una sala de lámina entera. En la de maletas, lo del fondo respira. */
  private pintarLaminaSala(): void {
    const clave = laminaDe(this.mapa.id)!;
    this.add.image(0, 0, clave).setOrigin(0).setDepth(-4);
    if (this.mapa.id === 'cinta') this.pintarCinta();
    if (this.mapa.id !== 'maletas') return;
    const textura = this.textures.get(clave);
    RESPIRAN.forEach(({ x, y, ancho, alto, tarda }, i) => {
      if (!textura.has(`bulto-${i}`)) textura.add(`bulto-${i}`, 0, x, y, ancho, alto);
      const bulto = this.add.image(x + ancho / 2, y + alto, clave, `bulto-${i}`).setOrigin(0.5, 1).setDepth(-3);
      this.tweens.add({ targets: bulto, scaleY: 1 + 2 / alto, duration: tarda / 2, delay: i * 350, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
  }

  /** La pared de la que salen los bultos y la pared en la que se meten. Entre las dos, los que van pasando. */
  private pintarCinta(): void {
    const ancho = LAMINA_SALA.ancho;
    for (const x of [0, ancho - 28]) this.add.image(x, 0, 'muro-cinta').setOrigin(0).setDepth(-2).setFlipX(x > 0);
    const paso = (ancho + 40) / EN_LA_CINTA.length;
    this.bultos = EN_LA_CINTA.map((clave, i) => this.add.image(i * paso - 20, ALTURA_CINTA, clave).setOrigin(0.5, 1).setDepth(-3));
  }

  /** En marcha, pasan sin parar; quieta, los que había se han ido por la pared y quedan los que hay que mirar. */
  private moverCinta(anda: boolean): void {
    if (this.cintaAnda === anda) return;
    this.cintaAnda = anda;
    for (const b of this.bultos) b.setVisible(anda);
  }

  private pasarBultos(delta: number): void {
    if (!this.cintaAnda) return;
    const { ancho } = LAMINA_SALA;
    for (const b of this.bultos) {
      b.x = b.x > ancho + 20 ? b.x - ancho - 40 : b.x + delta * VELOCIDAD_CINTA;
      // Son más anchos que el muro que los tapa: lo que sobresale de la sala no se ve.
      const izq = Math.max(0, b.width / 2 - b.x);
      const der = Math.max(0, b.x + b.width / 2 - ancho);
      b.setCrop(izq, 0, Math.max(0, b.width - izq - der), b.height);
    }
  }

  /** Vagón o sala: suelo y paredes, muebles por filas y, si hay, el agua. */
  private pintarSala(ancho: number, alto: number): void {
    const { id, filas, ambiente } = this.mapa;
    if (ambiente === 'tren') this.pintarFuera(ancho);
    const piezas = (pieza: PiezaInterior) => this.lamina32(claveInterior(pieza));
    const sobre = SOBRE_EL_MAPA[id] ?? 0;
    this.add.image(0, -sobre, this.lienzo(`suelo-${id}`, ancho, alto + sobre, (ctx) => pintarInterior(ctx, piezas, this.mapa)))
      .setOrigin(0).setDepth(-4);
    filas.forEach((_, y) => {
      if (!tieneMuebles(this.mapa, y)) return;
      const clave = this.lienzo(`muebles-${id}-${y}`, ancho, TAM_TILE + ALZADO, (ctx) => pintarMuebles(ctx, piezas, this.mapa, y));
      this.add.image(0, y * TAM_TILE - ALZADO, clave).setOrigin(0).setDepth((y + 1) * TAM_TILE - 6);
    });
    if (!filas.some((f) => f.includes('w'))) return;
    for (let f = 0; f < FOTOGRAMAS_AGUA; f++) {
      this.lienzo(`agua-${id}-${f}`, ancho, alto, (ctx) => pintarAgua(ctx, piezas, this.mapa, f));
    }
    const baja = aguaBaja(this.partida);
    this.agua = this.add.image(0, 0, `agua-${id}-0`).setOrigin(0).setDepth(-3).setAlpha(ALFA_AGUA).setVisible(!baja);
    filas.forEach((fila, y) => [...fila].forEach((l, x) => {
      if (l !== 'w' || ruido(x * 3, y * 7) < 0.82) return;
      const papel = this.add.image(centro(x), centro(y), 'papel').setAngle(ruido(y, x) * 90 - 45).setDepth(-2);
      this.papeles.push(papel);
      this.flotarPapel(papel, !baja);
    }));
  }

  /** Lo que se ve por las ventanillas: noche y, cada tanto, la misma farola. Con el tren parado, quieto. */
  private pintarFuera(ancho: number): void {
    const [y, alto] = [TAM_TILE, TAM_TILE * 2];
    this.add.rectangle(ancho / 2, y, ancho - TAM_TILE * 2, alto, 0x1c2a46).setDepth(-8);
    // Fuera del vagón no se ve nada: solo por las ventanillas.
    for (const x of [TAM_TILE - 60, ancho - TAM_TILE + 60]) this.add.rectangle(x, y, 120, alto + 8, FONDO.tren).setDepth(-5);
    const poste = this.add.rectangle(ancho + 20, y + 4, 2, alto, 0x0b0e14).setDepth(-7);
    const farola = this.add.circle(ancho + 21, y - 6, 4, 0xffd98a).setDepth(-6);
    const parado = trenParado(this.partida);
    this.pasando = [this.tweens.add({ targets: [poste, farola], x: -20, duration: 1500, repeat: -1, repeatDelay: 2400, paused: parado })];
    for (let i = 0; i < 5; i++) {
      const copa = this.add.ellipse(parado ? 50 + i * 90 : ancho + 40 + i * 90, y + 10, 46, 18, 0x0f1628).setDepth(-7);
      this.pasando.push(this.tweens.add({ targets: copa, x: -40, duration: 5200, delay: i * 1040, repeat: -1, paused: parado }));
    }
  }
}

const ALFA_AGUA = 0.88;

/** El de la segunda zona se para a mitad de camino, y ya no arranca hasta que se sale de ella. */
const trenParado = (p: Partida): boolean => p.mapa === 'vagon' && p.fase === 'llegada' && p.marcas.includes('parada');

/** Lo que obliga a volver a pintar una cosa: sitio, dibujo, rótulo y rutina. */
const firma = ({ tileX, tileY, tipo, dibujo, rotulo, muletilla, miradas, alza, golpes, reflejo }: Cosa): string =>
  JSON.stringify([tileX, tileY, tipo, dibujo, rotulo, muletilla, miradas, alza, golpes, reflejo]);
