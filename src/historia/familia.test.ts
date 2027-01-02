/** La familia que no quiso pasar: qué hace falta para firmar, lo que cuesta, lo que cambia y lo que no puede cambiar. */
import { describe, expect, it, vi } from 'vitest';
import { FAMILIA_IBARRA, IBARRA } from '../datos/guion-ciudad';
import { ANTES_DE_DECIDIR, DUPLICADOS, SALIDAS, VIDA_IBARRA, type Decision } from '../datos/guion-familia';
import { PERSONAJES } from '../datos/personajes';
import type { IdMapa } from '../mapa/tipos';
import { leerPartida, serializarPartida } from '../progreso/guardado';
import { invocacionesDe, type Partida } from '../progreso/progreso';
import { cosasDe, rotulosDe } from './cosas';
import { piezasDe } from './cosas-ciudad';
import { DECISIONES, decisionDe, estadoDe, marcaDe } from './cosas-familia';
import { alLlegar, objetivo, type Suceso } from './historia';
import { alcanzables, recargar, seguir, tocar } from './paseo';
import {
  RUTAS, conAviso, conLosIbarra, desviado, conPalanca, elegir, firmarPor, leerTodo, leido, llegar, resolver, trasElTorno, type DeMas,
} from './paseo-clasificadora';
import type { Desenlace } from './tipos';

const texto = (v: unknown) => JSON.stringify(v);
const opciones = (s: Suceso) => (s.despues?.tipo === 'pregunta' ? s.despues.opciones : []);
const hay = (p: Partida, id: string) => cosasDe(p).find((c) => c.id === id);
const casaDe = (p: Partida) => piezasDe({ ...p, mapa: 'campamento' }).map(([d]) => d);

/** La secundaria, como la puede dejar cada cual antes de bajar. */
const COMO: Record<string, DeMas> = {
  omitida: (p) => p,
  'a medias': (p) => leido(p, 'padre'),
  ...Object.fromEntries(DECISIONES.map((d) => [d, firmarPor(d)])),
};
/** Los cuatro cruces de finales por las cinco maneras de dejar la secundaria. Se andan una vez, y con el mismo azar: el botín del jefe va a suertes. */
const suerte = vi.spyOn(Math, 'random').mockReturnValue(0.5);
const vueltas = RUTAS.flatMap((ruta) => RUTAS.flatMap((fin) => Object.entries(COMO).map(([como, deMas]) =>
  ({ ruta, fin, como, p: llegar(resolver(ruta, fin, deMas)) }))));
suerte.mockRestore();
const de = (ruta: Desenlace, fin: Desenlace, como: string) => vueltas.find((v) => v.ruta === ruta && v.fin === fin && v.como === como)!.p;

describe('antes de firmar', () => {
  it('hay que oír a cada hijo por su lado y leer la solicitud; sin el aviso de los muelles no se factura a nadie', () => {
    let p = seguir(leido(trasElTorno(), 'padre'), 'campamento');
    const sola = tocar(p, 'madre');
    expect([sola.lineas, sola.despues]).toEqual([[...FAMILIA_IBARRA.madre.vuelta, ...ANTES_DE_DECIDIR.faltanHijos], undefined]);
    // Lo suyo lo cuenta una vez; después, solo lo que falta.
    p = seguir(sola.partida, 'hijo');
    expect(tocar(p, 'madre').lineas).toEqual(ANTES_DE_DECIDIR.faltanHijos);
    p = seguir(p, 'hija-pequena');
    expect(tocar(p, 'madre').lineas).toEqual(ANTES_DE_DECIDIR.faltaSolicitud);
    p = seguir(p, 'solicitud');
    const activas = (q: Partida) => opciones(tocar(q, 'madre')).map((o) => [o.texto, o.activo ?? true]);
    const [facturar, duplicados, quedarse] = DECISIONES.map((d) => SALIDAS[d].texto);
    expect(activas(p)).toEqual([[facturar, false], [duplicados, false], [quedarse, true], [ANTES_DE_DECIDIR.aunNo.texto, true]]);
    // La salida rara la encuentra él, al preguntarle con la solicitud ya leída. Y la otra, quien haya leído el aviso.
    expect(tocar(p, 'hijo').lineas).toEqual([...FAMILIA_IBARRA.hijo.vuelta, ...DUPLICADOS]);
    p = seguir(p, 'hijo');
    expect(activas(p).map(([, a]) => a)).toEqual([false, true, true, true]);
    expect(activas(seguir(conAviso(seguir(p, 'salida')), 'campamento')).map(([, a]) => a)).toEqual([true, true, true, true]);
  });

  it('antes de firmar cada salida hablan los dos hijos, no están de acuerdo y se lee lo que cuesta; y se puede decir que no', () => {
    const casa = seguir(conAviso(conLosIbarra(trasElTorno())), 'campamento');
    const dichos = new Set<string>();
    for (const d of DECISIONES) {
      const s = elegir(tocar(casa, 'madre'), SALIDAS[d].texto);
      for (const quien of [IBARRA.hijo, IBARRA.hija]) expect(texto(s.lineas), `${quien}, ${d}`).toContain(`"quien":"${quien}"`);
      expect(s.lineas.slice(-SALIDAS[d].coste.length)).toEqual(SALIDAS[d].coste);
      expect(s.partida).toEqual(tocar(casa, 'madre').partida);
      for (const o of opciones(elegir(s, ANTES_DE_DECIDIR.noFirmar))) dichos.add(o.texto);
      expect(decisionDe(elegir(s, ANTES_DE_DECIDIR.noFirmar).partida)).toBeNull();
    }
    expect([...dichos]).toEqual([...DECISIONES.map((d) => SALIDAS[d].texto), ANTES_DE_DECIDIR.aunNo.texto]);
  });

  it('lo que cuesta no decidir se sabe antes, y no lo mide ningún reloj', () => {
    expect(texto(FAMILIA_IBARRA.solicitud)).toMatch(/Se reserva mientras el permiso esté en vigor/);
    expect(texto(ANTES_DE_DECIDIR)).toMatch(/mientras la máquina clasifique. Si se para, caduca/);
    const casa = seguir(conLosIbarra(trasElTorno()), 'campamento');
    const tarde = { ...casa, segundos: casa.segundos + 9 * 3600 };
    expect(tocar(tarde, 'madre')).toEqual({ ...tocar(casa, 'madre'), partida: { ...tocar(casa, 'madre').partida, segundos: tarde.segundos }, despues: expect.anything() });
  });

  it('recargar a mitad de la firma la deja sin firmar; leída, queda y no se puede repetir', () => {
    for (const d of DECISIONES) {
      const casa = seguir(conAviso(conLosIbarra(trasElTorno())), 'campamento');
      const firma = elegir(tocar(casa, 'madre'), SALIDAS[d].texto, ANTES_DE_DECIDIR.firmar);
      expect(decisionDe(recargar(firma.partida))).toBeNull();
      const q = recargar(leerTodo(firma, firma.partida).partida);
      expect(decisionDe(q)).toBe(d);
      expect(alLlegar(q)).toBeNull();
      const madre = hay(q, 'madre');
      if (madre) expect(tocar(q, 'madre').despues).toBeUndefined();
    }
  });
});

describe('lo que cambia', () => {
  /** Dónde está cada uno, y su casa. */
  const donde = (p: Partida) => {
    const en = (mapa: IdMapa) => cosasDe({ ...p, mapa }).map((c) => c.id)
      .filter((id) => ['madre', 'padre', 'hijo', 'hija-pequena', 'maleta-bruno', 'maleta-alma', 'maletas-hijos', 'sillas-libres', 'postal', 'solar'].includes(id)).sort();
    return { campamento: en('campamento'), puesto: en('puesto'), maletas: en('maletas'), casa: casaDe(p)[0] };
  };
  const LOS_CUATRO = ['hija-pequena', 'hijo', 'madre', 'padre'];

  it('recién firmado ya se ve: o no están, o la casa vuelve a estar entera', () => {
    const p = desviado(conPalanca());
    expect(donde(firmarPor('facturar')(p))).toEqual({ campamento: [], puesto: ['madre', 'padre'], maletas: ['maleta-alma', 'maleta-bruno'], casa: 'casa-a-medias' });
    expect(donde(firmarPor('duplicados')(p))).toEqual({ campamento: ['solar'], puesto: [], maletas: [], casa: undefined });
    expect(donde(firmarPor('quedarse')(p))).toEqual({ campamento: LOS_CUATRO, puesto: [], maletas: [], casa: 'casa-familia' });
  });

  it.each(RUTAS)('tras el jefe, viniendo de Brumalta por %s, cada salida acaba en un sitio distinto según el final', (ruta) => {
    const nadie = { puesto: [], maletas: [] };
    const en = (como: string) => RUTAS.map((fin) => donde(de(ruta, fin, como)));
    const enCasa = { ...nadie, campamento: LOS_CUATRO, casa: 'casa-familia' };
    expect(en('omitida')).toEqual([enCasa, enCasa]);
    expect(en('a medias')).toEqual([enCasa, enCasa]);
    expect(en('facturar')).toEqual([
      { campamento: [], puesto: ['padre'], maletas: ['madre', 'maleta-alma', 'maleta-bruno'], casa: 'casa-a-medias' },
      { campamento: [], puesto: [...LOS_CUATRO.slice(0, 3), 'maletas-hijos', 'padre'], maletas: [], casa: 'casa-a-medias' },
    ]);
    const lejos = { ...nadie, campamento: ['postal', 'solar'], casa: undefined };
    expect(en('duplicados')).toEqual([lejos, lejos]);
    expect(en('quedarse')).toEqual([
      { campamento: ['madre'], puesto: ['hija-pequena', 'hijo', 'padre'], maletas: [], casa: 'casa-familia' },
      { campamento: ['solar'], puesto: [...LOS_CUATRO, 'sillas-libres'], maletas: [], casa: undefined },
    ]);
  });

  it('quedándose, sin nadie que clasifique, el torno ya no hay que saltarlo; con cualquier otra cosa, sí', () => {
    for (const { fin, como, p } of vueltas) {
      const vecinal = fin === 'contencion' && como === 'quedarse';
      const torno = hay(p, 'torno')!;
      expect([torno.verbo, torno.dibujo], `${fin}, ${como}`).toEqual(vecinal ? ['Pasar', 'torno-abierto'] : [fin === 'contencion' ? 'Saltar' : 'Pasar', 'torno-cerrado']);
      expect(rotulosDe(p).some((r) => r.texto === 'SALIDA VECINAL')).toBe(vecinal);
      // Por un lado o por otro, se pasa una vez y deja el mismo apunte.
      expect(tocar(p, 'torno').partida.marcas).toContain('paso');
    }
  });

  it('ni eliminar deshace el trámite: los duplicados siguen siendo sus abuelos', () => {
    for (const fin of RUTAS) {
      const casa = seguir(de('contencion', fin, 'duplicados'), 'campamento');
      expect(texto(tocar(casa, 'solicitud').lineas)).toMatch(/abuelo de sí mismo.*(Sigue valiendo|sigue pegada)/);
      expect(tocar(casa, 'postal').lineas.length).toBeGreaterThan(0);
    }
  });

  it('si no se llega a saber de ellos, nadie le atribuye nada al grupo; si se supo y no se firmó, el permiso caduca', () => {
    for (const fin of RUTAS) {
      const [sin, medias] = ['omitida', 'a medias'].map((como) => seguir(de('contencion', fin, como), 'campamento'));
      const lee = (p: Partida) => ['madre', 'padre', 'hijo', 'hija-pequena', 'solicitud'].map((id) => texto(tocar(p, id).lineas)).join();
      expect([estadoDe(sin), estadoDe(medias)?.estado]).toEqual([null, 'caducado']);
      expect(lee(sin)).not.toMatch(/caduc|firm|testigo|vosotros|gracias/i);
      expect(lee(medias)).toMatch(/caduc/i);
      expect(lee(medias)).not.toMatch(/vosotros|por vuestra culpa|gracias/i);
    }
  });

  it('a todo lo que queda de ellos se llega, y dice lo suyo', () => {
    const lineasDe = (estado: keyof typeof VIDA_IBARRA, momento: 'ahora' | Desenlace) => VIDA_IBARRA[estado][momento] ?? {};
    const leidas = new Set<string>();
    const mirar = (p: Partida) => {
      const esta = estadoDe(p);
      if (!esta) return;
      const suyo = lineasDe(esta.estado, esta.momento);
      // También al otro lado del torno: hay final en el que esperan en el andén.
      for (const q of [p, seguir(p, 'campamento'), seguir(p, 'puerta-maletas'), ...(p.desenlace ? [seguir(p, 'torno')] : [])]) {
        const cerca = alcanzables(q).map((c) => c.id);
        for (const [id, lineas] of Object.entries(suyo)) {
          if (!cerca.includes(id)) continue;
          expect(tocar(q, id).lineas).toEqual(lineas);
          leidas.add(`${esta.estado} ${esta.momento} ${id}`);
        }
        recargar(q);
      }
    };
    for (const d of DECISIONES) mirar(firmarPor(d)(desviado(conPalanca())));
    for (const { ruta, p } of vueltas) if (ruta === 'contencion') mirar(p);
    const escritas = Object.entries(VIDA_IBARRA).flatMap(([e, m]) => Object.entries(m).flatMap(([k, v]) => Object.keys(v).map((id) => `${e} ${k} ${id}`)));
    expect([...leidas].sort()).toEqual(escritas.sort());
  });
});

describe('lo que no cambia', () => {
  it('no da nada ni quita nada: los cuatro cruces acaban igual con la secundaria hecha, a medias u omitida', () => {
    /** Todo menos lo que es apuntar por dónde se ha pasado. */
    const cuentas = ({ marcas: _m, pistas: _p, posicion: _s, ...resto }: Partida) => resto;
    for (const ruta of RUTAS) for (const fin of RUTAS) {
      const base = de(ruta, fin, 'omitida');
      for (const como of Object.keys(COMO)) {
        const p = de(ruta, fin, como);
        expect(cuentas(p), `${ruta}, ${fin}, ${como}`).toEqual(cuentas(base));
        expect(invocacionesDe(p)).toEqual(invocacionesDe(base));
        // Y se sale igual: por el torno, con la lista, al tren y a leer el parte.
        expect(objetivo(p)).toBe(objetivo(base));
        const salida = llegar(seguir(p, 'torno', 'maleta-iniciales', 'tren'));
        expect([salida.mapa, salida.fase]).toEqual(['vagon', 'salida']);
        expect(tocar(salida, 'expediente').despues).toEqual({ tipo: 'expediente', zona: 'clasificadora' });
      }
    }
  });

  it('no sale en el objetivo: es algo que se encuentra', () => {
    const p = desviado(conPalanca());
    for (const q of [p, conLosIbarra(p), firmarPor('quedarse')(p)]) expect(objetivo(q)).toBe(objetivo(p));
  });

  it('una partida de antes de la ampliación, ya resuelta, los encuentra en casa y sin nada que reprochar', () => {
    for (const fin of RUTAS) {
      const vieja = { ...de('contencion', fin, 'omitida'), marcas: ['parada', 'megafonia', 'informe', 'torno', 'llave', 'despues'], pistas: ['varela', 'reclamar', 'tazas'] };
      const lectura = leerPartida(serializarPartida(vieja));
      expect('partida' in lectura && lectura.partida).toEqual(vieja);
      const casa = seguir(vieja, 'campamento');
      expect(casaDe(casa)).toEqual(['casa-familia']);
      expect(tocar(casa, 'madre').lineas).toEqual(FAMILIA_IBARRA.despues[fin].madre);
    }
  });

  it('en lo suyo no habla el trío', () => {
    const todo = texto([SALIDAS, VIDA_IBARRA, DUPLICADOS, ANTES_DE_DECIDIR]);
    for (const { id, nombre } of PERSONAJES) expect(todo).not.toMatch(new RegExp(`"quien":"(${id}|${nombre})"`));
    expect(DECISIONES.map((d: Decision) => marcaDe(d))).toHaveLength(Object.keys(SALIDAS).length);
  });
});
