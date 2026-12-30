/** Lo que se enseña mientras se lee: el billete con sus agujeros y el dibujo del niño. */
import type Phaser from 'phaser';
import { FECHA_BILLETE } from '../datos/guion';
import type { Lamina } from '../historia/historia';

export const LAMINA = { ancho: 236, alto: 112 };

type Objetos = Phaser.GameObjects.GameObject[];

function billete(escena: Phaser.Scene, agujeros: number): Objetos {
  const g = escena.add.graphics();
  const [w, h] = [LAMINA.ancho, 84];
  g.fillStyle(0x000000, 0.45); g.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
  g.fillStyle(0xd9cba4); g.fillRect(-w / 2, -h / 2, w, h);
  g.lineStyle(1, 0x8a5a44); g.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
  // La matriz, separada por una línea de puntos.
  g.fillStyle(0x8a5a44); for (let y = -h / 2 + 8; y < h / 2 - 8; y += 6) g.fillRect(58, y, 1, 3);
  const texto = (x: number, y: number, t: string, tamano: number, color = '#4a2f26') =>
    escena.add.text(x, y, t, { fontFamily: 'monospace', fontSize: `${tamano}px`, color, fontStyle: tamano > 12 ? 'bold' : '' });
  const objetos: Objetos = [
    g, texto(-108, -34, 'COMPAÑÍA DE VESPERIA', 9), texto(-108, -20, 'BRUMALTA', 17), texto(-108, 2, 'Solo ida · Sale 6:66', 10),
    texto(-108, 18, `Fecha ${FECHA_BILLETE}`, 10), texto(66, 18, 'Nº 0', 11),
  ];
  const agujero = escena.add.graphics();
  for (const [x, y] of [[82, -20], [98, 2]].slice(0, agujeros)) {
    agujero.fillStyle(0x0b0e14); agujero.fillCircle(x, y, 7);
    agujero.lineStyle(1, 0x8a5a44); agujero.strokeCircle(x, y, 8);
  }
  return [...objetos, agujero];
}

/** A ceras: tres figuras, el señor de los relojes y la torre, y todo dos veces. */
function dibujo(escena: Phaser.Scene): Objetos {
  const g = escena.add.graphics();
  const [w, h] = [LAMINA.ancho, LAMINA.alto];
  g.fillStyle(0x000000, 0.45); g.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
  g.fillStyle(0xe8e3d3); g.fillRect(-w / 2, -h / 2, w, h);
  const figura = (x: number, y: number, color: number, alto: number) => {
    g.lineStyle(2, color); g.strokeCircle(x, y - alto, 5);
    g.lineBetween(x, y - alto + 5, x, y - 9); g.lineBetween(x - 7, y - alto + 12, x + 7, y - alto + 11);
    g.lineBetween(x, y - 9, x - 5, y); g.lineBetween(x, y - 9, x + 5, y + 1);
  };
  for (const ox of [-112, 6]) {
    figura(ox + 14, 40, 0x3d5a80, 34); figura(ox + 30, 41, 0xb05a6a, 30); figura(ox + 46, 40, 0x5a4a6a, 28);
    figura(ox + 82, 38, 0x14100c, 50);
  }
  // Relojes: en el segundo, las agujas van al revés.
  const reloj = (x: number, y: number, radio: number, alReves: boolean) => {
    g.lineStyle(2, 0xc0504a); g.strokeCircle(x, y, radio);
    g.lineBetween(x, y, x + (alReves ? -radio + 3 : radio - 3), y - 1); g.lineBetween(x, y, x, y - radio + 2);
  };
  for (const [ox, reves] of [[-112, false], [6, true]] as const) {
    for (const [x, y] of [[66, -8], [100, -4], [70, 22], [98, 26]]) reloj(ox + x, y, 7, reves);
    reloj(ox + 34, -28, 13, reves);
  }
  g.lineStyle(2, 0x8a5a44); g.lineBetween(0, -50, -2, 50);
  const nota = (x: number, t: string) => escena.add.text(x, -52, t, { fontFamily: 'monospace', fontSize: '9px', color: '#4a2f26' });
  const flecha = escena.add.graphics();
  flecha.lineStyle(3, 0x3d5a80); flecha.beginPath(); flecha.arc(0, -40, 9, Math.PI * 0.1, Math.PI * 1.2, true); flecha.strokePath();
  flecha.fillStyle(0x3d5a80); flecha.fillTriangle(-14, -40, -4, -42, -10, -33);
  return [g, nota(-112, '6:66'), nota(84, '6:66'), flecha];
}

export const pintarLamina = (escena: Phaser.Scene, cual: Lamina): Phaser.GameObjects.Container =>
  escena.add.container(0, 0, cual === 'dibujo' ? dibujo(escena) : billete(escena, cual === 'billete-2' ? 2 : 1));
