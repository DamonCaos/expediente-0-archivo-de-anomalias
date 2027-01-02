/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { CLAVES, MAPA_BRUMALTA, NPCS, POSADA, TIENDA } from './brumalta';
import { DECORADO, DIBUJOS, TORRE_SIN_AGUJAS, casillasDe } from './decorado';
import { ESPECIES } from './anomalias';
import { DECORADO_CAMPAMENTO } from './ciudad';
import { DECORADO_PUESTO, MAPAS_CLASIFICADORA } from './clasificadora';
import { PERSONAJES } from './personajes';
import { DE_LA_CINTA, DIBUJOS_USADOS, SUELTOS, ficheroDe } from '../arte/cargar';
import { AL_ACECHO, VECINOS } from '../arte/figuras';
import { OBJETOS_MAPA } from '../arte/objetos';
import { LAMINAS_SALA } from '../arte/salas';
import { cosasDe, sePisa } from '../historia/cosas';
import { piezasDe } from '../historia/cosas-ciudad';
import { DECISIONES, marcaDe } from '../historia/cosas-familia';
import { ZONAS } from './zonas';
import { partidaNueva } from '../progreso/progreso';

/** Láminas que hay de verdad en la carpeta pública. */
const LAMINAS = Object.keys(import.meta.glob([
  '/public/assets/brumalta/**/*.png', '/public/assets/entornos/pueblo/*.png', '/public/assets/entornos/clasificadora/*.png',
]));
const PIXELLAB = '/public/assets/entornos/pueblo/';

describe('decorado de Brumalta', () => {
  it('todos los dibujos existen, con su fichero', () => {
    for (const [dibujo] of DECORADO) {
      expect(DIBUJOS, dibujo).toHaveProperty(dibujo);
      const carpeta = DIBUJOS[dibujo].eje === undefined ? '/public/assets/brumalta/pueblo/' : PIXELLAB;
      expect(LAMINAS).toContain(`${carpeta}${dibujo}.png`);
    }
  });

  it('de PixelLab solo se publica lo que se usa: los edificios, el suelo y la torre sin agujas', () => {
    const usados = new Set(DECORADO.map(([dibujo]) => dibujo).filter((d) => DIBUJOS[d].eje !== undefined));
    expect(LAMINAS.filter((l) => l.startsWith(PIXELLAB)).sort())
      .toEqual([...usados, 'suelo', TORRE_SIN_AGUJAS].map((n) => `${PIXELLAB}${n}.png`).sort());
  });

  it('nada se apoya encima de otra cosa ni fuera del mapa', () => {
    const vistas = new Map<string, string>();
    for (const puesto of DECORADO) {
      for (const [x, y] of casillasDe(puesto)) {
        expect(MAPA_BRUMALTA[y]?.[x], `${puesto} en ${x},${y}`).toBeDefined();
        expect(vistas.get(`${x},${y}`), `${puesto[0]} pisa en ${x},${y}`).toBeUndefined();
        vistas.set(`${x},${y}`, puesto[0]);
      }
    }
  });

  it('nada tapa por delante a vecinos, notas ni anomalías', () => {
    // Casillas de alto que tapa cada dibujo por encima de su huella.
    const altos: Record<string, number> = {
      tree_oak: 3, tree_oak_large: 4, tree_pine: 3, tree_pine_large: 4, dead_tree: 4, scarecrow: 3, market_stall_fruit: 3,
      market_stall_bread_closed: 3,
      torre: 8, posada: 5, archivo: 5, almacen: 4, panaderia: 4, 'casa-baja': 4, 'casa-alta': 5, farola: 3, fuente: 2,
    };
    for (const cosa of [...NPCS, ...CLAVES, TIENDA, POSADA]) {
      for (const [dibujo, x, y] of DECORADO) {
        const [ancho, fondo] = DIBUJOS[dibujo].huella;
        const alto = altos[dibujo] ?? fondo;
        const tapa = cosa.tileX >= x && cosa.tileX < x + ancho && cosa.tileY < y && cosa.tileY > y - alto;
        expect(tapa, `${dibujo} ${x},${y} tapa ${cosa.tileX},${cosa.tileY}`).toBe(false);
      }
    }
  });
});

// Todo lo que llega a haber en el juego, en cualquier momento de la partida.
// En la segunda hay quien espera a que pase algo: el parón, el torno, la firma, la pelea de la palanca y el desvío.
const PASOS = [
  { marcas: ['parada', 'torno'], resueltos: [] },
  { marcas: ['parada', 'torno', 'llave', 'retirada'], resueltos: [] },
  { marcas: ['parada', 'torno', 'llave', 'retirada', 'urnas'], resueltos: ['escaleras'] },
  { marcas: ['parada', 'torno', 'llave', 'retirada', 'urnas', 'traslado', 'cocina'], resueltos: ['escaleras'] },
  // Y lo que se firme por los Ibarra.
  ...DECISIONES.map((d) => ({ marcas: ['parada', 'torno', 'llave', 'retirada', 'urnas', 'traslado', 'cocina', marcaDe(d)], resueltos: ['escaleras'] })),
];
const FINALES = [['investigacion', null], ['archivo', null], ['resuelta', 'contencion'], ['resuelta', 'eliminacion']] as const;
const partidas = PASOS.flatMap((paso) => FINALES.flatMap(([fase, desenlace]) => Object.values(ZONAS)
  .flatMap(({ id, tren, calle, libres, dentro }) => [tren, calle, ...libres, ...dentro].map((mapa) => ({
    ...partidaNueva(), ...paso, zona: id, fase, desenlace, mapa,
    casos: id === 'brumalta' ? {} : { brumalta: { desenlace: 'contencion' as const, pistas: [], resueltos: [], marcas: [] } },
  })))));
const momentos = partidas.flatMap((p) => cosasDe(p));

describe('decorado del puesto', () => {
  const CARPETA = '/public/assets/entornos/clasificadora/';

  it('todos los dibujos existen, y de los de PixelLab solo se publica lo que se usa', () => {
    for (const d of DIBUJOS_USADOS) expect(LAMINAS, d).toContain(`/public/${ficheroDe(d)}`);
    const decorado = DIBUJOS_USADOS.filter((d) => DIBUJOS[d].carpeta === 'clasificadora');
    // Lo que pone la historia, de cualquier mapa y momento, también se carga. A la maleta de Varela se le olvidó.
    const puestas = [...new Set(momentos.filter((c) => c.dibujo && !['vecino', 'anomalia'].includes(c.tipo)).map((c) => c.dibujo!))];
    for (const d of puestas) expect([...Object.keys(OBJETOS_MAPA), ...DIBUJOS_USADOS, ...SUELTOS], d).toContain(d);
    for (const d of SUELTOS) expect(puestas, d).toContain(d);
    expect(LAMINAS.filter((l) => l.startsWith(CARPETA)).sort())
      .toEqual([...new Set([...decorado, ...SUELTOS, ...DE_LA_CINTA].map((d) => `${CARPETA}${d}.png`)), ...LAMINAS_SALA.map(({ ruta }) => `/public/${ruta}`)].sort());
  });

  it.each([['puesto', DECORADO_PUESTO], ['campamento', DECORADO_CAMPAMENTO]] as const)('en %s nada se apoya encima de otra cosa ni fuera del mapa, y a nada se le pisa el sitio', (id, decorado) => {
    const { filas } = MAPAS_CLASIFICADORA[id];
    for (const partida of partidas.filter((p) => p.mapa === id)) {
    const cosas = cosasDe(partida);
    const vistas = new Map<string, string>();
    // También lo que pone la historia: la casa a medias, las sillas del torno.
    for (const puesto of [...decorado, ...piezasDe(partida)]) {
      for (const [x, y] of casillasDe(puesto)) {
        expect(filas[y]?.[x], `${puesto} en ${x},${y}`).toBeDefined();
        expect(vistas.get(`${x},${y}`), `${puesto[0]} pisa en ${x},${y}`).toBeUndefined();
        vistas.set(`${x},${y}`, puesto[0]);
      }
    }
    // La gente y lo suelto, en suelo libre. Lo que es una puerta va en su edificio.
    for (const c of cosas.filter((x) => x.tipo === 'vecino' || x.tipo === 'nota' || x.tipo === 'anomalia' || (x.tipo === 'mueble' && x.dibujo && x.id !== 'torno'))) {
      expect(vistas.get(`${c.tileX},${c.tileY}`), c.id).toBeUndefined();
    }
    }
  });
});

describe('reparto', () => {
  it('pegado a un vecino por cualquier lado, a quien se habla es a él y no a lo que tiene al lado', () => {
    for (const partida of partidas) {
      const cosas = cosasDe(partida);
      for (const v of cosas.filter((c) => c.tipo === 'vecino')) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const [x, y] = [v.tileX + dx, v.tileY + dy];
          if (!sePisa(partida, x, y, cosas)) continue;
          const estorban = cosas.filter((c) => c !== v && c.tipo !== 'vecino' && Math.hypot(c.tileX - x, c.tileY - y) <= 1);
          expect.soft(estorban.map((c) => c.id), `${partida.mapa} · ${partida.desenlace ?? partida.fase} · ${v.id} desde ${x},${y}`).toEqual([]);
        }
      }
    }
  });

  const dibujos = (tipo: string) => [...new Set(momentos.filter((c) => c.tipo === tipo).map((c) => c.dibujo!))].sort();

  it('cada vecino tiene su figura, también quienes llevan la tienda y la posada, y no sobra ninguna', () => {
    expect(dibujos('vecino')).toEqual([...VECINOS].sort());
    const de = (id: string) => momentos.find((c) => c.id === id)!.dibujo;
    expect([de('tienda'), de('posada')]).toEqual(['tendera', 'posadero']);
  });

  it('quien espera dentro del Archivo se ve con su figura, y nadie más está al acecho', () => {
    expect(dibujos('anomalia').map((id) => ESPECIES[id].dibujo).sort()).toEqual([...AL_ACECHO].sort());
  });

  it('se distinguen: los del grupo llevan la suya y nadie sale con la de otro', () => {
    const todos = [...VECINOS, ...AL_ACECHO, ...PERSONAJES.map((p) => p.id)];
    expect(new Set(todos).size).toBe(todos.length);
  });
});
