import { describe, expect, it } from 'vitest';
import { FIGURAS } from '../arte/figuras';
import { MAX_ANOMALIAS } from '../combate/interfaz';
import type { Elemento } from '../combate/tipos';
import { fichasArchivo, fichasTecnicas, proximaTecnica } from '../interfaz/archivo';
import { fichasPiezas } from '../interfaz/equipo';
import { PANEL_CONTENIDO_ANCHO, anchoEstimado, textoCeldaPueblo } from '../interfaz/paneles';
import { combatientesDesdePartida, partidaNueva } from '../progreso/progreso';
import { ACCIONES, ACCIONES_COMUNES } from './acciones';
import { ESPECIES } from './anomalias';
import { ELEMENTOS } from './elementos';
import { ENCUENTROS } from './encuentros';
import { CATALOGO_EQUIPO, RANURAS, piezaPorId, type RanuraEquipo } from './equipo';
import { objetoPorId } from './objetos';
import { PERSONAJES, personajePorId } from './personajes';
import { PROTOCOLOS } from './protocolos';

/** Un nombre mal escrito en los datos tiene que fallar aquí, no jugando. */
describe('los catálogos de combate encajan entre sí', () => {
  it('personajes y anomalías solo usan acciones que existen', () => {
    for (const p of PERSONAJES) for (const clave of p.acciones) expect(ACCIONES, p.id).toHaveProperty(clave);
    for (const e of Object.values(ESPECIES)) {
      for (const c of e.conducta) expect(ACCIONES, e.id).toHaveProperty(c.clave);
      expect(e.conducta.reduce((s, c) => s + c.probabilidad, 0)).toBeLessThanOrEqual(1);
    }
  });

  it('el botín y los poderes de cada anomalía existen, y nadie aprende lo que ya sabe', () => {
    for (const e of Object.values(ESPECIES)) {
      for (const id of e.botin.piezas) expect(piezaPorId(id), id).toBeDefined();
      expect(objetoPorId(e.botin.objeto), e.id).toBeDefined();
      for (const p of e.poderes) {
        expect(ACCIONES, e.id).toHaveProperty(p.accion);
        expect(personajePorId(p.personaje)!.acciones).not.toContain(p.accion);
      }
      expect(e.poderes.map((p) => p.expedientes)).toEqual(e.poderes.map((p) => p.expedientes).sort((a, b) => a - b));
    }
    expect(ACCIONES_COMUNES.every((c) => c in ACCIONES)).toBe(true);
  });

  it('en el combate se lee entero lo que hace cada acción (celda de 123 px a 9 px)', () => {
    for (const a of Object.values(ACCIONES)) {
      const detalle = a.costePm ? `${a.costePm} PM · ${a.breve}` : a.breve;
      expect(detalle.length, detalle).toBeLessThanOrEqual(22);
      expect(a.nombre.length + 2, a.nombre).toBeLessThanOrEqual(22);
    }
  });

  it('del nivel 2 al 7 cada subida enseña algo, y nada se aprende dos veces', () => {
    const niveles = PERSONAJES.flatMap((p) => p.aprende.map((a) => a.nivel)).sort((a, b) => a - b);
    expect(niveles).toEqual([2, 3, 4, 5, 6, 7]);
    const todas = [
      ...PERSONAJES.flatMap((p) => [...p.acciones, ...p.aprende.map((a) => a.accion)]),
      ...Object.values(ESPECIES).flatMap((e) => e.poderes.map((p) => p.accion)),
    ];
    for (const clave of todas) expect(ACCIONES).toHaveProperty(clave);
    expect(new Set(todas).size).toBe(todas.length);
    for (const p of PERSONAJES) expect(p.aprende).toEqual([...p.aprende].sort((a, b) => a.nivel - b.nivel));
  });

  /** Todo sabido: el peor caso para los menús. */
  const maestra = () => {
    const partida = partidaNueva();
    for (const p of partida.grupo) p.nivel = 40;
    partida.expedientes = Object.fromEntries(Object.keys(ESPECIES).map((id) => [id, 99]));
    return partida;
  };

  it('con todo aprendido, cada menú del combate sigue teniendo celdas para el dedo', () => {
    for (const c of combatientesDesdePartida(maestra())) {
      for (const tipo of ['habilidad', 'magia']) {
        const cuantas = c.acciones.filter((clave) => ACCIONES[clave].tipo === tipo).length;
        expect(cuantas, `${c.nombre} ${tipo}`).toBeGreaterThan(0);
        expect(cuantas, `${c.nombre} ${tipo}`).toBeLessThanOrEqual(5); // y «Volver»
      }
    }
  });

  it('la lista de técnicas dice qué hace cada una sin cortarse, y qué falta por aprender', () => {
    for (const partida of [partidaNueva(), maestra()]) {
      for (const p of PERSONAJES) {
        const fichas = fichasTecnicas(partida, p.id);
        for (const f of fichas) {
          const celda = textoCeldaPueblo(f.texto, f.detalle);
          expect(celda.titulo + celda.detalle, f.texto).not.toContain('…');
        }
        expect(fichas.filter((f) => f.pendiente)).toHaveLength(partida.grupo[0].nivel === 1 ? 2 : 0);
      }
    }
    expect(proximaTecnica(partidaNueva().grupo[0])).toBe('Próxima técnica, al nivel 2: Bengala');
    expect(proximaTecnica(maestra().grupo[0])).toBe('Sabe todas sus técnicas');
  });

  it('el Archivo no corta nada, al principio y con todo aprendido', () => {
    const nueva = partidaNueva();
    const todo = {
      expedientes: { archivero: 4, 'sello-viviente': 99, relojero: 1 },
      probados: Object.fromEntries(Object.keys(ESPECIES).map((id) => [id, Object.keys(ELEMENTOS) as Elemento[]])),
      claves: Object.values(PROTOCOLOS).map((p) => p.claveId),
    };
    const casiTodo = { ...todo, expedientes: { archivero: 1, 'sello-viviente': 1 } };
    for (const partida of [nueva, todo, casiTodo]) {
      const fichas = fichasArchivo(partida);
      for (const f of fichas) {
        const celda = textoCeldaPueblo(f.texto, f.detalle);
        expect(celda.titulo + celda.detalle).not.toContain('…');
      }
    }
    // Lo no descubierto no se chiva.
    expect(JSON.stringify(fichasArchivo(nueva))).not.toMatch(/Nunca repitas|[Tt]eme|resiste|Relojero/);
    // Quien no tiene expediente no sale hasta que se le hace uno.
    expect(fichasArchivo(todo).map((f) => f.texto)).toContain('001 · El Relojero');
    expect(fichasArchivo(casiTodo)[0].detalle).toContain('Teme el lacre y resiste el fuego.');
  });

  it('Marea de tinta y Precinto se aprenden en Brumalta, conteniendo lo que hay en combates únicos', () => {
    for (const [especie, poder] of [['archivero', 'marea-de-tinta'], ['sello-viviente', 'precinto']]) {
      const [{ expedientes, accion }] = ESPECIES[especie].poderes;
      expect(accion).toBe(poder);
      const donde = Object.values(ENCUENTROS).filter((e) => e.anomalias.includes(especie));
      expect(donde.every((e) => e.unico), especie).toBe(true);
      expect(donde.flatMap((e) => e.anomalias).filter((id) => id === especie).length, especie).toBeGreaterThanOrEqual(expedientes);
    }
  });

  it('por ranura hay dos mejoras, y ninguna es mejor que la otra en todo', () => {
    for (const p of PERSONAJES) {
      for (const ranura of Object.keys(RANURAS)) {
        const [inicial, a, b, ...mas] = CATALOGO_EQUIPO.filter((x) => x.personajeId === p.id && x.ranura === ranura);
        expect([inicial.precio, mas.length]).toEqual([0, 0]);
        // Lo que una tiene y a la otra le falta, en los dos sentidos.
        const gana = (x: typeof a, y: typeof a) =>
          Object.entries(x.bonos).some(([k, v]) => v > (y.bonos[k as keyof typeof y.bonos] ?? 0))
          || Object.entries(y.bonos).some(([k, v]) => v < 0 && !(k in x.bonos))
          || Boolean(x.refuerza ?? x.afinidad ?? x.inmune) || (x.elemento !== y.elemento);
        expect(gana(a, b), a.id).toBe(true);
        expect(gana(b, a), b.id).toBe(true);
      }
    }
  });

  it('al elegir equipo se lee todo, en la tienda y fuera de ella', () => {
    for (const p of PERSONAJES) {
      for (const ranura of Object.keys(RANURAS) as RanuraEquipo[]) {
        for (const enTienda of [true, false]) {
          for (const f of fichasPiezas(partidaNueva(), p.id, ranura, enTienda)) {
            const celda = textoCeldaPueblo(f.texto, f.detalle);
            expect(celda.titulo + celda.detalle, f.id).not.toContain('…');
          }
        }
      }
      // Y en Grupo, las tres piezas más largas en una sola línea.
      const largas = Object.keys(RANURAS).map((ranura) => CATALOGO_EQUIPO
        .filter((x) => x.personajeId === p.id && x.ranura === ranura)
        .map((x) => x.nombre).reduce((x, y) => (y.length > x.length ? y : x)));
      expect(anchoEstimado(largas.join(' · '), 9)).toBeLessThanOrEqual(PANEL_CONTENIDO_ANCHO);
    }
  });

  it('en la tienda se compra lo que falta y se cambia lo que se tiene; fuera, solo se cambia', () => {
    const partida = partidaNueva();
    partida.dinero = 140;
    partida.equipoPoseido.push('fluxor-arma-2');
    const gestos = (enTienda: boolean) => fichasPiezas(partida, 'fluxor', 'arma', enTienda).map((f) => f.gesto);
    expect(gestos(true)).toEqual([null, 'comprar', 'poner']);
    expect(gestos(false)).toEqual([null, null, 'poner']);
    partida.dinero = 139;
    expect(gestos(true)).toEqual([null, null, 'poner']);
  });

  it('cada anomalía tiene su figura animada, y ninguna repite la de otra', () => {
    for (const e of Object.values(ESPECIES)) expect(FIGURAS, e.id).toHaveProperty(e.dibujo);
    expect(new Set(Object.values(ESPECIES).map((e) => e.dibujo)).size).toBe(Object.keys(ESPECIES).length);
  });

  it('los encuentros llevan anomalías y Protocolo que existen, y caben en pantalla', () => {
    for (const e of Object.values(ENCUENTROS)) {
      for (const id of e.anomalias) expect(ESPECIES, e.id).toHaveProperty(id);
      expect(PROTOCOLOS, e.id).toHaveProperty(e.protocolo);
      expect(e.anomalias.length).toBeGreaterThan(0);
      expect(e.anomalias.length).toBeLessThanOrEqual(MAX_ANOMALIAS);
    }
  });
});
