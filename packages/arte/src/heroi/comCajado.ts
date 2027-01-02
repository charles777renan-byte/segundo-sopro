import type { V3 } from '../vetores.ts';
import {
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
  VOLTA,
  type Cima,
  type Maos,
  type Movimentos,
  type Pose,
} from './poses.ts';

/** De pé, com o cajado apoiado no chão. */
function parado(f: number): Pose {
  const s = Math.sin(VOLTA * f);
  const c = Math.cos(VOLTA * f);
  const pernas = pose({
    quadril: [0, -0.03 - 0.01 * s, 0],
    giroDoQuadril: 0.2,
    peE: [0.11, 0, 0.02, 0],
    peD: [-0.13, 0, 0.12, 0],
    lado: 0.25 * s + 0.2,
    onda: f,
  });
  return mirar(pernas, {
    giro: 0.15,
    inclinacao: 0.05 + 0.015 * s,
    queixo: -0.02 * s,
    maoD: [-0.3, -0.2 + 0.008 * c, 0.26],
    maoE: [0.23, -0.38 + 0.012 * c, 0.14],
    arma: [-0.06, 1, 0.06],
  });
}

const correndo: Maos = (c) => ({
  maoD: [-0.34, -0.3 + 0.02 * c, 0.1 - 0.05 * c],
  maoE: [0.23 - 0.05 * c, -0.29 + 0.05 * c, 0.07 + 0.17 * c],
  cotovelos: 0.45,
});
/** O cajado vai deitado para trás, com a brasa no alto. */
const DEITADO: V3 = [-0.25, 0.6, -0.76];
const correr = (rumo: number, f: number): Pose => firmar(aCorrida(rumo, f, correndo), { arma: DEITADO });
const sair = (rumo: number, i: number): Pose => firmar(arrancar(rumo, i, correndo), { arma: i ? DEITADO : [-0.15, 0.85, -0.5] });
function parar(rumo: number, i: number): Pose {
  const p = frear(rumo, i, () => ({ maoD: [-0.34, -0.22, 0.14 + 0.06 * i], maoE: [0.32, -0.22, 0.2] }), GUARDA);
  return firmar(p, { arma: [[-0.22, 0.85, -0.46], [-0.12, 1, -0.1], [-0.06, 1, 0.1]][i] as unknown as V3 });
}

/** Recolhe o cajado, estoca com o ombro na frente e segura. */
const MAGIA: readonly Cima[] = [
  { giro: -0.45, maoD: [-0.28, -0.16, -0.02], maoE: [0.1, -0.08, 0.44], arma: [-0.12, 0.92, -0.38] },
  { giro: -0.65, inclinacao: 0, maoD: [-0.3, -0.12, -0.12], maoE: [0.06, -0.03, 0.48], arma: [-0.1, 0.78, -0.62] },
  { giro: 0.5, inclinacao: 0.24, maoD: [-0.06, -0.08, 0.5], maoE: [0.34, -0.12, -0.16], arma: [0.06, 0.24, 0.97] },
  { giro: 0.45, inclinacao: 0.2, maoD: [-0.08, -0.08, 0.46], maoE: [0.34, -0.16, -0.14], arma: [0.06, 0.4, 0.91] },
  { giro: 0.2, inclinacao: 0.12, maoD: [-0.18, -0.12, 0.38], maoE: [0.28, -0.24, 0.04], arma: [0, 0.8, 0.6] },
];
const PERNAS_DA_MAGIA: readonly Partial<Pose>[] = [
  { quadril: [0, -0.1, -0.05], giroDoQuadril: -0.3, vento: 0.2 },
  { quadril: [0, -0.13, -0.09], giroDoQuadril: -0.4, vento: 0.15, onda: 0.1 },
  { quadril: [0, -0.18, 0.1], giroDoQuadril: 0.2, vento: 0.85, lado: 0.4, onda: 0.3 },
  { quadril: [0, -0.17, 0.09], giroDoQuadril: 0.2, vento: 0.7, lado: 0.4, onda: 0.45 },
  { quadril: [0, -0.12, 0.04], giroDoQuadril: 0.1, vento: 0.4, lado: 0.2, onda: 0.6 },
];
const magia = (i: number): Pose =>
  mirar(pose({ peD: [-0.14, 0, 0.34, 0], peE: [0.14, 0, -0.28, 0.25], ...PERNAS_DA_MAGIA[i] }), MAGIA[i]!);

/** Muralha de chamas: ergue o cajado com as duas mãos e crava no chão. */
const CRAVAR: readonly Cima[] = [
  { giro: 0.1, inclinacao: -0.05, queixo: 0.2, maoD: [-0.05, -0.02, 0.3], maoE: [0.02, 0.2, 0.3], arma: [0.05, 1, 0] },
  { giro: 0.15, inclinacao: -0.2, queixo: 0.4, maoD: [-0.04, 0.24, 0.22], maoE: [0.02, 0.44, 0.16], arma: [0.05, 1, -0.15] },
  { giro: 0, inclinacao: 0.5, queixo: 0, maoD: [-0.03, -0.3, 0.36], maoE: [0.02, -0.08, 0.38], arma: [0.02, 1, 0.12] },
  { giro: 0, inclinacao: 0.46, queixo: 0.1, maoD: [-0.03, -0.3, 0.36], maoE: [0.02, -0.08, 0.38], arma: [0.02, 1, 0.1] },
  { giro: 0.05, inclinacao: 0.3, queixo: 0.1, maoD: [-0.08, -0.28, 0.36], maoE: [0.1, -0.18, 0.36], arma: [0, 1, 0.08] },
];
const PERNAS_DE_CRAVAR: readonly Partial<Pose>[] = [
  { quadril: [0, -0.05, 0], vento: 0.2 },
  { quadril: [0, -0.01, -0.03], vento: 0.15, onda: 0.1 },
  { quadril: [0, -0.27, 0.02], vento: 0.9, lado: 0.4, onda: 0.3 },
  { quadril: [0, -0.26, 0.02], vento: 0.8, lado: -0.3, onda: 0.5 },
  { quadril: [0, -0.18, 0.01], vento: 0.5, lado: 0.2, onda: 0.7 },
];
const chamas = (i: number): Pose =>
  mirar(pose({ peD: [-0.19, 0, 0.22, 0], peE: [0.19, 0, -0.2, 0.15], ...PERNAS_DE_CRAVAR[i] }), CRAVAR[i]!);

const GUARDA = parado(0);
const recolher = (fim: Pose, i: number): Pose => misturar(fim, GUARDA, i === 0 ? 0.45 : 0.8);

/** Os movimentos do Arcanista, na ordem da folha. */
export const COM_CAJADO = {
  parado: { quadros: 8, pose: (i) => parado(i / 8) },
  correr: nosRumos(PASSOS_DA_CORRIDA, (rumo, i) => correr(rumo, i / PASSOS_DA_CORRIDA)),
  arranque: nosRumos(QUADROS_DO_ARRANQUE, sair),
  freada: nosRumos(QUADROS_DA_FREADA, parar),
  magia: { quadros: 5, pose: magia },
  recolherMagia: { quadros: 2, pose: (i) => recolher(magia(4), i) },
  /** Oito rumos, oito passos e, em cada passo: recolhendo, recuado e estocando. */
  magiaAndando: { quadros: 192, pose: (i) => mirarAndando(i, MAGIA, 0) },
  chamas: { quadros: 5, pose: chamas },
  recolherChamas: { quadros: 2, pose: (i) => recolher(chamas(4), i) },
} satisfies Movimentos;
