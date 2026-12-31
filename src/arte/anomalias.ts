import type Phaser from 'phaser';

/**
 * Dibujos provisionales de las anomalías, por código y centrados en
 * (0, 0). Los elige el campo `dibujo` de su ficha en src/datos/anomalias.ts;
 * si ese nombre está en figuras.ts, manda la figura. `hacia`: a qué lado se
 * le van los ojos, −1, 0 o 1.
 */
type Lapiz = Phaser.GameObjects.Graphics;

export const DIBUJOS_ANOMALIA: Record<string, (g: Lapiz, hacia?: number) => void> = {
  archivero: (g, hacia = 0) => {
    const v = hacia * 6;
    g.fillStyle(0x9fb4c8, 0.92); g.fillEllipse(0, -6, 44, 58);
    g.fillStyle(0x6e8299); g.fillRect(-22, 8, 44, 18);
    g.fillStyle(0x0b0e14); g.fillCircle(-8 + v, -16, 4); g.fillCircle(8 + v, -16, 4);
    g.fillEllipse(v, -2, 10, 14);
    g.fillStyle(0xe8e3d3); g.fillRect(-14, 14, 28, 18);
    g.fillStyle(0xc9a86a); g.fillRect(-10, 19, 20, 2); g.fillRect(-10, 24, 14, 2);
  },
  'sello-viviente': (g, hacia = 0) => {
    const v = hacia * 6;
    g.fillStyle(0x5a2e4e); g.fillRect(-24, 2, 48, 26);
    g.fillStyle(0x8a4a72); g.fillRect(-24, 2, 48, 6);
    g.fillStyle(0x3a2438); g.fillRect(-6, -26, 12, 28);
    g.fillCircle(0, -30, 11);
    g.fillStyle(0xffc46b); g.fillCircle(-9 + v, 15, 3); g.fillCircle(9 + v, 15, 3);
    g.fillStyle(0xe8e3d3); g.fillRect(-14 + v, 20, 28, 3);
  },
};
