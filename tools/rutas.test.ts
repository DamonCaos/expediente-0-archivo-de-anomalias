/**
 * Las cuatro rutas, Relojero × Clasificadora, de punta a punta. Se parte de
 * dos partidas de la versión 2 guardadas de verdad al cerrar Brumalta, se va
 * andando a cada cosa, se recarga tras cada paso y los combates los gana un
 * bot con las mismas órdenes que da el menú y una semilla fija: aquí no se
 * escribe ninguna victoria. Que gane un bot no dice si la zona está equilibrada.
 */
import { describe, expect, it } from 'vitest';
import { azar, jugar, ordenar } from '../src/combate/bots';
import { crearAnomalias } from '../src/combate/combatientes';
import { anunciar } from '../src/combate/llamada';
import { cerrarRonda, crearCombate, ejecutarOrden } from '../src/combate/motor';
import { ordenesLegales, planificarRonda } from '../src/combate/ordenes';
import type { EstadoMotor, Llamada, Orden } from '../src/combate/tipos';
import { TRAMOS } from '../src/datos/clasificadora';
import { ENCUENTROS } from '../src/datos/encuentros';
import { BUENA, CINTA } from '../src/datos/guion-ciudad';
import { ENIGMAS } from '../src/datos/guion-clasificadora';
import { AUTORIZACION_IMPOSIBLE, DEPOSITO, ETIQUETA_BUENA, RECEPCION } from '../src/datos/guion-laberinto';
import { PROTOCOLOS } from '../src/datos/protocolos';
import { SECTORES, type IdSector } from '../src/datos/sectores';
import { TUMORES } from '../src/datos/tumores';
import { cosasDe } from '../src/historia/cosas';
import { alLlegar, interactuar, trasCombate, type Opcion, type Suceso } from '../src/historia/historia';
import { tocar } from '../src/historia/paseo';
import { tumoresEn } from '../src/historia/laberinto';
import { PALANCAS, enSector } from '../src/historia/paseo-clasificadora';
import type { Desenlace } from '../src/historia/tipos';
import { opcionesTitulo } from '../src/interfaz/titulo';
import type { Casilla } from '../src/mapa/tipos';
import { alLlegarA, andar, formacionesPara } from '../src/mapa/tumores';
import { leerPartida, serializarPartida } from '../src/progreso/guardado';
import {
  aplicarResultadoCombate, combatientesDesdePartida, descansarEnPosada, empezarZona, enemigosEscalados, invocacionesDe, nivelMedioGrupo,
  type Partida,
} from '../src/progreso/progreso';
import { volver } from './laberinto';
import { camino } from './recorridos';
import contencionV2 from './partidas/brumalta-v2-contencion.json';
import eliminacionV2 from './partidas/brumalta-v2-eliminacion.json';

const JEFE = 'burocratico-maximo';
const CERRADAS = { contencion: contencionV2, eliminacion: eliminacionV2 };

/** Lo que queda al recargar la página: se sigue con lo leído, no con lo que había en memoria. */
function recargada(partida: Partida): Partida {
  const lectura = leerPartida(serializarPartida(partida));
  if (!('partida' in lectura)) throw new Error('no se puede leer lo guardado');
  expect(lectura.partida).toEqual(partida);
  return lectura.partida;
}

/** Alguien jugando: cuánto dinero debería tener, y a quién ha nombrado la megafonía la primera vez en cada combate. */
class Viaje {
  cuentas: number;
  llamadas: Record<string, Llamada | null> = {};
  constructor(public p: Partida, private rng: () => number) { this.cuentas = p.dinero; }

  /** Hace lo que traiga un suceso hasta el final, eligiendo esas respuestas; dice qué combate deja pendiente. */
  seguir(suceso: Suceso | null, ...respuestas: string[]): string | null {
    for (let s = suceso; s;) {
      this.p = recargada(s.alLeer ?? s.partida);
      const { despues } = s;
      s = null;
      if (despues?.tipo === 'combate') return despues.encuentro;
      if (despues && 'sigue' in despues) s = despues.sigue;
      if (despues?.tipo === 'pregunta' && respuestas.length) {
        const opcion = despues.opciones.find((o: Opcion) => o.texto === respuestas[0] && o.activo !== false);
        expect(opcion, respuestas[0]).toBeDefined();
        respuestas.shift();
        s = opcion!.hacer!();
      }
      if (despues?.tipo === 'viaje') s = alLlegar(this.p);
    }
    return null;
  }

  toca(id: string, ...respuestas: string[]): string | null { return this.seguir(tocar(this.p, id), ...respuestas); }

  pelea(encuentro: string, estilo: 'contener' | 'eliminar'): EstadoMotor {
    const { anomalias, protocolo, nivelZona, invocacionLlena } = ENCUENTROS[encuentro];
    const regla = PROTOCOLOS[protocolo];
    const inicial = anunciar(crearCombate(
      combatientesDesdePartida(this.p), enemigosEscalados(nivelMedioGrupo(this.p), crearAnomalias(anomalias)), this.p.inventario, regla,
      this.p.claves.includes(regla.claveId), this.p.probados, invocacionesDe(this.p).map((i) => i.id),
      { responsable: this.p.responsable, invocacionLlena },
    ), this.rng);
    this.llamadas[encuentro] = inicial.llamada;
    const fin = jugar(inicial, estilo, this.rng);
    expect([encuentro, fin.resultado, fin.enemigos.every((e) => e.sellada || e.pv === 0)]).toEqual([encuentro, 'victoria', true]);
    const aplicado = aplicarResultadoCombate(this.p, fin, nivelZona, this.rng);
    this.cuentas += aplicado.dineroRecibido;
    // La bolsa es la que salió del combate, y como mucho un hallazgo más por anomalía.
    const cuantos = (o: { cantidad: number }[]) => o.reduce((s, x) => s + x.cantidad, 0);
    expect(cuantos(aplicado.partida.inventario) - cuantos(fin.objetos)).toBeLessThanOrEqual(fin.enemigos.length);
    this.p = recargada(trasCombate(aplicado.partida, encuentro, fin));
    this.seguir(alLlegar(this.p));
    return fin;
  }

  descansa(): void {
    const antes = this.p.dinero;
    this.p = recargada(descansarEnPosada(this.p).partida);
    this.cuentas -= antes - this.p.dinero;
  }
}

const SEMILLA = 1;
const RUTAS: [Desenlace, Desenlace][] = [
  ['contencion', 'contencion'], ['contencion', 'eliminacion'], ['eliminacion', 'contencion'], ['eliminacion', 'eliminacion'],
];
/** La partida v2, migrada y con el tren en marcha hacia la segunda zona. */
function alSubir(relojero: Desenlace): Partida {
  const lectura = leerPartida(JSON.stringify(CERRADAS[relojero]));
  if (!('partida' in lectura)) throw new Error('la partida v2 no se lee');
  return recargada(empezarZona(lectura.partida, 'clasificadora'));
}

describe('Relojero × Clasificadora, desde una partida v2 y con combates de verdad', () => {
  it.each(RUTAS)('Relojero en %s, Clasificadora en %s', (relojero, zona) => {
    expect(CERRADAS[relojero]).toMatchObject({ version: 2, desenlace: relojero, fase: 'cerrada' });
    const v = new Viaje(alSubir(relojero), azar(SEMILLA));
    expect(v.p).toMatchObject({ dinero: CERRADAS[relojero].dinero, inventario: CERRADAS[relojero].inventario });
    const estilo = zona === 'contencion' ? 'contener' : 'eliminar';
    const poderes = () => invocacionesDe(v.p).map((i) => i.id);
    const deBrumalta = relojero === 'contencion' ? ['parar-el-reloj'] : [];

    // El vagón, el puesto, el torno y la consigna.
    v.seguir(alLlegar(v.p));
    expect([poderes(), v.p.casos.brumalta!.desenlace]).toEqual([deBrumalta, relojero]);
    expect(v.toca('puerta')).toBe('maleta-ajena');
    expect(v.pelea('maleta-ajena', 'eliminar').invocada).toBe(deBrumalta[0] ?? null);
    v.toca('puerta');
    v.toca('torno');
    v.toca('consigna', 'Maleta parda', 'Una persona', 'Crawly');
    expect(v.p.responsable).toBe('crawly');

    // Quien firmó lo sigue debiendo tras recargar y tras pelear donde no hay megafonía; la primera llamada lo cobra.
    v.pelea('maleta-suelta', 'eliminar');
    expect([v.llamadas['maleta-suelta'], v.p.responsable]).toEqual([null, 'crawly']);
    v.toca('jefe');
    v.toca('hija');
    v.descansa();
    // PEC se ha llevado a Varela: los albaranes, los muelles, quien guarda la palanca y la boca buena.
    for (const id of ['campamento', 'con-prisa', 'salida', 'muelles', 'boca-verde', 'bajada']) v.toca(id);
    expect(v.toca('escaleras')).toBe('escaleras');
    v.pelea('escaleras', estilo);
    expect([v.llamadas.escaleras!.agente, v.p.responsable]).toEqual(['crawly', null]);
    v.toca('palanca', CINTA.bultos[BUENA.bulto].nombre, CINTA.bocas[BUENA.boca].nombre);
    v.toca('cocina');
    expect(v.p).toMatchObject({ mapa: 'puesto', marcas: expect.arrayContaining(['retirada', 'traslado']) });

    // Abajo, tres salas con lo suyo, seis puertas y quien clasifica.
    v.descansa();
    v.toca('escaleras');
    TRAMOS.forEach((_, n) => {
      if (n === 0) { for (const id of ['casillero', 'arco']) v.toca(id); v.toca('baul', RECEPCION.etiquetas[ETIQUETA_BUENA].texto); v.toca('arco'); }
      if (n === 2) { for (const id of ['taza', ...PALANCAS, 'compuerta', 'compuerta']) v.toca(id); }
      if (n === 4) { v.toca('control', DEPOSITO.camas[AUTORIZACION_IMPOSIBLE].titulo); v.toca('control'); }
      v.toca(`puerta-${ENIGMAS[n].buena + 1}`);
    });
    expect(v.toca('jefe-zona', 'Acercarse')).toBe(JEFE);
    const piezas = v.p.equipoPoseido.length;
    v.pelea(JEFE, estilo);
    expect(v.p).toMatchObject({ mapa: 'puesto', desenlace: zona, dinero: v.cuentas });

    // Captura o hueco: una carpeta y un poder, o un arma y nada que llamar.
    const contenida = zona === 'contencion';
    expect(v.p.expedientes[JEFE] ?? 0).toBe(contenida ? 1 : 0);
    expect(poderes()).toEqual([...deBrumalta, ...(contenida ? ['devolver-al-remitente'] : [])]);
    expect(v.p.equipoPoseido.length - piezas).toBe(contenida ? 0 : 1);
    expect(new Set(v.p.equipoPoseido).size).toBe(v.p.equipoPoseido.length);
    const gente = cosasDe(v.p).map((c) => c.id);
    expect([gente.includes('jefe'), gente.includes('hija')]).toEqual([!contenida, !contenida]);

    // Antes de embarcar todavía se puede pelear por los almacenes, y estrenar lo ganado.
    const almacenes = TUMORES.puesto!.sectores.find((s) => s.nombre === 'Los almacenes')!;
    expect(formacionesPara(almacenes, nivelMedioGrupo(v.p)).map((f) => f.encuentro)).toContain('maleta-suelta');
    v.descansa();
    v.pelea('maleta-suelta', 'contener');
    expect(v.p.desenlace).toBe(zona);

    // La salida, el cajón y el parte.
    v.toca('torno');
    v.toca('maleta-iniciales');
    const { dinero, inventario } = v.p;
    v.toca('tren');
    expect(v.p).toMatchObject({ mapa: 'vagon', fase: 'salida' });
    expect(tocar(v.p, 'cajon-clasificadora').lineas.join()).toMatch(contenida ? /ordenada/ : /«Hueco».*HISTÓRICO/);
    expect(tocar(v.p, 'expediente').despues).toEqual({ tipo: 'expediente', zona: 'clasificadora' });
    v.toca('expediente');
    expect(v.p).toMatchObject({ fase: 'cerrada', dinero: v.cuentas, inventario, responsable: null });
    expect([dinero, poderes().length]).toEqual([v.cuentas, deBrumalta.length + (contenida ? 1 : 0)]);
    expect(opcionesTitulo(v.p, true, null).map((o) => o.texto)).toEqual(['Releer Brumalta', 'Releer La Clasificadora', 'Partida nueva']);
  });

  it('«Devolver al remitente» se estrena antes de embarcar: la barra se carga peleando y la Maleta mímico se come su mordisco', () => {
    const rng = azar(SEMILLA);
    const partida = { ...alSubir('eliminacion'), expedientes: { [JEFE]: 1 } };
    const { anomalias, protocolo } = ENCUENTROS['maleta-suelta'];
    let e = crearCombate(
      combatientesDesdePartida(partida), crearAnomalias(anomalias), partida.inventario, PROTOCOLOS[protocolo], true, {},
      invocacionesDe(partida).map((i) => i.id),
    );
    const dicho: string[] = [];
    while (e.resultado === 'en-curso' && !dicho.some((m) => m.includes('remite'))) {
      // Mientras no está llena, a lo de siempre pero sin rematar ni contener; llena, se le llama.
      const llama = ordenesLegales(e, [], 'pristel').find((o) => o.clave === 'devolver-al-remitente');
      const cubrirse = e.ronda % 2 ? 'defender' : 'inspeccionar';
      const ordenes = llama ? [llama] : ordenar(e, 'contener').map((o): Orden => (o.tipo !== 'contener' && e.enemigos[0].pv > 40 ? o
        : ordenesLegales(e, [], o.actorId).find((x) => x.clave === cubrirse) ?? { actorId: o.actorId, tipo: 'defender', clave: 'defender' }));
      for (const orden of planificarRonda(e, ordenes, rng)) {
        const pv = e.enemigos[0].pv;
        const r = ejecutarOrden(e, orden, rng);
        e = r.estado;
        dicho.push(...r.mensajes);
        if (r.mensajes.some((m) => m.includes('remite'))) expect([orden.actorId, e.enemigos[0].pv < pv]).toEqual([e.enemigos[0].id, true]);
      }
      e = cerrarRonda(e).estado;
      expect(e.ronda).toBeLessThan(25);
    }
    expect([e.invocada, e.devolucion, dicho.filter((m) => m.includes('remite')).length]).toEqual(['devolver-al-remitente', false, 1]);
  });
});

describe('lo que cuesta volver a la entrada del laberinto', () => {
  it('a la sala del sector nunca cuesta más que al principio, y en el primer sector es lo mismo', () => {
    TRAMOS.forEach((_, n) => {
      const [todo, sector] = [volver(n, 'laberinto'), volver(n, 'sector')];
      expect(sector.puertas, `pasillo ${n + 1}`).toBe(1 + (n % 2));
      // Por cada sector que se repite, su sala y sus dos pasillos.
      expect(todo.puertas, `pasillo ${n + 1}`).toBe(3 * Math.floor(n / 2) + 1 + (n % 2));
      if (n < 2) expect(todo).toEqual(sector); else expect(todo.casillas).toBeGreaterThan(sector.casillas);
    });
  });
});

describe('lo que sale andando por las salas del laberinto', () => {
  /** Lo justo para abrir el paso, y lo que haría quien lo mira todo. */
  const VUELTAS: Record<IdSector, { derecho: string[]; todo: string[] }> = {
    'sector-recepcion': { derecho: ['casillero', 'baul'], todo: ['cajon', 'sello', 'pantalla', 'turnos', 'casillero', 'arco', 'baul'] },
    'sector-cintas': {
      derecho: ['taza', ...PALANCAS, 'compuerta'],
      todo: ['expediente-1987', 'compuerta', 'maleta-roja', 'taza', 'maleta-azul', 'palanca-oeste', ...PALANCAS, 'compuerta'],
    },
    'sector-deposito': { derecho: ['control'], todo: ['taquilla', 'cama-ramiro', 'control', 'cama-benita', 'cama-casilda', 'cama-benita', 'control'] },
  };
  /** Por dónde pasa esa vuelta, de cosa en cosa por el camino más corto, y cuántos tocan con cien suertes distintas. */
  const salen = (id: IdSector, vuelta: string[]): number[] => {
    let p = enSector(id);
    const pisadas = [p.posicion];
    for (const cosa of vuelta) {
      const pasos = camino(p, cosa);
      pisadas.push(...pasos.slice(1));
      p = { ...p, posicion: pasos[pasos.length - 1] };
      const hecho = interactuar(p, cosa)!.partida;
      if (hecho.mapa === id) p = hecho;
    }
    return Array.from({ length: 100 }, (_, i) => {
      let q = enSala[id];
      q = { ...q, encuentros: alLlegarA(tumoresEn(q), { semilla: (i + 1) * 7919, falta: 8 + (i % 9) }) };
      let veces = 0;
      pisadas.slice(1).forEach((hasta, k) => {
        const zona = tumoresEn(q);
        if (!zona) return;
        const punto = ({ tileX, tileY }: Casilla) => ({ x: tileX + 0.5, y: tileY + 0.5 });
        const { cuenta, sale } = andar(zona, q.encuentros, 0, punto(pisadas[k]), punto(hasta), 5);
        q = { ...q, posicion: hasta, encuentros: cuenta };
        if (!sale) return;
        veces++;
        q = trasCombate(q, sale.encuentro, { resultado: 'huida', enemigos: [] });
      });
      return veces;
    });
  };
  const enSala = Object.fromEntries(SECTORES.map((id) => [id, enSector(id)])) as Record<IdSector, Partida>;

  it('una pelea por sala como mucho, y derecho, ninguna en dos de las tres: pensar no cuesta combates', () => {
    const tocan = SECTORES.map((id) => [Math.max(...salen(id, VUELTAS[id].derecho)), Math.max(...salen(id, VUELTAS[id].todo))]);
    expect(tocan).toEqual([[0, 1], [1, 1], [0, 1]]);
  });
});
