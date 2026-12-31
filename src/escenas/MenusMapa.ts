import Phaser from 'phaser';
import { RANURAS, piezaPorId, type RanuraEquipo } from '../datos/equipo';
import { PUEBLO } from '../datos/guion';
import { OBJETOS } from '../datos/objetos';
import { nombreDe } from '../datos/personajes';
import { fichasArchivo, fichasCaso, fichasTecnicas, proximaTecnica } from '../interfaz/archivo';
import { fichasPiezas } from '../interfaz/equipo';
import {
  CASO_LAYOUT, GRUPO_LAYOUT, PANEL_CONTENIDO_ANCHO, PANEL_CONTENIDO_X, PROFUNDIDAD_PANEL, ajustarTexto, unaLinea,
} from '../interfaz/paneles';
import { TEXTO_BORRAR, sesion } from '../progreso/guardado';
import {
  PRECIO_POSADA, cansados, comprarEquipo, comprarObjeto, descansarEnPosada, estadisticasDe, experienciaParaNivel,
  ponerPieza, precioPara, regateo, reposarEnSilla, type Partida,
} from '../progreso/progreso';
import { objetivo } from '../historia/historia';
import type { Caja, ItemPanel, MenuPanel } from './menu';

/** Los menús que se abren andando: Grupo, tienda y posada. */
export class MenusMapa {
  /** ¿Lo que hay abierto es la pantalla de Grupo o algo de dentro? */
  enGrupo = false;

  constructor(
    private escena: Phaser.Scene,
    private menu: MenuPanel,
    private guardar: (partida: Partida) => void,
    private salir: (escena: 'arranque' | 'mapa') => void,
  ) {}

  private get partida(): Partida { return sesion.partida; }

  abrirTienda(): void {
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
          this.guardar(r.partida);
          this.tiendaObjetos(r.mensaje);
        },
      };
    });
    items.push({ texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirTienda() });
    this.menu.mostrar(`Objetos · ${this.partida.dinero} monedas`, mensaje || 'Consumibles para el archivo inundado.', items,
      { inicio: mensaje ? 'sigue' : 'primera' });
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
        this.guardar(r.partida);
        this.elegirPieza(personajeId, ranura, enTienda, r.mensaje);
      },
    }));
    items.push({ texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirRanuras(personajeId, enTienda) });
    this.menu.mostrar(`${RANURAS[ranura]} de ${nombreDe(personajeId)}${enTienda ? ` · ${this.partida.dinero} monedas` : ''}`,
      mensaje || (enTienda ? 'Se pone al comprarla. Las demás se guardan: se cambian cuando queráis.'
        : 'Una de cada. Ninguna es la mejor para todo.'), items, { inicio: mensaje ? 'sigue' : 'primera' });
  }

  abrirPosada(mensaje = ''): void {
    const saludo = this.partida.dinero < PRECIO_POSADA && cansados(this.partida) ? `«${PUEBLO.silla}»`
      : this.partida.desenlace ? '«Hoy tengo reservas para mañana. Es la primera vez.» Restaura PV, PM y cordura.'
        : '«La misma noche de siempre, agentes. Pero descansar, descansáis.» Restaura PV, PM y cordura.';
    const estado = this.partida.grupo.map((p) => {
      const s = estadisticasDe(p);
      return `${nombreDe(p.id)} ${p.pv}/${s.pvMax}`;
    }).join(' · ');
    this.menu.mostrar(`Posada · ${this.partida.dinero} monedas`, mensaje || saludo, [
      {
        texto: `Dormir · ${PRECIO_POSADA}`,
        detalle: `PV: ${estado}`,
        activo: this.partida.dinero >= PRECIO_POSADA,
        accion: () => {
          const r = descansarEnPosada(this.partida);
          this.guardar(r.partida);
          this.abrirPosada(r.mensaje);
        },
      },
      // Quien se queda sin monedas ni vida siempre puede volver a intentarlo.
      ...(this.partida.dinero < PRECIO_POSADA && cansados(this.partida) ? [{
        texto: 'La silla · gratis',
        detalle: 'Junto al fuego, hasta la mitad de todo',
        activo: true,
        accion: () => {
          const r = reposarEnSilla(this.partida);
          this.guardar(r.partida);
          this.abrirPosada(r.mensaje);
        },
      }] : []),
      { texto: 'Salir', activo: true, cancela: true, accion: () => this.menu.cerrar() },
    ], { inicio: mensaje ? 'sigue' : 'primera' });
  }

  abrirGrupo(): void {
    const D = PROFUNDIDAD_PANEL;
    const texto = (y: number, contenido: string, tamano: number, color: string) =>
      this.escena.add.text(PANEL_CONTENIDO_X, y, contenido, {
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
      { texto: 'El caso', detalle: 'Pistas', activo: true, accion: () => this.abrirCaso() },
      { texto: 'Agentes', detalle: 'Equipo', activo: true, accion: () => this.abrirAgentes() },
      { texto: 'Archivo', detalle: 'Expedientes', activo: true, accion: () => this.abrirArchivo() },
      { texto: 'Partida', detalle: 'Título', activo: true, accion: () => this.abrirPartida() },
    ], this.botonesAbajo(5));
    this.enGrupo = true;
  }

  private botonesAbajo(cuantos: number): Caja[] {
    return Array.from({ length: cuantos }, (_, i) => ({
      x: PANEL_CONTENIDO_X + i * (GRUPO_LAYOUT.botonAncho + GRUPO_LAYOUT.botonSeparacion),
      y: GRUPO_LAYOUT.botonesY - GRUPO_LAYOUT.botonAlto / 2, ancho: GRUPO_LAYOUT.botonAncho, alto: GRUPO_LAYOUT.botonAlto,
    }));
  }

  /** Lo averiguado en Brumalta y lo que falta. Las reglas de cada anomalía van aparte, en Archivo. */
  private abrirCaso(pagina = 0): void {
    const D = PROFUNDIDAD_PANEL;
    const { bloqueY, bloqueAlto, porPagina } = CASO_LAYOUT;
    const fichas = fichasCaso(this.partida);
    const paginas = Math.ceil(fichas.length / porPagina);
    const texto = (y: number, contenido: string, tamano: number, color: string) =>
      this.escena.add.text(PANEL_CONTENIDO_X, y, contenido, {
        fontFamily: 'monospace', fontSize: `${tamano}px`, color, lineSpacing: 1,
      }).setDepth(D + 2);
    this.menu.montar(() => [
      texto(CASO_LAYOUT.tituloY, 'El caso de Brumalta', 14, '#c9a86a'),
      texto(CASO_LAYOUT.objetivoY, unaLinea(`Ahora: ${objetivo(this.partida)}`, PANEL_CONTENIDO_ANCHO, 10), 10, '#ffd98a'),
      ...fichas.slice(pagina * porPagina, (pagina + 1) * porPagina).flatMap((f, i) => {
        const y = bloqueY + i * bloqueAlto;
        return [
          texto(y, f.texto, 11, f.pendiente ? '#77819a' : '#e8e3d3'),
          texto(y + 14, ajustarTexto(f.detalle, PANEL_CONTENIDO_ANCHO, 10, 2), 10, f.pendiente ? '#77819a' : '#9aa5b5'),
        ];
      }),
    ], [
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirGrupo() },
      ...(paginas > 1 ? [{
        texto: 'Más →', detalle: `${pagina + 1} de ${paginas}`, activo: true, accion: () => this.abrirCaso((pagina + 1) % paginas),
      }] : []),
    ], this.botonesAbajo(paginas > 1 ? 2 : 1));
  }

  private abrirAgentes(): void {
    this.menu.mostrar('Agentes', 'Equipo de cada cual, qué sabe hacer y qué aprenderá.', [
      ...this.partida.grupo.map((p) => ({
        texto: nombreDe(p.id), detalle: proximaTecnica(p), activo: true, accion: () => this.abrirRanuras(p.id, false),
      })),
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirGrupo() },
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
      'Contener una anomalía deja su expediente, y con varios se aprende un poder. Un jefe, además, acude cuando se le invoca.', [
        ...fichasArchivo(this.partida).map((f) => ({ ...f, activo: false, info: true, accion: () => {} })),
        { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirGrupo() },
      ]);
  }

  private abrirPartida(): void {
    this.menu.mostrar('Partida', sesion.soloEnSesion
      ? 'El navegador no deja guardar: lo jugado dura hasta que se cierre la página.'
      : 'Se guarda sola, cada vez que pasa algo.', [
      { texto: 'Volver al título', detalle: 'Se sigue luego desde aquí', activo: true, accion: () => { this.salir('arranque'); } },
      { texto: 'Borrar la partida', detalle: 'Empezar de cero', activo: true, accion: () => this.confirmarBorrar() },
      { texto: '← Volver', activo: true, cancela: true, accion: () => this.abrirGrupo() },
    ]);
  }

  private confirmarBorrar(): void {
    this.menu.mostrar('¿Borrar la partida?', TEXTO_BORRAR, [
      {
        texto: 'Sí, empezar de cero', activo: true,
        accion: () => {
          sesion.empezarDeCero();
          this.salir('mapa');
        },
      },
      { texto: 'No, conservar', activo: true, cancela: true, accion: () => this.abrirPartida() },
    ], { inicio: 'cancelar' });
  }
}
