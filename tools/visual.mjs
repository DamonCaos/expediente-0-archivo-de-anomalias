/**
 * Regresión visual: ¿se ve lo mismo con WebGL y sin él? npm run visual
 *
 * Abre lo compilado en Chromium dos veces, una con WebGL y otra con él
 * apagado, y recorre los sitios del juego con partidas preparadas. No guarda
 * imágenes de referencia: compara un renderizador con el otro, por zonas, y
 * exige que se distingan cosas, que ningún sitio sea otro repetido y que cada
 * uno sea el que dice: su escena y, según cuál, su mapa o su encuentro y su
 * fase. Así un cambio de arte no la rompe, y un velo que lo tapa todo, sí (pasó
 * en Canvas 2D hasta el 2026-12-31). Si no se llega a tiempo, falla. Lo último
 * abre a propósito una sala por otra: si eso no se rechaza, tampoco vale.
 *
 *   --dist carpeta       otra compilación (por defecto, dist)
 *   --capturas carpeta   deja las imágenes ahí
 *
 * Necesita Playwright con su Chromium; no es dependencia del proyecto.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MAPAS, esSolidoEn } from '../src/datos/mapas';
import { cosasDe } from '../src/historia/cosas';
import { empezarZona, partidaNueva } from '../src/progreso/progreso';
import { abrir, chromiumDePlaywright, comoTexto, es, identidad, opcion, servir } from './navegador.mjs';

const dist = resolve(opcion('dist') ?? 'dist');
const capturas = opcion('capturas');

const VISTO = [
  'billete-1', 'billete-2', 'llegada-brumalta', 'llegada-recepcion', 'llegada-deposito', 'llegada-antesala', 'poniente-cerrada', 'levante-abierta',
];
const en = (mapa, mas = {}) => ({
  ...partidaNueva(), fase: 'archivo', mapa, posicion: { ...MAPAS[mapa].entrada }, marcas: VISTO, ...mas,
});
const alLado = (mapa, { tileX, tileY }) => [[0, 1], [1, 0], [-1, 0], [0, -1]]
  .map(([x, y]) => ({ tileX: tileX + x, tileY: tileY + y }))
  .find((c) => !esSolidoEn(MAPAS[mapa], c.tileX, c.tileY, true));
// En el pueblo salen andando; el primero que se ve está dentro del Archivo.
const anomalia = cosasDe(en('recepcion')).find((c) => c.encuentro);
const despues = { fase: 'resuelta', desenlace: 'contencion', resueltos: ['recepcion', 'deposito', 'relojero'] };
/** La segunda zona, con Brumalta cerrada y lo que se lee al llegar ya leído. */
const otra = empezarZona({ ...partidaNueva(), ...despues, fase: 'cerrada', mapa: 'tren', posicion: { ...MAPAS.tren.entrada } }, 'clasificadora');
const SALAS = ['recepcion', 'cintas', 'deposito'].map((n) => `sector-${n}`);
const LEIDO = ['parada', 'megafonia', 'informe', 'torno', 'llave', 'reja', 'llamada', ...SALAS, 'laberinto-1'];
const enPuesto = (mapa, mas = {}) => ({
  ...otra, fase: 'archivo', mapa, posicion: { ...MAPAS[mapa].entrada }, marcas: LEIDO, resueltos: ['maleta-ajena', 'escaleras'], ...mas,
});
const jefeZona = cosasDe(enPuesto('clasificadora')).find((c) => c.id === 'jefe-zona');

const enMapa = (mapa, fase) => ({ escena: 'mapa', mapa, fase });
const TITULO = { escena: 'arranque' };
/** Cada sitio: la partida con la que se entra, dónde hay que acabar y cuántas veces se pulsa E dentro. */
const SITIOS = {
  titulo: { partida: null, es: TITULO },
  // La apertura no para quieta: se mira parada en tres segundos suyos.
  consulta: { partida: null, pulsa: 1, segundo: 2.6, es: { escena: 'intro' } },
  familia: { partida: null, pulsa: 1, segundo: 46.5, es: { escena: 'intro' } },
  plaza: { partida: null, pulsa: 1, segundo: 86, es: { escena: 'intro' } },
  tren: { partida: partidaNueva(), es: enMapa('tren', 'llegada') },
  brumalta: { partida: en('brumalta'), es: enMapa('brumalta', 'archivo') },
  recepcion: { partida: en('recepcion'), es: enMapa('recepcion', 'archivo') },
  deposito: { partida: en('deposito'), es: enMapa('deposito', 'archivo') },
  antesala: { partida: en('antesala'), es: enMapa('antesala', 'archivo') },
  combate: { partida: en('recepcion', { posicion: alLado('recepcion', anomalia) }), pulsa: 1, es: { escena: 'combate', encuentro: 'recepcion', fase: 'archivo' } },
  regreso: { partida: en('brumalta', { ...despues, marcas: [...VISTO, 'despues'] }), otraVez: 'brumalta', es: enMapa('brumalta', 'resuelta') },
  vagon: { partida: { ...otra, marcas: ['parada', 'megafonia'] }, es: enMapa('vagon', 'llegada') },
  puesto: { partida: enPuesto('puesto', { fase: 'investigacion' }), es: enMapa('puesto', 'investigacion') },
  campamento: {
    partida: enPuesto('campamento', { fase: 'investigacion', marcas: [...LEIDO, 'llegada-campamento'] }), es: enMapa('campamento', 'investigacion'),
  },
  muelles: { partida: enPuesto('muelles', { fase: 'investigacion' }), es: enMapa('muelles', 'investigacion') },
  // Parada, que en marcha no para quieta: con las tres maletas por mirar.
  cinta: {
    partida: enPuesto('cinta', { fase: 'investigacion', marcas: [...LEIDO, 'retirada', 'cinta-parada'] }), es: enMapa('cinta', 'investigacion'),
  },
  maletas: { partida: enPuesto('maletas', { fase: 'investigacion' }), es: enMapa('maletas', 'investigacion') },
  ...Object.fromEntries(SALAS.map((id) => [id, { partida: enPuesto(id), es: enMapa(id, 'archivo') }])),
  laberinto: { partida: enPuesto('laberinto-1'), es: enMapa('laberinto-1', 'archivo') },
  maquina: { partida: enPuesto('clasificadora'), es: enMapa('clasificadora', 'archivo') },
  jefe: {
    partida: enPuesto('clasificadora', { posicion: alLado('clasificadora', jefeZona) }), pulsa: 6,
    es: { escena: 'combate', encuentro: 'burocratico-maximo', fase: 'archivo' },
  },
};
/** El depósito haciéndose pasar por la recepción: se verá igual con los dos motores, y tiene que rechazarse. */
const EQUIVOCADA = { partida: en('deposito'), es: enMapa('recepcion', 'archivo'), paciencia: 4000 };

const COLUMNAS = 32;
const FILAS = 18;
/** Menos que esto entre lo claro y lo oscuro, y no se distingue el sitio. */
const CONTRASTE_MINIMO = 10;
const PARECIDO_MINIMO = 0.9;
const DIFERENCIA_MAXIMA = 14;
/** Menos que esto entre dos sitios, y es el mismo dos veces. */
const DISTINTOS = 2;
/** Más que esto entre dos miradas seguidas, y todavía está cambiando. */
const QUIETO = 1.5;
const PACIENCIA = 12000;

const media = (n) => n.reduce((a, b) => a + b, 0) / n.length;
const contraste = (n) => Math.sqrt(media(n.map((v) => (v - media(n)) ** 2)));
const parecido = (a, b) => {
  const [ma, mb] = [media(a), media(b)];
  return media(a.map((v, i) => (v - ma) * (b[i] - mb))) / (contraste(a) * contraste(b) || 1);
};

const diferencia = (a, b) => media(a.map((v, i) => Math.abs(v - b[i])));

/** La luz de cada zona de lo que se ve ahora. */
async function mirar(pagina) {
  const imagen = await pagina.screenshot();
  const luz = await pagina.evaluate(async ([datos, columnas, filas]) => {
    const mapa = await createImageBitmap(await (await fetch(`data:image/png;base64,${datos}`)).blob());
    const lienzo = new OffscreenCanvas(columnas, filas).getContext('2d');
    lienzo.imageSmoothingQuality = 'high';
    lienzo.drawImage(mapa, 0, 0, columnas, filas);
    const { data } = lienzo.getImageData(0, 0, columnas, filas);
    return Array.from({ length: columnas * filas }, (_, i) => data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11);
  }, [imagen.toString('base64'), COLUMNAS, FILAS]);
  return { imagen, luz };
}

/**
 * Espera a estar en el sitio y a que haya algo que ver, quieto y que no sea lo
 * de antes: cargar tarda lo que tarda. Si se acaba la paciencia, `falta` dice qué.
 */
async function asentado(pagina, esperada, antes, paciencia = PACIENCIA) {
  const fin = Date.now() + paciencia;
  let vista = await mirar(pagina);
  let falta = '';
  do {
    await pagina.waitForTimeout(250);
    const otraVista = await mirar(pagina);
    const donde = await identidad(pagina);
    const quieta = diferencia(vista.luz, otraVista.luz) <= QUIETO;
    vista = otraVista;
    falta = !es(donde, esperada) ? `se esperaba ${comoTexto(esperada)} y es ${comoTexto(donde)}`
      : !quieta ? 'no se está quieto'
        : contraste(vista.luz) < CONTRASTE_MINIMO ? 'no se distingue nada'
          : antes && diferencia(antes.luz, vista.luz) < DISTINTOS ? 'sigue viéndose lo de antes' : '';
  } while (falta && Date.now() < fin);
  return { ...vista, falta };
}

/** La apertura, cuando haya cargado, parada en un segundo suyo. */
async function parar(pagina, segundo) {
  await pagina.waitForFunction(() => window.juegoDePrueba.scene.getScene('intro').lista, null, { timeout: PACIENCIA });
  await pagina.evaluate((t) => {
    const intro = window.juegoDePrueba.scene.getScene('intro');
    intro.sys.sceneUpdate = () => {};  // La que Phaser llama: se quedó con ella al crear la escena.
    intro.segundos = t;
    intro.pintar();
  }, segundo);
}

/** Entra en un sitio y espera a que lo sea. */
async function visitar(navegador, url, { partida, pulsa = 0, segundo, es: esperada, paciencia }) {
  const pagina = await abrir(navegador, url, partida, { viewport: { width: 960, height: 540 } });
  let vista = await asentado(pagina, TITULO);
  for (let i = partida ? -1 : 0; i < pulsa && !vista.falta; i++) {
    await pagina.keyboard.press('e', { delay: 60 });
    if (segundo !== undefined) await parar(pagina, segundo);
    // Entre frase y frase basta con esperar; al final se mira a dónde se ha llegado.
    if (i > -1 && i < pulsa - 1) await pagina.waitForTimeout(450);
    else vista = await asentado(pagina, i < pulsa - 1 ? {} : esperada, vista, paciencia);
  }
  // Un lienzo solo da el contexto con el que nació: es lo que Phaser usa de verdad.
  const motor = await pagina.evaluate(() => (document.querySelector('canvas').getContext('2d') ? 'Canvas 2D' : 'WebGL'));
  await pagina.close();
  return { ...vista, motor };
}

/** Recorre los sitios con un navegador y devuelve lo que se ve en cada uno. */
async function recorrer(chromium, url, sinWebgl) {
  const navegador = await chromium.launch({ args: sinWebgl ? ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] : [] });
  const vistas = {};
  for (const [sitio, datos] of [...Object.entries(SITIOS), ['equivocada', EQUIVOCADA]]) {
    vistas[sitio] = await visitar(navegador, url, datos);
    if (!capturas) continue;
    mkdirSync(capturas, { recursive: true });
    writeFileSync(resolve(capturas, `${sinWebgl ? 'canvas' : 'webgl'}-${sitio}.png`), vistas[sitio].imagen);
  }
  await navegador.close();
  return vistas;
}

const chromium = chromiumDePlaywright();
const { url, cerrar } = await servir(dist);
const [con, sin] = await Promise.all([recorrer(chromium, url, false), recorrer(chromium, url, true)]);
cerrar();

let fallos = 0;
const exige = (bien, que) => { if (!bien) { fallos++; console.log(`  FALLA: ${que}`); } };
console.log(`Con WebGL, Phaser usa ${con.titulo.motor}; sin él, ${sin.titulo.motor}.`);
exige(con.titulo.motor === 'WebGL', 'aquí Chromium no da WebGL y no hay con qué comparar');
exige(sin.titulo.motor === 'Canvas 2D', 'WebGL no se ha apagado');
const iguales = (a, b) => parecido(a, b) >= PARECIDO_MINIMO && diferencia(a, b) <= DIFERENCIA_MAXIMA;
for (const sitio of Object.keys(SITIOS)) {
  const [a, b] = [con[sitio].luz, sin[sitio].luz];
  const cuanta = diferencia(a, b);
  console.log(`${sitio.padEnd(10)} contraste ${contraste(a).toFixed(0)} y ${contraste(b).toFixed(0)}, parecido ${parecido(a, b).toFixed(3)}, diferencia ${cuanta.toFixed(1)}`);
  exige(Math.min(contraste(a), contraste(b)) >= CONTRASTE_MINIMO, `${sitio}: no se distingue nada`);
  exige(iguales(a, b), `${sitio}: no se ve lo mismo en los dos`);
  for (const [motor, { falta }] of [['WebGL', con[sitio]], ['Canvas 2D', sin[sitio]]]) exige(!falta, `${sitio}, en ${motor}: ${falta}`);
}
const [malaCon, malaSin] = [con.equivocada, sin.equivocada];
console.log(`La sala equivocada: ${iguales(malaCon.luz, malaSin.luz) ? 'igual en los dos motores' : 'distinta'}; ${malaCon.falta || 'dada por buena'}.`);
exige(iguales(malaCon.luz, malaSin.luz) && [malaCon, malaSin].every((v) => v.falta.startsWith('se esperaba')), 'una sala por otra se ha dado por buena');
const sitios = Object.keys(SITIOS);
for (const [i, uno] of sitios.entries()) {
  for (const otro of sitios.slice(i + 1).filter((x) => SITIOS[x].otraVez !== uno)) exige(diferencia(con[uno].luz, con[otro].luz) >= DISTINTOS, `${uno} y ${otro}: son la misma imagen`);
}
console.log(fallos ? `${fallos} fallos` : 'Se ve lo mismo en los dos.');
process.exit(fallos ? 1 : 0);
