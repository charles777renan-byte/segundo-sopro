import { andar, firmar, pose, VOLTA, type Movimentos, type Passada, type Pose } from '../heroi/poses.ts';
import { quadros } from './ossos.ts';

/** Sabre para cima e para trás, peito aberto: é o aviso do golpe. */
const ERGUIDO: Partial<Pose> = {
  quadril: [0, -0.14, -0.14],
  inclinacao: -0.2,
  tombo: -0.06,
  giroDoQuadril: -0.5,
  giroDoPeito: -0.45,
  giroDaCabeca: 0.85,
  queixo: 0.02,
  peE: [0.16, 0, 0.36, -0.1],
  peD: [-0.22, 0, -0.32, 0.1],
  maoD: [-0.3, 0.42, -0.1],
  maoE: [0.3, 0.02, 0.38],
  arma: [0.1, 0.62, -0.78],
  vento: 0.25,
  lado: -0.2,
};

const SOPRANDO: Partial<Pose> = {
  quadril: [0, -0.06, -0.04],
  inclinacao: -0.3,
  giroDoQuadril: 0.15,
  giroDaCabeca: -0.1,
  queixo: 0.12,
  peE: [0.18, 0, 0.18, 0],
  peD: [-0.22, 0, -0.18, 0],
  maoE: [0.1, 0.1, 0.36],
  maoD: [-0.42, -0.36, 0.1],
  arma: [-0.55, -0.8, 0.25],
  vento: 0.3,
};

/** Marcha de quem carrega peso: pé rente ao chão e corpo que cai a cada passo. */
export const MARCHA: Passada = {
  metros: 2.2,
  apoio: 0.36,
  pouso: 0.34,
  abertura: 0.065,
  impulso: 0.6,
  ar: [
    [0.48, -0.36, 0.15, 0.85],
    [0.6, -0.1, 0.19, 0.6],
    [0.74, 0.2, 0.17, 0.15],
    [0.89, 0.4, 0.08, -0.2],
  ],
  altura: [-0.06, 0.034, 0.4, 0.15],
};

export const CAPITAO = {
  parado: {
    quadros: 4,
    pose(i) {
      // Pesado: o peso em uma perna só e a ponta do sabre quase no chão
      const s = Math.sin((VOLTA * i) / 4);
      const c = Math.cos((VOLTA * i) / 4);
      return pose({
        quadril: [0.03, -0.05 - 0.012 * s, 0],
        inclinacao: 0.06 + 0.02 * s,
        tombo: 0.05,
        giroDoQuadril: -0.25,
        giroDaCabeca: 0.25,
        queixo: 0.06 - 0.02 * s,
        peE: [0.18, 0, 0.16, 0],
        peD: [-0.2, 0, -0.14, 0],
        maoE: [0.36, -0.34 + 0.01 * c, 0.02],
        maoD: [-0.42, -0.3 + 0.012 * c, 0.12],
        arma: [-0.35, -0.62, 0.7],
        lado: 0.25 * s,
        onda: i / 4,
      });
    },
  },
  andar: {
    quadros: 12,
    pose(i) {
      const p = andar(MARCHA, 0, i / 12, (c) => ({
        maoE: [0.37 - 0.04 * c, -0.28 + 0.06 * c, 0.08 + 0.24 * c],
        maoD: [-0.43, -0.3, 0.0 - 0.06 * c],
      }));
      const aberto = ([x, y, z, a]: Pose['peE']): Pose['peE'] => [x * 1.7, y, z, a];
      const pesado = { ...p, peE: aberto(p.peE), peD: aberto(p.peD), inclinacao: 0.24, tombo: p.tombo * 1.5, vento: 0.6 };
      return firmar(pesado, { arma: [-0.36, -0.32, -0.88] });
    },
  },
  preparar: quadros(
    { ...ERGUIDO, maoD: [-0.42, 0.12, -0.22], arma: [-0.5, 0.5, -0.7], inclinacao: -0.05, maoE: [0.25, -0.1, 0.36] },
    ERGUIDO,
    { ...ERGUIDO, maoD: [-0.29, 0.45, -0.13], arma: [0.14, 0.58, -0.82], inclinacao: -0.24, onda: 0.3 },
    { ...ERGUIDO, maoD: [-0.31, 0.44, -0.1], arma: [0.06, 0.62, -0.76], inclinacao: -0.22, onda: 0.6 },
  ),
  golpe: quadros(
    {
      quadril: [0, -0.26, 0.24],
      inclinacao: 0.5,
      tombo: 0.05,
      giroDoQuadril: 0.15,
      giroDoPeito: 0.3,
      giroDaCabeca: -0.3,
      queixo: 0.15,
      peE: [0.16, 0, 0.56, 0],
      peD: [-0.2, 0.05, -0.44, 0.75],
      maoD: [-0.04, -0.2, 0.52],
      maoE: [0.4, -0.1, -0.28],
      arma: [0.12, -0.3, 0.95],
      vento: 0.95,
      lado: 0.5,
      onda: 0.2,
    },
    {
      quadril: [0, -0.3, 0.27],
      inclinacao: 0.56,
      tombo: 0.08,
      giroDoQuadril: 0.35,
      giroDoPeito: 0.55,
      giroDaCabeca: -0.65,
      queixo: 0.15,
      peE: [0.16, 0, 0.56, 0],
      peD: [-0.2, 0.06, -0.46, 0.85],
      maoD: [0.16, -0.36, 0.38],
      maoE: [0.4, -0.16, -0.28],
      arma: [0.75, -0.3, 0.45],
      vento: 0.7,
      lado: 0.8,
      onda: 0.45,
    },
    {
      quadril: [0, -0.18, 0.12],
      inclinacao: 0.3,
      giroDoQuadril: 0.2,
      giroDoPeito: 0.35,
      giroDaCabeca: -0.4,
      queixo: 0.08,
      peE: [0.16, 0, 0.4, 0],
      peD: [-0.2, 0, -0.3, 0.3],
      maoD: [0.08, -0.38, 0.32],
      maoE: [0.38, -0.24, -0.1],
      arma: [0.55, -0.55, 0.5],
      vento: 0.4,
      lado: 0.3,
      onda: 0.7,
    },
  ),
  trompa: quadros(
    { ...SOPRANDO, inclinacao: -0.12, queixo: 0.02, vento: 0.2 },
    { ...SOPRANDO, inclinacao: -0.36, queixo: 0.2, lado: 0.4, onda: 0.35 },
    { ...SOPRANDO, inclinacao: -0.32, queixo: 0.16, lado: -0.3, onda: 0.7 },
  ),
  ferido: quadros({
    quadril: [0, -0.14, -0.14],
    inclinacao: -0.34,
    tombo: 0.14,
    giroDoPeito: 0.45,
    giroDaCabeca: -0.1,
    queixo: 0.3,
    peE: [0.16, 0.05, 0.34, -0.35],
    peD: [-0.2, 0, -0.28, 0.1],
    maoE: [0.16, -0.16, 0.3],
    maoD: [-0.5, 0, 0.12],
    arma: [-0.75, 0.25, 0.5],
    movimento: Math.PI,
    vento: 0.7,
  }),
  caido: quadros(
    {
      quadril: [0, -0.42, -0.02],
      inclinacao: -0.12,
      tombo: 0.08,
      queixo: 0.3,
      peE: [0.18, 0, 0.26, 0],
      peD: [-0.18, 0.05, -0.42, 1.1],
      maoE: [0.12, -0.26, 0.3],
      maoD: [-0.5, -0.3, 0.16],
      arma: [-0.7, -0.35, 0.55],
      vento: 0.5,
    },
    {
      quadril: [0, -0.46, 0],
      inclinacao: 0.75,
      tombo: 0.1,
      queixo: -0.2,
      peE: [0.18, 0.02, -0.22, 1.2],
      peD: [-0.16, 0.04, -0.46, 1.2],
      maoE: [0.3, -0.42, 0.28],
      maoD: [-0.48, -0.36, 0.2],
      arma: [-0.75, -0.1, 0.6],
      vento: 0.3,
    },
    {
      inclinacao: 0,
      giroDaCabeca: 0.5,
      queixo: 0.1,
      peE: [0.2, 0.02, -0.06, 0.9],
      peD: [-0.16, 0.12, 0, 0.9],
      maoE: [0.46, 0.3, 0.06],
      maoD: [-0.56, 0.1, 0.06],
      arma: [-0.75, 0.65, 0.02],
      cambalhota: 1.5,
      vento: 0,
    },
  ),
} satisfies Movimentos;
