import { base, escalar, mis, rumo as rumoDe, uni, virar, type V3 } from '../vetores.ts';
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
  /** Quanto os cotovelos abrem para os lados. Correndo, eles vão para trás, junto do corpo. */
  cotovelos: number;
  /** Para onde aponta a lâmina, o cajado ou a ponta de cima do arco, nos eixos do peito. */
  arma: V3;
  /** O lado do gume, nos eixos do peito. */
  gume: V3;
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
  /** Sobe e desce do corpo que o pano acompanha com atraso: a força, e o momento em voltas, com o alto no zero. */
  pulo: readonly [forca: number, momento: number];
}

/** Quantos quadros um movimento tem em uma direção, e a pose de cada um. */
export interface Movimento {
  quadros: number;
  pose(i: number): Pose;
}
export type Movimentos = Readonly<Record<string, Movimento>>;

export const VOLTA = Math.PI * 2;

/** Quadros de um ciclo da corrida. */
export const PASSOS_DA_CORRIDA = 12;

/** Um movimento que existe nos oito rumos das pernas em relação à mira, um rumo depois do outro. */
export const nosRumos = (quantos: number, daVez: (rumo: number, i: number) => Pose): Movimento => ({
  quadros: 8 * quantos,
  pose: (i) => daVez(Math.floor(i / quantos), i % quantos),
});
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
  cotovelos: 0.75,
  arma: [-0.15, -0.42, 0.9],
  gume: [1, 0, 0],
  frente: [0, 0, 1],
  puxada: 0,
  cambalhota: 0,
  rumo: 0,
  movimento: 0,
  vento: 0.2,
  lado: 0,
  onda: 0,
  pulo: [0, 0],
};
export const pose = (mudancas: Partial<Pose>): Pose => ({ ...DE_PE, ...mudancas });

type Chave = readonly [t: number, z: number, y: number, angulo: number];

/** Um jeito de andar. O tempo vai de 0 a 1, e no zero o pé direito toca o chão. */
export interface Passada {
  /** Metros que o corpo avança em um ciclo, com um passo de cada pé. */
  metros: number;
  /** Parte do ciclo em que cada pé fica no chão. Com menos de meio, há um voo entre um pé e o outro. */
  apoio: number;
  /** Onde o pé pousa, em metros à frente do quadril. */
  pouso: number;
  /** E quanto para o lado. Em uma linha só, de frente parece que a pessoa pula em uma perna. */
  abertura: number;
  /** Quanto o calcanhar já levantou quando o pé sai do chão. */
  impulso: number;
  /** O pé no ar: joelho dobrado atrás, coxa alta na frente e a perna que se abre para pousar. */
  ar: readonly Chave[];
  /** Altura do quadril: no meio do vaivém, quanto ele sobe e desce, e os momentos mais alto e mais baixo. */
  altura: readonly [meio: number, balanco: number, topo: number, fundo: number];
}

/** Um pé quase sempre no chão, e o calcanhar não passa da altura do joelho: corrida de quem leva peso. */
export const CORRIDA: Passada = {
  metros: 2.3,
  apoio: 0.4,
  pouso: 0.34,
  abertura: 0.11,
  impulso: 0.9,
  ar: [
    [0.5, -0.5, 0.33, 1.45],
    [0.6, -0.24, 0.36, 1.3],
    [0.72, 0.12, 0.27, 0.6],
    [0.84, 0.38, 0.17, 0.05],
    [0.94, 0.42, 0.06, -0.2],
  ],
  altura: [-0.055, 0.028, 0.42, 0.15],
};

/** Mais curta e sem voo: é a de quem ataca andando, mais devagar. */
export const TROTE: Passada = {
  metros: 2.3,
  apoio: 0.36,
  pouso: 0.34,
  abertura: 0.14,
  impulso: 0.75,
  ar: [
    [0.47, -0.38, 0.22, 1.05],
    [0.58, -0.14, 0.27, 0.85],
    [0.72, 0.18, 0.22, 0.3],
    [0.88, 0.41, 0.09, -0.2],
  ],
  altura: [-0.055, 0.03, 0.42, 0.17],
};

/** Do tornozelo à ponta e ao calcanhar da bota, com o pé reto. */
const SOLA = { ponta: 0.13, calcanhar: -0.05, baixo: 0.045, tornozelo: 0.08 };

/** O pé no chão, girando na ponta ou no calcanhar: o lugar em que ele pisa não sai de baixo dele. */
function pisar(z: number, angulo: number): readonly [z: number, y: number, angulo: number] {
  const gira = angulo > 0 ? SOLA.ponta : SOLA.calcanhar;
  const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
  const altura = SOLA.tornozelo - SOLA.baixo + SOLA.baixo * c + gira * s;
  return [z + gira - gira * c + SOLA.baixo * s, altura - SOLA.tornozelo * Math.cos(angulo * 0.6), angulo];
}

/** No chão, o pé anda para trás exatamente o que o corpo avança. */
function noChao({ metros, apoio, pouso, impulso }: Passada, t: number): readonly [number, number, number] {
  const u = t / apoio;
  const angulo = u < 0.3 ? -0.25 * (1 - u / 0.3) : impulso * Math.max(0, (u - 0.45) / 0.55) ** 1.6;
  return pisar(pouso - metros * t, angulo);
}

const PONTOS = new Map<Passada, readonly Chave[]>();
/** O pé no ar e um pouco do chão dos dois lados, para ele sair e chegar na velocidade certa. */
function pontosDe(passada: Passada): readonly Chave[] {
  const prontos = PONTOS.get(passada);
  if (prontos) return prontos;
  const { apoio, ar } = passada;
  const pontos: Chave[] = [
    [apoio - 0.04, ...noChao(passada, apoio - 0.04)],
    [apoio, ...noChao(passada, apoio)],
    ...ar,
    [1, ...noChao(passada, 0)],
    [1.04, ...noChao(passada, 0.04)],
  ];
  PONTOS.set(passada, pontos);
  return pontos;
}

/** Onde está um pé em cada momento do ciclo. */
export function peNaPassada(passada: Passada, t: number, lado: number): Pe {
  const u = ((t % 1) + 1) % 1;
  const x = lado * passada.abertura;
  if (u <= passada.apoio) {
    const [z, y, angulo] = noChao(passada, u);
    return [x, y, z, angulo];
  }
  // Curva suave que passa por todos os pontos
  const pontos = pontosDe(passada);
  let i = 1;
  while (i < pontos.length - 3 && u >= pontos[i + 1]![0]) i++;
  const [p0, p1, p2, p3] = [pontos[i - 1]!, pontos[i]!, pontos[i + 1]!, pontos[i + 2]!];
  const trecho = p2[0] - p1[0];
  const k = (u - p1[0]) / trecho;
  const [k2, k3] = [k * k, k * k * k];
  const valor = (c: 1 | 2 | 3): number => {
    const m1 = ((p2[c] - p0[c]) / (p2[0] - p0[0])) * trecho;
    const m2 = ((p3[c] - p1[c]) / (p3[0] - p1[0])) * trecho;
    return (2 * k3 - 3 * k2 + 1) * p1[c] + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * p2[c] + (k3 - k2) * m2;
  };
  return [x, Math.max(0, valor(2)), valor(1), valor(3)];
}

/** De -1 a 1, duas vezes por ciclo: o corpo sobe de um salto e cai mais devagar. */
function vaivem(t: number, topo: number, fundo: number): number {
  const u = (((t - fundo) % 0.5) + 0.5) % 0.5;
  const subida = topo - fundo;
  return u < subida ? -Math.cos((Math.PI * u) / subida) : Math.cos((Math.PI * (u - subida)) / (0.5 - subida));
}

/** As mãos, com o balanço de -1 a 1: no 1, o pé direito pousa e a mão esquerda está na frente. */
export type Maos = (balanco: number) => Partial<Pose>;

/** O rumo de 0 a 7 em radianos, e as pernas ao contrário quando isso torce menos o corpo. */
function rumoDasPernas(rumo: number, giro: number): { movimento: number; contrario: number; recuando: boolean } {
  const movimento = ((rumo + 4) % 8) * (Math.PI / 4) - Math.PI;
  const contrario = movimento - Math.sign(movimento || 1) * Math.PI;
  return { movimento, contrario, recuando: Math.abs(contrario - giro) < Math.abs(movimento - giro) - 0.01 };
}

/**
 * Anda para um dos oito rumos sem tirar os olhos da mira. As mãos dependem da arma.
 * O giro diz para onde o tronco está virado: as pernas andam ao contrário quando isso torce menos o corpo.
 */
export function andar(passada: Passada, rumo: number, f: number, maos: Maos, giro = 0): Pose {
  const { movimento, contrario, recuando } = rumoDasPernas(rumo, giro);
  const passo = recuando ? -f : f;
  // Os ombros e as mãos chegam um pouco depois das pernas
  const c = Math.cos(VOLTA * (passo - 0.03));
  const s = Math.sin(VOLTA * passo);
  const [meio, balanco, topo, fundo] = passada.altura;
  const alto = recuando ? 1 - topo : topo;
  const sobe = vaivem(passo, topo, fundo);
  const amplo = recuando ? 0.7 : 1;
  return pose({
    quadril: [0, meio + balanco * sobe, 0],
    inclinacao: (recuando ? 0.1 : 0.42 - 0.12 * Math.abs(Math.sin(movimento))) - 0.03 * sobe,
    tombo: 0.06 * s * amplo,
    giroDoQuadril: 0.2 * c * amplo,
    giroDoPeito: -0.36 * c * amplo,
    giroDaCabeca: 0.16 * c * amplo,
    queixo: 0.04,
    peD: peNaPassada(passada, passo, -1),
    peE: peNaPassada(passada, passo + 0.5, 1),
    rumo: recuando ? contrario : movimento,
    movimento,
    vento: 1,
    lado: 0.1 * s,
    onda: f,
    pulo: [1, 2 * (f - alto)],
    ...maos(c),
  });
}

/** A corrida: o passo é largo, mas o tronco vai quase reto, os ombros giram pouco e a cabeça fica firme. */
export function correr(rumo: number, f: number, maos: Maos): Pose {
  const p = andar(CORRIDA, rumo, f, maos);
  return {
    ...p,
    inclinacao: p.inclinacao * 0.5 - 0.01,
    tombo: p.tombo * 0.7,
    giroDoPeito: p.giroDoPeito * 0.7,
    giroDaCabeca: p.giroDaCabeca * 0.6,
    vento: 0.7,
  };
}

/** Quadros de sair do lugar e de parar, em cada rumo. */
export const QUADROS_DO_ARRANQUE = 2;
export const QUADROS_DA_FREADA = 3;

const pe = (lado: number, z: number, angulo: number, y = 0): Pe => {
  const [frente, altura, a] = pisar(z, angulo);
  return [lado, altura + y, frente, a];
};

/** Sai do lugar: abaixa, deita o corpo para o rumo e empurra o chão com o pé que ficou. */
export function arrancar(rumo: number, i: number, maos: Maos): Pose {
  const { movimento, contrario, recuando } = rumoDasPernas(rumo, 0);
  const comum = { movimento, rumo: recuando ? contrario : movimento, onda: 0.15 + 0.1 * i, queixo: 0.06, ...maos(i ? -0.7 : 0.1) };
  const deLado = Math.abs(Math.sin(movimento));
  if (recuando) {
    return pose({
      ...comum,
      quadril: [0, i ? -0.1 : -0.13, i ? -0.1 : -0.05],
      inclinacao: i ? 0.02 : 0.14,
      peE: i ? pe(0.1, 0.42, -0.35) : pe(0.12, 0.28, 0),
      peD: i ? [-0.1, 0.13, -0.34, 0.7] : [-0.14, 0.09, -0.16, 0.5],
      vento: i ? 0.7 : 0.4,
    });
  }
  return pose({
    ...comum,
    quadril: [0, i ? -0.06 : -0.15, i ? 0.06 : 0.04],
    inclinacao: (i ? 0.38 : 0.34) - 0.1 * deLado,
    giroDoQuadril: i ? -0.15 : 0,
    giroDoPeito: i ? 0.25 : 0,
    giroDaCabeca: i ? -0.1 : 0,
    peE: i ? [0.09, 0.22, 0.34, 0.1] : [0.1, 0.13, 0.1, 0.55],
    peD: i ? pe(-0.08, -0.46, 0.95) : pe(-0.12, -0.26, 0.45),
    vento: i ? 0.85 : 0.45,
    pulo: [0.8, 0.2],
  });
}

/** Para: crava o pé da frente com o corpo para trás, assenta, e os panos ainda passam do ponto. */
export function frear(rumo: number, i: number, maos: Maos, guarda: Pose): Pose {
  const { movimento, contrario, recuando } = rumoDasPernas(rumo, 0);
  const comum = { movimento, rumo: recuando ? contrario : movimento, ...maos(0) };
  if (i === 0) {
    return pose({
      ...comum,
      quadril: [0, -0.13, recuando ? 0.1 : -0.13],
      inclinacao: recuando ? 0.34 : -0.08,
      queixo: recuando ? 0.1 : 0,
      peE: recuando ? [0.12, 0.05, 0.2, -0.3] : pe(0.11, 0.4, -0.28),
      peD: recuando ? pe(-0.12, -0.42, 0.4) : pe(-0.13, -0.18, 0.55),
      vento: 0.7,
      onda: 0.3,
      pulo: [1.2, 0.35],
    });
  }
  const assenta = pose({
    ...comum,
    quadril: [0, -0.17, recuando ? 0.03 : -0.04],
    inclinacao: recuando ? 0.24 : 0.16,
    peE: pe(0.13, recuando ? 0.2 : 0.33, 0),
    peD: pe(-0.16, recuando ? -0.34 : -0.18, 0.15),
    vento: 0.3,
    lado: 0.35,
    onda: 0.5,
    pulo: [1, 0.7],
  });
  if (i === 1) return assenta;
  // O pano que vinha atrás passa do ponto antes de pender
  return { ...misturar(assenta, guarda, 0.6), movimento: recuando ? 0 : movimento, vento: 0.06, lado: -0.25, onda: 0.75, pulo: [0, 0] };
}

/** Direções medidas no chão, e não no peito: a arma não varre o ar quando os ombros giram com a passada. */
export function firmar(p: Pose, { arma, frente }: { arma: V3; frente?: V3 }): Pose {
  const { peito } = tronco(p);
  const reto = virar(base(), p.rumo * 0.2);
  const noPeito = (v: V3): V3 => {
    const d = rumoDe(reto, uni(v));
    return [escalar(d, peito.x), escalar(d, peito.y), escalar(d, peito.z)];
  };
  return { ...p, arma: noPeito(arma), gume: noPeito([1, 0, 0]), ...(frente && { frente: noPeito(frente) }) };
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

/**
 * De três em três: as mãos em cada momento do passo. Os rumos vêm um depois do outro. O giro das pernas é um
 * só para os três momentos, para elas não trocarem de lado no meio do tiro.
 */
export function mirarAndando(i: number, cimas: readonly Cima[], giroDasPernas: number): Pose {
  const cima = cimas[i % 3]!;
  const passo = Math.floor(i / 3);
  const pernas = andar(TROTE, Math.floor(passo / 8), (passo % 8) / 8, () => ({}), giroDasPernas);
  // Quem mira firma o tronco: só sobe e desce. E assim as mesmas imagens dele servem em todos os passos
  return mirar({ ...pernas, tombo: 0, giroDoQuadril: pernas.giroDoQuadril * 0.4 }, cima);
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
