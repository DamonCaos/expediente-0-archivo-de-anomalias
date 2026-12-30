/**
 * Simula el capítulo 1 con bots y semillas fijas: npm run simular
 *
 * Partida nueva, recepción, depósito y Relojero, con la bolsa, el dinero y el
 * nivel que se lleven puestos, durmiendo antes del jefe si hay monedas. Sale
 * la tabla de docs/diseno.md §7. Mide bots, no personas: no dice cuánto dura
 * la demo ni si se entiende.
 */
import { azar, jugar, type Estilo } from '../src/combate/bots';
import { crearAnomalias } from '../src/combate/combatientes';
import { crearCombate } from '../src/combate/motor';
import type { EstadoMotor } from '../src/combate/tipos';
import { ENCUENTROS } from '../src/datos/encuentros';
import { PROTOCOLOS } from '../src/datos/protocolos';
import {
  PRECIO_POSADA, aplicarResultadoCombate, combatientesDesdePartida, descansarEnPosada, enemigosEscalados,
  estadisticasDe, experienciaParaNivel, nivelMedioGrupo, partidaNueva, recoger, reposarEnSilla, type Partida,
} from '../src/progreso/progreso';

const VUELTAS = 200;
const INTENTOS = 5;

const pelear = (partida: Partida, id: string, estilo: Estilo, sabe: boolean, rng: () => number): EstadoMotor => {
  const { anomalias, protocolo } = ENCUENTROS[id];
  return jugar(crearCombate(
    combatientesDesdePartida(partida), enemigosEscalados(nivelMedioGrupo(partida), crearAnomalias(anomalias)),
    partida.inventario, PROTOCOLOS[protocolo], sabe || partida.claves.includes(PROTOCOLOS[protocolo].claveId), partida.probados,
  ), estilo, rng);
};
const parte = (n: number): string => `${Math.round((100 * n) / VUELTAS)} %`;
const media = (n: number): string => (n / VUELTAS).toFixed(1);
const vida = ({ grupo }: EstadoMotor): number =>
  grupo.reduce((s, c) => s + c.pv, 0) / grupo.reduce((s, c) => s + c.pvMax, 0);

/** La ruta entera, o un combate suelto a un nivel dado si no hay `antes`. */
function ruta(nombre: string, antes: string[], estilo: Estilo, sabe: boolean): void {
  const m = { primera: 0, atascado: 0, sellado: 0, rondas: 0, vida: 0, nivel: 0, noches: 0, dinero: 0, expedientes: 0, derrotas: 0 };
  for (let i = 0; i < VUELTAS; i++) {
    const rng = azar(i * 7919 + 1);
    // Lo que hay en los armarios y la caja del Archivo.
    let partida = recoger(partidaNueva(), ['pocion', 'botiquin', 'tonico-cordura'], 15);
    const descansar = () => {
      if (partida.dinero < PRECIO_POSADA) { partida = reposarEnSilla(partida).partida; return; }
      partida = descansarEnPosada(partida).partida;
      m.noches++;
    };
    for (const id of [...antes, 'recepcion', 'deposito', 'relojero']) {
      const jefe = id === 'relojero';
      if (jefe || partida.grupo.some((p) => p.pv < estadisticasDe(p).pvMax * 0.6)) descansar();
      if (jefe) m.nivel += nivelMedioGrupo(partida);
      let intento = 0;
      for (;;) {
        const fin = pelear(partida, id, estilo, sabe, rng);
        partida = aplicarResultadoCombate(partida, fin, ENCUENTROS[id].nivelZona, rng).partida;
        intento++;
        if (fin.resultado === 'victoria') {
          if (!jefe) break;
          if (intento === 1) m.primera++;
          if (fin.enemigos.every((e) => e.sellada)) m.sellado++;
          m.rondas += fin.ronda;
          m.vida += vida(fin);
          break;
        }
        m.derrotas++;
        if (intento === INTENTOS) { m.atascado++; break; }
        descansar();
      }
      if (intento === INTENTOS) break;
    }
    m.dinero += partida.dinero;
    m.expedientes += Object.values(partida.expedientes).reduce((s, n) => s + n, 0);
  }
  console.log([
    `| ${nombre}, ${estilo}, ${sabe ? 'sabe la regla' : 'sin saberla'}`, media(m.nivel), parte(m.primera), parte(m.sellado),
    media(m.rondas), parte(m.vida), media(m.derrotas), media(m.noches), media(m.dinero), media(m.expedientes), parte(m.atascado),
  ].join(' | ') + ' |');
}

function suelto(id: string, nivel: number, estilo: Estilo, sabe: boolean): void {
  const partida = partidaNueva();
  for (const p of partida.grupo) {
    Object.assign(p, { nivel, experiencia: experienciaParaNivel(nivel) });
    const s = estadisticasDe(p);
    Object.assign(p, { pv: s.pvMax, pm: s.pmMax, cordura: s.corduraMax });
  }
  let [ganados, sellados, rondas] = [0, 0, 0];
  for (let i = 0; i < VUELTAS; i++) {
    const fin = pelear(partida, id, estilo, sabe, azar(i * 7919 + 1));
    if (fin.resultado === 'victoria') ganados++;
    sellados += fin.enemigos.filter((e) => e.sellada).length / fin.enemigos.length;
    rondas += fin.ronda;
  }
  console.log(`| ${id} a nivel ${nivel}, ${estilo}, ${sabe ? 'sabe la regla' : 'sin saberla'} | ${parte(ganados)} | ${parte(sellados)} | ${media(rondas)} |`);
}

const ESTILOS: Estilo[] = ['eliminar', 'contener'];
console.log('| Ruta | Nivel ante el jefe | Gana a la primera | Sellado | Rondas | Vida al acabar | Derrotas | Noches | Dinero | Expedientes | Atascado |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const estilo of ESTILOS) for (const sabe of [false, true]) ruta('Directa', [], estilo, sabe);
for (const estilo of ESTILOS) ruta('Con los combates del pueblo', ['archivo-exterior', 'callejon-oeste'], estilo, false);
ruta('Directa', [], 'a-lo-bruto', false);
console.log('\n| Combate suelto, con la bolsa inicial | Gana | Sellado | Rondas |\n|---|---|---|---|');
for (const nivel of [1, 2, 3]) for (const estilo of ESTILOS) for (const sabe of [false, true]) suelto('calle-sur', nivel, estilo, sabe);
