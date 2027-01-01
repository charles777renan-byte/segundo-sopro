import type { Modelo } from '../modelo.ts';
import { em, inclinar, mover, rumo, som, tombar, virar } from '../vetores.ts';
import type { Esqueleto } from './esqueleto.ts';
import { CREME, FORRO, GIBAO, LATAO, SOPRO } from './materiais.ts';
import { COBRE, COURO_ESCURO, LINHO_CRU, PELE_CRUA } from './materiaisDoBoneco.ts';
import { aba, fita } from './panos.ts';
import type { Vestir } from './peca.ts';
import type { Pose } from './poses.ts';

interface Pano {
  comprimento: number;
  partes: number;
  largura: readonly [number, number];
  solta: number;
  grosso?: number;
  /** Quanto as pontas do lado são mais curtas ou mais compridas que a do meio. */
  lados?: number;
}

/** Três faixas que se fundem em um pano só, presas nas costas. */
function panoDasCostas(m: Modelo, material: typeof FORRO, { peito }: Esqueleto, pose: Pose, pano: Pano): void {
  const { comprimento, partes, largura, solta, grosso = 0.036, lados = 1 } = pano;
  m.grupo(0.14);
  for (const [x, giro, fase] of [[-0.14, -0.35, 0.03], [0, 0, 0], [0.14, 0.35, -0.03]] as const) {
    const comeco = virar(mover(peito, [x, 0.2, -0.2 + Math.abs(x) * 0.15]), giro);
    aba(m, material, comeco, largura, comprimento * (x ? lados : 1), partes, pose, { fase, abre: x * 1.1, grosso, solta });
  }
}

/** Capa de Viagem de linho: curta, crua, com capuz caído e um cordão. */
export const capaDeLinho: Vestir = (m, c, pose) => {
  const { peito } = c;
  panoDasCostas(m, LINHO_CRU, c, pose, { comprimento: 0.62, partes: 3, largura: [0.24, 0.31], solta: 0.9 });
  m.grupo(0.05).ovo(LINHO_CRU, mover(peito, [0, 0.17, -0.05]), [0.205, 0.055, 0.12]);
  // O capuz dobrado nas costas
  m.grupo(0.04)
    .ovo(LINHO_CRU, inclinar(mover(peito, [0, 0.2, -0.17]), 0.5), [0.13, 0.05, 0.085], 0.04)
    .ovo(LINHO_CRU, mover(peito, [0, 0.13, -0.235]), [0.09, 0.08, 0.05], -0.04);
  m.grupo(0).cone(GIBAO, em(peito, [-0.1, 0.19, 0.1]), em(peito, [0.1, 0.19, 0.1]), 0.014, 0.014);
  m.grupo(0).cone(GIBAO, em(peito, [0.03, 0.18, 0.125]), em(peito, [0.045, 0.06, 0.135]), 0.012, 0.014);
};

/** Capa de Viagem de lã: comprida, vinho, com dois broches. É a da amostra que o Charles aprovou. */
export const capaDeLa: Vestir = (m, c, pose) => {
  const { peito } = c;
  panoDasCostas(m, FORRO, c, pose, { comprimento: 0.98, partes: 4, largura: [0.24, 0.36], solta: 0.9 });
  m.grupo(0.05).ovo(FORRO, mover(peito, [0, 0.17, -0.05]), [0.215, 0.06, 0.12]);
  for (const s of [-1, 1]) m.grupo(0).ovo(LATAO, mover(peito, [s * 0.135, 0.185, 0.085]), [0.036, 0.036, 0.024]);
};

/** Capa de Ronda de pele crua: um couro inteiro de bicho, com gola de pelo e a barra em pontas. */
export const capaDePele: Vestir = (m, c, pose) => {
  const { peito } = c;
  m.grupo(0.1);
  for (const [x, giro, comprimento] of [[-0.15, -0.4, 0.4], [0, 0, 0.52], [0.15, 0.4, 0.4]] as const) {
    const comeco = virar(mover(peito, [x, 0.18, -0.2 + Math.abs(x) * 0.2]), giro);
    aba(m, PELE_CRUA, comeco, [0.24, 0.09], comprimento, 4, pose, { fase: x * 0.3, abre: x * 1.4, grosso: 0.036, solta: 0.7 });
  }
  // Gola de pelo: tufos em volta dos ombros
  m.grupo(0.02);
  for (let i = 0; i < 9; i++) {
    const a = -2.0 + 0.5 * i;
    const p = em(peito, [Math.sin(a) * 0.19, 0.185 + 0.02 * (i % 2), -Math.cos(a) * 0.125 - 0.02]);
    m.cone(CREME, p, som(p, rumo(peito, [Math.sin(a) * 0.06, -0.045, -Math.cos(a) * 0.05])), 0.058, 0.026, i % 2 ? -0.06 : 0.03);
  }
  m.grupo(0).cone(CREME, em(peito, [-0.05, 0.16, 0.125]), em(peito, [0.02, 0.13, 0.145]), 0.02, 0.008);
};

/** Capa de Ronda de couro: duas caudas separadas, gola alta e uma ombreira de tiras no ombro do escudo. */
export const capaDeCouro: Vestir = (m, c, pose) => {
  const { peito } = c;
  for (const s of [-1, 1]) {
    m.grupo(0.06);
    const comeco = virar(mover(peito, [s * 0.1, 0.19, -0.19]), s * 0.3);
    aba(m, COURO_ESCURO, comeco, [0.24, 0.2], 0.92, 5, pose, { fase: s * 0.07, abre: s * 0.24, grosso: 0.032, solta: 0.85 });
  }
  m.grupo(0.05).ovo(COURO_ESCURO, mover(peito, [0, 0.165, -0.05]), [0.215, 0.06, 0.125]);
  // Gola que sobe atrás do pescoço
  for (const a of [-0.9, -0.3, 0.3, 0.9]) {
    m.grupo(0.03).ovo(COURO_ESCURO, virar(mover(peito, [Math.sin(a) * 0.15, 0.255, -Math.cos(a) * 0.145]), -a), [0.07, 0.075, 0.022], 0.06);
  }
  // Três tiras de couro que descem pelo ombro esquerdo
  for (const [i, angulo] of [1.15, 0.8, 0.45].entries()) {
    const placa = { ...tombar(peito, -angulo), o: som(c.ombE, rumo(peito, [0.1 - i * 0.032, -0.07 + i * 0.055, 0])) };
    m.grupo(0).ovo(COURO_ESCURO, placa, [0.1 + i * 0.016, 0.04, 0.115 + i * 0.012], i * 0.05);
  }
  m.grupo(0).cone(COBRE, em(peito, [0.11, 0.18, 0.095]), em(peito, [-0.11, 0.18, 0.095]), 0.017, 0.017);
  m.grupo(0).ovo(COBRE, mover(peito, [0.1, 0.175, 0.105]), [0.036, 0.036, 0.022]);
};

/** O cachecol de sempre, com as pontas saindo por cima da capa. */
export const cachecolSobreACapa: Vestir = (m, { peito }, pose) => {
  m.grupo(0.05)
    .ovo(SOPRO, inclinar(mover(peito, [0, 0.235, 0.005]), 0.15), [0.13, 0.05, 0.115])
    .ovo(SOPRO, mover(peito, [0.03, 0.185, 0.09]), [0.07, 0.045, 0.042]);
  m.grupo(0.03);
  fita(m, SOPRO, em(peito, [0.06, 0.24, -0.26]), 0.85, 8, [0.042, 0.034], pose, { luz: 0.06 });
  m.grupo(0.03);
  fita(m, SOPRO, em(peito, [-0.03, 0.24, -0.26]), 0.62, 6, [0.038, 0.028], pose, { fase: 0.28 });
  m.grupo(0.03).cone(SOPRO, em(peito, [0, 0.24, -0.08]), em(peito, [0.015, 0.25, -0.26]), 0.05, 0.045);
};
