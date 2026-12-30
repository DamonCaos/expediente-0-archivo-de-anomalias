import Phaser from 'phaser';
import {
  ACCIONES_POR_PERSONAJE, buscar, crearCombate, ejecutarOrden, ordenDeRonda,
  ordenEnemiga, vivos, type Combatiente, type EstadoMotor, type Orden,
} from '../combate/motor';

/**
 * Adelanto del hito 4: primer combate jugable de prueba.
 * Núcleo clásico FF6/Wild Arms (Atacar/Habilidades/Magias/Objetos/Huir,
 * PV/PM/cordura, orden por agilidad) con la capa Protocolo «Nunca repitas»
 * y Contención encima. Arte placeholder generado por código.
 */

interface ItemMenu {
  texto: string;
  activo: boolean;
  alElegir: () => void;
}

const FUENTE = { fontFamily: 'monospace', color: '#e8e3d3' };

export class EscenaCombate extends Phaser.Scene {
  private estado: EstadoMotor = crearCombate();
  private sprites = new Map<string, Phaser.GameObjects.Container>();
  private barrasEnemigo = new Map<string, Phaser.GameObjects.Rectangle>();
  private textosEstado = new Map<string, Phaser.GameObjects.Text>();
  private barrasEstado = new Map<string, { pv: Phaser.GameObjects.Rectangle; cor: Phaser.GameObjects.Rectangle }>();
  private cajaMensaje!: Phaser.GameObjects.Text;
  private textoProtocolo!: Phaser.GameObjects.Text;
  private barraContencion!: Phaser.GameObjects.Rectangle;
  private menuContenedor!: Phaser.GameObjects.Container;
  private items: ItemMenu[] = [];
  private cursor = 0;
  private filasMenu: Phaser.GameObjects.Text[] = [];
  private ordenes: Orden[] = [];
  private colaGrupo: string[] = [];
  private ocupado = false;
  private terminado = false;

  constructor() {
    super('combate');
  }

  create(): void {
    this.estado = crearCombate();
    this.sprites.clear();
    this.barrasEnemigo.clear();
    this.textosEstado.clear();
    this.barrasEstado.clear();
    this.ordenes = [];
    this.ocupado = false;
    this.terminado = false;
    this.generarTexturas();
    this.pintarFondo();
    this.pintarCombatientes();
    this.pintarInterfaz();
    this.registrarTeclado();
    this.mostrarMensaje(
      '¡Anomalías menores junto al archivo! Protocolo: «Nunca repitas».\n' +
      'Alterna las acciones de cada personaje para cargar la Contención.\n[Toca o pulsa E]',
    );
    this.input.once('pointerdown', () => this.empezarEleccion());
  }

  // ---------- Pintado ----------

  private pintarFondo(): void {
    this.add.rectangle(240, 95, 480, 190, 0x141a26);
    this.add.circle(420, 34, 16, 0xe8e3d3, 0.85);
    this.add.circle(413, 30, 14, 0x141a26, 0.55);
    // Siluetas de casas y archivo.
    const g = this.add.graphics();
    g.fillStyle(0x0d1119);
    g.fillRect(0, 92, 70, 62); g.fillTriangle(-6, 92, 76, 92, 35, 62);
    g.fillRect(150, 104, 90, 50); g.fillTriangle(144, 104, 246, 104, 195, 76);
    g.fillRect(330, 98, 80, 56); g.fillTriangle(324, 98, 416, 98, 370, 70);
    g.fillStyle(0xffc46b, 0.9);
    [[18, 112], [44, 126], [180, 122], [210, 132], [356, 116], [384, 128]].forEach(([x, y]) => g.fillRect(x, y, 6, 8));
    // Suelo y niebla.
    this.add.rectangle(240, 172, 480, 36, 0x27351f);
    this.add.rectangle(240, 160, 480, 10, 0x9aa5b5, 0.12);
    this.add.rectangle(240, 182, 480, 8, 0x9aa5b5, 0.10);
  }

  private pintarCombatientes(): void {
    const posEnemigos = [{ x: 86, y: 104 }, { x: 168, y: 138 }];
    this.estado.enemigos.forEach((e, i) => {
      const c = this.add.container(posEnemigos[i].x, posEnemigos[i].y);
      const g = this.add.graphics();
      if (e.id === 'archivero') {
        g.fillStyle(0x9fb4c8, 0.92); g.fillEllipse(0, -6, 44, 58);
        g.fillStyle(0x6e8299); g.fillRect(-22, 8, 44, 18);
        g.fillStyle(0x0b0e14); g.fillCircle(-8, -16, 4); g.fillCircle(8, -16, 4);
        g.fillEllipse(0, -2, 10, 14);
        g.fillStyle(0xe8e3d3); g.fillRect(-14, 14, 28, 18);
        g.fillStyle(0xc9a86a); g.fillRect(-10, 19, 20, 2); g.fillRect(-10, 24, 14, 2);
      } else {
        g.fillStyle(0x5a2e4e); g.fillRect(-24, 2, 48, 26);
        g.fillStyle(0x8a4a72); g.fillRect(-24, 2, 48, 6);
        g.fillStyle(0x3a2438); g.fillRect(-6, -26, 12, 28);
        g.fillCircle(0, -30, 11);
        g.fillStyle(0xffc46b); g.fillCircle(-9, 15, 3); g.fillCircle(9, 15, 3);
        g.fillStyle(0xe8e3d3); g.fillRect(-16, 20, 32, 3);
      }
      const nombre = this.add.text(0, 38, e.nombre, { ...FUENTE, fontSize: '9px' }).setOrigin(0.5);
      const fondo = this.add.rectangle(0, 48, 56, 5, 0x0b0e14).setStrokeStyle(1, 0x9aa5b5);
      const barra = this.add.rectangle(-27, 48, 54, 3, 0xc94f4f).setOrigin(0, 0.5);
      c.add([g, nombre, fondo, barra]);
      this.sprites.set(e.id, c);
      this.barrasEnemigo.set(e.id, barra);
      this.tweens.add({ targets: c, y: posEnemigos[i].y - 4, duration: 1100 + i * 200, yoyo: true, repeat: -1 });
    });

    const posGrupo = [{ x: 396, y: 66 }, { x: 372, y: 112 }, { x: 396, y: 154 }];
    this.estado.grupo.forEach((p, i) => {
      const c = this.add.container(posGrupo[i].x, posGrupo[i].y);
      const sombra = this.add.ellipse(0, 20, 30, 8, 0x000000, 0.35);
      const sprite = this.add.sprite(0, 0, p.id).setScale(2.3).setFlipX(true);
      const nombre = this.add.text(0, 30, p.nombre, { ...FUENTE, fontSize: '9px' }).setOrigin(0.5);
      c.add([sombra, sprite, nombre]);
      this.sprites.set(p.id, c);
    });
  }

  private pintarInterfaz(): void {
    // Barra superior: protocolo y contención.
    this.add.rectangle(240, 11, 480, 22, 0x0b0e14, 0.88);
    this.textoProtocolo = this.add.text(8, 4, '', { ...FUENTE, fontSize: '10px', color: '#c9a86a' });
    this.add.rectangle(398, 11, 104, 8, 0x232838).setStrokeStyle(1, 0xc9a86a);
    this.barraContencion = this.add.rectangle(347, 11, 0, 6, 0xc9a86a).setOrigin(0, 0.5);

    // Caja inferior clásica: mensaje/menú a la izquierda, estado a la derecha.
    this.add.rectangle(148, 230, 288, 76, 0x0b0e14, 0.94).setStrokeStyle(2, 0xc9a86a);
    this.add.rectangle(386, 230, 180, 76, 0x0b0e14, 0.94).setStrokeStyle(2, 0x9aa5b5);
    this.cajaMensaje = this.add.text(14, 198, '', {
      ...FUENTE, fontSize: '11px', wordWrap: { width: 268 }, lineSpacing: 3,
    });
    this.menuContenedor = this.add.container(0, 0);

    this.estado.grupo.forEach((p, i) => {
      const y = 200 + i * 24;
      const texto = this.add.text(302, y, '', { ...FUENTE, fontSize: '9px' });
      this.add.rectangle(302, y + 15, 76, 4, 0x232838).setOrigin(0, 0.5);
      const pv = this.add.rectangle(302, y + 15, 76, 3, 0x6fbf73).setOrigin(0, 0.5);
      this.add.rectangle(386, y + 15, 76, 4, 0x232838).setOrigin(0, 0.5);
      const cor = this.add.rectangle(386, y + 15, 76, 3, 0x7fa6d9).setOrigin(0, 0.5);
      this.textosEstado.set(p.id, texto);
      this.barrasEstado.set(p.id, { pv, cor });
    });
    this.refrescar();
  }

  private refrescar(): void {
    this.textoProtocolo.setText(
      `Protocolo: «Nunca repitas» · Contención ${this.estado.contencion}% · Ronda ${this.estado.ronda}`,
    );
    this.barraContencion.width = 102 * (this.estado.contencion / 100);
    for (const p of this.estado.grupo) {
      const t = this.textosEstado.get(p.id)!;
      t.setText(`${p.nombre}${p.locura ? ' ¡LOCURA!' : ''}  PV ${p.pv}/${p.pvMax}  PM ${p.pm}/${p.pmMax}  COR ${p.cordura}/${p.corduraMax}`);
      t.setColor(p.pv <= 0 ? '#6e7686' : p.locura ? '#d98ab5' : '#e8e3d3');
      const barras = this.barrasEstado.get(p.id)!;
      barras.pv.width = 76 * Math.max(0, p.pv / p.pvMax);
      barras.cor.width = 76 * Math.max(0, p.cordura / p.corduraMax);
      this.sprites.get(p.id)?.setAlpha(p.pv <= 0 ? 0.35 : 1);
    }
    for (const e of this.estado.enemigos) {
      this.barrasEnemigo.get(e.id)!.width = 54 * Math.max(0, e.pv / e.pvMax);
      this.sprites.get(e.id)?.setAlpha(e.pv <= 0 ? 0.18 : 1);
    }
  }

  private mostrarMensaje(texto: string): void {
    this.menuContenedor.removeAll(true);
    this.items = [];
    this.cajaMensaje.setVisible(true).setText(texto);
  }

  // ---------- Menús ----------

  private mostrarMenu(titulo: string, items: ItemMenu[]): void {
    this.cajaMensaje.setVisible(false);
    this.menuContenedor.removeAll(true);
    this.items = items;
    this.cursor = Math.max(0, items.findIndex((i) => i.activo));
    const cabecera = this.add.text(14, 196, titulo, { ...FUENTE, fontSize: '11px', color: '#c9a86a' });
    this.menuContenedor.add(cabecera);
    this.filasMenu = items.map((item, i) => {
      const y = 212 + i * 13;
      const fondo = this.add.rectangle(148, y + 5, 276, 13, 0xffffff, 0)
        .setInteractive({ useHandCursor: item.activo });
      const texto = this.add.text(22, y, item.texto, {
        ...FUENTE, fontSize: '11px', color: item.activo ? '#e8e3d3' : '#5a6274',
      });
      fondo.on('pointerover', () => { if (item.activo) { this.cursor = i; this.pintarCursor(); } });
      fondo.on('pointerdown', () => { if (item.activo && !this.ocupado) item.alElegir(); });
      this.menuContenedor.add([fondo, texto]);
      return texto;
    });
    this.pintarCursor();
  }

  private pintarCursor(): void {
    this.filasMenu.forEach((fila, i) => {
      const item = this.items[i];
      fila.setText(`${i === this.cursor && item.activo ? '▶ ' : '  '}${item.texto}`);
      fila.setColor(i === this.cursor && item.activo ? '#ffc46b' : item.activo ? '#e8e3d3' : '#5a6274');
    });
  }

  private registrarTeclado(): void {
    const kb = this.input.keyboard!;
    const mover = (delta: number) => {
      if (!this.items.length || this.ocupado) return;
      for (let n = 0; n < this.items.length; n++) {
        this.cursor = (this.cursor + delta + this.items.length) % this.items.length;
        if (this.items[this.cursor].activo) break;
      }
      this.pintarCursor();
    };
    kb.on('keydown-UP', () => mover(-1));
    kb.on('keydown-W', () => mover(-1));
    kb.on('keydown-DOWN', () => mover(1));
    kb.on('keydown-S', () => mover(1));
    const confirmar = () => {
      if (this.terminado) { this.volverAlPueblo(); return; }
      if (this.items.length && !this.ocupado) this.items[this.cursor]?.alElegir();
    };
    kb.on('keydown-E', confirmar);
    kb.on('keydown-ENTER', confirmar);
    kb.on('keydown-SPACE', confirmar);
  }

  // ---------- Flujo de elección ----------

  private empezarEleccion(): void {
    if (this.ocupado || this.terminado) return;
    this.ordenes = [];
    this.colaGrupo = vivos(this.estado.grupo).map((p) => p.id);
    this.elegirParaSiguiente();
  }

  private elegirParaSiguiente(): void {
    const actorId = this.colaGrupo.shift();
    if (!actorId) { void this.ejecutarRonda(); return; }
    const actor = buscar(this.estado, actorId)!;
    this.resaltar(actorId);
    const items: ItemMenu[] = [
      { texto: 'Atacar', activo: true, alElegir: () => this.elegirObjetivo(actor, { actorId, tipo: 'atacar', clave: 'atacar' }, 'enemigo') },
      { texto: 'Habilidades', activo: true, alElegir: () => this.submenuAcciones(actor, 'habilidad') },
      { texto: 'Magias', activo: true, alElegir: () => this.submenuAcciones(actor, 'magia') },
      { texto: 'Objetos', activo: true, alElegir: () => this.submenuObjetos(actor) },
      { texto: 'Huir', activo: true, alElegir: () => this.registrarOrden({ actorId, tipo: 'huir', clave: 'huir' }) },
    ];
    if (this.estado.contencion >= 100) {
      items.unshift({
        texto: '★ CONTENER (Contención llena)', activo: true,
        alElegir: () => this.registrarOrden({ actorId, tipo: 'contener', clave: 'contener' }),
      });
    }
    const ultima = this.estado.ultimaClave[actorId];
    this.mostrarMenu(
      `${actor.nombre}${ultima ? ` · no repitas: ${ultima}` : ''}`,
      items,
    );
  }

  private submenuAcciones(actor: Combatiente, tipo: 'habilidad' | 'magia'): void {
    const defs = (ACCIONES_POR_PERSONAJE[actor.id] ?? []).filter((a) => a.tipo === tipo);
    const items: ItemMenu[] = defs.map((def) => ({
      texto: `${def.nombre}${def.costePm ? ` (${def.costePm} PM)` : ''}`,
      activo: actor.pm >= def.costePm,
      alElegir: () => this.elegirObjetivo(actor,
        { actorId: actor.id, tipo, clave: def.clave },
        def.objetivo === 'enemigo' ? 'enemigo' : 'aliado'),
    }));
    items.push({ texto: '← Volver', activo: true, alElegir: () => { this.colaGrupo.unshift(actor.id); this.elegirParaSiguiente(); } });
    this.mostrarMenu(`${actor.nombre} · ${tipo === 'magia' ? 'Magias' : 'Habilidades'}`, items);
  }

  private submenuObjetos(actor: Combatiente): void {
    const items: ItemMenu[] = this.estado.objetos.map((o) => ({
      texto: `${o.nombre} ×${o.cantidad}`,
      activo: o.cantidad > 0,
      alElegir: () => this.elegirObjetivo(actor, { actorId: actor.id, tipo: 'objeto', clave: o.id }, 'aliado'),
    }));
    items.push({ texto: '← Volver', activo: true, alElegir: () => { this.colaGrupo.unshift(actor.id); this.elegirParaSiguiente(); } });
    this.mostrarMenu(`${actor.nombre} · Objetos`, items);
  }

  private elegirObjetivo(actor: Combatiente, orden: Orden, bando: 'enemigo' | 'aliado'): void {
    const objetivos = vivos(bando === 'enemigo' ? this.estado.enemigos : this.estado.grupo);
    const items: ItemMenu[] = objetivos.map((o) => ({
      texto: `${o.nombre}  PV ${o.pv}/${o.pvMax}${bando === 'aliado' ? `  COR ${o.cordura}/${o.corduraMax}` : ''}`,
      activo: true,
      alElegir: () => this.registrarOrden({ ...orden, objetivoId: o.id }),
    }));
    items.push({ texto: '← Volver', activo: true, alElegir: () => { this.colaGrupo.unshift(actor.id); this.elegirParaSiguiente(); } });
    this.mostrarMenu(`${actor.nombre} · ¿objetivo?`, items);
  }

  private registrarOrden(orden: Orden): void {
    this.ordenes.push(orden);
    this.elegirParaSiguiente();
  }

  private resaltar(id: string): void {
    for (const [clave, sprite] of this.sprites) {
      sprite.setScale(clave === id ? 1.12 : 1);
    }
  }

  // ---------- Ejecución de la ronda ----------

  private async ejecutarRonda(): Promise<void> {
    this.ocupado = true;
    const ordenesEnemigas = vivos(this.estado.enemigos).map((e) => ordenEnemiga(this.estado, e.id));
    const todas = [...this.ordenes, ...ordenesEnemigas];
    const ordenIds = ordenDeRonda(this.estado);
    todas.sort((a, b) => ordenIds.indexOf(a.actorId) - ordenIds.indexOf(b.actorId));

    for (const orden of todas) {
      if (this.estado.resultado !== 'en-curso') break;
      const actor = buscar(this.estado, orden.actorId);
      if (!actor || actor.pv <= 0) continue;
      const pvAntes = new Map([...this.estado.grupo, ...this.estado.enemigos].map((c) => [c.id, c.pv]));
      this.resaltar(orden.actorId);
      const { estado, mensajes } = ejecutarOrden(this.estado, orden);
      this.estado = estado;
      this.refrescar();
      this.animarGolpe(orden, pvAntes);
      this.mostrarMensaje(mensajes.join('\n'));
      await this.esperar(1500);
      if (!this.scene.isActive()) return;
    }

    this.resaltar('');
    this.ocupado = false;
    if (this.estado.resultado !== 'en-curso') {
      this.terminado = true;
      const cierre = {
        eliminado: 'Victoria por eliminación. Botín: papel mojado y una sanción.',
        contenido: 'Victoria por contención. Expediente cerrado con sello y firma.',
        huida: 'Habéis huido. La anomalía sigue junto al archivo.',
        derrota: 'Derrota… pero el día se repite en Brumalta. Sin castigo, esta vez.',
        'en-curso': '',
      }[this.estado.resultado];
      this.mostrarMensaje(`${cierre}\n[Toca o pulsa E para volver a Brumalta]`);
      this.input.once('pointerdown', () => this.volverAlPueblo());
      return;
    }
    this.estado = { ...this.estado, ronda: this.estado.ronda + 1 };
    this.refrescar();
    this.empezarEleccion();
  }

  private animarGolpe(orden: Orden, pvAntes: Map<string, number>): void {
    const actorSprite = this.sprites.get(orden.actorId);
    if (actorSprite) {
      const direccion = buscar(this.estado, orden.actorId)?.esAnomalia ? 14 : -14;
      this.tweens.add({ targets: actorSprite, x: actorSprite.x + direccion, duration: 130, yoyo: true });
    }
    for (const c of [...this.estado.grupo, ...this.estado.enemigos]) {
      const diferencia = (pvAntes.get(c.id) ?? c.pv) - c.pv;
      if (diferencia === 0) continue;
      const sprite = this.sprites.get(c.id);
      if (!sprite) continue;
      const texto = this.add.text(sprite.x, sprite.y - 44, diferencia > 0 ? `-${diferencia}` : `+${-diferencia}`, {
        ...FUENTE, fontSize: '14px', color: diferencia > 0 ? '#ff8a7a' : '#8ad98a',
      }).setOrigin(0.5);
      this.tweens.add({ targets: texto, y: texto.y - 22, alpha: 0, duration: 900, onComplete: () => texto.destroy() });
      if (diferencia > 0) this.tweens.add({ targets: sprite, x: sprite.x + 4, duration: 50, yoyo: true, repeat: 3 });
    }
  }

  private esperar(ms: number): Promise<void> {
    return new Promise((resolve) => { this.time.delayedCall(ms, resolve); });
  }

  private volverAlPueblo(): void {
    // Reaparece junto al archivo, donde estaba la anomalía de prueba.
    this.scene.start('pueblo', { tileX: 33, tileY: 16 });
  }

  private generarTexturas(): void {
    const personajes: [string, number, number][] = [
      ['fluxor', 0x3f6ea5, 0x1c2733],
      ['pristel', 0xb5d3c8, 0x5a4a6e],
      ['crawly', 0x2e2438, 0x120e18],
    ];
    for (const [clave, ropa, pelo] of personajes) {
      if (this.textures.exists(clave)) continue;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(ropa); g.fillRect(3, 8, 10, 8);
      g.fillStyle(0xe0b48f); g.fillRect(4, 2, 8, 7);
      g.fillStyle(pelo); g.fillRect(4, 1, 8, 3);
      g.fillStyle(0x14100c); g.fillRect(5, 6, 2, 2); g.fillRect(9, 6, 2, 2);
      g.generateTexture(clave, 16, 19);
      g.destroy();
    }
  }
}
