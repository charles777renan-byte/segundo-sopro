import {
  apontar,
  base,
  cruzar,
  dobrar,
  em,
  inclinar,
  mover,
  rumo,
  som,
  tombar,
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
  /** Na mão direita. O eixo y corre do cabo para a ponta. */
  arma: Base;
  /** Na mão esquerda. O eixo y vai para a ponta de cima, e z para onde a flecha sai. */
  arco: Base;
}

const c = CORPO;

/** Do quadril aos ombros. */
export function tronco(pose: Pose): Record<'chao' | 'quadril' | 'lombar' | 'peito', Base> {
  // As pernas correm para o rumo do passo; o quadril acompanha quase tudo, e o peito volta para a mira
  const chao = virar(base(), pose.rumo);
  const quadril = tombar(
    virar({ ...base(), o: som([0, c.quadril, 0], rumo(chao, pose.quadril)) }, pose.rumo * 0.8 + pose.giroDoQuadril),
    pose.tombo,
  );
  const lombar = inclinar(quadril, pose.inclinacao * 0.45);
  const cintura = { ...lombar, o: em(lombar, [0, c.tronco * 0.5, 0]) };
  const peito = inclinar(virar(cintura, pose.giroDoPeito - pose.rumo * 0.6), pose.inclinacao * 0.55);
  return { chao, quadril, lombar, peito };
}

export function montar(pose: Pose): Esqueleto {
  const { chao, quadril, lombar, peito } = tronco(pose);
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
    const braco = dobrar(ombro, alvo, c.braco, c.antebraco, rumo(peito, [s * pose.cotovelos, -0.75, -0.7]));
    juntas[`omb${L}`] = ombro;
    juntas[`cot${L}`] = braco.meio;
    juntas[`mao${L}`] = braco.fim;
  }
  const arma = apontar(juntas.maoD, rumo(peito, pose.arma), rumo(peito, pose.gume));
  const [eixo, frente] = [rumo(peito, pose.arma), rumo(peito, pose.frente)];
  const arco = apontar(juntas.maoE, eixo, cruzar(eixo, frente));
  const corpo = { quadril, lombar, peito, cabeca, pescoco, arma, arco, ...juntas };
  return pose.cambalhota ? rolar(corpo, pose.cambalhota) : corpo;
}

/** Gira o corpo inteiro para a frente e o encosta de novo no chão. */
function rolar(corpo: Esqueleto, angulo: number): Esqueleto {
  const giro = inclinar(base(), angulo);
  const girar = (v: Base | V3): Base | V3 =>
    'o' in v ? { o: rumo(giro, v.o), x: rumo(giro, v.x), y: rumo(giro, v.y), z: rumo(giro, v.z) } : rumo(giro, v);
  const girado = Object.entries(corpo).map(([nome, v]) => [nome, girar(v)] as const);
  const { cabeca, quadril, ombE, ombD, joeE, joeD, peE, peD } = Object.fromEntries(girado) as unknown as Esqueleto;
  // Quanto cada parte ocupa em volta da junta dela
  const pontas = [cabeca.o[1] - 0.2, quadril.o[1] - 0.13, ...[ombE, ombD, joeE, joeD, peE.o, peD.o].map((p) => p[1] - 0.08)];
  const descer: V3 = [0, -Math.min(...pontas), -quadril.o[2]];
  const noChao = girado.map(([nome, v]) => [nome, 'o' in v ? { ...v, o: som(v.o, descer) } : som(v, descer)]);
  return Object.fromEntries(noChao) as unknown as Esqueleto;
}
