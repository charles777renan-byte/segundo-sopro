import { LADOS } from '../heroi/corpo.ts';
import { pose } from '../heroi/poses.ts';
import { ACO, LATAO, LINHO, MADEIRA } from '../heroi/materiais.ts';
import { apontar, em, misV, mover, rumo, som, tombar, virar, type V3 } from '../vetores.ts';
import { medidas, naCabeca, type Gente, type Morador } from './gente.ts';
import { cabo, calca, tronco } from './roupas.ts';
import { AZUL, CARVAO } from './tecidos.ts';

/** O guarda do Portão da Rainha: quem guarda a porta de Isaure não mostra o rosto nem abaixa a alabarda. */
export const isaure: Morador = {
  medidas: medidas(1.05, { ombro: 0.215 }),
  pose: (s, co) =>
    pose({
      quadril: [0, 0.006 * s, 0],
      inclinacao: -0.05 + 0.008 * s,
      queixo: 0.04,
      // Só os olhos andam, e o elmo um pouco com eles
      giroDaCabeca: 0.1 * co,
      peE: [0.11, 0, 0.03, 0],
      peD: [-0.11, 0, 0.03, 0],
      maoE: [0.27, -0.42, -0.02],
      maoD: [-0.36, -0.1, 0.24],
      lado: 0.5 * s,
      vento: 0.1,
    }),
  vestir(g) {
    calca(g, CARVAO);
    armadura(g);
    elmo(g);
    alabarda(g);
  },
};

function armadura(g: Gente): void {
  const { m, c } = g;
  tronco(g, AZUL);
  for (const [L, s] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    m.grupo(0.04).cone(ACO, misV(joelho, tornozelo, 0.1), tornozelo, 0.085, 0.064).cone(ACO, em(pe, [0, -0.02, -0.02]), em(pe, [0, -0.045, 0.15]), 0.062, 0.045);
    m.grupo(0).ovo(LATAO, { ...pe, o: som(joelho, rumo(pe, [0, 0, 0.03])) }, [0.07, 0.075, 0.055]);
    const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
    m.grupo(0.04).cone(AZUL, ombro, cotovelo, 0.078, 0.06);
    m.grupo(0.02).cone(ACO, misV(cotovelo, mao, 0.1), misV(cotovelo, mao, 0.85), 0.07, 0.055).ovo(ACO, { ...c.peito, o: mao }, [0.055, 0.058, 0.055]);
    // Ombreiras redondas de gala, com friso dourado
    const b = tombar({ ...c.peito, o: som(ombro, rumo(c.peito, [s * 0.025, 0.02, 0])) }, -s * 0.45);
    m.grupo(0).ovo(LATAO, mover(b, [0, -0.035, 0]), [0.128, 0.05, 0.128]);
    m.grupo(0).ovo(AZUL, mover(b, [0, 0.015, 0]), [0.118, 0.085, 0.118], 0.05);
  }
  // Peitoral azul com a coroa de Valdória, e a saia curta de placas
  m.grupo(0.04).ovo(AZUL, mover(c.peito, [0, 0.045, 0.03]), [0.172, 0.18, 0.125], 0.05);
  m.grupo(0).cone(LATAO, em(c.peito, [-0.11, 0.16, 0.115]), em(c.peito, [0.11, 0.16, 0.115]), 0.016, 0.016);
  for (const x of [-0.045, 0, 0.045]) m.grupo(0).cone(LATAO, em(c.peito, [x * 0.8, 0.0, 0.155]), em(c.peito, [x * 1.2, 0.065, 0.158]), 0.017, 0.01);
  m.grupo(0).ovo(LATAO, mover(c.lombar, [0, 0.07, 0]), [0.158, 0.03, 0.138]);
  for (let i = 0; i < 8; i++) {
    const b = virar(mover(c.quadril, [0, 0.04, 0]), (Math.PI * 2 * i) / 8 + 0.39);
    m.grupo(0).cone(i % 2 ? LINHO : AZUL, em(b, [0, 0, 0.1]), em(b, [0, -0.25, 0.165]), 0.055, 0.05);
  }
  capa(g);
}

/** Pregas de cima a baixo, que se abrem na barra. */
function capa({ m, c, p }: Gente): void {
  m.grupo(0.02);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) / 3;
    const ondula = 0.025 * Math.sin(Math.PI * 2 * (p.onda + i * 0.23));
    const meio = em(c.lombar, [x * 0.17, 0.0, -0.17]);
    const fim: V3 = em(c.quadril, [x * 0.24 + 0.02 * p.lado, -0.72, -0.24 + ondula]);
    const luz = i % 2 ? -0.1 : 0.05;
    m.cone(AZUL, em(c.peito, [x * 0.14, 0.17, -0.11]), meio, 0.036, 0.042, luz).cone(AZUL, meio, fim, 0.042, 0.05, luz);
  }
}

/** Elmo fechado com uma fenda e um penacho branco que ondula. */
function elmo(g: Gente): void {
  const { m, c, k, p } = g;
  const r = k.cabeca;
  const h = naCabeca(g);
  m.grupo(0.03)
    .ovo(ACO, mover(c.cabeca, [0, r * 0.15, 0]), [r * 0.96, r * 1.02, r * 1.0])
    .cone(ACO, h(0, -0.2, 0.15), h(0, -0.75, 0.3), r * 0.85, r * 0.55);
  m.grupo(0).cone(ACO, h(0, 0.25, 0.85), h(0, -0.72, 1.0), r * 0.12, r * 0.07, 0.1);
  m.grupo(0);
  const noAro = (a: number): V3 => h(Math.sin(a) * 1.0, 0.36, Math.cos(a) * 1.04);
  for (let i = -4; i < 4; i++) m.cone(LATAO, noAro(i * 0.34), noAro((i + 1) * 0.34), 0.02, 0.02);
  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.4, 0.06, 0.9),
      normal: rumo(c.cabeca, [s * 0.45, 0, 0.9]),
      folga: 0.14,
      minimo: 0.2,
      cores: { K: CARVAO.linha },
      desenho: (frente) => (frente < 0.6 ? ['KK'] : ['KKKK']),
    });
  }
  m.grupo(0.03);
  const penas = [[0, 1.1, 0.5], [0, 1.55, 0.25], [0, 1.75, -0.3], [0, 1.5, -0.95], [0, 0.85, -1.45], [0, 0.1, -1.6]] as const;
  penas.slice(1).forEach((ponto, i) => {
    const [x, y, z] = penas[i]!;
    const onda = 0.1 * Math.sin(Math.PI * 2 * (p.onda - i * 0.2)) * (i / 4);
    m.cone(LINHO, h(x + onda * 0.8, y, z), h(ponto[0] + onda, ponto[1], ponto[2]), r * (0.2 + 0.06 * Math.min(i, 2)), r * (i === 4 ? 0.08 : 0.3));
  });
}

function alabarda(g: Gente): void {
  const { m, c } = g;
  const alto = c.maoD[1];
  const no = cabo(g, MADEIRA, c.maoD, [0, 1, 0], [alto - 0.03, 1.15], 0.024);
  const b = apontar(no(0.92), [0, 1, 0], rumo(c.peito, [-0.9, 0, 0.9]));
  m.grupo(0).cone(LATAO, no(0.68), no(0.76), 0.036, 0.036);
  m.grupo(0.01)
    .cone(ACO, no(1.05), no(1.5), 0.042, 0.004)
    .caixa(ACO, mover(b, [0.11, 0.0, 0]), [0.085, 0.07, 0.016], 0.01)
    .cone(ACO, em(b, [0.19, -0.14, 0]), em(b, [0.23, 0, 0]), 0.014, 0.03)
    .cone(ACO, em(b, [0.23, 0, 0]), em(b, [0.19, 0.16, 0]), 0.03, 0.01)
    .cone(ACO, em(b, [-0.02, 0, 0]), em(b, [-0.2, -0.05, 0]), 0.045, 0.006);
  // Flâmula amarrada abaixo da lâmina
  for (const s of [-1, 1]) m.grupo(0.01).cone(AZUL, no(0.72), som(no(0.56), [s * 0.05 + 0.03 * g.p.lado, -0.04, -0.06]), 0.02, 0.035);
}
