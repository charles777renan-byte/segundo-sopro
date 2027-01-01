import { andar, firmar, pose, VOLTA, type Movimentos, type Passada, type Pose } from '../heroi/poses.ts';
import { quadros } from './ossos.ts';

/** Pés bem abertos: é muito peso em cima deles. */
const FIRME: Partial<Pose> = { peE: [0.24, 0, 0.1, 0], peD: [-0.24, 0, -0.1, 0] };

/** Torce tudo para a direita, com o machado atrás dele. */
const TORCIDO: Partial<Pose> = {
  quadril: [-0.06, -0.12, -0.06],
  inclinacao: 0.12,
  tombo: 0.06,
  giroDoQuadril: -0.4,
  giroDoPeito: -0.75,
  giroDaCabeca: 1.0,
  peE: [0.28, 0, 0.24, 0],
  peD: [-0.28, 0, -0.2, 0],
  maoD: [-0.42, -0.24, 0.2],
  arma: [-0.95, 0.12, -0.3],
  lado: -0.2,
};

/** Machado lá em cima. É a Sentença: dura três segundos, e ele treme. */
const SENTENCIANDO: Partial<Pose> = {
  quadril: [0, -0.05, -0.1],
  inclinacao: -0.16,
  queixo: -0.25,
  peE: [0.27, 0, 0.26, 0],
  peD: [-0.27, 0, -0.24, 0],
  maoD: [-0.1, 0.5, 0.12],
  arma: [0.06, 0.94, -0.34],
  vento: 0.2,
};

const CRAVADO: Partial<Pose> = {
  quadril: [0, -0.24, 0.12],
  inclinacao: 0.95,
  queixo: 0.1,
  peE: [0.3, 0, 0.4, 0],
  peD: [-0.3, 0.02, -0.36, 0.5],
  maoD: [-0.06, -0.05, 0.66],
  arma: [0, 0.16, 0.98],
  vento: 0.7,
};

const DE_JOELHOS: Partial<Pose> = {
  quadril: [0, -0.43, 0],
  inclinacao: 0.28,
  queixo: -0.35,
  peE: [0.2, 0.03, -0.42, 1.25],
  peD: [-0.2, 0.03, -0.42, 1.25],
  maoE: [0.26, -0.56, 0.34],
  maoD: [-0.26, -0.56, 0.34],
  vento: 0.05,
};

/** Anda sem correr: sempre com um pé no chão, e o corpo desce em cima do que pousou. */
export const ARRASTO: Passada = {
  metros: 1.6,
  apoio: 0.5,
  pouso: 0.38,
  abertura: 0.065,
  impulso: 0.55,
  ar: [
    [0.6, -0.34, 0.1, 0.65],
    [0.72, -0.06, 0.13, 0.35],
    [0.85, 0.24, 0.12, 0],
    [0.94, 0.38, 0.05, -0.2],
  ],
  altura: [-0.055, 0.03, 0.3, 0.05],
};

export const CARRASCO = {
  parado: {
    quadros: 4,
    pose(i) {
      // As duas mãos na ponta do cabo, a lâmina no chão, a cabeça baixa: respira fundo
      const s = Math.sin((VOLTA * i) / 4);
      const c = Math.cos((VOLTA * i) / 4);
      return pose({
        ...FIRME,
        quadril: [0, -0.03 - 0.01 * s, 0],
        inclinacao: 0.1 + 0.022 * s,
        queixo: -0.12 - 0.03 * c,
        maoD: [-0.03, -0.29 - 0.012 * s, 0.42],
        arma: [-0.02, -0.99, -0.02],
        lado: 0.2 * s,
        onda: i / 4,
      });
    },
  },
  andar: {
    quadros: 12,
    pose(i) {
      // Arrasta o machado atrás de si, e o peso passa de um pé para o outro
      const f = i / 12;
      const p = andar(ARRASTO, 0, f, (c) => ({
        maoE: [0.4, -0.66 + 0.04 * c, 0.1 + 0.2 * c],
        maoD: [-0.4, -0.68, -0.04 - 0.03 * c],
      }));
      const aberto = ([x, y, z, a]: Pose['peE']): Pose['peE'] => [x * 2.9, y, z, a];
      const pesado: Pose = {
        ...p,
        quadril: [-0.055 * Math.sin(VOLTA * (f + 0.02)), p.quadril[1], 0],
        peE: aberto(p.peE),
        peD: aberto(p.peD),
        inclinacao: 0.28 + 0.05 * Math.cos(2 * VOLTA * (f - 0.08)),
        giroDoPeito: p.giroDoPeito * 0.75,
        queixo: -0.1,
        tombo: p.tombo * 1.4,
        vento: 0.35,
      };
      return firmar(pesado, { arma: [-0.16, -0.52, -0.84] });
    },
  },
  prepararCorte: quadros(
    { ...TORCIDO, giroDoPeito: -0.45, giroDaCabeca: 0.7, inclinacao: 0.06, maoD: [-0.4, -0.3, 0.28], arma: [-0.85, -0.1, 0.3] },
    { ...TORCIDO, onda: 0.3 },
  ),
  corte: quadros(
    {
      quadril: [0, -0.18, 0.1],
      inclinacao: 0.28,
      giroDoQuadril: 0.05,
      giroDoPeito: 0.1,
      giroDaCabeca: -0.1,
      peE: [0.3, 0, 0.32, 0],
      peD: [-0.28, 0.02, -0.3, 0.3],
      maoD: [-0.08, -0.26, 0.58],
      arma: [-0.2, -0.05, 0.98],
      vento: 0.9,
      lado: 0.8,
      onda: 0.2,
    },
    {
      quadril: [0.04, -0.2, 0.12],
      inclinacao: 0.3,
      tombo: -0.06,
      giroDoQuadril: 0.35,
      giroDoPeito: 0.55,
      giroDaCabeca: -0.75,
      peE: [0.3, 0, 0.32, 0],
      peD: [-0.28, 0.04, -0.32, 0.6],
      maoD: [0.2, -0.26, 0.5],
      arma: [0.86, 0, 0.45],
      vento: 0.9,
      lado: 1,
      onda: 0.45,
    },
    {
      quadril: [0.05, -0.14, 0.06],
      inclinacao: 0.2,
      tombo: -0.05,
      giroDoQuadril: 0.45,
      giroDoPeito: 0.65,
      giroDaCabeca: -0.95,
      peE: [0.28, 0, 0.24, 0],
      peD: [-0.26, 0.02, -0.26, 0.4],
      maoD: [0.34, -0.28, 0.36],
      arma: [0.92, 0.12, -0.35],
      vento: 0.5,
      lado: 0.6,
      onda: 0.7,
    },
  ),
  prepararSentenca: quadros(
    { ...SENTENCIANDO, inclinacao: 0.12, queixo: -0.1, quadril: [0, -0.16, 0], maoD: [-0.16, -0.05, 0.52], arma: [-0.1, 0.8, 0.55] },
    SENTENCIANDO,
    { ...SENTENCIANDO, inclinacao: -0.2, tombo: 0.02, maoD: [-0.1, 0.52, 0.1], arma: [0.08, 0.92, -0.4], lado: 0.3, onda: 0.3 },
    { ...SENTENCIANDO, inclinacao: -0.18, tombo: -0.02, maoD: [-0.1, 0.51, 0.12], arma: [0.04, 0.94, -0.36], lado: -0.3, onda: 0.6 },
  ),
  sentenca: quadros(
    { ...CRAVADO, lado: 0.3, onda: 0.2 },
    { ...CRAVADO, quadril: [0, -0.28, 0.12], inclinacao: 1.0, vento: 0.3, onda: 0.5 },
    { ...CRAVADO, quadril: [0, -0.16, 0.04], inclinacao: 0.72, maoD: [-0.08, -0.16, 0.6], arma: [0, -0.16, 0.98], vento: 0.15, onda: 0.8 },
  ),
  cordas: quadros(
    {
      ...FIRME,
      quadril: [0, -0.1, -0.06],
      inclinacao: -0.06,
      tombo: 0.1,
      giroDoPeito: 0.55,
      giroDaCabeca: -0.5,
      peE: [0.26, 0, -0.1, 0],
      peD: [-0.26, 0, 0.14, 0],
      maoE: [0.52, 0.34, -0.2],
      maoD: [-0.52, -0.3, 0.16],
      arma: [0, 1, 0],
      vento: 0.15,
    },
    {
      ...FIRME,
      quadril: [0, -0.16, 0.12],
      inclinacao: 0.4,
      giroDoPeito: -0.35,
      giroDaCabeca: 0.3,
      peE: [0.26, 0, 0.42, 0],
      peD: [-0.26, 0.02, -0.28, 0.4],
      maoE: [0.16, -0.02, 0.72],
      maoD: [-0.54, -0.2, -0.1],
      arma: [0.02, 0.92, -0.38],
      vento: 0.7,
      lado: -0.5,
      onda: 0.3,
    },
    {
      ...FIRME,
      quadril: [0, -0.14, 0.02],
      inclinacao: 0.2,
      giroDoPeito: -0.1,
      giroDaCabeca: 0.1,
      peE: [0.26, 0, 0.34, 0],
      peD: [-0.26, 0, -0.24, 0.1],
      maoE: [0.24, -0.2, 0.6],
      maoD: [-0.54, -0.26, 0.04],
      arma: [0, 0.98, -0.18],
      vento: 0.3,
      onda: 0.6,
    },
  ),
  plateia: quadros(
    { ...FIRME, inclinacao: 0.02, queixo: 0.05, maoE: [0.6, -0.2, 0.24], maoD: [-0.6, -0.2, 0.2], arma: [0, 1, 0] },
    { ...FIRME, inclinacao: -0.24, queixo: 0.22, maoE: [0.72, 0.2, 0.12], maoD: [-0.72, 0.14, 0.1], arma: [0.1, 0.97, 0.2], lado: 0.3, onda: 0.3 },
    { ...FIRME, inclinacao: -0.28, queixo: 0.26, maoE: [0.72, 0.25, 0.08], maoD: [-0.72, 0.17, 0.08], arma: [0.1, 0.96, 0.25], lado: -0.3, onda: 0.6 },
  ),
  ajoelhado: quadros(DE_JOELHOS, { ...DE_JOELHOS, inclinacao: 0.34, queixo: -0.42, lado: 0.2, onda: 0.5 }),
  caido: quadros(
    { ...DE_JOELHOS, inclinacao: 0.55, tombo: 0.14, queixo: -0.5, maoE: [0.34, -0.66, 0.16], maoD: [-0.3, -0.66, 0.2] },
    { ...DE_JOELHOS, quadril: [0, -0.45, 0.02], inclinacao: 1.2, tombo: 0.2, queixo: -0.2, maoE: [0.46, -0.2, 0.44], maoD: [-0.4, -0.3, 0.5] },
    {
      giroDaCabeca: 0.6,
      peE: [0.22, 0.02, -0.04, 1],
      peD: [-0.2, 0.1, 0.02, 1],
      maoE: [0.52, 0.42, 0.04],
      maoD: [-0.56, -0.36, 0.04],
      cambalhota: 1.5,
      vento: 0,
    },
  ),
} satisfies Movimentos;
export type AnimacaoDoCarrasco = keyof typeof CARRASCO;

/** Como ele segura o machado em cada movimento. */
export interface Pegada {
  /** Quanto do cabo sobra atrás da mão direita, em metros. */
  tras: number;
  /** Giro do gume em volta do cabo: zero é para onde a batida desce. */
  gume: number;
  /** Onde a mão esquerda segura, a partir da direita. Sem isso, ela fica livre. */
  esquerda?: number;
}

/** No fim da luta ele larga o machado: ajoelhado e caído, não há nada nas mãos. */
export const PEGADAS: Readonly<Partial<Record<AnimacaoDoCarrasco, Pegada>>> = {
  parado: { tras: 0.1, gume: 1.0, esquerda: 0.02 },
  andar: { tras: 0.12, gume: 0.35 },
  prepararCorte: { tras: 0.75, gume: 1.5, esquerda: -0.6 },
  corte: { tras: 0.55, gume: 1.5, esquerda: -0.42 },
  prepararSentenca: { tras: 0.75, gume: 0, esquerda: -0.6 },
  sentenca: { tras: 0.6, gume: 0, esquerda: -0.48 },
  cordas: { tras: 1.2, gume: -0.7 },
  plateia: { tras: 1.45, gume: -0.9 },
};
