/** El capítulo 1 recorrido a pie, sin abrir el juego. */
import { describe, expect, it } from 'vitest';
import { RADIO_INTERACCION, TAM_TILE, VUELTA_DERROTA } from '../datos/brumalta';
import { CIERRE, PISTAS } from '../datos/caso';
import { CONVERSACION_TREN, FRASE_REVISOR } from '../datos/guion';
import { MAPAS } from '../datos/mapas';
import { nombreDe } from '../datos/personajes';
import { TUMORES } from '../datos/tumores';
import type { Casilla } from '../mapa/tipos';
import { leerPartida, serializarPartida } from '../progreso/guardado';
import { partidaNueva, type Partida } from '../progreso/progreso';
import { LEVANTE_ABIERTA, PONIENTE_CERRADA, aguaBaja } from './agua';
import { alAlcance, casillaSegura, cosasDe, horaTorre, rotulosDe, sePisa } from './cosas';
import {
  alLlegar, darCuerda, interactuar, objetivo, subirAlTren, testimonios, trasCombate, volverALaPosada, type Suceso,
} from './historia';

/** A dónde se llega andando desde donde está el grupo. */
function andar(partida: Partida): Casilla[] {
  const cosas = cosasDe(partida);
  const { tileX, tileY } = partida.posicion;
  expect(sePisa(partida, tileX, tileY, cosas), `${partida.mapa} ${tileX},${tileY}`).toBe(true);
  const vistas = new Set([`${tileX},${tileY}`]);
  const cola: Casilla[] = [{ tileX, tileY }];
  for (const c of cola) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { tileX: c.tileX + dx, tileY: c.tileY + dy };
      const clave = `${n.tileX},${n.tileY}`;
      if (vistas.has(clave) || !sePisa(partida, n.tileX, n.tileY, cosas)) continue;
      vistas.add(clave);
      cola.push(n);
    }
  }
  return cola;
}
const alcanzables = (partida: Partida) => {
  const pisadas = andar(partida);
  return cosasDe(partida).filter((c) => pisadas.some((p) => alAlcance(p, c)));
};

/** Va andando hasta esa cosa y la toca. Falla si no se llega. */
function tocar(partida: Partida, id: string): Suceso {
  const cerca = alcanzables(partida).map((c) => c.id);
  expect(cerca, `${id} en ${partida.mapa}`).toContain(id);
  return interactuar(partida, id)!;
}
const seguir = (partida: Partida, ...ids: string[]): Partida => ids.reduce((p, id) => tocar(p, id).partida, partida);

type Fin = 'contenida' | 'eliminada' | 'huida' | 'derrota';
const pelear = (partida: Partida, encuentro: string, fin: Fin): Partida => trasCombate(partida, encuentro, {
  resultado: fin === 'huida' || fin === 'derrota' ? fin : 'victoria',
  enemigos: [{ sellada: fin === 'contenida' }] as never,
});
const ganar = (partida: Partida, id: string, fin: Fin = 'contenida'): Partida => {
  expect(tocar(partida, id).despues).toEqual({ tipo: 'combate', encuentro: id });
  return pelear(partida, id, fin);
};
/** Recargar la página: la partida tiene que volver idéntica. */
const recargar = (partida: Partida): Partida => {
  const lectura = leerPartida(serializarPartida(partida));
  expect('partida' in lectura && lectura.partida).toEqual(partida);
  return partida;
};

const enBrumalta = (): Partida => seguir(partidaNueva(), 'revisor', 'revisor', 'puerta');
const enArchivo = (...pistas: string[]): Partida => seguir(enBrumalta(), ...pistas, 'archivo');
const conAguaBaja = (p: Partida): Partida => seguir(ganar(seguir(p), 'recepcion'), 'puerta-deposito', 'levante', 'poniente');
const anotarPauta = (p: Partida) => {
  let pasos = darCuerda(p, [], 'adelante').pasos;
  pasos = darCuerda(p, pasos, 'adelante').pasos;
  return darCuerda(p, pasos, 'atras').suceso!;
};
const anteElJefe = (p: Partida): Partida =>
  anotarPauta(seguir(ganar(conAguaBaja(p), 'deposito'), 'puerta-antesala')).partida;

describe('la conversación del tren', () => {
  it('es lo primero que se lee: cada intervención en su caja, a nombre de quien la dice, y tal cual la escribió Javi', () => {
    expect(alLlegar(partidaNueva())!.lineas).toEqual(CONVERSACION_TREN);
    expect(CONVERSACION_TREN.map((f) => `${nombreDe(f.quien)}: ${f.texto}`)).toEqual([
      'Fluxor: ¿Alguien puede repetirme qué hacemos aquí?',
      'Crawly: Lo dice el informe, ¿no lo has leído?',
      'Fluxor: ¿En serio crees que he tenido tiempo? Llevo semanas redactando un resumen de aquel tipo que sangraba ácido, ¿te lo cuento?',
      'Pristel: Tiempo, justo eso que aquí en este pueblucho tienen de sobra. Parece ser que alguien dice que están como congelados.',
      'Crawly: Más bien detenidos. El tiempo es como un sitio más y a ellos les han puesto el freno.',
      'Fluxor: ¿Algo así como los votantes de derechas?',
      'Pristel: Parece ser que hace un par de meses apareció una de estas anomalías, un relojero que parece ser controla el tiempo.',
      'Fluxor: Pues habrá que darle cuerda a hostias.',
      'Crawly: Sabes que hay que contener todo lo que se pueda. Hay que sacar información de esas... cosas.',
    ]);
  });

  it('justo después interviene el revisor y pide el billete, sin que nadie vaya a buscarle', () => {
    const charla = alLlegar(partidaNueva())!;
    expect(charla.despues).toEqual({ tipo: 'interviene', cosa: 'revisor' });
    const revisor = interactuar(charla.partida, 'revisor')!;
    expect(revisor.lineas[0]).toBe(FRASE_REVISOR);
    expect(revisor.lamina).toBe('billete-1');
  });

  it('recargar a la mitad la empieza otra vez; con el billete picado ya no vuelve, ni en el tren de salida', () => {
    const charla = alLlegar(partidaNueva())!;
    expect(alLlegar(recargar(charla.partida))!.lineas).toEqual(CONVERSACION_TREN);
    const picado = recargar(interactuar(charla.partida, 'revisor')!.partida);
    expect(alLlegar(picado)).toBeNull();
    expect(alLlegar(seguir(picado, 'revisor'))).toBeNull();
    const fuera = subirAlTren({ ...enBrumalta(), fase: 'resuelta', desenlace: 'contencion' }).partida;
    expect(alLlegar(fuera)).toBeNull();
    // Ni a quien ya jugaba antes de que existiera, sin esa marca, en otro sitio o con el caso cerrado.
    expect(alLlegar({ ...fuera, marcas: [] })).toBeNull();
    expect(alLlegar({ ...enBrumalta(), marcas: ['llegada-brumalta'] })).toBeNull();
  });
});

describe('llegada en tren', () => {
  it('el revisor dice su frase dos veces, letra por letra, y el billete acaba con dos agujeros', () => {
    const uno = tocar(partidaNueva(), 'revisor');
    const dos = tocar(uno.partida, 'revisor');
    expect([uno.lineas[0], dos.lineas[0]]).toEqual([FRASE_REVISOR, FRASE_REVISOR]);
    expect([uno.lamina, dos.lamina]).toEqual(['billete-1', 'billete-2']);
    expect(uno.despues).toEqual({ tipo: 'apagon' });
  });

  it('no se baja sin los dos, y al bajar se está en Brumalta', () => {
    const nueva = partidaNueva();
    for (const p of [nueva, seguir(nueva, 'revisor')]) {
      expect(tocar(p, 'puerta').partida.mapa).toBe('tren');
      expect(tocar(p, 'puerta').lineas.length).toBeGreaterThan(0);
    }
    const abajo = enBrumalta();
    expect([abajo.fase, abajo.mapa]).toEqual(['investigacion', 'brumalta']);
  });

  // Antes había que andar las dos veces. El primer billete lo pide ahora él,
  // al acabar la conversación (encargo de Javi, 2026-12-31): andar se aprende
  // con el segundo, que obliga a cruzar el vagón entero.
  it('el primer billete lo pide él, a unos pasos; para el segundo hay que cruzar el vagón', () => {
    const lejos = (p: Partida) => Math.abs(cosasDe(p).find((c) => c.id === 'revisor')!.tileX - p.posicion.tileX);
    expect(lejos(partidaNueva())).toBeLessThan(5);
    const picado = seguir(partidaNueva(), 'revisor');
    expect(objetivo(picado)).toContain('vuelve a pedir');
    expect(lejos(picado)).toBeGreaterThan(18);
  });
});

describe('investigación', () => {
  it('cada pista se apunta una vez, y repetir la charla no suma', () => {
    const uno = seguir(enBrumalta(), 'panadera');
    expect(uno.pistas).toEqual(['panadera']);
    const otra = tocar(uno, 'panadera');
    expect(otra.partida.pistas).toEqual(['panadera']);
    expect(otra.lineas.join(' ')).not.toContain('Apuntado');
    expect(testimonios(otra.partida)).toBe(1);
  });

  it('con dos de las tres se abre el Archivo, sean cuales sean; con una, no', () => {
    const pistas = ['reloj', 'panadera', 'nino'];
    for (const id of pistas) {
      const una = seguir(enBrumalta(), id);
      expect(tocar(una, 'archivo').partida.mapa).toBe('brumalta');
      expect(objetivo(una)).toContain('1 de 2');
      for (const otra of pistas.filter((x) => x !== id)) {
        const dos = seguir(una, otra);
        expect(objetivo(dos)).toContain('puerta del Archivo');
        const dentro = tocar(dos, 'archivo').partida;
        expect([dentro.fase, dentro.mapa]).toEqual(['archivo', 'recepcion']);
        // La tercera sigue ahí, y se puede volver a por ella.
        const fuera = seguir(dentro, 'salida');
        const tercera = pistas.find((x) => x !== id && x !== otra)!;
        expect(testimonios(seguir(fuera, tercera))).toBe(3);
        expect(seguir(fuera, tercera, 'archivo').mapa).toBe('recepcion');
      }
    }
  });

  it('las notas de Protocolo no son pistas del caso, ni al revés', () => {
    const leida = seguir(enBrumalta(), 'clave-nunca-repitas');
    expect(leida.claves).toEqual(['clave-nunca-repitas']);
    expect(leida.pistas).toEqual([]);
    expect(seguir(enBrumalta(), 'reloj').claves).toEqual([]);
  });

  it('cada uno del grupo habla una vez al llegar, y solo con frases de Javi', () => {
    const p = enBrumalta();
    const voz = alLlegar(p)!;
    expect(voz.nombre).toBe('Fluxor');
    expect(alLlegar(voz.partida)).toBeNull();
    expect(alLlegar(enArchivo('reloj', 'panadera'))!.nombre).toBe('Pristel');
  });
});

describe('Archivo inundado', () => {
  it('las compuertas, en cualquier orden y sin leer nada; equivocarse se deshace', () => {
    const p = seguir(ganar(enArchivo('reloj', 'nino'), 'recepcion'), 'puerta-deposito');
    expect(aguaBaja(p)).toBe(false);
    expect(alcanzables(p).map((c) => c.id)).not.toContain('puerta-antesala');
    for (const orden of [['levante', 'poniente'], ['poniente', 'levante'], ['poniente', 'poniente', 'levante', 'poniente']]) {
      const baja = seguir(p, ...orden);
      expect(aguaBaja(baja)).toBe(true);
      const sube = tocar(baja, 'levante');
      expect(sube.despues).toEqual({ tipo: 'agua' });
      expect(aguaBaja(sube.partida)).toBe(false);
      expect(aguaBaja(seguir(sube.partida, 'levante'))).toBe(true);
    }
  });

  it('nadie suelta el agua con el grupo dentro del canal', () => {
    const baja = conAguaBaja(enArchivo('reloj', 'panadera'));
    const s = interactuar(baja, 'poniente', true)!;
    expect(aguaBaja(s.partida)).toBe(true);
    expect(s.despues).toBeUndefined();
    // Vaciar, en cambio, no hace daño a nadie.
    const alta = { ...baja, marcas: baja.marcas.filter((m) => m !== LEVANTE_ABIERTA) };
    expect(aguaBaja(interactuar(alta, 'levante', true)!.partida)).toBe(true);
  });

  it('los armarios y la caja se vacían una vez, y su contenido entra en la bolsa', () => {
    const p = enArchivo('reloj', 'panadera');
    const antes = p.inventario.find((o) => o.id === 'pocion')!.cantidad;
    const una = seguir(p, 'armario-recepcion');
    const dos = seguir(una, 'armario-recepcion');
    expect(una.inventario.find((o) => o.id === 'pocion')!.cantidad).toBe(antes + 1);
    expect(dos.inventario).toEqual(una.inventario);
  });

  it('los encuentros de dentro no vuelven, y en el pueblo no hay ninguno a la vista', () => {
    const p = ganar(enArchivo('reloj', 'panadera'), 'recepcion');
    expect(cosasDe(p).some((c) => c.encuentro)).toBe(false);
    expect(cosasDe(seguir(p, 'puerta-deposito', 'salida')).some((c) => c.encuentro)).toBe(false);
    // Ni figuras, ni carteles, ni avisos de «Combatir», antes o después del jefe.
    const despues = pelear(anteElJefe(enArchivo('reloj', 'panadera')), CIERRE.jefe, 'contenida');
    for (const q of [enBrumalta(), seguir(p, 'salida'), despues]) {
      expect(q.mapa).toBe('brumalta');
      expect(cosasDe(q).filter((c) => c.tipo === 'anomalia' || c.encuentro)).toEqual([]);
      expect(JSON.stringify(cosasDe(q))).not.toMatch(/ANOMALÍA|Combatir/);
    }
  });

  it('lo que sale al paso deja seguir donde se estaba; caer lleva a la posada', () => {
    const p = { ...enBrumalta(), posicion: { tileX: 30, tileY: 23 }, encuentros: { semilla: 5, falta: 12 } };
    for (const fin of ['contenida', 'eliminada', 'huida'] as const) {
      const q = pelear(p, 'sur-campanario', fin);
      expect([q.mapa, q.posicion], fin).toEqual(['brumalta', p.posicion]);
      expect([q.fase, q.resueltos, q.marcas], fin).toEqual([p.fase, [], p.marcas]);
      // Ya venía sorteado el siguiente; huir da un respiro de más.
      expect(q.encuentros, fin).toEqual({ semilla: 5, falta: fin === 'huida' ? 12 + TUMORES.brumalta!.trasHuir : 12 });
      recargar(q);
    }
    expect(pelear(p, 'sur-campanario', 'derrota').posicion).toEqual(VUELTA_DERROTA);
  });

  it('si justo ahí hay algo al alcance, o no se puede pisar, se vuelve al sitio libre más cercano', () => {
    for (const p of [enBrumalta(), pelear(anteElJefe(enArchivo('reloj', 'panadera')), CIERRE.jefe, 'contenida')]) {
      const cosas = cosasDe(p);
      for (let tileY = 0; tileY < 26; tileY++) for (let tileX = 0; tileX < 40; tileX++) {
        const c = casillaSegura({ ...p, posicion: { tileX, tileY } });
        const limpia = (q: Casilla) => sePisa(p, q.tileX, q.tileY, cosas) && !cosas.some((x) => alAlcance(q, x));
        // Desde lo sólido puede no haber salida: entonces, la entrada del mapa.
        expect(limpia(c), `${tileX},${tileY} → ${c.tileX},${c.tileY}`).toBe(true);
        if (!sePisa(p, tileX, tileY, cosas)) continue;
        if (limpia({ tileX, tileY })) expect(c).toEqual({ tileX, tileY });
        else expect(Math.hypot(c.tileX - tileX, c.tileY - tileY), `${tileX},${tileY}`).toBeLessThan(6);
      }
    }
  });

  it('huir deja la anomalía donde estaba; caer lleva a la posada, con el Archivo abierto', () => {
    const p = enArchivo('reloj', 'panadera');
    const huido = pelear(p, 'recepcion', 'huida');
    expect(huido.mapa).toBe('recepcion');
    expect(cosasDe(huido).some((c) => c.encuentro === 'recepcion')).toBe(true);
    const caido = pelear(p, 'recepcion', 'derrota');
    expect([caido.mapa, caido.fase]).toEqual(['brumalta', 'archivo']);
    expect(seguir(caido, 'archivo').mapa).toBe('recepcion');
  });

  it('se aparece siempre lejos de todo: una pulsación de más no hace nada', () => {
    const lejos = (p: Partida) => {
      for (const c of cosasDe(p)) {
        const d = Math.hypot(c.tileX - p.posicion.tileX, c.tileY - p.posicion.tileY) * TAM_TILE;
        expect(d, `${p.mapa}: ${c.id}`).toBeGreaterThan(RADIO_INTERACCION);
      }
    };
    const p = enArchivo('reloj', 'panadera');
    const jefe = anteElJefe(p);
    for (const q of [
      enBrumalta(), p, seguir(p, 'salida'), pelear(p, 'recepcion', 'huida'), ganar(p, 'recepcion'),
      seguir(ganar(p, 'recepcion'), 'puerta-deposito'), pelear(conAguaBaja(p), 'deposito', 'huida'),
      seguir(ganar(p, 'recepcion'), 'puerta-deposito', 'salida'),
      jefe, seguir(jefe, 'salida'), seguir(jefe, 'rejilla-antesala'), seguir(jefe, 'rejilla-antesala', 'rejilla-recepcion'),
      volverALaPosada(jefe).partida, pelear(jefe, CIERRE.jefe, 'huida'), pelear(jefe, CIERRE.jefe, 'derrota'),
      pelear(jefe, CIERRE.jefe, 'contenida'), subirAlTren(pelear(jefe, CIERRE.jefe, 'eliminada')).partida,
    ]) lejos(q);
  });

  /**
   * Todas las situaciones posibles dentro del Archivo: cada combinación de
   * compuertas, desagüe y combates, desde cada sitio donde se reaparece.
   */
  it('nunca se queda nadie encerrado, ni recargando con el agua cambiada', () => {
    const clave = (p: Partida) => JSON.stringify([
      p.mapa, p.posicion, [...p.marcas].sort(), [...p.resueltos].sort(), p.pistas.includes('pauta'),
    ]);
    const inicio = enArchivo('reloj', 'panadera');
    const vistos = new Map<string, { partida: Partida; salidas: string[]; umbral: boolean }>();
    const cola = [inicio];
    for (const p of cola) {
      if (vistos.has(clave(p))) continue;
      recargar(p);
      const siguientes: Partida[] = [];
      let umbral = false;
      for (const c of alcanzables(p)) {
        // El pueblo y los armarios no cambian los caminos.
        if (p.mapa === 'brumalta' ? c.id !== 'archivo' : c.tipo === 'mueble') continue;
        const { partida, despues } = interactuar(p, c.id)!;
        if (despues?.tipo === 'combate') {
          for (const fin of ['contenida', 'huida', 'derrota'] as Fin[]) siguientes.push(pelear(partida, c.id, fin));
        } else if (despues?.tipo === 'cuerda') siguientes.push(anotarPauta(partida).partida);
        else if (despues?.tipo === 'umbral') { umbral = true; siguientes.push(volverALaPosada(partida).partida); }
        // Las pistas que solo se leen no cambian los caminos.
        else siguientes.push({ ...partida, pistas: p.pistas });
      }
      vistos.set(clave(p), { partida: p, salidas: siguientes.map(clave), umbral });
      cola.push(...siguientes);
    }
    expect(vistos.size).toBeGreaterThan(60);
    const llegan = (meta: (v: { partida: Partida; umbral: boolean }) => boolean) => {
      const buenos = new Set([...vistos].filter(([, v]) => meta(v)).map(([k]) => k));
      for (let creciendo = true; creciendo;) {
        creciendo = false;
        for (const [k, v] of vistos) {
          if (!buenos.has(k) && v.salidas.some((s) => buenos.has(s))) { buenos.add(k); creciendo = true; }
        }
      }
      return buenos.size;
    };
    expect(llegan((v) => v.partida.mapa === 'brumalta')).toBe(vistos.size);
    expect(llegan((v) => v.umbral)).toBe(vistos.size);
  });

  it('el desagüe se abre desde dentro, y luego es un atajo en los dos sentidos', () => {
    const p = ganar(enArchivo('reloj', 'panadera'), 'recepcion');
    expect(tocar(p, 'rejilla-recepcion').partida.mapa).toBe('recepcion');
    const abierta = seguir(anteElJefe(enArchivo('reloj', 'panadera')), 'rejilla-antesala');
    expect(abierta.mapa).toBe('recepcion');
    expect(seguir(abierta, 'rejilla-recepcion').mapa).toBe('antesala');
    // Quien sale por ahí a dormir vuelve por ahí.
    const descansada = volverALaPosada(anteElJefe(enArchivo('reloj', 'panadera'))).partida;
    expect(seguir(descansada, 'archivo', 'rejilla-recepcion').mapa).toBe('antesala');
  });
});

describe('antesala', () => {
  it('la pauta es adelante, adelante, atrás; fallar no cuesta nada', () => {
    const p = seguir(ganar(conAguaBaja(enArchivo('reloj', 'panadera')), 'deposito'), 'puerta-antesala');
    expect(tocar(p, 'puerta-relojero').despues).toBeUndefined();
    const fallo = darCuerda(p, ['adelante'], 'atras');
    expect(fallo.pasos).toEqual([]);
    expect(fallo.suceso!.partida).toBe(p);
    const bien = anotarPauta(p);
    expect(bien.partida.pistas).toContain('pauta');
    expect(tocar(bien.partida, 'puerta-relojero').despues).toEqual({ tipo: 'umbral' });
  });

  it('el dibujo del niño se nota aquí, y no llevarlo no cierra nada', () => {
    const [sin, con] = [['reloj', 'panadera'], ['reloj', 'nino']].map((pistas) =>
      anotarPauta(seguir(ganar(conAguaBaja(enArchivo(...pistas)), 'deposito'), 'puerta-antesala')));
    expect(con.lineas.length).toBe(sin.lineas.length + 1);
    expect(tocar(sin.partida, 'puerta-relojero').despues).toEqual({ tipo: 'umbral' });
  });
});

describe('desenlaces', () => {
  const resolver = (fin: Fin, ...pistas: string[]) => recargar(pelear(anteElJefe(enArchivo(...pistas)), CIERRE.jefe, fin));

  it.each([['contenida', 'contencion', ['reloj', 'panadera']], ['eliminada', 'eliminacion', ['nino', 'reloj']]] as const)(
    'el capítulo entero, %s, hasta el expediente', (fin, desenlace, pistas) => {
      let p = resolver(fin, ...pistas);
      expect([p.fase, p.desenlace, p.mapa]).toEqual(['resuelta', desenlace, 'brumalta']);
      const aviso = alLlegar(p)!;
      p = recargar(aviso.partida);
      expect(alLlegar(p)).toBeNull();
      // Todos reaccionan, y no dicen lo de siempre.
      for (const id of ['panadera', 'nino', 'revisor', 'reloj', 'archivo']) {
        const antes = tocar({ ...p, fase: 'investigacion', desenlace: null }, id).lineas;
        expect(tocar(p, id).lineas, id).not.toEqual(antes);
      }
      expect(tocar(p, 'archivo').partida.mapa).toBe('brumalta');
      expect(tocar(p, 'revisor').despues).toEqual({ tipo: 'subir' });
      p = recargar(subirAlTren(p).partida);
      expect(tocar(p, 'puerta').partida.mapa).toBe('tren');
      const final = tocar(p, 'expediente');
      expect(final.despues).toEqual({ tipo: 'expediente' });
      expect(recargar(final.partida).fase).toBe('cerrada');
    },
  );

  it('los dos finales dejan un pueblo distinto', () => {
    const [a, b] = [resolver('contenida', 'reloj', 'nino'), resolver('eliminada', 'reloj', 'nino')];
    for (const id of ['panadera', 'nino', 'revisor', 'reloj', 'archivo']) {
      expect(tocar(a, id).lineas, id).not.toEqual(tocar(b, id).lineas);
    }
    expect([horaTorre(partidaNueva()), horaTorre(a), horaTorre(b)]).toEqual(['6:66', '7:07', '']);
    expect(rotulosDe(a)).not.toEqual(rotulosDe(b));
  });

  it('el pan del funeral se entrega una vez, y solo si se contuvo', () => {
    const cansar = (p: Partida): Partida => ({ ...p, grupo: p.grupo.map((x) => ({ ...x, pv: 1, pm: 0, cordura: 1 })) });
    const contenido = tocar(cansar(resolver('contenida', 'reloj', 'nino')), 'panadera').partida;
    expect(contenido.grupo.every((x) => x.pv > 1)).toBe(true);
    expect(tocar(cansar(contenido), 'panadera').partida.grupo.every((x) => x.pv === 1)).toBe(true);
    expect(tocar(cansar(resolver('eliminada', 'reloj', 'nino')), 'panadera').partida.grupo.every((x) => x.pv === 1)).toBe(true);
  });

  it('resuelto una vez, no hay forma de volver a cobrarlo', () => {
    const p = resolver('contenida', 'reloj', 'nino');
    expect(p.resueltos).toContain(CIERRE.jefe);
    expect(seguir(p, 'archivo').mapa).toBe('brumalta');
    expect(cosasDe(p).some((c) => c.encuentro === CIERRE.jefe)).toBe(false);
  });
});

describe('objetivos y mapas', () => {
  it('siempre hay un siguiente paso, corto, y cambia al avanzar', () => {
    const p = enArchivo('reloj', 'panadera');
    const jefe = anteElJefe(p);
    const fin = pelear(jefe, CIERRE.jefe, 'contenida');
    const pasos = [
      partidaNueva(), seguir(partidaNueva(), 'revisor'), seguir(partidaNueva(), 'revisor', 'revisor'), enBrumalta(),
      seguir(enBrumalta(), 'reloj'), seguir(enBrumalta(), 'reloj', 'panadera'), p, ganar(p, 'recepcion'),
      seguir(ganar(p, 'recepcion'), 'puerta-deposito'), conAguaBaja(p), ganar(conAguaBaja(p), 'deposito'),
      seguir(ganar(conAguaBaja(p), 'deposito'), 'puerta-antesala'), jefe, fin, subirAlTren(fin).partida,
    ].map(objetivo);
    expect(new Set(pasos).size).toBe(pasos.length);
    for (const t of pasos) expect(t.length, t).toBeLessThanOrEqual(56);
  });

  it('todo lo que hay en cada mapa se puede tocar en algún momento, y tiene respuesta', () => {
    const p = enArchivo('reloj', 'panadera');
    const visitas = [
      partidaNueva(), enBrumalta(), ganar(p, 'recepcion'), ganar(conAguaBaja(p), 'deposito'), anteElJefe(p),
      subirAlTren(pelear(anteElJefe(p), CIERRE.jefe, 'contenida')).partida,
    ];
    for (const v of visitas) {
      const cerca = alcanzables(v).map((c) => c.id);
      expect(cerca, v.mapa).toEqual(cosasDe(v).map((c) => c.id));
      for (const id of cerca) {
        const s = interactuar(v, id)!;
        expect(s.lineas.length > 0 || s.despues !== undefined, id).toBe(true);
      }
    }
  });

  it('los mapas son rectangulares, cerrados, y todas las pistas están en alguno', () => {
    for (const { id, filas } of Object.values(MAPAS)) {
      expect(new Set(filas.map((f) => f.length)).size, id).toBe(1);
    }
    let p = seguir(enArchivo('reloj', 'panadera'), 'registro', 'salida', 'nino', 'archivo');
    p = seguir(ganar(conAguaBaja(p), 'deposito'), 'parte-duplicado', 'restitucion', 'puerta-antesala');
    expect(new Set(anotarPauta(p).partida.pistas)).toEqual(new Set(PISTAS.map((x) => x.id)));
    expect(p.marcas).toContain(PONIENTE_CERRADA);
  });
});
