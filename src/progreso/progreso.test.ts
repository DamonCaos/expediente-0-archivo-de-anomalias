import { describe, expect, it } from 'vitest';
import { crearAnomalias } from '../combate/combatientes';
import { crearCombate } from '../combate/motor';
import { PROTOCOLOS } from '../datos/protocolos';
import {
  almacenLocal, aplicarResultadoCombate, borrarPartida, cargarPartida, combatientesDesdePartida,
  comprarEquipo, comprarObjeto, descansarEnPosada, enemigosEscalados as escalar,
  estadisticasDe, experienciaAjustada, experienciaParaNivel, factorEscaladoEnemigo,
  factorExperiencia, guardarPartida, nivelPorExperiencia, partidaNueva,
  registrarClave, type Almacen, type Partida,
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

describe('aplicar resultado de combate', () => {
  const combateGanado = (partida: Partida) => {
    const estado = crearCombate(
      combatientesDesdePartida(partida),
      enemigosEscalados(partida.grupo[0].nivel),
      partida.inventario,
      PROTOCOLOS['nunca-repitas'],
    );
    estado.grupo[0].pv -= 20;
    estado.resultado = 'eliminado';
    estado.experienciaGanada = estado.enemigos.reduce((s, e) => s + e.experiencia, 0);
    return estado;
  };

  it('victoria: persiste PV, suma experiencia y dinero, sube de nivel', () => {
    const partida = partidaNueva();
    const r = aplicarResultadoCombate(partida, combateGanado(partida));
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

  it('derrota: posada al 50% y pierde el 10% del dinero', () => {
    const partida = partidaNueva();
    partida.dinero = 200;
    const estado = combateGanado(partida);
    estado.resultado = 'derrota';
    estado.grupo.forEach((c) => { c.pv = 0; });
    const r = aplicarResultadoCombate(partida, estado);
    expect(r.partida.dinero).toBe(180);
    expect(r.dineroPerdido).toBe(20);
    expect(r.botin).toHaveLength(0);
    expect(r.partida.grupo[0].pv).toBe(Math.ceil(86 / 2));
  });

  it('detalle para la pantalla de resultados: antes→después por personaje', () => {
    const partida = partidaNueva();
    const estado = combateGanado(partida);
    estado.grupo[2].pv = 0;
    const r = aplicarResultadoCombate(partida, estado);
    expect(r.botin).toHaveLength(1);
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
