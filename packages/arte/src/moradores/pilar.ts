import { LADOS } from '../heroi/corpo.ts';
import { pose } from '../heroi/poses.ts';
import { ACO, COURO, LATAO, MADEIRA } from '../heroi/materiais.ts';
import { em, misV, mover, rumo, som, tombar, virar } from '../vetores.ts';
import { cabelo } from './cabelo.ts';
import { medidas, type Gente, type Morador } from './gente.ts';
import { cicatriz, rosto } from './rosto.ts';
import { botas, cabo, calca, cinto, mangas, tronco } from './roupas.ts';
import { CARVAO, GRISALHO, MORENA, OLIVA, VINHO } from './tecidos.ts';

/** Sargento Pilar: costas retas, gibão acolchoado, uma ombreira velha e a espada de madeira no ombro. */
export const pilar: Morador = {
  medidas: medidas(1.03, { ombro: 0.205 }),
  pose: (s, co) =>
    pose({
      quadril: [0, 0.006 * s, 0],
      inclinacao: -0.08 + 0.01 * s,
      giroDaCabeca: 0.12 * s,
      queixo: 0.05,
      peE: [0.15, 0, 0.06, 0],
      peD: [-0.15, 0, 0.02, 0],
      // Uma mão nas costas; a outra bate a espada no ombro, contando o tempo
      maoE: [0.16, -0.4, -0.2],
      maoD: [-0.27, -0.16, 0.25],
      arma: [-0.12, 0.86 - 0.05 * co, -0.34 - 0.16 * co],
      lado: 0.3 * s,
    }),
  vestir(g) {
    const { m, c } = g;
    calca(g, CARVAO);
    botas(g, COURO, 0.1);
    tronco(g, OLIVA, { largo: 1.06 });
    gibao(g);
    mangas(g, OLIVA, { ate: 0.5, grossa: 1.15 });
    for (const [L] of LADOS) m.grupo(0.02).cone(COURO, misV(c[`cot${L}`], c[`mao${L}`], 0.35), misV(c[`cot${L}`], c[`mao${L}`], 0.85), 0.066, 0.052);
    cinto(g, COURO, LATAO, 1.1);
    // Faixa de sargento, do ombro à cintura
    m.grupo(0).cone(VINHO, em(c.peito, [-0.14, 0.18, 0.08]), em(c.lombar, [0.13, 0.08, 0.12]), 0.034, 0.034);
    ombreira(g);
    rosto(g, { pele: MORENA, iris: 'cinza', olhar: 'severo' });
    cicatriz(g, MORENA, [0.3, -0.35, 0.88], [0.72, -0.6, 0.55]);
    // Cabelo de caserna, raspado dos lados
    cabelo(g, GRISALHO, [
      [[-0.45, 0.9, 0.4], [-0.5, 1.22, 0.55], 0.3, 0],
      [[0, 0.95, 0.45], [0, 1.3, 0.62], 0.32, 0],
      [[0.45, 0.9, 0.4], [0.5, 1.22, 0.55], 0.3, 0],
      [[-0.3, 1, -0.1], [-0.32, 1.3, 0], 0.4, 0],
      [[0.3, 1, -0.1], [0.32, 1.3, 0], 0.4, 0],
    ], { fino: 0.18, touca: 0.97 });
    espadaDeTreino(g);
  },
};

/** Gomos do gibão, costurados de cima a baixo, e a barra curta. */
function gibao({ m, c }: Gente): void {
  for (const x of [-0.105, -0.035, 0.035, 0.105]) {
    m.grupo(0.008).cone(OLIVA, em(c.peito, [x, 0.13, 0.095 - Math.abs(x) * 0.25]), em(c.lombar, [x, 0.06, 0.1 - Math.abs(x) * 0.25]), 0.034, 0.034, 0.05);
  }
  for (let i = 0; i < 8; i++) {
    const b = virar(mover(c.quadril, [0, 0.05, 0]), (Math.PI * 2 * i) / 8);
    m.grupo(0.008).cone(OLIVA, em(b, [0, 0, 0.1]), em(b, [0, -0.16, 0.145]), 0.055, 0.05, i % 2 ? -0.05 : 0.04);
  }
}

/** Só sobrou a da esquerda, com ferrugem. */
function ombreira({ m, c }: Gente): void {
  const b = tombar({ ...c.peito, o: som(c.ombE, rumo(c.peito, [0.02, 0.02, 0])) }, -0.4);
  m.grupo(0).ovo(ACO, mover(b, [0.03, -0.06, 0]), [0.1, 0.05, 0.112], -0.18).ovo(ACO, mover(b, [0, 0.01, 0]), [0.118, 0.08, 0.124], -0.1);
  m.grupo(0).ovo(COURO, mover(b, [0.05, 0.06, 0.06]), [0.034, 0.028, 0.034]);
}

function espadaDeTreino(g: Gente): void {
  const { m, c } = g;
  const no = cabo(g, COURO, c.maoD, c.arma.y, [0.1, 0.08], 0.026);
  m.grupo(0).cone(MADEIRA, em(c.arma, [-0.1, 0.09, 0]), em(c.arma, [0.1, 0.09, 0]), 0.028, 0.028, -0.08);
  m.grupo(0).caixa(MADEIRA, mover(c.arma, [0, 0.47, 0]), [0.046, 0.38, 0.026], 0.018, 0.08).cone(MADEIRA, no(0.8), no(0.9), 0.04, 0.02, 0.08);
}
