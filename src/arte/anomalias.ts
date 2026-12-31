import type Phaser from 'phaser';
import { CRIATURAS } from './criaturas';

/**
 * Dibujos provisionales de las anomalías, por código y centrados en
 * (0, 0). Los elige el campo `dibujo` de su ficha en src/datos/anomalias.ts.
 */
type Lapiz = Phaser.GameObjects.Graphics;

export const DIBUJOS_ANOMALIA: Record<string, (g: Lapiz) => void> = {
  ...CRIATURAS,
  archivero: (g) => {
    g.fillStyle(0x9fb4c8, 0.92); g.fillEllipse(0, -6, 44, 58);
    g.fillStyle(0x6e8299); g.fillRect(-22, 8, 44, 18);
    g.fillStyle(0x0b0e14); g.fillCircle(-8, -16, 4); g.fillCircle(8, -16, 4);
    g.fillEllipse(0, -2, 10, 14);
    g.fillStyle(0xe8e3d3); g.fillRect(-14, 14, 28, 18);
    g.fillStyle(0xc9a86a); g.fillRect(-10, 19, 20, 2); g.fillRect(-10, 24, 14, 2);
  },
  'sello-viviente': (g) => {
    g.fillStyle(0x5a2e4e); g.fillRect(-24, 2, 48, 26);
    g.fillStyle(0x8a4a72); g.fillRect(-24, 2, 48, 6);
    g.fillStyle(0x3a2438); g.fillRect(-6, -26, 12, 28);
    g.fillCircle(0, -30, 11);
    g.fillStyle(0xffc46b); g.fillCircle(-9, 15, 3); g.fillCircle(9, 15, 3);
    g.fillStyle(0xe8e3d3); g.fillRect(-16, 20, 32, 3);
  },
  /**
   * El Relojero: una levita cosida a mano con un reloj sin números por
   * cara. Las agujas van aparte (AGUJAS), porque giran.
   */
  relojero: (g) => {
    // Levita, en picos, con el forro claro.
    g.fillStyle(0x1c1a2b); g.fillTriangle(-26, 32, 26, 32, 0, -22);
    g.fillRect(-13, -14, 26, 40);
    g.fillStyle(0x2f2b47); g.fillTriangle(-20, 32, -4, 32, -8, -10); g.fillTriangle(20, 32, 4, 32, 8, -10);
    g.fillStyle(0x4a2434); g.fillRect(-3, -10, 6, 42);
    // Mangas largas, con agujas por dedos.
    g.fillStyle(0x1c1a2b); g.fillRect(-24, -10, 10, 24); g.fillRect(14, -10, 10, 24);
    g.fillStyle(0xaab4c8);
    for (const x of [-24, -21, -18, -15]) g.fillRect(x, 14, 1, 11);
    for (const x of [14, 17, 20, 23]) g.fillRect(x, 14, 1, 11);
    // Costuras: hilo rojo, puntada a puntada.
    g.fillStyle(0xd0605a);
    for (let y = -8; y < 30; y += 5) { g.fillRect(-9, y, 4, 1); g.fillRect(-7, y - 1, 1, 3); g.fillRect(5, y + 2, 4, 1); g.fillRect(7, y + 1, 1, 3); }
    // Cara: esfera sin números, con las marcas de haberlos tenido.
    g.fillStyle(0x6b5426); g.fillCircle(0, -27, 17);
    g.fillStyle(0xe8dcc0); g.fillCircle(0, -27, 14);
    g.fillStyle(0xbfae88);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.fillRect(Math.round(Math.cos(a) * 11) - 1, Math.round(-27 + Math.sin(a) * 11) - 1, 2, 2);
    }
    // La cara está recosida por debajo.
    g.fillStyle(0xd0605a); g.fillRect(-7, -19, 14, 1);
    for (const x of [-6, -3, 0, 3, 6]) g.fillRect(x, -21, 1, 4);
  },
};

/** Agujas de reloj que giran encima del dibujo: centro y largo de cada una. */
export const AGUJAS: Record<string, { x: number; y: number; minutero: number; horario: number }> = {
  relojero: { x: 0, y: -27, minutero: 12, horario: 7 },
};
