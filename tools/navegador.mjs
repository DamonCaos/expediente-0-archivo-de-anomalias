/**
 * Abrir lo compilado en un Chromium y saber dónde se está. El juego no publica
 * nada para esto: se coge desde fuera, cuando Phaser apunta en su partida que
 * aún no ha arrancado. Si un Phaser nuevo dejara de hacerlo, no se encontraría
 * el juego y las pruebas fallarían, que es lo que tienen que hacer.
 */
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { CLAVE_GUARDADO, serializarPartida } from '../src/progreso/guardado';

export const opcion = (nombre) => {
  const i = process.argv.indexOf(`--${nombre}`);
  return i < 0 ? undefined : process.argv[i + 1];
};

/** Playwright, esté instalado en el proyecto o en la máquina. */
export function chromiumDePlaywright() {
  try {
    return createRequire(import.meta.url)('playwright').chromium;
  } catch {
    console.error('Falta Playwright: npm i --no-save playwright && npx playwright install chromium');
    process.exit(2);
  }
}

export async function servir(dist) {
  const servidor = await preview({ base: './', build: { outDir: dist }, preview: { port: 0, open: false }, logLevel: 'error' });
  return { url: `http://localhost:${servidor.httpServer.address().port}/`, cerrar: () => servidor.httpServer.close() };
}

/** Se ejecuta en la página antes que el juego. */
function coger([clave, texto]) {
  if (texto) localStorage.setItem(clave, texto);
  Object.defineProperty(Object.prototype, 'isBooted', {
    configurable: true,
    set(valor) {
      Object.defineProperty(this, 'isBooted', { value: valor, writable: true, enumerable: true, configurable: true });
      if (!('domContainer' in this)) return;
      delete Object.prototype.isBooted;
      Object.defineProperty(window, 'juegoDePrueba', { value: this });
    },
  });
}

/** Una página con esa partida guardada, o sin ninguna. */
export async function abrir(navegador, url, partida, pantalla) {
  const pagina = await navegador.newPage(pantalla);
  await pagina.addInitScript(coger, [CLAVE_GUARDADO, partida ? serializarPartida(partida) : null]);
  await pagina.goto(url);
  await pagina.waitForSelector('canvas');
  return pagina;
}

/** Dónde se está: la escena y, según cuál, el mapa o el encuentro, con la fase del caso. */
export const identidad = (pagina) => pagina.evaluate(() => {
  const escena = window.juegoDePrueba?.scene.getScenes(true).at(-1);
  if (!escena) return { escena: null };
  return { escena: escena.scene.key, mapa: escena.mapa?.id, encuentro: escena.encuentro?.id, fase: escena.partida?.fase };
});

/** ¿Es ese sitio? Solo mira lo que se pide. */
export const es = (real, esperada) => Object.entries(esperada).every(([que, cual]) => real[que] === cual);
export const comoTexto = (donde) => Object.values(donde).filter(Boolean).join(' · ') || 'ningún sitio';
