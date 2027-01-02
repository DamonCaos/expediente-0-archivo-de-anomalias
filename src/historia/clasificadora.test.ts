/** La segunda zona recorrida a pie, sin abrir el juego: los dos finales de Brumalta por los dos de aquí. */
import { describe, expect, it, vi } from 'vitest';
import { pistasDe } from '../datos/caso';
import { CAMINO, FRENTE_ESCALERAS, TRAMOS } from '../datos/clasificadora';
import { ENCUENTROS } from '../datos/encuentros';
import {
  AL_BAJAR, BAJADA, CONVERSACION_VAGON, DESPUES_PUESTO, ENIGMAS, HIJA, MEGAFONIA_LLEGADA, PRECIO_PREMIUM,
} from '../datos/guion-clasificadora';
import { CONTESTAN, REJA_TRASLADO } from '../datos/guion-ciudad';
import { MAPAS } from '../datos/mapas';
import { nombreDe } from '../datos/personajes';
import { azar } from '../combate/bots';
import { crearAnomalias } from '../combate/combatientes';
import { anunciar } from '../combate/llamada';
import { crearCombate } from '../combate/motor';
import type { EstadoMotor } from '../combate/tipos';
import { PROTOCOLOS } from '../datos/protocolos';
import { SECTORES, type IdSector } from '../datos/sectores';
import { opcionesTitulo } from '../interfaz/titulo';
import {
  aplicarResultadoCombate, combatientesDesdePartida, empezarZona, invocacionesDe, partidaNueva, type Partida,
} from '../progreso/progreso';
import { TASA_CORDURA } from './clasificadora';
import { CASTIGOS, oyeVoces, type Castigo } from './laberinto';
import { alAlcance, cosasDe, rotulosDe } from './cosas';
import { alLlegar, objetivo, trasCombate, type Opcion, type Suceso } from './historia';
import { alcanzables, recargar, seguir, tocar } from './paseo';
import {
  ABRIR, RUTAS, abajo, aLaCinta, alPie, anteElJefe, buena, cerrada, conLlave, conPalanca, desviado, elegir, enElPuesto, enElVagon, enPasillo, enSector,
  leerTodo, llegar, pelear, pelearCon, resolver, trasElTorno, leido,
} from './paseo-clasificadora';
import type { Desenlace } from './tipos';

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

  it('si se pierde o se huye en la palanca, quien la guarda sigue delante: se ve, no se pasa y se le puede volver a tocar', () => {
    for (const fin of ['derrota', 'huida'] as const) {
      const caida = pelearCon(aLaCinta(alPie()), 'escaleras', 'escaleras', fin);
      // Caer lleva al café; huir, a unos pasos de la palanca.
      expect(caida.mapa).toBe(fin === 'derrota' ? 'puesto' : 'cinta');
      const p = fin === 'derrota' ? seguir(caida, 'muelles', 'bajada') : caida;
      // La escena guarda cada cosa por su id: con dos iguales, la segunda no se dibujaba.
      const ids = cosasDe(p).map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(cosasDe(p).find((c) => c.id === 'escaleras')).toMatchObject({ tipo: 'anomalia', encuentro: 'escaleras', bloquea: true, dibujo: 'burocratico-fentanilo' });
      const ganada = pelearCon(p, 'escaleras', 'escaleras');
      const cosas = cosasDe(ganada).map((c) => c.id);
      expect([cosas.includes('escaleras'), cosas.includes('palanca')]).toEqual([false, true]);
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
    p = pelearCon(aLaCinta(p), 'escaleras', 'escaleras', 'huida');
    expect(p.responsable).toBeNull();
  });

  it('las escaleras piden la llave, haber dejado a Varela a salvo y haber oído a los dos', () => {
    const noBaja = (p: Partida) => { const s = tocar(p, 'escaleras'); expect(s.despues).toBeUndefined(); return s.lineas; };
    expect(noBaja(trasElTorno())).toEqual(BAJADA.cerrada);
    expect(noBaja(seguir(conLlave(), 'jefe', 'hija'))).toEqual(REJA_TRASLADO);
    // Ganar la pelea no basta: falta desviar la maleta.
    expect(noBaja(seguir(conPalanca(), 'cocina'))).toEqual(REJA_TRASLADO);
    const sinOir = desviado(llegar(pelearCon(aLaCinta(conLlave()), 'escaleras', 'escaleras', 'eliminada')));
    expect(noBaja(sinOir)).toEqual(BAJADA.faltaOir);
    expect(noBaja(seguir(sinOir, 'hija'))).toEqual(BAJADA.faltaOir);
    const s = tocar(seguir(sinOir, 'hija', 'jefe'), 'escaleras');
    expect(s.partida).toMatchObject({ mapa: 'sector-recepcion', fase: 'archivo' });
    // Antes de bajar se oye cuánta gente contesta; al volver a bajar, ya no.
    expect(s.lineas).toEqual(expect.arrayContaining(CONTESTAN));
    expect(tocar(seguir(llegar(s.partida), 'salida'), 'escaleras').lineas).toEqual([]);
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
    const p = seguir(ABRIR['sector-recepcion'](abajo()), 'arco');
    expect(alLlegar(p)!.lineas).toEqual([ENIGMAS[0].enigma]);
    expect(alLlegar(recargar(llegar(p)))).toBeNull();
    expect(tocar(llegar(p), 'letrero').lineas).toEqual([ENIGMAS[0].enigma]);
  });

  const mala = (n: number) => `puerta-${(ENIGMAS[n].buena ? 0 : 1) + 1}`;
  const cualFue = (p: Partida, s: Suceso): string => (s.despues?.tipo === 'combate' ? 'combate' : s.despues?.tipo === 'viaje' ? 'entrada'
    : s.partida.grupo.every((a) => a.cordura === 0) ? 'locura' : `?${p.mapa}`);

  // Hasta ahora la tirada salía de la partida guardada, y desde el mismo guardado el mismo fallo traía siempre lo
  // mismo. Javi lo quiere imprevisible: se tira al fallar. Lo que se mantiene es que recargar después no lo quita.
  it('en cualquier encrucijada y por cualquiera de sus puertas malas puede salir cualquiera de los tres, por igual', () => {
    const rng = azar(2027);
    ENIGMAS.forEach(({ puertas, buena: bien }, n) => {
      const p = enPasillo(n);
      puertas.forEach((_, i) => {
        if (i === bien) return;
        const veces = Object.fromEntries(CASTIGOS.map((c) => [c, 0]));
        for (let k = 0; k < 600; k++) veces[cualFue(p, tocar(p, `puerta-${i + 1}`, rng))] += 1;
        for (const c of CASTIGOS) expect(veces[c] / 600, `pasillo ${n + 1}, puerta ${i + 1}: ${c}`).toBeGreaterThan(0.25);
      });
    });
  });

  it('no hay patrón: lo que salió la vez anterior no dice lo que sale después', () => {
    const rng = azar(6);
    const p = enPasillo(2);
    const salidas = Array.from({ length: 3000 }, () => cualFue(p, tocar(p, mala(2), rng)));
    for (const antes of CASTIGOS) {
      const siguientes = salidas.slice(1).filter((_, i) => salidas[i] === antes);
      for (const c of CASTIGOS) expect(siguientes.filter((s) => s === c).length / siguientes.length, `${antes} y luego ${c}`).toBeCloseTo(1 / 3, 1);
    }
  });

  it('la partida guardada no lo decide, ni se gasta nada suyo: se tira en el momento', () => {
    const p = recargar(enPasillo(0));
    const suerte = vi.spyOn(Math, 'random');
    try {
      const salen = CASTIGOS.map((_, i) => {
        suerte.mockReturnValue((i + 0.5) / CASTIGOS.length);
        const s = tocar(p, mala(0));
        expect(s.partida.encuentros).toEqual(p.encuentros);
        return cualFue(p, s);
      });
      expect(salen).toEqual(CASTIGOS);
    } finally { suerte.mockRestore(); }
  });

  const conCastigo = (cual: Castigo, n = 1): { antes: Partida; s: Suceso } => {
    const antes = enPasillo(n);
    const s = tocar(antes, mala(n), () => (CASTIGOS.indexOf(cual) + 0.5) / CASTIGOS.length);
    expect(cualFue(antes, s)).toBe(cual);
    return { antes, s };
  };

  it('lo que sale queda apuntado antes de leerlo: recargar no lo quita', () => {
    for (const cual of CASTIGOS) {
      const { antes, s } = conCastigo(cual);
      expect(recargar(s.partida), cual).not.toEqual(antes);
    }
  });

  // Desde la revisión 007 el laberinto empieza en la sala de recepción: «a la entrada» es ahí, y lo que
  // se hizo en cada sala sigue hecho. Lo que se pierde, en laberinto.test.ts.
  it('a la entrada: se empieza otra vez desde la sala de recepción, sin repetir lo ya resuelto', () => {
    const { s } = conCastigo('entrada', 3);
    expect([s.partida.mapa, s.partida.posicion]).toEqual(['sector-recepcion', MAPAS['sector-recepcion'].entrada]);
    expect(seguir(recargar(llegar(s.partida)), 'arco', buena(0)).mapa).toBe('laberinto-2');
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

  it('en cada sitio del camino se llega a todo, y se puede volver al anterior', () => {
    CAMINO.slice(0, -1).forEach((id, i) => {
      const p = id.startsWith('sector-') ? enSector(id as IdSector) : enPasillo((TRAMOS as readonly string[]).indexOf(id));
      expect(p.mapa).toBe(id);
      expect(alcanzables(p).map((c) => c.id)).toEqual(cosasDe(p).map((c) => c.id));
      const atras = seguir(p, 'salida');
      expect(atras.mapa).toBe(i ? CAMINO[i - 1] : 'puesto');
      expect(alcanzables(atras).length).toBeGreaterThan(0);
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
    const sinOir = desviado(llegar(pelearCon(aLaCinta(conLlave()), 'escaleras', 'escaleras')));
    const pasos = [
      enElVagon(), llegar(enElVagon()), pelearCon(llegar(enElVagon()), 'puerta', 'maleta-ajena'), enElPuesto(), trasElTorno(), conLlave(),
      seguir(conLlave(), 'campamento', 'con-prisa', 'salida'), seguir(conLlave(), 'campamento', 'con-prisa', 'salida', 'muelles'), aLaCinta(conLlave()),
      conPalanca(), sinOir, seguir(sinOir, 'jefe'), seguir(sinOir, 'jefe', 'hija'), ...SECTORES.flatMap((id) => [enSector(id), ABRIR[id](enSector(id))]), enPasillo(0), enPasillo(1), anteElJefe(),
      fin, seguir(fin, 'torno'), seguir(fin, 'torno', 'maleta-iniciales'), seguir(fin, 'torno', 'maleta-iniciales', 'tren'),
    ].map(objetivo);
    expect(new Set(pasos).size).toBe(pasos.length);
    for (const t of pasos) expect(t.length, t).toBeLessThanOrEqual(56);
  });

  it('todas las pistas de la zona están en algún sitio', () => {
    const calle = seguir(conLlave(), 'norma', 'cartel', 'jefe', 'hija', 'puerta-maletas', 'maleta-fluxor', 'salida', 'campamento');
    const p = seguir(calle, 'familia-1987', 'familia-manana', 'familia-pendiente', 'solicitud', 'con-prisa', 'salida', 'muelles', 'aviso-equipaje');
    expect(new Set(p.pistas)).toEqual(new Set(pistasDe('clasificadora').map((x) => x.id)));
  });

  it('en la calle y en los sitios a los que se entra desde ella se llega a todo, y todo responde', () => {
    const p = conPalanca();
    const puesto = desviado(p);
    const campamento = seguir(puesto, 'campamento');
    const conUrnas = seguir(leido(puesto, 'padre'), 'campamento');
    for (const q of [p, puesto, campamento, conUrnas, seguir(puesto, 'muelles'), seguir(puesto, 'cocina'), seguir(puesto, 'puerta-maletas')]) {
      const hay = cosasDe(q).filter((c) => c.id !== 'tren').map((c) => c.id);
      expect(new Set(hay).size, q.mapa).toBe(hay.length);
      expect(alcanzables(q).map((c) => c.id), q.mapa).toEqual(hay);
      for (const id of hay) {
        const s = tocar(q, id);
        expect(s.lineas.length > 0 || s.despues !== undefined, `${q.mapa}: ${id}`).toBe(true);
      }
      // De todos se vuelve al puesto, y al salir de cualquiera no hay nada al alcance que devuelva dentro.
      if (q.mapa === 'puesto') continue;
      const fuera = seguir(q, 'salida');
      expect(['puesto', 'muelles']).toContain(fuera.mapa);
      expect(cosasDe(fuera).filter((c) => alAlcance(fuera.posicion, c)).map((c) => c.id), q.mapa).toEqual([]);
    }
  });
});
