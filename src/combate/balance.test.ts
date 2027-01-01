/**
 * El balance de Brumalta, jugado por bots con azar fijo. No fija números
 * exactos: fija lo que tiene que sentirse al jugar. Si un cambio en
 * src/datos lo rompe, o el cambio está mal o hay que decidirlo aquí.
 */
import { describe, expect, it } from 'vitest';
import { ENCUENTROS } from '../datos/encuentros';
import { PROTOCOLOS } from '../datos/protocolos';
import { TUMORES } from '../datos/tumores';
import {
  combatientesDesdePartida, enemigosEscalados, estadisticasDe, experienciaParaNivel, partidaNueva,
} from '../progreso/progreso';
import { azar, finDe, jugar, type Estilo } from './bots';
import { crearAnomalias } from './combatientes';
import { crearCombate } from './motor';

/** Lo que sale a nivel 1, y lo que solo cuando ya se ha subido. */
const DESDE: Record<string, number> = Object.fromEntries(
  TUMORES.brumalta!.sectores.flatMap((s) => s.formaciones).map((f) => [f.encuentro, f.desde ?? 1]),
);
const VECES = 150;
/** Los que se repiten, en el pueblo; dentro del Archivo se ganan una vez. */
const DEL_PUEBLO = Object.keys(DESDE);
const DE_UNO = DEL_PUEBLO.filter((id) => ENCUENTROS[id].anomalias.length === 1);
const DE_VARIOS = DEL_PUEBLO.filter((id) => !DE_UNO.includes(id));
/** Lo que se puede encontrar a nivel 1 sin buscarlo: la plaza y el callejón. */
const RECIEN_LLEGADOS = DE_VARIOS.filter((id) => ENCUENTROS[id].protocolo !== 'silencio');

/**
 * `sabe`: ¿llegan con la regla leída, o tienen que descubrirla peleando?
 * `invocaciones`: los jefes que ya tienen contenidos.
 */
function medir(encuentro: string, nivel: number, estilo: Estilo, sabe = false, invocaciones: string[] = []) {
  const partida = partidaNueva();
  for (const p of partida.grupo) {
    p.nivel = nivel;
    p.experiencia = experienciaParaNivel(nivel);
    const s = estadisticasDe(p);
    Object.assign(p, { pv: s.pvMax, pm: s.pmMax, cordura: s.corduraMax });
  }
  const { anomalias, protocolo } = ENCUENTROS[encuentro];
  const m = { gana: 0, rondas: 0, pv: 0, cordura: 0, selladas: 0, acude: 0 };
  for (let i = 0; i < VECES; i++) {
    // Sin objetos: lo que se mide es cómo se pelea.
    const fin = jugar(crearCombate(
      combatientesDesdePartida(partida), enemigosEscalados(nivel, crearAnomalias(anomalias)), [], PROTOCOLOS[protocolo], sabe, {}, invocaciones,
    ), estilo, azar(i * 7919 + 1));
    // Un combate sin acabar no es una derrota: si pasa, la medida no vale.
    expect(finDe(fin), `${encuentro} a nivel ${nivel}, ${estilo}, vuelta ${i}`).not.toBe('limite');
    const parte = (de: 'pv' | 'cordura', max: 'pvMax' | 'corduraMax') =>
      fin.grupo.reduce((s, c) => s + c[de], 0) / fin.grupo.reduce((s, c) => s + c[max], 0);
    m.gana += Number(fin.resultado === 'victoria') / VECES;
    m.rondas += fin.ronda / VECES;
    m.pv += parte('pv', 'pvMax') / VECES;
    m.cordura += parte('cordura', 'corduraMax') / VECES;
    m.acude += Number(fin.invocada !== null) / VECES;
    m.selladas += fin.enemigos.filter((e) => e.sellada).length / anomalias.length / VECES;
  }
  return m;
}

/**
 * La segunda zona. Números provisionales hasta que Javi la juegue: esto solo
 * vigila que nadie se quede atascado y que mirar la regla salga a cuenta. Se
 * llega con el nivel con el que se sale de ver al Relojero, 3 o 4.
 */
describe('balance del puesto', () => {
  const delPuesto = [...new Set(TUMORES.puesto!.sectores.flatMap((s) => s.formaciones))];
  const DESDE_PUESTO = Object.fromEntries(delPuesto.map((f) => [f.encuentro, f.desde ?? 3]));

  it.each([...Object.keys(DESDE_PUESTO), 'maleta-ajena', 'escaleras', 'reclamacion'])('%s: con cabeza se gana al llegar, y sin eternizarse', (id) => {
    for (const estilo of ['eliminar', 'contener'] as const) {
      const m = medir(id, DESDE_PUESTO[id] ?? 3, estilo, true);
      expect(m.gana, estilo).toBeGreaterThan(0.95);
      expect(m.pv, estilo).toBeGreaterThan(0.6);
      expect(m.rondas, estilo).toBeLessThan(11);
    }
  });

  it.each(Object.keys(DESDE_PUESTO).filter((id) => id !== 'cola'))('%s: ignorar la regla sale claramente peor', (id) => {
    const nivel = DESDE_PUESTO[id];
    expect(medir(id, nivel, 'eliminar', true).pv).toBeGreaterThan(medir(id, nivel, 'a-lo-bruto', true).pv + 0.1);
  });

  it.each(['pasillo-maletas', 'pasillo-tickets', 'pasillo-cola'])('%s: el castigo del pasillo se puede pagar', (id) => {
    const m = medir(id, 4, 'eliminar', true);
    expect(m.gana).toBeGreaterThan(0.95);
    expect(m.pv).toBeLessThan(0.9);
    expect(m.rondas).toBeGreaterThan(3.5);
  });

  it('el jefe se puede contener y eliminar al nivel de llegada, y cuesta; contestando a todo, dura bastante más', () => {
    for (const nivel of [4, 5]) for (const estilo of ['eliminar', 'contener'] as const) {
      const m = medir('burocratico-maximo', nivel, estilo, true);
      expect(m.gana, `${estilo} a nivel ${nivel}`).toBeGreaterThan(0.9);
      expect(m.rondas).toBeGreaterThan(4);
      expect(m.pv).toBeLessThan(0.85);
      if (estilo === 'contener') expect(m.selladas).toBeGreaterThan(0.9);
    }
    expect(medir('burocratico-maximo', 4, 'a-lo-bruto', true).rondas).toBeGreaterThan(medir('burocratico-maximo', 4, 'eliminar', true).rondas + 2);
  });
});

describe('balance de Brumalta', () => {
  // Ahora salen solos, sin haberlos buscado: el primero tiene que ser amable.
  // Dura tan poco que no da tiempo a romper dos veces la regla.
  it.each(DE_UNO)('%s: uno solo se gana a nivel 1 de cualquier manera, y pronto', (id) => {
    for (const estilo of ['a-lo-bruto', 'eliminar', 'contener'] as const) {
      const m = medir(id, 1, estilo);
      expect(m.gana).toBeGreaterThan(0.98);
      expect(m.pv).toBeGreaterThan(0.7);
      expect(m.pv).toBeLessThan(0.95);
      // La de la arena dura más, para que se la vea darse la vuelta; y como
      // está sola, su regla obliga a alternar. Menos que una pareja, aun así.
      const arena = ENCUENTROS[id].anomalias.includes('reloj-de-arena');
      expect(m.rondas).toBeLessThan(arena ? 7.5 : 4.5);
      if (arena) expect(m.rondas).toBeGreaterThan(2.5);
    }
  });

  it.each(RECIEN_LLEGADOS)('%s: recién llegados y con cabeza se gana, en 4-7 rondas', (id) => {
    for (const [estilo, sabe] of [['eliminar', false], ['eliminar', true], ['contener', false], ['contener', true]] as const) {
      // Cada una, al primer nivel al que sale.
      const m = medir(id, DESDE[id], estilo, sabe);
      expect(m.gana).toBeGreaterThan(0.9);
      expect(m.rondas).toBeGreaterThan(3.5);
      // Hasta 7,5 cuando ninguna curaba a las demás.
      expect(m.rondas).toBeLessThan(ENCUENTROS[id].anomalias.includes('masa-madre') ? 8 : 7.5);
      // Pero cuesta: no se sale entero.
      expect(m.pv).toBeLessThan(0.9);
    }
  });

  it.each(DE_VARIOS)('%s: ignorar la regla sale claramente peor', (id) => {
    const bruto = medir(id, 1, 'a-lo-bruto');
    const atento = medir(id, 1, 'eliminar', true);
    // Era 0,4 con el Archivero en la calle, que castigaba en cordura. Los de
    // ahora castigan en vida, y Masa madre casi no pega: la suma baja, así
    // que además se pide que se note en la vida sola.
    expect(atento.pv + atento.cordura + atento.gana).toBeGreaterThan(bruto.pv + bruto.cordura + bruto.gana + 0.25);
    expect(atento.pv).toBeGreaterThan(bruto.pv + 0.1);
  });

  it('la calle sur pide volver con algún nivel', () => {
    expect(medir('calle-sur', 1, 'eliminar').gana).toBeLessThan(0.8);
    expect(medir('calle-sur', 3, 'eliminar').gana).toBeGreaterThan(0.95);
  });

  it('quien quiere contenerlo todo puede, y tarda más', () => {
    // Con la regla leída: los bots ya no la saben de antemano, y a nivel 3
    // descubrirla peleando deja alguna anomalía muerta por el camino.
    for (const id of DEL_PUEBLO) {
      const contener = medir(id, 3, 'contener', true);
      expect(contener.selladas).toBeGreaterThan(0.85);
      // Los dos con la regla leída: así lo que se compara es solo contener.
      if (DE_VARIOS.includes(id)) expect(contener.rondas, id).toBeGreaterThan(medir(id, 3, 'eliminar', true).rondas);
    }
  });
});

/**
 * Dentro del Archivo se llega al nivel que se traiga: 1 si se va derecho,
 * 2 o 3 tras los combates del camino. Nada de esto puede pedir volver
 * atrás a subir.
 */
describe('balance del Archivo inundado', () => {
  it('la recepción es un encuentro sencillo: se gana a nivel 1, hasta sin mirar la regla', () => {
    for (const estilo of ['a-lo-bruto', 'eliminar', 'contener'] as const) {
      const m = medir('recepcion', 1, estilo);
      expect(m.gana).toBeGreaterThan(0.95);
      expect(m.pv).toBeGreaterThan(0.75);
    }
  });

  it('los Sellos del depósito se pueden a nivel 1, y a gritos salen más caros', () => {
    expect(medir('deposito', 1, 'eliminar').gana).toBeGreaterThan(0.75);
    expect(medir('deposito', 1, 'contener').gana).toBeGreaterThan(0.9);
    expect(medir('deposito', 2, 'eliminar').pv).toBeGreaterThan(medir('deposito', 2, 'a-lo-bruto').pv + 0.1);
  });

  it('el Relojero se puede contener y eliminar al nivel de llegada, sin saber la regla ni gastar objetos', () => {
    for (const nivel of [2, 3]) {
      for (const estilo of ['eliminar', 'contener'] as const) {
        const m = medir('relojero', nivel, estilo);
        expect(m.gana, `${estilo} a nivel ${nivel}`).toBeGreaterThan(0.9);
        // Dura lo bastante para ver deshacerse una ronda, y sale caro.
        expect(m.rondas).toBeGreaterThan(4);
        expect(m.pv).toBeLessThan(0.8);
        if (estilo === 'contener') expect(m.selladas).toBeGreaterThan(0.9);
      }
    }
    expect(medir('relojero', 2, 'eliminar').rondas).toBeGreaterThan(6);
  });

  it('a golpes y sin escuchar, el Relojero no cae', () => {
    expect(medir('relojero', 3, 'a-lo-bruto').gana).toBeLessThan(0.1);
  });
});

/** Con El Relojero contenido, de vuelta en las calles de Brumalta. */
describe('balance de la invocación', () => {
  const con = (encuentro: string, nivel: number, estilo: Estilo) => medir(encuentro, nivel, estilo, true, ['parar-el-reloj']);

  it.each(['hornada', 'borrado'])('%s: acude casi siempre a quien cumple, y casi nunca a quien solo pega', (id) => {
    for (const estilo of ['eliminar', 'contener'] as const) expect(con(id, 2, estilo).acude).toBeGreaterThan(0.85);
    expect(con(id, 2, 'a-lo-bruto').acude).toBeLessThan(0.15);
  });

  // Con una muda o alguien en el suelo, hasta quien solo pega cambia de orden:
  // cumple sin querer, pero bastante menos que quien se lo propone.
  it.each(RECIEN_LLEGADOS)('%s: acude más a quien cumple', (id) => {
    const cumple = Math.min(con(id, 2, 'eliminar').acude, con(id, 2, 'contener').acude);
    expect(cumple).toBeGreaterThan(0.85);
    expect(con(id, 2, 'a-lo-bruto').acude).toBeLessThan(cumple - 0.2);
  });

  it('ayuda donde se sufre, sin ganar la pelea sola', () => {
    const [sin, ayudado] = [medir('calle-sur', 2, 'eliminar', true), con('calle-sur', 2, 'eliminar')];
    expect(ayudado.gana).toBeGreaterThan(sin.gana + 0.04);
    expect(ayudado.pv).toBeGreaterThan(sin.pv);
    // Aun así cuesta: ni sale entero ni dura un suspiro.
    expect(ayudado.pv).toBeLessThan(0.8);
    expect(ayudado.rondas).toBeGreaterThan(5);
  });

  it('a golpes, El Relojero no caería ni con otro Relojero de su parte', () => {
    expect(con('relojero', 3, 'a-lo-bruto').gana).toBeLessThan(0.1);
  });
});
