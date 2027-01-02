import type { V3 } from '../vetores.ts';
import {
  andar,
  arrancar,
  correr as aCorrida,
  firmar,
  frear,
  mirar,
  mirarAndando,
  misturar,
  nosRumos,
  PASSOS_DA_CORRIDA,
  pose,
  QUADROS_DA_FREADA,
  QUADROS_DO_ARRANQUE,
  TROTE,
  VOLTA,
  type Cima,
  type Maos,
  type Movimentos,
  type Pose,
} from './poses.ts';

/** Atento, de lado para a mira, com o arco baixo na mão esquerda. */
function parado(f: number): Pose {
  const s = Math.sin(VOLTA * f);
  const c = Math.cos(VOLTA * f);
  const pernas = pose({
    quadril: [0, -0.05 - 0.012 * s, 0],
    giroDoQuadril: -0.4,
    peE: [0.12, 0, 0.18, 0],
    peD: [-0.2, 0, -0.18, 0],
    lado: 0.25 * s + 0.2,
    onda: f,
  });
  return mirar(pernas, {
    giro: -0.45,
    inclinacao: 0.1 + 0.02 * s,
    queixo: -0.02 * s,
    maoE: [0.24, -0.36 + 0.012 * c, 0.3],
    maoD: [-0.27, -0.42 + 0.012 * c, 0.08],
    arma: [0.35, 0.75, 0.55],
    frente: [0.45, -0.55, 0.7],
  });
}

const correndo: Maos = (c) => ({
  maoE: [0.3, -0.36, 0.08 + 0.05 * c],
  maoD: [-0.23 - 0.05 * c, -0.29 - 0.05 * c, 0.07 - 0.17 * c],
  cotovelos: 0.45,
});
/** O arco vai ao lado do corpo, apontado para a frente, e quase não balança. */
const AO_LADO = { arma: [0.14, 0.3, 0.94], frente: [0.55, -0.8, 0.2] } satisfies Record<string, V3>;
const correr = (rumo: number, f: number): Pose => firmar(aCorrida(rumo, f, correndo), AO_LADO);
/** Mais devagar, sem voo: é a passada do desertor. */
export const trotar = (f: number): Pose => firmar(andar(TROTE, 0, f, correndo), AO_LADO);
const sair = (rumo: number, i: number): Pose => firmar(arrancar(rumo, i, correndo), AO_LADO);
function parar(rumo: number, i: number): Pose {
  const p = frear(rumo, i, () => ({ maoE: [0.32, -0.3, 0.24], maoD: [-0.38, -0.22, 0.12] }), GUARDA);
  return firmar(p, { arma: [0.22 + 0.04 * i, 0.42 + 0.1 * i, 0.84 - 0.1 * i], frente: [0.5, -0.7, 0.4 + 0.1 * i] });
}

/** Com o peito de lado, andar para a esquerda é andar de costas. */
const GIRO_DAS_PERNAS = -0.5;

/** Encaixa a flecha, puxa até o rosto, solta, e a mão já volta para a aljava. */
const TIRO: readonly Cima[] = [
  { giro: -0.8, maoE: [0.08, -0.04, 0.52], maoD: [0, -0.05, 0.24], arma: [0.12, 1, 0.05], puxada: 1 },
  { giro: -1.1, inclinacao: 0, maoE: [0.05, 0.02, 0.66], maoD: [-0.03, 0.04, 0.03], arma: [0.1, 1, 0], puxada: 1 },
  { giro: -1.2, inclinacao: 0.02, maoE: [0.08, 0.03, 0.66], maoD: [-0.16, 0.06, -0.24], arma: [0.08, 0.95, 0.3] },
  { giro: -1.15, inclinacao: 0.04, maoE: [0.1, 0, 0.62], maoD: [-0.24, 0.04, -0.3], arma: [0.06, 0.86, 0.5] },
  { giro: -0.95, inclinacao: 0.06, maoE: [0.12, -0.05, 0.56], maoD: [-0.2, 0.12, -0.2], arma: [0.1, 0.95, 0.3] },
];
const PERNAS_DO_TIRO: readonly Partial<Pose>[] = [
  { quadril: [0, -0.1, -0.02], vento: 0.25, onda: 0 },
  { quadril: [0, -0.13, -0.06], vento: 0.2, onda: 0.1 },
  { quadril: [0, -0.12, 0.02], vento: 0.7, lado: 0.5, onda: 0.3 },
  { quadril: [0, -0.11, 0.02], vento: 0.6, lado: 0.4, onda: 0.45 },
  { quadril: [0, -0.1, 0], vento: 0.35, lado: 0.2, onda: 0.6 },
];
const tiro = (i: number): Pose =>
  mirar(
    pose({ giroDoQuadril: -0.6, peE: [0.1, 0, 0.27, 0], peD: [-0.17, 0, -0.28, 0.1], ...PERNAS_DO_TIRO[i] }),
    TIRO[i]!,
  );

/** Temporal: agacha, puxa para o céu e solta. As flechas caem longe dali. */
const PARA_O_CEU: readonly Cima[] = [
  { giro: -0.8, inclinacao: 0.25, queixo: 0, maoE: [0.1, -0.05, 0.46], maoD: [0, -0.1, 0.18], arma: [0.12, 1, 0.1], puxada: 1 },
  {
    giro: -0.95,
    inclinacao: -0.22,
    queixo: 0.45,
    maoE: [0.08, 0.5, 0.4],
    maoD: [-0.03, -0.03, 0],
    arma: [0.05, 0.68, -0.73],
    frente: [0, 0.73, 0.68],
    puxada: 1,
  },
  {
    giro: -1.05,
    inclinacao: -0.28,
    queixo: 0.5,
    maoE: [0.08, 0.5, 0.4],
    maoD: [-0.22, -0.02, -0.26],
    arma: [0.05, 0.85, -0.5],
    frente: [0, 0.5, 0.85],
  },
  {
    giro: -1,
    inclinacao: -0.22,
    queixo: 0.45,
    maoE: [0.1, 0.46, 0.42],
    maoD: [-0.28, -0.1, -0.24],
    arma: [0.05, 0.92, -0.35],
    frente: [0, 0.35, 0.92],
  },
  {
    giro: -0.85,
    inclinacao: -0.08,
    queixo: 0.25,
    maoE: [0.14, 0.25, 0.5],
    maoD: [-0.28, -0.22, -0.12],
    arma: [0.08, 0.98, 0],
  },
];
const PERNAS_DO_TEMPORAL: readonly Partial<Pose>[] = [
  { quadril: [0, -0.24, -0.02], vento: 0.2 },
  { quadril: [0, -0.16, -0.08], vento: 0.15, onda: 0.1 },
  { quadril: [0, -0.06, -0.04], vento: 0.6, lado: 0.4, onda: 0.3 },
  { quadril: [0, -0.08, -0.04], vento: 0.5, lado: 0.4, onda: 0.45 },
  { quadril: [0, -0.1, -0.02], vento: 0.35, lado: 0.2, onda: 0.6 },
];
const temporal = (i: number): Pose =>
  mirar(
    pose({ giroDoQuadril: -0.55, peE: [0.12, 0, 0.3, 0], peD: [-0.18, 0, -0.32, 0.12], ...PERNAS_DO_TEMPORAL[i] }),
    PARA_O_CEU[i]!,
  );

/** Encolhido como uma bola, com o arco atravessado para rolar junto. */
const enrolado = (cambalhota: number, onda: number): Pose =>
  pose({
    quadril: [0, -0.4, 0],
    inclinacao: 1.5,
    queixo: -0.5,
    peE: [0.11, 0.26, 0.2, 0.3],
    peD: [-0.11, 0.22, 0.16, 0.3],
    maoE: [0.24, -0.3, 0.26],
    maoD: [-0.2, -0.32, 0.26],
    arma: [0.94, 0.3, 0.15],
    frente: [0, -0.3, 1],
    cambalhota,
    vento: 1,
    onda,
  });
const MERGULHO = pose({
  quadril: [0, -0.26, 0.1],
  inclinacao: 1.15,
  queixo: 0.1,
  peE: [0.11, 0.1, 0.12, 0.4],
  peD: [-0.13, 0.12, -0.4, 1.1],
  maoE: [0.24, 0.1, 0.42],
  maoD: [-0.2, 0.08, 0.42],
  arma: [0.94, 0.3, 0.15],
  cambalhota: 0.3,
  vento: 1,
});
const LEVANTANDO = pose({
  quadril: [0, -0.34, 0.02],
  inclinacao: 0.6,
  giroDoQuadril: -0.3,
  giroDaCabeca: 0.3,
  queixo: 0.25,
  peE: [0.13, 0, 0.24, 0],
  peD: [-0.17, 0.02, -0.26, 0.7],
  maoE: [0.32, -0.2, 0.24],
  maoD: [-0.22, -0.4, 0.26],
  arma: [0.35, 0.7, 0.6],
  frente: [0.4, -0.5, 0.75],
  vento: 0.8,
  onda: 0.7,
});
const ROLANDO: readonly Pose[] = [
  MERGULHO,
  enrolado(1.3, 0.15),
  enrolado(2.7, 0.3),
  enrolado(4.1, 0.45),
  enrolado(5.4, 0.6),
  LEVANTANDO,
];

const GUARDA = parado(0);
const recolher = (fim: Pose, i: number): Pose => misturar(fim, GUARDA, i === 0 ? 0.45 : 0.8);

/** Os movimentos do Caçador, na ordem da folha. */
export const COM_ARCO = {
  parado: { quadros: 8, pose: (i) => parado(i / 8) },
  correr: nosRumos(PASSOS_DA_CORRIDA, (rumo, i) => correr(rumo, i / PASSOS_DA_CORRIDA)),
  arranque: nosRumos(QUADROS_DO_ARRANQUE, sair),
  freada: nosRumos(QUADROS_DA_FREADA, parar),
  tiro: { quadros: 5, pose: tiro },
  recolherTiro: { quadros: 2, pose: (i) => recolher(tiro(4), i) },
  /** Oito rumos, oito passos e, em cada passo: encaixando, puxando e soltando. */
  tiroAndando: { quadros: 192, pose: (i) => mirarAndando(i, TIRO, GIRO_DAS_PERNAS) },
  temporal: { quadros: 5, pose: temporal },
  recolherTemporal: { quadros: 2, pose: (i) => recolher(temporal(4), i) },
  rolamento: { quadros: ROLANDO.length, pose: (i) => ROLANDO[i]! },
} satisfies Movimentos;
