import { pose } from '../heroi/poses.ts';
import { CREME, LINHO, MADEIRA } from '../heroi/materiais.ts';
import { apontar, em, misV, mover, rumo, som, sub } from '../vetores.ts';
import { cabelo, espelhadas } from './cabelo.ts';
import { medidas, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { botas, calca, mangas, tronco } from './roupas.ts';
import { AZUL, BRIM, CARVAO, MORENA, PRETO, ROSA } from './tecidos.ts';

/** Lia Moreno, Retornada como quem joga: calça de brim, tênis e um casaco de zíper que ninguém sabe costurar ali. */
export const lia: Morador = {
  medidas: medidas(0.97),
  pose: (s, co) =>
    pose({
      quadril: [0.02, -0.01 + 0.004 * s, 0],
      inclinacao: 0.1,
      tombo: 0.04,
      queixo: -0.06 + 0.03 * s,
      peE: [0.11, 0, 0.12, 0],
      peD: [-0.1, 0, -0.06, 0],
      maoE: [0.1, -0.18, 0.33],
      // A mão corre pela linha e volta
      maoD: [-0.06 + 0.055 * co, -0.14 + 0.02 * s, 0.35],
      lado: 0.4 * s,
    }),
  vestir(g) {
    calca(g, BRIM);
    botas(g, LINHO, 0.82);
    tronco(g, CARVAO, { largo: 0.94 });
    casaco(g);
    mangas(g, ROSA, { ate: 0.82, grossa: 1.14, punho: CREME, pele: MORENA });
    rosto(g, { pele: MORENA, iris: 'castanha' });
    // Cabelo preto na altura do queixo, cheio e com cachos
    cabelo(
      g,
      PRETO,
      [
        ...espelhadas([
          [[0.35, 0.95, 0.3], [1.0, 0.35, 0.5], 0.28],
          [[0.85, 0.5, -0.1], [1.3, -0.4, -0.05], 0.38, 0.5],
          [[0.7, 0.4, -0.4], [1.1, -0.75, -0.4], 0.44, 0.5],
          [[0.3, 0.3, -0.7], [0.5, -0.9, -0.95], 0.46, 0.5],
        ]),
        [[0.1, 0.98, 0.35], [-0.4, 0.62, 0.86], 0.24],
      ],
      { touca: 1.04, fino: 0.22 },
    );
    caderno(g);
  },
};

function casaco({ m, c }: Gente): void {
  m.grupo(0.06)
    .ovo(ROSA, mover(c.peito, [0, 0.05, -0.025]), [0.19, 0.2, 0.125])
    .ovo(ROSA, mover(c.lombar, [0, 0.05, -0.025]), [0.172, 0.15, 0.122]);
  for (const s of [-1, 1]) {
    m.grupo(0.03).cone(ROSA, em(c.peito, [s * 0.1, 0.15, 0.09]), em(c.lombar, [s * 0.105, -0.06, 0.095]), 0.05, 0.055);
    // Os dois lados do zíper
    m.grupo(0).cone(LINHO, em(c.peito, [s * 0.052, 0.15, 0.115]), em(c.lombar, [s * 0.058, -0.07, 0.13]), 0.012, 0.012);
  }
  m.grupo(0.02).ovo(CREME, mover(c.lombar, [0, -0.06, -0.01]), [0.172, 0.028, 0.14]);
  // Capuz caído nas costas
  m.grupo(0.04).ovo(ROSA, mover(c.peito, [0, 0.2, -0.13]), [0.15, 0.09, 0.085], 0.05);
}

function caderno({ m, c }: Gente): void {
  const b = apontar(som(c.maoE, rumo(c.peito, [-0.08, 0.05, 0.02])), rumo(c.peito, [0, 0.85, 0.55]), rumo(c.peito, [1, 0, 0]));
  m.grupo(0).caixa(AZUL, b, [0.115, 0.095, 0.016], 0.006);
  m.grupo(0).caixa(CREME, mover(b, [0, 0, -0.014]), [0.102, 0.083, 0.014], 0.004);
  m.grupo(0).cone(CARVAO, em(b, [0, 0.09, -0.02]), em(b, [0, -0.09, -0.02]), 0.01, 0.01);
  const ponta = misV(c.maoD, b.o, 0.5);
  m.grupo(0).cone(MADEIRA, ponta, som(c.maoD, sub(c.maoD, ponta)), 0.012, 0.014);
}
