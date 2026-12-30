import Phaser from 'phaser';
import {
  CLAVE_PROTOCOLO,
  INICIO,
  MAPA_BRUMALTA,
  NPCS,
  TAM_TILE,
  TILES_SOLIDOS,
  type Npc,
} from '../datos/brumalta';

/**
 * Hito 2 (+ adelanto del 3): Brumalta caminable.
 * Mapa por tiles generado por código, grupo en fila (Fluxor, Pristel,
 * Crawly), colisiones Arcade, cámara que sigue, teclado + joystick
 * táctil, 3 NPCs con diálogo y la primera clave del Protocolo.
 * Arte placeholder generado por código; sin combate ni mazmorra aún.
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
  combate?: boolean;
}

export class EscenaPueblo extends Phaser.Scene {
  private lider!: Phaser.Physics.Arcade.Sprite;
  private seguidores: Phaser.GameObjects.Sprite[] = [];
  private historial: { x: number; y: number }[] = [];
  private teclas!: Record<string, Phaser.Input.Keyboard.Key>;
  private joy = { activo: false, dx: 0, dy: 0, id: -1 };
  private interactuables: Interactuable[] = [];
  private dialogo: { nombre: string; lineas: string[]; indice: number } | null = null;
  private caja!: Phaser.GameObjects.Container;
  private textoDialogo!: Phaser.GameObjects.Text;
  private textoNombre!: Phaser.GameObjects.Text;
  private aviso!: Phaser.GameObjects.Text;
  private tiempo = 0;
  private spawn = INICIO;

  constructor() {
    super('pueblo');
  }

  init(datos?: { tileX?: number; tileY?: number }): void {
    this.spawn = datos?.tileX !== undefined && datos?.tileY !== undefined
      ? { tileX: datos.tileX, tileY: datos.tileY }
      : INICIO;
    this.dialogo = null;
    this.interactuables = [];
    this.seguidores = [];
    this.joy = { activo: false, dx: 0, dy: 0, id: -1 };
  }

  create(): void {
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
    this.seguidores = [
      this.add.sprite(ix, iy + 14, 'pristel'),
      this.add.sprite(ix, iy + 28, 'crawly'),
    ];
    this.historial = Array.from({ length: 60 }, () => ({ x: ix, y: iy }));

    // NPCs y clave del Protocolo.
    for (const npc of NPCS) this.crearNpc(npc);
    const cx = CLAVE_PROTOCOLO.tileX * TAM_TILE + 8;
    const cy = CLAVE_PROTOCOLO.tileY * TAM_TILE + 8;
    const nota = this.add.sprite(cx, cy, 'nota');
    this.tweens.add({ targets: nota, y: cy - 3, duration: 600, yoyo: true, repeat: -1 });
    this.interactuables.push({
      x: cx, y: cy, nombre: CLAVE_PROTOCOLO.titulo, lineas: CLAVE_PROTOCOLO.texto,
    });

    // Anomalía menor visible: encuentro de prueba de combate (adelanto hito 4).
    const ax = 33 * TAM_TILE + 8;
    const ay = 15 * TAM_TILE + 8;
    const anomalia = this.add.sprite(ax, ay, 'anomalia').setDepth(ay);
    this.tweens.add({ targets: anomalia, y: ay - 3, scale: 1.12, duration: 650, yoyo: true, repeat: -1 });
    this.rotulo(ax, ay - 22, '⚠ PROBAR COMBATE');
    this.interactuables.push({
      x: ax, y: ay, nombre: 'Anomalías menores (combate de prueba)', lineas: [], combate: true,
    });

    // Cámara y mundo.
    this.physics.world.setBounds(0, 0, ancho * TAM_TILE, alto * TAM_TILE);
    this.cameras.main.setBounds(0, 0, ancho * TAM_TILE, alto * TAM_TILE);
    this.cameras.main.startFollow(this.lider, true, 0.12, 0.12);
    this.cameras.main.setBackgroundColor('#141a26');

    this.crearControles();
    this.crearCajaDialogo();
    this.aviso = this.add
      .text(240, 16, '', { fontFamily: 'monospace', fontSize: '10px', color: '#e8e3d3',
        backgroundColor: '#0b0e14cc', padding: { x: 6, y: 3 } })
      .setOrigin(0.5).setScrollFactor(0).setDepth(20);
  }

  update(_t: number, delta: number): void {
    this.tiempo += delta;
    if (this.dialogo) {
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
      this.lider.y += 0; // balanceo visual abajo, sin tocar la física
      this.lider.setScale(1, 1 + Math.sin(this.tiempo / 90) * 0.05);
    } else {
      this.lider.setVelocity(0, 0);
      this.lider.setScale(1, 1);
    }

    // Seguidores: reproducen el camino del líder con retraso.
    this.historial.unshift({ x: this.lider.x, y: this.lider.y });
    this.historial.pop();
    this.seguidores.forEach((s, i) => {
      const p = this.historial[(i + 1) * 16];
      const moviendose = Math.hypot(p.x - s.x, p.y - s.y) > 1;
      s.setPosition(p.x, p.y);
      s.setScale(1, moviendose ? 1 + Math.sin(this.tiempo / 90 + i) * 0.05 : 1);
      s.setDepth(p.y);
    });
    this.lider.setDepth(this.lider.y);

    const cercano = this.interactuableCercano();
    this.aviso.setText(cercano ? `${cercano.combate ? 'Combatir' : 'Hablar'}: ${cercano.nombre}  [E / botón]` : '');
  }

  private interactuableCercano(): Interactuable | null {
    let mejor: Interactuable | null = null;
    let distancia = 30;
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
        this.caja.setVisible(false);
      } else {
        this.textoDialogo.setText(this.dialogo.lineas[this.dialogo.indice]);
      }
      return;
    }
    const cercano = this.interactuableCercano();
    if (cercano?.combate) {
      this.lider.setVelocity(0, 0);
      this.cameras.main.flash(220, 201, 168, 106);
      this.scene.start('combate');
      return;
    }
    if (cercano) {
      this.dialogo = { nombre: cercano.nombre, lineas: cercano.lineas, indice: 0 };
      this.textoNombre.setText(cercano.nombre);
      this.textoDialogo.setText(cercano.lineas[0]);
      this.caja.setVisible(true);
    }
  }

  private crearControles(): void {
    const kb = this.input.keyboard!;
    this.teclas = {
      izq: kb.addKey('LEFT'), der: kb.addKey('RIGHT'),
      arr: kb.addKey('UP'), aba: kb.addKey('DOWN'),
      a: kb.addKey('A'), d: kb.addKey('D'), w: kb.addKey('W'), s: kb.addKey('S'),
    };
    kb.on('keydown-E', () => this.accion());
    kb.on('keydown-SPACE', () => this.accion());
    kb.on('keydown-ENTER', () => this.accion());

    // Joystick virtual (izquierda) + botón de acción (derecha), táctil.
    const base = this.add.circle(52, 218, 30, 0x0b0e14, 0.45)
      .setStrokeStyle(2, 0x9aa5b5, 0.7).setScrollFactor(0).setDepth(20);
    const pomo = this.add.circle(52, 218, 13, 0xe8e3d3, 0.75)
      .setScrollFactor(0).setDepth(21);
    const boton = this.add.circle(428, 218, 24, 0xc9a86a, 0.8)
      .setStrokeStyle(2, 0xe8e3d3, 0.9).setScrollFactor(0).setDepth(20)
      .setInteractive({ useHandCursor: true });
    this.add.text(428, 218, 'E', { fontFamily: 'monospace', fontSize: '16px', color: '#0b0e14' })
      .setOrigin(0.5).setScrollFactor(0).setDepth(21);
    boton.on('pointerdown', () => this.accion());

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.x < 150 && p.y > 150 && !this.dialogo) {
        this.joy = { activo: true, dx: 0, dy: 0, id: p.id };
        base.setPosition(p.x, p.y);
        pomo.setPosition(p.x, p.y);
      } else if (this.dialogo && p.x < 380) {
        this.accion();
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.joy.activo || p.id !== this.joy.id) return;
      const dx = p.x - base.x;
      const dy = p.y - base.y;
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
      base.setPosition(52, 218);
      pomo.setPosition(52, 218);
    };
    this.input.on('pointerup', soltar);
    this.input.on('pointerupoutside', soltar);
  }

  private crearCajaDialogo(): void {
    const fondo = this.add.rectangle(240, 232, 456, 64, 0x0b0e14, 0.92)
      .setStrokeStyle(2, 0xc9a86a);
    this.textoNombre = this.add.text(24, 206, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#c9a86a',
    });
    this.textoDialogo = this.add.text(24, 222, '', {
      fontFamily: 'monospace', fontSize: '12px', color: '#e8e3d3',
      wordWrap: { width: 432 },
    });
    const seguir = this.add.text(452, 252, '▼', {
      fontFamily: 'monospace', fontSize: '10px', color: '#9aa5b5',
    }).setOrigin(1, 0.5);
    this.caja = this.add.container(0, 0, [fondo, this.textoNombre, this.textoDialogo, seguir])
      .setScrollFactor(0).setDepth(30).setVisible(false);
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
