/**
 * Simula los combates con bots y semillas fijas: npm run simular
 * O una sola parte, para lanzarlas a la vez: npm run simular -- vista | andando | sueltos | regreso | clasificadora | tiempos
 *
 * Saca las tablas de docs/diseno.md §7. Mide bots, no personas: no dice
 * si una zona se entiende, ni si el laberinto desespera; y lo que dura, solo en papel (tiempos.ts).
 * Las cuentas, en simulador.ts; lo que sale al paso andando de tren a tren, en recorridos.ts.
 */
import { finDe, type Estilo } from '../src/combate/bots';
import type { EstadoMotor } from '../src/combate/tipos';
import { ESPECIES } from '../src/datos/anomalias';
import { ENCUENTROS } from '../src/datos/encuentros';
import { TUMORES } from '../src/datos/tumores';
import { TRAMOS } from '../src/datos/clasificadora';
import { CASILLAS_POR_SEGUNDO, volver } from './laberinto';
import { PLANES, percentil, recorrer, type Recorrido } from './recorridos';
import { conBot, semillaDe, simularSuelto, simularVuelta } from './simulador';
import { ETAPAS, PARTES as DE_QUE, RITMOS, promediar, type Ruta } from './tiempos';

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
const saber = (sabe: boolean) => (sabe ? 'sabe la regla' : 'sin saberla');
console.log(`${VUELTAS} vueltas por fila. «Al límite»: sin acabar en 60 rondas; no cuentan como derrota ni entran en las medias.\n`);
/** Una vez cada una, aunque salga en varios sectores. */
const formaciones = TUMORES.brumalta!.sectores.flatMap((s) => s.formaciones)
  .filter((f, i, todas) => todas.findIndex((g) => g.encuentro === f.encuentro) === i);

/** Cada parte, por su lado: no comparten nada y se pueden lanzar a la vez. */
const PARTES: Record<string, () => void> = {
  vista: () => {
    cabecera([
      'Solo lo que está a la vista', 'Llega al final', 'Al límite', 'Nivel ante el jefe', 'Gana al jefe a la primera', 'Sellado', 'Rondas', 'Vida al acabar',
      'Derrotas (total)', 'Noches', 'Dinero', 'Expedientes',
    ]);
    for (const estilo of ESTILOS) for (const sabe of [false, true]) ruta('Directa', [], estilo, sabe);
    ruta('Directa', [], 'a-lo-bruto', false);
  },

  andando: () => {
    const andados = Object.values(PLANES).flatMap((plan) => ESTILOS.map((estilo) => {
      const todos = semillas.map((s) => recorrer(plan, conBot(estilo, false), s));
      return { nombre: `${plan.nombre}. ${estilo}`, todos, validos: todos.filter((r) => r.acaba !== 'cortado') };
    }));
    cabecera([
      'De tren a tren, andando', 'Llega al final', 'Al límite', 'Atascados', 'Casillas por el pueblo', 'Que cuentan', 'Encuentros: media', 'Mediana', 'p95',
      'Máximo', 'Sin ninguno', 'Antes del Archivo', 'Entre medias', 'Tras el jefe', 'Acude el jefe', 'Derrotas al azar (total)', 'Derrotas a la vista (total)',
      'Nivel ante el jefe', 'Gana al jefe a la primera',
    ]);
    for (const { nombre, todos, validos } of andados) {
      const cuantos = validos.map((r) => r.salen.length);
      const en = (cuando: Recorrido['salen'][number]['cuando']) => media(validos.map((r) => r.salen.filter((s) => s.cuando === cuando).length), 2);
      const caidas = validos.flatMap((r) => r.derrotas);
      const alAzar = caidas.filter((d) => !ENCUENTROS[d.encuentro].unico).length;
      fila([
        nombre, parte(validos.map((r) => Number(r.acaba === 'completo'))), todos.length - validos.length, validos.filter((r) => r.acaba === 'atascado').length,
        media(validos.map((r) => r.pueblo), 0), media(validos.map((r) => r.elegible), 0),
        media(cuantos, 2), percentil(cuantos, 0.5), percentil(cuantos, 0.95), Math.max(...cuantos), parte(cuantos.map((n) => Number(n === 0))),
        en('antes'), en('durante'), en('despues'), parte(validos.map((r) => Number(r.salen.some((s) => s.acude)))), alAzar, caidas.length - alAzar,
        media(validos.flatMap((r) => r.nivelJefe ?? [])), parte(validos.map((r) => Number(r.intentosJefe === 1 && r.acaba === 'completo'))),
      ]);
    }
    console.log('');
    cabecera(['Qué sale (las dos formas de jugar juntas)', ...Object.values(PLANES).map((p) => p.nombre.split(':')[0]), 'Derrotas']);
    for (const { encuentro } of formaciones) {
      const veces = (r: Recorrido[]) => suma(r.map((x) => x.salen.filter((s) => s.encuentro === encuentro).length));
      fila([
        `${encuentro} (${ENCUENTROS[encuentro].anomalias.map((a) => ESPECIES[a].nombre).join(' + ')})`,
        ...Object.values(PLANES).map((p) => veces(andados.filter((a) => a.nombre.startsWith(`${p.nombre}.`)).flatMap((a) => a.validos))),
        suma(andados.flatMap((a) => a.validos).map((r) => r.derrotas.filter((d) => d.encuentro === encuentro).length)),
      ]);
    }
  },

  sueltos: () => {
    cabecera(['Lo que sale andando, al nivel más bajo en que sale y sin objetos', ...SUELTO]);
    for (const { encuentro, desde: nivel = 1 } of formaciones) for (const estilo of ['a-lo-bruto', ...ESTILOS] as const) {
      suelto(`${encuentro} a nivel ${nivel}, ${estilo}`,
        semillas.map((s) => simularSuelto(encuentro, nivel, conBot(estilo, estilo !== 'a-lo-bruto'), s, false)));
    }
    console.log('');
    // Por qué el trío no sale hasta el nivel 3.
    cabecera(['El trío de la calle sur, con la bolsa inicial', ...SUELTO]);
    for (const nivel of [1, 2, 3]) for (const estilo of ESTILOS) for (const sabe of [false, true]) {
      suelto(`Nivel ${nivel}, ${estilo}, ${saber(sabe)}`, semillas.map((s) => simularSuelto('calle-sur', nivel, conBot(estilo, sabe), s)));
    }
    console.log('');
    cabecera(['Con El Relojero contenido, a nivel 3 y sin objetos', ...SUELTO]);
    for (const { encuentro } of formaciones) for (const jefes of [[], ['parar-el-reloj']]) {
      suelto(`${encuentro}, contener, ${jefes.length ? 'con' : 'sin'} invocación`,
        semillas.map((s) => simularSuelto(encuentro, 3, conBot('contener', true, jefes), s, false)));
    }
  },

  /** Lo que se vuelve a andar y a abrir cuando una puerta mala manda a la entrada, con cada una de las dos opciones. */
  regreso: () => {
    cabecera(['Se falla en', 'Vuelta a', 'Puertas otra vez', 'Casillas', 'Andando, sin parar']);
    TRAMOS.forEach((_, n) => (['laberinto', 'sector'] as const).forEach((hasta) => {
      const { puertas, casillas } = volver(n, hasta);
      fila([`Pasillo ${n + 1}`, hasta === 'sector' ? 'el inicio del sector' : 'el inicio del laberinto', puertas, casillas.toFixed(0), `${(casillas / CASILLAS_POR_SEGUNDO).toFixed(0)} s`]);
    }));
  },

  /** Cuánto puede durar la segunda zona. En papel: lo que se lee y se duda es supuesto. */
  tiempos: () => {
    const minutos = (s: number) => (s / 60).toFixed(1).replace('.', ',');
    const filas: [string, Ruta, keyof typeof RITMOS, Estilo][] = [
      ['Derecho, sabiéndosela', 'directa', 'sabido', 'contener'],
      ['Derecho, leyendo a ritmo normal', 'directa', 'normal', 'contener'],
      ['Igual, fallando una vez cada cosa', 'con-fallos', 'normal', 'contener'],
      ['Derecho, leyendo despacio', 'directa', 'tranquilo', 'contener'],
      ['Con todos los desvíos, a ritmo normal', 'con-desvios', 'normal', 'contener'],
      ['Igual, eliminando en vez de contener', 'con-desvios', 'normal', 'eliminar'],
    ];
    const todos = filas.map(([nombre, ruta, ritmo, estilo]) => ({ nombre, ...promediar(ruta, RITMOS[ritmo], semillas.slice(0, 24), estilo) }));
    console.log('SIMULACIÓN EN PAPEL, en minutos: 24 partidas de bots por fila. Lo que se tarda en leer y en decidir es una suposición.\n');
    cabecera(['La Clasificadora', 'Total', '8 de cada 10', ...DE_QUE, 'Combates', 'Rondas', 'Letras leídas', 'Casillas']);
    for (const t of todos) {
      fila([t.nombre, minutos(t.total), `${minutos(t.de)} a ${minutos(t.a)}`, ...DE_QUE.map((x) => minutos(t.partes[x])),
        t.combates.toFixed(1), t.rondas.toFixed(0), t.letras.toFixed(0), t.casillas.toFixed(0)]);
    }
    console.log('');
    cabecera(['Por etapas', ...Object.entries(ETAPAS).map(([x, [base, mas]]) => `${x} (${base}${mas ? ` + ${mas}` : ''})`)]);
    for (const t of todos) fila([t.nombre, ...Object.values(t.etapas).map(minutos)]);
  },

  clasificadora: () => {
    cabecera(['La Clasificadora, sin objetos', ...SUELTO]);
    for (const encuentro of ['maleta-ajena', 'maleta-suelta', 'tickets', 'cola', 'cola-con-tickets', 'escaleras', 'reclamacion']) for (const estilo of ESTILOS) {
      suelto(`${encuentro} a nivel 4, ${estilo}`, semillas.map((s) => simularSuelto(encuentro, 4, conBot(estilo, true), s, false)));
    }
    console.log('');
    cabecera(['El Burocrático máximo, sin objetos', ...SUELTO]);
    for (const nivel of [4, 5]) for (const jefes of [[], ['parar-el-reloj']]) for (const estilo of ['a-lo-bruto', ...ESTILOS] as const) {
      suelto(`Nivel ${nivel}, ${estilo}, ${jefes.length ? 'con' : 'sin'} invocación`,
        semillas.map((s) => simularSuelto('burocratico-maximo', nivel, conBot(estilo, estilo !== 'a-lo-bruto', jefes), s, false)));
    }
  },
};
const { argv } = (globalThis as unknown as { process: { argv: string[] } }).process;
const pedida = PARTES[argv[argv.length - 1]];
for (const contar of pedida ? [pedida] : Object.values(PARTES)) { contar(); console.log(''); }
