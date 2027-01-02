import Phaser from 'phaser';
import { FiguraCombate } from '../arte/figura';
import { FIGURAS, claveMapa, fotogramaMapa, haceGesto, ladoDe, type Lado } from '../arte/figuras';
import { FONDOS, claveFondo, claveTorre, cuadroTorre, medidasFondo, pintarFondoBatalla, pintarTorre, sitioDe } from '../arte/fondos';
import { crearObjetos } from '../arte/objetos';
import { pintarInvocacion } from '../arte/invocacion';
import { DURA_TRAZO, gestoDe, pintarTrazo } from '../arte/trazos';
import { crearAnomalias } from '../combate/combatientes';
import {
  UMBRAL_SELLADO, afinidadConocida, arenaDe, avisaRuptura, avisoRebobinado, buscar, cerrarRonda, crearCombate, debilitada, ejecutarOrden, enPie, vivos,
} from '../combate/motor';
import { anunciar, conPrevias, reanudar, textoFranja, textoLlamada } from '../combate/llamada';
import { disponibles, ordenesLegales, planificarRonda } from '../combate/ordenes';
import { esNoticia, paginasParte, ultimasLineas, type Apunte } from '../combate/parte';
import type { Combatiente, Encuentro, EstadoMotor, Orden } from '../combate/tipos';
import { ACCIONES } from '../datos/acciones';
import { ESPECIES } from '../datos/anomalias';
import { ENCUENTROS } from '../datos/encuentros';
import { ESTADOS, LISTA_ESTADOS } from '../datos/estados';
import { nombreDe } from '../datos/personajes';
import { INVOCACIONES, invocacionPorId } from '../datos/invocaciones';
import { esParaCaidos, sirveEn } from '../datos/objetos';
import { PROTOCOLOS } from '../datos/protocolos';
import { ZONAS } from '../datos/zonas';
import { trasCombate } from '../historia/historia';
import {
  BARRA_ESTADO, FUENTE_MENSAJE, LINEAS_MENSAJE, cajaFranja, cajaInvocacion, cajaParte, celdaContener, celdaInvocar, celdasMenu, detalleAnomalia, etiquetasEstado,
  PIES, estadoPersonaje, geometriaCombate, jefeDe, paginarMensajes, puestosCombate, siguienteCelda, textoInvocacion, tiempoLecturaMensaje,
  tiempoRutina,
  type Caja, type GeometriaCombate, type PuestosCombate,
} from '../combate/interfaz';
import {
  aplicarResultadoCombate, combatientesDesdePartida, dondeDespiertan, invocacionesDe,
  NIVEL_INICIO_ESCALADO, enemigosEscalados, experienciaParaNivel, nivelMedioGrupo,
  type Partida, type ResultadoAplicado,
} from '../progreso/progreso';
import { sesion } from '../progreso/guardado';
import {
  PROFUNDIDAD_PANEL, RESULTADOS_LAYOUT, fraccionExperiencia,
  lineasResumenResultados, lineasSubidaStats, textoBotin, tituloCelda, unaLinea, PANEL, PANEL_CONTENIDO_ANCHO, PANEL_CONTENIDO_X,
} from '../interfaz/paneles';
import { textoAprendido, textoInvocable } from '../interfaz/archivo';
import { porPulsacion } from '../entrada/teclado';
import { MenuPanel } from './menu';
import { alCambiarTamano, vistaDeEscena } from './vistaEscena';

/**
 * Adelanto del hito 4: combate por turnos.
 * Núcleo clásico FF6/Wild Arms (Atacar/Habilidades/Magias/Objetos/
 * Defender/Huir, PV/PM/cordura, orden por agilidad) con el Protocolo y la
 * Contención encima. Todos son figuras animadas (src/arte/figura.ts).
 *
 * Correcciones del playtest en móvil de Javi (2026-12-30): menú en rejilla
 * de celdas grandes para el dedo con feedback al tocar, mensajes que se
 * leen uno a uno y avanzan con toque/tecla (o solos tras dar tiempo de
 * sobra), y HUD de estado en dos líneas para que la cordura no se corte.
 * Las medidas viven en src/combate/interfaz.ts, con tests.
 */

interface ItemMenu {
  texto: string;
  /** Segunda línea pequeña de la celda: coste PM, PV del objetivo, cantidad… */
  detalle?: string;
  activo: boolean;
  /** Rompería un Protocolo que ya se conoce: se marca y el cursor la evita. */
  rompe?: boolean;
  /** Lo que hay que ver: sale en dorado. */
  destaca?: boolean;
  /** Lo que hace Escape. */
  cancela?: boolean;
  alElegir: () => void;
}

/** Lo que la escena del mapa dice al abrir un combate. */
export interface DatosCombate {
  /** Id de src/datos/encuentros.ts. Dónde se vuelve lo decide `trasCombate`. */
  encuentro: string;
}

/** Antes de dar órdenes, para que gastar o guardarse algo sea una decisión. */
const AVISO_REBOBINADO = {
  ahora: '«« Agujas al revés: esta ronda se deshará para el grupo',
  proxima: '« Como en el dibujo: la próxima ronda se deshará',
};

const AVISO_DEVOLUCION = 'El próximo golpe directo vuelve al remitente';
const AVISO_ARENA = 'Último grano: al acabar la ronda se dará la vuelta';
/** La arena que queda y la que ya ha caído, un grano por ronda. */
const COLOR_ARENA = { queda: 0xe6c27a, cae: 0x2b2a2c };

/** Lo que queda a la vista de una anomalía eliminada, y de la que ha perdido los bordes. */
const ALFA_ELIMINADA = 0.18;
const ALFA_BORROSA = 0.5;

const FUENTE = { fontFamily: 'monospace', color: '#e8e3d3' };
/** Con fondo: detrás puede haber una ventana encendida. */
const FUENTE_NOMBRE = { ...FUENTE, fontSize: '9px', backgroundColor: '#0b0e14e0', padding: { x: 2, y: 0 } };

export class EscenaCombate extends Phaser.Scene {
  private encuentro!: Encuentro;
  private geo!: GeometriaCombate;
  private puestos!: PuestosCombate;
  /** Vuelve a pintar lo que haya ahora en el panel: mensaje, menú o resultados. */
  private repintarPanel: (() => void) | null = null;
  private resaltado = '';
  private estado!: EstadoMotor;
  private sprites = new Map<string, Phaser.GameObjects.Container>();
  /** Quienes llevan animaciones propias. */
  private figuras = new Map<string, FiguraCombate>();
  private barrasEnemigo = new Map<string, Phaser.GameObjects.Rectangle>();
  private nombresEnemigo = new Map<string, Phaser.GameObjects.Text>();
  /** Los granos de las que llevan un reloj de arena. */
  private granos = new Map<string, Phaser.GameObjects.Rectangle[]>();
  /** Etiquetas de estados alterados, junto a cada cual. */
  private etiquetas = new Map<string, Phaser.GameObjects.GameObject[]>();
  /** Nombre y las tres cifras. */
  private textosEstado = new Map<string, Phaser.GameObjects.Text[]>();
  private barrasEstado = new Map<string, {
    pv: Phaser.GameObjects.Rectangle; pm: Phaser.GameObjects.Rectangle; cor: Phaser.GameObjects.Rectangle;
  }>();
  /** La última cifra de daño o cura de cada cual. */
  private cifras = new Map<string, Phaser.GameObjects.Text>();
  private cajaMensaje!: Phaser.GameObjects.Text;
  private indicadorAvance!: Phaser.GameObjects.Text;
  /** Resuelve la espera del mensaje en pantalla cuando el jugador toca/pulsa. */
  private avanceMensaje: (() => void) | null = null;
  private textoProtocolo!: Phaser.GameObjects.Text;
  /** Lo que pide la megafonía, en dos líneas en la barra de arriba: se ve con cualquier menú abierto. */
  private franja: { fondo: Phaser.GameObjects.Rectangle; quien: Phaser.GameObjects.Text; que: Phaser.GameObjects.Text } | null = null;
  private barraContencion!: Phaser.GameObjects.Rectangle;
  private textoContencion!: Phaser.GameObjects.Text;
  /** Solo si hay a quién invocar. */
  private invocacion: { barra: Phaser.GameObjects.Rectangle; texto: Phaser.GameObjects.Text } | null = null;
  /** El balanceo de cada anomalía: se para con ella. */
  private menuContenedor!: Phaser.GameObjects.Container;
  private items: ItemMenu[] = [];
  private cursor = 0;
  private columnas = 2;
  /** Volver al personaje anterior desde el menú principal, si lo hay. */
  private atras: (() => void) | null = null;
  private celdasMenu: { fondo: Phaser.GameObjects.Rectangle; texto: Phaser.GameObjects.Text; ancho: number }[] = [];
  private ordenes: Orden[] = [];
  /** Todo lo que ha pasado, para releerlo con «Parte». */
  private apuntes: Apunte[] = [];
  private parte!: MenuPanel;
  private colaGrupo: string[] = [];
  private ocupado = false;
  private terminado = false;
  private partida!: Partida;
  private resultadoAplicado = false;
  /** Resuelve la pantalla de resultados cuando el jugador toca/pulsa. */
  private avanceResultados: (() => void) | null = null;

  /** Lo que delata que se va a rebobinar, además de la cara del Relojero: los papeles del aire. */
  private papeles: Phaser.GameObjects.Image[] = [];
  private avisoReloj!: Phaser.GameObjects.Text;
  /** Vueltas por segundo del minutero: despacio si se acerca, al revés si ya toca. */
  private giro = 0.2;

  constructor() {
    super('combate');
  }

  init(datos: DatosCombate): void {
    this.encuentro = ENCUENTROS[datos.encuentro];
  }

  create(): void {
    // Combate con estado persistente: nivel, equipo, PV/PM/cordura e
    // inventario vienen de la partida guardada; los enemigos escalan en
    // parte si el grupo supera el nivel 10 (ver progreso.ts).
    this.partida = sesion.partida;
    this.resultadoAplicado = false;
    const nivelGrupo = nivelMedioGrupo(this.partida);
    this.estado = crearCombate(
      combatientesDesdePartida(this.partida),
      enemigosEscalados(nivelGrupo, crearAnomalias(this.encuentro.anomalias)),
      this.partida.inventario,
      PROTOCOLOS[this.encuentro.protocolo],
      this.partida.claves.includes(PROTOCOLOS[this.encuentro.protocolo].claveId),
      this.partida.probados,
      invocacionesDe(this.partida).map((i) => i.id),
      { responsable: this.partida.responsable, invocacionLlena: this.encuentro.invocacionLlena },
    );
    this.ordenes = [];
    this.apuntes = [];
    this.llamar();
    this.parte = new MenuPanel(this, () => this.geo.vista);
    crearObjetos(this);
    this.ocupado = false;
    this.terminado = false;
    this.avanceMensaje = null;
    this.avanceResultados = null;
    this.repintarPanel = null;
    this.resaltado = '';
    this.montar();
    alCambiarTamano(this, () => this.montar());
    this.registrarTeclado();
    void this.presentarCombate();
  }

  private async presentarCombate(): Promise<void> {
    const { protocolo, protocoloConocido } = this.estado;
    const cajas = [
      ...paginarMensajes([
        this.encuentro.presentacion,
        protocoloConocido ? `Protocolo: «${protocolo.nombre}».` : 'Aquí rige un Protocolo, y no sabéis cuál.',
      ]),
      protocoloConocido
        ? protocolo.consejo
        : 'Cumplirlo carga la Contención; romperlo la vacía. Fluxor puede descubrirlo con Inspeccionar.',
    ];
    const llamada = textoLlamada(this.estado);
    if (llamada) cajas.push(`${llamada.quien}. ${llamada.que}.`);
    // Lo que costó firmar: que se vea de dónde viene.
    if (this.partida.responsable && this.estado.llamada?.agente === this.partida.responsable) {
      cajas.push(`Responsable registrado: ${nombreDe(this.partida.responsable)}. Por eso le nombran primero.`);
    }
    if (nivelMedioGrupo(this.partida) > NIVEL_INICIO_ESCALADO) {
      cajas.push('Las anomalías notan vuestro nivel y se han hecho más duras. Aun así, lleváis ventaja.');
    }
    // Hasta la primera vez que se contiene una, se explica para qué sirve.
    if (!Object.keys(this.partida.expedientes).length) {
      cajas.push('Contención llena y barra de vida dorada: se puede Contener. Da su expediente, y con varios se aprenden poderes. Eliminar paga más.');
    }
    // Ante un jefe que se puede contener, qué se gana y qué se pierde.
    if (INVOCACIONES.some((i) => this.encuentro.anomalias.includes(i.especie) && !this.partida.expedientes[i.especie])) {
      cajas.push('Un jefe contenido acude luego a ayudaros, una vez por combate. Eliminado, paga más y deja un arma.');
    }
    // Y con uno contenido, cómo se le llama, hasta que se haga una vez.
    const { invocaciones } = this.estado;
    if (invocaciones.length && !this.partida.avisos.includes('invocado')) {
      cajas.push(`${invocaciones.map(jefeDe).join(' o ')} puede acudir, una vez por combate. Su barra sube al cumplir el Protocolo y al recibir golpes, no al darlos.`);
    }
    for (const caja of cajas.flatMap((c) => paginarMensajes([c]))) {
      await this.mostrarMensajeYEsperar(caja);
      if (!this.scene.isActive()) return;
    }
    this.empezarEleccion();
  }

  // ---------- Pintado ----------

  /**
   * Pinta todo a la medida de la pantalla de ahora. Se repite entero al
   * cambiar de tamaño (girar el móvil, pantalla completa): el combate vive
   * en `estado`, aquí no hay nada que perder.
   */
  private montar(): void {
    this.parte.cerrar();
    this.tweens.killAll();
    this.children.removeAll(true);
    this.sprites.clear();
    this.figuras.clear();
    this.barrasEnemigo.clear();
    this.nombresEnemigo.clear();
    this.granos.clear();
    this.etiquetas.clear();
    this.textosEstado.clear();
    this.barrasEstado.clear();
    this.cifras.clear();
    this.papeles = [];
    this.invocacion = null;
    this.franja = null;
    this.celdasMenu = [];
    const vista = vistaDeEscena(this);
    this.geo = geometriaCombate(vista);
    this.puestos = puestosCombate(this.geo, this.estado.enemigos.length);
    this.cameras.main.setSize(vista.ancho, vista.alto).setScroll(vista.izq, vista.arr);
    this.pintarFondo();
    this.pintarCombatientes();
    this.pintarInterfaz();
    this.resaltar(this.resaltado);
    this.repintarPanel?.();
  }

  /** El sitio donde se pelea, compuesto para esta pantalla; en el Archivo, con papeles a la deriva. */
  private pintarFondo(): void {
    const { vista, campo, panelY } = this.geo;
    const sitio = sitioDe(this.partida);
    const postura = this.puestos.mira === 'up' ? 'vertical' : 'apaisado';
    const lamina = (clave: string) => this.textures.get(clave).getSourceImage() as HTMLImageElement;
    const medidas = medidasFondo(FONDOS[sitio][postura], postura, vista.ancho, vista.arr, panelY + 6, this.puestos.horizonte);
    if (this.textures.exists('fondo-batalla')) this.textures.remove('fondo-batalla');
    const lienzo = this.textures.createCanvas('fondo-batalla', medidas.ancho, medidas.alto)!;
    pintarFondoBatalla(lienzo.getContext(), lamina(claveFondo(sitio, postura)), FONDOS[sitio][postura], medidas);
    if (sitio === 'brumalta') {
      const bajoLaBarra = Math.ceil((campo.arr - vista.arr) / medidas.aumento);
      pintarTorre(lienzo.getContext(), lamina(claveTorre(postura)), postura, cuadroTorre(this.partida), medidas.ancho, bajoLaBarra);
    }
    lienzo.refresh();
    this.add.rectangle((vista.izq + vista.der) / 2, (vista.arr + vista.aba) / 2, vista.ancho, vista.alto, 0x0b0e14);
    this.add.image(vista.izq, vista.arr, 'fondo-batalla').setOrigin(0).setScale(medidas.aumento);
    if (sitio !== 'archivo') return;
    // Papeles en el aire, o sobre el agua: van a la deriva en update().
    this.papeles = Array.from({ length: 9 }, (_, i) => this.add
      .image(vista.izq + ((i * 173) % vista.ancho), campo.arr + 16 + ((i * 61) % Math.max(40, campo.aba - campo.arr - 24)), 'papel-sombra')
      .setAngle(i * 40).setAlpha(0.55));
  }

  /** Los papeles: despacio cuando se acerca el rebobinado, al revés cuando llega. */
  update(_ahora: number, delta: number): void {
    sesion.sumarTiempo(delta);
    const paso = (delta / 1000) * this.giro;
    const { vista } = this.geo;
    this.papeles.forEach((p, i) => {
      p.x += paso * (50 + (i % 3) * 22);
      p.angle += paso * 60;
      if (p.x > vista.der + 10) p.x = vista.izq - 10;
      if (p.x < vista.izq - 10) p.x = vista.der + 10;
    });
  }

  private pintarCombatientes(): void {
    // Cada bando, de cara al otro.
    const { anomalias, grupo, escala, mira } = this.puestos;
    this.estado.enemigos.forEach((e, i) => {
      const { x, y } = anomalias[i];
      const c = this.add.container(x, y).setScale(escala);
      const { dibujo } = ESPECIES[e.especie];
      const figura = this.ponerFigura(e.id, dibujo, ladoDe(mira, false), PIES.anomalia, c, i * 3);
      if (e.pv <= 0) figura.caer(true);
      const nombre = this.add.text(0, 38, e.nombre, FUENTE_NOMBRE).setOrigin(0.5);
      const fondo = this.add.rectangle(0, 48, 56, 5, 0x0b0e14).setStrokeStyle(1, 0x9aa5b5);
      const barra = this.add.rectangle(-27, 48, 54, 3, 0xc94f4f).setOrigin(0, 0.5);
      // Por debajo de la marca, se puede sellar.
      const marca = this.add.rectangle(-27 + Math.round(54 * UMBRAL_SELLADO), 48, 1, 7, 0xffc46b);
      c.add([nombre, fondo, barra, marca]);
      const { arena } = ESPECIES[e.especie];
      if (arena) {
        // Debajo de la vida y de su mismo ancho, de un grano a otro un hueco.
        const ancho = (56 - 2 * (arena.cada - 1)) / arena.cada;
        const granos = Array.from({ length: arena.cada }, (_, j) => this.add
          .rectangle(-28 + j * (ancho + 2), 54, ancho, 4, COLOR_ARENA.queda).setOrigin(0, 0.5).setStrokeStyle(1, 0x0b0e14));
        c.add(granos);
        this.granos.set(e.id, granos);
      }
      this.nombresEnemigo.set(e.id, nombre);
      this.sprites.set(e.id, c);
      this.barrasEnemigo.set(e.id, barra);
    });

    this.estado.grupo.forEach((p, i) => {
      const c = this.add.container(grupo[i].x, grupo[i].y).setScale(escala);
      const figura = this.ponerFigura(p.id, p.id, ladoDe(mira, true), PIES.grupo, c, i * 3);
      if (p.pv <= 0) figura.caer(true);
      c.add(this.add.text(0, 30, p.nombre, FUENTE_NOMBRE).setOrigin(0.5));
      this.sprites.set(p.id, c);
    });
  }

  private ponerFigura(id: string, quien: string, lado: Lado, suelo: number, c: Phaser.GameObjects.Container, desfase = 0): FiguraCombate {
    const figura = new FiguraCombate(this, quien, lado, suelo, desfase);
    c.add(figura.objetos);
    this.figuras.set(id, figura);
    return figura;
  }

  private pintarInterfaz(): void {
    const { vista, menu, estado } = this.geo;
    // Barra superior: protocolo y contención.
    this.add.rectangle((vista.izq + vista.der) / 2, vista.arr + 11, vista.ancho, 22, 0x0b0e14, 0.88);
    if (this.estado.protocolo.anuncia) {
      const f = cajaFranja(vista);
      const linea = (y: number, color: string) => this.add.text(f.x + 8, f.y + y, '', { ...FUENTE, fontSize: '10px', color });
      this.franja = {
        fondo: this.add.rectangle(f.x, f.y, f.ancho, f.alto, 0x0b0e14, 0.94).setOrigin(0).setStrokeStyle(1, 0xc9a86a),
        quien: linea(1, '#ffc46b'), que: linea(13, '#e8e3d3'),
      };
    }
    this.textoProtocolo = this.add.text(vista.izq + 8, vista.arr + 4, '', { ...FUENTE, fontSize: '10px', color: '#c9a86a' }).setVisible(!this.estado.protocolo.anuncia);
    this.add.rectangle(vista.der - 70, vista.arr + 11, 128, 14, 0x232838).setStrokeStyle(1, 0xc9a86a);
    this.barraContencion = this.add.rectangle(vista.der - 133, vista.arr + 11, 0, 12, 0x7a5f2e).setOrigin(0, 0.5);
    this.textoContencion = this.add.text(vista.der - 70, vista.arr + 11, '', { ...FUENTE, fontSize: '9px' }).setOrigin(0.5);

    if (this.estado.invocaciones.length) {
      const { x, y, ancho, alto } = cajaInvocacion(this.geo);
      this.add.rectangle(x + ancho / 2, y + alto / 2, ancho, alto, 0x18222b).setStrokeStyle(1, 0x8fd0e0);
      this.invocacion = {
        barra: this.add.rectangle(x + 1, y + alto / 2, 0, alto - 2, 0x3f6f80).setOrigin(0, 0.5),
        texto: this.add.text(x + ancho / 2, y + alto / 2, '', { ...FUENTE, fontSize: '9px' }).setOrigin(0.5),
      };
    }

    const p = cajaParte(vista);
    const botonParte = this.add.rectangle(p.x + p.ancho / 2, p.y + p.alto / 2, p.ancho, p.alto, 0x1a2130)
      .setStrokeStyle(1, 0x4a5468).setInteractive({ useHandCursor: true });
    this.add.text(p.x + p.ancho / 2, p.y + p.alto / 2, 'R Parte', { ...FUENTE, fontSize: '9px' }).setOrigin(0.5);
    let tocado = false;
    botonParte.on('pointerdown', () => { tocado = true; });
    botonParte.on('pointerout', () => { tocado = false; });
    botonParte.on('pointerup', () => { if (tocado) this.abrirParte(); tocado = false; });

    // Caja inferior clásica: mensaje/menú a la izquierda, estado a la derecha.
    const caja = (c: Caja, borde: number) =>
      this.add.rectangle(c.x + c.ancho / 2, c.y + c.alto / 2, c.ancho, c.alto, 0x0b0e14, 0.94).setStrokeStyle(2, borde);
    caja(menu, 0xc9a86a);
    caja(estado, 0x9aa5b5);
    this.cajaMensaje = this.add.text(menu.x + 10, menu.y + 8, '', {
      ...FUENTE, fontSize: `${FUENTE_MENSAJE}px`, wordWrap: { width: menu.ancho - 20 }, lineSpacing: 4,
    });
    this.indicadorAvance = this.add.text(
      menu.x + menu.ancho - 10, menu.y + menu.alto - 16, '▼ toca / E',
      { ...FUENTE, fontSize: '10px', color: '#c9a86a' },
    ).setOrigin(1, 0).setVisible(false);
    this.tweens.add({ targets: this.indicadorAvance, alpha: 0.25, duration: 550, yoyo: true, repeat: -1 });
    this.menuContenedor = this.add.container(0, 0);
    this.avisoReloj = this.add.text(vista.izq + 6, this.geo.campo.arr + 2, '', {
      ...FUENTE, fontSize: '10px', backgroundColor: '#4a2434', padding: { x: 5, y: 2 },
      // Con barra de invocación al lado, en dos líneas.
      wordWrap: this.invocacion ? { width: cajaInvocacion(this.geo).x - vista.izq - 20 } : undefined,
    }).setVisible(false);

    // Nombre, y PV, PM y cordura cada uno encima de su barra. Nada se corta:
    // el ancho está calculado y testeado en interfaz.ts.
    this.estado.grupo.forEach((p, i) => {
      const y = estado.y + 6 + i * Math.floor((estado.alto - 4) / 3);
      const x = estado.x + 6;
      const nombre = this.add.text(x, y, '', { ...FUENTE, fontSize: '10px' });
      const { ancho, paso } = BARRA_ESTADO;
      const cifras = [0, 1, 2].map((j) => this.add.text(x + j * paso, y + 18, '', { ...FUENTE, fontSize: '10px' }).setOrigin(0, 0.5));
      const barras = (['pv', 'pm', 'cor'] as const).map((clave, j) => {
        const bx = x + j * paso;
        this.add.rectangle(bx, y + 27, ancho, 4, 0x232838).setOrigin(0, 0.5);
        const color = clave === 'pv' ? 0x6fbf73 : clave === 'pm' ? 0xb58ad9 : 0x7fa6d9;
        return this.add.rectangle(bx, y + 27, ancho, 4, color).setOrigin(0, 0.5);
      });
      this.textosEstado.set(p.id, [nombre, ...cifras]);
      this.barrasEstado.set(p.id, { pv: barras[0], pm: barras[1], cor: barras[2] });
    });
    this.refrescar();
  }

  private refrescar(): void {
    const { protocolo, protocoloConocido, contencion, ronda } = this.estado;
    this.textoProtocolo.setText(`Protocolo: ${protocoloConocido ? `«${protocolo.nombre}»` : '¿?'} · Ronda ${ronda}`);
    this.pintarFranja();
    this.textoContencion.setText(contencion >= 100 ? 'CONTENCIÓN LLENA' : `Contención ${contencion}%`)
      .setColor(contencion >= 100 ? '#14100c' : '#e8e3d3');
    this.barraContencion.setFillStyle(contencion >= 100 ? 0xffc46b : 0x7a5f2e).width = 126 * (contencion / 100);
    if (this.invocacion) {
      const { invocacion, invocada } = this.estado;
      const llena = invocacion >= 100;
      this.invocacion.texto.setText(textoInvocacion(this.estado)).setColor(llena ? '#14100c' : invocada ? '#7d879b' : '#e8e3d3');
      this.invocacion.barra.setFillStyle(llena ? 0x8fd0e0 : 0x3f6f80).width = 120 * (invocacion / 100);
    }
    const aviso = avisoRebobinado(this.estado, this.partida.pistas.includes('dibujo'));
    this.giro = aviso === 'ahora' ? -0.55 : aviso === 'proxima' ? 0.06 : 0.2;
    const ultimoGrano = this.estado.enemigos.some((e) => arenaDe(this.estado, e)?.quedan === 1);
    const { devolucion } = this.estado;
    this.avisoReloj.setVisible(aviso !== null || ultimoGrano || devolucion)
      .setText(aviso ? AVISO_REBOBINADO[aviso] : ultimoGrano ? AVISO_ARENA : AVISO_DEVOLUCION);
    for (const p of this.estado.grupo) {
      const { nombre, cifras, fuente } = estadoPersonaje(p, this.estado.etiquetados.includes(p.id));
      const color = p.pv <= 0 ? '#6e7686' : p.locura ? '#d98ab5' : '#e8e3d3';
      this.textosEstado.get(p.id)!.forEach((t, i) => {
        t.setText(i === 0 ? nombre : cifras[i - 1]).setColor(color);
        if (i > 0) t.setFontSize(fuente);
      });
      const barras = this.barrasEstado.get(p.id)!;
      barras.pv.width = BARRA_ESTADO.ancho * Math.max(0, p.pv / p.pvMax);
      barras.pm.width = BARRA_ESTADO.ancho * Math.max(0, p.pm / p.pmMax);
      barras.cor.width = BARRA_ESTADO.ancho * Math.max(0, p.cordura / p.corduraMax);
      if (p.pv > 0) this.figuras.get(p.id)?.levantarse();
    }
    for (const e of this.estado.enemigos) {
      const barra = this.barrasEnemigo.get(e.id)!;
      barra.width = 54 * Math.max(0, e.pv / e.pvMax);
      barra.setFillStyle(debilitada(e) || e.sellada ? 0xffc46b : 0xc94f4f);
      const figura = this.figuras.get(e.id);
      figura?.alPaso(aviso === 'ahora' ? -1 : aviso === 'proxima' ? 0.35 : 1);
      if (e.sellada) {
        this.nombresEnemigo.get(e.id)!.setText('CONTENIDA').setColor('#ffc46b');
        figura?.detener();
      }
      this.sprites.get(e.id)?.setAlpha(e.pv <= 0 ? ALFA_ELIMINADA : e.sellada ? 0.7 : 1);
      figura?.difuminar(enPie(e) && e.estados.borroso ? ALFA_BORROSA : 1);
      const quedan = arenaDe(this.estado, e)?.quedan;
      this.granos.get(e.id)?.forEach((g, i) => g
        .setVisible(quedan !== undefined)
        .setFillStyle(i < (quedan ?? 0) ? COLOR_ARENA.queda : COLOR_ARENA.cae));
    }
    for (const c of [...this.estado.grupo, ...this.estado.enemigos]) this.pintarEtiquetas(c);
  }

  /** La megafonía nombra a alguien para esta ronda, si aquí lo hace. Queda en el parte. */
  private llamar(): void {
    const antes = this.estado.llamada;
    this.estado = anunciar(this.estado);
    const { llamada, ronda } = this.estado;
    if (!llamada || llamada === antes) return;
    const { quien, que } = textoLlamada(this.estado)!;
    this.apuntes.push({ ronda, texto: `${quien}. ${que}.` });
  }

  /** A quién nombran y qué le piden: al elegir, contando con lo ya pedido; al resolver, lo que de verdad ha pasado. */
  private pintarFranja(): void {
    const { quien, que } = textoFranja(this.estado, this.ordenes);
    this.franja?.quien.setText(quien);
    this.franja?.que.setText(que);
  }

  /** Cada llamada nueva entra con un guiño: sin sonido también se nota que ha cambiado. */
  private guinarFranja(): void {
    if (!this.franja) return;
    this.tweens.add({ targets: [this.franja.quien, this.franja.que], alpha: { from: 0.1, to: 1 }, duration: 160, repeat: 2 });
  }

  /** Donde empiezan las etiquetas de alguien, sin taparle la cara. */
  private ladoDe({ id }: Combatiente): number {
    return FIGURAS[this.figuras.get(id)!.quien].medio - 4;
  }

  /** «CEG», «MUD»…: a la derecha de quien lo sufre, una debajo de otra. */
  private pintarEtiquetas(c: Combatiente): void {
    const sprite = this.sprites.get(c.id);
    for (const vieja of this.etiquetas.get(c.id) ?? []) vieja.destroy();
    if (!sprite) return;
    this.etiquetas.set(c.id, (enPie(c) ? etiquetasEstado(c, this.estado.etiquetados) : []).flatMap(({ sigla, color, papel }, i) => {
      const [x, y] = [this.ladoDe(c), -22 + i * 12];
      const texto = this.add.text(x + (papel ? 6 : 0), y, sigla, {
        ...FUENTE, fontSize: '8px', backgroundColor: `#${color.toString(16).padStart(6, '0')}`, padding: { x: 2, y: 1 },
        ...(papel && { color: '#2a1a0e' }),
      });
      // La de equipaje: con su punta, su agujero y su cordel hasta la muñeca.
      const piezas = papel ? [
        this.add.line(0, 0, x - 5, y - 1, x + 3, y + 5, 0xe8dcc0).setOrigin(0),
        this.add.triangle(x, y, 6, 0, 6, texto.height, 0, texto.height / 2, color).setOrigin(0),
        this.add.rectangle(x + 5, y + texto.height / 2, 2, 2, 0x2a1a0e), texto,
      ] : [texto];
      sprite.add(piezas);
      return piezas;
    }));
  }

  private mostrarMensaje(texto: string): void {
    this.menuContenedor.removeAll(true);
    this.items = [];
    this.atras = null;
    this.celdasMenu = [];
    this.cajaMensaje.setVisible(true).setText(texto);
  }

  /**
   * Muestra un mensaje y espera a que el jugador lo lea: avanza con un
   * toque en cualquier parte o con E/Enter/Espacio, o solo tras un tiempo
   * de lectura generoso según su longitud. Antes todo el bloque de
   * mensajes pasaba en 1500 ms fijos y se perdía información.
   */
  private mostrarMensajeYEsperar(texto: string, rutina = false): Promise<void> {
    this.repintarPanel = () => {
      this.mostrarMensaje(texto);
      this.indicadorAvance.setVisible(!rutina);
    };
    this.repintarPanel();
    return new Promise((resolve) => {
      let resuelto = false;
      const gracia = rutina ? 150 : 300;
      const listoEn = this.time.now + gracia;
      const terminar = () => {
        // Gracia inicial: ni el toque ni la tecla que eligió la orden
        // anterior (o su repetición al mantenerla) se comen el mensaje.
        if (resuelto || this.time.now < listoEn) return;
        resuelto = true;
        this.avanceMensaje = null;
        this.indicadorAvance.setVisible(false);
        this.input.off('pointerdown', terminar);
        resolve();
      };
      this.avanceMensaje = terminar;
      // Se escucha hasta que valga: con `once`, un toque dentro de la gracia
      // gastaba el oyente y ya no se podía pasar tocando.
      this.input.on('pointerdown', terminar);
      this.time.delayedCall(rutina ? tiempoRutina(texto.split('\n').slice(-2).join(' ')) : tiempoLecturaMensaje(texto), terminar);
    });
  }

  /**
   * Cuenta lo que acaba de pasar. Las noticias se paran a leer, solas; la
   * rutina se va acumulando en la misma caja y pasa sin pedir nada. Todo
   * queda en el parte.
   */
  private async contar(mensajes: string[], noticia: boolean, racha: string[], ronda = this.estado.ronda): Promise<void> {
    if (!mensajes.length) return;
    this.apuntes.push({ ronda, texto: mensajes.join(' ') });
    if (!noticia) {
      racha.push(mensajes.join(' '));
      await this.mostrarMensajeYEsperar(ultimasLineas(racha, this.geo.menu.ancho - 20, FUENTE_MENSAJE, LINEAS_MENSAJE), true);
      return;
    }
    racha.length = 0;
    for (const caja of paginarMensajes(mensajes)) {
      await this.mostrarMensajeYEsperar(caja);
      if (!this.scene.isActive()) return;
    }
  }

  /** El parte del combate, por páginas y empezando por lo último. */
  private abrirParte(pagina = Number.POSITIVE_INFINITY): void {
    if (this.ocupado || this.terminado || this.avanceMensaje) return;
    const paginas = paginasParte(this.apuntes, PANEL_CONTENIDO_ANCHO, 10, 14);
    const n = Math.min(pagina, paginas.length - 1);
    const texto = (y: number, contenido: string, tamano: number, color: string) => this.add.text(PANEL_CONTENIDO_X, y, contenido, {
      ...FUENTE, fontSize: `${tamano}px`, color, lineSpacing: 1,
    }).setDepth(PROFUNDIDAD_PANEL + 2);
    this.parte.montar(() => [
      texto(PANEL.y + 8, `Parte del combate · ${n + 1} de ${paginas.length}`, 13, '#c9a86a'),
      texto(PANEL.y + 30, paginas[n] || 'Aún no ha pasado nada.', 10, '#e8e3d3'),
    ], [
      { texto: 'Cerrar', activo: true, cancela: true, accion: () => this.parte.cerrar() },
      { texto: '← Antes', activo: n > 0, accion: () => this.abrirParte(n - 1) },
      { texto: 'Después →', activo: n < paginas.length - 1, accion: () => this.abrirParte(n + 1) },
    ], [0, 1, 2].map((i) => ({ x: PANEL_CONTENIDO_X + i * 146, y: PANEL.y + PANEL.alto - 34, ancho: 140, alto: 28 })));
  }

  // ---------- Menús ----------

  private mostrarMenu(
    titulo: string, items: ItemMenu[], atras?: { texto: string; accion: () => void }, columnas = 2,
  ): void {
    this.columnas = columnas;
    // El cursor no cae en lo que rompería el Protocolo si hay otra opción.
    const libre = items.findIndex((i) => i.activo && !i.rompe);
    this.cursor = libre >= 0 ? libre : Math.max(0, items.findIndex((i) => i.activo));
    this.repintarPanel = () => this.pintarMenu(titulo, items, atras);
    this.repintarPanel();
  }

  private pintarMenu(titulo: string, items: ItemMenu[], atras?: { texto: string; accion: () => void }): void {
    const { menu } = this.geo;
    this.cajaMensaje.setVisible(false);
    this.indicadorAvance.setVisible(false);
    this.menuContenedor.removeAll(true);
    this.items = items;
    this.atras = atras?.accion ?? null;
    const anchoTitulo = (atras ? this.geo.atras.x : menu.x + menu.ancho - 10) - menu.x - 10;
    const cabecera = this.add.text(menu.x + 10, menu.y + 5, unaLinea(titulo, anchoTitulo, 11), {
      ...FUENTE, fontSize: '11px', color: '#c9a86a',
    });
    this.menuContenedor.add(cabecera);
    if (atras) this.pintarBotonAtras(atras.texto);
    // Rejilla con celdas grandes y separadas: el dedo cae
    // en una opción, no entre dos. Al tocar, la celda se ilumina y la
    // elección se confirma al soltar sobre la misma celda.
    // En el menú principal, Contener ocupa la última fila, con Invocar si lo hay.
    const celdas = celdasMenu(this.geo, items.length, this.columnas, this.columnas === 3 ? items.length - 6 : 0);
    this.celdasMenu = items.map((item, i) => {
      const { x, y, ancho, alto } = celdas[i];
      const fondo = this.add.rectangle(x + ancho / 2, y + alto / 2, ancho, alto, 0x1a2130, 0.95)
        .setStrokeStyle(1, 0x4a5468)
        .setInteractive({ useHandCursor: item.activo });
      const texto = this.add.text(x + ancho / 2, y + alto / 2, '', {
        ...FUENTE, fontSize: '11px', align: 'center', lineSpacing: 1,
      }).setOrigin(0.5);
      let tocada = false;
      fondo.on('pointerover', () => { if (item.activo) { this.cursor = i; this.pintarCursor(); } });
      fondo.on('pointerdown', () => {
        if (!item.activo || this.ocupado) return;
        tocada = true;
        this.cursor = i;
        this.pintarCursor(true);
      });
      fondo.on('pointerout', () => { tocada = false; this.pintarCursor(); });
      fondo.on('pointerup', () => {
        if (tocada && item.activo && !this.ocupado) item.alElegir();
        tocada = false;
      });
      this.menuContenedor.add([fondo, texto]);
      return { fondo, texto, ancho };
    });
    this.pintarCursor();
  }

  /** «← Fluxor»: deshace la orden del personaje anterior. */
  private pintarBotonAtras(texto: string): void {
    const B = this.geo.atras;
    const x = B.x + B.ancho / 2;
    const fondo = this.add.rectangle(x, B.y + B.alto / 2, B.ancho, B.alto, 0x1a2130, 0.95)
      .setStrokeStyle(1, 0x4a5468);
    const rotulo = this.add.text(x, B.y + B.alto / 2, unaLinea(texto, B.ancho - 6, 10), {
      ...FUENTE, fontSize: '10px',
    }).setOrigin(0.5);
    const zona = this.add.zone(x, B.tactilY + B.tactilAlto / 2, B.ancho, B.tactilAlto)
      .setInteractive({ useHandCursor: true });
    let tocada = false;
    zona.on('pointerdown', () => { tocada = true; fondo.setFillStyle(0xffc46b); });
    zona.on('pointerout', () => { tocada = false; fondo.setFillStyle(0x1a2130, 0.95); });
    zona.on('pointerup', () => { if (tocada && !this.ocupado) this.atras?.(); });
    this.menuContenedor.add([fondo, rotulo, zona]);
  }

  private pintarCursor(presionada = false): void {
    this.celdasMenu.forEach((celda, i) => {
      const item = this.items[i];
      const elegida = i === this.cursor && item.activo;
      // Título y detalle recortados a la celda: nada se sale del botón.
      const titulo = item.rompe ? `⚠ ${item.texto}` : item.texto;
      celda.texto.setText(item.detalle
        ? `${tituloCelda(titulo, celda.ancho - 10, celda.fondo.height)}\n${unaLinea(item.detalle, celda.ancho - 10, 9)}`
        : unaLinea(titulo, celda.ancho - 10, 11));
      celda.texto.setFontSize(item.detalle ? '9px' : '11px');
      celda.texto.setColor(elegida ? '#14100c' : !item.activo ? '#7d879b' : item.rompe ? '#d98a7a' : item.destaca ? '#ffc46b' : '#e8e3d3');
      celda.fondo.setFillStyle(
        elegida ? (presionada ? 0xffc46b : 0xc9a86a) : 0x1a2130,
        item.activo ? 0.95 : 0.55,
      );
      celda.fondo.setStrokeStyle(elegida ? 2 : 1, elegida ? 0xffc46b : 0x4a5468);
    });
  }

  private registrarTeclado(): void {
    const kb = this.input.keyboard!;
    const mover = (delta: number) => {
      if (this.parte.abierto) { this.parte.mover(Math.sign(delta)); return; }
      if (!this.items.length || this.ocupado) return;
      for (let n = 0; n < this.items.length; n++) {
        this.cursor = siguienteCelda(this.cursor, delta, this.items.length);
        if (this.items[this.cursor].activo) break;
      }
      this.pintarCursor();
    };
    // Izquierda/derecha cambia de columna, arriba/abajo de fila.
    const flechas: [string[], () => number][] = [
      [['LEFT', 'A'], () => -1], [['RIGHT', 'D'], () => 1],
      [['UP', 'W'], () => -this.columnas], [['DOWN', 'S'], () => this.columnas],
    ];
    for (const [nombres, delta] of flechas) {
      for (const n of nombres) kb.on(`keydown-${n}`, porPulsacion(() => mover(delta())));
    }
    const confirmar = () => {
      if (this.parte.abierto) { this.parte.confirmar(); return; }
      if (this.avanceResultados) { this.avanceResultados(); return; }
      if (this.avanceMensaje) { this.avanceMensaje(); return; }
      if (this.terminado) { this.volverAlMapa(); return; }
      if (this.items.length && !this.ocupado) this.items[this.cursor]?.alElegir();
    };
    for (const n of ['E', 'ENTER', 'SPACE']) kb.on(`keydown-${n}`, porPulsacion(confirmar));
    kb.on('keydown-R', porPulsacion(() => { if (this.parte.abierto) this.parte.cerrar(); else this.abrirParte(); }));
    const cancelar = () => {
      if (this.parte.abierto) { this.parte.cancelar(); return; }
      if (this.ocupado) return;
      const volver = this.items.find((i) => i.cancela);
      if (volver) volver.alElegir();
      else this.atras?.();
    };
    for (const n of ['ESC', 'BACKSPACE']) kb.on(`keydown-${n}`, porPulsacion(cancelar));
  }

  // ---------- Flujo de elección ----------

  private empezarEleccion(): void {
    if (this.ocupado || this.terminado) return;
    this.ordenes = [];
    this.llamar();
    this.refrescar();
    this.guinarFranja();
    this.colaGrupo = vivos(this.estado.grupo).map((p) => p.id);
    this.elegirParaSiguiente();
  }

  private elegirParaSiguiente(): void {
    const actorId = this.colaGrupo.shift();
    if (!actorId) { void this.ejecutarRonda(); return; }
    const actor = buscar(this.estado, actorId)!;
    this.resaltar(actorId);
    this.pintarFranja();
    // Si lo que rompería el Protocolo está dentro de un menú, se dice ya aquí.
    const recuerda = (tipo: 'habilidad' | 'magia' | 'objeto') => {
      const claves = tipo === 'objeto'
        ? this.estado.objetos.map((o) => o.id).filter((id) => sirveEn(id, 'combate'))
        : this.accionesDe(actor, tipo).map((a) => a.clave);
      const malas = claves.filter((clave) => avisaRuptura(this.conOrdenes(), { actorId, tipo, clave })).length;
      return malas ? `⚠ ${malas} de ${claves.length}` : undefined;
    };
    const directa = (clave: string): Pick<ItemMenu, 'texto' | 'activo' | 'rompe' | 'alElegir'> => {
      const { nombre, tipo } = ACCIONES[clave];
      return {
        texto: nombre, activo: true, rompe: avisaRuptura(this.conOrdenes(), { actorId, tipo, clave }),
        alElegir: () => this.elegirObjetivo(actor, clave),
      };
    };
    const items: ItemMenu[] = [
      directa('atacar'),
      { texto: 'Habilidades', detalle: recuerda('habilidad'), activo: true, alElegir: () => this.submenuAcciones(actor, 'habilidad') },
      { texto: 'Magias', detalle: actor.estados.mudez ? 'sin voz' : recuerda('magia'), activo: !actor.estados.mudez, alElegir: () => this.submenuAcciones(actor, 'magia') },
      { texto: 'Objetos', detalle: recuerda('objeto'), activo: true, alElegir: () => this.submenuObjetos(actor) },
      directa('defender'),
      { texto: 'Huir', activo: true, alElegir: () => this.registrarOrden({ actorId, tipo: 'huir', clave: 'huir' }) },
      this.opcionContener(actor),
      ...this.opcionInvocar(actor),
    ];
    const anterior = buscar(this.estado, this.ordenes[this.ordenes.length - 1]?.actorId);
    // Puede dar su orden igual, pero que no cuente con ella.
    const parado = LISTA_ESTADOS.some((e) => actor.estados[e] && ESTADOS[e].pierdeTurno);
    const { llamada, congelada } = this.conOrdenes();
    const nombrado = llamada?.agente === actorId && !congelada;
    this.mostrarMenu(`${actor.nombre} · ${parado ? 'perderá el turno' : nombrado ? 'le nombran' : '¿qué hace?'}`, items, anterior && {
      texto: `← ${anterior.nombre}`,
      accion: () => {
        this.ordenes.pop();
        this.colaGrupo.unshift(anterior.id, actorId);
        this.elegirParaSiguiente();
      },
    }, 3);
  }

  /** El estado, contando con lo que ya se ha pedido esta ronda. */
  private conOrdenes(): EstadoMotor {
    return conPrevias(this.estado, this.ordenes);
  }

  private opcionContener(actor: Combatiente): ItemMenu {
    return {
      ...celdaContener(this.estado, this.ordenes, actor.id),
      destaca: true,
      alElegir: () => {
        const candidatas = this.posibles(actor, 'contener');
        if (candidatas.length === 1) this.registrarOrden(candidatas[0]);
        else this.menuObjetivos(actor, candidatas);
      },
    };
  }

  private opcionInvocar(actor: Combatiente): ItemMenu[] {
    const celda = celdaInvocar(this.estado, this.ordenes, actor.id);
    return celda ? [{ ...celda, destaca: true, alElegir: () => this.submenuInvocar(actor) }] : [];
  }

  /** A quién se llama y qué hace. Con uno solo también se pregunta: es una vez por combate. */
  private submenuInvocar(actor: Combatiente): void {
    const items: ItemMenu[] = this.estado.invocaciones.map((id) => ({
      texto: jefeDe(id),
      detalle: invocacionPorId(id)!.breve,
      activo: this.posibles(actor, id).length > 0,
      alElegir: () => this.elegirObjetivo(actor, id),
    }));
    items.push({ texto: '← Volver', activo: true, cancela: true, alElegir: () => { this.colaGrupo.unshift(actor.id); this.elegirParaSiguiente(); } });
    this.mostrarMenu(`${actor.nombre} · ¿a quién invoca?`, items);
  }

  /**
   * Las órdenes que ese personaje puede dar ahora con esa acción u objeto,
   * una por objetivo. Los menús salen de aquí: lo que no esté, va apagado.
   */
  private posibles(actor: Combatiente, clave: string): Orden[] {
    return ordenesLegales(this.estado, this.ordenes, actor.id).filter((o) => o.clave === clave);
  }

  private accionesDe(actor: Combatiente, tipo: 'habilidad' | 'magia') {
    return actor.acciones.map((clave) => ACCIONES[clave]).filter((a) => a.tipo === tipo);
  }

  private submenuAcciones(actor: Combatiente, tipo: 'habilidad' | 'magia'): void {
    const items: ItemMenu[] = this.accionesDe(actor, tipo).map((def) => ({
      texto: def.nombre,
      detalle: def.costePm ? `${def.costePm} PM · ${def.breve}` : def.breve,
      activo: this.posibles(actor, def.clave).length > 0,
      rompe: avisaRuptura(this.conOrdenes(), { actorId: actor.id, tipo, clave: def.clave }),
      alElegir: () => this.elegirObjetivo(actor, def.clave),
    }));
    items.push({ texto: '← Volver', activo: true, cancela: true, alElegir: () => { this.colaGrupo.unshift(actor.id); this.elegirParaSiguiente(); } });
    this.mostrarMenu(`${actor.nombre} · ${tipo === 'magia' ? 'Magias' : 'Habilidades'}`, items);
  }

  private submenuObjetos(actor: Combatiente): void {
    const items: ItemMenu[] = this.estado.objetos.filter((o) => sirveEn(o.id, 'combate')).map((o) => {
      const quedan = disponibles(this.estado, this.ordenes, o.id);
      const apartados = o.cantidad - quedan;
      const activo = this.posibles(actor, o.id).length > 0;
      const porque = apartados ? ` · ${apartados} ya ${apartados > 1 ? 'pedidos' : 'pedido'}`
        : quedan && !activo && esParaCaidos(o.id) ? ' · nadie ha caído' : '';
      return {
        texto: o.nombre,
        detalle: `×${quedan}${porque}`,
        activo,
        rompe: avisaRuptura(this.conOrdenes(), { actorId: actor.id, tipo: 'objeto', clave: o.id }),
        alElegir: () => this.elegirObjetivo(actor, o.id),
      };
    });
    items.push({ texto: '← Volver', activo: true, cancela: true, alElegir: () => { this.colaGrupo.unshift(actor.id); this.elegirParaSiguiente(); } });
    this.mostrarMenu(`${actor.nombre} · Objetos`, items);
  }

  private elegirObjetivo(actor: Combatiente, clave: string): void {
    const ordenes = this.posibles(actor, clave);
    if (ordenes[0]?.objetivoId) this.menuObjetivos(actor, ordenes);
    else if (ordenes[0]) this.registrarOrden(ordenes[0]);
  }

  private menuObjetivos(actor: Combatiente, ordenes: Orden[]): void {
    const items: ItemMenu[] = ordenes.map((orden) => {
      const o = buscar(this.estado, orden.objetivoId)!;
      return {
        texto: o.nombre,
        detalle: o.esAnomalia
          ? detalleAnomalia(o, afinidadConocida(this.estado, actor, orden.clave, o))
          : `PV ${o.pv}/${o.pvMax} · ${enPie(o) ? `COR ${o.cordura}/${o.corduraMax}` : 'ha caído'}`,
        activo: true,
        destaca: debilitada(o),
        rompe: avisaRuptura(this.conOrdenes(), orden),
        alElegir: () => this.registrarOrden(orden),
      };
    });
    items.push({ texto: '← Volver', activo: true, cancela: true, alElegir: () => { this.colaGrupo.unshift(actor.id); this.elegirParaSiguiente(); } });
    this.mostrarMenu(`${actor.nombre} · ¿objetivo?`, items);
  }

  private registrarOrden(orden: Orden): void {
    this.ordenes.push(orden);
    this.elegirParaSiguiente();
  }

  private resaltar(id: string): void {
    this.resaltado = id;
    for (const [clave, sprite] of this.sprites) {
      const figura = this.figuras.get(clave);
      figura?.destacar(clave === id);
      if (!figura) sprite.setScale(this.puestos.escala * (clave === id ? 1.12 : 1));
    }
  }

  // ---------- Ejecución de la ronda ----------

  private async ejecutarRonda(): Promise<void> {
    this.ocupado = true;
    const racha: string[] = [];
    const turnos = planificarRonda(this.estado, this.ordenes);
    // Desde aquí manda lo que pase, no lo que se pidió: la franja vuelve al estado de verdad.
    this.ordenes = [];
    this.pintarFranja();
    for (const orden of turnos) {
      if (this.estado.resultado !== 'en-curso') break;
      const actor = buscar(this.estado, orden.actorId);
      if (!actor || !enPie(actor)) continue;
      const pvAntes = this.vidas();
      this.resaltar(orden.actorId);
      const { estado, mensajes, actua } = ejecutarOrden(this.estado, orden);
      const noticia = esNoticia(this.estado, estado);
      this.estado = estado;
      this.refrescar();
      this.animarOrden(orden, pvAntes, actua);
      await this.contar(mensajes, noticia, racha);
      if (!this.scene.isActive()) return;
    }

    this.resaltar('');
    if (this.estado.resultado !== 'en-curso') {
      this.ocupado = false;
      this.terminado = true;
      // Aplicar y guardar una sola vez: experiencia ajustada, dinero,
      // subidas de nivel y estado persistente para el siguiente combate.
      let aplicado: ResultadoAplicado | null = null;
      if (!this.resultadoAplicado) {
        this.resultadoAplicado = true;
        // La de la sesión: es la misma, con el tiempo jugado al día.
        aplicado = aplicarResultadoCombate(sesion.partida, this.estado, this.encuentro.nivelZona);
        // Botín, historia y sitio al que se vuelve van en el mismo guardado:
        // recargar en los resultados no repite el combate ni la paga.
        this.partida = trasCombate(aplicado.partida, this.encuentro.id, this.estado);
        sesion.guardar(this.partida);
      }
      if (aplicado) {
        // Pantalla de resultados estilo FF: experiencia, dinero, botín,
        // nivel y barra de experiencia por personaje, y estadísticas que
        // suben antes→después. Avanza con toque o tecla, sin autoavance.
        await this.mostrarResultados(aplicado);
      }
      if (this.scene.isActive()) this.volverAlMapa();
      return;
    }
    const { ronda } = this.estado;
    const pvAntes = this.vidas();
    const { estado, mensajes, deshecha, vueltas } = cerrarRonda(this.estado);
    // La arena que cae se cuenta de pasada; que se dé la vuelta, no.
    const noticia = deshecha || vueltas.length > 0 || esNoticia(this.estado, estado);
    this.estado = reanudar(estado);
    this.refrescar();
    if (deshecha) {
      this.cameras.main.flash(260, 120, 90, 160);
      for (const e of vivos(this.estado.enemigos)) this.figuras.get(e.id)?.hacer('rebobinado');
    }
    // Su gesto de ataque es justo ese: ponerse boca abajo.
    for (const id of vueltas) this.figuras.get(id)?.hacer('ataque');
    if (mensajes.length) {
      this.acusar(pvAntes, false);
      this.animarVidas(pvAntes);
      await this.contar(mensajes, noticia, racha, ronda);
      if (!this.scene.isActive()) return;
    }
    this.ocupado = false;
    this.empezarEleccion();
  }

  /**
   * Pantalla tras combate estilo Final Fantasy: título según la salida,
   * experiencia/dinero/botín, y por personaje nivel (antes→después si
   * sube), experiencia ganada, barra de progreso hacia el siguiente
   * nivel animada y estadísticas que suben. Derrota/huida: versión breve
   * con el mismo panel. Panel opaco en capa alta, botón grande y avance
   * también tocando en cualquier parte o con tecla, tras una gracia
   * inicial para que el toque anterior no se la salte.
   */
  private mostrarResultados(aplicado: ResultadoAplicado): Promise<void> {
    return new Promise((resolve) => {
      let resuelto = false;
      const listoEn = this.time.now + 450;
      const terminar = () => {
        if (resuelto || this.time.now < listoEn) return;
        resuelto = true;
        this.avanceResultados = null;
        this.input.off('pointerdown', terminar);
        resolve();
      };
      this.avanceResultados = terminar;
      this.repintarPanel = () => this.pintarResultados(aplicado, terminar);
      this.repintarPanel();
      // Tocar en cualquier parte también avanza, tras la gracia inicial.
      this.input.on('pointerdown', terminar);
    });
  }

  private pintarResultados(aplicado: ResultadoAplicado, terminar: () => void): void {
    const D = PROFUNDIDAD_PANEL;
    const L = RESULTADOS_LAYOUT;
    const victoria = this.estado.resultado === 'victoria';
    const contenidas = this.estado.enemigos.filter((e) => e.sellada).length;
    const comoAcabo = contenidas === 0 ? 'Eliminación'
      : contenidas === this.estado.enemigos.length ? 'Contención' : 'Contención parcial';
    const titulo = {
      victoria: `VICTORIA · ${comoAcabo}`,
      huida: 'HUIDA',
      derrota: 'DERROTA',
      'en-curso': '',
    }[this.estado.resultado];
    const aprendido = textoAprendido(aplicado.aprendido) || textoInvocable(aplicado.invocaciones);
    const subtitulo = {
      victoria: aprendido ||
        ( contenidas ? 'Expediente cerrado con sello y firma.' : 'No queda nada que archivar.'),
      huida: 'La anomalía sigue donde estaba.',
      derrota: this.estado.resultado === 'derrota' ? dondeDespiertan(this.partida) : '',
      'en-curso': '',
    }[this.estado.resultado];

    const { vista } = this.geo;
    this.add.rectangle(
      (vista.izq + vista.der) / 2, (vista.arr + vista.aba) / 2, vista.ancho, vista.alto, 0x0b0e14, 1,
    ).setDepth(D);
    this.add.rectangle(240, 135, 464, 254, 0x0b0e14, 1)
      .setStrokeStyle(2, 0xc9a86a).setDepth(D + 1);
    this.add.text(24, L.tituloY, titulo, {
      ...FUENTE, fontSize: '16px', color: victoria ? '#ffc46b' : '#d98a7a',
    }).setDepth(D + 2);
    // Cabecera en líneas separadas, una por zona (subtítulo, experiencia,
    // dinero, botín): antes subtítulo y resumen compartían Y y se
    // superponían como texto fantasma (captura de Javi, 2026-12-30).
    this.add.text(24, L.subtituloY, unaLinea(subtitulo, 432, 10), {
      ...FUENTE, fontSize: '10px', color: aprendido ? '#8ad98a' : '#9aa5b5',
    }).setDepth(D + 2);
    const [lineaExperiencia, lineaDinero] = lineasResumenResultados({
      resultado: this.estado.resultado,
      experienciaRecibida: aplicado.experienciaRecibida,
      dineroRecibido: aplicado.dineroRecibido,
      dineroPerdido: aplicado.dineroPerdido,
      cobrador: ZONAS[this.partida.zona].cobrador,
      dineroTotal: this.partida.dinero,
    });
    this.add.text(24, L.experienciaY, lineaExperiencia, {
      ...FUENTE, fontSize: '11px', color: '#e8e3d3',
    }).setDepth(D + 2);
    this.add.text(24, L.dineroY, lineaDinero, {
      ...FUENTE, fontSize: '11px', color: '#e8e3d3',
    }).setDepth(D + 2);
    this.add.text(24, L.botinY, textoBotin(aplicado.botin), {
      ...FUENTE, fontSize: `${L.botinFuente}px`, color: '#c9a86a',
    }).setDepth(D + 2);

    aplicado.detalleGrupo.forEach((detalle, i) => {
      const y = L.filaY + i * L.filaAlto;
      const subio = detalle.nivelDespues > detalle.nivelAntes;
      this.add.image(40, y + 13, claveMapa(detalle.id), fotogramaMapa('down')).setDepth(D + 2);
      const nivelTexto = subio
        ? `${detalle.nombre}  Nv ${detalle.nivelAntes} → ${detalle.nivelDespues}  ¡SUBE DE NIVEL!`
        : `${detalle.nombre}  Nv ${detalle.nivelDespues}`;
      this.add.text(64, y, unaLinea(nivelTexto, L.subidaX - 64, 11), {
        ...FUENTE, fontSize: '11px', color: subio ? '#ffc46b' : '#e8e3d3',
      }).setDepth(D + 2);
      const expTexto = detalle.cayo
        ? 'Cayó en combate: sin experiencia esta vez.'
        : `EXP ${detalle.experienciaDespues}  (+${detalle.experienciaGanada})`
          + `  ·  faltan ${experienciaParaNivel(detalle.nivelDespues + 1) - detalle.experienciaDespues}`;
      this.add.text(64, y + L.filaExp, unaLinea(expTexto, detalle.cayo ? 392 : L.subidaX - 64, 10), {
        ...FUENTE, fontSize: '10px', color: '#9aa5b5',
      }).setDepth(D + 2);
      // Barra de experiencia hacia el siguiente nivel, animada de antes a después.
      const fraccionAntes = fraccionExperiencia(
        detalle.experienciaAntes,
        experienciaParaNivel(detalle.nivelAntes),
        experienciaParaNivel(detalle.nivelAntes + 1),
      );
      const fraccionDespues = fraccionExperiencia(
        detalle.experienciaDespues,
        experienciaParaNivel(detalle.nivelDespues),
        experienciaParaNivel(detalle.nivelDespues + 1),
      );
      this.add.rectangle(L.barraX, y + L.filaBarra, L.barraAncho, L.barraAlto, 0x232838)
        .setOrigin(0, 0.5).setStrokeStyle(1, 0x4a5468).setDepth(D + 2);
      const barra = this.add.rectangle(
        L.barraX + 1, y + L.filaBarra, Math.max(0, (L.barraAncho - 2) * fraccionAntes), L.barraAlto - 2,
        subio ? 0xffc46b : 0xc9a86a,
      ).setOrigin(0, 0.5).setDepth(D + 3);
      this.tweens.add({
        targets: barra,
        width: Math.max(0, (L.barraAncho - 2) * fraccionDespues),
        duration: 700, delay: 250, ease: 'Quad.easeOut',
      });
      lineasSubidaStats(detalle.statsAntes, detalle.statsDespues).forEach((linea, j) => {
        this.add.text(L.subidaX, y + L.filaSubida + j * L.filaSubidaAlto, linea, {
          ...FUENTE, fontSize: '9px', color: '#8ad98a',
        }).setDepth(D + 2);
      });
    });

    const boton = this.add.rectangle(240, L.botonY, L.botonAncho, L.botonAlto, 0xc9a86a, 1)
      .setStrokeStyle(2, 0xffc46b).setDepth(D + 2).setInteractive({ useHandCursor: true });
    this.add.text(240, L.botonY, 'Continuar', {
      ...FUENTE, fontSize: '13px', color: '#14100c',
    }).setOrigin(0.5).setDepth(D + 3);
    // Solo si el toque empezó aquí: el que pasó el último mensaje, si se
    // levantaba tarde, se saltaba los resultados.
    let tocado = false;
    boton.on('pointerdown', () => { tocado = true; boton.setFillStyle(0xffc46b, 1); });
    boton.on('pointerup', () => { if (tocado) terminar(); });
  }

  private vidas(): Map<string, number> {
    return new Map([...this.estado.grupo, ...this.estado.enemigos].map((c) => [c.id, c.pv]));
  }

  /**
   * Quién, a quién y qué. Quien tiene animación para eso la hace desde su
   * sitio; sin ella, o si es una anomalía, el que golpea se echa encima. Con
   * el turno perdido solo se ve lo que le haya pasado.
   */
  private animarOrden(orden: Orden, pvAntes: Map<string, number>, actua: boolean): void {
    const actor = buscar(this.estado, orden.actorId);
    const desde = this.sprites.get(orden.actorId);
    if (orden.tipo === 'invocar' && this.estado.invocada === orden.clave) {
      const { vista, campo } = this.geo;
      const alto = campo.aba - campo.arr;
      pintarInvocacion(
        this, ESPECIES[invocacionPorId(orden.clave)!.especie].dibujo,
        { x: (vista.izq + vista.der) / 2, y: campo.arr + alto * 0.55 }, { x: vista.izq, y: campo.arr, ancho: vista.ancho, alto },
        this.puestos.escala, this.puestos.mira,
      );
    }
    const gesto = actua ? gestoDe(orden) : null;
    const figura = this.figuras.get(orden.actorId);
    const anima = figura !== undefined && haceGesto(figura.quien, gesto?.trazo);
    if (anima) figura.hacer('ataque');
    if (desde && actor && actua && (!anima || actor.esAnomalia)) {
      const golpe = gesto?.trazo === 'golpe';
      this.tweens.add(golpe
        ? { targets: desde, [this.puestos.mira === 'up' ? 'y' : 'x']: `${actor.esAnomalia ? '+' : '-'}=18`, duration: 130, yoyo: true }
        : { targets: desde, y: desde.y - 4, duration: 130, yoyo: true });
    }
    if (gesto && desde) {
      for (const id of this.objetivosDe(orden, pvAntes)) {
        const hasta = this.sprites.get(id);
        if (hasta) pintarTrazo(this, gesto, desde, hasta, this.puestos.escala);
      }
    }
    this.acusar(pvAntes, true);
    // El número sale cuando llega el golpe, no antes.
    this.time.delayedCall(DURA_TRAZO / 3, () => this.animarVidas(pvAntes));
  }

  /** Quien encaja un golpe lo acusa y quien cae, cae. Lo que deshace un rebobinado no es un golpe. */
  private acusar(pvAntes: Map<string, number>, golpe: boolean): void {
    for (const [id, figura] of this.figuras) {
      const c = buscar(this.estado, id)!;
      const antes = pvAntes.get(id) ?? c.pv;
      if (c.pv > 0) {
        if (golpe && c.pv < antes) figura.hacer('dano');
      } else if (antes > 0) {
        figura.caer();
        // Las anomalías, además, se desvanecen.
        const sprite = this.sprites.get(id)!;
        if (c.esAnomalia) this.tweens.add({ targets: sprite.setAlpha(1), alpha: ALFA_ELIMINADA, delay: 350, duration: 900 });
      }
    }
  }

  /** A quién llega una orden: su objetivo, él mismo o, si es de grupo, todo su lado. */
  private objetivosDe({ actorId, objetivoId, clave, tipo }: Orden, pvAntes: Map<string, number>): string[] {
    if (objetivoId) return [objetivoId];
    const { grupo, enemigos } = this.estado;
    const esAnomalia = enemigos.some((e) => e.id === actorId);
    const alcance = tipo === 'objeto' ? undefined : ACCIONES[clave]?.objetivo;
    if (alcance !== 'enemigos' && alcance !== 'grupo') return [actorId];
    return ((alcance === 'enemigos') === esAnomalia ? grupo : enemigos)
      .filter((c) => (pvAntes.get(c.id) ?? 0) > 0 && !c.sellada).map((c) => c.id);
  }

  private animarVidas(pvAntes: Map<string, number>): void {
    for (const c of [...this.estado.grupo, ...this.estado.enemigos]) {
      const diferencia = (pvAntes.get(c.id) ?? c.pv) - c.pv;
      if (diferencia === 0) continue;
      const sprite = this.sprites.get(c.id);
      if (!sprite) continue;
      // Quien pasa los mensajes deprisa no amontona una cifra sobre otra.
      this.cifras.get(c.id)?.destroy();
      const texto = this.add.text(sprite.x, Math.max(this.geo.campo.arr + 48, sprite.y - 44), diferencia > 0 ? `-${diferencia}` : `+${-diferencia}`, {
        ...FUENTE, fontSize: '14px', color: diferencia > 0 ? '#ff8a7a' : '#8ad98a', stroke: '#0b0e14', strokeThickness: 4,
      }).setOrigin(0.5);
      this.cifras.set(c.id, texto);
      this.tweens.add({ targets: texto, y: texto.y - 22, alpha: 0, duration: 900, onComplete: () => texto.destroy() });
      if (diferencia > 0) this.tweens.add({ targets: sprite, x: sprite.x + 4, duration: 50, yoyo: true, repeat: 3 });
    }
  }

  private volverAlMapa(): void {
    this.scene.start('mapa');
  }
}
