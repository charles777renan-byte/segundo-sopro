import {
  apontar,
  base,
  dobrar,
  em,
  inclinar,
  mover,
  rumo,
  som,
  tombar,
  vez,
  virar,
  type Base,
  type V3,
} from '../vetores.ts';
import type { Pose } from './poses.ts';

/** Medidas em metros: quase cinco cabeças de altura. */
export const CORPO = {
  quadril: 0.84,
  coxa: 0.41,
  canela: 0.4,
  tronco: 0.44,
  pescoco: 0.055,
  cabeca: 0.2,
  anca: 0.095,
  ombro: 0.185,
  braco: 0.27,
  antebraco: 0.26,
  /** Cabeça um pouco erguida: a câmera olha de cima, e sem isso o rosto some. */
  queixo: 0.16,
  /** Altura da junta do tornozelo com o pé no chão. */
  tornozelo: 0.08,
} as const;

type Lado = 'E' | 'D';
type Juntas = Record<`${'qua' | 'joe' | 'tor' | 'omb' | 'cot' | 'mao'}${Lado}`, V3>;

/** Onde está cada parte do corpo em uma pose. E é a esquerda do personagem, D é a direita. */
export interface Esqueleto extends Juntas {
  quadril: Base;
  lombar: Base;
  peito: Base;
  cabeca: Base;
  pescoco: V3;
  peE: Base;
  peD: Base;
  /** O eixo y corre pela lâmina, do cabo para a ponta. */
  arma: Base;
}

export function montar(pose: Pose): Esqueleto {
  const c = CORPO;
  // As pernas correm para o rumo do passo; o quadril acompanha quase tudo, e o peito volta para a mira
  const chao = virar(base(), pose.rumo);
  const quadril = tombar(
    virar({ ...base(), o: som([0, c.quadril, 0], rumo(chao, pose.quadril)) }, pose.rumo * 0.8 + pose.giroDoQuadril),
    pose.tombo,
  );
  const lombar = inclinar(quadril, pose.inclinacao * 0.45);
  const cintura = { ...lombar, o: em(lombar, [0, c.tronco * 0.5, 0]) };
  const peito = inclinar(virar(cintura, pose.giroDoPeito - pose.rumo * 0.6), pose.inclinacao * 0.55);
  const ombros = em(peito, [0, c.tronco * 0.5, 0]);
  const pescoco = em(peito, [0, c.tronco * 0.5 + c.pescoco, 0.01]);
  const olhar = pose.giroDoQuadril + pose.giroDoPeito + pose.giroDaCabeca;
  const nuca = inclinar(virar(base(pescoco), olhar), pose.inclinacao * 0.35 - pose.queixo - c.queixo);
  const cabeca = mover(nuca, [0, c.cabeca * 0.92, c.cabeca * 0.1]);

  const juntas = {} as Juntas & Record<'peE' | 'peD', Base>;
  for (const [L, s, pe, mao] of [
    ['E', 1, pose.peE, pose.maoE],
    ['D', -1, pose.peD, pose.maoD],
  ] as const) {
    const [px, py, pz, angulo] = pe;
    const quadrilDoLado = em(quadril, [s * c.anca, 0, 0]);
    const tornozelo = em(chao, [px, py + c.tornozelo * Math.cos(angulo * 0.6), pz]);
    const perna = dobrar(quadrilDoLado, tornozelo, c.coxa, c.canela, rumo(quadril, [s * 0.18, 0, 1]));
    juntas[`qua${L}`] = quadrilDoLado;
    juntas[`joe${L}`] = perna.meio;
    juntas[`tor${L}`] = perna.fim;
    juntas[`pe${L}`] = inclinar(virar({ ...chao, o: perna.fim }, s * 0.14 + pose.giroDoQuadril * 0.5), angulo);

    const ombro = em(peito, [s * c.ombro, c.tronco * 0.5 - 0.05, 0]);
    const alvo = em({ ...peito, o: ombros }, mao);
    const braco = dobrar(ombro, alvo, c.braco, c.antebraco, rumo(peito, [s * 0.75, -0.75, -0.7]));
    juntas[`omb${L}`] = ombro;
    juntas[`cot${L}`] = braco.meio;
    juntas[`mao${L}`] = braco.fim;
  }
  const arma = apontar(juntas.maoD, rumo(peito, pose.arma), rumo(peito, [1, 0, 0]));
  return { quadril, lombar, peito, cabeca, pescoco, arma, ...juntas };
}

/** O ponto a uma certa distância ao longo da lâmina, a partir da mão. */
export const naLamina = (arma: Base, quanto: number): V3 => som(arma.o, vez(arma.y, quanto));
