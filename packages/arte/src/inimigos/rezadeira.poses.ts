import type { V3 } from '../vetores.ts';

export const ANIMACOES_DA_REZADEIRA = {
  parado: 4,
  andar: 12,
  /** Braços erguidos e o rosário no ar, em laço, enquanto levanta um morto. */
  cantar: 4,
  ferido: 1,
  caido: 3,
} as const;
export type AnimacaoDaRezadeira = keyof typeof ANIMACOES_DA_REZADEIRA;

export interface PoseDaRezadeira {
  /** Altura da cintura. */
  altura: number;
  /** Quanto as costas se curvam para a frente. */
  curva: number;
  tombo: number;
  queixo: number;
  /** Mãos em relação ao meio dos ombros, sem acompanhar a curva das costas. */
  maoDaVela: V3;
  maoDoRosario: V3;
  /** Tamanho da chama: zero apagada. */
  chama: number;
  boca: 0 | 1;
  /** Momento da passada, em voltas. */
  passo: number;
  /** 0 parada, 1 andando. */
  anda: number;
  /** O rosário flutua em arco entre as mãos. */
  noAr: boolean;
  /** De 0, véu pendurado, a 1, véu soprado para trás. */
  vento: number;
  lado: number;
  onda: number;
}

const VOLTA = Math.PI * 2;

const CALMA: PoseDaRezadeira = {
  altura: 0.84,
  curva: 0.62,
  tombo: 0,
  queixo: -0.1,
  maoDaVela: [0.2, -0.16, 0.42],
  maoDoRosario: [-0.25, -0.24, 0.36],
  chama: 1,
  boca: 0,
  passo: 0,
  anda: 0,
  noAr: false,
  vento: 0.1,
  lado: 0,
  onda: 0,
};

export function poseDaRezadeira(animacao: AnimacaoDaRezadeira, i: number): PoseDaRezadeira {
  const f = i / ANIMACOES_DA_REZADEIRA[animacao];
  const s = Math.sin(VOLTA * f);
  const c = Math.cos(VOLTA * f);
  switch (animacao) {
    case 'parado':
      return { ...CALMA, altura: 0.84 + 0.008 * s, curva: 0.62 + 0.03 * s, chama: 1 + 0.12 * c, boca: i % 2 ? 1 : 0, lado: 0.25 * s, onda: f };
    case 'andar':
      // Passo miúdo e arrastado: ela balança de um lado para o outro
      return {
        ...CALMA,
        altura: 0.825 + 0.028 * Math.cos(2 * VOLTA * (f - 0.25)),
        curva: 0.72 + 0.04 * Math.cos(2 * VOLTA * (f - 0.05)),
        tombo: 0.1 * s,
        maoDaVela: [0.2, -0.12 + 0.02 * c, 0.44],
        maoDoRosario: [-0.26, -0.24, 0.34 + 0.07 * c],
        chama: 1 + 0.15 * Math.sin(2 * VOLTA * f),
        passo: f,
        anda: 1,
        vento: 0.5,
        lado: 0.5 * s,
        onda: f,
      };
    case 'cantar':
      return {
        ...CALMA,
        altura: 0.88 + 0.012 * s,
        curva: 0.06 - 0.05 * s,
        tombo: 0.05 * c,
        queixo: -0.42,
        maoDaVela: [0.42 + 0.02 * c, 0.44 + 0.03 * s, 0.12],
        maoDoRosario: [-0.42 + 0.02 * c, 0.44 - 0.03 * s, 0.12],
        chama: 1.75 + 0.25 * c,
        boca: 1,
        noAr: true,
        vento: 0.65,
        lado: 0.35 * s,
        onda: f,
      };
    case 'ferido':
      return {
        ...CALMA,
        altura: 0.8,
        curva: -0.18,
        tombo: 0.16,
        queixo: -0.5,
        maoDaVela: [0.42, 0.12, 0.3],
        maoDoRosario: [-0.46, 0.06, 0.24],
        chama: 0.45,
        boca: 1,
        vento: -0.35,
        lado: 0.6,
        onda: 0.3,
      };
    case 'caido':
      // O terceiro quadro não tem corpo de pé: é o monte de pano
      return {
        ...CALMA,
        altura: [0.62, 0.34, 0.1][i]!,
        curva: [0.1, 1.05, 1.4][i]!,
        tombo: [0.14, 0.22, 0.3][i]!,
        queixo: [-0.6, 0.1, 0][i]!,
        maoDaVela: [[0.4, 0.15, 0.25], [0.34, -0.3, 0.42], [0, 0, 0]][i] as unknown as V3,
        maoDoRosario: [[-0.42, 0.05, 0.2], [-0.4, -0.3, 0.3], [0, 0, 0]][i] as unknown as V3,
        chama: 0,
        boca: 1,
        vento: [-0.3, 0.2, 0][i]!,
        onda: 0.25 * i,
      };
  }
}
