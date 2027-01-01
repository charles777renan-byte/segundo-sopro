import { pose } from '../heroi/poses.ts';
import { COURO, LATAO, LINHO, MADEIRA } from '../heroi/materiais.ts';
import { apontar, em, mover, rumo, tombar } from '../vetores.ts';
import { bigode, cabelo, NUCA } from './cabelo.ts';
import { medidas, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { botas, cabo, calca, mangas, tronco } from './roupas.ts';
import { CARVAO, CASTANHO, MOSTARDA, VINHO } from './tecidos.ts';

/** Tobias Quina, leiloeiro: barriga no colete mostarda, bigode de pontas e o martelinho sempre no ar. */
export const tobias: Morador = {
  medidas: medidas(0.97, { ombro: 0.195 }),
  pose: (s, co) =>
    pose({
      quadril: [0, 0.006 * s, 0],
      inclinacao: -0.08,
      tombo: 0.05 * s,
      giroDoQuadril: 0.12,
      giroDaCabeca: -0.1 + 0.12 * s,
      queixo: 0.06,
      peE: [0.15, 0, 0.1, 0],
      peD: [-0.14, 0, -0.06, 0],
      // Um braço chama o lance e o outro marca o tempo com o martelo
      maoE: [0.42, -0.14 + 0.02 * s, 0.24],
      maoD: [-0.34, 0.14 + 0.07 * co, 0.26],
      arma: [0.15, 0.85, 0.5 - 0.45 * co],
      lado: 0.4 * s,
    }),
  vestir(g) {
    const { m, c } = g;
    calca(g, CARVAO, 1.08);
    botas(g, COURO, 0.7);
    tronco(g, LINHO, { largo: 1.08, barriga: 0.11 });
    mangas(g, LINHO, { ate: 0.8, grossa: 1.3, boca: 0.9, punho: VINHO });
    // Colete estufado, com a corrente do relógio
    m.grupo(0.06).ovo(MOSTARDA, mover(c.peito, [0, 0.0, 0.01]), [0.196, 0.2, 0.15]).ovo(MOSTARDA, mover(c.lombar, [0, 0.1, 0.055]), [0.205, 0.2, 0.2]);
    for (const y of [0.0, 0.1, 0.2]) m.grupo(0).ovo(LATAO, mover(c.lombar, [0, y, 0.256 - Math.abs(y - 0.09) * 0.25]), [0.018, 0.018, 0.012]);
    m.grupo(0).cone(LATAO, em(c.lombar, [0.02, 0.1, 0.25]), em(c.lombar, [0.1, 0.04, 0.225]), 0.011, 0.011).cone(LATAO, em(c.lombar, [0.1, 0.04, 0.225]), em(c.lombar, [0.155, 0.09, 0.165]), 0.011, 0.011);
    // Laço no pescoço
    for (const s of [-1, 1]) m.grupo(0.01).cone(VINHO, em(c.peito, [0, 0.19, 0.12]), em(c.peito, [s * 0.1, 0.19 + 0.02 * s, 0.12]), 0.02, 0.046);
    rosto(g, { iris: 'castanha', nariz: 0.7, sorriso: true });
    cabelo(g, CASTANHO, NUCA);
    bigode(g, CASTANHO, 1.05, 0.46, 1.35);
    cartola(g);
    martelinho(g);
  },
};

function cartola({ m, c, k }: Gente): void {
  const r = k.cabeca;
  const aro = tombar(mover(c.cabeca, [0, r * 0.66, -r * 0.06]), 0.12);
  m.grupo(0.01).ovo(CARVAO, aro, [r * 1.45, r * 0.1, r * 1.4]);
  m.grupo(0.01).cone(CARVAO, em(aro, [0, r * 0.15, 0]), em(aro, [0, r * 0.6, 0]), r * 0.86, r * 0.9).caixa(CARVAO, mover(aro, [0, r * 1.0, 0]), [r * 0.86, r * 0.36, r * 0.86], r * 0.3);
  m.grupo(0).ovo(MOSTARDA, mover(aro, [0, r * 0.3, 0]), [r * 0.98, r * 0.16, r * 0.98]);
}

function martelinho(g: Gente): void {
  const { m, c } = g;
  const d = rumo(c.peito, g.p.arma);
  const no = cabo(g, MADEIRA, c.maoD, d, [0.08, 0.24], 0.02);
  const b = apontar(no(0.26), rumo(c.peito, [0, -g.p.arma[2], g.p.arma[1]]), d);
  m.grupo(0).cone(MADEIRA, em(b, [0, -0.085, 0]), em(b, [0, 0.085, 0]), 0.058, 0.058, 0.08);
  for (const s of [-1, 1]) m.grupo(0).cone(LATAO, em(b, [0, s * 0.05, 0]), em(b, [0, s * 0.056, 0]), 0.066, 0.066);
}
