import { describe, expect, it } from 'vitest';
import { crearAnomalias } from '../combate/combatientes';
import { crearCombate } from '../combate/motor';
import { CATALOGO_EQUIPO } from '../datos/equipo';
import { PROTOCOLOS } from '../datos/protocolos';
import { textoAprendido } from '../interfaz/archivo';
import { anchoEstimado } from '../interfaz/paneles';
import {
  almacenLocal, aplicarResultadoCombate, aprendido, borrarPartida, cargarPartida,
  combatientesDesdePartida,
  comprarEquipo, comprarObjeto, descansarEnPosada, enemigosEscalados as escalar,
  estadisticasDe, experienciaAjustada, experienciaParaNivel, factorEscaladoEnemigo,
  factorExperiencia, guardarPartida, nivelPorExperiencia, partidaNueva, poderesAprendidos, ponerPieza,
  precioPara, PRECIO_POSADA, regateo, registrarClave, type Almacen, type Partida,
} from './progreso';

/** Las anomalías de Brumalta, escaladas al nivel del grupo. */
const enemigosEscalados = (nivel: number) => escalar(nivel, crearAnomalias(['archivero', 'sello-viviente']));

const almacenMemoria = (): Almacen & { datos: Map<string, string> } => {
  const datos = new Map<string, string>();
  return {
    datos,
    getItem: (c) => datos.get(c) ?? null,
    setItem: (c, v) => { datos.set(c, v); },
    removeItem: (c) => { datos.delete(c); },
  };
};

/** Partida con todo el grupo a un nivel dado (experiencia coherente). */
const partidaANivel = (nivel: number): Partida => {
  const partida = partidaNueva();
  for (const p of partida.grupo) {
    p.nivel = nivel;
    p.experiencia = experienciaParaNivel(nivel);
    const s = estadisticasDe(p);
    p.pv = s.pvMax; p.pm = s.pmMax; p.cordura = s.corduraMax;
  }
  return partida;
};

describe('curva de experiencia y crecimiento', () => {
  it('la curva crece y es invertible', () => {
    expect(experienciaParaNivel(1)).toBe(0);
    expect(experienciaParaNivel(2)).toBe(40);
    expect(experienciaParaNivel(5)).toBeGreaterThan(experienciaParaNivel(3));
    expect(nivelPorExperiencia(0)).toBe(1);
    expect(nivelPorExperiencia(40)).toBe(2);
    expect(nivelPorExperiencia(experienciaParaNivel(10))).toBe(10);
    expect(nivelPorExperiencia(experienciaParaNivel(25) - 1)).toBe(24);
  });

  it('cada personaje crece según su rol', () => {
    const [fluxor, pristel, crawly] = partidaANivel(10).grupo.map(estadisticasDe);
    expect(fluxor.pvMax).toBeGreaterThan(pristel.pvMax);
    expect(fluxor.fuerza).toBeGreaterThan(crawly.fuerza);
    expect(crawly.inteligencia).toBeGreaterThan(fluxor.inteligencia);
    expect(crawly.pmMax).toBeGreaterThan(fluxor.pmMax);
    expect(pristel.corduraMax).toBeGreaterThan(fluxor.corduraMax);
  });

  it('subir de nivel da ventaja real frente a los mismos enemigos', () => {
    const danoAproximado = (nivel: number) => {
      const grupo = combatientesDesdePartida(partidaANivel(nivel));
      const enemigos = enemigosEscalados(nivel);
      const defensaMedia = enemigos.reduce((s, e) => s + e.defensa, 0) / enemigos.length;
      return grupo.reduce((s, p) => s + Math.max(1, p.fuerza * 1.6 - defensaMedia), 0);
    };
    // Nivel esperado de la zona (3) < nivel 10 < nivel 25: se nota.
    expect(danoAproximado(10)).toBeGreaterThan(danoAproximado(3) * 1.4);
    expect(danoAproximado(25)).toBeGreaterThan(danoAproximado(10));
  });
});

describe('anti-rotura: experiencia decreciente y escalado parcial', () => {
  it('la experiencia rinde cada vez menos al superar la zona', () => {
    expect(factorExperiencia(1)).toBe(1);
    expect(factorExperiencia(3)).toBe(1);
    expect(factorExperiencia(10)).toBeCloseTo(5 / 12);
    expect(factorExperiencia(25)).toBeCloseTo(5 / 27);
    expect(experienciaAjustada(54, 3)).toBe(54);
    expect(experienciaAjustada(54, 25)).toBeLessThan(54 * 0.25);
    // Nunca cero: quien quiera seguir subiendo, puede, solo que despacio.
    expect(experienciaAjustada(54, 45)).toBeGreaterThanOrEqual(1);
  });

  it('los enemigos no escalan hasta el nivel 10 y luego solo en parte', () => {
    expect(factorEscaladoEnemigo(3)).toBe(1);
    expect(factorEscaladoEnemigo(10)).toBe(1);
    expect(factorEscaladoEnemigo(25)).toBeCloseTo(1.81, 1);
    expect(factorEscaladoEnemigo(45)).toBeCloseTo(2.66, 1);
    const base = enemigosEscalados(3);
    const a25 = enemigosEscalados(25);
    expect(a25[0].pvMax).toBeGreaterThan(base[0].pvMax * 1.6);
    expect(a25[0].fuerza).toBeGreaterThan(base[0].fuerza * 2);
  });

  it('a nivel 25 en la zona inicial no es un paseo: el enemigo aún duele', () => {
    const grupo = combatientesDesdePartida(partidaANivel(25));
    const [archivero] = enemigosEscalados(25);
    const fluxor = grupo[0];
    const danoRecibido = Math.max(1, archivero.fuerza * 1.5 - fluxor.defensa);
    // Daño significativo (más de 10) aunque Fluxor tenga ~300 PV.
    expect(danoRecibido).toBeGreaterThan(10);
    // Y el archivero aguanta más de un golpe del grupo entero a la vez
    // solo si se juega mal: su PV supera el daño de un personaje.
    const danoFluxor = fluxor.fuerza * 1.6 - archivero.defensa;
    expect(archivero.pvMax).toBeGreaterThan(danoFluxor);
  });

  it('grindear de 25 a 26 en Brumalta exige muchos combates', () => {
    const falta = experienciaParaNivel(26) - experienciaParaNivel(25);
    const porCombate = experienciaAjustada(
      enemigosEscalados(25).reduce((s, e) => s + e.experiencia, 0), 25,
    );
    expect(falta / porCombate).toBeGreaterThan(15);
  });
});

const combateGanado = (partida: Partida) => {
  const estado = crearCombate(
    combatientesDesdePartida(partida),
    enemigosEscalados(partida.grupo[0].nivel),
    partida.inventario,
    PROTOCOLOS['nunca-repitas'],
  );
  estado.grupo[0].pv -= 20;
  estado.resultado = 'victoria';
  estado.experienciaGanada = estado.enemigos.reduce((s, e) => s + e.experiencia, 0);
  return estado;
};

const sinBotin = () => 0.99;

describe('aplicar resultado de combate', () => {
  it('victoria: persiste PV, suma experiencia y dinero, sube de nivel', () => {
    const partida = partidaNueva();
    const r = aplicarResultadoCombate(partida, combateGanado(partida), 3, sinBotin);
    expect(r.experienciaRecibida).toBe(54);
    expect(r.dineroRecibido).toBe(32);
    expect(r.partida.dinero).toBe(92);
    expect(r.partida.grupo[0].experiencia).toBe(54);
    expect(r.partida.grupo[0].nivel).toBe(2);
    expect(r.subidas).toHaveLength(3);
    // PV dañado persiste, más la diferencia de máximo al subir.
    expect(r.partida.grupo[0].pv).toBe(86 - 20 + 9);
    expect(r.mensajes.some((m) => m.includes('sube al nivel 2'))).toBe(true);
  });

  it('huida: sin experiencia ni dinero, estado como quedó', () => {
    const partida = partidaNueva();
    const estado = combateGanado(partida);
    estado.resultado = 'huida';
    const r = aplicarResultadoCombate(partida, estado);
    expect(r.experienciaRecibida).toBe(0);
    expect(r.partida.dinero).toBe(partida.dinero);
    expect(r.partida.grupo[0].pv).toBe(66);
  });

  it('derrota: posada al 50% y nunca más barata que descansar', () => {
    const partida = partidaNueva();
    partida.dinero = 200;
    const estado = combateGanado(partida);
    estado.resultado = 'derrota';
    estado.grupo.forEach((c) => { c.pv = 0; });
    const r = aplicarResultadoCombate(partida, estado);
    expect(r.dineroPerdido).toBe(PRECIO_POSADA);
    expect(r.partida.dinero).toBe(200 - PRECIO_POSADA);
    expect(aplicarResultadoCombate({ ...partida, dinero: 1000 }, estado).dineroPerdido).toBe(100);
    expect(aplicarResultadoCombate({ ...partida, dinero: 12 }, estado).partida.dinero).toBe(0);
    expect(r.botin).toHaveLength(0);
    expect(r.partida.grupo[0].pv).toBe(Math.ceil(86 / 2));
  });

  it('detalle para la pantalla de resultados: antes→después por personaje', () => {
    const partida = partidaNueva();
    const estado = combateGanado(partida);
    estado.grupo[2].pv = 0;
    const r = aplicarResultadoCombate(partida, estado, 3, sinBotin);
    expect(r.botin).toHaveLength(0);
    expect(r.dineroPerdido).toBe(0);
    const fluxor = r.detalleGrupo[0];
    expect(fluxor.nivelAntes).toBe(1);
    expect(fluxor.nivelDespues).toBe(2);
    expect(fluxor.experienciaGanada).toBe(54);
    expect(fluxor.statsDespues.pvMax).toBeGreaterThan(fluxor.statsAntes.pvMax);
    const crawly = r.detalleGrupo[2];
    expect(crawly.cayo).toBe(true);
    expect(crawly.experienciaGanada).toBe(0);
    expect(crawly.nivelDespues).toBe(1);
  });

  it('contener deja expediente y paga menos; con varios se aprende un poder', () => {
    const partida = partidaNueva();
    partida.expedientes = { archivero: 2 };
    expect(combatientesDesdePartida(partida)[2].acciones).not.toContain('marea-de-tinta');
    const estado = combateGanado(partida);
    estado.enemigos[0].sellada = true;
    const r = aplicarResultadoCombate(partida, estado, 3, sinBotin);
    expect(r.partida.expedientes).toEqual({ archivero: 3 });
    expect(r.dineroRecibido).toBe(Math.round(18 * 0.4 + 14));
    expect(r.experienciaRecibida).toBe(54); // la experiencia no depende de cómo
    expect(r.botin).toEqual(['Expediente: Archivero ahogado (3)']);
    expect(r.aprendido).toContainEqual({ personaje: 'crawly', accion: 'marea-de-tinta' });
    expect(combatientesDesdePartida(r.partida)[2].acciones).toContain('marea-de-tinta');
    // Solo se anuncia una vez.
    expect(aplicarResultadoCombate(r.partida, estado, 3, sinBotin).aprendido.map((a) => a.accion)).not.toContain('marea-de-tinta');
    expect(poderesAprendidos(partida)).toHaveLength(0);
  });

  it('al subir de nivel se aprende lo que toca, se dice una vez y sirve en el siguiente combate', () => {
    const partida = partidaNueva();
    expect(combatientesDesdePartida(partida)[0].acciones).not.toContain('bengala');
    const r = aplicarResultadoCombate(partida, combateGanado(partida));
    expect(r.partida.grupo[0].nivel).toBe(2);
    expect(r.aprendido).toEqual([{ personaje: 'fluxor', accion: 'bengala' }]);
    expect(textoAprendido(r.aprendido)).toBe('¡Se aprende Bengala (Fluxor)!');
    expect(combatientesDesdePartida(r.partida)[0].acciones).toContain('bengala');
    expect(aplicarResultadoCombate(r.partida, combateGanado(r.partida)).aprendido.map((a) => a.accion)).not.toContain('bengala');
    // Quien ya venía con nivel lo sabe desde el primer momento.
    expect(combatientesDesdePartida(partidaANivel(7)).map((c) => c.acciones.length)).toEqual([5, 6, 5]);
  });

  it('lo aprendido cabe en una línea de resultados, por mucho que sea', () => {
    const todo = aprendido({ ...partidaANivel(9), expedientes: { archivero: 9, 'sello-viviente': 9 } });
    for (let i = 0; i < todo.length - 1; i++) {
      expect(anchoEstimado(textoAprendido(todo.slice(i, i + 2)), 10)).toBeLessThanOrEqual(432);
    }
    expect(anchoEstimado(textoAprendido(todo), 10)).toBeLessThanOrEqual(432);
  });

  it('eliminar puede soltar una pieza que falte, que se equipa sola, u objetos', () => {
    const partida = partidaNueva();
    const siempre = () => 0;
    const r = aplicarResultadoCombate(partida, combateGanado(partida), 3, siempre);
    expect(r.botin).toEqual(['Abrigo reforzado (Fluxor)', 'Sello de testigo (Fluxor)']);
    expect(r.partida.equipoPoseido).toContain('fluxor-proteccion-1');
    expect(r.partida.grupo[0].equipo.proteccion).toBe('fluxor-proteccion-1');
    // Con todo el equipo, ya solo caen objetos.
    const completo = { ...partida, equipoPoseido: CATALOGO_EQUIPO.map((p) => p.id) };
    const s = aplicarResultadoCombate(completo, combateGanado(completo), 3, siempre);
    expect(s.botin).toEqual(['Poción', 'Tónico de cordura']);
    expect(s.partida.inventario.find((o) => o.id === 'pocion')!.cantidad).toBe(4);
    // Y a la que se contiene no se le quita nada.
    const contenido = combateGanado(partida);
    contenido.enemigos.forEach((e) => { e.sellada = true; });
    expect(aplicarResultadoCombate(partida, contenido, 3, siempre).partida.equipoPoseido).toEqual(partida.equipoPoseido);
  });

  it('lo descubierto (Protocolo y elementos) ya no se olvida, ni huyendo ni cayendo', () => {
    for (const resultado of ['victoria', 'huida', 'derrota'] as const) {
      const partida = partidaNueva();
      const estado = combateGanado(partida);
      estado.resultado = resultado;
      expect(aplicarResultadoCombate(partida, estado).partida.claves).toEqual([]);
      estado.protocoloConocido = true;
      estado.probados = { archivero: ['lacre'] };
      expect(aplicarResultadoCombate(partida, estado).partida.probados).toEqual({ archivero: ['lacre'] });
      expect(aplicarResultadoCombate(partida, estado).partida.claves).toEqual(['clave-nunca-repitas']);
    }
  });

  it('quien cae en combate no gana experiencia', () => {
    const partida = partidaNueva();
    const estado = combateGanado(partida);
    estado.grupo[2].pv = 0;
    const r = aplicarResultadoCombate(partida, estado);
    expect(r.partida.grupo[2].experiencia).toBe(0);
    expect(r.partida.grupo[0].experiencia).toBe(54);
  });
});

describe('tienda, equipo y posada', () => {
  it('comprar objeto descuenta y suma al inventario', () => {
    const r = comprarObjeto(partidaNueva(), 'pocion');
    expect(r.partida.dinero).toBe(35);
    expect(r.partida.inventario.find((o) => o.id === 'pocion')?.cantidad).toBe(4);
  });

  it('sin dinero no hay compra', () => {
    const partida = partidaNueva();
    partida.dinero = 10;
    const r = comprarObjeto(partida, 'pocion');
    expect(r.partida).toBe(partida);
    expect(r.mensaje).toContain('No alcanza');
  });

  it('comprar equipo lo equipa y aplica bonos', () => {
    const partida = partidaNueva();
    partida.dinero = 500;
    const r = comprarEquipo(partida, 'crawly-arma-1');
    const crawly = r.partida.grupo.find((p) => p.id === 'crawly')!;
    expect(crawly.equipo.arma).toBe('crawly-arma-1');
    expect(estadisticasDe(crawly).inteligencia).toBe(21);
    expect(r.partida.dinero).toBe(350);
    // Repetir la compra no cobra dos veces.
    expect(comprarEquipo(r.partida, 'crawly-arma-1').partida.dinero).toBe(350);
  });

  it('una pieza propia se cambia gratis, pero ponérsela y quitársela no cura', () => {
    let partida = partidaNueva();
    partida.dinero = 500;
    partida = comprarEquipo(partida, 'fluxor-proteccion-1').partida;
    partida.grupo[0].pv = 50;
    const gastado = partida.dinero;
    for (const id of ['fluxor-proteccion-0', 'fluxor-proteccion-1', 'fluxor-proteccion-0', 'fluxor-proteccion-1']) {
      partida = ponerPieza(partida, id).partida;
      expect(partida.grupo[0].equipo.proteccion).toBe(id);
    }
    expect([partida.grupo[0].pv, partida.dinero]).toEqual([50, gastado]);
    // Y quitarse vida máxima recorta la que sobra.
    partida.grupo[0].pv = estadisticasDe(partida.grupo[0]).pvMax;
    expect(ponerPieza(partida, 'fluxor-proteccion-0').partida.grupo[0].pv).toBe(86);
    // Lo que no es del grupo no se pone.
    expect(ponerPieza(partida, 'fluxor-arma-2').partida).toBe(partida);
  });

  it('una pieza encontrada no quita la que ya se eligió: espera en la bolsa', () => {
    const partida = partidaNueva();
    partida.dinero = 500;
    const vestida = comprarEquipo(partida, 'fluxor-proteccion-2').partida;
    const estado = combateGanado(vestida);
    estado.enemigos = estado.enemigos.filter((e) => e.especie === 'archivero');
    const r = aplicarResultadoCombate(vestida, estado, 3, () => 0);
    expect(r.botin).toEqual(['Abrigo reforzado (Fluxor)']);
    expect(r.partida.equipoPoseido).toContain('fluxor-proteccion-1');
    expect(r.partida.grupo[0].equipo.proteccion).toBe('fluxor-proteccion-2');
  });

  it('el carisma rebaja la tienda, con tope', () => {
    const partida = partidaNueva();
    partida.dinero = 500;
    expect([regateo(partida), precioPara(partida, 140)]).toEqual([0, 140]);
    const seis = comprarEquipo(partida, 'fluxor-sello-1').partida;
    expect(regateo(seis)).toBeCloseTo(0.06);
    expect(seis.dinero - comprarEquipo(seis, 'crawly-arma-1').partida.dinero).toBe(141);
    expect(seis.dinero - comprarObjeto(seis, 'pocion').partida.dinero).toBe(24);
    expect(regateo(partidaANivel(40))).toBe(0.25);
  });

  it('la posada restaura todo por su precio', () => {
    const partida = partidaNueva();
    partida.grupo[0].pv = 10;
    partida.grupo[0].cordura = 0;
    const r = descansarEnPosada(partida);
    expect(r.partida.dinero).toBe(30);
    expect(r.partida.grupo[0].pv).toBe(86);
    expect(r.partida.grupo[0].cordura).toBe(40);
    // Enteros: no cobra.
    expect(descansarEnPosada(r.partida).partida.dinero).toBe(30);
  });
});

describe('guardado en localStorage', () => {
  it('guardar y cargar devuelve la misma partida', () => {
    const almacen = almacenMemoria();
    const partida = partidaANivel(7);
    partida.dinero = 321;
    guardarPartida(almacen, partida);
    const cargada = cargarPartida(almacen);
    expect(cargada.dinero).toBe(321);
    expect(cargada.grupo[0].nivel).toBe(7);
    expect(cargada.version).toBe(1);
  });

  it('sin guardado o con guardado roto empieza partida nueva', () => {
    const almacen = almacenMemoria();
    expect(cargarPartida(almacen).grupo[0].nivel).toBe(1);
    almacen.setItem('expediente-0-partida', '{esto no es json');
    expect(cargarPartida(almacen).dinero).toBe(60);
    almacen.setItem('expediente-0-partida', JSON.stringify({ version: 99, grupo: [] }));
    expect(cargarPartida(almacen).grupo[0].nivel).toBe(1);
  });

  it('una partida de antes de los expedientes se carga entera, y los raros se descartan', () => {
    const almacen = almacenMemoria();
    const vieja: Partial<Partida> = partidaANivel(4);
    delete vieja.expedientes;
    delete vieja.probados;
    almacen.setItem('expediente-0-partida', JSON.stringify(vieja));
    expect(cargarPartida(almacen).grupo[0].nivel).toBe(4);
    expect(cargarPartida(almacen).expedientes).toEqual({});
    expect(cargarPartida(almacen).probados).toEqual({});
    almacen.setItem('expediente-0-partida', JSON.stringify({
      ...vieja, expedientes: { archivero: 2, 'sello-viviente': 'x', inventada: 9 },
      probados: { archivero: ['lacre', 'queso'], inventada: ['fuego'], 'sello-viviente': 3 },
    }));
    expect(cargarPartida(almacen).probados).toEqual({ archivero: ['lacre'] });
    expect(cargarPartida(almacen).expedientes).toEqual({ archivero: 2 });
  });

  it('un guardado con una pieza de otro o de otra ranura vuelve a lo inicial', () => {
    const almacen = almacenMemoria();
    const rara = partidaNueva();
    rara.grupo[0].equipo.arma = 'crawly-sello-2';
    almacen.setItem('expediente-0-partida', JSON.stringify(rara));
    expect(cargarPartida(almacen).grupo[0].equipo.arma).toBe('fluxor-arma-0');
  });

  it('sin localStorage, la partida dura toda la sesión', () => {
    // En Node no hay window: es el mismo camino que un navegador que lo bloquea.
    const partida = partidaNueva();
    partida.dinero = 777;
    guardarPartida(almacenLocal(), partida);
    expect(cargarPartida(almacenLocal()).dinero).toBe(777);
    expect(borrarPartida(almacenLocal()).dinero).toBe(60);
    expect(cargarPartida(almacenLocal()).dinero).toBe(60);
  });

  it('borrar partida vuelve al principio', () => {
    const almacen = almacenMemoria();
    guardarPartida(almacen, partidaANivel(12));
    const nueva = borrarPartida(almacen);
    expect(nueva.grupo[0].nivel).toBe(1);
    expect(cargarPartida(almacen).grupo[0].nivel).toBe(1);
  });

  it('las claves del Protocolo se registran una sola vez', () => {
    let partida = partidaNueva();
    partida = registrarClave(partida, 'clave-nunca-repitas');
    partida = registrarClave(partida, 'clave-nunca-repitas');
    expect(partida.claves).toEqual(['clave-nunca-repitas']);
  });
});
