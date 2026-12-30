import { describe, expect, it } from 'vitest';
import { DIBUJOS_ANOMALIA } from '../arte/anomalias';
import { MAX_ANOMALIAS } from '../combate/interfaz';
import type { Elemento } from '../combate/tipos';
import { fichasArchivo } from '../interfaz/archivo';
import { menuPuebloCabe, textoCeldaPueblo } from '../interfaz/paneles';
import { partidaNueva, piezaPorId } from '../progreso/progreso';
import { ACCIONES, ACCIONES_COMUNES } from './acciones';
import { ESPECIES } from './anomalias';
import { ELEMENTOS } from './elementos';
import { ENCUENTROS } from './encuentros';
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

  it('el Archivo cabe en su panel y no corta nada, al principio y con todo aprendido', () => {
    const nueva = partidaNueva();
    const todo = {
      expedientes: { archivero: 4, 'sello-viviente': 99 },
      probados: Object.fromEntries(Object.keys(ESPECIES).map((id) => [id, Object.keys(ELEMENTOS) as Elemento[]])),
      claves: Object.values(PROTOCOLOS).map((p) => p.claveId),
    };
    const casiTodo = { ...todo, expedientes: { archivero: 1, 'sello-viviente': 1 } };
    for (const partida of [nueva, todo, casiTodo]) {
      const fichas = fichasArchivo(partida);
      expect(menuPuebloCabe(fichas.length + 1)).toBe(true); // y «Volver»
      for (const f of fichas) {
        const celda = textoCeldaPueblo(f.texto, f.detalle);
        expect(celda.titulo + celda.detalle).not.toContain('…');
      }
    }
    // Lo no descubierto no se chiva.
    expect(JSON.stringify(fichasArchivo(nueva))).not.toMatch(/Nunca repitas|[Tt]eme|resiste/);
    expect(fichasArchivo(casiTodo)[0].detalle).toContain('Teme el lacre y resiste el fuego.');
  });

  it('cada anomalía tiene su dibujo', () => {
    for (const e of Object.values(ESPECIES)) expect(DIBUJOS_ANOMALIA, e.id).toHaveProperty(e.dibujo);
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
