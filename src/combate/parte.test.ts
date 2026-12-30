import { describe, expect, it } from 'vitest';
import { PROTOCOLOS } from '../datos/protocolos';
import { crearAnomalias, grupoInicial } from './combatientes';
import { cerrarRonda, crearCombate, ejecutarOrden } from './motor';
import { esNoticia, paginasParte, ultimasLineas } from './parte';
import type { EstadoMotor, Orden } from './tipos';

const combate = () => crearCombate(grupoInicial(), crearAnomalias(['archivero']),
  [{ id: 'pocion', nombre: 'Poción', cantidad: 1 }], PROTOCOLOS['nunca-repitas'], true, { archivero: ['plomo', 'umbra', 'lacre', 'fuego'] });
const golpe: Orden = { actorId: 'fluxor', tipo: 'atacar', clave: 'atacar', objetivoId: 'archivero' };
const noticia = (antes: EstadoMotor, orden: Orden) => esNoticia(antes, ejecutarOrden(antes, orden, () => 0).estado);

describe('qué merece pararse a leer', () => {
  it('un golpe o una poción de siempre, no', () => {
    expect(noticia(combate(), golpe)).toBe(false);
    expect(noticia(combate(), { actorId: 'pristel', tipo: 'objeto', clave: 'pocion', objetivoId: 'fluxor' })).toBe(false);
  });

  it('una ruptura, una baja, un sello, la barra llena, un estado o un descubrimiento, sí', () => {
    let e = ejecutarOrden(combate(), golpe, () => 0).estado;
    expect(noticia(e, golpe)).toBe(true);
    e = combate(); e.enemigos[0].pv = 1;
    expect(noticia(e, golpe)).toBe(true);
    e = combate(); e.enemigos[0].pv = 10; e.contencion = 100;
    expect(noticia(e, { ...golpe, tipo: 'contener', clave: 'contener' })).toBe(true);
    e = combate(); e.contencion = 90;
    expect(noticia(e, golpe)).toBe(true);
    e = combate(); e.grupo[0].cordura = 1;
    expect(noticia(e, { actorId: 'archivero', tipo: 'habilidad', clave: 'susurro', objetivoId: 'fluxor' })).toBe(true);
    e = combate(); e.probados = {};
    expect(noticia(e, { actorId: 'crawly', tipo: 'magia', clave: 'umbra', objetivoId: 'archivero' })).toBe(true);
  });

  it('pasar de ronda no lo es', () => {
    expect(esNoticia(combate(), cerrarRonda(combate()).estado)).toBe(false);
  });
});

describe('parte', () => {
  it('en la caja se ve lo último entero, y nunca más líneas de las que caben', () => {
    const textos = ['Uno ataca a otro. Otro recibe 12 de daño.', 'Dos se cubre.', 'Tres usa Poción sobre Uno. Uno recupera 40 PV.'];
    const visto = ultimasLineas(textos, 200, 12, 4);
    expect(visto.split('\n').length).toBeLessThanOrEqual(4);
    expect(visto.replace(/\n/g, ' ')).toContain('Tres usa Poción sobre Uno. Uno recupera 40 PV.');
    expect(visto).not.toContain('Uno ataca');
  });

  it('se pagina sin partir un apunte ni perder ninguno, y dice cada ronda una vez', () => {
    const apuntes = Array.from({ length: 24 }, (_, i) => ({ ronda: 1 + Math.floor(i / 5), texto: `Apunte ${i}: ${'palabra '.repeat(9 + (i % 7))}` }));
    const paginas = paginasParte(apuntes, 432, 10, 14);
    expect(paginas.every((p) => p.split('\n').length <= 14)).toBe(true);
    const todo = paginas.join('\n');
    apuntes.forEach((_, i) => expect(todo.split(`· Apunte ${i}:`)).toHaveLength(2));
    for (const r of [1, 2, 3, 4, 5]) expect(todo.split(`— Ronda ${r} —`)).toHaveLength(2);
    expect(paginasParte([], 432, 10, 14)).toEqual(['']);
  });
});
