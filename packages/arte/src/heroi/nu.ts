import { em, misV, mover } from '../vetores.ts';
import { LADOS } from './corpo.ts';
import { CALCA, PELE } from './materiais.ts';
import { LINHO_CRU } from './materiaisDoBoneco.ts';
import type { Vestir } from './peca.ts';

/** Camisa de baixo, para quem não veste peito: a tela de criação começa assim. */
export const camisa: Vestir = (m, c) => {
  const { peito, quadril } = c;
  m.grupo(0.09)
    .ovo(LINHO_CRU, mover(quadril, [0, 0.03, 0]), [0.13, 0.11, 0.1])
    .ovo(LINHO_CRU, mover(peito, [0, 0.05, 0]), [0.155, 0.18, 0.105]);
  for (const [L] of LADOS) {
    const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
    m.grupo(0.05).cone(LINHO_CRU, ombro, misV(ombro, cotovelo, 0.72), 0.066, 0.06);
    m.grupo(0.03)
      .cone(PELE, misV(ombro, cotovelo, 0.6), cotovelo, 0.048, 0.044)
      .cone(PELE, cotovelo, misV(cotovelo, mao, 0.9), 0.044, 0.035)
      .ovo(PELE, { ...peito, o: mao }, [0.046, 0.05, 0.046]);
  }
};

/** Pés descalços, com a calça até o tornozelo. */
export const descalco: Vestir = (m, c) => {
  for (const [L] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    m.grupo(0.03).cone(CALCA, misV(joelho, tornozelo, 0.2), misV(joelho, tornozelo, 0.82), 0.067, 0.056);
    m.grupo(0.03)
      .cone(PELE, misV(joelho, tornozelo, 0.75), tornozelo, 0.04, 0.038)
      .cone(PELE, em(pe, [0, -0.032, -0.03]), em(pe, [0, -0.055, 0.11]), 0.04, 0.032);
  }
};
