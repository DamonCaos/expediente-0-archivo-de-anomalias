/**
 * Regresión visual: ¿se ve lo mismo con WebGL y sin él? npm run visual
 *
 * Abre lo compilado en Chromium dos veces, una con WebGL y otra con él
 * apagado, y recorre los sitios del juego con partidas preparadas. No guarda
 * imágenes de referencia: compara un renderizador con el otro, por zonas, y
 * exige que se distingan cosas. Así un cambio de arte no la rompe, y un velo
 * que lo tapa todo, sí (pasó en Canvas 2D hasta el 2026-12-31).
 *
 *   --dist carpeta       otra compilación (por defecto, dist)
 *   --capturas carpeta   deja las imágenes ahí
 *
 * Necesita Playwright con su Chromium; no es dependencia del proyecto.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { MAPAS, esSolidoEn } from '../src/datos/mapas';
import { cosasDe } from '../src/historia/cosas';
import { CLAVE_GUARDADO, serializarPartida } from '../src/progreso/guardado';
import { partidaNueva } from '../src/progreso/progreso';

const opcion = (nombre) => {
  const i = process.argv.indexOf(`--${nombre}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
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

/** Cada sitio: la partida con la que se entra y cuántas veces se pulsa E dentro. */
const SITIOS = {
  titulo: { partida: null },
  tren: { partida: partidaNueva() },
  brumalta: { partida: en('brumalta') },
  recepcion: { partida: en('recepcion') },
  deposito: { partida: en('deposito') },
  antesala: { partida: en('antesala') },
  combate: { partida: en('recepcion', { posicion: alLado('recepcion', anomalia) }), pulsa: 1 },
  regreso: { partida: en('brumalta', { ...despues, marcas: [...VISTO, 'despues'] }) },
};

const COLUMNAS = 32;
const FILAS = 18;
/** Menos que esto entre lo claro y lo oscuro, y no se distingue el sitio. */
const CONTRASTE_MINIMO = 10;
const PARECIDO_MINIMO = 0.9;
const DIFERENCIA_MAXIMA = 14;

const media = (n) => n.reduce((a, b) => a + b, 0) / n.length;
const contraste = (n) => Math.sqrt(media(n.map((v) => (v - media(n)) ** 2)));
const parecido = (a, b) => {
  const [ma, mb] = [media(a), media(b)];
  return media(a.map((v, i) => (v - ma) * (b[i] - mb))) / (contraste(a) * contraste(b) || 1);
};

/** Playwright, esté instalado en el proyecto o en la máquina. */
function chromiumDePlaywright() {
  try {
    return createRequire(import.meta.url)('playwright').chromium;
  } catch {
    console.error('Falta Playwright: npm i --no-save playwright && npx playwright install chromium');
    process.exit(2);
  }
}

/** Recorre los sitios con un navegador y devuelve la luz de cada zona de cada uno. */
async function recorrer(chromium, url, sinWebgl) {
  const navegador = await chromium.launch({ args: sinWebgl ? ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] : [] });
  const luces = {};
  let motor = '';
  for (const [sitio, { partida, pulsa = 0 }] of Object.entries(SITIOS)) {
    const pagina = await navegador.newPage({ viewport: { width: 960, height: 540 } });
    if (partida) {
      await pagina.addInitScript(([clave, texto]) => localStorage.setItem(clave, texto), [CLAVE_GUARDADO, serializarPartida(partida)]);
    }
    await pagina.goto(url);
    await pagina.waitForSelector('canvas');
    await pagina.waitForTimeout(500);
    for (let i = partida ? -1 : 0; i < pulsa; i++) {
      await pagina.keyboard.press('e', { delay: 60 });
      await pagina.waitForTimeout(900);
    }
    // Un lienzo solo da el contexto con el que nació: es lo que Phaser usa de verdad.
    motor = await pagina.evaluate(() => (document.querySelector('canvas').getContext('2d') ? 'Canvas 2D' : 'WebGL'));
    const imagen = await pagina.screenshot();
    if (capturas) {
      mkdirSync(capturas, { recursive: true });
      writeFileSync(resolve(capturas, `${sinWebgl ? 'canvas' : 'webgl'}-${sitio}.png`), imagen);
    }
    luces[sitio] = await pagina.evaluate(async ([datos, columnas, filas]) => {
      const mapa = await createImageBitmap(await (await fetch(`data:image/png;base64,${datos}`)).blob());
      const lienzo = new OffscreenCanvas(columnas, filas).getContext('2d');
      lienzo.imageSmoothingQuality = 'high';
      lienzo.drawImage(mapa, 0, 0, columnas, filas);
      const { data } = lienzo.getImageData(0, 0, columnas, filas);
      return Array.from({ length: columnas * filas }, (_, i) => data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11);
    }, [imagen.toString('base64'), COLUMNAS, FILAS]);
    await pagina.close();
  }
  await navegador.close();
  return { motor, luces };
}

const chromium = chromiumDePlaywright();
const servidor = await preview({ base: './', build: { outDir: dist }, preview: { port: 0, open: false }, logLevel: 'error' });
const { port } = servidor.httpServer.address();
const url = `http://localhost:${port}/`;
const [con, sin] = await Promise.all([recorrer(chromium, url, false), recorrer(chromium, url, true)]);
servidor.httpServer.close();

let fallos = 0;
const exige = (bien, que) => { if (!bien) { fallos++; console.log(`  FALLA: ${que}`); } };
console.log(`Con WebGL, Phaser usa ${con.motor}; sin él, ${sin.motor}.`);
exige(con.motor === 'WebGL', 'aquí Chromium no da WebGL y no hay con qué comparar');
exige(sin.motor === 'Canvas 2D', 'WebGL no se ha apagado');
for (const sitio of Object.keys(SITIOS)) {
  const [a, b] = [con.luces[sitio], sin.luces[sitio]];
  const diferencia = media(a.map((v, i) => Math.abs(v - b[i])));
  console.log(`${sitio.padEnd(10)} contraste ${contraste(a).toFixed(0)} y ${contraste(b).toFixed(0)}, parecido ${parecido(a, b).toFixed(3)}, diferencia ${diferencia.toFixed(1)}`);
  exige(Math.min(contraste(a), contraste(b)) >= CONTRASTE_MINIMO, `${sitio}: no se distingue nada`);
  exige(parecido(a, b) >= PARECIDO_MINIMO && diferencia <= DIFERENCIA_MAXIMA, `${sitio}: no se ve lo mismo en los dos`);
}
console.log(fallos ? `${fallos} fallos` : 'Se ve lo mismo en los dos.');
process.exit(fallos ? 1 : 0);
