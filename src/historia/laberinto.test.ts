/** Los tres sectores del laberinto: lo que se hace en cada sala, el montacargas, el té y hasta dónde se vuelve al fallar. */
import { describe, expect, it } from 'vitest';
import { CAMINO, FRENTE_ESCALERAS, TRAMOS, sectorDe } from '../datos/clasificadora';
import { ENCUENTROS } from '../datos/encuentros';
import { AUTORIZACION_IMPOSIBLE, DEPOSITO, ETIQUETA_BUENA, LLAMADA, RECEPCION, SALA_TAZAS, type IdCama, type IdEtiqueta } from '../datos/guion-laberinto';
import { ENIGMAS, MALETAS } from '../datos/guion-clasificadora';
import { MAPAS } from '../datos/mapas';
import { PROTOCOLOS } from '../datos/protocolos';
import { MAPAS_SECTORES, SECTORES, type IdSector } from '../datos/sectores';
import { TUMORES } from '../datos/tumores';
import { sectorDe as sectorTumores } from '../mapa/tumores';
import { RONDAS_TE, descansarEnPosada, estadisticasDe, reposarEnSilla, rondasBebidas, type Partida } from '../progreso/progreso';
import { cosasDe } from './cosas';
import { ABIERTO, BASCULA, maletasDe, type Maletas } from './cosas-laberinto';
import { alLlegar, interactuar, objetivo, trasCombate, type Suceso } from './historia';
import { REGRESO, moverCintas, oyeVoces, tumoresEn, volverAEntrar, type Lado } from './laberinto';
import { alcanzables, recargar, seguir, tocar } from './paseo';
import { ABRIR, PALANCAS, abajo, alPie, anteElJefe, buena, conLlave, conPalanca, desviado, elegir, enPasillo, enSector, leerTodo, leido, llegar, pelear } from './paseo-clasificadora';

const texto = (lineas: unknown): string => JSON.stringify(lineas);
const opciones = (s: Suceso): string[] => (s.despues?.tipo === 'pregunta' ? s.despues.opciones.map((o) => o.texto) : []);
const locos = (p: Partida): Partida => ({ ...p, grupo: p.grupo.map((a) => ({ ...a, cordura: 0 })) });
const puesta = (p: Partida) => ({ pv: p.grupo.map((a) => a.pv), cordura: p.grupo.map((a) => a.cordura), dinero: p.dinero, inventario: p.inventario, encuentros: p.encuentros });

describe('el camino', () => {
  it('tres salas, cada una delante de sus dos bifurcaciones, y al final la máquina: los seis enigmas siguen siendo los mismos', () => {
    expect(CAMINO).toEqual([
      'sector-recepcion', 'laberinto-1', 'laberinto-2', 'sector-cintas', 'laberinto-3', 'laberinto-4', 'sector-deposito', 'laberinto-5', 'laberinto-6', 'clasificadora',
    ]);
    expect(TRAMOS.map((_, n) => sectorDe(n))).toEqual(SECTORES.flatMap((s) => [s, s]));
    expect(ENIGMAS.map((e) => e.puertas[e.buena])).toEqual(['', 'MAÑANA', 'LA QUE SUENA', 'PENDIENTE', 'NADIE', 'SIN SELLO']);
  });

  it('cada sala es de 21 por 12, se entra por suelo libre y se vuelve a ella sin quedarse pegado a la puerta', () => {
    for (const mapa of Object.values(MAPAS_SECTORES)) {
      expect([mapa.filas.length, ...new Set(mapa.filas.map((f) => f.length))]).toEqual([12, 21]);
    }
    for (const id of SECTORES) {
      const p = enSector(id);
      // Recién llegado no hay ninguna puerta a mano: una pulsación de más no devuelve al pasillo.
      const cerca = (q: Partida) => cosasDe(q).filter((c) => c.tipo === 'puerta' && Math.hypot(c.tileX - q.posicion.tileX, c.tileY - q.posicion.tileY) < 1.875).map((c) => c.id);
      expect(cerca(p), id).toEqual([]);
      expect(cerca(seguir(enPasillo(2 * SECTORES.indexOf(id)), 'salida')), `${id}, a la vuelta`).toEqual([]);
    }
  });

  it('hecho lo de una sala, no se repite nunca: ni al volver, ni recargando', () => {
    for (const id of SECTORES) {
      const p = recargar(ABRIR[id](enSector(id)));
      expect(p.marcas).toContain(ABIERTO[id]);
      expect(llegar(p).mapa).toBe(id);
      const paso = { 'sector-recepcion': 'arco', 'sector-cintas': 'compuerta', 'sector-deposito': 'control' }[id];
      const pasillo = llegar(seguir(p, paso));
      expect(seguir(seguir(pasillo, 'salida'), paso).mapa).toBe(pasillo.mapa);
    }
  });

  it('ni acertar ni equivocarse en las salas cuesta nada, ni gasta suerte', () => {
    for (const id of SECTORES) {
      const p = enSector(id);
      expect(puesta(ABRIR[id](p)), id).toEqual(puesta(p));
    }
  });
});

describe('recepción: que no os lea', () => {
  const sala = enSector('sector-recepcion');
  const conEtiquetas = seguir(sala, 'casillero');
  const pegar = (id: IdEtiqueta) => elegir(tocar(conEtiquetas, 'baul'), RECEPCION.etiquetas[id].texto);

  it('el arco no deja pasar, y sin etiquetas el baúl no sale', () => {
    expect(seguir(sala, 'arco').mapa).toBe('sector-recepcion');
    expect(opciones(tocar(sala, 'baul'))).toEqual([]);
  });

  it('solo pasa lo que no consta: lo de los muelles, disfrazarlo de objeto, aquí ya no vale', () => {
    for (const id of Object.keys(RECEPCION.etiquetas) as IdEtiqueta[]) {
      const s = pegar(id);
      expect(s.partida.marcas.includes('arco'), id).toBe(id === ETIQUETA_BUENA);
      if (id !== ETIQUETA_BUENA) expect(s.partida).toEqual(conEtiquetas);
    }
    expect(texto(pegar('loza').lineas)).toMatch(/no respira/);
  });

  it('la norma que se lee allí lo dice, y es la misma lógica que la puerta que viene detrás', () => {
    expect(texto(tocar(sala, 'pantalla').lineas)).toMatch(/no consta.*no se ve/);
    expect(ENIGMAS[0].puertas[ENIGMAS[0].buena]).toBe('');
  });

  it('el cajón da un tónico una vez; la máquina de los turnos se puede mirar, y nada de eso hace falta para seguir', () => {
    const uno = tocar(sala, 'cajon');
    const cuantos = (p: Partida) => p.inventario.find((o) => o.id === 'tonico-cordura')?.cantidad ?? 0;
    expect(cuantos(uno.partida)).toBe(cuantos(sala) + 1);
    expect(tocar(recargar(uno.partida), 'cajon').partida.inventario).toEqual(uno.partida.inventario);
    expect(tocar(sala, 'turnos').partida).toEqual(sala);
  });
});

describe('cintas: mover una maleta desde donde no está', () => {
  const sala = enSector('sector-cintas');
  const LADOS: Lado[] = ['oeste', 'este'];

  it('desde cualquier sitio se llega a la báscula con la que contesta: no hay forma de atascarse', () => {
    const clave = (m: Maletas) => `${m.azul}${m.roja}`;
    const pasos = (desde: Maletas): number => {
      const vistas = new Map([[clave(desde), 0]]);
      const cola = [desde];
      for (const m of cola) {
        if (m.azul === BASCULA) return vistas.get(clave(m))!;
        for (const lado of LADOS) {
          const n = moverCintas(m, lado);
          expect(n.azul).not.toBe(n.roja);
          if (!vistas.has(clave(n))) { vistas.set(clave(n), vistas.get(clave(m))! + 1); cola.push(n); }
        }
      }
      return Infinity;
    };
    for (let azul = 0; azul < 4; azul++) for (let roja = 0; roja < 4; roja++) if (azul !== roja) expect(pasos({ azul, roja }), `${azul}${roja}`).toBeLessThanOrEqual(6);
    // Al empezar hacen falta cinco, y a mitad pasa antes la que no es.
    expect(pasos(maletasDe(sala))).toBe(PALANCAS.length);
  });

  it('cada palanca se ve: la cámara va a donde ha salido la maleta, y si no se mueve nada, se dice', () => {
    const s = tocar(sala, 'palanca-este');
    const roja = cosasDe(s.partida).find((c) => c.id === 'maleta-roja')!;
    expect(s.despues).toMatchObject({ tipo: 'silencio', mira: { tileX: roja.tileX, tileY: roja.tileY } });
    expect(roja.tileY).not.toBe(cosasDe(sala).find((c) => c.id === 'maleta-roja')!.tileY);
    const parada = tocar(sala, 'palanca-oeste');
    expect([parada.despues, maletasDe(parada.partida)]).toEqual([undefined, maletasDe(sala)]);
    expect(texto(parada.lineas)).toMatch(/otra maleta delante/);
  });

  it('la compuerta pesa personas, no nombres: con la que lleva etiqueta no se abre', () => {
    expect(tocar(sala, 'compuerta').partida).toEqual(sala);
    const conRoja = PALANCAS.slice(0, 3).reduce(leido, sala);
    expect(maletasDe(conRoja).roja).toBe(BASCULA);
    const s = tocar(conRoja, 'compuerta');
    expect([s.partida.marcas.includes('compuerta'), texto(s.lineas)]).toEqual([false, expect.stringMatching(/PERSONAS: 0/)]);
    expect(ABRIR['sector-cintas'](sala).marcas).toContain('compuerta');
  });

  it('cuál contesta se ve sin sonido al golpear la taza, y recargar deja las maletas donde estaban', () => {
    const golpes = (p: Partida) => cosasDe(p).filter((c) => c.golpes).map((c) => c.id);
    expect([golpes(sala), golpes(leido(sala, 'taza'))]).toEqual([[], ['maleta-azul']]);
    const p = recargar(PALANCAS.slice(0, 2).reduce(leido, sala));
    expect(maletasDe(p)).toEqual({ azul: 1, roja: 2 });
    expect(p.marcas.filter((m) => /^cintas-/.test(m))).toHaveLength(1);
  });

  it('una partida tocada no las pone una encima de otra', () => {
    for (const mala of ['cintas-22', 'cintas-9', 'cintas-47']) expect(maletasDe({ marcas: [mala] })).toEqual(maletasDe({ marcas: [] }));
  });

  it('la carpeta de 1987 separa el «cuánto» del «pendiente» antes de llegar al cuarto enigma', () => {
    expect(texto(tocar(sala, 'expediente-1987').lineas)).toMatch(/¿Cuánto llevan esperando\?.*PENDIENTE/);
    expect(seguir(sala, 'expediente-1987').pistas).toContain('familias');
  });
});

describe('depósito: quién es quién', () => {
  const sala = enSector('sector-deposito');
  const indicar = (id: IdCama) => elegir(tocar(sala, 'control'), DEPOSITO.camas[id].titulo);

  it('ninguna voz dice su nombre, y entre las tres se sabe de quién es cada litera', () => {
    const ids = Object.keys(DEPOSITO.camas) as IdCama[];
    const llama = (id: IdCama) => ids.filter((otra) => `${DEPOSITO.camas[id].voz}`.includes(DEPOSITO.camas[otra].titulo));
    for (const id of ids) {
      expect(llama(id), id).toHaveLength(1);
      expect(texto(DEPOSITO.camas[id].texto), id).not.toContain(DEPOSITO.camas[id].titulo);
    }
    expect(new Set(ids.flatMap(llama)).size).toBe(ids.length);
  });

  it('la que no puede existir es la que ya está pagada; las otras dos no abren ni cuestan', () => {
    expect(indicar(AUTORIZACION_IMPOSIBLE).partida.marcas).toContain('control');
    expect(texto(DEPOSITO.camas[AUTORIZACION_IMPOSIBLE].texto)).toMatch(/PERMISO PREMIUM. Abonado/);
    for (const id of ['ramiro', 'benita'] as const) expect(indicar(id).partida).toEqual(sala);
  });

  it('lo del sello se lee antes de la última puerta aunque no se mire nada más', () => {
    expect(texto(tocar(sala, 'control').lineas)).toMatch(/Sin sello, no consta/);
    expect(ENIGMAS[5].puertas[ENIGMAS[5].buena]).toBe('SIN SELLO');
  });

  it('la taquilla da un botiquín una vez', () => {
    const p = seguir(sala, 'taquilla');
    expect(p.inventario).not.toEqual(sala.inventario);
    expect(seguir(recargar(p), 'taquilla').inventario).toEqual(p.inventario);
  });
});

describe('la sala de las tazas', () => {
  const sala = enSector('sector-deposito');
  const beber = (p: Partida, veces: number): Partida => {
    let s = tocar(p, 'sala-tazas');
    for (let i = 0; i < veces; i++) s = elegir(s, SALA_TAZAS.beber);
    return s.partida;
  };

  it('cura la locura sin gastar un objeto ni una moneda, y dice cuánto queda', () => {
    const p = recargar(beber(locos(sala), 1));
    expect(oyeVoces(p)).toBe(false);
    for (const a of p.grupo) expect(a.cordura).toBe(RONDAS_TE.cordura);
    expect([p.inventario, p.dinero]).toEqual([sala.inventario, sala.dinero]);
    const s = tocar(p, 'sala-tazas');
    expect(s.despues).toMatchObject({ tipo: 'pregunta', telon: 'tazas' });
    expect(s.despues?.tipo === 'pregunta' && s.despues.opciones[0].detalle).toMatch(new RegExp(`Quedan ${RONDAS_TE.cuantas - 1}`));
  });

  it('se acaba, no pasa del máximo ni levanta a nadie, y recargar no la rellena', () => {
    const caido = { ...locos(sala), grupo: locos(sala).grupo.map((a, i) => (i ? a : { ...a, pv: 0 })) };
    const p = recargar(beber(caido, RONDAS_TE.cuantas));
    expect(rondasBebidas(p)).toBe(RONDAS_TE.cuantas);
    expect([p.grupo[0].pv, p.grupo[0].cordura]).toEqual([0, 0]);
    for (const a of p.grupo.slice(1)) expect(a.cordura).toBe(Math.min(estadisticasDe(a).corduraMax, RONDAS_TE.cuantas * RONDAS_TE.cordura));
    const s = tocar(p, 'sala-tazas');
    expect(s.despues?.tipo === 'pregunta' && s.despues.opciones.map((o) => [o.texto, o.activo ?? true])).toEqual([[SALA_TAZAS.beber, false], [SALA_TAZAS.salir, true]]);
  });

  it('se rellena al descansar en el café, pagando o en la silla', () => {
    const p = { ...beber(locos(sala), 3), dinero: 500 };
    expect([rondasBebidas(descansarEnPosada(p).partida), rondasBebidas(reposarEnSilla(p).partida)]).toEqual([0, 0]);
    // Enteros y con la tetera vacía también se rellena, sin cobrar.
    const enteros = { ...descansarEnPosada({ ...sala, dinero: 500 }).partida, marcas: p.marcas };
    const r = descansarEnPosada(enteros);
    expect([rondasBebidas(enteros), rondasBebidas(r.partida), r.partida.dinero]).toEqual([3, 0, enteros.dinero]);
  });
});

describe('el montacargas', () => {
  it('solo llega a donde se ha estado, y desde el puesto se vuelve al sector en el que se iba', () => {
    const arriba = (p: Partida) => elegir(tocar(p, 'montacargas'), 'Arriba, al puesto').partida;
    const primero = arriba(enSector('sector-recepcion'));
    expect([primero.mapa, primero.posicion]).toEqual(['puesto', FRENTE_ESCALERAS]);
    // Sin haber pasado de la primera, se baja andando, sin preguntar.
    expect(tocar(primero, 'escaleras').partida.mapa).toBe('sector-recepcion');
    const tercero = arriba(enSector('sector-deposito'));
    const s = tocar(tercero, 'escaleras');
    expect(opciones(s)).toEqual([...SECTORES.map((id) => MAPAS[id].nombre), 'Dejarlo']);
    for (const id of SECTORES) {
      const p = recargar(elegir(s, MAPAS[id].nombre).partida);
      expect(p.mapa).toBe(id);
      expect(alcanzables(p).map((c) => c.id)).toEqual(expect.arrayContaining(['montacargas', 'salida']));
    }
  });

  it('tras caer se vuelve por él, sin repetir las puertas ya acertadas', () => {
    const caida = pelear(enSector('sector-cintas'), 'maleta-suelta', 'derrota');
    expect(caida.mapa).toBe('puesto');
    expect(opciones(tocar(caida, 'escaleras'))).toContain(MAPAS['sector-cintas'].nombre);
  });
});

describe('hasta dónde se vuelve con el castigo de la entrada (lo decide Javi)', () => {
  it('por ahora, hasta el principio; las dos opciones conservan lo resuelto, y solo una quita el montacargas', () => {
    expect(REGRESO).toBe('laberinto');
    const p = enPasillo(5);
    const [todo, sector] = [volverAEntrar(p, 5, 'laberinto'), volverAEntrar(p, 5, 'sector')];
    expect([todo.mapa, sector.mapa]).toEqual(['sector-recepcion', 'sector-deposito']);
    for (const q of [todo, sector]) for (const id of SECTORES) expect(q.marcas).toContain(ABIERTO[id]);
    expect(opciones(tocar(llegar(todo), 'montacargas'))).not.toContain(MAPAS['sector-cintas'].nombre);
    expect(opciones(tocar(llegar(sector), 'montacargas'))).toContain(MAPAS['sector-cintas'].nombre);
    // Y desde el principio se vuelve a llegar hasta la última puerta sin hacer nada dos veces.
    let q = llegar(todo);
    for (let n = 0; n < 6; n++) {
      if (n % 2 === 0) q = llegar(seguir(q, ['arco', 'compuerta', 'control'][n / 2]));
      q = llegar(seguir(q, buena(n)));
    }
    expect(q.mapa).toBe('clasificadora');
  });
});

describe('oyendo voces', () => {
  it('todo responde igual que cuerdo: la locura asusta, pero no esconde el camino', () => {
    for (const id of SECTORES) {
      const cuerdo = enSector(id);
      const loco = locos(cuerdo);
      expect(alcanzables(loco).map((c) => c.id)).toEqual(alcanzables(cuerdo).map((c) => c.id));
      for (const c of cosasDe(cuerdo)) expect(interactuar(loco, c.id)!.lineas, `${id}: ${c.id}`).toEqual(interactuar(cuerdo, c.id)!.lineas);
      expect(ABRIR[id](loco).marcas).toContain(ABIERTO[id]);
    }
  });

  it('el objetivo dice dónde curarse, y solo nombra el té cuando se sabe dónde está', () => {
    expect(objetivo(locos(enSector('sector-cintas')))).toMatch(/café/);
    expect(objetivo(locos(enSector('sector-cintas')))).not.toMatch(/té/);
    for (const p of [enSector('sector-deposito'), enPasillo(5), anteElJefe()]) expect(objetivo(locos(p))).toMatch(/té en el depósito/);
  });
});

describe('lo que sale andando por el laberinto', () => {
  it('solo en las salas, mientras no se haya abierto el paso; nunca en los pasillos ni ante la máquina', () => {
    for (const id of SECTORES) {
      expect(tumoresEn(enSector(id))).toBe(TUMORES[id]);
      expect(tumoresEn(ABRIR[id](enSector(id)))).toBeUndefined();
    }
    for (let n = 0; n < 6; n++) expect(tumoresEn(enPasillo(n))).toBeUndefined();
    // Una por sala, ganada o huida; en la calle del puesto, las de siempre.
    for (const como of ['victoria', 'huida'] as const) {
      const p = trasCombate(enSector('sector-cintas'), 'maleta-suelta', { resultado: como, enemigos: [] });
      expect([p.mapa, tumoresEn(recargar(p))], como).toEqual(['sector-cintas', undefined]);
      expect(tumoresEn(trasCombate(alPie(), 'maleta-suelta', { resultado: como, enemigos: [] }))).toBe(TUMORES.puesto);
    }
    expect(tumoresEn(anteElJefe())).toBeUndefined();
    expect(tumoresEn(alPie())).toBe(TUMORES.puesto);
  });

  it('ni donde se aparece, ni delante del té; lo conocido del puesto, y sin megafonía', () => {
    for (const id of SECTORES) {
      const zona = TUMORES[id]!;
      expect(sectorTumores(zona, MAPAS[id].entrada), id).toBeNull();
      // El sorteo más corto es más largo que lo que da de respiro al llegar.
      expect(zona.alLlegar).toBeLessThan(zona.cada[0]);
      for (const { encuentro } of zona.sectores.flatMap((s) => s.formaciones)) {
        expect(PROTOCOLOS[ENCUENTROS[encuentro].protocolo].id).not.toBe('no-contestes');
        expect(TUMORES.puesto!.sectores.flatMap((s) => s.formaciones.map((f) => f.encuentro))).toContain(encuentro);
      }
    }
    expect(sectorTumores(TUMORES['sector-deposito']!, { tileX: 2, tileY: 5 })).toBeNull();
  });
});

describe('la primera llamada del laberinto', () => {
  const bajar = (p: Partida) => seguir(seguir(desviado(llegar(p)), 'jefe', 'hija'), 'escaleras');

  it('nombra a quien firmó, una sola vez; recargar a medias la repite', () => {
    const p = { ...abajo(), marcas: abajo().marcas.filter((m) => !['llamada', 'sector-recepcion'].includes(m)) };
    const s = alLlegar(p)!;
    expect(s.lineas).toEqual([...LLAMADA('Crawly'), RECEPCION.llega]);
    expect(s.partida.marcas).not.toContain('llamada');
    expect(alLlegar(recargar(leerTodo(s, p).partida))).toBeNull();
  });

  it('firme quien firme, es ese a quien conoce', () => {
    for (const quien of ['Fluxor', 'Pristel', 'Crawly']) {
      const p = conLlave('contencion', quien);
      expect(p.marcas.filter((m) => m.startsWith('firma-'))).toEqual([`firma-${quien.toLowerCase()}`]);
    }
    expect(bajar(conPalanca()).mapa).toBe('sector-recepcion');
  });

  it('en una partida de antes no se sabe quién firmó: llama a los tres, sin inventarse a nadie', () => {
    const p = { ...abajo(), marcas: abajo().marcas.filter((m) => !/^(llamada|sector-recepcion|firma-)/.test(m)) };
    expect(alLlegar(p)!.lineas).toEqual([...LLAMADA(null), RECEPCION.llega]);
  });
});

describe('partidas de antes de los sectores', () => {
  const vieja = (p: Partida): Partida => ({
    ...p, marcas: p.marcas.filter((m) => !/^(sector-|sube-|firma-|cintas-|leida-|cama-)/.test(m) && !['llamada', 'arco', 'compuerta', 'control', 'etiquetas', 'taza-cintas'].includes(m)),
  });

  it('dentro de un pasillo se sigue hacia delante; lo que queda por delante sí pide lo suyo', () => {
    const p = recargar(vieja(enPasillo(2)));
    expect(alLlegar(p)).toBeNull();
    expect(seguir(p, buena(2)).mapa).toBe('laberinto-4');
    expect(llegar(seguir(llegar(seguir(p, buena(2))), buena(3))).mapa).toBe('sector-deposito');
  });

  it('volviendo hacia atrás nunca se queda encerrada: la sala que no tenía resuelta se puede resolver desde ese lado', () => {
    for (const n of [0, 2, 4]) {
      const p = llegar(seguir(vieja(enPasillo(n)), 'salida'));
      const id = p.mapa as IdSector;
      expect(SECTORES).toContain(id);
      expect(ABRIR[id](p).marcas).toContain(ABIERTO[id]);
      expect(seguir(p, 'salida').mapa).toBe(n ? TRAMOS[n - 1] : 'puesto');
    }
  });
});

describe('lo que pedía aclararse', () => {
  it('la maleta que practica su nombre no es la de Fluxor: cada etiqueta, su nombre y su fecha', () => {
    expect(texto(MALETAS.practica)).toMatch(/GERMÁN OCHOA, de anteayer/);
    expect(texto(MALETAS.practica)).not.toMatch(/Fluxor|mañana/i);
    expect(texto(MALETAS.fluxor)).toMatch(/FLUXOR/i);
  });
});
