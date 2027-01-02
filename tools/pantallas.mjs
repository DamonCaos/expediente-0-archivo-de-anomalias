/**
 * Lo que tiene que leerse en un móvil, de pie y tumbado: npm run pantallas
 *
 * Abre lo compilado en Chromium con pantalla táctil de 390 × 844 y de
 * 844 × 390, llega a cada momento tocando y comprueba el texto que Phaser ha
 * pintado: la orden más larga de la megafonía con la etiqueta puesta, lo que
 * promete «Parar el reloj» según quién lo pida, y el precio del permiso
 * premium, lo que queda en el cajón de quien se eliminó y el traslado de la
 * maleta por la cinta, con los golpes a la vista, y lo que se hace en las tres
 * salas del laberinto, y lo que se firma por la familia y dónde queda cada
 * cual. También, que la apertura se salta desde el primer fotograma y
 * acaba en la conversación del tren. Deja una captura de cada cosa. Es un navegador que imita un móvil: no
 * sustituye a probarlo en uno.
 *
 *   --dist carpeta       otra compilación (por defecto, dist)
 *   --capturas carpeta   dónde dejar las imágenes (por defecto, capturas)
 *   --solo texto         solo lo que lleve eso en el nombre
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { MAPAS, esSolidoEn } from '../src/datos/mapas';
import { CONVERSACION_TREN } from '../src/datos/guion';
import { cosasDe, sePisa } from '../src/historia/cosas';
import { CLAVE_GUARDADO } from '../src/progreso/guardado';
import { empezarZona, partidaNueva } from '../src/progreso/progreso';
import { abrir, chromiumDePlaywright, comoTexto, es, identidad, opcion, servir } from './navegador.mjs';

const dist = resolve(opcion('dist') ?? 'dist');
const capturas = resolve(opcion('capturas') ?? 'capturas');
const PANTALLAS = { vertical: { width: 390, height: 844 }, apaisado: { width: 844, height: 390 } };
const PACIENCIA = 8000;

const cerrada = {
  ...partidaNueva(7), fase: 'cerrada', mapa: 'tren', posicion: { ...MAPAS.tren.entrada }, desenlace: 'contencion', dinero: 165,
  resueltos: ['recepcion', 'deposito', 'relojero'], expedientes: { relojero: 1, 'burocratico-maximo': 1 },
  claves: ['clave-nunca-repitas', 'clave-no-contestes'], avisos: ['invocado'],
};
const vagon = { ...empezarZona(cerrada, 'clasificadora'), marcas: ['parada'] };
/** Junto a quien guarda la palanca de la cinta: el primer sitio donde llama la megafonía. */
const palanca = (() => {
  const p = {
    ...vagon, fase: 'investigacion', mapa: 'cinta', resueltos: ['maleta-ajena'], pistas: ['reclamar', 'tazas'],
    marcas: ['parada', 'megafonia', 'informe', 'torno', 'llave', 'retirada', 'albaranes', 'porton', 'bajada', 'llegada-cinta'],
  };
  const { tileX, tileY } = cosasDe(p).find((c) => c.id === 'escaleras' && c.encuentro);
  const posicion = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([x, y]) => ({ tileX: tileX + x, tileY: tileY + y }))
    .find((c) => !esSolidoEn(MAPAS.cinta, c.tileX, c.tileY, true));
  return { ...p, posicion };
})();

const PRECIO = [
  '38 148 264 294 719 471 947 294 666 281 937 253 726 382',
  '462 648 264 628 476 615 552 939 293 626 392 836 263 monedas.',
];

let fallos = 0;
let pruebas = 0;
/** Las dos posturas van a la vez: cada fallo se apunta en la suya. */
const caso = new AsyncLocalStorage();
const exige = (bien, que) => { pruebas++; if (!bien) { fallos++; caso.getStore().mal = true; console.log(`  FALLA: ${que}`); } };
const igual = (real, esperado, que) => exige(JSON.stringify(real) === JSON.stringify(esperado), `${que}: se esperaba ${JSON.stringify(esperado)} y es ${JSON.stringify(real)}`);

/** Un móvil con el juego abierto. */
async function movil(navegador, url, partida, postura, antes = async () => {}) {
  const viewport = PANTALLAS[postura];
  const pagina = await abrir(navegador, url, partida, { viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const errores = [];
  pagina.on('pageerror', (e) => errores.push(e.message));
  const m = {
    pagina,
    /** Ejecuta algo sobre la escena que se ve. */
    en: (hacer, dato) => pagina.evaluate(([texto, d]) => (0, eval)(`(${texto})`)(window.juegoDePrueba.scene.getScenes(true).at(-1), d), [String(hacer), dato]),
    hasta: async (hacer, que, dato) => {
      const fin = Date.now() + PACIENCIA;
      for (;;) {
        // Ya en la página se reduce a sí o no: una función, por ejemplo, no sabe volver de allí.
        if (await m.en(`(s, d) => Boolean((${hacer})(s, d))`, dato)) return;
        if (Date.now() > fin) throw new Error(`${postura}: no llega ${que}; se está en ${comoTexto(await identidad(pagina))}`);
        await pagina.waitForTimeout(30);
      }
    },
    sitio: async (esperada) => {
      const fin = Date.now() + PACIENCIA;
      while (!es(await identidad(pagina), esperada)) {
        if (Date.now() > fin) throw new Error(`${postura}: se esperaba ${comoTexto(esperada)} y es ${comoTexto(await identidad(pagina))}`);
        await pagina.waitForTimeout(50);
      }
    },
    /** Un toque en un punto del juego; sin él, en medio de la pantalla. */
    toca: async (punto) => {
      const centro = { x: (await pagina.viewportSize()).width / 2, y: (await pagina.viewportSize()).height / 2 };
      const { x, y } = punto ? await m.en((s, p) => {
        const caja = s.game.canvas.getBoundingClientRect();
        const camara = s.camaraInterfaz ?? s.interfaz ?? s.cameras.main;
        const z = caja.width / s.scale.width;
        return { x: caja.x + (p.x - camara.scrollX) * z, y: caja.y + (p.y - camara.scrollY) * z };
      }, punto) : centro;
      await pagina.touchscreen.tap(x, y);
    },
    foto: (nombre) => pagina.screenshot({ path: resolve(capturas, `${postura}-${nombre}.png`) }),
    cerrar: async () => { igual(errores, [], `${postura}: errores en la consola`); await pagina.close(); },
  };
  await m.sitio({ escena: 'arranque' });
  const seguir = pagina.locator('#girar-seguir');
  if (await seguir.isVisible()) await seguir.tap();
  await pagina.waitForTimeout(200);
  await antes(pagina);
  await pagina.keyboard.press('e', { delay: 60 });
  return m;
}

// ---------- La apertura ----------

/** Un instante de cada escena y, de las que se mueven, el del contacto, para las capturas. */
const ESCENAS = {
  consulta: 2.6, gato: 7, 'gato-salta': 8.79, calcetin: 10.35, mirador: 14.5, destello: 15.2, parpado: 16.8, empresa: 24, lema: 27,
  tarjeta: 30.1, vitrina: 31, saludo: 34.2, manga: 35.7, 'manga-cae': 35.9, reloj: 39.8, empleo: 41, retrato: 43.6, ciudadanos: 45, anomalia: 46.8,
  clausula: 50, 'la-baja': 53.36, 'suelta-la-cinta': 54.7, 'corta-la-cinta': 56.45, 'la-mano': 57.9, rebobina: 59.61, exagentes: 62, comida: 69,
  gracias: 73.5, boton: 74.4, billete: 77.5, 'se-lleva-el-billete': 78.95, portada: 81, manana: 86, 'otra-vez-manana': 86 + 1 / 0.9, titulo: 89,
};
const TREN = { escena: 'mapa', mapa: 'tren', fase: 'llegada' };

/** Con una partida guardada, otra nueva: se pide y se confirma. */
async function empezarOtra(pagina) {
  await pagina.waitForTimeout(200);
  for (const tecla of ['ArrowDown', 'e', 'ArrowUp', 'e']) { await pagina.keyboard.press(tecla, { delay: 60 }); await pagina.waitForTimeout(120); }
}
/** Deja la apertura parada en un segundo, ya pintado. */
const parar = (m, segundo) => m.en((s, t) => new Promise((listo) => {
  s.sys.sceneUpdate = () => {};  // La que Phaser llama: se quedó con ella al crear la escena.
  s.segundos = t;
  s.pintar();
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(listo)));
}), segundo);
const seguir = (m) => m.en((s) => { s.sys.sceneUpdate = s.update; });
/** Cuántas veces se entra en el tren de aquí en adelante. */
const contarEntradas = (m) => m.en((s) => {
  window.entradas = 0;
  if (!window.cuenta) s.scene.get('mapa').events.on('start', window.cuenta = () => { window.entradas += 1; });
});
const botonSaltar = (m) => m.en((s) => ({ x: s.saltar.fondo.x, y: s.saltar.fondo.y }));

/** La conversación de siempre, desde el principio y letra por letra. */
async function conversacionDelTren(m, que) {
  await m.sitio(TREN);
  await m.hasta((s) => s.dialogo, 'la conversación del tren');
  for (const [i, { texto }] of CONVERSACION_TREN.entries()) {
    const real = await m.en(leido);
    igual(real.replace(/\s+/g, ' '), texto.replace(/\s+/g, ' '), `${que}: la frase ${i + 1} del tren`);
    await m.toca();
    await m.hasta((s, antes) => s.textoDialogo.text !== antes || !s.dialogo, 'la frase siguiente', real);
  }
}

async function apertura(navegador, url, postura) {
  const quieta = (m) => m.en((s) => ({ lista: s.lista, segundos: s.segundos, x: s.saltar.fondo.x, y: s.saltar.fondo.y }));
  // Sin que haya llegado ni una imagen, «Saltar» ya está y funciona, aunque el dedo dé dos toques.
  let soltar;
  const espera = new Promise((listo) => { soltar = listo; });
  const m = await movil(navegador, url, null, postura, async (pagina) => {
    await pagina.route('**/assets/intro/*.png', async (ruta) => { await espera; await ruta.continue().catch(() => {}); });
  });
  await m.sitio({ escena: 'intro' });
  const boton = await quieta(m);
  igual([boton.lista, boton.segundos], [false, 0], `${postura}: aún cargando`);
  await m.foto('intro-cargando');
  await m.toca(boton);
  await m.toca();
  soltar();
  await conversacionDelTren(m, `${postura}, saltándola`);
  await m.cerrar();

  // Entera: cada escena y, al final, sola, el mismo tren.
  const e = await movil(navegador, url, null, postura);
  await e.sitio({ escena: 'intro' });
  await e.hasta((s) => s.segundos > 0.2, 'que empiece');
  for (const [nombre, segundo] of Object.entries(ESCENAS)) {
    await parar(e, segundo);
    await e.foto(`intro-${nombre}`);
  }
  await e.toca();
  igual((await identidad(e.pagina)).escena, 'intro', `${postura}: un toque fuera de «Saltar» no la quita`);
  await contarEntradas(e);
  await seguir(e);
  await conversacionDelTren(e, `${postura}, vista entera`);
  igual(await e.pagina.evaluate(() => window.entradas), 1, `${postura}: entradas en el tren al acabar sola`);

  // Con partida, continuar no la repite; empezar otra, sí.
  await e.pagina.reload();
  await e.sitio({ escena: 'arranque' });
  await e.en((s) => { s.scene.get('intro').events.once('start', () => { window.salioLaIntro = true; }); });
  await e.pagina.waitForTimeout(200);
  await e.pagina.keyboard.press('e', { delay: 60 });
  await e.sitio(TREN);
  igual(await e.pagina.evaluate(() => Boolean(window.salioLaIntro)), false, `${postura}: continuar enseña la apertura`);
  await e.pagina.reload();
  await e.sitio({ escena: 'arranque' });
  await empezarOtra(e.pagina);
  await e.sitio({ escena: 'intro' });
  await e.pagina.keyboard.press('Escape', { delay: 60 });
  await e.sitio(TREN);
  await e.cerrar();
}

/** El menú principal: seguir y empezar, nada más, y a dónde lleva «Continuar» según lo que haya guardado. */
async function titulo(navegador, url, postura) {
  const enZona2 = { ...vagon, fase: 'cerrada', desenlace: 'contencion' };
  for (const [que, partida, textos, destino] of [
    ['sin partida', null, ['Nueva partida'], { escena: 'intro' }],
    ['a medias', { ...partidaNueva(7), mapa: 'brumalta', fase: 'investigacion', posicion: { ...MAPAS.brumalta.entrada } }, ['Continuar', 'Nueva partida'], { escena: 'mapa', mapa: 'brumalta' }],
    ['con Brumalta cerrada', cerrada, ['Continuar', 'Nueva partida'], { escena: 'mapa', mapa: 'vagon', fase: 'llegada' }],
    ['con las dos zonas cerradas', enZona2, ['Continuar', 'Nueva partida'], { escena: 'expediente' }],
  ]) {
    let vistos;
    const m = await movil(navegador, url, partida, postura, async (pagina) => {
      vistos = await pagina.evaluate(() => window.juegoDePrueba.scene.getScenes(true).at(-1).botones.map((b) => b.texto.text));
      await pagina.screenshot({ path: resolve(capturas, `${postura}-titulo-${que.replaceAll(' ', '-')}.png`) });
    });
    igual(vistos, textos, `${postura}: los botones del título, ${que}`);
    await m.sitio(destino);
    await m.cerrar();
  }
}

/** Con el brazo del vigilante a medio caer y con el título a punto: se salta igual, y a la segunda vez también. */
async function aperturaAMedias(navegador, url, postura) {
  const m = await movil(navegador, url, null, postura);
  for (const [segundo, vez] of [[35.8, 'a mitad de toma'], [87.95, 'la segunda vez, cerca del título']]) {
    await m.sitio({ escena: 'intro' });
    await m.hasta((s) => s.segundos > 0.2, 'que empiece');
    await contarEntradas(m);
    await parar(m, segundo);
    await seguir(m);
    const boton = await botonSaltar(m);
    await m.toca(boton);
    await m.toca(boton);
    await conversacionDelTren(m, `${postura}, saltándola ${vez}`);
    igual(await m.pagina.evaluate(() => window.entradas), 1, `${postura}: entradas en el tren, saltándola ${vez}`);
    igual(await m.en((s) => s.textures.getTextureKeys().filter((k) => k.startsWith('intro-'))), [], `${postura}: imágenes que se quedan, saltándola ${vez}`);
    if (segundo > 80) break;
    // Otra partida sin cerrar el juego: lo que se descargó hay que volver a cargarlo.
    await m.en((s) => { s.scene.start('arranque'); });
    await m.sitio({ escena: 'arranque' });
    await empezarOtra(m.pagina);
  }
  await m.cerrar();

  // Si falta una hoja, no hay apertura a medias: el tren.
  const sin = await movil(navegador, url, null, postura, (pagina) => pagina.route('**/assets/intro/mano-anillo.png', (ruta) => ruta.fulfill({ status: 404 })));
  await conversacionDelTren(sin, `${postura}, sin una imagen`);
  await sin.cerrar();
}

// ---------- El permiso premium ----------

const leido = (s) => s.textoDialogo.text;
/** Hasta la página del precio, recién empezada a escribir. */
async function hastaElPrecio(m, foto) {
  await m.sitio({ escena: 'mapa', mapa: 'vagon', fase: 'llegada' });
  await m.hasta((s) => s.dialogo, 'la megafonía');
  for (let i = 0; i < 8; i++) {
    const texto = await m.en(leido);
    if (texto.includes('permiso premium')) {
      const lineas = await m.en((s) => s.textoDialogo.getWrappedText());
      exige(lineas.at(-1).trim().split(' ').length > 1, `«de…» solo en la última línea: ${JSON.stringify(lineas)}`);
      if (foto) await m.foto('oferta');
      await m.toca();
      await m.hasta((s) => s.cifras, 'el precio');
      return;
    }
    await m.toca();
    await m.hasta((s, antes) => s.textoDialogo.text !== antes, 'la frase siguiente', texto);
  }
  throw new Error('no se encuentra la oferta');
}
/** Las dos líneas, tal como Phaser las parte, y dentro de la caja. */
async function precioEntero(m, que) {
  const { lineas, cabe } = await m.en((s) => ({ lineas: s.textoDialogo.getWrappedText(), cabe: s.textoDialogo.width <= s.cajaObjetos[0].width - 24 }));
  igual(lineas.map((l) => l.trim()), PRECIO, que);
  exige(cabe, `${que}: se sale de la caja`);
}
const sigueEnPrecio = async (m, que) => igual(await m.en(leido), PRECIO.join('\n'), que);
const remate = (m) => m.hasta((s) => s.textoDialogo.text === 'IVA no incluido.', 'el remate');

async function precio(navegador, url, postura) {
  const otra = postura === 'vertical' ? 'apaisado' : 'vertical';
  // Solo, sin tocar nada: qué se lee y cuándo.
  const m = await movil(navegador, url, vagon, postura);
  await hastaElPrecio(m, true);
  const tiempos = await m.en((s) => new Promise((listo) => {
    const visto = [];
    s.events.on('postupdate', function mira() {
      const { rato } = s.cifras ?? { rato: Infinity };
      if (visto.at(-1)?.texto !== s.textoDialogo.text) visto.push({ rato, texto: s.textoDialogo.text });
      if (!s.textoDialogo.text.endsWith('monedas.')) return;
      s.events.off('postupdate', mira);
      listo(visto);
    });
  }));
  igual(tiempos[0].texto, '38', `${postura}: con qué empieza`);
  exige(tiempos[1].rato >= 500, `${postura}: el 38 se queda medio segundo, no ${tiempos[1].rato} ms`);
  exige(tiempos.at(-1).rato >= 2000 && tiempos.at(-1).rato < 2120, `${postura}: entero a los 2000 ms, no a los ${tiempos.at(-1).rato}`);
  exige(tiempos.every((t, i) => !i || t.texto.startsWith(tiempos[i - 1].texto)), `${postura}: las cifras se mueven de sitio`);
  // Un toque en el último momento iba a completarlo: no se lo salta. El siguiente, sí pasa.
  await m.toca();
  await m.pagina.waitForTimeout(120);
  await precioEntero(m, `${postura}: tras un toque al borde del final`);
  await m.foto('precio');
  await m.toca();
  await m.hasta((s, p) => s.textoDialogo.text !== p, 'la frase tras el precio', PRECIO.join('\n'));
  await m.toca();
  await remate(m);
  await m.foto('remate');
  await m.toca();
  await m.hasta((s) => !s.dialogo, 'el final de la megafonía');
  igual(await m.en((s) => s.partida.dinero), cerrada.dinero, `${postura}: el saldo`);
  await m.cerrar();

  // El primer toque completa, soltar el dedo no cuenta y hace falta otro para pasar.
  const t = await movil(navegador, url, vagon, postura);
  await hastaElPrecio(t);
  await t.pagina.waitForTimeout(500);
  const { width, height } = PANTALLAS[postura];
  const dedo = await t.pagina.context().newCDPSession(t.pagina);
  const toque = (type) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: width / 2, y: height / 2 }] });
  await toque('touchStart');
  await t.pagina.waitForTimeout(150);
  await precioEntero(t, `${postura}: con el dedo puesto`);
  await t.pagina.waitForTimeout(500);
  await toque('touchEnd');
  await t.pagina.waitForTimeout(150);
  await sigueEnPrecio(t, `${postura}: al soltar el dedo`);
  await t.toca();
  await t.hasta((s, p) => s.textoDialogo.text !== p, 'la frase tras el precio', PRECIO.join('\n'));
  await t.cerrar();

  // Mantener la tecla lo completa y no pasa de ahí. Antes, a medias, se gira el móvil: sigue por donde iba.
  const k = await movil(navegador, url, vagon, postura);
  await hastaElPrecio(k);
  await k.hasta((s) => s.cifras?.rato > 800, 'la mitad del precio');
  const antes = await k.en(leido);
  await k.pagina.setViewportSize(PANTALLAS[otra]);
  await k.pagina.waitForTimeout(120);
  const girado = await k.en((s) => ({ texto: s.textoDialogo.text, rato: s.cifras?.rato ?? Infinity }));
  exige(girado.texto.startsWith(antes) && girado.rato > 800, `${postura}: al girar, el precio vuelve a empezar`);
  for (let i = 0; i < 12; i++) { await k.pagina.keyboard.down('e'); await k.pagina.waitForTimeout(40); }
  await precioEntero(k, `de ${postura} a ${otra}, con la tecla mantenida`);
  await k.pagina.keyboard.up('e');
  await k.pagina.waitForTimeout(100);
  await sigueEnPrecio(k, `${postura}: al soltar la tecla`);
  await k.pagina.keyboard.press('e', { delay: 50 });
  await k.hasta((s, p) => s.textoDialogo.text !== p, 'la frase tras el precio', PRECIO.join('\n'));
  await k.cerrar();
}

// ---------- La megafonía en combate ----------

const franja = (m) => m.en((s) => [s.franja.quien.text, s.franja.que.text]);
const celdas = (m) => m.en((s) => s.celdasMenu.map((c, i) => ({ texto: c.texto.text, activa: s.items[i].activo, x: c.fondo.x, y: c.fondo.y })));
const celda = async (m, texto) => {
  const todas = await celdas(m);
  // Entero, aunque vaya en dos líneas.
  const esa = todas.find((c) => `${c.texto.replace(/^⚠ /, '').replaceAll('\n', ' ')} `.startsWith(`${texto} `));
  if (!esa) throw new Error(`no hay «${texto}» entre ${JSON.stringify(todas.map((c) => c.texto))}`);
  return esa;
};
const elegir = async (m, texto) => { await m.toca(await celda(m, texto)); await m.pagina.waitForTimeout(120); };
const leTocaA = (m, quien) => m.hasta((s, q) => s.items.length && !s.ocupado && s.menuContenedor.list[0]?.text.startsWith(`${q} ·`), `el turno de ${quien}`, quien);

/**
 * Ante quien guarda la palanca, con esa llamada hecha y ese grupo. Solo se
 * prepara la situación; la llamada tiene que ser legal, o el juego la cambia.
 */
async function pelea(navegador, url, postura, { llamada, etiquetados, invocacion = 0, fluxor = {} }) {
  const m = await movil(navegador, url, palanca, postura);
  await m.sitio({ escena: 'mapa', mapa: 'cinta', fase: 'investigacion' });
  await m.pagina.waitForTimeout(400);
  // Quien la guarda está ahí y se le ve: no es una palanca con alguien invisible delante.
  igual(await m.en((s) => s.aviso.text), '[E] Combatir: Burocrático fentanilo', `${postura}: ante la palanca`);
  exige(await m.en((s) => s.fichas.get('escaleras').objetos.some((o) => o.visible && o.texture?.key.includes('burocratico-fentanilo'))), `${postura}: en la palanca no se dibuja a nadie`);
  for (let i = 0; i < 6 && (await identidad(m.pagina)).escena === 'mapa'; i++) {
    await m.pagina.keyboard.press('e', { delay: 60 });
    await m.pagina.waitForTimeout(250);
  }
  await m.sitio({ escena: 'combate', encuentro: 'escaleras' });
  await m.hasta((s) => s.avanceMensaje, 'la presentación');
  await m.en((s, d) => {
    Object.assign(s.estado.grupo[0], d.fluxor);
    Object.assign(s.estado, { etiquetados: d.etiquetados, invocacion: d.invocacion, llamada: { ...d.llamada, objetivoId: s.estado.enemigos[0].id, ronda: s.estado.ronda } });
  }, { llamada, etiquetados, invocacion, fluxor });
  for (let i = 0; i < 20 && !(await m.en((s) => s.items.length && !s.ocupado)); i++) { await m.toca(); await m.pagina.waitForTimeout(330); }
  await leTocaA(m, 'Fluxor');
  await m.pagina.waitForTimeout(700);
  return m;
}
/** Deja que pase la ronda y dice qué ha ido poniendo la franja, con lo que pasaba de verdad. */
async function ronda(m) {
  await m.en((s) => {
    s.vistoEnPrueba = [];
    s.events.on('postupdate', () => {
      const foto = [s.franja?.quien.text, s.estado.congelada, s.estado.ronda, s.ocupado];
      if (JSON.stringify(s.vistoEnPrueba.at(-1)) !== JSON.stringify(foto)) s.vistoEnPrueba.push(foto);
    });
  });
  return async () => {
    for (let i = 0; i < 60 && !(await m.en((s) => s.estado.ronda > 1 && s.items.length && !s.ocupado)); i++) { await m.toca(); await m.pagina.waitForTimeout(200); }
    return m.en((s) => ({ visto: s.vistoEnPrueba.filter(([, , r, ocupado]) => r === 1 && ocupado), estado: s.estado }));
  };
}

const PARA_PRISTEL = { agente: 'pristel', tipo: 'atacar', clave: 'atacar' };
const QUE_PRISTEL = 'Atacar → Burocrático fentanilo';

async function ordenLarga(navegador, url, postura) {
  const m = await pelea(navegador, url, postura, { llamada: { agente: 'fluxor', tipo: 'magia', clave: 'sello' }, etiquetados: ['fluxor'] });
  const LARGA = ['Megafonía: Fluxor · ETIQUETA PUESTA', 'Sello del Archivo → Burocrático fentanilo'];
  const entera = async (cuando) => {
    igual(await franja(m), LARGA, `${postura}, ${cuando}: la orden larga`);
    exige(await m.en((s) => [s.franja.quien, s.franja.que].every((t) => t.x + t.width <= s.franja.fondo.x + s.franja.fondo.width)), `${postura}, ${cuando}: la franja se corta`);
    exige(await m.en((s) => (s.etiquetas.get('fluxor') ?? []).some((o) => o.text === 'ETI' && o.visible)), `${postura}, ${cuando}: no se ve la etiqueta`);
  };
  await entera('en el menú');
  await m.foto('orden-larga');
  await elegir(m, 'Objetos');
  await entera('con Objetos abierto');
  await m.foto('orden-larga-objetos');
  await elegir(m, '← Volver');
  await elegir(m, 'Magias');
  exige((await celda(m, 'Sello del Archivo')).texto.startsWith('⚠'), `${postura}: el Sello no avisa`);
  await elegir(m, 'Sello del Archivo');
  await entera('eligiendo blanco');
  exige((await celda(m, 'Burocrático fentanilo')).texto.startsWith('⚠'), `${postura}: el blanco pedido no avisa`);
  await m.foto('orden-larga-blanco');
  await m.cerrar();
}

async function invocadorDisponible(navegador, url, postura) {
  const m = await pelea(navegador, url, postura, { llamada: PARA_PRISTEL, etiquetados: ['pristel'], invocacion: 100 });
  await elegir(m, '★ INVOCAR');
  await elegir(m, 'El Relojero');
  await leTocaA(m, 'Pristel');
  igual(await franja(m), ['Megafonía congelada · Pristel', QUE_PRISTEL], `${postura}: la pausa pedida por quien puede`);
  exige(!(await celda(m, 'Atacar')).texto.startsWith('⚠'), `${postura}: avisa con el tiempo parado`);
  await m.foto('invocador-disponible');
  // Volver atrás lo deshace; y se vuelve a pedir.
  await m.pagina.keyboard.press('Escape', { delay: 50 });
  await leTocaA(m, 'Fluxor');
  igual(await franja(m), ['Megafonía: Pristel · ETIQUETA PUESTA', QUE_PRISTEL], `${postura}: al volver atrás`);
  await elegir(m, '★ INVOCAR');
  await elegir(m, 'El Relojero');
  await leTocaA(m, 'Pristel');
  const pasa = await ronda(m);
  await elegir(m, 'Atacar');
  await elegir(m, 'Burocrático fentanilo');
  await elegir(m, 'Defender');
  const { visto, estado } = await pasa();
  exige(visto.length > 0 && visto.every(([texto, congelada]) => texto.startsWith('Megafonía congelada') === congelada), `${postura}: la franja no dice lo que pasa: ${JSON.stringify(visto)}`);
  igual([estado.etiquetados, estado.rupturas, estado.llamada?.agente, estado.llamada?.clave], [['pristel'], 0, 'pristel', 'atacar'], `${postura}: la marca y la llamada tras la pausa`);
  await m.cerrar();
}

async function invocadorArchivado(navegador, url, postura) {
  const m = await pelea(navegador, url, postura, { llamada: PARA_PRISTEL, etiquetados: ['pristel'], invocacion: 100, fluxor: { estados: { archivado: 1 } } });
  const invocar = await celda(m, 'Invocar');
  igual([invocar.texto, invocar.activa], ['Invocar\npierde el turno', false], `${postura}: Fluxor archivado`);
  await m.foto('invocador-archivado');
  await elegir(m, 'Invocar');
  await leTocaA(m, 'Fluxor');
  await elegir(m, 'Defender');
  await leTocaA(m, 'Pristel');
  igual(await franja(m), ['Megafonía: Pristel · ETIQUETA PUESTA', QUE_PRISTEL], `${postura}: con Fluxor archivado`);
  exige((await celda(m, 'Atacar')).texto.startsWith('⚠'), `${postura}: con Fluxor archivado, Atacar no avisa`);
  exige((await celda(m, '★ INVOCAR')).activa, `${postura}: Pristel no puede invocar en su lugar`);
  await m.foto('invocador-archivado-aviso');
  await m.cerrar();
}

/** La tirada se decide desde fuera: `azar` bajo, la locura le roba el turno; alto, no. */
async function invocadorEnLocura(navegador, url, postura, azar, sale) {
  const m = await pelea(navegador, url, postura, { llamada: PARA_PRISTEL, etiquetados: ['pristel'], invocacion: 100, fluxor: { locura: true, cordura: 0 } });
  igual((await celda(m, '★ INVOCAR')).texto, '★ INVOCAR\npuede fallar: LOCURA', `${postura}: la invocación incierta`);
  await elegir(m, '★ INVOCAR');
  await elegir(m, 'El Relojero');
  await leTocaA(m, 'Pristel');
  igual(await franja(m), ['¿Congelada? · Pristel · ETIQUETA PUESTA', QUE_PRISTEL], `${postura}: la pausa incierta`);
  exige((await celda(m, 'Atacar')).texto.startsWith('⚠'), `${postura}: con la pausa incierta, Atacar no avisa`);
  if (sale) await m.foto('invocador-en-locura');
  const pasa = await ronda(m);
  await elegir(m, 'Defender');
  await leTocaA(m, 'Crawly');
  // Solo hasta que se resuelva esa orden, la primera: Phaser también saca de ahí sus identificadores.
  await m.en((s, valor) => {
    const [deVerdad, { estado }] = [Math.random, s];
    Math.random = () => valor;
    Object.defineProperty(s, 'estado', {
      configurable: true, get: () => estado,
      set(nuevo) { Math.random = deVerdad; Object.defineProperty(s, 'estado', { value: nuevo, writable: true, configurable: true }); },
    });
  }, azar);
  await elegir(m, 'Defender');
  const { visto, estado } = await pasa();
  exige(visto.length > 0 && visto.every(([texto, congelada]) => texto.startsWith('Megafonía congelada') === congelada && !texto.startsWith('¿')), `${postura}: la franja no dice lo que pasa: ${JSON.stringify(visto)}`);
  igual([estado.invocada, visto.some(([, congelada]) => congelada)], sale ? ['parar-el-reloj', true] : [null, false], `${postura}: con la locura, tirada de ${azar}`);
  if (sale) igual(estado.etiquetados, ['pristel'], `${postura}: la marca, tras acudir`);
  await m.cerrar();
}

// ---------- El cajón de quien ya no está ----------

async function cajones(navegador, url, postura) {
  const salida = {
    ...vagon, fase: 'salida', desenlace: 'eliminacion', posicion: { tileX: 22, tileY: 4 }, expedientes: { relojero: 1 },
    marcas: ['parada', 'megafonia', 'cajon', 'lista', 'paso', 'despues'], resueltos: ['maleta-ajena', 'escaleras', 'burocratico-maximo'],
  };
  const m = await movil(navegador, url, salida, postura);
  await m.sitio({ escena: 'mapa', mapa: 'vagon', fase: 'salida' });
  // Al subir se lee antes el cartel de las tres plazas, una sola vez.
  await m.hasta((s) => s.dialogo, 'el cartel de las tres plazas');
  await leerHasta(m, LIBRE, 'el final del cartel');
  await m.pagina.waitForTimeout(400);
  const pulsa = async () => { await m.pagina.keyboard.press('e', { delay: 60 }); await m.pagina.waitForTimeout(200); };
  igual(await m.en((s) => s.aviso.text), '[E] Abrir: Cajón de la Clasificadora · histórico', `${postura}: el cajón`);
  await pulsa();
  exige((await m.en(leido)).includes('«Hueco»'), `${postura}: falta «Hueco»`);
  await pulsa();
  exige((await m.en(leido)).includes('HISTÓRICO'), `${postura}: falta el informe histórico`);
  await m.foto('hueco');
  await pulsa();
  await pulsa();
  await m.sitio({ escena: 'expediente' });
  await m.pagina.waitForTimeout(700);
  await m.foto('hueco-informe');
  igual(await m.en((s) => [s.zona, s.volver, s.leido]), ['clasificadora', 'mapa', true], `${postura}: el informe, consultado desde el cajón`);
  await pulsa();
  // Mirarlo no ha cerrado nada: la hoja del asiento sigue ahí, y es ella la que cierra.
  await m.sitio({ escena: 'mapa', mapa: 'vagon', fase: 'salida' });
  igual(await m.en((s) => [s.partida.dinero, s.partida.expedientes, s.cosaCercana().cosa.id]), [cerrada.dinero, { relojero: 1 }, 'cajon-clasificadora'], `${postura}: al cerrar el cajón`);
  await m.cerrar();
}

// ---------- La ciudad y el traslado de Varela ----------

/** Lee hasta que se cierre la caja, y devuelve lo que ha ido poniendo. */
async function leerHasta(m, fin, que) {
  const visto = [];
  for (let i = 0; i < 40; i++) {
    if (await m.en((s, d) => Boolean((0, eval)(`(${d})`)(s)), String(fin))) return visto;
    const texto = await m.en((s) => (s.dialogo ? s.textoDialogo.text.replaceAll('\n', ' ') : ''));
    if (texto && visto[visto.length - 1] !== texto) visto.push(texto);
    if (texto) await m.pagina.keyboard.press('e', { delay: 40 });
    await m.pagina.waitForTimeout(160);
  }
  throw new Error(`no llega ${que}: ${JSON.stringify(visto)}`);
}
/** Toca ese botón del panel, y comprueba de paso que su texto y su detalle caben en él. */
const botonDe = (m, postura) => async (texto, detalle) => {
  await m.hasta((s, t) => s.menu.abierto && s.menu.celdas.some((c) => c.texto.text.replaceAll('\n', ' ').includes(t)), `el botón «${texto}»`, texto);
  await m.pagina.waitForTimeout(260);
  const c = await m.en((s, t) => {
    const { fondo, texto: rotulo, detalle: pie } = s.menu.celdas.find((x) => x.texto.text.replaceAll('\n', ' ').includes(t));
    const cabe = [rotulo, pie].every((o) => !o.text || (o.width <= fondo.width && o.y + o.height * (1 - o.originY) <= fondo.y + fondo.height / 2 + 1));
    return { x: fondo.x, y: fondo.y, detalle: pie.text.replaceAll('\n', ' '), cabe };
  }, texto);
  exige(c.cabe, `${postura}: «${texto}» no cabe en su botón`);
  igual(c.detalle, detalle, `${postura}: el detalle de «${texto}»`);
  await m.toca(c);
};
const LIBRE = (s) => !s.dialogo && !s.menu.abierto && !s.ocupado;
const calle = (mapa, mas = {}) => ({
  ...vagon, fase: 'investigacion', mapa, posicion: { ...MAPAS[mapa].entrada }, resueltos: ['maleta-ajena'],
  marcas: ['parada', 'megafonia', 'informe', 'torno'], ...mas,
});

/** Cada sitio nuevo, al llegar. Nada que se ponga con la historia puede faltar ni quedar en blanco. */
async function sitiosNuevos(navegador, url, postura) {
  const marcas = ['parada', 'megafonia', 'informe', 'torno', 'llegada-campamento'];
  const sitios = {
    campamento: [calle('campamento', { marcas }), ['guarda-sitios', 'tacha-turnos', 'con-prisa', 'madre', 'hijo', 'hija-pequena']],
    muelles: [calle('muelles', { marcas: [...marcas, 'llave', 'retirada', 'albaranes'] }), ['boca-roja', 'boca-azul', 'boca-verde', 'acompanado']],
  };
  for (const [mapa, [partida, ids]] of Object.entries(sitios)) {
    const m = await movil(navegador, url, partida, postura);
    await m.sitio({ escena: 'mapa', mapa, fase: 'investigacion' });
    await m.pagina.waitForTimeout(700);
    const sin = await m.en((s, lista) => lista.filter((id) => {
      const f = s.fichas.get(id);
      const o = f?.vecino ?? f?.objetos[0];
      return !o?.visible || !o.texture || o.texture.key === '__MISSING';
    }), ids);
    igual(sin, [], `${postura}: en ${mapa} no se dibuja`);
    await m.foto(mapa);
    await m.cerrar();
  }
}

async function traslado(navegador, url, postura) {
  // Firmado: PEC se lleva la maleta a la vista, y deja de estar cuando se ha leído.
  const firmada = calle('puesto', { posicion: { tileX: 8, tileY: 13 }, marcas: ['parada', 'megafonia', 'informe', 'torno', 'llave'], responsable: 'crawly' });
  const a = await movil(navegador, url, firmada, postura);
  await a.sitio({ escena: 'mapa', mapa: 'puesto', fase: 'investigacion' });
  await a.hasta((s) => s.dialogo, 'la retirada');
  exige(await a.en((s) => s.fichas.has('varela')), `${postura}: la maleta de Varela no está mientras se la llevan`);
  exige(await a.en((s) => { const { midPoint: c } = s.cameras.main; return Math.hypot(c.x - 22.5 * 16, c.y - 17.5 * 16) < 90; }), `${postura}: la cámara no mira a la maleta`);
  await a.foto('retirada');
  await leerHasta(a, LIBRE, 'el final de la retirada');
  igual(await a.en((s) => [s.fichas.has('varela'), s.partida.marcas.includes('retirada'), s.partida.responsable]), [false, true, 'crawly'], `${postura}: tras la retirada`);
  exige((await a.en((s) => s.hud.text)).includes('campamento'), `${postura}: el objetivo no dice por dónde seguir`);
  await a.cerrar();

  // La cinta parada: los golpes se ven, y con el dedo se elige maleta y boca.
  const parada = { ...palanca, posicion: { tileX: 11, tileY: 9 }, resueltos: ['maleta-ajena', 'escaleras'], marcas: [...palanca.marcas, 'cinta-parada', 'boca-verde'] };
  const m = await movil(navegador, url, parada, postura);
  await m.sitio({ escena: 'mapa', mapa: 'cinta', fase: 'investigacion' });
  await m.pagina.waitForTimeout(500);
  const alturas = await m.en(async (s) => {
    const ver = (id) => s.fichas.get(id).objetos[0].y;
    const ids = ['bulto-izquierda', 'bulto-centro', 'bulto-derecha'];
    const visto = ids.map(() => new Set());
    for (let i = 0; i < 90; i++) { ids.forEach((id, n) => visto[n].add(Math.round(ver(id)))); await new Promise((r) => setTimeout(r, 20)); }
    return visto.map((v) => v.size > 1);
  });
  igual(alturas, [false, true, true], `${postura}: qué maletas contestan con el asa`);
  await m.foto('cinta');
  const boton = botonDe(m, postura);
  await m.pagina.keyboard.press('e', { delay: 60 });
  await m.hasta((s) => s.menu.abierto, 'la pregunta de la palanca');
  await m.pagina.waitForTimeout(200);
  await m.foto('palanca-maleta');
  await boton('Maleta de la derecha', '«VACÍA». El asa salta: dos y dos');
  await boton('Boca verde', 'Cocina del café');
  exige((await leerHasta(m, LIBRE, 'la vuelta de la que no era')).join().includes('dos y dos'), `${postura}: equivocarse no dice por qué`);
  igual(await m.en((s) => s.partida.marcas.includes('traslado')), false, `${postura}: con la maleta que no era`);
  await m.pagina.keyboard.press('e', { delay: 60 });
  await boton('Maleta del centro', '«VACÍA». El asa salta: tres y una');
  await m.hasta((s) => s.menu.celdas.some((c) => c.texto.text.includes('Boca roja')), 'las bocas');
  await m.foto('palanca-boca');
  await boton('Boca verde', 'Cocina del café');
  await leerHasta(m, LIBRE, 'el traslado');
  igual(await m.en((s) => [s.partida.marcas.includes('traslado'), s.fichas.has('bulto-centro'), s.bultos.every((b) => b.visible)]), [true, false, true], `${postura}: desviada, la cinta vuelve a andar`);
  await m.pagina.waitForTimeout(600);
  await m.foto('cinta-en-marcha');
  // Ninguna asoma por fuera de la sala, ni al entrar ni al salir, en lo que dura una vuelta.
  const asoma = await m.en(async (s) => {
    const ancho = 21 * 16;
    let peor = 0;
    for (const b of s.bultos) for (const x of [-20, -8, 0, 10, ancho - 10, ancho, ancho + 12]) {
      b.x = x;
      s.pasarBultos(0);
      const desde = b.x - b.width / 2 + b._crop.x;
      if (b._crop.width > 0) peor = Math.max(peor, -desde, desde + b._crop.width - ancho);
    }
    return peor;
  });
  exige(asoma <= 0.01, `${postura}: una maleta asoma ${asoma} px por fuera de la sala`);
  await m.cerrar();
}

// ---------- Los sectores del laberinto ----------

const SALAS = ['sector-recepcion', 'sector-cintas', 'sector-deposito'];
const PAUSA = 260;
/** La misma partida, de pie junto a esa cosa. */
function junto(p, id) {
  const c = cosasDe(p).find((x) => x.id === id);
  const posicion = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ tileX: c.tileX + x, tileY: c.tileY + y }))
    .find((d) => sePisa(p, d.tileX, d.tileY));
  return { ...p, posicion };
}
const enSala = (mapa, marcas = []) => ({
  ...vagon, fase: 'archivo', mapa, posicion: { ...MAPAS[mapa].entrada }, resueltos: ['maleta-ajena', 'escaleras'],
  marcas: ['parada', 'megafonia', 'informe', 'torno', 'llave', 'llamada', 'firma-crawly', ...SALAS, ...marcas],
});
/** La cuerda con pulso y el charco que enseña a quien va dentro: se ven, no tapan a nadie y cambian cuando toca. */
async function rarezas(navegador, url, postura) {
  const marcas = ['parada', 'megafonia', 'informe', 'torno', 'llave', 'albaranes', 'porton', 'llegada-campamento', 'retirada'];
  const a = await movil(navegador, url, junto(calle('campamento', { marcas }), 'cola'), postura);
  await a.sitio({ escena: 'mapa', mapa: 'campamento', fase: 'investigacion' });
  await a.pagina.waitForTimeout(600);
  /** Cuántas veces empieza un latido en ese rato, contadas a mano: sin depender de a cuánto vaya el navegador. */
  const latidos = (ms) => a.en((s, rato) => {
    let n = 0;
    for (let i = 0; i < rato; i += 10) { const antes = s.pulso.rato; s.latir(10); n += Number(s.pulso.rato < antes); }
    return n;
  }, ms);
  const calma = await latidos(4600);
  await a.pagina.keyboard.press('e', { delay: 60 });
  exige((await leerHasta(a, LIBRE, 'la cuerda')).join().includes('Tiene pulso'), `${postura}: la cuerda no dice que tiene pulso`);
  await a.hasta((s) => s.pulso.tramos.some((t) => t.visible), 'un latido a la vista');
  await a.foto('cuerda');
  const suelta = await latidos(4300);
  exige(suelta > calma * 2, `${postura}: suelta late ${suelta} veces y cogida ${calma}`);
  await latidos(6000);
  igual(await latidos(4600), calma, `${postura}: al rato se calma`);
  await a.cerrar();

  const b = await movil(navegador, url, junto(calle('muelles', { marcas }), 'charco'), postura);
  await b.sitio({ escena: 'mapa', mapa: 'muelles', fase: 'investigacion' });
  await b.pagina.waitForTimeout(700);
  const reflejos = (m) => m.en((s) => s.children.list.filter((o) => o.texture?.key.startsWith('reflejo')).map((o) => `${o.texture.key} ${o.depth}`).sort());
  igual(await reflejos(b), ['reflejo-fila-varela -3', 'reflejo-uno -3'], `${postura}: los reflejos, en el suelo`);
  await b.foto('charco');
  await b.pagina.keyboard.press('e', { delay: 60 });
  exige((await leerHasta(b, LIBRE, 'el charco')).join().includes('sombrero'), `${postura}: en el agua no se ve a quien va en la cinta`);
  await b.cerrar();
  const c = await movil(navegador, url, junto(calle('muelles', { marcas: [...marcas, 'traslado'], fase: 'resuelta', desenlace: 'eliminacion' }), 'charco'), postura);
  await c.hasta((s) => s.mapa?.id === 'muelles', 'los muelles');
  await c.pagina.waitForTimeout(500);
  igual(await reflejos(c), [], `${postura}: ya no queda nadie en el agua`);
  await c.cerrar();
}

const marcada = (m, marca) => m.en((s, x) => s.partida.marcas.includes(x), marca);

async function sectores(navegador, url, postura) {
  const abrirSala = async (mapa, cosa, marcas = []) => {
    const m = await movil(navegador, url, junto(enSala(mapa, marcas), cosa), postura);
    await m.sitio({ escena: 'mapa', mapa, fase: 'archivo' });
    await m.pagina.waitForTimeout(600);
    return m;
  };
  const pulsa = (m) => m.pagina.keyboard.press('e', { delay: 60 });

  // Al bajar por primera vez, el altavoz llama a quien firmó.
  const llega = { ...enSala('sector-recepcion'), marcas: ['parada', 'torno', 'llave', 'firma-pristel'] };
  const a = await movil(navegador, url, llega, postura);
  await a.hasta((s) => s.dialogo, 'la llamada');
  await a.pagina.waitForTimeout(500);
  await pulsa(a);
  await a.pagina.waitForTimeout(PAUSA);
  exige((await a.en(leido)).includes('Pristel. Su firma'), `${postura}: el altavoz no llama a quien firmó`);
  await a.foto('sector-llamada');
  await leerHasta(a, LIBRE, 'el final de la llamada');
  await a.foto('sector-recepcion');
  await a.cerrar();

  // Recepción: tres etiquetas, y solo una pasa.
  const b = await abrirSala('sector-recepcion', 'baul', ['etiquetas']);
  const etiqueta = botonDe(b, postura);
  await pulsa(b);
  await b.hasta((s) => s.menu.abierto, 'las etiquetas');
  await b.pagina.waitForTimeout(PAUSA);
  await b.foto('sector-etiquetas');
  await etiqueta('LOZA', 'En la ventanilla coló');
  exige((await leerHasta(b, LIBRE, 'la etiqueta que no')).join().includes('no respira'), `${postura}: LOZA no dice por qué no`);
  igual(await marcada(b, 'arco'), false, `${postura}: con LOZA`);
  await pulsa(b);
  await etiqueta('En blanco', 'No pone nada');
  await leerHasta(b, LIBRE, 'la etiqueta buena');
  igual(await marcada(b, 'arco'), true, `${postura}: en blanco`);
  await b.cerrar();

  // Cintas: la palanca mueve, la cámara enseña dónde ha salido y vuelve con el grupo.
  const c = await abrirSala('sector-cintas', 'palanca-este', ['taza-cintas', 'leida-palanca-este']);
  await c.foto('sector-cintas');
  const camara = () => c.en((s) => Math.round(s.cameras.main.midPoint.x));
  const antes = await camara();
  await pulsa(c);
  await c.pagina.waitForTimeout(950);
  igual(await c.en((s) => s.partida.marcas.filter((x) => x.startsWith('cintas-'))), ['cintas-02'], `${postura}: la palanca este`);
  await c.foto('sector-cintas-mira');
  await c.hasta(LIBRE, 'que la cinta acabe de moverse');
  await c.hasta((s) => s.siguiendo, 'que la cámara vuelva');
  await c.pagina.waitForTimeout(200);
  exige(Math.abs(await camara() - antes) < 3, `${postura}: la cámara no ha vuelto con el grupo`);
  await c.cerrar();
  const d = await abrirSala('sector-cintas', 'compuerta', ['taza-cintas', 'cintas-30']);
  await pulsa(d);
  exige((await leerHasta(d, LIBRE, 'la báscula')).join().includes('PERSONAS: 1'), `${postura}: la báscula no la cuenta`);
  igual(await marcada(d, 'compuerta'), true, `${postura}: la compuerta`);
  await d.foto('sector-compuerta');
  await d.cerrar();

  // Fallar de verdad, siempre desde el mismo guardado y ante la misma puerta: no puede salir siempre lo mismo,
  // y lo que salga ya está guardado sin haber leído nada.
  const ante = junto(enSala('laberinto-3', ['laberinto-3']), 'puerta-1');
  const fallo = await movil(navegador, url, ante, postura);
  await fallo.sitio({ escena: 'mapa', mapa: 'laberinto-3', fase: 'archivo' });
  await fallo.pagina.waitForTimeout(600);
  const salen = await fallo.en((s, clave) => {
    const antes = s.partida;
    return Array.from({ length: 60 }, () => {
      s.accion();
      const { zona, compartido } = JSON.parse(localStorage.getItem(clave));
      const cual = zona.mapa !== antes.mapa ? 'entrada' : zona.marcas.some((x) => x.startsWith('colado-')) ? 'combate'
        : compartido.grupo.every((x) => x.cordura === 0) ? 'locura' : 'nada';
      s.dialogo = null;
      s.mostrarCajaDialogo(false);
      s.guardar(antes);
      return cual;
    });
  }, CLAVE_GUARDADO);
  igual([...new Set(salen)].sort(), ['combate', 'entrada', 'locura'], `${postura}: lo que sale al fallar 60 veces`);
  await fallo.cerrar();

  // Depósito: las voces, el control y el té.
  const e = await abrirSala('sector-deposito', 'control');
  const nombre = botonDe(e, postura);
  await pulsa(e);
  await leerHasta(e, (s) => s.menu.abierto, 'la pregunta del control');
  await e.pagina.waitForTimeout(PAUSA);
  await e.foto('sector-control');
  await nombre('Casilda', '');
  await leerHasta(e, LIBRE, 'el permiso anulado');
  igual(await marcada(e, 'control'), true, `${postura}: el control`);
  await e.cerrar();
  const loca = junto(enSala('sector-deposito'), 'sala-tazas');
  const f = await movil(navegador, url, { ...loca, grupo: loca.grupo.map((x) => ({ ...x, cordura: 0 })) }, postura);
  await f.sitio({ escena: 'mapa', mapa: 'sector-deposito', fase: 'archivo' });
  await f.pagina.waitForTimeout(700);
  exige((await f.en((s) => s.hud.text)).includes('Oís voces'), `${postura}: no se dice que oyen voces`);
  await f.foto('sector-deposito-voces');
  const te = botonDe(f, postura);
  await pulsa(f);
  await f.hasta((s) => s.menu.abierto, 'la sala de las tazas');
  await f.pagina.waitForTimeout(PAUSA);
  await te('Beber una ronda', '+12 de cordura a cada uno. Quedan 4');
  await f.hasta((s) => s.menu.celdas.some((x) => x.detalle.text.includes('Quedan 3')), 'la segunda ronda');
  await f.pagina.waitForTimeout(PAUSA);
  await f.foto('sala-tazas');
  igual(await f.en((s) => s.partida.grupo.map((x) => x.cordura)), [12, 12, 12], `${postura}: el té`);
  await te('Salir al depósito', '');
  await f.hasta(LIBRE, 'la vuelta al depósito');
  exige(!(await f.en((s) => s.hud.text)).includes('Oís voces'), `${postura}: curados, siguen oyendo voces`);
  await f.foto('sector-deposito');
  await f.cerrar();

  // Desde el puesto, el montacargas baja hasta donde se haya llegado.
  const g = await movil(navegador, url, junto({ ...enSala('puesto', ['retirada', 'traslado', 'sube-sector-cintas']), pistas: ['reclamar', 'tazas'] }, 'escaleras'), postura);
  await g.sitio({ escena: 'mapa', mapa: 'puesto', fase: 'archivo' });
  await g.pagina.waitForTimeout(500);
  await pulsa(g);
  await g.hasta((s) => s.menu.abierto, 'el montacargas');
  await g.pagina.waitForTimeout(PAUSA);
  await g.foto('montacargas');
  await botonDe(g, postura)('Cintas transportadoras', 'Sector 2 de 3');
  await g.sitio({ escena: 'mapa', mapa: 'sector-cintas', fase: 'archivo' });
  await g.cerrar();
}

// ---------- La familia que no quiso pasar ----------

const DECIDIR = ['parada', 'megafonia', 'informe', 'torno', 'llegada-campamento', 'urnas', 'oida-madre', 'oido-hijo', 'oida-hija'];
const tras = (mapa, desenlace, marcas) => ({
  ...calle(mapa), fase: 'resuelta', desenlace, resueltos: ['maleta-ajena', 'escaleras', 'burocratico-maximo'],
  marcas: [...DECIDIR, 'llave', 'retirada', 'traslado', 'despues', ...marcas],
});

async function familia(navegador, url, postura) {
  // Sin el aviso de los muelles ni el impreso del hijo, dos salidas se leen pero no se eligen. Lo que cuesta, antes de firmar.
  const casa = junto(calle('campamento', { marcas: DECIDIR, pistas: ['solicitud'] }), 'madre');
  const m = await movil(navegador, url, casa, postura);
  await m.sitio({ escena: 'mapa', mapa: 'campamento', fase: 'investigacion' });
  await m.pagina.waitForTimeout(600);
  await m.pagina.keyboard.press('e', { delay: 60 });
  await leerHasta(m, (s) => s.menu.abierto, 'las salidas');
  await m.pagina.waitForTimeout(PAUSA);
  await m.foto('ibarra-salidas');
  const boton = botonDe(m, postura);
  await boton('Facturar a los hijos', 'Sin leer el aviso de los muelles, no');
  igual(await m.en((s) => [s.menu.abierto, Boolean(s.dialogo)]), [true, false], `${postura}: una salida apagada no se elige`);
  await boton('No pasar', 'Se quedan juntos. La casa de allí se pierde');
  const antes = await leerHasta(m, (s) => s.menu.abierto, 'lo que cuesta');
  exige(antes.join().includes('LO QUE CUESTA'), `${postura}: no se lee lo que cuesta antes de firmar`);
  await m.pagina.waitForTimeout(PAUSA);
  await m.foto('ibarra-firmar');
  igual(await m.en((s) => s.menu.items[s.menu.cursor].texto), 'No firmar', `${postura}: lo que no se deshace no sale ya elegido`);
  await boton('No firmar', 'Volver a pensarlo');
  igual(await m.en((s) => s.partida.marcas.some((x) => x === 'ibarra-quedarse')), false, `${postura}: sin firmar`);
  await boton('No pasar', 'Se quedan juntos. La casa de allí se pierde');
  await leerHasta(m, (s) => s.menu.abierto, 'lo que cuesta, otra vez');
  await boton('Firmar como testigos', 'No se deshace');
  await leerHasta(m, LIBRE, 'la firma');
  await m.pagina.waitForTimeout(PAUSA);
  igual(await m.en((s) => [s.partida.marcas.includes('ibarra-quedarse'), s.piezas.firma.includes('casa-familia')]), [true, true], `${postura}: firmado, la casa vuelve a tener tejado`);
  await m.foto('ibarra-casa');

  // Un comentario al pasar no para la marcha, va con quien lo dice y se calla si se abre otra cosa. Las frases de verdad son de Javi.
  await m.en((s) => s.decirDePaso([{ quien: 'pristel', texto: '(aquí irá una frase de Javi)' }]));
  const sitio = () => m.en((s) => ({ x: s.lider.x, globo: s.dePaso && Math.round(s.dePaso.globo.x - s.grupo[1].x) }));
  const [a] = [await sitio(), await m.pagina.keyboard.down('ArrowRight')];
  await m.pagina.waitForTimeout(700);
  const b = await sitio();
  await m.foto('de-paso');
  await m.pagina.keyboard.up('ArrowRight');
  exige(b.x > a.x + 20 && Math.abs(b.globo) <= 1, `${postura}: el comentario para la marcha o no va con quien lo dice (${JSON.stringify([a, b])})`);
  await m.pagina.keyboard.down('ArrowLeft');
  await m.hasta((s) => s.cosaCercana()?.cosa.id === 'madre', 'volver junto a la madre');
  await m.pagina.keyboard.up('ArrowLeft');
  await m.en((s) => { if (!s.dePaso) s.decirDePaso([{ quien: 'pristel', texto: '(prueba)' }]); });
  await m.pagina.keyboard.press('e', { delay: 60 });
  await m.hasta((s) => s.dialogo && !s.dePaso, 'que se calle el comentario al hablar con alguien');
  await m.cerrar();

  // Después del jefe, cada cosa en su sitio; y el hueco del torno, que se cruza sin saltar.
  for (const [mapa, desenlace, decision, ids, foto] of [
    ['puesto', 'contencion', 'quedarse', ['padre', 'hijo', 'hija-pequena'], 'ibarra-salida-vecinal'],
    ['maletas', 'contencion', 'facturar', ['madre', 'maleta-bruno', 'maleta-alma'], 'ibarra-maletas'],
    ['puesto', 'eliminacion', 'facturar', ['madre', 'padre', 'hijo', 'hija-pequena', 'maletas-hijos'], 'ibarra-salen'],
  ]) {
    const partida = tras(mapa, desenlace, [`ibarra-${decision}`]);
    const d = await movil(navegador, url, mapa === 'puesto' ? { ...partida, posicion: { tileX: decision === 'quedarse' ? 18 : 10, tileY: decision === 'quedarse' ? 18 : 15 } } : partida, postura);
    await d.sitio({ escena: 'mapa', mapa, fase: 'resuelta' });
    await d.pagina.waitForTimeout(700);
    igual(await d.en((s, lista) => lista.filter((id) => !s.fichas.has(id)), ids), [], `${postura}: falta alguien en ${foto}`);
    await d.foto(foto);
    if (foto === 'ibarra-salida-vecinal') {
      await d.pagina.keyboard.press('e', { delay: 60 });
      exige((await leerHasta(d, LIBRE, 'cruzar el hueco')).join().includes('SALIDA VECINAL'), `${postura}: el torno desmontado se salta`);
      igual(await marcada(d, 'paso'), true, `${postura}: cruzado`);
    }
    await d.cerrar();
  }

  // En el tren de salida, lo que ya estaba decidido; y detrás sigue el parte.
  const t = await movil(navegador, url, { ...tras('vagon', 'contencion', ['paso', 'lista']), fase: 'salida', posicion: { tileX: 22, tileY: 4 } }, postura);
  await t.hasta((s) => s.dialogo, 'el cartel de las tres plazas');
  await t.pagina.waitForTimeout(400);
  await t.foto('tren-reservado');
  await leerHasta(t, LIBRE, 'el final del cartel');
  exige((await t.en((s) => s.hud.text)).includes('asiento'), `${postura}: tras el cartel, el objetivo no es el parte`);
  await t.cerrar();
}

const chromium = chromiumDePlaywright();
mkdirSync(capturas, { recursive: true });
const { url, cerrar } = await servir(dist);
await Promise.all(Object.keys(PANTALLAS).map(async (postura) => {
  const navegador = await chromium.launch();
  for (const [que, hacer] of Object.entries({
    'el título': () => titulo(navegador, url, postura),
    'la apertura': () => apertura(navegador, url, postura),
    'la apertura a medias': () => aperturaAMedias(navegador, url, postura),
    'el precio premium': () => precio(navegador, url, postura),
    'la orden larga': () => ordenLarga(navegador, url, postura),
    'el cajón del hueco': () => cajones(navegador, url, postura),
    'los sitios nuevos': () => sitiosNuevos(navegador, url, postura),
    'el traslado': () => traslado(navegador, url, postura),
    'las rarezas': () => rarezas(navegador, url, postura),
    'los sectores': () => sectores(navegador, url, postura),
    'la familia': () => familia(navegador, url, postura),
    'quien invoca puede': () => invocadorDisponible(navegador, url, postura),
    'quien invoca está archivado': () => invocadorArchivado(navegador, url, postura),
    'quien invoca está en locura y falla': () => invocadorEnLocura(navegador, url, postura, 0.1, false),
    'quien invoca está en locura y acude': () => invocadorEnLocura(navegador, url, postura, 0.9, true),
  }).filter(([que]) => que.includes(opcion('solo') ?? ''))) {
    const este = { mal: false };
    await caso.run(este, async () => { try { await hacer(); } catch (e) { exige(false, `${que}: ${e.message}`); } });
    console.log(`${postura.padEnd(8)} · ${que}${este.mal ? ' · MAL' : ''}`);
  }
  await navegador.close();
}));
cerrar();
console.log(fallos ? `${fallos} fallos de ${pruebas}` : `${pruebas} comprobaciones, todo bien. Capturas en ${capturas}`);
process.exit(fallos ? 1 : 0);
