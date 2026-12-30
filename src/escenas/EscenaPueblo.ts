import Phaser from 'phaser';
import {
  ANOMALIAS, CLAVES, INICIO, MAPA_BRUMALTA, NPCS, POSADA, RADIO_INTERACCION, TAM_TILE,
  TIENDA, VUELTA_DERROTA, esSolido, type Casilla, type Npc,
} from '../datos/brumalta';
import { DECORADO, DIBUJOS } from '../datos/decorado';
import { ESCALA_ARTE, animar, vestir } from '../arte/cargar';
import { COLOR_FONDO, PROFUNDIDAD_ROTULO, pintarNoche, ponerLuz } from '../arte/noche';
import { claveTira } from '../arte/reparto';
import { pintarSuelo } from '../arte/suelo';
import { direccionDe, type Direccion } from '../mapa/direccion';
import { ENCUENTROS } from '../datos/encuentros';
import { OBJETOS } from '../datos/objetos';
import { nombreDe } from '../datos/personajes';
import type { DatosCombate } from './EscenaCombate';
import { alCambiarTamano, puntoDiseno, vistaDeEscena } from './vistaEscena';
import { porPulsacion } from '../entrada/teclado';
import { Estela, SEPARACION_FILA, colaInicial } from '../mapa/estela';
import {
  PRECIO_POSADA, comprarEquipo, comprarObjeto, descansarEnPosada, estadisticasDe, experienciaParaNivel,
  ponerPieza, precioPara, regateo,
  registrarClave, type Partida,
} from '../progreso/progreso';
import { TEXTO_BORRAR, sesion } from '../progreso/guardado';
import { MenuPanel, type ItemPanel } from './menu';
import { RANURAS, piezaPorId, type RanuraEquipo } from '../datos/equipo';
import { fichasPiezas } from '../interfaz/equipo';
import {
  GRUPO_LAYOUT, PANEL_CONTENIDO_ANCHO, PANEL_CONTENIDO_X, PROFUNDIDAD_HUD, PROFUNDIDAD_PANEL, ajustarTexto,
  cajaDialogo, unaLinea,
} from '../interfaz/paneles';
import { fichasArchivo, fichasTecnicas, proximaTecnica } from '../interfaz/archivo';
import { alternarPantallaCompleta, puedePantallaCompleta } from '../interfaz/pantalla';
import { limitesCamara, zoomMapa, type Vista } from '../interfaz/vista';

/**
 * Hito 2 (+ adelanto del 3): Brumalta caminable.
 * Mapa por casillas con el arte de Starter Village (src/arte), grupo en
 * fila (Fluxor, Pristel, Crawly), colisiones Arcade, cámara que sigue,
 * teclado + joystick táctil, 3 NPCs con diálogo, las claves del Protocolo y
 * las anomalías. Sin mazmorra aún.
 */

const VELOCIDAD = 78;
const SEGUIDORES = ['pristel', 'crawly'];
const GRUPO_MAPA = ['fluxor', ...SEGUIDORES];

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

export class EscenaPueblo extends Phaser.Scene {
  private lider!: Phaser.Physics.Arcade.Sprite;
  private seguidores: Phaser.GameObjects.Sprite[] = [];
  /** Hacia dónde mira cada uno: el líder y los que le siguen. */
  private miradas: Direccion[] = ['down', 'down', 'down'];
  private estela!: Estela;
  private farol!: Phaser.GameObjects.Image;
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
  private spawn = INICIO;
  private partida!: Partida;
  private menu!: MenuPanel;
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
    this.enPantallaGrupo = false;
    this.interactuables = [];
    this.seguidores = [];
    this.anclados = [];
    this.joy = { activo: false, dx: 0, dy: 0, id: -1 };
  }

  create(): void {
    this.partida = sesion.partida;
    this.menu = new MenuPanel(this, () => this.vista, (objetos) => this.soloInterfaz(objetos));
    this.generarTexturas();
    const alto = MAPA_BRUMALTA.length;
    const ancho = MAPA_BRUMALTA[0].length;
    this.pintarPueblo(ancho * TAM_TILE, alto * TAM_TILE);
    // Se choca con una rejilla que no se ve: el dibujo va por su cuenta.
    const datos = MAPA_BRUMALTA.map((fila, y) => [...fila].map((_, x) => (esSolido(x, y) ? 1 : 0)));
    const mapa = this.make.tilemap({ data: datos, tileWidth: TAM_TILE, tileHeight: TAM_TILE });
    const capa = mapa.createLayer(0, mapa.addTilesetImage('suelo-piezas')!, 0, 0)!.setVisible(false);
    capa.setCollision(1);

    // Rótulos de lugares clave.
    this.rotulo(22 * TAM_TILE, 16 * TAM_TILE + 5, 'ARCHIVO MUNICIPAL');
    this.rotulo(7 * TAM_TILE, 24.9 * TAM_TILE, 'ESTACIÓN');
    // La hora imposible, justo bajo la esfera de la torre.
    this.add
      .text(21 * TAM_TILE, 8 * TAM_TILE - 54, '6:66', {
        fontFamily: 'monospace', fontSize: '10px', fontStyle: 'bold', color: '#ffd98a',
        backgroundColor: '#0b0e14cc', padding: { x: 2, y: 0 },
      })
      .setOrigin(0.5).setDepth(PROFUNDIDAD_ROTULO);

    // Grupo: Fluxor lidera; Pristel y Crawly siguen en fila.
    const ix = this.spawn.tileX * TAM_TILE + 8;
    const iy = this.spawn.tileY * TAM_TILE + 8;
    this.lider = this.physics.add.sprite(ix, iy, claveTira('fluxor', 'idle', 'down'));
    vestir(this.lider, 'fluxor', 'down');
    this.miradas = ['down', 'down', 'down'];
    // Solo chocan los pies: 10×8 en el mapa, el doble en la lámina.
    this.lider.setSize(20, 16).setOffset(14, 45);
    this.lider.setCollideWorldBounds(true);
    this.physics.add.collider(this.lider, capa);
    this.seguidores = SEGUIDORES.map((id) => {
      const sprite = this.add.sprite(ix, iy, claveTira(id, 'idle', 'down'));
      vestir(sprite, id, 'down');
      return sprite;
    });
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
    this.crearServicio(TIENDA.tileX, TIENDA.tileY, 'tienda', 'TIENDA', {
      nombre: 'Tienda de Brumalta', lineas: [], tienda: true,
    });
    this.crearServicio(POSADA.tileX, POSADA.tileY, 'posada', 'POSADA', {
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
    this.cameras.main.setBackgroundColor(COLOR_FONDO);
    pintarNoche(this, ancho * TAM_TILE, alto * TAM_TILE, TAM_TILE);
    // De noche, lo que importa brilla: las anomalías, las notas y el farol del grupo.
    for (const a of ANOMALIAS) {
      const luz = ponerLuz(this, a.tileX * TAM_TILE + 8, a.tileY * TAM_TILE + 8, 30, 0.85, 0xb070ff);
      this.tweens.add({ targets: luz, alpha: 0.5, duration: 650, yoyo: true, repeat: -1 });
    }
    for (const c of CLAVES) ponerLuz(this, c.tileX * TAM_TILE + 8, c.tileY * TAM_TILE + 6, 16, 0.6);
    this.farol = ponerLuz(this, ix, iy, 46, 0.38);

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
    botonGrupo.on('pointerdown', () => { if (!this.dialogo && !this.menu.abierto) this.abrirEstado(); });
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
    fondo.on('pointerup', () => { if (!this.dialogo && !this.menu.abierto) void alternarPantallaCompleta(); });
  }

  update(): void {
    if (this.dialogo || this.menu.abierto) {
      this.lider.setVelocity(0, 0);
      [this.lider, ...this.seguidores].forEach((s, i) => animar(s, GRUPO_MAPA[i], 'idle', this.miradas[i]));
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
      this.miradas[0] = direccionDe(dx, dy, this.miradas[0]);
      animar(this.lider, 'fluxor', 'walk', this.miradas[0]);
    } else {
      this.lider.setVelocity(0, 0);
      animar(this.lider, 'fluxor', 'idle', this.miradas[0]);
    }

    // Seguidores: van por el camino del líder, a distancia fija.
    this.estela.avanzar(this.lider.x, this.lider.y);
    this.seguidores.forEach((s, i) => {
      const p = this.estela.aDistancia((i + 1) * SEPARACION_FILA);
      const [mx, my] = [p.x - s.x, p.y - s.y];
      const moviendose = Math.hypot(mx, my) > 0.1;
      if (moviendose) this.miradas[i + 1] = direccionDe(mx, my, this.miradas[i + 1]);
      animar(s, SEGUIDORES[i], moviendose ? 'walk' : 'idle', this.miradas[i + 1]);
      s.setPosition(p.x, p.y);
      s.setDepth(p.y);
    });
    this.lider.setDepth(this.lider.y);
    this.farol.setPosition(this.lider.x, this.lider.y - 6);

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
    if (this.menu.abierto) { this.menu.confirmar(); return; }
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
        this.guardar();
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
      if (this.menu.abierto && this.enPantallaGrupo) this.menu.cerrar();
      else if (!this.dialogo && !this.menu.abierto) this.abrirEstado();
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
    for (const o of [base, pomo]) this.anclar(o, (v) => reposo(v).x, (v) => reposo(v).y);
    for (const o of [boton, letra]) this.anclar(o, (v) => v.der - 52, (v) => v.aba - 52);

    // Todos los toques pasan por aquí, también los del botón E: con el
    // diálogo abierto avanza cualquier toque (antes el lado derecho, el
    // del ▼, no respondía) y nunca cuenta dos veces.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, encima: Phaser.GameObjects.GameObject[]) => {
      if (this.menu.abierto) return;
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
    this.hud.setText(`Nv ${niveles} · ${this.partida.dinero} monedas${sesion.soloEnSesion ? ' · Solo en esta sesión' : ''}`);
  }

  private guardar(): void {
    sesion.guardar(this.partida);
    this.refrescarHud();
  }

  private crearServicio(
    tileX: number, tileY: number, quien: string, rotulo: string,
    datos: Omit<Interactuable, 'x' | 'y'>,
  ): void {
    const x = tileX * TAM_TILE + 8;
    const y = tileY * TAM_TILE + 8;
    vestir(this.add.sprite(x, y, claveTira(quien, 'idle', 'down')).setDepth(y), quien, 'down');
    this.rotulo(x, y - 28, rotulo);
    this.interactuables.push({ x, y, ...datos });
  }

  private abrirTienda(): void {
    const descuento = Math.round(regateo(this.partida) * 100);
    const mensaje = '«Todo con sello y factura, agentes.»'
      + (descuento ? ` Vuestro carisma rebaja un ${descuento} % los precios.` : '');
    const items: ItemPanel[] = [
      { texto: 'Objetos', detalle: 'Pociones y tónicos', activo: true, accion: () => this.tiendaObjetos() },
      ...this.partida.grupo.map((p) => ({
        texto: `Equipo: ${nombreDe(p.id)}`,
        detalle: 'Arma, protección y sello',
        activo: true,
        accion: () => this.abrirRanuras(p.id, true),
      })),
      { texto: 'Salir', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ];
    this.menu.mostrar(`Tienda de Brumalta · ${this.partida.dinero} monedas`, mensaje, items);
  }

  private tiendaObjetos(mensaje = ''): void {
    const items: ItemPanel[] = OBJETOS.map((articulo) => {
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
    this.menu.mostrar(`Objetos · ${this.partida.dinero} monedas`, mensaje || 'Consumibles para el archivo inundado.', items);
  }

  /** Arma, protección o sello de un agente. En la tienda además se compra. */
  private abrirRanuras(personajeId: string, enTienda: boolean): void {
    const personaje = this.partida.grupo.find((p) => p.id === personajeId)!;
    const items: ItemPanel[] = (Object.keys(RANURAS) as RanuraEquipo[]).map((ranura) => ({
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
    this.menu.mostrar(enTienda ? `Equipo de ${nombreDe(personajeId)} · ${this.partida.dinero} monedas` : nombreDe(personajeId),
      enTienda ? '¿Qué le cambiamos?' : 'Su equipo y lo que sabe hacer. Cambiar de pieza es gratis.', items);
  }

  private elegirPieza(personajeId: string, ranura: RanuraEquipo, enTienda: boolean, mensaje = ''): void {
    const items: ItemPanel[] = fichasPiezas(this.partida, personajeId, ranura, enTienda).map((f) => ({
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
    this.menu.mostrar(`${RANURAS[ranura]} de ${nombreDe(personajeId)}${enTienda ? ` · ${this.partida.dinero} monedas` : ''}`,
      mensaje || (enTienda ? 'Se pone al comprarla. Las demás se guardan: se cambian cuando queráis.'
        : 'Una de cada. Ninguna es la mejor para todo.'), items);
  }

  private abrirPosada(mensaje = '«La misma noche de siempre, agentes. Pero descansar, descansáis.» Restaura PV, PM y cordura.'): void {
    const estado = this.partida.grupo.map((p) => {
      const s = estadisticasDe(p);
      return `${nombreDe(p.id)} ${p.pv}/${s.pvMax}`;
    }).join(' · ');
    this.menu.mostrar(`Posada · ${this.partida.dinero} monedas`, mensaje, [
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
      { texto: 'Salir', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ]);
  }

  private abrirEstado(): void {
    const D = PROFUNDIDAD_PANEL;
    const texto = (y: number, contenido: string, tamano: number, color: string) =>
      this.add.text(PANEL_CONTENIDO_X, y, contenido, {
        fontFamily: 'monospace', fontSize: `${tamano}px`, color, lineSpacing: 3,
      }).setDepth(D + 2);
    // Tres bloques compactos de 3 líneas; los botones van en su zona al
    // final y no tapan a nadie (antes tapaban a Crawly).
    const pintar = () => [
      texto(GRUPO_LAYOUT.tituloY, 'Grupo · Expediente 0', 14, '#c9a86a'),
      ...this.partida.grupo.flatMap((p, indice) => {
        const s = estadisticasDe(p);
        const falta = experienciaParaNivel(p.nivel + 1) - p.experiencia;
        const equipo = (Object.keys(RANURAS) as RanuraEquipo[])
          .map((r) => piezaPorId(p.equipo[r])?.nombre ?? '—').join(' · ');
        const y = GRUPO_LAYOUT.bloqueY + indice * GRUPO_LAYOUT.bloqueAlto;
        const linea1 = `${nombreDe(p.id)}  Nv ${p.nivel}  EXP ${p.experiencia} (faltan ${falta})`
          + `   PV ${p.pv}/${s.pvMax}  PM ${p.pm}/${s.pmMax}  COR ${p.cordura}/${s.corduraMax}`;
        return [
          texto(y, unaLinea(linea1, PANEL_CONTENIDO_ANCHO, 10), 10, '#e8e3d3'),
          texto(y + GRUPO_LAYOUT.bloqueLinea2,
            `FUE ${s.fuerza}  DEF ${s.defensa}  AGI ${s.agilidad}  INT ${s.inteligencia}  CAR ${s.carisma}`, 10, '#9aa5b5'),
          texto(y + GRUPO_LAYOUT.bloqueLinea3, unaLinea(equipo, PANEL_CONTENIDO_ANCHO, 9), 9, '#c9a86a'),
        ];
      }),
      texto(GRUPO_LAYOUT.pieY, ajustarTexto(
        `${this.partida.dinero} monedas · ${this.partida.inventario.map((o) => `${o.nombre} ×${o.cantidad}`).join(' · ')}`
        + ` · Combates ganados: ${this.partida.combatesGanados}`, PANEL_CONTENIDO_ANCHO, 10, 2), 10, '#e8e3d3'),
      sesion.soloEnSesion
        ? texto(GRUPO_LAYOUT.guardadaY, 'Solo en esta sesión: el navegador no deja guardar. Al cerrar, se pierde.', 9, '#ffc46b')
        : texto(GRUPO_LAYOUT.guardadaY, 'Partida guardada automáticamente en este dispositivo.', 9, '#9aa5b5'),
    ];
    this.menu.montar(pintar, [
      { texto: 'Cerrar', activo: true, cancela: true, accion: () => this.menu.cerrar() },
      { texto: 'Agentes', detalle: 'Equipo, magia', activo: true, accion: () => this.abrirAgentes() },
      { texto: 'Archivo', detalle: 'Expedientes', activo: true, accion: () => this.abrirArchivo() },
      { texto: 'Partida', detalle: 'Título, borrar', activo: true, accion: () => this.abrirPartida() },
    ], [0, 1, 2, 3].map((i) => ({
      x: PANEL_CONTENIDO_X + i * (GRUPO_LAYOUT.botonAncho + GRUPO_LAYOUT.botonSeparacion),
      y: GRUPO_LAYOUT.botonesY - GRUPO_LAYOUT.botonAlto / 2, ancho: GRUPO_LAYOUT.botonAncho, alto: GRUPO_LAYOUT.botonAlto,
    })));
    this.enPantallaGrupo = true;
  }

  private abrirAgentes(): void {
    this.menu.mostrar('Agentes', 'Equipo de cada cual, qué sabe hacer y qué aprenderá.', [
      ...this.partida.grupo.map((p) => ({
        texto: nombreDe(p.id), detalle: proximaTecnica(p), activo: true, accion: () => this.abrirRanuras(p.id, false),
      })),
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirEstado() },
    ]);
  }

  private abrirTecnicas(personajeId: string): void {
    this.menu.mostrar(`Técnicas de ${nombreDe(personajeId)}`, 'Se aprenden al subir de nivel y con los expedientes.', [
      ...fichasTecnicas(this.partida, personajeId)
        .map((f) => ({ ...f, activo: false, info: !f.pendiente, accion: () => {} })),
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirRanuras(personajeId, false) },
    ]);
  }

  /** Lo aprendido: expedientes, poderes que faltan y reglas conocidas. */
  private abrirArchivo(): void {
    this.menu.mostrar('Archivo · Expedientes y Protocolos',
      'Contener una anomalía deja su expediente, y con varios se aprende un poder.', [
        ...fichasArchivo(this.partida).map((f) => ({ ...f, activo: false, info: true, accion: () => {} })),
        { texto: 'Volver', activo: true, cancela: true, accion: () => this.abrirEstado() },
      ]);
  }

  private abrirPartida(): void {
    this.menu.mostrar('Partida', sesion.soloEnSesion
      ? 'El navegador no deja guardar: lo jugado dura hasta que se cierre la página.'
      : 'Se guarda sola, cada vez que pasa algo.', [
      { texto: 'Volver al título', detalle: 'Se sigue luego desde aquí', activo: true, accion: () => { this.scene.start('arranque'); } },
      { texto: 'Borrar la partida', detalle: 'Empezar de cero', activo: true, accion: () => this.confirmarBorrar() },
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirEstado() },
    ]);
  }

  private confirmarBorrar(): void {
    this.menu.mostrar('¿Borrar la partida?', TEXTO_BORRAR, [
      {
        texto: 'Sí, empezar de cero', activo: true,
        accion: () => {
          sesion.empezarDeCero();
          this.menu.cerrar();
          this.scene.restart();
        },
      },
      { texto: 'No, conservar', activo: true, cancela: true, accion: () => this.abrirPartida() },
    ], { enCancelar: true });
  }

  private crearNpc(npc: Npc): void {
    const x = npc.tileX * TAM_TILE + 8;
    const y = npc.tileY * TAM_TILE + 8;
    vestir(this.add.sprite(x, y, claveTira(npc.id, 'idle', 'down')).setDepth(y), npc.id, 'down');
    this.interactuables.push({ x, y, nombre: npc.nombre, lineas: npc.dialogo });
  }

  private rotulo(x: number, y: number, texto: string): void {
    this.add.text(x, y, texto, {
      fontFamily: 'monospace', fontSize: '8px', color: '#e8e3d3',
      backgroundColor: '#0b0e14aa', padding: { x: 3, y: 1 },
    }).setOrigin(0.5).setDepth(PROFUNDIDAD_ROTULO);
  }

  /** Lo que el paquete de arte no trae: la nota y la anomalía. */
  private generarTexturas(): void {
    if (this.textures.exists('nota')) return;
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

  /** El suelo, en un solo lienzo; encima, casas y objetos ordenados por su base. */
  private pintarPueblo(ancho: number, alto: number): void {
    if (!this.textures.exists('suelo')) {
      const lienzo = this.textures.createCanvas('suelo', ancho, alto)!;
      const piezas = this.textures.get('suelo-piezas').getSourceImage() as HTMLImageElement;
      pintarSuelo(lienzo.getContext(), piezas, MAPA_BRUMALTA, TAM_TILE);
      lienzo.refresh();
    }
    this.add.image(0, 0, 'suelo').setOrigin(0).setDepth(-1);
    for (const [dibujo, tileX, tileY] of DECORADO) {
      const { huella, fotogramas } = DIBUJOS[dibujo];
      const base = (tileY + 1) * TAM_TILE;
      // Dos píxeles más abajo: lo que ocupa la sombra que ya trae el dibujo.
      const objeto = this.add.sprite((tileX + huella[0] / 2) * TAM_TILE, base + 2, dibujo)
        .setOrigin(0.5, 1).setScale(ESCALA_ARTE).setDepth(base - 2);
      if (fotogramas) objeto.play({ key: dibujo, startFrame: (tileX + tileY) % fotogramas });
    }
  }
}
