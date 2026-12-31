/**
 * Criaturas dibujadas punto a punto: una letra por píxel, un punto si está
 * vacío. Provisionales y propias del proyecto, como las de anomalias.ts, que
 * las recoge en DIBUJOS_ANOMALIA.
 */
import type Phaser from 'phaser';

type Dibujo = (g: Phaser.GameObjects.Graphics) => void;

/** Lado de cada píxel del dibujo, el mismo que el del reparto en combate. */
const LADO = 2;
/** Donde pisan las demás anomalías, contando desde su centro. */
const SUELO = 32;

const pixeles = (colores: Record<string, number>, filas: string[]): Dibujo => (g) => {
  filas.forEach((fila, y) => {
    // Los seguidos del mismo color van en un solo trazo.
    for (const { 0: tira, index } of fila.matchAll(/([^.])\1*/g)) {
      g.fillStyle(colores[tira[0]]);
      g.fillRect((index - fila.length / 2) * LADO, SUELO - (filas.length - y) * LADO, tira.length * LADO, LADO);
    }
  });
};

export const CRIATURAS: Record<string, Dibujo> = {
  // Las costillas son de latón y cierran en campana, con su badajo dentro.
  'esqueleto-campanario': pixeles({ n: 0x14121c, h: 0xd9cfb4, o: 0xffcf6b, H: 0xa89a7c, l: 0xc08a35, L: 0xf0c465, b: 0x6e4a1e }, [
    '..........nnnnnn..........',
    '.........nhhhhhhn.........',
    '........nhhhhhhhhn........',
    '........nhnnhhnnhn........',
    '........nhnohhnohn........',
    '........nHhhnnhhHn........',
    '.........nhhhhhhn.........',
    '.........nHnHnHnn.........',
    '..........nHhHhn..........',
    '...........nHHn...........',
    '......nnnnnnhhnnnnnn......',
    '.....nhhnlLLLLLLlnhhn.....',
    '....nhHnnnnnhhnnnnnHhn....',
    '....nhn.nlLLLLLLln.nhn....',
    '...nhHn.nnnnLLnnnn.nHhn...',
    '...nhn.nlLLnhhnLLln.nhn...',
    '...nhn.nnnnnbbnnnnn.nhn...',
    '..nhHnnlLLnnbbnnLLlnnHhn..',
    '..nhn.nnnnnlLLlnnnnn.nhn..',
    '..nhnnlLLLnlLLlnLLLlnnhn..',
    '..nhnnnnnnnnllnnnnnnnnhn..',
    '.nhHnlLLLLLLLLLLLLLLlnHhn.',
    '.nhhnnnnnnnnhhnnnnnnnnhhn.',
    'nhnhhn.....nHHn.....nhhnhn',
    'n.n.nn..nnnnhhnnnn..nn.n.n',
    '.......nhhhhHHhhhhn.......',
    '.......nHhnnnnnnhHn.......',
    '........nhHn..nHhn........',
    '.........nhn..nhn.........',
    '.........nHn..nHn.........',
    '.........nhn..nhn.........',
    '........nhhn..nhhn........',
    '.......nhhhn..nhhhn.......',
    '.......nnnnn..nnnnn.......',
  ]),
  // Vestido para su entierro: la boca y el pecho, cosidos; la flor, de ayer.
  'muerto-de-ayer': pixeles({ n: 0x14121c, T: 0x282b3d, p: 0x93a08c, P: 0x6b7768, r: 0xd0605a, w: 0xd8d5cc, t: 0x3b3f55, f: 0xe8d9e6, F: 0x9a6f93, v: 0x4f6b48, m: 0x5a4030 }, [
    '..............nnnnnn......',
    '.............nTTTTTTn.....',
    '............nTppppppTn....',
    '............npppppppPn....',
    '............npnnppnnPn....',
    '............nprrpprrPn....',
    '............nppppppPPn....',
    '............nrwrwrwrPn....',
    '.............nPPPPPPn.....',
    '......nnnnnnnnnPPPnnn.....',
    '.....ntttttttwwnPnwttnn...',
    '....nttttttttwwwnwwttttn..',
    '...nttttttrttnwwwwntttttn.',
    '...nttTtttrttnwwwwntttTtn.',
    '...nttTttrrrtnwwwwntfFTtn.',
    '...nttTtttrttnwwwwnFfvTtn.',
    '...nttTttrrrttnwwnttvtTtn.',
    '...nttTtttrtttnwwntttvTtn.',
    '...nttTttrrrttnwwnttttTtn.',
    '...nttTtttrttttnntttttnpn.',
    '...nttTttrrrttttttttttnppn',
    '...nttTtttrttttTttttttnnpn',
    '...nttTttrrrtttTtttttn..n.',
    '...nttnttttttttTtttttn....',
    '...nttnttttttttTtttttn....',
    '...nttnTTTTTTTTTTTTTTn....',
    '...npPnttttttnntttttn.....',
    '...nppnTttttn..nttttn.....',
    '...nppnTttttn..nttttn.....',
    '...npnpnttttn..nttttn.....',
    '...npnpnTtttn..nTtttn.....',
    '....n.nmmmmmn..nmmmmmn....',
    '......nmmmmmmn.nmmmmmmn...',
    '......nnnnnnnn.nnnnnnnn...',
  ]),
};
