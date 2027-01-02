/** La segunda zona recorrida a pie, sin abrir el juego: los dos finales de Brumalta por los dos de aquí. */
import { describe, expect, it } from 'vitest';
import { pistasDe } from '../datos/caso';
import { FRENTE_ESCALERAS, TRAMOS } from '../datos/clasificadora';
import { ENCUENTROS } from '../datos/encuentros';
import {
  AL_BAJAR, CONVERSACION_VAGON, DESPUES_PUESTO, ENIGMAS, HIJA, MEGAFONIA_LLEGADA, PRECIO_PREMIUM,
} from '../datos/guion-clasificadora';
import { MAPAS } from '../datos/mapas';
import { nombreDe } from '../datos/personajes';
import { crearAnomalias } from '../combate/combatientes';
import { anunciar } from '../combate/llamada';
import { crearCombate } from '../combate/motor';
import type { EstadoMotor } from '../combate/tipos';
import { PROTOCOLOS } from '../datos/protocolos';
import { opcionesTitulo } from '../interfaz/titulo';
import {
  aplicarResultadoCombate, combatientesDesdePartida, empezarZona, invocacionesDe, partidaNueva, type Partida,
} from '../progreso/progreso';
import { CASTIGOS, TASA_CORDURA, oyeVoces } from './clasificadora';
import { cosasDe, rotulosDe } from './cosas';
import { alLlegar, objetivo, trasCombate, type Opcion, type Suceso } from './historia';
import { alcanzables, recargar, seguir, tocar } from './paseo';
import type { Desenlace } from './tipos';

const RUTAS: Desenlace[] = ['contencion', 'eliminacion'];
/** Brumalta cerrada, con lo que deja cada final. */
const cerrada = (fin: Desenlace): Partida => {
  const p = partidaNueva(7);
  return {
    ...p, fase: 'cerrada', mapa: 'tren', posicion: { tileX: 8, tileY: 4 }, desenlace: fin, pistas: ['reloj', 'pauta'],
    resueltos: ['recepcion', 'deposito', 'relojero'], marcas: ['billete-1', 'billete-2'], dinero: 300, claves: ['clave-nunca-repitas'],
    expedientes: fin === 'contencion' ? { archivero: 2, relojero: 1 } : { archivero: 1 },
  };
};
const enElVagon = (fin: Desenlace = 'contencion') => empezarZona(cerrada(fin), 'clasificadora');

/** Lo que se lee al aparecer, hasta el final, y cómo queda la partida. */
function leerTodo(s: Suceso | null, partida: Partida): { partida: Partida; lineas: unknown[] } {
  if (!s) return { partida, lineas: [] };
  const despues = s.despues;
  const queda = s.alLeer ?? s.partida;
  const sigue = despues && 'sigue' in despues ? leerTodo(despues.sigue, queda) : { partida: queda, lineas: [] };
  return { partida: sigue.partida, lineas: [...s.lineas, ...sigue.lineas] };
}
const llegar = (p: Partida) => leerTodo(alLlegar(p), p).partida;
const leido = (p: Partida, id: string) => leerTodo(tocar(p, id), p).partida;

/** Elige en una pregunta; falla si esa respuesta no está o va apagada. */
function elegir(s: Suceso, ...textos: string[]): Suceso {
  return textos.reduce((suceso, texto) => {
    const { despues } = suceso;
    if (despues?.tipo !== 'pregunta') throw new Error(`Nadie pregunta: ${texto}`);
    const opcion = despues.opciones.find((o: Opcion) => o.texto === texto);
    expect(opcion, `${texto} entre ${despues.opciones.map((o: Opcion) => o.texto)}`).toBeDefined();
    expect(opcion!.activo ?? true, texto).toBe(true);
    return opcion!.hacer!();
  }, s);
}
/** Un combate de verdad, con su paga y su guardado, acabado como se diga. */
function pelear(p: Partida, encuentro: string, fin: 'contenida' | 'eliminada' | 'derrota' | 'huida'): Partida {
  const { anomalias, protocolo, nivelZona } = ENCUENTROS[encuentro];
  let e: EstadoMotor = crearCombate(
    combatientesDesdePartida(p), crearAnomalias(anomalias), p.inventario, PROTOCOLOS[protocolo], true, {}, invocacionesDe(p).map((i) => i.id),
    { responsable: p.responsable },
  );
  e = anunciar(e, () => 0.3);
  e.resultado = fin === 'derrota' || fin === 'huida' ? fin : 'victoria';
  for (const x of e.enemigos) { if (fin === 'contenida') x.sellada = true; else if (fin === 'eliminada') x.pv = 0; }
  if (fin === 'derrota') for (const c of e.grupo) c.pv = 0;
  return recargar(trasCombate(aplicarResultadoCombate(p, e, nivelZona).partida, encuentro, e));
}
const pelearCon = (p: Partida, id: string, encuentro: string, fin: Parameters<typeof pelear>[2] = 'contenida'): Partida => {
  const s = tocar(p, id);
  expect(s.despues).toEqual({ tipo: 'combate', encuentro });
  return pelear(s.partida, encuentro, fin);
};

const enElPuesto = (fin: Desenlace = 'contencion'): Partida =>
  llegar(seguir(pelearCon(llegar(enElVagon(fin)), 'puerta', 'maleta-ajena'), 'puerta'));
const trasElTorno = (fin?: Desenlace) => leido(enElPuesto(fin), 'torno');
const conLlave = (fin?: Desenlace, quien = 'Crawly') =>
  elegir(tocar(trasElTorno(fin), 'consigna'), 'Maleta parda', 'Una persona', quien).partida;
const alPie = (fin?: Desenlace) => seguir(conLlave(fin), 'jefe', 'hija');
const abajo = (fin?: Desenlace): Partida => llegar(seguir(pelearCon(alPie(fin), 'escaleras', 'escaleras'), 'escaleras'));
const buena = (n: number) => `puerta-${ENIGMAS[n].buena + 1}`;
const anteElJefe = (fin?: Desenlace): Partida => TRAMOS.reduce((p, _, n) => llegar(seguir(p, buena(n))), abajo(fin));
const resolver = (ruta: Desenlace, fin: Desenlace): Partida => {
  const p = anteElJefe(ruta);
  expect(elegir(tocar(p, 'jefe-zona'), 'Acercarse').despues).toEqual({ tipo: 'combate', encuentro: 'burocratico-maximo' });
  return pelear(p, 'burocratico-maximo', fin === 'contencion' ? 'contenida' : 'eliminada');
};

describe('el vagón Archivo', () => {
  it('se llega con lo del grupo, y Brumalta queda escrita con su final', () => {
    for (const fin of RUTAS) {
      const antes = cerrada(fin);
      const p = recargar(enElVagon(fin));
      expect(p).toMatchObject({ zona: 'clasificadora', fase: 'llegada', mapa: 'vagon', desenlace: null, pistas: [], resueltos: [], marcas: [] });
      expect(p.casos.brumalta).toEqual({ desenlace: fin, pistas: antes.pistas, resueltos: antes.resueltos, marcas: antes.marcas });
      for (const c of ['grupo', 'dinero', 'inventario', 'equipoPoseido', 'claves', 'expedientes', 'segundos'] as const) expect(p[c]).toEqual(antes[c]);
      // Sin acabar Brumalta no se sube, y volver a pulsar no repite nada.
      expect(empezarZona({ ...antes, fase: 'salida' }, 'clasificadora').zona).toBe('brumalta');
      expect(empezarZona(p, 'clasificadora')).toBe(p);
      expect(opcionesTitulo(p, true, null).map((o) => o.texto)).toEqual(['Continuar', 'Releer Brumalta', 'Partida nueva']);
    }
  });

  it('la conversación es la de Javi, letra por letra, según cómo acabó el Relojero', () => {
    const dicho = (fin: Desenlace) => CONVERSACION_VAGON[fin].map((f) => `${nombreDe(f.quien)}: ${f.texto}`);
    expect(alLlegar(enElVagon('contencion'))!.lineas).toBe(CONVERSACION_VAGON.contencion);
    expect(dicho('contencion')).toEqual([
      'Crawly: el informe del relojero y su archivo lo con tendremos aquí, en el vagón. Será más seguro.',
      'Fluxor: Mejor, esto pesa una barbaridad... Además no para de hacer ese ruidito molesto.',
      'Crawly: Es curioso como nos hemos acostumbrado a este trabajo y esas.... Cosas',
      'Pristel: Al menos hemos podido aprender un poco el sistema temporal que usaba el...',
      'Fluxor: Tengo jet-lag, podemos dormir un poco?',
      'Pristel: si, hasta que lleguemos a destino tenemos aún unas horas, nos vendrá bien.',
      'Crawly: Habéis recibido la comunicación del siguiente archivo?',
    ]);
    expect(alLlegar(enElVagon('eliminacion'))!.lineas).toBe(CONVERSACION_VAGON.eliminacion);
    expect(dicho('eliminacion')).toEqual([
      'Fluxor: pues si que le hemos dado cuerda a hostias, pero parece ser que era de AliExpress.',
      'Crawly: deberíamos haberlo contenido, pero al menos nos hemos quitado uno de encima.',
      'Pristel: si, pero mira tú billete, sigue estando como raro, en plan, literal. Bro',
      'Crawly: Que? Lo que sea, parece que para ti el tiempo ha pasado más rápido.',
    ]);
  });

  it('el tren se para, y la megafonía suelta lo suyo con el precio entero y el IVA al final', () => {
    const charla = alLlegar(enElVagon())!;
    expect(charla.despues).toMatchObject({ tipo: 'paron' });
    const { lineas, partida } = leerTodo(charla, charla.partida);
    expect(lineas.slice(-MEGAFONIA_LLEGADA.length)).toEqual(MEGAFONIA_LLEGADA);
    expect(MEGAFONIA_LLEGADA.map((f) => f.texto)).toEqual([
      'Bienvenidos al Puesto Electrónico de Clasificación', 'Todo es PEC?',
      'Estan a punto de dejar brumalta, si todo está en orden, claro. Recuerden que serán clasificados debidamente para continuar su viaje, si todo está en orden, claro.',
      'Recuerden que si todo está bien quiere decir que estará sujeto a las premisas estrictas de PEC.',
      'También pueden pagar el permiso premium por el módico precio de…', PRECIO_PREMIUM,
      'Así podrá pasar por cualquier puesto y/o frontera libremente, porque abogamos por la libertad, obviamente.', 'IVA no incluido.',
    ]);
    expect(MEGAFONIA_LLEGADA.filter((f) => f.cifras).map((f) => f.texto)).toEqual([PRECIO_PREMIUM]);
    // A medias de la charla, se repite; con el tren ya parado, solo la megafonía; leída, nada.
    expect(alLlegar(recargar(charla.partida))!.lineas).toBe(CONVERSACION_VAGON.contencion);
    const parado = charla.despues?.tipo === 'paron' ? charla.despues.sigue : null;
    expect(alLlegar(recargar(parado!.partida))!.lineas).toEqual(MEGAFONIA_LLEGADA);
    // La maleta que tapa la puerta no está hasta que se va la luz.
    const hayMaleta = (q: Partida) => cosasDe(q).some((c) => c.id === 'maleta-ajena');
    expect([charla.partida, parado!.partida].map(hayMaleta)).toEqual([false, true]);
    expect(alLlegar(recargar(partida))).toBeNull();
  });

  it('si se pierde o se huye en la reja, quien la guarda sigue delante: se ve, no se pasa y se le puede volver a tocar', () => {
    for (const fin of ['derrota', 'huida'] as const) {
      const p = pelearCon(alPie(), 'escaleras', 'escaleras', fin);
      // La escena guarda cada cosa por su id: con dos iguales, la segunda no se dibujaba.
      const ids = cosasDe(p).map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(cosasDe(p).find((c) => c.id === 'escaleras')).toMatchObject({ tipo: 'anomalia', encuentro: 'escaleras', bloquea: true, dibujo: 'burocratico-fentanilo' });
      const ganada = pelearCon(p, 'escaleras', 'escaleras');
      expect(cosasDe(ganada).find((c) => c.id === 'escaleras')).toMatchObject({ tipo: 'puerta', verbo: 'Bajar' });
    }
  });

  it('a Varela lo archiva hacer lo que le piden: levanta la mano, da el paso, y entonces desaparece', () => {
    const lineas = tocar(enElPuesto(), 'torno').lineas.map((l) => (typeof l === 'string' ? l : l.texto));
    const en = (trozo: string) => lineas.findIndex((l) => l.includes(trozo));
    const orden = ['levantar la mano', 'le brota una etiqueta', 'tira del brazo', 'amabilidad de pasar', 'da un paso al frente', 'Ya no hay ningún señor Varela', 'no contestéis cuando os nombren'].map(en);
    expect(orden).not.toContain(-1);
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
  });

  it('el cajón recuerda el caso sin regalar nada, y desde él se relee Brumalta', () => {
    for (const fin of RUTAS) {
      const p = llegar(enElVagon(fin));
      const s = tocar(p, 'cajon-relojero');
      expect(elegir(s, 'Releer el expediente').despues).toEqual({ tipo: 'expediente', zona: 'brumalta' });
      expect([s.partida.expedientes, s.partida.fase]).toEqual([p.expedientes, 'llegada']);
      // Solo quien lo contuvo puede llamarlo.
      expect(invocacionesDe(s.partida).map((i) => i.id)).toEqual(fin === 'contencion' ? ['parar-el-reloj'] : []);
    }
    const [contenido, eliminado] = RUTAS.map((fin) => tocar(llegar(enElVagon(fin)), 'cajon-relojero').lineas.join(' '));
    // El tictac se para al abrirlo, y se lee. Del eliminado no sale ninguno.
    expect(contenido).toMatch(/el tictac se para/);
    expect(eliminado).toMatch(/HISTÓRICO/);
    expect(eliminado).not.toMatch(/tictac/);
  });

  it('antes de la primera llamada hay una pelea sin megafonía, con la invocación ya llena', () => {
    const e = ENCUENTROS['maleta-ajena'];
    expect([e.protocolo, e.invocacionLlena, e.unico]).toEqual(['nunca-repitas', true, true]);
    const llena = (ids: string[]) => crearCombate([], [], [], PROTOCOLOS['nunca-repitas'], true, {}, ids, { invocacionLlena: true }).invocacion;
    // A quien eliminó al Relojero no le sale ninguna barra.
    expect([llena(['parar-el-reloj']), llena([])]).toEqual([100, 0]);
    // Caer ahí deja en el vagón, sin cobrar.
    const p = llegar(enElVagon());
    const caido = pelear(p, 'maleta-ajena', 'derrota');
    expect([caido.mapa, caido.dinero, caido.fase]).toEqual(['vagon', p.dinero, 'llegada']);
    expect(alcanzables(caido).map((c) => c.id)).toContain('puerta');
  });
});

describe('el puesto y la consigna', () => {
  it('al bajar hablan como escribió Javi, una vez', () => {
    const p = seguir(pelearCon(llegar(enElVagon()), 'puerta', 'maleta-ajena'), 'puerta');
    expect(alLlegar(p)!.lineas.slice(1)).toEqual(AL_BAJAR);
    expect(AL_BAJAR.map((f) => `${nombreDe(f.quien)}: ${f.texto}`)).toEqual([
      'Fluxor y Pristel: Pero tú lo sabías?', 'Crawly: en el momento que lo iba a sacar el tren se paró, que veis de raro?',
      'Fluxor: iba a decir que yo no, pero no había leído nada, ni siquiera lo miré.', 'Pristel: ...',
    ]);
    expect(alLlegar(recargar(llegar(p)))).toBeNull();
  });

  it('el torno cuenta cuatro viajeros o cero, y enseña la regla antes de que le toque a nadie del grupo', () => {
    const texto = (fin: Desenlace) => JSON.stringify(tocar(enElPuesto(fin), 'torno').lineas);
    expect(texto('contencion')).toContain('VIAJEROS: 4');
    expect(texto('eliminacion')).toContain('VIAJEROS: 0');
    expect(texto('eliminacion')).toContain('3');
    const p = trasElTorno();
    expect(p.claves).toContain('clave-no-contestes');
    // Hasta pasar el torno, a la ciudad no se sale; después, sí.
    expect(alcanzables(enElPuesto()).map((c) => c.id)).not.toContain('consigna');
    expect(alcanzables(p).map((c) => c.id)).toEqual(expect.arrayContaining(['consigna', 'jefe', 'hija', 'puerta-maletas', 'cafe', 'objetos', 'escaleras']));
    expect(tocar(p, 'escaleras').despues).toBeUndefined();
  });

  it('lo que hace falta para acertar se puede leer antes, y acertar es gratis', () => {
    const p = seguir(trasElTorno(), 'norma', 'cartel', 'tazas', 'hija');
    const conTaza = elegir(tocar(p, 'consigna'), 'Golpear la taza');
    expect(conTaza.lineas.join(' ')).toMatch(/parda contesta/);
    // Una vez: después va apagada.
    expect(() => elegir(conTaza, 'Golpear la taza')).toThrow();
    const firma = elegir(conTaza, 'Maleta parda', 'Una persona');
    expect(firma.partida.grupo).toEqual(p.grupo);
    const q = recargar(elegir(firma, 'Pristel').partida);
    expect([q.responsable, q.marcas.includes('llave')]).toEqual(['pristel', true]);
    expect(q.grupo).toEqual(p.grupo);
  });

  it('equivocarse se corrige: o cordura, o discutirlo; y recargar no lo perdona', () => {
    for (const [maleta, que] of [['Maleta parda', 'Un objeto'], ['Maleta roja', 'Una persona'], ['Maleta verde', 'Un objeto']]) {
      const p = trasElTorno();
      const mal = elegir(tocar(p, 'consigna'), maleta, que);
      expect(mal.partida.marcas).not.toContain('llave');
      const s = tocar(recargar(mal.partida), 'consigna');
      const pagado = elegir(s, 'Pagar con cordura');
      expect(pagado.partida.grupo.map((a) => a.cordura)).toEqual(p.grupo.map((a) => Math.max(1, a.cordura - TASA_CORDURA)));
      expect(elegir(pagado, 'Maleta parda', 'Una persona', 'Fluxor').partida.responsable).toBe('fluxor');
      const pelea = elegir(s, 'Discutirlo');
      expect(pelea.despues).toEqual({ tipo: 'combate', encuentro: 'reclamacion' });
      const ganada = pelear(pelea.partida, 'reclamacion', 'eliminada');
      expect(elegir(tocar(ganada, 'consigna'), 'Maleta parda', 'Una persona', 'Fluxor').partida.responsable).toBe('fluxor');
      // Huir o caer no lo arregla.
      expect(elegir(tocar(pelear(pelea.partida, 'reclamacion', 'huida'), 'consigna'), 'Discutirlo').despues).toMatchObject({ tipo: 'combate' });
    }
  });

  it('pagar con cordura no vuelve loco a nadie, ni se la sube a quien ya la tenía a cero', () => {
    const p = trasElTorno();
    p.grupo[0].cordura = 3;
    p.grupo[1].cordura = 0;
    const q = elegir(tocar(p, 'consigna'), 'Maleta roja', 'Un objeto', 'Pagar con cordura').partida;
    expect(q.grupo.slice(0, 2).map((a) => a.cordura)).toEqual([1, 0]);
  });

  it('el responsable aguanta recargas y tumores sin megafonía, y solo lo cobra la primera llamada', () => {
    let p = recargar(conLlave('contencion', 'Pristel'));
    for (const id of ['maleta-suelta', 'tickets', 'cola']) p = pelear(p, id, 'contenida');
    expect(p.responsable).toBe('pristel');
    const primera = anunciar(crearCombate(
      combatientesDesdePartida(p), crearAnomalias(['burocratico-fentanilo']), [], PROTOCOLOS[ENCUENTROS.escaleras.protocolo], true, {}, [],
      { responsable: p.responsable },
    ));
    expect(primera.llamada!.agente).toBe('pristel');
    // Nombrado ya, aunque se huya no se le vuelve a cobrar.
    p = pelear(seguir(p, 'jefe', 'hija', 'escaleras'), 'escaleras', 'huida');
    expect(p.responsable).toBeNull();
  });

  it('las escaleras piden la llave y haber oído a los dos', () => {
    const p = conLlave();
    expect(tocar(p, 'escaleras').despues).toBeUndefined();
    expect(tocar(seguir(p, 'hija'), 'escaleras').despues).toBeUndefined();
    expect(tocar(seguir(p, 'jefe', 'hija'), 'escaleras').despues).toEqual({ tipo: 'combate', encuentro: 'escaleras' });
    const q = pelearCon(seguir(p, 'jefe', 'hija'), 'escaleras', 'escaleras', 'eliminada');
    expect(q.posicion).toEqual(FRENTE_ESCALERAS);
    expect(seguir(q, 'escaleras')).toMatchObject({ mapa: 'laberinto-1', fase: 'archivo' });
  });

  it('antes de decidir se ha visto que el altavoz funciona, que las tazas oyen a los vivos y qué cuesta cada cosa', () => {
    const p = trasElTorno();
    expect(JSON.stringify(tocar(p, 'hija').lineas)).toMatch(/micrófono.*altavoces de todo el puesto/);
    expect(JSON.stringify(tocar(p, 'tazas').lineas)).toMatch(/Solo contesta la gente viva/);
    expect(tocar(anteElJefe(), 'jefe-zona').lineas.join(' ')).toMatch(/Contener:.*Eliminar:/);
  });
});

describe('el laberinto', () => {
  it('seis bifurcaciones de dos o tres puertas, con su letrero; acertar lleva hasta la máquina sin perder nada', () => {
    expect(ENIGMAS).toHaveLength(TRAMOS.length);
    for (const { puertas, enigma } of ENIGMAS) {
      expect([2, 3]).toContain(puertas.length);
      expect(enigma).toMatch(/^«.*\?»$/);
    }
    expect(ENIGMAS.map((e) => e.puertas[e.buena])).toEqual(['', 'MAÑANA', 'LA QUE SUENA', 'PENDIENTE', 'NADIE', 'SIN SELLO']);
    const [antes, despues] = [abajo(), anteElJefe()];
    expect(despues.mapa).toBe('clasificadora');
    expect(despues.grupo).toEqual(antes.grupo);
    expect(despues.encuentros.semilla).toBe(antes.encuentros.semilla);
  });

  it('el enigma se lee al llegar, una vez, y siempre se puede releer', () => {
    const p = seguir(pelearCon(alPie(), 'escaleras', 'escaleras'), 'escaleras');
    expect(alLlegar(p)!.lineas).toEqual([ENIGMAS[0].enigma]);
    expect(alLlegar(recargar(llegar(p)))).toBeNull();
    expect(tocar(llegar(p), 'letrero').lineas).toEqual([ENIGMAS[0].enigma]);
  });

  const mala = (n: number) => `puerta-${(ENIGMAS[n].buena ? 0 : 1) + 1}`;
  const conSemilla = (p: Partida, semilla: number): Partida => ({ ...p, encuentros: { ...p.encuentros, semilla } });
  const cualFue = (p: Partida, s: Suceso): string => (s.despues?.tipo === 'combate' ? 'combate' : s.despues?.tipo === 'viaje' ? 'entrada'
    : s.partida.grupo.every((a) => a.cordura === 0) ? 'locura' : `?${p.mapa}`);

  it('equivocarse trae uno de los tres castigos, al azar y más o menos por igual', () => {
    const p = llegar(seguir(abajo(), buena(0)));
    const veces: Record<string, number> = {};
    for (let i = 1; i <= 600; i++) {
      const q = conSemilla(p, i * 7919);
      const fue = cualFue(q, tocar(q, mala(1)));
      veces[fue] = (veces[fue] ?? 0) + 1;
    }
    expect(Object.keys(veces).sort()).toEqual([...CASTIGOS].sort());
    for (const n of Object.values(veces)) expect(n / 600).toBeGreaterThan(0.25);
  });

  it('recargar no cambia la suerte: la misma puerta trae lo mismo, y la siguiente vez, otra tirada', () => {
    const p = abajo();
    const [uno, dos] = [tocar(p, mala(0)), tocar(recargar(p), mala(0))];
    expect(uno.partida).toEqual(dos.partida);
    expect(uno.partida.encuentros.semilla).not.toBe(p.encuentros.semilla);
  });

  const conCastigo = (cual: string, n = 1): { antes: Partida; s: Suceso } => {
    const base = TRAMOS.slice(0, n).reduce((p, _, i) => llegar(seguir(p, buena(i))), abajo());
    for (let i = 1; ; i++) {
      const antes = conSemilla(base, i * 104729);
      const s = tocar(antes, mala(n));
      if (cualFue(antes, s) === cual) return { antes, s };
    }
  };

  it('a la entrada: se empieza otra vez desde el primer pasillo', () => {
    const { s } = conCastigo('entrada', 3);
    expect([s.partida.mapa, s.partida.posicion]).toEqual(['laberinto-1', MAPAS['laberinto-1'].entrada]);
    expect(seguir(recargar(s.partida), buena(0)).mapa).toBe('laberinto-2');
  });

  it('batalla: la cola espera aunque se recargue, y al ganarla se sigue donde se estaba', () => {
    const { antes, s } = conCastigo('combate');
    const id = s.despues?.tipo === 'combate' ? s.despues.encuentro : '';
    expect(ENCUENTROS[id].protocolo).toBe('no-contestes');
    expect(alLlegar(recargar(s.partida))!.despues).toEqual({ tipo: 'combate', encuentro: id });
    const ganada = pelear(s.partida, id, 'eliminada');
    expect(ganada.mapa).toBe(antes.mapa);
    expect(alLlegar(ganada)).toBeNull();
    // Caer lleva al café, y al volver no sigue esperando.
    const caida = pelear(s.partida, id, 'derrota');
    expect([caida.mapa, caida.marcas.some((m) => m.startsWith('colado-'))]).toEqual(['puesto', false]);
  });

  it('locura: se oyen voces en toda la zona hasta curarse, y la salida está abierta', () => {
    const { s } = conCastigo('locura');
    let p = recargar(s.partida);
    expect(oyeVoces(p)).toBe(true);
    expect(objetivo(p)).toMatch(/café o con un tónico/);
    // Se puede volver arriba andando, sin castigo.
    while (p.mapa !== 'puesto') p = seguir(p, 'salida');
    expect(oyeVoces(p)).toBe(true);
    expect(tocar(p, 'cafe').despues).toEqual({ tipo: 'posada' });
    expect(oyeVoces({ ...p, grupo: p.grupo.map((a) => ({ ...a, cordura: 20 })) })).toBe(false);
  });

  it('en cada pasillo se llega a todas las puertas y al letrero, y se puede volver', () => {
    let p = abajo();
    TRAMOS.forEach((id, n) => {
      expect(p.mapa).toBe(id);
      expect(alcanzables(p).map((c) => c.id)).toEqual(cosasDe(p).map((c) => c.id));
      const atras = seguir(p, 'salida');
      expect(atras.mapa).toBe(n ? TRAMOS[n - 1] : 'puesto');
      expect(alcanzables(atras).length).toBeGreaterThan(0);
      p = llegar(seguir(p, buena(n)));
    });
  });
});

describe('los dos finales, vengan de donde vengan', () => {
  for (const ruta of RUTAS) for (const fin of RUTAS) {
    it(`Relojero por ${ruta}, la Clasificadora por ${fin}: recargando en cada paso, hasta la hoja de salida`, () => {
      let p = resolver(ruta, fin);
      expect(p).toMatchObject({ fase: 'resuelta', desenlace: fin, mapa: 'puesto' });
      // Lo de Brumalta no se toca, y cada jefe contenido acude; los eliminados, no.
      expect(p.casos.brumalta!.desenlace).toBe(ruta);
      const acuden = [...(ruta === 'contencion' ? ['parar-el-reloj'] : []), ...(fin === 'contencion' ? ['devolver-al-remitente'] : [])];
      expect(invocacionesDe(p).map((i) => i.id)).toEqual(acuden);

      const s = alLlegar(p)!;
      const { lineas, partida } = leerTodo(s, p);
      expect(s.despues?.tipo).toBe(fin === 'eliminacion' ? 'silencio' : undefined);
      expect(lineas).toEqual([...DESPUES_PUESTO[fin].llegada, ...(fin === 'eliminacion' ? DESPUES_PUESTO.eliminacion.altavoz : [])]);
      p = recargar(partida);
      expect(alLlegar(p)).toBeNull();

      // La familia: contenida, se han ido; eliminada, están en el café, y todo sigue teniendo algo que decir.
      const hay = cosasDe(p).map((c) => c.id);
      expect([hay.includes('jefe'), hay.includes('hija')]).toEqual(fin === 'contencion' ? [false, false] : [true, true]);
      for (const c of alcanzables(p)) {
        const t = tocar(p, c.id);
        expect(t.lineas.length > 0 || t.despues !== undefined, c.id).toBe(true);
      }

      // La salida es viable: por el control, con la lista, y al tren. Y no antes.
      expect(alcanzables(p).map((c) => c.id)).not.toContain('tren');
      p = recargar(seguir(p, 'torno'));
      expect(tocar(p, 'tren').despues).toBeUndefined();
      p = recargar(seguir(p, 'maleta-iniciales'));
      const monedas = p.dinero;
      p = recargar(seguir(p, 'tren'));
      expect(p).toMatchObject({ mapa: 'vagon', fase: 'salida' });

      // En el vagón, los dos cajones, el de antes y el de ahora, y la hoja.
      expect(elegir(tocar(p, 'cajon-relojero'), 'Releer el expediente').despues).toEqual({ tipo: 'expediente', zona: 'brumalta' });
      const deZona = tocar(p, 'cajon-clasificadora');
      expect(deZona.partida).toBe(p);
      if (fin === 'contencion') {
        expect([deZona.lineas.join(), deZona.despues]).toEqual([expect.stringMatching(/ordenada/), undefined]);
      } else {
        // El hueco, el informe histórico y en qué quedó el puesto. Ni carpeta, ni botín, ni nadie que acuda.
        expect(deZona.lineas.join()).toMatch(/«Hueco».*HISTÓRICO.*maletas, abiertas\. El paso, también/);
        const lee = elegir(deZona, 'Leer el informe');
        expect(lee.despues).toEqual({ tipo: 'expediente', zona: 'clasificadora' });
        // Consultarlo no cierra la zona ni cambia nada: la hoja del asiento sigue esperando.
        expect(lee.partida).toBe(p);
        expect(p.expedientes['burocratico-maximo']).toBeUndefined();
        expect(invocacionesDe(p).map((i) => i.id)).not.toContain('devolver-al-remitente');
      }
      const hoja = tocar(p, 'expediente');
      expect(hoja.despues).toEqual({ tipo: 'expediente', zona: 'clasificadora' });
      p = recargar(hoja.partida);
      expect([p.fase, p.dinero]).toEqual(['cerrada', monedas]);
      // No hay zona siguiente todavía: no se ofrece seguir viaje, y los dos finales se releen.
      expect(opcionesTitulo(p, true, null).map((o) => o.texto)).toEqual(['Releer Brumalta', 'Releer La Clasificadora', 'Partida nueva']);
    });
  }

  it('eliminada, «Papá.» se oye por los altavoces tras unos segundos de silencio, y lo dice ella', () => {
    const s = alLlegar(resolver('contencion', 'eliminacion'))!;
    expect(s.despues).toMatchObject({ tipo: 'silencio', sigue: { nombre: 'Altavoces' } });
    const sigue = s.despues?.tipo === 'silencio' ? s.despues.sigue : null;
    expect(sigue!.lineas[0]).toEqual({ quien: HIJA, texto: 'Papá.' });
    expect(s.despues?.tipo === 'silencio' && s.despues.milisegundos).toBeGreaterThanOrEqual(3000);
  });

  it('contenida, aún queda alguien golpeando una taza, y el torno hay que saltarlo', () => {
    const p = llegar(resolver('eliminacion', 'contencion'));
    expect(JSON.stringify(DESPUES_PUESTO.contencion.llegada)).toMatch(/alguien golpea una taza/);
    expect(cosasDe(p).find((c) => c.id === 'torno')).toMatchObject({ verbo: 'Saltar', bloquea: true });
    expect(cosasDe(seguir(p, 'torno')).find((c) => c.id === 'torno')!.bloquea).toBeFalsy();
  });

  it('el jefe se cobra una vez: resuelto, ya no se baja', () => {
    for (const fin of RUTAS) {
      const p = llegar(resolver('contencion', fin));
      const s = tocar(p, 'escaleras');
      expect([s.partida.mapa, s.despues]).toEqual(['puesto', undefined]);
      expect(p.resueltos.filter((r) => r === 'burocratico-maximo')).toHaveLength(1);
      expect(rotulosDe(p)).not.toEqual(rotulosDe(trasElTorno()));
    }
  });
});

describe('objetivos y caso de la zona', () => {
  it('siempre hay un siguiente paso, corto, y cambia al avanzar', () => {
    const fin = llegar(resolver('contencion', 'eliminacion'));
    const pasos = [
      enElVagon(), llegar(enElVagon()), pelearCon(llegar(enElVagon()), 'puerta', 'maleta-ajena'), enElPuesto(), trasElTorno(), conLlave(),
      seguir(conLlave(), 'jefe'), alPie(), pelearCon(alPie(), 'escaleras', 'escaleras'), abajo(), llegar(seguir(abajo(), buena(0))), anteElJefe(),
      fin, seguir(fin, 'torno'), seguir(fin, 'torno', 'maleta-iniciales'), seguir(fin, 'torno', 'maleta-iniciales', 'tren'),
    ].map(objetivo);
    expect(new Set(pasos).size).toBe(pasos.length);
    for (const t of pasos) expect(t.length, t).toBeLessThanOrEqual(56);
  });

  it('todas las pistas de la zona están en algún sitio', () => {
    const p = seguir(
      seguir(trasElTorno(), 'norma', 'cartel', 'jefe', 'hija', 'familia-1987', 'familia-manana', 'familia-pendiente', 'puerta-maletas'), 'maleta-fluxor',
    );
    expect(new Set(p.pistas)).toEqual(new Set(pistasDe('clasificadora').map((x) => x.id)));
  });

  it('en la calle del puesto y en la sala de maletas se llega a todo, y todo responde', () => {
    const p = alPie();
    const maletas = seguir(p, 'puerta-maletas');
    for (const q of [p, maletas]) {
      const fuera = cosasDe(q).filter((c) => c.id !== 'tren').map((c) => c.id);
      expect(alcanzables(q).map((c) => c.id)).toEqual(fuera);
      for (const id of fuera) {
        const s = tocar(q, id);
        expect(s.lineas.length > 0 || s.despues !== undefined, id).toBe(true);
      }
    }
    expect(seguir(maletas, 'salida').mapa).toBe('puesto');
  });
});
