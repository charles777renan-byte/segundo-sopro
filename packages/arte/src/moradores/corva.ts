import { pose } from '../heroi/poses.ts';
import { COURO, CREME, LATAO, PELE } from '../heroi/materiais.ts';
import { em, mover, tombar, virar } from '../vetores.ts';
import { cabelo, NUCA } from './cabelo.ts';
import { medidas, type Gente, type Morador } from './gente.ts';
import { cicatriz, rosto } from './rosto.ts';
import { botas, calca, cinto, mangas, tronco } from './roupas.ts';
import { BRANCO, CARVAO, PENA, PRETO, VINHO } from './tecidos.ts';

/** Mestra Corva, dos Andarilhos: capa de penas, gola alta e os contratos sempre no cinto. */
export const corva: Morador = {
  medidas: medidas(1.03),
  pose: (s, co) =>
    pose({
      quadril: [0.03, -0.01 + 0.005 * s, 0],
      inclinacao: 0.0,
      tombo: 0.05,
      giroDoQuadril: -0.2,
      // Olha em volta, contando quem voltou
      giroDaCabeca: 0.2 + 0.22 * co,
      queixo: 0.03,
      peE: [0.15, 0, 0.14, 0],
      peD: [-0.15, 0, -0.08, 0],
      maoE: [0.3, -0.38, 0.1],
      maoD: [-0.3, -0.38, 0.1],
      lado: 0.5 * s,
    }),
  vestir(g) {
    calca(g, CARVAO);
    botas(g, COURO, 0.12);
    tronco(g, VINHO);
    mangas(g, CARVAO, { ate: 0.7, punho: LATAO });
    cinto(g, COURO, LATAO);
    papeis(g);
    capa(g);
    rosto(g, { iris: 'cinza', olhar: 'severo' });
    cicatriz(g, PELE, [0.66, 0.42, 0.72], [0.5, -0.72, 0.78]);
    cabelo(g, PRETO, [
      [[0.3, 0.98, 0.3], [-0.55, 0.85, 0.75], 0.3],
      [[-0.3, 0.95, 0.3], [-1.02, 0.1, 0.35], 0.3],
      [[0.5, 0.9, 0.2], [1.0, 0.15, 0.3], 0.3],
      ...NUCA,
    ]);
    // Mecha branca, que vem da cicatriz
    cabelo(g, BRANCO, [[[0.3, 1.06, 0.3], [1.0, 0.3, 0.5], 0.17], [[0.3, 1.06, 0.3], [0.5, 0.95, -0.8], 0.19]], { touca: 0 });
  },
};

/** Penas em três voltas, a de cima por cima das outras, e uma gola que sobe atrás da cabeça. */
function capa({ m, c, p }: Gente): void {
  const voltas = [[0.1, 0.74, 11, 0.19, 0.34], [0.17, 0.46, 10, 0.2, 0.36], [0.24, 0.22, 9, 0.15, 0.34]] as const;
  m.grupo(0.05).ovo(PENA, mover(c.peito, [0, 0.15, -0.03]), [0.22, 0.1, 0.14]);
  voltas.forEach(([alto, comprimento, quantas, dentro, fora], volta) => {
    for (let i = 0; i < quantas; i++) {
      // Aberta na frente
      const a = 0.72 + ((Math.PI * 2 - 1.44) * (i + (volta % 2) * 0.5)) / quantas;
      const b = virar(mover(c.peito, [0, alto, -0.02]), a);
      const ruflo = 0.02 * Math.sin(Math.PI * 2 * (p.onda + i * 0.27));
      const ponta = em(b, [0, -comprimento - 0.03 * (i % 3), fora + ruflo + comprimento * 0.1]);
      const luz = [-0.06, 0.03, 0.12][volta]! + (i % 2 ? 0.05 : -0.04);
      m.grupo(0.008).cone(PENA, em(b, [0, 0, dentro]), em(b, [0, -comprimento * 0.5, (dentro + fora) / 2 + 0.03]), 0.062, 0.07, luz).cone(PENA, em(b, [0, -comprimento * 0.5, (dentro + fora) / 2 + 0.03]), ponta, 0.07, 0.006, luz);
    }
  });
  for (let i = -3; i <= 3; i++) {
    const b = virar(mover(c.peito, [0, 0.2, -0.02]), Math.PI + i * 0.42);
    m.grupo(0.008).cone(PENA, em(b, [0, 0, 0.13]), em(b, [0, 0.3 - 0.035 * Math.abs(i), 0.3]), 0.06, 0.008, i % 2 ? 0.12 : 0);
  }
}

function papeis({ m, c }: Gente): void {
  for (const [x, giro, y] of [[0.1, 0.25, -0.05], [0.15, -0.15, -0.07]] as const) {
    m.grupo(0).cone(CREME, em(c.lombar, [x - 0.05, 0.13, 0.13]), em(tombar(mover(c.lombar, [x - 0.05, y, 0.14]), giro), [0, -0.07, 0]), 0.034, 0.034);
  }
  m.grupo(0).ovo(VINHO, mover(c.lombar, [0.06, 0.0, 0.178]), [0.022, 0.022, 0.014]);
}
