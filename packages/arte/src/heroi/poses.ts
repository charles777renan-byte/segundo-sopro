import { escalar, mis, uni, type V3 } from '../vetores.ts';
import { tronco } from './esqueleto.ts';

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
  /** Para onde aponta a lâmina, o cajado ou a ponta de cima do arco, nos eixos do peito. */
  arma: V3;
  /** Para onde o arco atira, nos eixos do peito. */
  frente: V3;
  /** 1 com a corda na mão direita, 0 com ela solta. */
  puxada: number;
  /** Quanto o corpo inteiro já rolou para a frente. */
  cambalhota: number;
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

/** Quantos quadros um movimento tem em uma direção, e a pose de cada um. */
export interface Movimento {
  quadros: number;
  pose(i: number): Pose;
}
export type Movimentos = Readonly<Record<string, Movimento>>;

export const VOLTA = Math.PI * 2;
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
  frente: [0, 0, 1],
  puxada: 0,
  cambalhota: 0,
  rumo: 0,
  movimento: 0,
  vento: 0.2,
  lado: 0,
  onda: 0,
};
export const pose = (mudancas: Partial<Pose>): Pose => ({ ...DE_PE, ...mudancas });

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
export function peNaPassada(t: number, lado: number): Pe {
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

/**
 * Anda para um dos oito rumos sem tirar os olhos da mira. As mãos dependem da arma.
 * O giro diz para onde o tronco está virado: as pernas andam ao contrário quando isso torce menos o corpo.
 */
export function andar(rumo: number, f: number, maos: (c: number) => Partial<Pose>, giro = 0): Pose {
  const movimento = ((rumo + 4) % 8) * (Math.PI / 4) - Math.PI;
  const contrario = movimento - Math.sign(movimento || 1) * Math.PI;
  const recuando = Math.abs(contrario - giro) < Math.abs(movimento - giro) - 0.01;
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
    rumo: recuando ? contrario : movimento,
    movimento,
    vento: 1,
    lado: 0.1 * s,
    onda: f,
    ...maos(c),
  });
}

/** O que a parte de cima do corpo faz, medido em relação à mira, e não ao peito. */
export interface Cima {
  /** Para onde o tronco fica virado. Zero é de frente para a mira. */
  giro: number;
  inclinacao?: number;
  queixo?: number;
  maoE: V3;
  maoD: V3;
  arma: V3;
  frente?: V3;
  puxada?: number;
}

/** Põe a parte de cima em cima de umas pernas: serve parado e andando, e a mira nunca sai do lugar. */
export function mirar(pernas: Pose, { giro, inclinacao = 0.05, queixo = 0, maoE, maoD, arma, ...resto }: Cima): Pose {
  const { frente = [0, 0, 1], puxada = 0 } = resto;
  const giroDoPeito = giro - pernas.giroDoQuadril - pernas.rumo * 0.2;
  const virada: Pose = { ...pernas, inclinacao, queixo, giroDoPeito, giroDaCabeca: -giro + pernas.rumo * 0.2, puxada };
  const { peito } = tronco(virada);
  const noPeito = (v: V3): V3 => [escalar(v, peito.x), escalar(v, peito.y), escalar(v, peito.z)];
  return {
    ...virada,
    maoE: noPeito(maoE),
    maoD: noPeito(maoD),
    arma: noPeito(uni(arma)),
    frente: noPeito(uni(frente)),
  };
}

/** De três em três: as mãos em cada momento do passo. Os rumos vêm um depois do outro. */
export function mirarAndando(i: number, cimas: readonly Cima[]): Pose {
  const cima = cimas[i % 3]!;
  const passo = Math.floor(i / 3);
  return mirar(andar(Math.floor(passo / 8), (passo % 8) / 8, () => ({}), cima.giro), cima);
}

export function misturar(a: Pose, b: Pose, t: number): Pose {
  const chaves = Object.keys(a) as (keyof Pose)[];
  const mistura = chaves.map((chave) => {
    const [de, para] = [a[chave], b[chave]];
    if (typeof de === 'number') return [chave, mis(de, para as number, t)];
    return [chave, de.map((v, i) => mis(v, (para as readonly number[])[i]!, t))];
  });
  const pronta = Object.fromEntries(mistura) as Pose;
  return { ...pronta, arma: uni(pronta.arma) };
}
