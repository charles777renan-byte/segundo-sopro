export const ANIMACOES_DO_LOBO = {
  parado: 4,
  correr: 12,
  /** Abaixa a frente e mostra os dentes: é o aviso do bote. */
  preparar: 2,
  bote: 2,
  caido: 3,
} as const;
export type AnimacaoDoLobo = keyof typeof ANIMACOES_DO_LOBO;

export interface PoseDoLobo {
  /** Momento do galope, em voltas. */
  passo: number;
  /** 0 com as patas paradas, 1 no galope inteiro. */
  galope: number;
  /** Altura do meio do tronco. */
  altura: number;
  /** Positivo abaixa a frente do corpo. */
  inclinado: number;
  /** Positivo arqueia o lombo, com as patas juntas embaixo; negativo estica. */
  curva: number;
  estica: number;
  /** Positivo abaixa o pescoço e a cabeça. */
  pescoco: number;
  cabeca: number;
  olharDeLado: number;
  boca: number;
  /** Altura da cauda: 0 pendurada, 1 na linha do lombo. */
  cauda: number;
  /** Quanto o pelo do lombo se eriça. */
  ericado: number;
  /** De 0 a 1: quanto o ar deita os fiapos para trás. */
  vento: number;
  /** Momento da onda dos fiapos, em voltas. */
  onda: number;
  /** Tombado para o lado, em radianos. */
  rolado: number;
  /** De 0 a 1: patas soltas, sem apoio. */
  solto: number;
  /** Patas da frente e de trás quando soltas: altura e frente. */
  frente: readonly [y: number, z: number];
  tras: readonly [y: number, z: number];
  /** De 0 a 1: quanto dele já virou névoa. */
  desfeito: number;
}

const VOLTA = Math.PI * 2;

const CALMO: PoseDoLobo = {
  passo: 0,
  galope: 0,
  altura: 0.76,
  inclinado: -0.05,
  curva: 0.1,
  estica: 1,
  pescoco: 0.35,
  cabeca: 0.25,
  olharDeLado: 0,
  boca: 0,
  cauda: 0.35,
  ericado: 0.35,
  vento: 0.35,
  onda: 0,
  rolado: 0,
  solto: 0,
  frente: [-0.4, 0.5],
  tras: [-0.4, -0.5],
  desfeito: 0,
};

export function poseDoLobo(animacao: AnimacaoDoLobo, i: number): PoseDoLobo {
  const f = i / ANIMACOES_DO_LOBO[animacao];
  const s = Math.sin(VOLTA * f);
  const c = Math.cos(VOLTA * f);
  switch (animacao) {
    case 'parado':
      // Cabeça baixa, de tocaia: só o ombro sobe e desce
      return { ...CALMO, onda: f, altura: 0.75 + 0.012 * s, pescoco: 0.62 + 0.05 * s, cabeca: 0.12, olharDeLado: 0.12 * c };
    case 'correr':
      // No começo ele chega esticado e a frente pousa; no meio, encolhe com as patas juntas embaixo
      return {
        ...CALMO,
        passo: f,
        onda: f,
        galope: 1,
        altura: 0.72 + 0.055 * Math.cos(VOLTA * (f + 0.09)) + 0.03 * Math.cos(2 * VOLTA * (f - 0.4)),
        inclinado: 0.19 * s,
        curva: 0.04 - 0.38 * c,
        estica: 0.98 + 0.13 * c,
        pescoco: 0.7 - 0.16 * s,
        cabeca: 0.2,
        boca: 0.35,
        cauda: 0.82 + 0.12 * c,
        ericado: 0.25,
        vento: 1,
      };
    case 'preparar':
      return {
        ...CALMO,
        altura: 0.62 - 0.05 * i,
        inclinado: 0.3 + 0.08 * i,
        curva: 0.15,
        estica: 0.9 - 0.04 * i,
        pescoco: 0.3,
        cabeca: -0.12,
        boca: 0.7 + 0.3 * i,
        cauda: 1.25 + 0.15 * i,
        ericado: 1,
        vento: 0.1,
        onda: 0.3 * i,
      };
    case 'bote':
      return {
        ...CALMO,
        altura: 1.02 - 0.12 * i,
        inclinado: -0.22 + 0.34 * i,
        curva: -0.3,
        estica: 1.16,
        pescoco: 0.62,
        cabeca: -0.2 + 0.1 * i,
        boca: 1.25 - 0.35 * i,
        cauda: 1,
        ericado: 0.5,
        vento: 1.1,
        onda: 0.3 * i,
        solto: 1,
        frente: [[-0.12, 0.62], [-0.42, 0.56]][i] as [number, number],
        tras: [[-0.5, -0.55], [-0.3, -0.72]][i] as [number, number],
      };
    case 'caido': {
      const [altura, inclinado, rolado, curva] = [[0.82, -0.62, 0.3, -0.3], [0.36, 0.05, 1.2, 0.3], [0.17, 0.02, 1.5, 0.35]][i] as [
        number,
        number,
        number,
        number,
      ];
      return {
        ...CALMO,
        altura,
        inclinado,
        rolado,
        curva,
        pescoco: [0.05, 0.35, 0.85][i]!,
        cabeca: [-0.75, -0.2, 0.05][i]!,
        boca: [1.1, 0.7, 0.35][i]!,
        cauda: [0.6, 0.9, 0.8][i]!,
        ericado: 0.6,
        onda: 0.3 * i,
        solto: 1,
        frente: [[-0.2, 0.5], [-0.42, 0.42], [-0.5, 0.28]][i] as [number, number],
        tras: [[-0.5, -0.4], [-0.52, -0.2], [-0.5, -0.1]][i] as [number, number],
        desfeito: [0.1, 0.45, 1][i]!,
      };
    }
  }
}
