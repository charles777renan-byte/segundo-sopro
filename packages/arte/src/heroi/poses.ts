import { mis, uni, type V3 } from '../vetores.ts';

/** Lado, altura e frente do pé em metros, e o ângulo dele: positivo levanta o calcanhar. */
type Pe = readonly [x: number, y: number, z: number, angulo: number];

/** Ângulos em radianos. As mãos são medidas a partir do meio dos ombros, nos eixos do peito. */
export interface Pose {
  /** Desvio do quadril em relação a ficar de pé. */
  quadril: V3;
  inclinacao: number;
  tombo: number;
  giroDoQuadril: number;
  giroDoPeito: number;
  giroDaCabeca: number;
  queixo: number;
  peE: Pe;
  peD: Pe;
  maoE: V3;
  maoD: V3;
  arma: V3;
  /** Para onde as pernas levam, em relação à mira. */
  rumo: number;
  /** Para onde o corpo vai: o pano sopra para o lado contrário. */
  movimento: number;
  /** De 0, pano pendurado, a 1, pano esticado. */
  vento: number;
  /** Balanço do pano para os lados. */
  lado: number;
  /** Momento da onda do pano, em voltas. */
  onda: number;
}

/** Quantos quadros cada movimento tem em uma direção. A ordem é a da folha. */
export const ANIMACOES = {
  parado: 8,
  /** Oito rumos do passo em relação à mira, com oito quadros cada. */
  correr: 64,
  golpe0: 5,
  recolher0: 2,
  golpe1: 5,
  recolher1: 2,
  corte: 5,
  recolherCorte: 2,
  danca: 2,
  carga: 2,
} as const;
export type Animacao = keyof typeof ANIMACOES;

const VOLTA = Math.PI * 2;
const DE_PE: Pose = {
  quadril: [0, 0, 0],
  inclinacao: 0,
  tombo: 0,
  giroDoQuadril: 0,
  giroDoPeito: 0,
  giroDaCabeca: 0,
  queixo: 0,
  peE: [0.14, 0, 0.2, 0],
  peD: [-0.2, 0, -0.17, 0],
  maoE: [0.27, -0.33, 0.16],
  maoD: [-0.33, -0.36, 0.14],
  arma: [-0.15, -0.42, 0.9],
  rumo: 0,
  movimento: 0,
  vento: 0.2,
  lado: 0,
  onda: 0,
};
const pose = (mudancas: Partial<Pose>): Pose => ({ ...DE_PE, ...mudancas });

/** Respira em guarda, com a ponta da espada baixa. */
function parado(f: number): Pose {
  const s = Math.sin(VOLTA * f);
  const c = Math.cos(VOLTA * f);
  return pose({
    quadril: [0, -0.06 - 0.012 * s, 0],
    inclinacao: 0.12 + 0.02 * s,
    giroDoQuadril: -0.35,
    giroDoPeito: -0.1,
    giroDaCabeca: 0.42,
    queixo: -0.02 - 0.02 * s,
    maoE: [0.27, -0.33 + 0.012 * c, 0.16],
    maoD: [-0.33, -0.36 + 0.012 * c, 0.14],
    lado: 0.25 * s + 0.2,
    onda: f,
  });
}

/** Caminho de um pé em uma passada: frente, altura e ângulo em cada momento. */
const PASSADA: readonly (readonly [t: number, z: number, y: number, angulo: number])[] = [
  [0, 0.4, 0.03, -0.35],
  [0.1, 0.24, 0, 0],
  [0.24, -0.08, 0, 0.05],
  [0.38, -0.4, 0.05, 0.65],
  [0.52, -0.52, 0.3, 1.35],
  [0.7, -0.08, 0.36, 0.75],
  [0.88, 0.38, 0.2, -0.15],
];

/** Curva suave que passa por todos os pontos e fecha o ciclo. */
function peNaPassada(t: number, lado: number): Pe {
  const n = PASSADA.length;
  const u = ((t % 1) + 1) % 1;
  let i = 0;
  while (i < n - 1 && u >= PASSADA[i + 1]![0]) i++;
  const ponto = (j: number) => {
    const [tempo, ...v] = PASSADA[(j + n) % n]!;
    return { tempo: tempo + Math.floor(j / n), v };
  };
  const [p0, p1, p2, p3] = [ponto(i - 1), ponto(i), ponto(i + 1), ponto(i + 2)];
  const trecho = p2.tempo - p1.tempo;
  const k = (u - p1.tempo) / trecho;
  const [z, y, angulo] = [0, 1, 2].map((c) => {
    const m1 = ((p2.v[c]! - p0.v[c]!) / (p2.tempo - p0.tempo)) * trecho;
    const m2 = ((p3.v[c]! - p1.v[c]!) / (p3.tempo - p1.tempo)) * trecho;
    const [k2, k3] = [k * k, k * k * k];
    return (2 * k3 - 3 * k2 + 1) * p1.v[c]! + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * p2.v[c]! + (k3 - k2) * m2;
  }) as [number, number, number];
  return [lado * 0.07, Math.max(0, y), z, angulo];
}

/** Corre para um dos oito rumos sem tirar os olhos da mira. Para trás, as pernas andam ao contrário. */
function correr(rumo: number, f: number): Pose {
  const movimento = ((rumo + 4) % 8) * (Math.PI / 4) - Math.PI;
  const recuando = Math.abs(movimento) > Math.PI / 2 + 0.01;
  const passo = recuando ? -f : f;
  const s = Math.sin(VOLTA * passo);
  const c = Math.cos(VOLTA * passo);
  const amplo = recuando ? 0.75 : 1;
  return pose({
    quadril: [0, 0.035 * Math.cos(2 * VOLTA * (passo - 0.45)) - 0.05, 0],
    inclinacao: recuando ? 0.12 : 0.36 - 0.1 * Math.abs(Math.sin(movimento)),
    tombo: 0.05 * s,
    giroDoQuadril: 0.28 * c * amplo,
    giroDoPeito: -0.62 * c * amplo,
    giroDaCabeca: 0.34 * c * amplo,
    queixo: 0.02 + 0.05 * Math.cos(2 * VOLTA * (passo - 0.3)),
    peD: peNaPassada(passo, -1),
    peE: peNaPassada(passo + 0.5, 1),
    maoD: [-0.31, -0.27 + 0.05 * c, -0.1 - 0.16 * c],
    maoE: [0.24 + 0.05 * c, -0.24 + 0.1 * Math.abs(c), 0.06 + 0.3 * c],
    arma: [-0.3, -0.05 + 0.1 * c, -0.95],
    rumo: recuando ? movimento - Math.sign(movimento || 1) * Math.PI : movimento,
    movimento,
    vento: 1,
    lado: 0.1 * s,
    onda: f,
  });
}

// ---------- Golpes. Dois quadros de preparo, o acerto no terceiro, e o corpo segura no fim.
const DIREITA_PARA_ESQUERDA: readonly Pose[] = [
  pose({
    quadril: [0, -0.14, -0.1],
    inclinacao: 0.05,
    tombo: -0.05,
    giroDoQuadril: -0.75,
    giroDoPeito: -0.75,
    giroDaCabeca: 1.3,
    peD: [-0.22, 0, -0.24, 0],
    peE: [0.13, 0, 0.2, 0],
    maoD: [-0.3, 0.02, -0.26],
    maoE: [0.16, -0.12, 0.3],
    arma: [-0.45, 0.55, -0.75],
    vento: 0.12,
    lado: -0.2,
  }),
  pose({
    quadril: [0, -0.16, -0.12],
    inclinacao: 0.05,
    tombo: -0.06,
    giroDoQuadril: -0.85,
    giroDoPeito: -0.95,
    giroDaCabeca: 1.55,
    peD: [-0.22, 0, -0.24, 0],
    peE: [0.13, 0.06, 0.26, -0.2],
    maoD: [-0.29, 0.03, -0.28],
    maoE: [0.14, -0.1, 0.33],
    arma: [-0.35, 0.35, -0.86],
    vento: 0.12,
    lado: -0.35,
    onda: 0.1,
  }),
  pose({
    quadril: [0, -0.2, 0.16],
    inclinacao: 0.3,
    tombo: 0.02,
    giroDoQuadril: -0.15,
    giroDoPeito: -0.05,
    giroDaCabeca: 0.2,
    peD: [-0.2, 0.02, -0.42, 0.5],
    peE: [0.12, 0, 0.48, 0],
    maoD: [-0.2, -0.08, 0.46],
    maoE: [0.3, -0.2, -0.05],
    arma: [-0.5, 0.02, 0.86],
    vento: 0.75,
    lado: 0.5,
    onda: 0.3,
  }),
  pose({
    quadril: [0, -0.22, 0.22],
    inclinacao: 0.36,
    tombo: 0.05,
    giroDoQuadril: 0.25,
    giroDoPeito: 0.45,
    giroDaCabeca: -0.45,
    queixo: 0.02,
    peD: [-0.18, 0.05, -0.46, 0.75],
    peE: [0.12, 0, 0.5, 0],
    maoD: [0.16, -0.12, 0.46],
    maoE: [0.3, -0.22, -0.18],
    arma: [0.95, -0.05, 0.3],
    vento: 0.9,
    lado: 0.9,
    onda: 0.45,
  }),
  pose({
    quadril: [0, -0.21, 0.21],
    inclinacao: 0.32,
    tombo: 0.05,
    giroDoQuadril: 0.42,
    giroDoPeito: 0.8,
    giroDaCabeca: -0.85,
    queixo: 0.02,
    peD: [-0.18, 0.05, -0.44, 0.7],
    peE: [0.12, 0, 0.5, 0],
    maoD: [0.31, -0.1, 0.26],
    maoE: [0.28, -0.25, -0.2],
    arma: [0.65, 0.08, -0.75],
    vento: 0.5,
    lado: 0.6,
    onda: 0.6,
  }),
];

const ESQUERDA_PARA_DIREITA: readonly Pose[] = [
  pose({
    quadril: [0, -0.2, 0.14],
    inclinacao: 0.22,
    tombo: 0.05,
    giroDoQuadril: 0.5,
    giroDoPeito: 0.85,
    giroDaCabeca: -1,
    peD: [-0.18, 0.02, -0.36, 0.45],
    peE: [0.13, 0, 0.4, 0],
    maoD: [0.28, -0.04, 0.24],
    maoE: [0.27, -0.2, 0.1],
    arma: [0.6, 0.3, -0.75],
    vento: 0.3,
    lado: 0.3,
  }),
  pose({
    quadril: [0, -0.22, 0.12],
    inclinacao: 0.2,
    tombo: 0.07,
    giroDoQuadril: 0.6,
    giroDoPeito: 0.95,
    giroDaCabeca: -1.2,
    peD: [-0.18, 0, -0.34, 0.3],
    peE: [0.13, 0, 0.38, 0],
    maoD: [0.27, -0.02, 0.22],
    maoE: [0.25, -0.16, 0.16],
    arma: [0.5, 0.32, -0.8],
    vento: 0.18,
    lado: 0.15,
    onda: 0.1,
  }),
  pose({
    quadril: [0, -0.2, 0.22],
    inclinacao: 0.28,
    tombo: 0,
    giroDoQuadril: 0.15,
    giroDoPeito: 0.15,
    giroDaCabeca: -0.25,
    peD: [-0.18, 0.03, -0.46, 0.6],
    peE: [0.13, 0, 0.5, 0],
    maoD: [-0.02, -0.06, 0.5],
    maoE: [0.32, -0.16, -0.1],
    arma: [0.5, 0.04, 0.86],
    vento: 0.75,
    lado: -0.5,
    onda: 0.3,
  }),
  pose({
    quadril: [0, -0.21, 0.24],
    inclinacao: 0.3,
    tombo: -0.05,
    giroDoQuadril: -0.25,
    giroDoPeito: -0.35,
    giroDaCabeca: 0.5,
    peD: [-0.18, 0.05, -0.46, 0.75],
    peE: [0.13, 0, 0.52, 0],
    maoD: [-0.42, -0.04, 0.3],
    maoE: [0.36, -0.12, -0.12],
    arma: [-0.95, 0.05, 0.3],
    vento: 0.9,
    lado: -0.9,
    onda: 0.45,
  }),
  pose({
    quadril: [0, -0.19, 0.2],
    inclinacao: 0.26,
    tombo: -0.05,
    giroDoQuadril: -0.4,
    giroDoPeito: -0.55,
    giroDaCabeca: 0.85,
    peD: [-0.18, 0.04, -0.44, 0.65],
    peE: [0.13, 0, 0.5, 0],
    maoD: [-0.47, -0.04, 0.04],
    maoE: [0.34, -0.14, -0.02],
    arma: [-0.75, 0.12, -0.65],
    vento: 0.5,
    lado: -0.6,
    onda: 0.6,
  }),
];

/** Corte que avança: dispara rente ao chão e abre os braços em um arco largo. */
const AVANCO: readonly Pose[] = [
  pose({
    quadril: [0, -0.2, 0.06],
    inclinacao: 0.55,
    giroDoQuadril: -0.45,
    giroDoPeito: -0.6,
    giroDaCabeca: 0.95,
    queixo: 0.2,
    peD: [-0.16, 0.12, -0.48, 1],
    peE: [0.12, 0, 0.38, 0],
    maoD: [-0.36, -0.14, -0.22],
    maoE: [0.18, -0.1, 0.34],
    arma: [-0.45, 0.02, -0.9],
    vento: 1,
    onda: 0,
  }),
  pose({
    quadril: [0, -0.24, 0.12],
    inclinacao: 0.6,
    giroDoQuadril: -0.55,
    giroDoPeito: -0.8,
    giroDaCabeca: 1.25,
    queixo: 0.24,
    peD: [-0.16, 0.05, -0.55, 0.9],
    peE: [0.12, 0, 0.46, 0],
    maoD: [-0.4, -0.1, -0.22],
    maoE: [0.14, -0.06, 0.38],
    arma: [-0.6, 0.12, -0.78],
    vento: 1,
    onda: 0.2,
  }),
  pose({
    quadril: [0, -0.28, 0.28],
    inclinacao: 0.42,
    giroDoQuadril: -0.05,
    giroDoPeito: 0,
    giroDaCabeca: 0.05,
    queixo: 0.12,
    peD: [-0.18, 0.05, -0.56, 0.8],
    peE: [0.13, 0, 0.58, 0],
    maoD: [-0.14, 0, 0.5],
    maoE: [0.36, -0.08, -0.12],
    arma: [-0.45, 0.06, 0.88],
    vento: 1,
    lado: 0.5,
    onda: 0.4,
  }),
  pose({
    quadril: [0, -0.28, 0.3],
    inclinacao: 0.38,
    tombo: 0.05,
    giroDoQuadril: 0.4,
    giroDoPeito: 0.7,
    giroDaCabeca: -0.85,
    queixo: 0.1,
    peD: [-0.18, 0.06, -0.56, 0.85],
    peE: [0.13, 0, 0.58, 0],
    maoD: [0.24, 0, 0.4],
    maoE: [0.38, -0.06, -0.2],
    arma: [0.98, 0.12, 0.1],
    vento: 1,
    lado: 0.9,
    onda: 0.55,
  }),
  pose({
    quadril: [0, -0.25, 0.27],
    inclinacao: 0.3,
    tombo: 0.05,
    giroDoQuadril: 0.5,
    giroDoPeito: 0.85,
    giroDaCabeca: -1.05,
    queixo: 0.06,
    peD: [-0.18, 0.05, -0.54, 0.75],
    peE: [0.13, 0, 0.56, 0],
    maoD: [0.32, 0.04, 0.2],
    maoE: [0.36, -0.1, -0.2],
    arma: [0.6, 0.42, -0.68],
    vento: 0.6,
    lado: 0.6,
    onda: 0.7,
  }),
];

/** Dança: o corpo gira pelas direções da folha; aqui só a ponta dos pés e o pano mudam. */
const GIRANDO: readonly Pose[] = [0, 1].map((q) =>
  pose({
    quadril: [0, -0.16, 0],
    inclinacao: 0.16,
    tombo: 0.08,
    giroDoQuadril: 0.1,
    giroDoPeito: 0.2,
    giroDaCabeca: 0.1,
    peD: q ? [-0.2, 0, -0.16, 0.3] : [-0.26, 0.12, -0.24, 0.9],
    peE: q ? [0.2, 0.08, 0.2, -0.2] : [0.1, 0, 0.12, 0.1],
    maoD: [-0.1, -0.06, 0.5],
    maoE: [0.42, -0.04, -0.2],
    arma: [0.15, 0, 0.98],
    // As costas vão para a direita enquanto ele gira para a esquerda: o pano fica para trás
    movimento: -Math.PI / 4,
    vento: 0.95,
    lado: q ? 0.2 : -0.1,
    onda: q * 0.5,
  }),
);

/** Carga: ombro na frente, espada recolhida. */
const INVESTINDO: readonly Pose[] = [0.02, 0.52].map((t, q) =>
  pose({
    quadril: [0, -0.2, 0.05],
    inclinacao: 0.62,
    giroDoQuadril: -0.35,
    giroDoPeito: -0.55,
    giroDaCabeca: 0.8,
    queixo: 0.3,
    peD: peNaPassada(t, -1),
    peE: peNaPassada(t + 0.5, 1),
    maoD: [-0.3, -0.24, -0.2],
    maoE: [0.1, -0.12, 0.3],
    arma: [-0.25, -0.05, -0.96],
    vento: 1,
    lado: q ? 0.15 : -0.15,
    onda: q * 0.5,
  }),
);

const GUARDA = parado(0);

function misturar(a: Pose, b: Pose, t: number): Pose {
  const chaves = Object.keys(a) as (keyof Pose)[];
  const mistura = chaves.map((chave) => {
    const [de, para] = [a[chave], b[chave]];
    if (typeof de === 'number') return [chave, mis(de, para as number, t)];
    return [chave, de.map((v, i) => mis(v, (para as readonly number[])[i]!, t))];
  });
  const pronta = Object.fromEntries(mistura) as Pose;
  return { ...pronta, arma: uni(pronta.arma) };
}

/** Volta para a guarda passando a lâmina por baixo, e não através do corpo. */
function recolher(fim: Pose, i: number): Pose {
  const meio = { ...misturar(fim, GUARDA, 0.5), arma: uni([Math.sign(fim.arma[0]) * 0.5, -0.45, 0.6]), vento: 0.4 };
  return i === 0 ? meio : misturar(meio, GUARDA, 0.6);
}

export function poseDo(animacao: Animacao, i: number): Pose {
  switch (animacao) {
    case 'parado':
      return parado(i / ANIMACOES.parado);
    case 'correr':
      return correr(Math.floor(i / 8), (i % 8) / 8);
    case 'golpe0':
      return DIREITA_PARA_ESQUERDA[i]!;
    case 'recolher0':
      return recolher(DIREITA_PARA_ESQUERDA[4]!, i);
    case 'golpe1':
      return ESQUERDA_PARA_DIREITA[i]!;
    case 'recolher1':
      return recolher(ESQUERDA_PARA_DIREITA[4]!, i);
    case 'corte':
      return AVANCO[i]!;
    case 'recolherCorte':
      return recolher(AVANCO[4]!, i);
    case 'danca':
      return GIRANDO[i]!;
    case 'carga':
      return INVESTINDO[i]!;
  }
}
