import Phaser from 'phaser';
import {
  ANOMALIAS, CLAVES, INICIO, MAPA_BRUMALTA, NPCS, POSADA, RADIO_INTERACCION, TAM_TILE,
  TIENDA, TILES_SOLIDOS, VUELTA_DERROTA, esSolido, type Casilla, type Npc,
} from '../datos/brumalta';
import { ENCUENTROS } from '../datos/encuentros';
import { OBJETOS } from '../datos/objetos';
import { nombreDe } from '../datos/personajes';
import type { DatosCombate } from './EscenaCombate';
import { alCambiarTamano, puntoDiseno, vistaDeEscena } from './vistaEscena';
import { porPulsacion } from '../entrada/teclado';
import { Estela, SEPARACION_FILA, colaInicial } from '../mapa/estela';
import {
  PRECIO_POSADA, almacenLocal, borrarPartida, cargarPartida, comprarEquipo, comprarObjeto,
  descansarEnPosada, estadisticasDe, experienciaParaNivel, guardarPartida, ponerPieza, precioPara, regateo,
  registrarClave, type Partida,
} from '../progreso/progreso';
import { RANURAS, piezaPorId, type RanuraEquipo } from '../datos/equipo';
import { fichasPiezas } from '../interfaz/equipo';
import {
  GRUPO_LAYOUT, MENU_PUEBLO, PANEL, PANEL_CONTENIDO_ANCHO, PANEL_CONTENIDO_X, PROFUNDIDAD_HUD,
  PROFUNDIDAD_PANEL, ajustarTexto, cajaDialogo, paginaMenu, posicionCeldaPueblo, textoCeldaPueblo,
  unaLinea,
} from '../interfaz/paneles';
import { fichasArchivo, fichasTecnicas, proximaTecnica } from '../interfaz/archivo';
import { alternarPantallaCompleta, puedePantallaCompleta } from '../interfaz/pantalla';
import { limitesCamara, zoomMapa, type Vista } from '../interfaz/vista';

/**
 * Hito 2 (+ adelanto del 3): Brumalta caminable.
 * Mapa por tiles generado por código, grupo en fila (Fluxor, Pristel,
 * Crawly), colisiones Arcade, cámara que sigue, teclado + joystick
 * táctil, 3 NPCs con diálogo, las claves del Protocolo y las anomalías.
 * Arte placeholder generado por código; sin mazmorra aún.
 */

const VELOCIDAD = 78;
const TILES: Record<string, number> = {
  '.': 0, ',': 1, '#': 2, M: 3, A: 4, E: 5, F: 6, R: 7, '~': 8,
};

interface Interactuable {
  x: number;
  y: number;
  nombre: string;
  lineas: string[];
  /** Id de src/datos/encuentros.ts: hablarle abre ese combate. */
  encuentro?: string;
  vuelta?: Casilla;
  tienda?: boolean;
  posada?: boolean;
  claveId?: string;
}

interface ItemMenuPueblo {
  texto: string;
  detalle?: string;
  activo: boolean;
  /** Solo se lee: no se puede elegir, pero tampoco sale apagada. */
  info?: boolean;
  /** Lo que hace Escape: volver, salir o cerrar. */
  cancela?: boolean;
  accion: () => void;
}

export class EscenaPueblo extends Phaser.Scene {
  private lider!: Phaser.Physics.Arcade.Sprite;
  private seguidores: Phaser.GameObjects.Sprite[] = [];
  private estela!: Estela;
  private teclas!: Record<string, Phaser.Input.Keyboard.Key>;
  private joy = { activo: false, dx: 0, dy: 0, id: -1 };
  private interactuables: Interactuable[] = [];
  private dialogo: { nombre: string; lineas: string[]; indice: number } | null = null;
  private cajaObjetos: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text)[] = [];
  private textoDialogo!: Phaser.GameObjects.Text;
  private textoNombre!: Phaser.GameObjects.Text;
  private aviso!: Phaser.GameObjects.Text;
  private vista!: Vista;
  /** Interfaz aparte del mapa: ni se desplaza ni aumenta con él. */
  private camaraInterfaz!: Phaser.Cameras.Scene2D.Camera;
  /** Lo que va pegado a un borde: se recoloca al cambiar la pantalla. */
  private anclados: { objeto: Phaser.GameObjects.Components.Transform; x: (v: Vista) => number; y: (v: Vista) => number }[] = [];
  private tiempo = 0;
  private spawn = INICIO;
  private partida: Partida = cargarPartida(almacenLocal());
  private menuAbierto = false;
  private objetosMenu: Phaser.GameObjects.GameObject[] = [];
  private itemsMenu: ItemMenuPueblo[] = [];
  private cursorMenu = 0;
  private celdasMenu: {
    fondo: Phaser.GameObjects.Rectangle;
    texto: Phaser.GameObjects.Text;
    detalle: Phaser.GameObjects.Text;
  }[] = [];
  private hud!: Phaser.GameObjects.Text;
  private enPantallaGrupo = false;

  constructor() {
    super('pueblo');
  }

  init(datos?: { tileX?: number; tileY?: number }): void {
    this.spawn = datos?.tileX !== undefined && datos?.tileY !== undefined
      ? { tileX: datos.tileX, tileY: datos.tileY }
      : INICIO;
    this.dialogo = null;
    this.menuAbierto = false;
    this.interactuables = [];
    this.seguidores = [];
    this.anclados = [];
    this.joy = { activo: false, dx: 0, dy: 0, id: -1 };
  }

  create(): void {
    this.partida = cargarPartida(almacenLocal());
    this.generarTexturas();
    const alto = MAPA_BRUMALTA.length;
    const ancho = MAPA_BRUMALTA[0].length;
    const datos = MAPA_BRUMALTA.map((fila) => [...fila].map((c) => TILES[c] ?? 0));
    const mapa = this.make.tilemap({ data: datos, tileWidth: TAM_TILE, tileHeight: TAM_TILE });
    const tileset = mapa.addTilesetImage('tiles', 'tiles', TAM_TILE, TAM_TILE)!;
    const capa = mapa.createLayer(0, tileset, 0, 0)!;
    capa.setCollision([...TILES_SOLIDOS].map((c) => TILES[c]));

    // Rótulos de lugares clave.
    this.rotulo(22 * TAM_TILE, 12.4 * TAM_TILE, 'ARCHIVO MUNICIPAL');
    this.rotulo(7 * TAM_TILE, 23.4 * TAM_TILE, 'ESTACIÓN');
    this.add
      .text(22.5 * TAM_TILE, 8 * TAM_TILE - 14, '6:66', {
        fontFamily: 'monospace', fontSize: '9px', color: '#ffc46b',
      })
      .setOrigin(0.5);

    // Grupo: Fluxor lidera; Pristel y Crawly siguen en fila.
    const ix = this.spawn.tileX * TAM_TILE + 8;
    const iy = this.spawn.tileY * TAM_TILE + 8;
    this.lider = this.physics.add.sprite(ix, iy, 'fluxor');
    this.lider.setSize(10, 8).setOffset(3, 10);
    this.lider.setCollideWorldBounds(true);
    this.physics.add.collider(this.lider, capa);
    this.seguidores = [this.add.sprite(ix, iy, 'pristel'), this.add.sprite(ix, iy, 'crawly')];
    const largoFila = SEPARACION_FILA * this.seguidores.length;
    this.estela = new Estela({ x: ix, y: iy }, largoFila, colaInicial(
      { x: ix, y: iy }, largoFila,
      (x, y) => !esSolido(Math.floor(x / TAM_TILE), Math.floor(y / TAM_TILE)),
    ));

    // NPCs y clave del Protocolo.
    for (const npc of NPCS) this.crearNpc(npc);
    for (const clave of CLAVES) {
      const x = clave.tileX * TAM_TILE + 8;
      const y = clave.tileY * TAM_TILE + 8;
      const nota = this.add.sprite(x, y, 'nota');
      this.tweens.add({ targets: nota, y: y - 3, duration: 600, yoyo: true, repeat: -1 });
      this.interactuables.push({ x, y, nombre: clave.titulo, lineas: clave.texto, claveId: clave.id });
    }

    // Tienda y posada de Brumalta (economía clásica del prototipo).
    this.crearServicio(TIENDA.tileX, TIENDA.tileY, 'npc-tienda', 0xc9a86a, 'TIENDA', {
      nombre: 'Tienda de Brumalta', lineas: [], tienda: true,
    });
    this.crearServicio(POSADA.tileX, POSADA.tileY, 'npc-posada', 0x8a6ea5, 'POSADA', {
      nombre: 'Posada de Brumalta', lineas: [], posada: true,
    });

    // Anomalías visibles: hablarles abre su combate.
    for (const { tileX, tileY, encuentro, rotulo, vuelta } of ANOMALIAS) {
      const x = tileX * TAM_TILE + 8;
      const y = tileY * TAM_TILE + 8;
      const anomalia = this.add.sprite(x, y, 'anomalia').setDepth(y);
      this.tweens.add({ targets: anomalia, y: y - 3, scale: 1.12, duration: 650, yoyo: true, repeat: -1 });
      this.rotulo(x, y - 22, rotulo);
      this.interactuables.push({ x, y, nombre: ENCUENTROS[encuentro].nombre, lineas: [], encuentro, vuelta });
    }

    // Cámara y mundo.
    this.physics.world.setBounds(0, 0, ancho * TAM_TILE, alto * TAM_TILE);
    this.cameras.main.setBackgroundColor('#141a26');
    // Niebla más allá del borde, para pantallas mayores que el pueblo.
    this.add.tileSprite(ancho * TAM_TILE / 2, alto * TAM_TILE / 2, 3 * ancho * TAM_TILE, 5 * alto * TAM_TILE,
      'tiles-niebla').setDepth(-1);

    this.camaraInterfaz = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.camaraInterfaz.ignore(this.children.list);
    const mapaListo = this.children.length;
    this.crearControles();
    this.crearCajaDialogo();
    this.hud = this.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3',
        backgroundColor: '#0b0e14cc', padding: { x: 6, y: 3 } })
      .setDepth(PROFUNDIDAD_HUD);
    this.anclar(this.hud, (v) => v.izq + 8, (v) => v.arr + 8);
    const botonGrupo = this.add.rectangle(0, 0, 76, 26, 0x0b0e14, 0.88)
      .setStrokeStyle(1, 0xc9a86a).setDepth(PROFUNDIDAD_HUD)
      .setInteractive({ useHandCursor: true });
    const rotuloGrupo = this.add.text(0, 0, 'GRUPO', { fontFamily: 'monospace', fontSize: '11px', color: '#c9a86a' })
      .setOrigin(0.5).setDepth(PROFUNDIDAD_HUD + 1);
    for (const o of [botonGrupo, rotuloGrupo]) this.anclar(o, (v) => v.der - 42, (v) => v.arr + 16);
    botonGrupo.on('pointerdown', () => { if (!this.dialogo && !this.menuAbierto) this.abrirEstado(); });
    this.refrescarHud();
    this.aviso = this.add
      .text(240, 0, '', { fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3',
        backgroundColor: '#0b0e14cc', padding: { x: 6, y: 3 } })
      .setOrigin(0.5).setDepth(PROFUNDIDAD_HUD);
    this.anclar(this.aviso, () => 240, (v) => v.aba - 14);
    if (puedePantallaCompleta()) this.crearBotonPantalla();

    this.soloInterfaz(this.children.list.slice(mapaListo));
    this.colocar();
    // Centrada ya de entrada: seguir al líder solo la acerca poco a poco.
    this.cameras.main.centerOn(ix, iy);
    this.cameras.main.startFollow(this.lider, true, 0.12, 0.12);
    alCambiarTamano(this, () => this.colocar());
  }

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
    const mapa = limitesCamara(
      this.vista, zoom, MAPA_BRUMALTA[0].length * TAM_TILE, MAPA_BRUMALTA.length * TAM_TILE,
    );
    this.cameras.main.setSize(ancho, alto).setZoom(zoom).setBounds(mapa.x, mapa.y, mapa.ancho, mapa.alto);
    this.camaraInterfaz.setSize(ancho, alto).setScroll(izq, arr);
    for (const { objeto, x, y } of this.anclados) objeto.setPosition(x(this.vista), y(this.vista));
    this.colocarCajaDialogo();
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
    fondo.on('pointerup', () => { if (!this.dialogo && !this.menuAbierto) void alternarPantallaCompleta(); });
  }

  update(_t: number, delta: number): void {
    this.tiempo += delta;
    if (this.dialogo || this.menuAbierto) {
      this.lider.setVelocity(0, 0);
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
      this.lider.setVelocity((dx / magnitud) * VELOCIDAD, (dy / magnitud) * VELOCIDAD);
      this.lider.setFlipX(dx < -0.1);
      this.lider.setScale(1, 1 + Math.sin(this.tiempo / 90) * 0.05);
    } else {
      this.lider.setVelocity(0, 0);
      this.lider.setScale(1, 1);
    }

    // Seguidores: van por el camino del líder, a distancia fija.
    this.estela.avanzar(this.lider.x, this.lider.y);
    this.seguidores.forEach((s, i) => {
      const p = this.estela.aDistancia((i + 1) * SEPARACION_FILA);
      const moviendose = Math.hypot(p.x - s.x, p.y - s.y) > 0.1;
      s.setPosition(p.x, p.y);
      s.setScale(1, moviendose ? 1 + Math.sin(this.tiempo / 90 + i) * 0.05 : 1);
      s.setDepth(p.y);
    });
    this.lider.setDepth(this.lider.y);

    const cercano = this.interactuableCercano();
    // Abajo, entre el joystick y el botón E: arriba tapaba el dinero.
    this.aviso.setVisible(cercano !== null);
    if (cercano) {
      const verbo = cercano.encuentro ? 'Combatir' : cercano.tienda || cercano.posada ? 'Entrar'
        : cercano.claveId ? 'Leer' : 'Hablar';
      this.aviso.setText(unaLinea(`[E] ${verbo}: ${cercano.nombre}`, 290, 10));
    }
  }

  private interactuableCercano(): Interactuable | null {
    let mejor: Interactuable | null = null;
    let distancia = RADIO_INTERACCION;
    for (const i of this.interactuables) {
      const d = Phaser.Math.Distance.Between(this.lider.x, this.lider.y, i.x, i.y);
      if (d < distancia) {
        distancia = d;
        mejor = i;
      }
    }
    return mejor;
  }

  private accion(): void {
    if (this.dialogo) {
      this.dialogo.indice += 1;
      if (this.dialogo.indice >= this.dialogo.lineas.length) {
        this.dialogo = null;
        this.mostrarCajaDialogo(false);
      } else {
        this.textoDialogo.setText(this.dialogo.lineas[this.dialogo.indice]);
      }
      return;
    }
    if (this.menuAbierto) { this.itemsMenu[this.cursorMenu]?.accion(); return; }
    const cercano = this.interactuableCercano();
    if (cercano?.tienda) { this.abrirTienda(); return; }
    if (cercano?.posada) { this.abrirPosada(); return; }
    if (cercano?.encuentro) {
      this.lider.setVelocity(0, 0);
      const datos: DatosCombate = {
        encuentro: cercano.encuentro, vuelta: cercano.vuelta!, vueltaDerrota: VUELTA_DERROTA,
      };
      this.scene.start('combate', datos);
      return;
    }
    if (cercano) {
      if (cercano.claveId) {
        this.partida = registrarClave(this.partida, cercano.claveId);
        guardarPartida(almacenLocal(), this.partida);
      }
      this.dialogo = { nombre: cercano.nombre, lineas: cercano.lineas, indice: 0 };
      this.textoNombre.setText(cercano.nombre);
      this.textoDialogo.setText(cercano.lineas[0]);
      this.mostrarCajaDialogo(true);
    }
  }

  private crearControles(): void {
    const kb = this.input.keyboard!;
    this.teclas = {
      izq: kb.addKey('LEFT'), der: kb.addKey('RIGHT'),
      arr: kb.addKey('UP'), aba: kb.addKey('DOWN'),
      a: kb.addKey('A'), d: kb.addKey('D'), w: kb.addKey('W'), s: kb.addKey('S'),
    };
    kb.on('keydown-F', porPulsacion(() => { void alternarPantallaCompleta(); }));
    kb.on('keydown-G', porPulsacion(() => {
      if (this.enPantallaGrupo) this.cerrarMenu();
      else if (!this.dialogo && !this.menuAbierto) this.abrirEstado();
    }));
    const mover: [string[], number][] = [
      [['LEFT', 'A'], -1], [['RIGHT', 'D'], 1], [['UP', 'W'], -2], [['DOWN', 'S'], 2],
    ];
    for (const [nombres, delta] of mover) {
      for (const n of nombres) kb.on(`keydown-${n}`, porPulsacion(() => this.moverMenu(delta)));
    }
    for (const n of ['E', 'SPACE', 'ENTER']) kb.on(`keydown-${n}`, porPulsacion(() => this.accion()));
    for (const n of ['ESC', 'BACKSPACE']) kb.on(`keydown-${n}`, porPulsacion(() => this.cancelarMenu()));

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
    for (const o of [base, pomo]) this.anclar(o, (v) => reposo(v).x, (v) => reposo(v).y);
    for (const o of [boton, letra]) this.anclar(o, (v) => v.der - 52, (v) => v.aba - 52);

    // Todos los toques pasan por aquí, también los del botón E: con el
    // diálogo abierto avanza cualquier toque (antes el lado derecho, el
    // del ▼, no respondía) y nunca cuenta dos veces.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, encima: Phaser.GameObjects.GameObject[]) => {
      if (this.menuAbierto) return;
      if (this.dialogo || encima.includes(boton)) {
        this.accion();
        return;
      }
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

  private crearCajaDialogo(): void {
    // Objetos directos opacos en capa alta: nada del pueblo se pinta encima
    // ni se ve a través (playtest con capturas de Javi, 2026-12-30).
    const fondo = this.add.rectangle(0, 0, 456, 68, 0x0b0e14, 1)
      .setStrokeStyle(2, 0xc9a86a).setDepth(PROFUNDIDAD_PANEL);
    this.textoNombre = this.add.text(0, 0, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#c9a86a',
    }).setDepth(PROFUNDIDAD_PANEL + 1);
    this.textoDialogo = this.add.text(0, 0, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#e8e3d3', lineSpacing: 2,
      wordWrap: { width: 400 },
    }).setDepth(PROFUNDIDAD_PANEL + 1);
    const seguir = this.add.text(0, 0, '▼', {
      fontFamily: 'monospace', fontSize: '10px', color: '#9aa5b5',
    }).setOrigin(1, 0.5).setDepth(PROFUNDIDAD_PANEL + 1);
    this.cajaObjetos = [fondo, this.textoNombre, this.textoDialogo, seguir];
    this.mostrarCajaDialogo(false);
  }

  private colocarCajaDialogo(): void {
    const { x, y, ancho, alto } = cajaDialogo(this.vista);
    const [fondo, nombre, texto, seguir] = this.cajaObjetos;
    (fondo as Phaser.GameObjects.Rectangle).setPosition(x + ancho / 2, y + alto / 2).setSize(ancho, alto);
    nombre.setPosition(x + 12, y + 6);
    (texto as Phaser.GameObjects.Text).setPosition(x + 12, y + 22).setWordWrapWidth(ancho - 56);
    seguir.setPosition(x + ancho - 16, y + alto - 12);
  }

  private mostrarCajaDialogo(visible: boolean): void {
    for (const objeto of this.cajaObjetos) {
      objeto.setVisible(visible);
    }
  }

  // ---------- Tienda, posada y estado (progresión clásica) ----------

  private refrescarHud(): void {
    const niveles = this.partida.grupo.map((p) => p.nivel).join('/');
    this.hud?.setText(`Nv ${niveles} · ${this.partida.dinero} monedas`);
  }

  private guardar(): void {
    guardarPartida(almacenLocal(), this.partida);
    this.refrescarHud();
  }

  private crearServicio(
    tileX: number, tileY: number, clave: string, color: number, rotulo: string,
    datos: Omit<Interactuable, 'x' | 'y'>,
  ): void {
    const x = tileX * TAM_TILE + 8;
    const y = tileY * TAM_TILE + 8;
    if (!this.textures.exists(clave)) this.generarPersonaje(clave, color, 0x2a2f3a);
    const sprite = this.add.sprite(x, y, clave).setDepth(y);
    this.tweens.add({ targets: sprite, y: y - 1.5, duration: 900, yoyo: true, repeat: -1 });
    this.rotulo(x, y - 18, rotulo);
    this.interactuables.push({ x, y, ...datos });
  }

  /**
   * Panel de menú opaco con objetos directos (sin Container: con cámara en
   * movimiento la zona táctil de botones dentro de un contenedor se
   * desalinea y el dedo no acierta, como le pasó a Javi con «Cerrar»).
   * Capa PROFUNDIDAD_PANEL: ningún sprite del pueblo se pinta encima.
   * Tocar fuera del panel cierra el menú; los botones confirman al soltar.
   */
  private mostrarMenu(titulo: string, subtitulo: string, todos: ItemMenuPueblo[], pagina = 0): void {
    this.cerrarMenu();
    const { visibles, paginas } = paginaMenu(todos, pagina);
    const items = paginas === 1 ? visibles : [
      ...visibles,
      {
        texto: 'Más →', detalle: `Página ${pagina + 1} de ${paginas}`, activo: true,
        accion: () => this.mostrarMenu(titulo, subtitulo, todos, (pagina + 1) % paginas),
      },
      todos[todos.length - 1],
    ];
    this.menuAbierto = true;
    this.enPantallaGrupo = false;
    this.itemsMenu = items;
    this.cursorMenu = Math.max(0, items.findIndex((i) => i.activo));
    const D = PROFUNDIDAD_PANEL;
    const hijos: Phaser.GameObjects.GameObject[] = [];
    // Bloqueador a pantalla completa: traga toques para que no lleguen al
    // joystick/botón E de debajo, y cierra si el toque cae fuera del panel.
    const bloqueador = this.add.rectangle(240, 135, 3000, 3000, 0x000000, 0.55)
      .setDepth(D).setInteractive();
    bloqueador.on('pointerup', (p: Phaser.Input.Pointer) => {
      const { x, y } = puntoDiseno(p, this.vista);
      const fuera = x < PANEL.x || x > PANEL.x + PANEL.ancho || y < PANEL.y || y > PANEL.y + PANEL.alto;
      if (fuera) this.cerrarMenu();
    });
    hijos.push(bloqueador);
    hijos.push(this.add.rectangle(
      PANEL.x + PANEL.ancho / 2, PANEL.y + PANEL.alto / 2, PANEL.ancho, PANEL.alto, 0x0b0e14, 1,
    ).setStrokeStyle(2, 0xc9a86a).setDepth(D + 1));
    hijos.push(this.add.text(PANEL_CONTENIDO_X, PANEL.y + 12,
      unaLinea(titulo, PANEL_CONTENIDO_ANCHO, 14), {
        fontFamily: 'monospace', fontSize: '14px', color: '#c9a86a',
      }).setDepth(D + 2));
    hijos.push(this.add.text(PANEL_CONTENIDO_X, PANEL.y + 34,
      ajustarTexto(subtitulo, PANEL_CONTENIDO_ANCHO, 10, 2), {
        fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3', lineSpacing: 3,
      }).setDepth(D + 2));
    this.celdasMenu = items.map((item, i) => {
      const { x, y } = posicionCeldaPueblo(i);
      const fondo = this.add.rectangle(
        x + MENU_PUEBLO.celdaAncho / 2, y + MENU_PUEBLO.celdaAlto / 2,
        MENU_PUEBLO.celdaAncho, MENU_PUEBLO.celdaAlto, 0x1a2130, 1,
      ).setStrokeStyle(1, 0x4a5468).setDepth(D + 2)
        .setInteractive({ useHandCursor: item.activo });
      const texto = this.add.text(x + MENU_PUEBLO.margenTexto, y + 5, '', {
        fontFamily: 'monospace', fontSize: `${MENU_PUEBLO.tituloFuente}px`, color: '#e8e3d3',
      }).setDepth(D + 3);
      const detalle = this.add.text(x + MENU_PUEBLO.margenTexto, y + 20, '', {
        fontFamily: 'monospace', fontSize: `${MENU_PUEBLO.detalleFuente}px`, color: '#9aa5b5',
      }).setDepth(D + 3);
      let tocada = false;
      fondo.on('pointerdown', () => {
        if (!item.activo) return;
        tocada = true;
        this.cursorMenu = i;
        this.pintarMenu(true);
      });
      fondo.on('pointerout', () => { tocada = false; this.pintarMenu(); });
      fondo.on('pointerup', () => {
        if (tocada && item.activo) item.accion();
        tocada = false;
      });
      hijos.push(fondo, texto, detalle);
      return { fondo, texto, detalle };
    });
    this.objetosMenu = hijos;
    this.soloInterfaz(hijos);
    this.pintarMenu();
  }

  private pintarMenu(presionada = false): void {
    this.celdasMenu.forEach((celda, i) => {
      const item = this.itemsMenu[i];
      if (!item) return;
      const elegida = i === this.cursorMenu && item.activo;
      const textos = textoCeldaPueblo(item.texto, item.detalle);
      celda.texto.setText(textos.titulo);
      celda.detalle.setText(textos.detalle);
      // Sin detalle, el título se centra en la celda.
      const { y } = posicionCeldaPueblo(i);
      celda.texto.setY(textos.detalle ? y + 5 : y + MENU_PUEBLO.celdaAlto / 2 - 6);
      celda.texto.setColor(elegida ? '#14100c' : item.activo || item.info ? '#e8e3d3' : '#5a6274');
      celda.detalle.setColor(elegida ? '#3a2f1a' : item.activo || item.info ? '#9aa5b5' : '#5a6274');
      celda.fondo.setFillStyle(elegida ? (presionada ? 0xffc46b : 0xc9a86a) : 0x1a2130, 1);
      celda.fondo.setStrokeStyle(elegida ? 2 : 1, elegida ? 0xffc46b : 0x4a5468);
    });
  }

  private moverMenu(delta: number): void {
    if (!this.menuAbierto || !this.itemsMenu.length) return;
    for (let n = 0; n < this.itemsMenu.length; n++) {
      this.cursorMenu = (this.cursorMenu + delta + this.itemsMenu.length) % this.itemsMenu.length;
      if (this.itemsMenu[this.cursorMenu].activo) break;
    }
    if (this.enPantallaGrupo) this.pintarBotonesGrupo();
    else this.pintarMenu();
  }

  private cancelarMenu(): void {
    if (this.menuAbierto) this.itemsMenu.find((i) => i.cancela)?.accion();
  }

  private cerrarMenu(): void {
    for (const objeto of this.objetosMenu) objeto.destroy();
    this.objetosMenu = [];
    this.menuAbierto = false;
    this.enPantallaGrupo = false;
    this.itemsMenu = [];
    this.celdasMenu = [];
  }

  private abrirTienda(): void {
    const descuento = Math.round(regateo(this.partida) * 100);
    const mensaje = '«Todo con sello y factura, agentes.»'
      + (descuento ? ` Vuestro carisma rebaja un ${descuento} % los precios.` : '');
    const items: ItemMenuPueblo[] = [
      { texto: 'Objetos', detalle: 'Pociones y tónicos', activo: true, accion: () => this.tiendaObjetos() },
      ...this.partida.grupo.map((p) => ({
        texto: `Equipo: ${nombreDe(p.id)}`,
        detalle: 'Arma, protección y sello',
        activo: true,
        accion: () => this.abrirRanuras(p.id, true),
      })),
      { texto: 'Salir', activo: true, cancela: true, accion: () => this.cerrarMenu() },
    ];
    this.mostrarMenu(`Tienda de Brumalta · ${this.partida.dinero} monedas`, mensaje, items);
  }

  private tiendaObjetos(mensaje = ''): void {
    const items: ItemMenuPueblo[] = OBJETOS.map((articulo) => {
      const cantidad = this.partida.inventario.find((o) => o.id === articulo.id)?.cantidad ?? 0;
      const precio = precioPara(this.partida, articulo.precio);
      return {
        texto: `${articulo.nombre} · ${precio}`,
        detalle: `Tenéis ${cantidad}. ${articulo.descripcion}`,
        activo: this.partida.dinero >= precio,
        accion: () => {
          const r = comprarObjeto(this.partida, articulo.id);
          this.partida = r.partida;
          this.guardar();
          this.tiendaObjetos(r.mensaje);
        },
      };
    });
    items.push({ texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirTienda() });
    this.mostrarMenu(`Objetos · ${this.partida.dinero} monedas`, mensaje || 'Consumibles para el archivo inundado.', items);
  }

  /** Arma, protección o sello de un agente. En la tienda además se compra. */
  private abrirRanuras(personajeId: string, enTienda: boolean): void {
    const personaje = this.partida.grupo.find((p) => p.id === personajeId)!;
    const items: ItemMenuPueblo[] = (Object.keys(RANURAS) as RanuraEquipo[]).map((ranura) => ({
      texto: RANURAS[ranura],
      detalle: piezaPorId(personaje.equipo[ranura])?.nombre,
      activo: true,
      accion: () => this.elegirPieza(personajeId, ranura, enTienda),
    }));
    if (!enTienda) {
      items.push({ texto: 'Técnicas', detalle: proximaTecnica(personaje), activo: true, accion: () => this.abrirTecnicas(personajeId) });
    }
    items.push({
      texto: '← Volver', activo: true, cancela: true,
      accion: () => (enTienda ? this.abrirTienda() : this.abrirAgentes()),
    });
    this.mostrarMenu(enTienda ? `Equipo de ${nombreDe(personajeId)} · ${this.partida.dinero} monedas` : nombreDe(personajeId),
      enTienda ? '¿Qué le cambiamos?' : 'Su equipo y lo que sabe hacer. Cambiar de pieza es gratis.', items);
  }

  private elegirPieza(personajeId: string, ranura: RanuraEquipo, enTienda: boolean, mensaje = ''): void {
    const items: ItemMenuPueblo[] = fichasPiezas(this.partida, personajeId, ranura, enTienda).map((f) => ({
      texto: f.texto,
      detalle: f.detalle,
      activo: f.gesto !== null,
      info: f.detalle.startsWith('Puesta'),
      accion: () => {
        const r = f.gesto === 'comprar' ? comprarEquipo(this.partida, f.id) : ponerPieza(this.partida, f.id);
        this.partida = r.partida;
        this.guardar();
        this.elegirPieza(personajeId, ranura, enTienda, r.mensaje);
      },
    }));
    items.push({ texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirRanuras(personajeId, enTienda) });
    this.mostrarMenu(`${RANURAS[ranura]} de ${nombreDe(personajeId)}${enTienda ? ` · ${this.partida.dinero} monedas` : ''}`,
      mensaje || (enTienda ? 'Se pone al comprarla. Las demás se guardan: se cambian cuando queráis.'
        : 'Una de cada. Ninguna es la mejor para todo.'), items);
  }

  private abrirPosada(mensaje = '«La misma noche de siempre, agentes. Pero descansar, descansáis.» Restaura PV, PM y cordura.'): void {
    const estado = this.partida.grupo.map((p) => {
      const s = estadisticasDe(p);
      return `${nombreDe(p.id)} ${p.pv}/${s.pvMax}`;
    }).join(' · ');
    this.mostrarMenu(`Posada · ${this.partida.dinero} monedas`, mensaje, [
      {
        texto: `Dormir · ${PRECIO_POSADA}`,
        detalle: `PV: ${estado}`,
        activo: this.partida.dinero >= PRECIO_POSADA,
        accion: () => {
          const r = descansarEnPosada(this.partida);
          this.partida = r.partida;
          this.guardar();
          this.abrirPosada(r.mensaje);
        },
      },
      { texto: 'Salir', activo: true, cancela: true, accion: () => this.cerrarMenu() },
    ]);
  }

  private abrirEstado(): void {
    this.cerrarMenu();
    this.menuAbierto = true;
    this.enPantallaGrupo = true;
    const D = PROFUNDIDAD_PANEL;
    const hijos: Phaser.GameObjects.GameObject[] = [];
    const bloqueador = this.add.rectangle(240, 135, 3000, 3000, 0x000000, 0.55)
      .setDepth(D).setInteractive();
    bloqueador.on('pointerup', (p: Phaser.Input.Pointer) => {
      const { x, y } = puntoDiseno(p, this.vista);
      const fuera = x < PANEL.x || x > PANEL.x + PANEL.ancho || y < PANEL.y || y > PANEL.y + PANEL.alto;
      if (fuera) this.cerrarMenu();
    });
    hijos.push(bloqueador);
    hijos.push(this.add.rectangle(
      PANEL.x + PANEL.ancho / 2, PANEL.y + PANEL.alto / 2, PANEL.ancho, PANEL.alto, 0x0b0e14, 1,
    ).setStrokeStyle(2, 0xc9a86a).setDepth(D + 1));
    hijos.push(this.add.text(PANEL_CONTENIDO_X, GRUPO_LAYOUT.tituloY, 'Grupo · Expediente 0', {
      fontFamily: 'monospace', fontSize: '14px', color: '#c9a86a',
    }).setDepth(D + 2));

    // Tres bloques compactos de 3 líneas; los botones van en su zona al
    // final y no tapan a nadie (antes tapaban a Crawly).
    this.partida.grupo.forEach((p, indice) => {
      const s = estadisticasDe(p);
      const falta = experienciaParaNivel(p.nivel + 1) - p.experiencia;
      const equipo = (Object.keys(RANURAS) as RanuraEquipo[])
        .map((r) => piezaPorId(p.equipo[r])?.nombre ?? '—').join(' · ');
      const y = GRUPO_LAYOUT.bloqueY + indice * GRUPO_LAYOUT.bloqueAlto;
      const linea1 = `${nombreDe(p.id)}  Nv ${p.nivel}  EXP ${p.experiencia} (faltan ${falta})`
        + `   PV ${p.pv}/${s.pvMax}  PM ${p.pm}/${s.pmMax}  COR ${p.cordura}/${s.corduraMax}`;
      hijos.push(this.add.text(PANEL_CONTENIDO_X, y,
        unaLinea(linea1, PANEL_CONTENIDO_ANCHO, 10), {
          fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3',
        }).setDepth(D + 2));
      hijos.push(this.add.text(PANEL_CONTENIDO_X, y + GRUPO_LAYOUT.bloqueLinea2,
        `FUE ${s.fuerza}  DEF ${s.defensa}  AGI ${s.agilidad}  INT ${s.inteligencia}  CAR ${s.carisma}`, {
          fontFamily: 'monospace', fontSize: '10px', color: '#9aa5b5',
        }).setDepth(D + 2));
      hijos.push(this.add.text(PANEL_CONTENIDO_X, y + GRUPO_LAYOUT.bloqueLinea3,
        unaLinea(equipo, PANEL_CONTENIDO_ANCHO, 9), {
          fontFamily: 'monospace', fontSize: '9px', color: '#c9a86a',
        }).setDepth(D + 2));
    });

    const inventario = this.partida.inventario.map((o) => `${o.nombre} ×${o.cantidad}`).join(' · ');
    const pie = ajustarTexto(
      `${this.partida.dinero} monedas · ${inventario} · Combates ganados: ${this.partida.combatesGanados}`,
      PANEL_CONTENIDO_ANCHO, 10, 2,
    );
    hijos.push(this.add.text(PANEL_CONTENIDO_X, GRUPO_LAYOUT.pieY, pie, {
      fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3', lineSpacing: 3,
    }).setDepth(D + 2));
    hijos.push(this.add.text(PANEL_CONTENIDO_X, GRUPO_LAYOUT.guardadaY,
      'Partida guardada automáticamente en este dispositivo.', {
        fontFamily: 'monospace', fontSize: '9px', color: '#9aa5b5',
      }).setDepth(D + 2));

    this.itemsMenu = [
      { texto: 'Cerrar', activo: true, cancela: true, accion: () => this.cerrarMenu() },
      { texto: 'Agentes', detalle: 'Equipo, técnicas', activo: true, accion: () => this.abrirAgentes() },
      { texto: 'Archivo', detalle: 'Expedientes', activo: true, accion: () => this.abrirArchivo() },
      { texto: 'Borrar', detalle: 'Empezar de cero', activo: true, accion: () => this.confirmarBorrar() },
    ];
    this.cursorMenu = 0;
    this.celdasMenu = this.itemsMenu.map((item, i) => {
      const x = PANEL_CONTENIDO_X + i * (GRUPO_LAYOUT.botonAncho + GRUPO_LAYOUT.botonSeparacion);
      const fondo = this.add.rectangle(
        x + GRUPO_LAYOUT.botonAncho / 2, GRUPO_LAYOUT.botonesY,
        GRUPO_LAYOUT.botonAncho, GRUPO_LAYOUT.botonAlto, 0x1a2130, 1,
      ).setStrokeStyle(1, 0x4a5468).setDepth(D + 2)
        .setInteractive({ useHandCursor: true });
      const texto = this.add.text(x + 8, GRUPO_LAYOUT.botonesY - 14, '', {
        fontFamily: 'monospace', fontSize: '11px', color: '#e8e3d3',
      }).setDepth(D + 3);
      const detalle = this.add.text(x + 8, GRUPO_LAYOUT.botonesY + 2, '', {
        fontFamily: 'monospace', fontSize: '9px', color: '#9aa5b5',
      }).setDepth(D + 3);
      let tocada = false;
      fondo.on('pointerdown', () => { tocada = true; this.cursorMenu = i; this.pintarBotonesGrupo(true); });
      fondo.on('pointerout', () => { tocada = false; this.pintarBotonesGrupo(); });
      fondo.on('pointerup', () => { if (tocada) item.accion(); tocada = false; });
      hijos.push(fondo, texto, detalle);
      return { fondo, texto, detalle };
    });
    this.objetosMenu = hijos;
    this.soloInterfaz(hijos);
    this.pintarBotonesGrupo();
  }

  private pintarBotonesGrupo(presionada = false): void {
    this.celdasMenu.forEach((celda, i) => {
      const item = this.itemsMenu[i];
      if (!item) return;
      const elegida = i === this.cursorMenu;
      celda.texto.setText(item.texto);
      celda.detalle.setText(item.detalle ?? '');
      celda.texto.setY(item.detalle ? GRUPO_LAYOUT.botonesY - 14 : GRUPO_LAYOUT.botonesY - 6);
      celda.texto.setColor(elegida ? '#14100c' : '#e8e3d3');
      celda.detalle.setColor(elegida ? '#3a2f1a' : '#9aa5b5');
      celda.fondo.setFillStyle(elegida ? (presionada ? 0xffc46b : 0xc9a86a) : 0x1a2130, 1);
      celda.fondo.setStrokeStyle(elegida ? 2 : 1, elegida ? 0xffc46b : 0x4a5468);
    });
  }

  private abrirAgentes(): void {
    this.mostrarMenu('Agentes', 'Equipo de cada cual, qué sabe hacer y qué aprenderá.', [
      ...this.partida.grupo.map((p) => ({
        texto: nombreDe(p.id), detalle: proximaTecnica(p), activo: true, accion: () => this.abrirRanuras(p.id, false),
      })),
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirEstado() },
    ]);
  }

  private abrirTecnicas(personajeId: string): void {
    this.mostrarMenu(`Técnicas de ${nombreDe(personajeId)}`, 'Se aprenden al subir de nivel y con los expedientes.', [
      ...fichasTecnicas(this.partida, personajeId)
        .map((f) => ({ ...f, activo: false, info: !f.pendiente, accion: () => {} })),
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirRanuras(personajeId, false) },
    ]);
  }

  /** Lo aprendido: expedientes, poderes que faltan y reglas conocidas. */
  private abrirArchivo(): void {
    this.mostrarMenu('Archivo · Expedientes y Protocolos',
      'Contener una anomalía deja su expediente, y con varios se aprende un poder.', [
        ...fichasArchivo(this.partida).map((f) => ({ ...f, activo: false, info: true, accion: () => {} })),
        { texto: 'Volver', activo: true, cancela: true, accion: () => this.abrirEstado() },
      ]);
  }

  private confirmarBorrar(): void {
    this.mostrarMenu('¿Borrar la partida?', 'Se pierden niveles, equipo, dinero y expedientes. No hay expediente de respaldo.', [
      {
        texto: 'Sí, empezar de cero', activo: true,
        accion: () => {
          this.partida = borrarPartida(almacenLocal());
          this.guardar();
          this.cerrarMenu();
          this.scene.restart();
        },
      },
      { texto: 'No, conservar', activo: true, cancela: true, accion: () => this.abrirEstado() },
    ]);
  }

  private crearNpc(npc: Npc): void {
    const x = npc.tileX * TAM_TILE + 8;
    const y = npc.tileY * TAM_TILE + 8;
    const clave = `npc-${npc.id}`;
    if (!this.textures.exists(clave)) this.generarPersonaje(clave, npc.color, 0x2a2f3a);
    const sprite = this.add.sprite(x, y, clave).setDepth(y);
    this.tweens.add({ targets: sprite, y: y - 1.5, duration: 900, yoyo: true, repeat: -1 });
    this.interactuables.push({ x, y, nombre: npc.nombre, lineas: npc.dialogo });
  }

  private rotulo(x: number, y: number, texto: string): void {
    this.add.text(x, y, texto, {
      fontFamily: 'monospace', fontSize: '8px', color: '#e8e3d3',
      backgroundColor: '#0b0e14aa', padding: { x: 3, y: 1 },
    }).setOrigin(0.5).setDepth(5);
  }

  /** Texturas placeholder generadas por código, sin assets externos. */
  private generarTexturas(): void {
    if (this.textures.exists('tiles')) return;
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    const tile = (indice: number, pintar: (x: number) => void) => pintar(indice * TAM_TILE);
    // 0 hierba
    tile(0, (x) => { g.fillStyle(0x27351f); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0x31452a); g.fillRect(x + 3, 4, 2, 3); g.fillRect(x + 10, 10, 2, 3); });
    // 1 calle/plaza
    tile(1, (x) => { g.fillStyle(0x4a4238); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0x574c40); g.fillRect(x, 0, 7, 7); g.fillRect(x + 8, 8, 7, 7); });
    // 2 tejado
    tile(2, (x) => { g.fillStyle(0x5a2e2e); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0x6e3a34); g.fillRect(x, 3, 16, 2); g.fillRect(x, 9, 16, 2); });
    // 3 muro con ventana
    tile(3, (x) => { g.fillStyle(0x8a7a63); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0xffc46b); g.fillRect(x + 5, 5, 6, 6);
      g.fillStyle(0x6e604e); g.fillRect(x, 14, 16, 2); });
    // 4 archivo municipal
    tile(4, (x) => { g.fillStyle(0x3a3f52); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0xc9a86a); g.fillRect(x + 2, 2, 12, 2);
      g.fillStyle(0x232838); g.fillRect(x + 6, 7, 4, 9); });
    // 5 estación
    tile(5, (x) => { g.fillStyle(0x3d3630); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0x2a2521); g.fillRect(x, 6, 16, 3);
      g.fillStyle(0x9aa5b5); g.fillRect(x, 5, 16, 1); g.fillRect(x, 10, 16, 1); });
    // 6 farola de gas
    tile(6, (x) => { g.fillStyle(0x27351f); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0xffc46b, 0.25); g.fillCircle(x + 8, 5, 7);
      g.fillStyle(0x1c1f26); g.fillRect(x + 7, 5, 2, 11);
      g.fillStyle(0xffc46b); g.fillCircle(x + 8, 4, 3); });
    // 7 reloj de la plaza
    tile(7, (x) => { g.fillStyle(0x4a4238); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0x232838); g.fillRect(x + 6, 4, 4, 12);
      g.fillStyle(0xe8e3d3); g.fillCircle(x + 8, 5, 5);
      g.fillStyle(0x0b0e14); g.fillRect(x + 7, 2, 2, 4); });
    // 8 borde: niebla
    tile(8, (x) => { g.fillStyle(0x141a26); g.fillRect(x, 0, 16, 16);
      g.fillStyle(0x1e2739); g.fillRect(x + 2, 6, 12, 3); g.fillRect(x + 5, 11, 9, 3); });
    g.generateTexture('tiles', 9 * TAM_TILE, TAM_TILE);
    g.destroy();

    // La misma niebla suelta, para rellenar más allá del mapa.
    const b = this.make.graphics({ x: 0, y: 0 }, false);
    b.fillStyle(0x141a26); b.fillRect(0, 0, 16, 16);
    b.fillStyle(0x1e2739); b.fillRect(2, 6, 12, 3); b.fillRect(5, 11, 9, 3);
    b.generateTexture('tiles-niebla', TAM_TILE, TAM_TILE);
    b.destroy();

    this.generarPersonaje('fluxor', 0x3f6ea5, 0x1c2733);
    this.generarPersonaje('pristel', 0xb5d3c8, 0x5a4a6e);
    this.generarPersonaje('crawly', 0x2e2438, 0x120e18);

    const n = this.make.graphics({ x: 0, y: 0 }, false);
    n.fillStyle(0xe8e3d3); n.fillRect(2, 1, 10, 13);
    n.fillStyle(0xc9a86a); n.fillRect(4, 4, 6, 1); n.fillRect(4, 7, 6, 1); n.fillRect(4, 10, 4, 1);
    n.generateTexture('nota', 14, 15);
    n.destroy();

    const a = this.make.graphics({ x: 0, y: 0 }, false);
    a.fillStyle(0x000000, 0.3); a.fillEllipse(9, 17, 14, 4);
    a.fillStyle(0x6e3a72, 0.95); a.fillEllipse(9, 9, 15, 17);
    a.fillStyle(0xffc46b); a.fillCircle(6, 7, 2); a.fillCircle(12, 7, 2);
    a.fillStyle(0x120e18); a.fillEllipse(9, 13, 6, 4);
    a.generateTexture('anomalia', 18, 19);
    a.destroy();
  }

  private generarPersonaje(clave: string, ropa: number, pelo: number): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x000000, 0.3); g.fillEllipse(8, 17, 12, 4);
    g.fillStyle(ropa); g.fillRect(3, 8, 10, 8);
    g.fillStyle(0xe0b48f); g.fillRect(4, 2, 8, 7);
    g.fillStyle(pelo); g.fillRect(4, 1, 8, 3);
    g.fillStyle(0x14100c); g.fillRect(5, 6, 2, 2); g.fillRect(9, 6, 2, 2);
    g.generateTexture(clave, 16, 19);
    g.destroy();
  }
}
