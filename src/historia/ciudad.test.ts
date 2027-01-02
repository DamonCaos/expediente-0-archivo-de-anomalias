/** El campamento, los muelles y la cinta: el traslado de Varela, la familia Ibarra y lo que pasa con las partidas de antes. */
import { describe, expect, it } from 'vitest';
import { AL_PASAR, CHARLAS_TREN, ESCENAS_TRIO, REACCIONES, type AlPasar, type EscenaTrio } from '../datos/guion-trio';
import { ANTES_DE_DECIDIR, SALIDAS } from '../datos/guion-familia';
import * as FAMILIA from '../datos/guion-familia';
import { PULSO } from '../datos/ciudad';
import * as CIUDAD from '../datos/guion-ciudad';
import { HIJA, JEFE, MEGAFONIA } from '../datos/guion-clasificadora';
import { MAPAS } from '../datos/mapas';
import { PERSONAJES } from '../datos/personajes';
import { leerPartida, serializarPartida } from '../progreso/guardado';
import type { Partida } from '../progreso/progreso';
import { alAlcance, cosasDe, sePisa } from './cosas';
import { cintaEnMarcha, faltaRetirada, piezasDe, trasladoPendiente } from './cosas-ciudad';
import { alLlegar, objetivo } from './historia';
import { alPasar, yaDicho } from './al-pasar';
import { alcanzables, andar, recargar, seguir, tocar } from './paseo';
import {
  RUTAS, aLaCinta, abajo, alPie, conLlave, conLosIbarra, conPalanca, desviado, elegir, enElVagon, enSector, leerTodo, leido, llegar, pelearCon,
  resolver, trasElTorno,
} from './paseo-clasificadora';

const { BUENA, CINTA, FAMILIA_IBARRA, IBARRA, MUELLES, RETIRADA, VECINOS_COLA } = CIUDAD;
const hay = (p: Partida, id: string) => cosasDe(p).find((c) => c.id === id);
const texto = (lineas: unknown[]) => JSON.stringify(lineas);

describe('la retirada', () => {
  it('al firmar, PEC se lleva a Varela: la maleta contesta, el lector la da por vacía y detrás contestan muchas', () => {
    const firma = elegir(tocar(trasElTorno(), 'consigna'), 'Maleta parda', 'Una persona', 'Crawly');
    // La cámara va a la maleta, que sigue ahí mientras se lee.
    expect(firma.despues).toMatchObject({ tipo: 'silencio', mira: { tileX: 22, tileY: 17 } });
    expect(hay(firma.partida, 'varela')).toMatchObject({ tileX: 22, tileY: 17, golpes: [3, 1] });
    const { partida, lineas } = leerTodo(firma, firma.partida);
    expect(texto(lineas)).toMatch(/sin actividad.*golpea una taza.*tres golpes seguidos y uno suelto.*«VACÍA».*Detrás de la pared contesta otra.*decenas/);
    expect(hay(partida, 'varela')).toBeUndefined();
    expect(partida.pistas).toContain('ritmo');
    expect(partida.responsable).toBe('crawly');
    // Leída, no vuelve; a medias, se repite sin volver a firmar.
    expect(alLlegar(recargar(partida))).toBeNull();
    const aMedias = recargar(firma.partida);
    expect(leerTodo(alLlegar(aMedias), aMedias)).toEqual({ partida, lineas: RETIRADA });
  });

  it('a los muelles solo entra mercancía: los albaranes los da quien quiere irse por la cinta', () => {
    const p = conLlave();
    expect([tocar(p, 'muelles').lineas, tocar(p, 'muelles').despues]).toEqual([MUELLES.cerrada, undefined]);
    const q = seguir(p, 'campamento', 'con-prisa', 'salida', 'muelles');
    expect(q.mapa).toBe('muelles');
    // Se pueden pedir antes de que haga falta, y ver la calle; a la cinta no se baja mientras no se hayan llevado a nadie.
    const pronto = seguir(trasElTorno(), 'campamento', 'con-prisa', 'salida', 'muelles');
    expect(tocar(pronto, 'bajada').lineas).toEqual(MUELLES.bajadaCerrada);
  });
});

describe('la cinta', () => {
  it('con quien guarda la palanca fuera de combate se para, y vuelve a andar al desviar el bulto', () => {
    const antes = aLaCinta(alPie());
    expect([cintaEnMarcha(antes), hay(antes, 'bulto-centro'), hay(antes, 'escaleras')?.encuentro]).toEqual([true, undefined, 'escaleras']);
    const p = conPalanca();
    expect([cintaEnMarcha(p), hay(p, 'escaleras'), hay(p, 'palanca')?.verbo]).toEqual([false, undefined, 'Mover']);
    const q = elegir(tocar(p, 'palanca'), CINTA.bultos[BUENA.bulto].nombre, CINTA.bocas[BUENA.boca].nombre).partida;
    expect([cintaEnMarcha(q), hay(q, 'bulto-centro'), trasladoPendiente(q)]).toEqual([true, undefined, false]);
  });

  it('se acierta sin sonido y sin la pista de las tazas: el ritmo se ve en el asa y se lee', () => {
    const sinTazas = llegar(pelearCon(aLaCinta(conLlave()), 'escaleras', 'escaleras'));
    expect(sinTazas.pistas).not.toContain('tazas');
    const golpes = (id: string) => hay(sinTazas, `bulto-${id}`)!.golpes;
    // Solo una lleva el ritmo que se vio en el andén; las otras, otro o ninguno.
    expect([golpes('izquierda'), golpes('centro'), golpes('derecha')]).toEqual([undefined, [3, 1], [2, 2]]);
    for (const id of ['izquierda', 'centro', 'derecha'] as const) expect(tocar(sinTazas, `bulto-${id}`).lineas).toEqual(CINTA.bultos[id].texto);
    expect(desviado(sinTazas)).toMatchObject({ mapa: 'puesto' });
  });

  it('equivocarse de bulto o de boca no cuesta nada y se puede repetir', () => {
    const p = conPalanca();
    for (const bulto of Object.values(CINTA.bultos)) for (const boca of Object.values(CINTA.bocas)) {
      const s = elegir(tocar(p, 'palanca'), bulto.nombre, boca.nombre);
      const bien = bulto === CINTA.bultos[BUENA.bulto] && boca === CINTA.bocas[BUENA.boca];
      expect(trasladoPendiente(s.partida), `${bulto.nombre}, ${boca.nombre}`).toBe(!bien);
      if (!bien) expect(s.partida).toBe(p);
      expect(s.lineas.length).toBeGreaterThan(0);
    }
  });

  it('adónde da cada boca se ve desde la calle, y en la palanca se recuerda lo visto y nada más', () => {
    const detalles = (p: Partida) => {
      const s = elegir(tocar(p, 'palanca'), CINTA.bultos.centro.nombre);
      return s.despues?.tipo === 'pregunta' ? s.despues.opciones.slice(0, 3).map((o) => o.detalle) : [];
    };
    const p = conPalanca();
    expect(detalles(p)).toEqual([CINTA.sinVer, CINTA.sinVer, CINTA.sinVer]);
    const visto = seguir(p, 'salida', 'boca-verde', 'boca-azul', 'bajada');
    expect(detalles(visto)).toEqual([CINTA.sinVer, CINTA.bocas.azul.da, CINTA.bocas.verde.da]);
  });

  it('desviado, Varela queda donde la hija lo ve, dentro de su maleta hasta la decisión final, y la cocina es un atajo', () => {
    const p = desviado(conPalanca());
    const [varela, hija] = [hay(p, 'varela')!, hay(p, 'hija')!];
    expect(Math.hypot(varela.tileX - hija.tileX, varela.tileY - hija.tileY)).toBeLessThan(4);
    expect(varela).toMatchObject({ dibujo: 'maleta-parda', golpes: [3, 1] });
    expect(seguir(p, 'cocina').mapa).toBe('cinta');
    // Hasta haber pasado por ella, desde la calle no se ve.
    expect(hay(alPie(), 'cocina')).toBeUndefined();
    for (const fin of RUTAS) {
      const q = llegar(resolver('contencion', fin));
      expect(hay(q, 'varela')).toMatchObject({ tileX: varela.tileX, dibujo: fin === 'contencion' ? 'maleta-parda' : 'maleta-abierta' });
    }
  });

  it('caer o huir deja volver, sin perder la firma ni la maleta', () => {
    for (const como of ['derrota', 'huida'] as const) {
      const p = pelearCon(aLaCinta(alPie()), 'escaleras', 'escaleras', como);
      expect([trasladoPendiente(p), p.marcas.includes('llave')]).toEqual([true, true]);
      expect(alLlegar(p)).toBeNull();
      const otra = como === 'derrota' ? seguir(p, 'muelles', 'bajada') : p;
      expect(hay(otra, 'escaleras')?.encuentro).toBe('escaleras');
    }
  });
});

describe('las dos rarezas aprobadas por Javi', () => {
  const enLosMuelles = (p: Partida) => seguir(p, 'campamento', 'con-prisa', 'salida', 'muelles');
  const todo = (p: Partida, id: string) => texto(tocar(p, id).lineas);

  it('el agua enseña a quien va dentro: se ve en dos charcos, y quien ha vuelto a salir ya no está', () => {
    const p = enLosMuelles(trasElTorno());
    expect(todo(p, 'charco')).toMatch(/El agua no es vinculante.*sentados, en fila.*dejó de verse/);
    expect(todo(p, 'acompanado')).toMatch(/En el charco de al lado se ve a alguien pequeño/);
    expect(['charco', 'acompanado'].map((id) => hay(p, id)!.reflejo?.dibujo)).toEqual(['reflejo-fila', 'reflejo-uno']);
    for (const fin of RUTAS) {
      const q = seguir(llegar(resolver('contencion', fin)), 'muelles');
      expect(tocar(q, 'charco').lineas).toEqual(MUELLES.charcoDespues[fin]);
      expect(['charco', 'acompanado'].map((id) => Boolean(hay(q, id)!.reflejo)), fin).toEqual(Array(2).fill(fin === 'contencion'));
    }
  });

  it('sirve: con Varela en la cinta descarta la maleta que lleva su nombre, sin decir cuál es ni hacer falta para acertar', () => {
    const p = enLosMuelles(conLlave());
    expect([hay(p, 'charco')!.reflejo?.dibujo, hay(p, 'charco')!.pendiente]).toEqual(['reflejo-fila-varela', true]);
    expect(tocar(p, 'charco').lineas).toContain(MUELLES.charco.varela);
    // La etiqueta que se ve en el agua la llevan dos de las tres; el resto lo dice el asa.
    const vacias = Object.values(CINTA.bultos).filter((b) => b.detalle.includes('«VACÍA»'));
    expect([MUELLES.charco.varela.includes('«VACÍA»'), vacias.length, vacias.includes(CINTA.bultos[BUENA.bulto])]).toEqual([true, 2, true]);
    const visto = recargar(seguir(p, 'charco'));
    expect(hay(visto, 'charco')!.pendiente).toBe(false);
    // Desviado, en la cinta ya no está; y todas las demás pruebas de la cinta aciertan sin haber mirado el agua.
    const despues = seguir(desviado(conPalanca()), 'muelles');
    expect([hay(despues, 'charco')!.reflejo?.dibujo, tocar(despues, 'charco').lineas.includes(MUELLES.charco.varela)]).toEqual(['reflejo-fila', false]);
  });

  it('la cuerda de la cola tiene pulso, suelta va más deprisa, y nadie lo explica', () => {
    const p = seguir(trasElTorno(), 'campamento');
    expect(todo(p, 'cola')).toMatch(/Tiene pulso.*se acelera.*se calma.*duerme atado.*Catenaria homologada/);
    expect(hay(p, 'cola')!.pulso).toBe(PULSO.cogida);
    for (const fin of RUTAS) {
      const q = seguir(llegar(resolver('contencion', fin)), 'campamento');
      expect(hay(q, 'cola')!.pulso, fin).toBe(fin === 'eliminacion' ? PULSO.suelta : PULSO.cogida);
    }
    // No es pista de nada: no apunta ni cambia la partida.
    expect(tocar(p, 'cola').partida).toBe(p);
  });
});

describe('partidas de antes de la ampliación', () => {
  /** La de antes: lo mismo, pero sin ninguna de las marcas ni pistas nuevas. */
  const deAntes = (p: Partida, cambios: Partial<Partida> = {}): Partida => {
    const nuevas = ['retirada', 'traslado', 'cocina', 'albaranes', 'porton', 'bajada', 'cinta-parada', 'urnas'];
    const vieja = {
      ...p, mapa: 'puesto' as const, posicion: { tileX: 21, tileY: 8 }, marcas: p.marcas.filter((m) => !nuevas.includes(m) && !/^(bulto|boca|llegada)-/.test(m)),
      pistas: p.pistas.filter((x) => x !== 'ritmo'), ...cambios,
    };
    const lectura = leerPartida(serializarPartida(vieja));
    if (!('partida' in lectura)) throw new Error('no se lee');
    return lectura.partida;
  };

  it('firmada y con la reja por abrir: ve el traslado al volver, sin firmar otra vez ni perder al responsable', () => {
    const p = deAntes(conLlave('contencion', 'Pristel'), { marcas: ['parada', 'megafonia', 'informe', 'torno', 'llave', 'reja'] });
    expect(faltaRetirada(p)).toBe(true);
    const q = llegar(p);
    expect([trasladoPendiente(q), q.responsable]).toEqual([true, 'pristel']);
    expect(texto(tocar(q, 'consigna').lineas)).toMatch(/Responsable: Pristel/);
    expect(desviado(llegar(pelearCon(aLaCinta(q), 'escaleras', 'escaleras')))).toMatchObject({ mapa: 'puesto' });
  });

  it('con quien guardaba la reja ya vencido, se baja sin repetir nada: ni traslado, ni pelea, ni premios', () => {
    const p = deAntes(desviado(conPalanca()));
    expect([p.resueltos.includes('escaleras'), faltaRetirada(p), trasladoPendiente(p), alLlegar(p)]).toEqual([true, false, false, null]);
    expect(objetivo(p)).toBe('Las escaleras, al pie de la máquina');
    expect(hay(p, 'varela')).toMatchObject({ tileX: 22, tileY: 17 });
    const s = tocar(p, 'escaleras');
    expect([s.partida.mapa, s.partida.dinero, s.partida.inventario]).toEqual(['sector-recepcion', p.dinero, p.inventario]);
    // Y si se asoma a lo nuevo, hay calle y hay cinta, pero a nadie a quien volver a ganar.
    const cinta = seguir(p, 'campamento', 'con-prisa', 'salida', 'muelles');
    expect(tocar(cinta, 'bajada').lineas).toEqual(MUELLES.bajadaCerrada);
  });

  it('dentro del laberinto o con el caso cerrado sigue donde estaba', () => {
    const dentro = deAntes(abajo(), { mapa: 'laberinto-1', posicion: MAPAS['laberinto-1'].entrada, marcas: ['laberinto-1'] });
    expect([dentro.mapa, alLlegar(dentro)]).toEqual(['laberinto-1', null]);
    for (const fin of RUTAS) {
      const p = deAntes(llegar(resolver('contencion', fin)));
      expect([p.desenlace, alLlegar(p), faltaRetirada(p), trasladoPendiente(p)]).toEqual([fin, null, false, false]);
      expect(alcanzables(p).map((c) => c.id)).toEqual(expect.arrayContaining(['campamento', 'muelles', 'varela']));
    }
  });

  it('guardada justo donde ahora hay una silla, se aparece en suelo libre', () => {
    const p = deAntes(trasElTorno(), { posicion: { tileX: 15, tileY: 18 } });
    expect(piezasDe(p).map(([d]) => d)).toEqual(['sillas-urnas']);
    expect(sePisa(p, p.posicion.tileX, p.posicion.tileY)).toBe(true);
  });
});

describe('la familia Ibarra', () => {
  it('ante el torno pasan los muertos y no los vivos; después, el padre vuelve a casa con las sillas', () => {
    const p = trasElTorno();
    expect(hay(p, 'padre')).toBeDefined();
    const s = tocar(p, 'padre');
    expect(texto(s.lineas)).toMatch(/dos sillas.*billete sujeto con una goma.*Le veo mucho mejor.*no figuran.*es equipaje/i);
    const q = recargar(leido(p, 'padre'));
    expect([hay(q, 'padre'), piezasDe(q)]).toEqual([undefined, []]);
    const casa = seguir(q, 'campamento');
    expect(hay(casa, 'padre')).toBeDefined();
    // A medias, se repite; leída, no.
    expect(tocar(recargar(s.partida), 'padre').lineas).toEqual(FAMILIA_IBARRA.urnas);
  });

  it('a cada hijo se le oye por separado y cada uno quiere lo suyo; la solicitud y el aviso quedan en el caso', () => {
    const casa = seguir(leido(trasElTorno(), 'padre'), 'campamento');
    const [hijo, hija] = ['hijo', 'hija-pequena'].map((id) => texto(tocar(casa, id).lineas));
    expect(hijo).not.toBe(hija);
    expect([hijo, hija].map((t) => [IBARRA.hijo, IBARRA.hija].map((n) => t.includes(`"quien":"${n}"`)))).toEqual([[true, false], [false, true]]);
    const p = seguir(casa, 'solicitud', 'con-prisa', 'salida', 'muelles', 'aviso-equipaje');
    expect(p.pistas).toEqual(expect.arrayContaining(['solicitud', 'equipaje']));
  });

  it('no hace falta para nada de la ruta principal, y sin descubrirla no se le atribuye nada a nadie', () => {
    const p = resolver('contencion', 'contencion');
    expect([p.marcas.includes('urnas'), p.pistas.includes('solicitud')]).toEqual([false, false]);
    for (const fin of RUTAS) {
      const q = seguir(llegar(resolver('contencion', fin)), 'campamento');
      expect(hay(q, 'padre')).toBeDefined();
      expect(piezasDe(q).map(([d]) => d)).toEqual(['casa-familia']);
      const dicho = ['madre', 'padre'].map((id) => texto(tocar(q, id).lineas)).join();
      expect(dicho).not.toMatch(/factur|maleta|agentes|vosotros|gracias/i);
    }
  });
});

describe('las voces', () => {
  const quienes = (v: unknown): string[] => (v && typeof v === 'object'
    ? 'quien' in v ? [(v as { quien: string }).quien] : Object.values(v).flatMap(quienes) : []);

  it('en los textos provisionales no hablan ni el trío, ni el jefe de estación, ni su hija', () => {
    const voces = new Set(quienes({ ...CIUDAD, ...FAMILIA }));
    expect([...voces].sort()).toEqual([MEGAFONIA, ...Object.values(IBARRA), ...Object.values(VECINOS_COLA)].sort());
    for (const quien of [JEFE, HIJA, ...PERSONAJES.flatMap((p) => [p.id, p.nombre])]) expect(voces.has(quien), quien).toBe(false);
  });

  it('en las escenas del trío solo habla el trío', () => {
    for (const f of quienes({ ESCENAS_TRIO, AL_PASAR, REACCIONES, CHARLAS_TREN })) expect(PERSONAJES.map((p) => p.id)).toContain(f);
  });

  it('cada hueco está en su sitio: lo que escriba Javi sale una vez, al final de lo que se ve', () => {
    const marca = { quien: 'fluxor', texto: '(prueba)' };
    const conFrase = (id: EscenaTrio, hacer: () => unknown[]) => {
      ESCENAS_TRIO[id].push(marca);
      try { return hacer(); } finally { ESCENAS_TRIO[id].pop(); }
    };
    const casa = seguir(trasElTorno(), 'campamento');
    const maletas = seguir(trasElTorno(), 'puerta-maletas');
    const listo = desviado(conPalanca());
    expect(conFrase('generacion', () => tocar(casa, 'buzon').lineas)).toContain(marca);
    expect(conFrase('generacion', () => tocar(seguir(casa, 'buzon'), 'buzon').lineas)).not.toContain(marca);
    expect(conFrase('nombre', () => tocar(maletas, 'maleta-fluxor').lineas)).toContain(marca);
    expect(conFrase('nombre', () => tocar(seguir(maletas, 'maleta-fluxor'), 'maleta-fluxor').lineas)).not.toContain(marca);
    expect(conFrase('contestan', () => tocar(listo, 'escaleras').lineas.slice(-1))).toEqual([marca]);
    const subir = (p: Partida) => seguir(p, 'torno', 'maleta-iniciales', 'tren');
    const tren = subir(llegar(resolver('contencion', 'eliminacion')));
    expect(conFrase('billete', () => alLlegar(tren)!.lineas.slice(-1))).toEqual([marca]);
    expect(alLlegar(llegar(tren))).toBeNull();
    // Una partida de antes, ya en el tren de salida, también lo ve; y el parte sigue en su asiento.
    expect(hay(recargar(llegar(tren)), 'expediente')?.pendiente).toBe(true);
  });

  it('lo que cambia según lo que haya pasado sale detrás de lo de siempre, una vez, y sin frases no deja rastro', () => {
    const [a, b] = ['(prueba)', '(otra)'].map((texto) => ({ quien: 'pristel', texto }));
    /** Lo que se lee con frases puestas en un hueco, la primera vez y la segunda. */
    const dosVeces = (frases: unknown[], leer: (p: Partida) => { partida: Partida; lineas: unknown[] }, p: Partida) => {
      expect(leer(p).partida.marcas.filter((m) => m.startsWith('dicho-'))).toEqual([]);
      frases.push(a);
      try {
        const primera = leer(p);
        return [primera.lineas, leer(recargar(primera.partida)).lineas].map((l) => l.includes(a));
      } finally { frases.pop(); }
    };
    const listo = desviado(conPalanca());
    // A Varela se le ve a salvo por primera vez una sola vez; y solo cuenta quien firmó.
    expect(dosVeces(REACCIONES.firmante.crawly, (p) => tocar(p, 'varela'), listo)).toEqual([true, false]);
    expect(dosVeces(REACCIONES.firmante.fluxor, (p) => tocar(p, 'varela'), listo)).toEqual([false, false]);
    const vagon = (fin: 'contencion' | 'eliminacion') => llegar(seguir(llegar(resolver('contencion', fin)), 'torno', 'maleta-iniciales', 'tren'));
    expect(dosVeces(REACCIONES.archivo.contencion, (p) => tocar(p, 'cajon-clasificadora'), vagon('contencion'))).toEqual([true, false]);
    expect(dosVeces(REACCIONES.archivo.contencion, (p) => tocar(p, 'cajon-clasificadora'), vagon('eliminacion'))).toEqual([false, false]);
    for (const id of ['ventanilla', 'asiento'] as const) {
      expect(dosVeces(CHARLAS_TREN[id], (p) => tocar(p, id), vagon('contencion')), id).toEqual([true, false]);
    }
    expect(tocar(llegar(enElVagon()), 'ventanilla').lineas).not.toEqual(tocar(vagon('contencion'), 'ventanilla').lineas);
    // La de la familia, al acabar de firmar, y cada firma tiene la suya.
    const casa = seguir(conLosIbarra(listo), 'campamento');
    REACCIONES.familia.quedarse.push(b);
    try {
      const firma = (d: 'quedarse' | 'duplicados') => elegir(tocar(casa, 'madre'), SALIDAS[d].texto, ANTES_DE_DECIDIR.firmar).lineas;
      expect([firma('quedarse'), firma('duplicados')].map((l) => l.includes(b))).toEqual([true, false]);
    } finally { REACCIONES.familia.quedarse.pop(); }
  });

  it('los comentarios al pasar saltan en su sitio, una vez, sin nada delante que haga falta leer', () => {
    const frase = { quien: 'crawly', texto: '(de paso)' };
    const momento: Record<AlPasar, Partida> = {
      hoguera: llegar(seguir(trasElTorno(), 'campamento')),
      bocas: seguir(trasElTorno(), 'campamento', 'con-prisa', 'salida', 'muelles'),
      cintas: enSector('sector-cintas'),
      vuelta: seguir(llegar(resolver('contencion', 'contencion')), 'torno'),
    };
    expect(Object.keys(momento)).toEqual(Object.keys(AL_PASAR));
    for (const [id, p] of Object.entries(momento) as [AlPasar, Partida][]) {
      const por = andar(p);
      expect(por.map((c) => alPasar(p, c)).filter(Boolean), `${id}, sin frases`).toEqual([]);
      AL_PASAR[id].push(frase);
      try {
        const donde = por.filter((c) => alPasar(p, c) === id);
        expect(donde.length, id).toBeGreaterThan(0);
        expect(donde.length, id).toBeLessThan(por.length);
        const dicho = recargar(yaDicho(p, id));
        expect(por.map((c) => alPasar(dicho, c)).filter(Boolean)).toEqual([]);
        // Ni en otro mapa, ni antes de hora.
        expect(alPasar(desviado(conPalanca()), donde[0])).toBeNull();
      } finally { AL_PASAR[id].pop(); }
    }
  });
});

describe('los sitios nuevos', () => {
  it('se entra a dos casillas de cada puerta: una E de más no devuelve atrás', () => {
    const p = desviado(conPalanca());
    const entradas = [seguir(p, 'campamento'), seguir(p, 'muelles'), seguir(p, 'muelles', 'bajada'), seguir(p, 'cocina')];
    for (const q of entradas) {
      expect(cosasDe(q).filter((c) => c.tipo === 'puerta' && alAlcance(q.posicion, c)).map((c) => c.id), q.mapa).toEqual([]);
    }
  });
});
