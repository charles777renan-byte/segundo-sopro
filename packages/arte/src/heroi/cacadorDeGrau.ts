import { em, inclinar, misV, mover, rumo, som, sub, vez, virar, type V3 } from '../vetores.ts';
import { LADOS } from './corpo.ts';
import { CORPO } from './esqueleto.ts';
import { CREME, COURO, GIBAO, LATAO, LINHO, MADEIRA, MUSGO } from './materiais.ts';
import { LINHO_CRU, PELE_CRUA } from './materiaisDoBoneco.ts';
import { aba } from './panos.ts';
import type { Vestir } from './peca.ts';

/** Colete de Trilha: camisa de linho solta, colete de pele crua aberto na frente e a aljava na cintura. */
export const coleteDeTrilha: Record<'cima' | 'baixo', Vestir> = {
  cima(m, c) {
    const { peito } = c;
    m.grupo(0.06)
      .ovo(LINHO_CRU, mover(peito, [0, -0.13, 0]), [0.126, 0.11, 0.1])
      .ovo(LINHO_CRU, mover(peito, [0, 0.05, 0.005]), [0.155, 0.18, 0.112]);
    // Duas metades de pele que não se fecham
    for (const s of [-1, 1]) {
      m.grupo(0.05)
        .ovo(PELE_CRUA, mover(peito, [s * 0.082, 0.05, -0.012]), [0.096, 0.175, 0.128])
        .ovo(PELE_CRUA, mover(peito, [s * 0.072, -0.14, -0.008]), [0.084, 0.1, 0.118]);
      // Gola de pelo por cima dos ombros
      m.grupo(0.03).cone(CREME, em(peito, [s * 0.06, 0.21, -0.09]), em(peito, [s * 0.13, 0.17, 0.05]), 0.055, 0.05)
        .cone(CREME, em(peito, [s * 0.13, 0.17, 0.05]), em(peito, [s * 0.07, 0.07, 0.115]), 0.05, 0.026);
    }
    m.grupo(0).cone(COURO, em(peito, [-0.05, 0.02, 0.13]), em(peito, [0.05, 0.02, 0.13]), 0.012, 0.012);
    for (const [L] of LADOS) {
      const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
      const no = (t: number) => misV(cotovelo, mao, t);
      m.grupo(0.05).cone(LINHO_CRU, ombro, cotovelo, 0.07, 0.066).cone(LINHO_CRU, cotovelo, no(0.45), 0.064, 0.07);
      m.grupo(0).cone(COURO, no(0.5), no(0.88), 0.05, 0.045);
      m.grupo(0).ovo(COURO, { ...peito, o: mao }, [0.048, 0.052, 0.048]);
    }
  },
  baixo(m, { quadril, lombar }, pose) {
    m.grupo(0.05).ovo(LINHO_CRU, mover(quadril, [0, 0.03, 0]), [0.134, 0.115, 0.108]);
    for (const s of [-1, 1]) {
      for (const z of [0.05, -0.075]) {
        m.grupo(0.03);
        aba(m, LINHO_CRU, virar(mover(quadril, [s * 0.07, 0, z]), s * 0.25), [0.14, 0.17], 0.15, 2, pose, { fase: s * 0.08, abre: s * 0.25, solta: 0.4 });
      }
    }
    m.grupo(0).ovo(MUSGO, mover(lombar, [0, 0.05, 0]), [0.15, 0.045, 0.122]);
    // A ponta da faixa pende de um lado
    m.grupo(0.02);
    aba(m, MUSGO, mover(quadril, [0.1, 0.06, 0.1]), [0.07, 0.05], 0.22, 3, pose, { abre: 0.15, solta: 0.4 });
    // Aljava curta atrás do quadril direito, deitada
    const [boca, fundo] = [em(quadril, [-0.2, 0.15, -0.13]), em(quadril, [-0.07, -0.13, -0.17])];
    const eixo = sub(boca, fundo);
    m.grupo(0.02).cone(COURO, fundo, boca, 0.042, 0.056);
    m.grupo(0).cone(CREME, boca, som(boca, vez(eixo, 0.08)), 0.064, 0.064);
    for (const d of [[-0.02, 0, 0.02], [0.02, 0.01, -0.01]] as const) {
      const pe = som(boca, rumo(quadril, d));
      m.grupo(0).cone(MADEIRA, pe, som(pe, vez(eixo, 0.4)), 0.012, 0.012);
      m.grupo(0).cone(LINHO, som(pe, vez(eixo, 0.24)), som(pe, vez(eixo, 0.5)), 0.02, 0.028);
    }
  },
};

/** Gorro de Trilha: bico na frente, abas viradas para cima e uma pena comprida, presa na faixa. */
export const gorroDeTrilha: Vestir = (m, { cabeca: c }, pose) => {
  const r = CORPO.cabeca;
  const tremor = 0.08 * Math.sin(Math.PI * 2 * pose.onda);
  const sopro = pose.vento * 0.4 * Math.max(0, Math.cos(pose.movimento));
  const chapeu = inclinar(mover(c, [0, r * 0.62, -r * 0.06]), -0.12);
  const h = (x: number, y: number, z: number): V3 => em(chapeu, [x * r, y * r, z * r]);
  m.grupo(0.04)
    .ovo(MUSGO, chapeu, [r * 1.3, r * 0.12, r * 1.35])
    .cone(MUSGO, h(0, 0, 0.7), h(0, -0.05, 2.1), r * 0.55, r * 0.06);
  for (const s of [-1, 1]) {
    m.grupo(0.03)
      .cone(MUSGO, h(s * 0.72, 0.1, 0.85), h(s * 1.22, 0.42, -0.1), r * 0.1, r * 0.17, 0.06)
      .cone(MUSGO, h(s * 1.22, 0.42, -0.1), h(s * 0.6, 0.5, -1.2), r * 0.17, r * 0.15, 0.06);
  }
  m.grupo(0.05)
    .cone(MUSGO, h(0, 0.15, -0.08), h(0, 0.7, -0.2), r * 0.94, r * 0.66)
    .cone(MUSGO, h(0, 0.95, 0.35), h(0, 1.2, -0.6), r * 0.3, r * 0.4);
  m.grupo(0.01);
  const naFaixa = (i: number): V3 => h(Math.sin((i * Math.PI) / 6) * 1.02, 0.36, -0.1 + Math.cos((i * Math.PI) / 6) * 1.02);
  for (let i = 0; i < 12; i++) m.cone(GIBAO, naFaixa(i), naFaixa(i + 1), r * 0.15, r * 0.15);
  // A pena encosta na copa até a metade e só a ponta voa: na corrida, ela não se solta do chapéu
  const [pe, meio, ponta] = [
    h(0.92, 0.34, 0.22),
    h(1.0, 0.98, -0.42 - sopro * 0.25),
    h(0.96, 1.42 + tremor - sopro * 0.5, -1.35 - sopro * 1.1),
  ];
  m.grupo(0.02).cone(CREME, pe, meio, r * 0.2, r * 0.27).cone(CREME, meio, ponta, r * 0.27, r * 0.04);
  m.grupo(0).ovo(LATAO, { ...c, o: h(1.02, 0.38, 0.24) }, [0.038, 0.038, 0.038]);
};

/** Botas de Trilha: cano curto de couro e tiras de pano enroladas até o joelho. */
export const botasDeTrilha: Vestir = (m, c) => {
  for (const [L] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    const no = (t: number) => misV(joelho, tornozelo, t);
    for (let i = 0; i < 4; i++) {
      const t = 0.2 + i * 0.14;
      m.grupo(0).cone(LINHO_CRU, no(t), no(t + 0.13), 0.074 - i * 0.003, 0.07 - i * 0.004, i % 2 ? -0.14 : 0.04);
    }
    m.grupo(0.04)
      .cone(COURO, no(0.76), tornozelo, 0.064, 0.056)
      .cone(COURO, em(pe, [0, -0.022, -0.02]), em(pe, [0, -0.048, 0.13]), 0.055, 0.042);
    m.grupo(0).cone(PELE_CRUA, no(0.7), no(0.82), 0.076, 0.072);
  }
};
