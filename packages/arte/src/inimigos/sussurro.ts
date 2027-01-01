import { Modelo } from '../modelo.ts';
import { material, trocasDe, type Material } from '../material.ts';
import { base, dobrar, em, inclinar, mis, misV, mover, rumo, som, sub, tombar, uni, vez, virar, type Base, type V3 } from '../vetores.ts';
import { ALMA, fiapo, MORTALHA, VAZIO, VOLTA } from './almas.ts';

/** Sussurro: um resto de gente, so cabeca, boca aberta e maos compridas. Vem em enxame. */
export const ANIMACOES_DO_SUSSURRO = {
  flutuar: 6,
  /** Recua, abre os dedos e a boca. */
  preparar: 2,
  bote: 2,
  /** Desfaz-se. */
  caido: 3,
} as const;
export type AnimacaoDoSussurro = keyof typeof ANIMACOES_DO_SUSSURRO;

const MESMO = { leve: 0.55, luz: 0.06 };
/** Todas frias e palidas: mudam o bastante para o enxame nao parecer copiado. */
const PELES: readonly Material[] = [
  material('#46464f', '#7c7b87 #a9a8b3 #d4d3da #f5f4f6', MESMO),
  material('#5a4560', '#947b9c #c0a8c4 #e2d2e3 #fbf3f8', MESMO),
];
const TRAPOS: readonly Material[] = [
  material('#34343e', '#52515e #777685 #a2a1ae #cccbd3', MESMO),
  material('#432f4b', '#664d6e #8f7396 #b99dbd #dcc8dc', MESMO),
];
const trocasDoTrapo = trocasDe(MORTALHA, TRAPOS);
export const TROCAS_DO_SUSSURRO = trocasDe(ALMA, PELES).map((troca, i) => new Map([...troca, ...trocasDoTrapo[i]!]));

interface Pose {
  altura: number;
  inclinado: number;
  tombo: number;
  queixo: number;
  boca: 0 | 1 | 2;
  /** Maos, a partir do meio dos ombros. A segunda e a direita. */
  maos: readonly [V3, V3];
  /** 1 com os pulsos moles e os dedos pendurados, 0 com a mao esticada. */
  mole: number;
  /** Quanto os dedos abrem. */
  garra: number;
  /** Para onde o corpo se arrasta: 0 pendurado, 1 esticado para tras. */
  arrasto: number;
  /** Quanto o cabelo sobe em vez de cair para tras. */
  cabelo: number;
  onda: number;
  encolhe: number;
}

const espelho = ([x, y, z]: V3): V3 => [-x, y, z];

function poseDo(animacao: AnimacaoDoSussurro, i: number): Pose {
  const f = i / ANIMACOES_DO_SUSSURRO[animacao];
  const s = Math.sin(VOLTA * f);
  const c = Math.cos(VOLTA * f);
  const calma: Pose = {
    altura: 0.72,
    inclinado: 0.22,
    tombo: 0,
    queixo: 0,
    boca: 1,
    maos: [[0.2, 0.02, 0.34], [-0.2, 0.02, 0.34]],
    garra: 0.45,
    mole: 1,
    arrasto: 0.45,
    cabelo: 0.35,
    onda: f,
    encolhe: 1,
  };
  switch (animacao) {
    case 'flutuar':
      return {
        ...calma,
        altura: 0.72 + 0.05 * s,
        tombo: 0.1 * c,
        queixo: 0.08 * s,
        // As maos chegam atrasadas, uma de cada vez
        maos: [[0.23, 0.1 - 0.07 * c, 0.3 + 0.05 * s], [-0.23, 0.05 + 0.07 * c, 0.27 - 0.05 * s]],
      };
    case 'preparar': {
      const mao: V3 = [[0.36, 0.14, 0.1], [0.42, 0.25, 0.02]][i] as unknown as V3;
      return { ...calma, altura: 0.76 + 0.04 * i, inclinado: -0.12 - 0.12 * i, queixo: -0.15, boca: 2, maos: [mao, espelho(mao)], garra: 1, mole: 0, arrasto: 0.05, cabelo: 1 };
    }
    case 'bote': {
      const mao: V3 = [[0.09, 0.02, 0.62], [0.13, -0.16, 0.56]][i] as unknown as V3;
      return { ...calma, altura: 0.68 - 0.08 * i, inclinado: 1.0 - 0.12 * i, queixo: -0.75, boca: 2, maos: [mao, espelho(mao)], garra: 0.7 - 0.5 * i, mole: 0.4 * i, arrasto: 1.1, cabelo: 0, onda: 0.2 * i };
    }
    case 'caido': {
      const mao: V3 = [[0.34, 0.2, 0.22], [0.4, 0.3, 0.05], [0.38, 0.36, 0]][i] as unknown as V3;
      return {
        ...calma,
        altura: 0.84 + 0.12 * i,
        inclinado: -0.5 - 0.1 * i,
        queixo: -0.4,
        boca: 2,
        maos: [mao, espelho(mao)],
        garra: 1,
        mole: 0,
        arrasto: -0.35,
        cabelo: 1.1,
        onda: 0.25 * i,
        encolhe: 1 - 0.12 * i,
      };
    }
  }
}

export function sussurro(animacao: AnimacaoDoSussurro, quadro: number): Modelo {
  const p = poseDo(animacao, quadro);
  const m = new Modelo();
  const k = p.encolhe;
  const peito = tombar(inclinar(base([0, p.altura, 0]), p.inclinado), p.tombo);
  corpo(m, peito, p);
  const cabeca = inclinar(mover(peito, [0, 0.225 * k, 0.05]), p.queixo - 0.3 - p.inclinado * 0.7);
  rosto(m, cabeca, p);
  p.maos.forEach((mao, i) => braco(m, peito, mao, i ? -1 : 1, p));
  return m;
}

/** Ombros estreitos, costelas fundas e nada de pernas: o corpo acaba em tres fiapos. */
function corpo(m: Modelo, peito: Base, p: Pose): void {
  const tras: V3 = rumo(virar(base(), 0), [0, -1.05 + 0.5 * p.arrasto, -0.95 * p.arrasto]);
  const cintura = som(em(peito, [0, -0.12, -0.01]), vez(uni(tras), 0.1));
  m.grupo(0.06)
    .cone(MORTALHA, em(peito, [0.085, 0.07, 0]), em(peito, [-0.085, 0.07, 0]), 0.064, 0.064)
    .cone(MORTALHA, em(peito, [0, 0.03, 0]), cintura, 0.1, 0.064);
  m.grupo(0).cone(ALMA, em(peito, [0, 0.05, 0]), em(peito, [0, 0.19, 0.03]), 0.045, 0.04);
  m.grupo(0.03);
  const fiapos = [[0, 0.52, 0.066, 0], [0.42, 0.36, 0.05, 0.33], [-0.42, 0.4, 0.05, 0.6]] as const;
  for (const [lado, comprimento, grosso, fase] of fiapos) {
    const direcao = som(tras, [lado * 0.55, lado ? 0.12 : 0, -0.1]);
    fiapo(m, MORTALHA, cintura, { direcao, comprimento, grosso, onda: p.onda + fase, balanco: 0.75, partes: 5, luz: -0.05 });
  }
}

function rosto(m: Modelo, cabeca: Base, p: Pose): void {
  const h = (x: number, y: number, z: number) => em(cabeca, [x, y, z]);
  const abre = [0.02, 0.045, 0.085][p.boca]!;
  m.grupo(0.035)
    .ovo(ALMA, mover(cabeca, [0, 0.02, 0]), [0.172, 0.165, 0.16])
    .cone(ALMA, h(0, -0.05, 0.06), h(0, -0.15 - abre, 0.085), 0.115, 0.058);
  // Olhos caidos nas pontas de fora e a boca que nunca fecha
  for (const s of [-1, 1]) {
    const olho = tombar(virar(mover(cabeca, [s * 0.082, 0.005, 0.135]), s * 0.45), s * 0.5);
    m.grupo(0).ovo(VAZIO, olho, [0.054, 0.064, 0.04]);
  }
  m.grupo(0).ovo(VAZIO, inclinar(mover(cabeca, [0, -0.125 - abre * 0.55, 0.138]), 0.1), [0.042, 0.04 + abre * 0.6, 0.036]);
  // Cabelo ralo, que boia como debaixo d'agua
  const mechas = [[0, 0.1, -0.08, 0.42], [0.1, 0.08, -0.07, 0.34], [-0.1, 0.08, -0.07, 0.37], [0.1, -0.04, -0.08, 0.32], [-0.1, -0.04, -0.08, 0.29]] as const;
  mechas.forEach(([x, y, z, comprimento], k) => {
    const direcao = rumo(cabeca, [x * 1.8, mis(0.05, 1, p.cabelo), mis(-1, -0.6, p.cabelo)]);
    m.grupo(0.02);
    fiapo(m, MORTALHA, h(x, y, z), { direcao, comprimento, grosso: 0.056, onda: p.onda + k * 0.23, sobe: 0.55, balanco: 0.8, partes: 5, luz: 0.08 });
  });
}

function braco(m: Modelo, peito: Base, mao: V3, s: 1 | -1, p: Pose): void {
  const ombro = em(peito, [s * 0.115, 0.06, 0]);
  const alvo = em(peito, som(mao, [0, 0.06, 0]));
  const { meio, fim } = dobrar(ombro, alvo, 0.27, 0.29, rumo(peito, [s * 0.9, -0.6, -0.3]));
  m.grupo(0.03).cone(MORTALHA, ombro, misV(ombro, meio, 0.8), 0.048, 0.036);
  m.grupo(0.02).cone(ALMA, misV(ombro, meio, 0.7), meio, 0.026, 0.024).cone(ALMA, meio, fim, 0.025, 0.021);
  // Tira de pano podre pendurada no antebraco
  m.grupo(0.02);
  fiapo(m, MORTALHA, misV(meio, fim, 0.2), { direcao: [0, -1, -0.5 * p.arrasto], comprimento: 0.2, grosso: 0.03, onda: p.onda + s * 0.2, partes: 3, luz: -0.12 });
  const ao = uni(som(vez(uni(sub(fim, meio)), 1 - 0.75 * p.mole), [0, -0.9 * p.mole, 0]));
  const lado = rumo(peito, [1, 0, 0]);
  m.grupo(0.015).cone(ALMA, fim, som(fim, vez(ao, 0.05)), 0.036, 0.034, 0.06);
  for (const k of [-1, 0, 1]) {
    const no = som(som(fim, vez(ao, 0.11)), vez(lado, k * mis(0.03, 0.065, p.garra)));
    const ponta = som(som(no, vez(ao, 0.09)), som(vez(lado, k * 0.025 * p.garra), [0, -0.035, 0]));
    m.cone(ALMA, fim, no, 0.022, 0.018, 0.06).cone(ALMA, no, ponta, 0.018, 0.008, 0.06);
  }
}
