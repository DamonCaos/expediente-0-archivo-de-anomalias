/**
 * Simula la demo con bots y semillas fijas: npm run simular
 *
 * Saca las tablas de docs/diseno.md §7. Mide bots, no personas: no dice
 * cuánto dura la demo ni si se entiende. Las cuentas, en simulador.ts.
 */
import { finDe, type Estilo } from '../src/combate/bots';
import type { EstadoMotor } from '../src/combate/tipos';
import { conBot, semillaDe, simularSuelto, simularVuelta } from './simulador';

const VUELTAS = 200;
const semillas = Array.from({ length: VUELTAS }, (_, i) => semillaDe(i));
const RUTA = ['recepcion', 'deposito', 'relojero'];

const suma = (n: number[]): number => n.reduce((a, b) => a + b, 0);
/** Sin nada que promediar no hay media: ni cero ni cien. */
const media = (n: number[], decimales = 1): string => (n.length ? (suma(n) / n.length).toFixed(decimales) : '—');
const parte = (n: number[]): string => (n.length ? `${Math.round((100 * suma(n)) / n.length)} %` : '—');
const fila = (celdas: (string | number)[]): void => console.log(`| ${celdas.join(' | ')} |`);

function ruta(nombre: string, antes: string[], estilo: Estilo, sabe: boolean): void {
  const todas = semillas.map((s) => simularVuelta([...antes, ...RUTA], conBot(estilo, sabe), s));
  const validas = todas.filter((v) => v.acaba !== 'cortada');
  const jefes = validas.flatMap((v) => v.jefe ?? []);
  fila([
    `${nombre}, ${estilo}, ${sabe ? 'sabe la regla' : 'sin saberla'}`,
    parte(validas.map((v) => Number(v.acaba === 'completa'))), todas.length - validas.length,
    media(jefes.map((j) => j.nivel)), parte(validas.map((v) => Number(v.jefe?.intento === 1))), parte(jefes.map((j) => Number(j.sellado))),
    media(jefes.map((j) => j.rondas)), parte(jefes.map((j) => j.vida)),
    suma(todas.map((v) => v.finales.derrota)), media(validas.map((v) => v.noches)), media(validas.map((v) => v.partida.dinero), 0),
    media(validas.map((v) => suma(Object.values(v.partida.expedientes)))),
  ]);
}

const deGrupo = (e: EstadoMotor, de: 'pv' | 'cordura', max: 'pvMax' | 'corduraMax'): number =>
  suma(e.grupo.map((c) => c[de])) / suma(e.grupo.map((c) => c[max]));

/** Cómo acaban 200 combates sueltos: lo que se sabe de cada fila, en el mismo orden que `SUELTO`. */
function suelto(nombre: string, todos: EstadoMotor[]): void {
  const veces = (fin: string) => todos.filter((e) => finDe(e) === fin).length;
  const validos = todos.filter((e) => finDe(e) !== 'limite');
  fila([
    nombre, parte(validos.map((e) => Number(finDe(e) === 'victoria'))), veces('victoria'), veces('derrota'), veces('huida'), veces('limite'),
    parte(validos.map((e) => e.enemigos.filter((x) => x.sellada).length / e.enemigos.length)), media(validos.map((e) => e.ronda)),
    parte(validos.map((e) => deGrupo(e, 'pv', 'pvMax'))), parte(validos.map((e) => deGrupo(e, 'cordura', 'corduraMax'))),
    parte(validos.map((e) => Number(e.invocada !== null))),
  ]);
}
const SUELTO = ['Gana', 'Victorias', 'Derrotas', 'Huidas', 'Al límite', 'Sellado', 'Rondas', 'Vida', 'Cordura', 'Acude el jefe'];

const cabecera = (titulos: string[]): void => { fila(titulos); console.log(`|${'---|'.repeat(titulos.length)}`); };
const ESTILOS: Estilo[] = ['eliminar', 'contener'];
console.log(`${VUELTAS} vueltas por fila. «Al límite»: sin acabar en 60 rondas; no cuentan como derrota ni entran en las medias.\n`);
cabecera([
  'Ruta', 'Llega al final', 'Al límite', 'Nivel ante el jefe', 'Gana al jefe a la primera', 'Sellado', 'Rondas', 'Vida al acabar',
  'Derrotas (total)', 'Noches', 'Dinero', 'Expedientes',
]);
for (const estilo of ESTILOS) for (const sabe of [false, true]) ruta('Directa', [], estilo, sabe);
for (const estilo of ESTILOS) ruta('Con los combates del pueblo', ['archivo-exterior', 'callejon-oeste'], estilo, false);
ruta('Directa', [], 'a-lo-bruto', false);
const saber = (sabe: boolean) => (sabe ? 'sabe la regla' : 'sin saberla');
console.log('');
cabecera(['Calle sur, con la bolsa inicial', ...SUELTO]);
for (const nivel of [1, 2, 3]) for (const estilo of ESTILOS) for (const sabe of [false, true]) {
  suelto(`Nivel ${nivel}, ${estilo}, ${saber(sabe)}`, semillas.map((s) => simularSuelto('calle-sur', nivel, conBot(estilo, sabe), s)));
}
console.log('');
cabecera(['El pueblo sin objetos', ...SUELTO]);
for (const [id, nivel] of [['archivo-exterior', 1], ['callejon-oeste', 1], ['calle-sur', 1], ['calle-sur', 3]] as const) {
  for (const estilo of ['a-lo-bruto', ...ESTILOS] as const) {
    suelto(`${id} a nivel ${nivel}, ${estilo}`, semillas.map((s) => simularSuelto(id, nivel, conBot(estilo, estilo !== 'a-lo-bruto'), s, false)));
  }
}
console.log('');
cabecera(['Con El Relojero contenido, a nivel 2 y sin objetos', ...SUELTO]);
for (const id of ['archivo-exterior', 'callejon-oeste', 'calle-sur']) for (const estilo of ['a-lo-bruto', ...ESTILOS] as const) {
  for (const jefes of [[], ['parar-el-reloj']]) {
    suelto(`${id}, ${estilo}, ${jefes.length ? 'con' : 'sin'} invocación`,
      semillas.map((s) => simularSuelto(id, 2, conBot(estilo, true, jefes), s, false)));
  }
}
