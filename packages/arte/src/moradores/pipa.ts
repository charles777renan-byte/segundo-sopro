import { pose } from '../heroi/poses.ts';
import { COURO, CREME, LATAO, LINHO, MADEIRA } from '../heroi/materiais.ts';
import { aba } from '../heroi/panos.ts';
import { apontar, em, mover, rumo, som, tombar, uni, vez } from '../vetores.ts';
import { cabelo, COSTELETAS, NUCA } from './cabelo.ts';
import { medidas, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { botas, calca, mangas, tronco } from './roupas.ts';
import { AZUL, CASTANHO, OURO_VELHO, TERRA, VINHO } from './tecidos.ts';

/** Pipa, arauto de doze anos: chapéu de gente grande, casaca que sobra e o sino na mão. */
export const pipa: Morador = {
  medidas: medidas(0.68, { cabeca: 0.18, ombro: 0.135 }),
  pose: (s, co) =>
    pose({
      quadril: [0, 0.012 * Math.abs(s), 0],
      inclinacao: -0.1,
      tombo: -0.06 * co,
      giroDaCabeca: 0.1 * s,
      queixo: 0.16,
      peE: [0.13, 0, 0.1, 0],
      peD: [-0.13, 0.02 * Math.max(0, s), -0.04, 0.2],
      maoE: [0.3, -0.3, 0.2],
      // O sino vai de um lado para o outro, por cima do ombro
      maoD: [-0.5 + 0.03 * co, 0.02, 0.16],
      arma: [0.6 * co - 0.25, 1, 0.1],
      lado: 0.9 * co,
      vento: 0.15,
    }),
  vestir(g) {
    const { m, c, p } = g;
    calca(g, TERRA);
    botas(g, COURO, 0.55);
    tronco(g, AZUL, { largo: 1.1 });
    m.grupo(0.02).cone(LINHO, em(c.peito, [0, 0.13, 0.09]), em(c.peito, [0, -0.02, 0.1]), 0.034, 0.02);
    for (const s of [-1, 1]) {
      m.grupo(0.02);
      aba(m, AZUL, mover(c.quadril, [s * 0.06, 0.03, -0.075]), [0.13, 0.13], 0.3, 4, p, { abre: s * 0.15, grosso: 0.018 });
      for (const y of [0.06, -0.02, -0.1]) m.grupo(0).ovo(LATAO, mover(c.peito, [s * 0.065, y, 0.092]), [0.014, 0.014, 0.012]);
    }
    mangas(g, AZUL, { ate: 0.72, grossa: 1.15, boca: 1.5, punho: OURO_VELHO });
    bolsa(g);
    rosto(g, { iris: 'azul', sorriso: true });
    cabelo(g, CASTANHO, [[[-0.2, 0.85, 0.5], [-0.72, 0.32, 0.72], 0.24], [[0.15, 0.85, 0.55], [0.05, 0.28, 0.98], 0.24], [[0.4, 0.8, 0.45], [0.8, 0.35, 0.62], 0.24], ...COSTELETAS, ...NUCA]);
    chapeu(g);
    sino(g);
  },
};

/** Tricórnio dois números maior, com uma pluma. Só a franja segura. */
function chapeu({ m, c, k, p }: Gente): void {
  const r = k.cabeca;
  const b = tombar(mover(c.cabeca, [0, r * 0.72, -r * 0.08]), 0.14);
  const ponta = (a: number) => em(b, [Math.sin(a) * r * 1.75, r * 0.34, Math.cos(a) * r * 1.65]);
  m.grupo(0.03).ovo(VINHO, b, [r * 1.4, r * 0.18, r * 1.35]).ovo(VINHO, mover(b, [0, r * 0.3, 0]), [r * 1.06, r * 0.62, r * 1.02]);
  // Abas viradas para cima, de ponta a ponta, com galão
  const pontas = [0, 2.1, -2.1].map(ponta);
  pontas.forEach((a, i) => {
    const outra = pontas[(i + 1) % 3]!;
    const meio = em(b, rumoDoMeio(i, r));
    m.grupo(0.03).cone(VINHO, a, meio, r * 0.14, r * 0.3).cone(VINHO, meio, outra, r * 0.3, r * 0.14);
    const alto = (v: readonly [number, number, number], quanto: number) => som(v, vez(b.y, quanto));
    m.grupo(0).cone(OURO_VELHO, alto(a, r * 0.14), alto(meio, r * 0.3), 0.016, 0.016).cone(OURO_VELHO, alto(meio, r * 0.3), alto(outra, r * 0.14), 0.016, 0.016);
  });
  const pe = em(b, [r * 0.85, r * 0.5, r * 0.1]);
  m.grupo(0.02).cone(LINHO, pe, em(b, [r * 1.25, r * 1.5, -r * 0.3]), 0.02, 0.045).cone(LINHO, em(b, [r * 1.25, r * 1.5, -r * 0.3]), em(b, [r * (1.5 + 0.2 * p.lado), r * 1.5, -r * 1.25]), 0.045, 0.01);
}

const rumoDoMeio = (i: number, r: number) => {
  const a = 1.05 + i * 2.1;
  return [Math.sin(a) * r * 1.12, r * 0.42, Math.cos(a) * r * 1.08] as const;
};

/** Notícias enroladas dentro de uma bolsa atravessada. */
function bolsa({ m, c }: Gente): void {
  m.grupo(0).cone(COURO, em(c.peito, [-0.1, 0.14, 0.07]), em(c.quadril, [0.12, 0.04, 0.08]), 0.016, 0.016);
  m.grupo(0).caixa(COURO, mover(c.quadril, [0.16, -0.04, 0.02]), [0.045, 0.075, 0.085], 0.02);
  for (const z of [-0.03, 0.035]) m.grupo(0).cone(CREME, em(c.quadril, [0.16, 0.0, z]), em(c.quadril, [0.19, 0.12, z * 1.4]), 0.025, 0.025);
}

/** Cabo para baixo, boca para cima: ele toca por cima da cabeça. */
function sino({ m, c, p }: Gente): void {
  const d = uni(rumo(c.peito, p.arma));
  const b = apontar(c.maoD, d, [1, 0, 0]);
  m.grupo(0).cone(MADEIRA, em(b, [0, -0.07, 0]), em(b, [0, 0.07, 0]), 0.022, 0.022);
  m.grupo(0.02).cone(LATAO, em(b, [0, 0.1, 0]), em(b, [0, 0.15, 0]), 0.045, 0.062).cone(LATAO, em(b, [0, 0.15, 0]), em(b, [0, 0.22, 0]), 0.062, 0.088);
  m.grupo(0).ovo(OURO_VELHO, mover(b, [0, 0.25, 0]), [0.108, 0.022, 0.108]);
  m.grupo(0).ovo(LATAO, mover(b, [-0.05 * p.lado, 0.29, 0]), [0.03, 0.034, 0.03], -0.1);
}
