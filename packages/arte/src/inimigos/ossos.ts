import type { Esqueleto } from '../heroi/esqueleto.ts';
import { pose, type Movimento, type Pose } from '../heroi/poses.ts';
import { apontar, base, dobrar, em, inclinar, mover, rumo, som, tombar, vez, virar, type Base, type V3 } from '../vetores.ts';

/**
 * Corpo de gente com outras proporções. O esqueleto do herói tem medidas fixas, e um gigante não é
 * um herói ampliado: tem ombros largos e cabeça pequena. As poses são as mesmas de `heroi/poses.ts`,
 * escritas no tamanho do herói; `escala` leva as mãos e os pés delas para este corpo.
 */
export interface Medidas {
  escala: number;
  quadril: number;
  coxa: number;
  canela: number;
  tronco: number;
  pescoco: number;
  /** Raio da cabeça. */
  cabeca: number;
  /** Quanto a cabeça fica à frente dos ombros. */
  corcunda: number;
  anca: number;
  ombro: number;
  braco: number;
  antebraco: number;
  tornozelo: number;
  /** Quanto o rosto fica erguido: a câmera olha de cima. */
  queixo: number;
}

type Juntas = Pick<Esqueleto, `${'qua' | 'joe' | 'tor' | 'omb' | 'cot' | 'mao'}${'E' | 'D'}` | 'peE' | 'peD'>;

export function montarCom(k: Medidas, p: Pose): Esqueleto {
  const e = k.escala;
  const chao = virar(base(), p.rumo);
  const quadril = tombar(
    virar({ ...base(), o: som([0, k.quadril, 0], rumo(chao, vez(p.quadril, e))) }, p.rumo * 0.8 + p.giroDoQuadril),
    p.tombo,
  );
  const lombar = inclinar(quadril, p.inclinacao * 0.45);
  const peito = inclinar(virar(mover(lombar, [0, k.tronco * 0.5, 0]), p.giroDoPeito - p.rumo * 0.6), p.inclinacao * 0.55);
  const ombros = mover(peito, [0, k.tronco * 0.5, 0]);
  const pescoco = em(ombros, [0, k.pescoco, k.corcunda]);
  const olhar = p.giroDoQuadril + p.giroDoPeito + p.giroDaCabeca;
  const nuca = inclinar(virar(base(pescoco), olhar), p.inclinacao * 0.35 - p.queixo - k.queixo);
  const cabeca = mover(nuca, [0, k.cabeca * 0.92, k.cabeca * 0.1]);

  const juntas = {} as { -readonly [nome in keyof Juntas]: Juntas[nome] };
  for (const [L, s, [px, py, pz, angulo], mao] of [
    ['E', 1, p.peE, p.maoE],
    ['D', -1, p.peD, p.maoD],
  ] as const) {
    const raiz = em(quadril, [s * k.anca, 0, 0]);
    const tornozelo = em(chao, [px * e, py * e + k.tornozelo * Math.cos(angulo * 0.6), pz * e]);
    const perna = dobrar(raiz, tornozelo, k.coxa, k.canela, rumo(quadril, [s * 0.22, 0, 1]));
    juntas[`qua${L}`] = raiz;
    juntas[`joe${L}`] = perna.meio;
    juntas[`tor${L}`] = perna.fim;
    juntas[`pe${L}`] = inclinar(virar({ ...chao, o: perna.fim }, s * 0.2 + p.giroDoQuadril * 0.5), angulo);
    const ombro = em(ombros, [s * k.ombro, -0.05 * e, 0]);
    const braco = dobrar(ombro, em(ombros, vez(mao, e)), k.braco, k.antebraco, rumo(peito, [s * 0.75, -0.75, -0.7]));
    juntas[`omb${L}`] = ombro;
    juntas[`cot${L}`] = braco.meio;
    juntas[`mao${L}`] = braco.fim;
  }
  const arma = apontar(juntas.maoD, rumo(peito, p.arma), rumo(peito, [1, 0, 0]));
  const corpo = { quadril, lombar, peito, cabeca, pescoco, arma, arco: arma, ...juntas };
  return p.cambalhota ? deitar(corpo, p.cambalhota, k) : corpo;
}

/** Gira o corpo inteiro, para a frente ou para trás, e o encosta de novo no chão. */
function deitar(corpo: Esqueleto, angulo: number, k: Medidas): Esqueleto {
  const giro = inclinar(base(), angulo);
  const girar = (v: Base | V3): Base | V3 =>
    'o' in v ? { o: rumo(giro, v.o), x: rumo(giro, v.x), y: rumo(giro, v.y), z: rumo(giro, v.z) } : rumo(giro, v);
  const girado = Object.entries(corpo).map(([nome, v]) => [nome, girar(v)] as const);
  const { cabeca, quadril, peito, joeE, joeD, peE, peD } = Object.fromEntries(girado) as unknown as Esqueleto;
  const e = k.escala;
  // Quanto cada parte ocupa em volta da junta dela
  const pontas = [
    cabeca.o[1] - k.cabeca,
    quadril.o[1] - 0.13 * e,
    peito.o[1] - 0.15 * e,
    ...[joeE, joeD, peE.o, peD.o].map((v) => v[1] - 0.08 * e),
  ];
  const descer: V3 = [0, -Math.min(...pontas), -quadril.o[2]];
  return Object.fromEntries(
    girado.map(([nome, v]) => [nome, 'o' in v ? { ...v, o: som(v.o, descer) } : som(v, descer)]),
  ) as unknown as Esqueleto;
}

/** Um movimento feito de poses escritas uma a uma. */
export const quadros = (...poses: readonly Partial<Pose>[]): Movimento => ({
  quadros: poses.length,
  pose: (i) => pose(poses[i]!),
});
