import Phaser from 'phaser';
import { pintarRetrato } from '../arte/retrato';
import { RANURAS, piezaPorId, type RanuraEquipo } from '../datos/equipo';
import { OBJETOS, objetoPorId } from '../datos/objetos';
import { RESPONSABLE } from '../datos/guion-clasificadora';
import { nombreDe } from '../datos/personajes';
import { ZONAS, type Servicios } from '../datos/zonas';
import { fichasArchivo, fichasCaso, fichasTecnicas, proximaTecnica } from '../interfaz/archivo';
import { fichasBolsa, fichasDestino, lineaEstadisticas, lineaNivel, lineaRecursos, lineasPrueba } from '../interfaz/bolsa';
import { compararPieza, fichasPiezas, ranurasDe, type FichaPieza } from '../interfaz/equipo';
import {
  CAMBIO_LAYOUT, CASO_LAYOUT, FICHA_LAYOUT, GRUPO_LAYOUT, PANEL, PANEL_CONTENIDO_ANCHO, PANEL_CONTENIDO_X, PROFUNDIDAD_PANEL,
  ajustarTexto, anchoCambio, botonesAbajo, celdasEquipo, unaLinea,
} from '../interfaz/paneles';
import { usarObjeto } from '../progreso/bolsa';
import { TEXTO_BORRAR, sesion } from '../progreso/guardado';
import {
  PRECIO_POSADA, cansados, comprarObjeto, descansarEnPosada, estadisticasDe, precioPara, regateo, reposarEnSilla,
  type Partida, type PersonajeGuardado,
} from '../progreso/progreso';
import { objetivo } from '../historia/historia';
import type { ItemPanel, MenuPanel } from './menu';

const [CLARO, GRIS, ORO, AVISO] = ['#e8e3d3', '#9aa5b5', '#c9a86a', '#ffc46b'];
const TONOS = { sube: '#9fd08a', baja: '#e08a7a' };

/**
 * Los menús que se abren andando: Grupo, tienda y posada.
 *
 * Los que llevan `nombre` recuerdan dónde se dejó el cursor: volver atrás
 * deja en la misma persona, la misma pieza y la misma página. Lo que cambia
 * algo que no se deshace solo (una pieza, un objeto) se enseña antes.
 */
export class MenusMapa {
  /** ¿Lo que hay abierto es la pantalla de Grupo o algo de dentro? */
  enGrupo = false;

  constructor(
    private escena: Phaser.Scene,
    private menu: MenuPanel,
    private guardar: (partida: Partida) => void,
    private salir: (escena: 'arranque' | 'intro') => void,
  ) {}

  private get partida(): Partida { return sesion.partida; }
  private get servicios(): Servicios { return ZONAS[this.partida.zona].servicios; }
  private persona(id: string): PersonajeGuardado { return this.partida.grupo.find((p) => p.id === id)!; }

  private texto(x: number, y: number, contenido: string, tamano: number, color: string, separacion = 1): Phaser.GameObjects.Text {
    return this.escena.add.text(x, y, contenido, {
      fontFamily: 'monospace', fontSize: `${tamano}px`, color, lineSpacing: separacion,
    }).setDepth(PROFUNDIDAD_PANEL + 2);
  }

  /** Desde el mapa: se empieza por el principio. */
  abrirTienda(): void {
    this.menu.olvidar();
    this.tienda();
  }

  private tienda(): void {
    const descuento = Math.round(regateo(this.partida) * 100);
    const { nombre, telon, saludo } = this.servicios.tienda;
    const mensaje = saludo
      + (descuento ? ` Vuestro carisma rebaja un ${descuento} % los precios.` : '');
    this.menu.mostrar(`${nombre} · ${this.partida.dinero} monedas`, mensaje, [
      { texto: 'Objetos', detalle: 'Pociones y tónicos', activo: true, accion: () => this.tiendaObjetos() },
      { texto: 'Equipo', detalle: 'Armas, protecciones y sellos', activo: true, accion: () => this.abrirEquipo(true) },
      { texto: 'Salir', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ], { nombre: 'tienda', telon });
  }

  private tiendaObjetos(mensaje = ''): void {
    const items: ItemPanel[] = OBJETOS.filter((o) => o.uso !== 'caso').map((articulo) => {
      const cantidad = this.partida.inventario.find((o) => o.id === articulo.id)?.cantidad ?? 0;
      const precio = precioPara(this.partida, articulo.precio);
      return {
        texto: `${articulo.nombre} · ${precio}`,
        detalle: `Tenéis ${cantidad}. ${articulo.descripcion}`,
        activo: this.partida.dinero >= precio,
        accion: () => {
          const r = comprarObjeto(this.partida, articulo.id);
          this.guardar(r.partida);
          this.tiendaObjetos(r.mensaje);
        },
      };
    });
    items.push({ texto: '← Volver', activo: true, cancela: true, accion: () => this.tienda() });
    this.menu.mostrar(`Objetos · ${this.partida.dinero} monedas`, mensaje || this.servicios.tienda.generos, items,
      { inicio: mensaje ? 'sigue' : 'primera', telon: this.servicios.tienda.telon });
  }

  // ---------- Equipo ----------

  /** A quién y qué ranura, en la misma pantalla. En la tienda además se compra. */
  private abrirEquipo(enTienda: boolean, personajeId = this.partida.grupo[0].id): void {
    const { grupo } = this.partida;
    const personas: ItemPanel[] = grupo.map((p) => ({
      texto: `${p.id === personajeId ? '▸ ' : ''}${nombreDe(p.id)}`, detalle: `Nv ${p.nivel} · PV ${p.pv}/${estadisticasDe(p).pvMax}`, activo: true,
      accion: () => this.abrirEquipo(enTienda, p.id),
    }));
    const ranuras: ItemPanel[] = ranurasDe(this.persona(personajeId)).map((r) => ({
      texto: r.texto, detalle: r.detalle, activo: true, accion: () => this.elegirPieza(personajeId, r.ranura, enTienda),
    }));
    this.menu.montar(() => [
      this.texto(PANEL_CONTENIDO_X, GRUPO_LAYOUT.tituloY, `Equipo de ${nombreDe(personajeId)}${enTienda ? ` · ${this.partida.dinero} monedas` : ''}`, 14, ORO),
      this.texto(PANEL_CONTENIDO_X, GRUPO_LAYOUT.tituloY + 20, unaLinea(lineaEstadisticas(this.persona(personajeId)), PANEL_CONTENIDO_ANCHO, 10), 10, CLARO),
      this.texto(PANEL_CONTENIDO_X, GRUPO_LAYOUT.tituloY + 34,
        enTienda ? 'A la izquierda, a quién. A la derecha, qué se le cambia.' : 'Cambiar es gratis: lo que sobra va a la bolsa.', 9, GRIS),
    ], [
      ...personas.flatMap((p, i) => [p, ranuras[i]]),
      { texto: '← Volver', activo: true, cancela: true, accion: () => (enTienda ? this.tienda() : this.grupo()) },
    ], celdasEquipo(personas.length, ranuras.length), { nombre: `equipo-${enTienda}` });
  }

  private elegirPieza(personajeId: string, ranura: RanuraEquipo, enTienda: boolean, mensaje = ''): void {
    const items: ItemPanel[] = fichasPiezas(this.partida, personajeId, ranura, enTienda).map((f) => ({
      texto: f.texto, detalle: f.detalle, activo: f.gesto !== null, info: f.detalle.startsWith('Puesta'),
      accion: () => this.confirmarPieza(f, personajeId, ranura, enTienda),
    }));
    items.push({ texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirEquipo(enTienda, personajeId) });
    this.menu.mostrar(`${RANURAS[ranura]} de ${nombreDe(personajeId)}${enTienda ? ` · ${this.partida.dinero} monedas` : ''}`,
      mensaje || (enTienda ? 'Antes de pagar se ve qué cambia. Las demás se guardan.'
        : 'Una de cada. Ninguna es la mejor para todo.'), items, { nombre: `piezas-${enTienda}-${personajeId}-${ranura}` });
  }

  /** Antes y después, de verdad: lo que se enseña es lo que se guarda al confirmar. */
  private confirmarPieza(ficha: FichaPieza, personajeId: string, ranura: RanuraEquipo, enTienda: boolean): void {
    const cambio = compararPieza(this.partida, ficha.id, personajeId, ficha.gesto!);
    const volver = (mensaje = '') => this.elegirPieza(personajeId, ranura, enTienda, mensaje);
    if (!cambio) { volver(); return; }
    const L = CAMBIO_LAYOUT;
    const ancho = anchoCambio(cambio.agentes.length);
    const precio = precioPara(this.partida, piezaPorId(ficha.id)!.precio);
    const queHace = {
      comprar: `Cuesta ${precio} y tenéis ${this.partida.dinero}. Se pone al comprarla.`,
      poner: 'Es vuestra: cambiar es gratis.',
      pasar: 'Hay una sola unidad: cambian los dos a la vez.',
    }[ficha.gesto!];
    this.menu.montar(() => [
      this.texto(PANEL_CONTENIDO_X, L.tituloY, ficha.texto, 14, ORO),
      this.texto(PANEL_CONTENIDO_X, L.avisoY, unaLinea(queHace, PANEL_CONTENIDO_ANCHO, 10), 10, CLARO),
      ...cambio.agentes.flatMap((a, i) => {
        const x = PANEL_CONTENIDO_X + i * (ancho + L.hueco);
        let y = L.columnaY;
        const pon = (contenido: string, color: string, tamano = 10) => {
          const t = this.texto(x, y, ajustarTexto(contenido, ancho, tamano), tamano, color);
          y += L.linea * t.text.split('\n').length;
          return t;
        };
        return [
          pon(a.nombre, ORO, 11), pon(`Deja: ${a.sale}`, GRIS), pon(`Lleva: ${a.entra}`, CLARO),
          ...(a.renglones.length ? a.renglones.map((r) => pon(r.texto, TONOS[r.tono])) : [pon('Sus cifras no cambian.', GRIS)]),
          ...a.avisos.map((t) => pon(t, AVISO, 9)),
        ];
      }),
    ], [
      {
        texto: ficha.gesto === 'comprar' ? `Comprar y poner · ${precio}` : ficha.gesto === 'pasar' ? `Pasar a ${nombreDe(personajeId)}` : 'Poner',
        activo: true, accion: () => { this.guardar(cambio.partida); volver(cambio.mensaje); },
      },
      { texto: '← Cancelar', detalle: 'No cambia nada', activo: true, cancela: true, accion: () => volver() },
    ], botonesAbajo(2, 2));
  }

  // ---------- Objetos ----------

  /** La bolsa, desde cualquier sitio: qué, a quién, qué haría y usar. */
  private abrirObjetos(): void {
    const fichas = fichasBolsa(this.partida);
    this.menu.mostrar('Objetos · La bolsa', fichas.some((f) => f.activo) ? 'Es de los tres. ¿Qué se usa?'
      : 'No queda nada. En la tienda hay, y en los armarios a veces.', [
      ...fichas.map((f) => ({ ...f, accion: () => this.elegirDestino(f.id) })),
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.grupo() },
    ], { nombre: 'objetos' });
  }

  private elegirDestino(objetoId: string, mensaje = ''): void {
    const { nombre, descripcion } = objetoPorId(objetoId)!;
    const cantidad = this.partida.inventario.find((o) => o.id === objetoId)!.cantidad;
    this.menu.mostrar(`${nombre} ×${cantidad}`, mensaje || `${descripcion} ¿A quién?`, [
      ...fichasDestino(this.partida, objetoId).map((f) => ({ ...f, info: true, accion: () => this.confirmarObjeto(objetoId, f.id) })),
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirObjetos() },
    ], { nombre: `destino-${objetoId}` });
  }

  private confirmarObjeto(objetoId: string, personajeId: string): void {
    const { nombre } = objetoPorId(objetoId)!;
    const cantidad = this.partida.inventario.find((o) => o.id === objetoId)!.cantidad;
    this.menu.mostrar(`${nombre} para ${nombreDe(personajeId)}`, [
      ...lineasPrueba(this.partida, objetoId, personajeId), `Hay ${cantidad}: ${cantidad > 1 ? `quedarían ${cantidad - 1}` : 'es la última unidad'}.`,
    ].join(' · '), [
      {
        texto: 'Usar', detalle: 'Gasta una unidad', activo: true,
        accion: () => {
          // Se comprueba otra vez al gastar: lo que valga es lo de ahora.
          const r = usarObjeto(this.partida, objetoId, personajeId);
          if (r.usado) this.guardar(r.partida);
          this.elegirDestino(objetoId, r.mensaje + (sesion.soloEnSesion ? ' Solo en esta sesión.' : ''));
        },
      },
      { texto: '← Cancelar', detalle: 'No gasta nada', activo: true, cancela: true, accion: () => this.elegirDestino(objetoId) },
    ]);
  }

  // ---------- Descanso ----------

  abrirPosada(mensaje = ''): void {
    const { nombre, telon, dormir, saludo, gratis } = this.servicios.descanso;
    const sinBlanca = this.partida.dinero < PRECIO_POSADA && cansados(this.partida);
    const recibe = sinBlanca ? gratis.saludo : `${saludo[this.partida.desenlace ?? 'antes']} Restaura PV, PM y cordura.`;
    const estado = this.partida.grupo.map((p) => {
      const s = estadisticasDe(p);
      return `${nombreDe(p.id)} ${p.pv}/${s.pvMax}`;
    }).join(' · ');
    this.menu.mostrar(`${nombre} · ${this.partida.dinero} monedas`, mensaje || recibe, [
      {
        texto: `${dormir} · ${PRECIO_POSADA}`,
        detalle: `PV: ${estado}`,
        activo: this.partida.dinero >= PRECIO_POSADA,
        accion: () => {
          const r = descansarEnPosada(this.partida);
          this.guardar(r.partida);
          this.abrirPosada(r.mensaje);
        },
      },
      // Quien se queda sin monedas ni vida siempre puede volver a intentarlo.
      ...(sinBlanca ? [{
        texto: `${gratis.nombre} · gratis`,
        detalle: gratis.detalle,
        activo: true,
        accion: () => {
          const r = reposarEnSilla(this.partida);
          this.guardar(r.partida);
          this.abrirPosada(r.mensaje);
        },
      }] : []),
      { texto: 'Salir', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ], { inicio: mensaje ? 'sigue' : 'primera', telon });
  }

  // ---------- Grupo ----------

  /** Desde el mapa: se empieza por el principio. */
  abrirGrupo(): void {
    this.menu.olvidar();
    this.grupo();
  }

  private grupo(): void {
    const L = GRUPO_LAYOUT;
    const { grupo, dinero, combatesGanados, inventario } = this.partida;
    const items: ItemPanel[] = [
      { texto: 'Equipo', detalle: 'Ver y cambiar', activo: true, accion: () => this.abrirEquipo(false) },
      { texto: 'Objetos', detalle: `${inventario.reduce((s, o) => s + o.cantidad, 0)} en la bolsa`, activo: true, accion: () => this.abrirObjetos() },
      { texto: 'Agentes', detalle: 'Ficha, técnicas', activo: true, accion: () => this.abrirFicha() },
      { texto: 'El caso', detalle: 'Pistas', activo: true, accion: () => this.abrirCaso() },
      { texto: 'Archivo', detalle: 'Expedientes', activo: true, accion: () => this.abrirArchivo() },
      { texto: 'Partida', detalle: 'Título, borrar', activo: true, accion: () => this.abrirPartida() },
      { texto: 'Cerrar', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ];
    this.menu.montar(() => [
      this.texto(PANEL_CONTENIDO_X, L.tituloY, 'Grupo · Expediente 0', 14, ORO),
      ...grupo.flatMap((p, i) => {
        const y = L.filaY + i * L.filaAlto;
        return [
          ...pintarRetrato(this.escena, p.id, { x: PANEL_CONTENIDO_X, y, ancho: L.retrato, alto: L.retrato }, PROFUNDIDAD_PANEL + 2),
          this.texto(L.textoX, y + 2, `${nombreDe(p.id)} · ${lineaNivel(p)}`, 11, CLARO),
          this.texto(L.textoX, y + 2 + L.linea2, p.pv > 0 ? lineaRecursos(p) : `${lineaRecursos(p)} · Fuera de combate`, 11, p.pv > 0 ? GRIS : AVISO),
        ];
      }),
      this.texto(PANEL_CONTENIDO_X, L.pieY, `${dinero} monedas · Combates ganados: ${combatesGanados}`, 10, CLARO),
      sesion.soloEnSesion
        ? this.texto(PANEL_CONTENIDO_X, L.guardadaY, 'Solo en esta sesión: el navegador no deja guardar. Al cerrar, se pierde.', 9, AVISO)
        : this.texto(PANEL_CONTENIDO_X, L.guardadaY, 'Partida guardada automáticamente en este dispositivo.', 9, GRIS),
    ], items, botonesAbajo(items.length), { nombre: 'grupo' });
    this.enGrupo = true;
  }

  /** Todo lo de una persona: cifras, lo que lleva puesto y lo que sabe. */
  private abrirFicha(personajeId = this.partida.grupo[0].id): void {
    const L = FICHA_LAYOUT;
    const { grupo } = this.partida;
    const p = this.persona(personajeId);
    const siguiente = grupo[(grupo.indexOf(p) + 1) % grupo.length].id;
    this.menu.montar(() => [
      this.texto(PANEL_CONTENIDO_X, L.tituloY, nombreDe(p.id), 14, ORO),
      ...pintarRetrato(this.escena, p.id, L.retrato, PROFUNDIDAD_PANEL + 2),
      ...[lineaNivel(p), lineaRecursos(p), lineaEstadisticas(p), proximaTecnica(p)]
        .map((linea, i) => this.texto(L.textoX, L.textoY + i * L.linea, linea, i ? 10 : 11, i < 3 ? CLARO : GRIS)),
      // Lo que firmó en la consigna sigue pendiente hasta que le nombren.
      ...(this.partida.responsable === p.id ? [this.texto(L.textoX, L.textoY + 4 * L.linea, RESPONSABLE, 10, AVISO)] : []),
      ...ranurasDe(p).flatMap((r, i) => [
        this.texto(PANEL_CONTENIDO_X, L.piezasY + i * L.piezaAlto, r.texto, 11, ORO),
        this.texto(PANEL_CONTENIDO_X, L.piezasY + i * L.piezaAlto + 14, r.detalle, 9, GRIS),
      ]),
    ], [
      { texto: 'Equipo', detalle: 'Cambiar piezas', activo: true, accion: () => this.abrirEquipo(false, p.id) },
      { texto: 'Técnicas', detalle: 'Qué sabe hacer', activo: true, accion: () => this.abrirTecnicas(p.id) },
      { texto: `${nombreDe(siguiente)} →`, detalle: 'Su ficha', activo: true, accion: () => this.abrirFicha(siguiente) },
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.grupo() },
    ], botonesAbajo(4), { nombre: 'ficha' });
  }

  /** Lo averiguado en la zona y lo que falta. Las reglas de cada anomalía van aparte, en Archivo. */
  private abrirCaso(pagina = 0): void {
    const { bloqueY, bloqueAlto, porPagina } = CASO_LAYOUT;
    const fichas = fichasCaso(this.partida);
    const paginas = Math.ceil(fichas.length / porPagina);
    const texto = (y: number, contenido: string, tamano: number, color: string) =>
      this.texto(PANEL_CONTENIDO_X, y, contenido, tamano, color);
    this.menu.montar(() => [
      texto(CASO_LAYOUT.tituloY, `El caso de ${ZONAS[this.partida.zona].nombre}`, 14, '#c9a86a'),
      texto(CASO_LAYOUT.objetivoY, unaLinea(`Ahora: ${objetivo(this.partida)}`, PANEL_CONTENIDO_ANCHO, 10), 10, '#ffd98a'),
      ...fichas.slice(pagina * porPagina, (pagina + 1) * porPagina).flatMap((f, i) => {
        const y = bloqueY + i * bloqueAlto;
        return [
          texto(y, f.texto, 11, f.pendiente ? '#77819a' : '#e8e3d3'),
          texto(y + 14, ajustarTexto(f.detalle, PANEL_CONTENIDO_ANCHO, 10, 2), 10, f.pendiente ? '#77819a' : '#9aa5b5'),
        ];
      }),
    ], [
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.grupo() },
      ...(paginas > 1 ? [{
        texto: 'Más →', detalle: `${pagina + 1} de ${paginas}`, activo: true, accion: () => this.abrirCaso((pagina + 1) % paginas),
      }] : []),
    ], botonesAbajo(paginas > 1 ? 2 : 1), { nombre: 'caso', pagina });
  }

  private abrirTecnicas(personajeId: string): void {
    this.menu.mostrar(`Técnicas de ${nombreDe(personajeId)}`, 'Se aprenden al subir de nivel y con los expedientes.', [
      ...fichasTecnicas(this.partida, personajeId)
        .map((f) => ({ ...f, activo: false, info: !f.pendiente, accion: () => {} })),
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirFicha(personajeId) },
    ]);
  }

  /** Lo aprendido: expedientes, poderes que faltan y reglas conocidas. */
  private abrirArchivo(): void {
    this.menu.mostrar('Archivo · Expedientes y Protocolos',
      'Contener una anomalía deja su expediente, y con varios se aprende un poder. Un jefe, además, acude cuando se le invoca.', [
        ...fichasArchivo(this.partida).map((f) => ({ ...f, activo: false, info: true, accion: () => {} })),
        { texto: '← Volver', activo: true, cancela: true, accion: () => this.grupo() },
      ], { telon: 'vagon-archivo' });
  }

  private abrirPartida(): void {
    this.menu.mostrar('Partida', sesion.soloEnSesion
      ? 'El navegador no deja guardar: lo jugado dura hasta que se cierre la página.'
      : 'Se guarda sola, cada vez que pasa algo.', [
      { texto: 'Volver al título', detalle: 'Se sigue luego desde aquí', activo: true, accion: () => { this.salir('arranque'); } },
      { texto: 'Borrar la partida', detalle: 'Empezar de cero', activo: true, accion: () => this.confirmarBorrar() },
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.grupo() },
    ]);
  }

  private confirmarBorrar(): void {
    this.menu.mostrar('¿Borrar la partida?', TEXTO_BORRAR, [
      {
        texto: 'Sí, empezar de cero', activo: true,
        accion: () => {
          sesion.empezarDeCero();
          this.salir('intro');
        },
      },
      { texto: 'No, conservar', activo: true, cancela: true, accion: () => this.abrirPartida() },
    ], { inicio: 'cancelar' });
  }
}
