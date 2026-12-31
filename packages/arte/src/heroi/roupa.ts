import { hex, material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import {
  em,
  inclinar,
  misV,
  mover,
  rumo,
  som,
  sub,
  tombar,
  uni,
  vez,
  virar,
  type Base,
  type V3,
} from '../vetores.ts';
import { CORPO, montar, naLamina, type Esqueleto } from './esqueleto.ts';
import { aba, fita } from './panos.ts';
import type { Pose } from './poses.ts';

const PELE = material('#7a3642', '#b5625a #e79a7a #fccaa2 #ffe9d0', { leve: 0.75, luz: 0.15 });
const CABELO = material('#231530', '#3a2342 #653852 #a35c5a #dd9a6c #ffd9a0');
const CASACO = material('#10183a', '#19244f #26397a #3a5eb0 #6a9ce0 #b5dcff');
/** Vinho, e não vermelho: vermelho-alaranjado é a cor do perigo. */
const FORRO = material('#2e1026', '#4b1a38 #7a2a4c #a8486a');
const LINHO = material('#3f3b63', '#8a88b3 #c3c4e2 #f0f0fb #ffffff');
const CALCA = material('#191629', '#262138 #3a3452 #554d70 #7a7192');
const COURO = material('#2a1420', '#43212b #703a34 #a86043 #dc9a66');
const ACO = material('#1f2746', '#34436c #667eab #a9c0de #e8f3ff #ffffff', { metal: 0.5 });
const LATAO = material('#5b2b1b', '#8a4a22 #cc8730 #f6c44e #fff2ab', { metal: 0.3 });
/** A cor do Sopro. Só o jogador e a magia dele a usam. */
const SOPRO = material('#0b4a59', '#157c88 #2bbcb4 #7ef0d6 #e4fff6');

const LADOS = [
  ['E', 1],
  ['D', -1],
] as const;

/** Veste o herói com o conjunto do Guardião. Cada peça é uma função, para o inventário poder misturar. */
export function heroiDoGuardiao(pose: Pose): Modelo {
  const modelo = new Modelo();
  const corpo = montar(pose);
  calca(modelo, corpo);
  botasDoGuardiao(modelo, corpo);
  casacoDoGuardiao(modelo, corpo, pose);
  cachecol(modelo, corpo, pose);
  cabeca(modelo, corpo, pose);
  testeiraDoGuardiao(modelo, corpo);
  espadaLonga(modelo, corpo.arma);
  return modelo;
}

function calca(m: Modelo, c: Esqueleto): void {
  for (const [L] of LADOS) {
    m.grupo(0.05)
      .cone(CALCA, c[`qua${L}`], c[`joe${L}`], 0.098, 0.066)
      .cone(CALCA, c[`joe${L}`], misV(c[`joe${L}`], c[`tor${L}`], 0.35), 0.068, 0.066);
  }
}

function botasDoGuardiao(m: Modelo, c: Esqueleto): void {
  for (const [L] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    const cano = misV(joelho, tornozelo, 0.28);
    m.grupo(0.05)
      .cone(COURO, cano, tornozelo, 0.08, 0.056)
      .cone(COURO, em(pe, [0, -0.02, -0.02]), em(pe, [0, -0.045, 0.13]), 0.056, 0.043);
    m.grupo(0).cone(LATAO, cano, som(cano, vez(sub(tornozelo, cano), 0.08)), 0.088, 0.086);
    // Joelheira de aço
    m.grupo(0).ovo(ACO, { ...pe, o: som(joelho, rumo(pe, [0, 0, 0.03])) }, [0.062, 0.07, 0.05]);
  }
}

function casacoDoGuardiao(m: Modelo, c: Esqueleto, pose: Pose): void {
  const { quadril, lombar, peito } = c;
  m.grupo(0.1)
    .ovo(CASACO, mover(quadril, [0, 0.03, 0]), [0.135, 0.12, 0.105])
    .ovo(CASACO, mover(peito, [0, 0.06, 0.005]), [0.172, 0.19, 0.12]);
  for (const s of [-1, 1]) {
    const deTras = virar(mover(quadril, [s * 0.075, 0.02, -0.085]), s * 0.25);
    m.grupo(0.03);
    aba(m, CASACO, deTras, [0.16, 0.2], 0.5, 5, pose, { fase: s * 0.08, abre: s * 0.1 });
    m.grupo(0.03);
    const doForro = mover(deTras, [0, -0.005, 0.024]);
    aba(m, FORRO, doForro, [0.13, 0.17], 0.46, 5, pose, { fase: s * 0.08, abre: s * 0.09, grosso: 0.012 });
    m.grupo(0.03);
    const daFrente = mover(quadril, [s * 0.11, 0.02, 0.05]);
    aba(m, CASACO, daFrente, [0.11, 0.1], 0.24, 3, pose, { fase: s * 0.1, abre: s * 0.25, solta: 0.5 });
  }
  // Abertura do casaco, cinto e correia da espada
  m.grupo(0).cone(LINHO, em(peito, [0, 0.18, 0.117]), em(peito, [0, -0.06, 0.124]), 0.022, 0.018);
  m.grupo(0)
    .ovo(COURO, mover(lombar, [0, 0.08, 0]), [0.15, 0.034, 0.12])
    .caixa(LATAO, mover(lombar, [0, 0.08, 0.12]), [0.034, 0.03, 0.012], 0.01);
  m.grupo(0).cone(COURO, em(peito, [0.15, 0.17, 0.06]), em(lombar, [-0.12, 0.1, 0.08]), 0.02, 0.02);

  for (const [L, s] of LADOS) {
    const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
    const no = (t: number) => misV(cotovelo, mao, t);
    m.grupo(0.05).cone(CASACO, ombro, cotovelo, 0.074, 0.055).cone(CASACO, cotovelo, no(0.3), 0.055, 0.055);
    m.grupo(0).cone(LINHO, no(0.26), no(0.33), 0.066, 0.066);
    m.grupo(0.02).cone(COURO, no(0.34), no(0.9), 0.062, 0.046).ovo(COURO, { ...peito, o: mao }, [0.05, 0.055, 0.05]);
    ombreira(m, peito, ombro, s);
  }
}

/** Três placas que descem pelo ombro. A da esquerda, sem espada, é maior. */
function ombreira(m: Modelo, peito: Base, ombro: V3, s: number): void {
  const k = s > 0 ? 1.12 : 0.92;
  const placa = (angulo: number, x: number, y: number, raios: V3) =>
    m
      .grupo(0)
      .ovo(ACO, { ...tombar(peito, -s * angulo), o: som(ombro, rumo(peito, [s * x * k, y * k, 0])) }, vez(raios, k));
  placa(0.95, 0.066, -0.035, [0.08, 0.042, 0.088]);
  placa(0.5, 0.024, 0.032, [0.1, 0.062, 0.104]);
}

function cachecol(m: Modelo, { peito }: Esqueleto, pose: Pose): void {
  m.grupo(0.05)
    .ovo(SOPRO, inclinar(mover(peito, [0, 0.235, 0.005]), 0.15), [0.13, 0.05, 0.115])
    .ovo(SOPRO, mover(peito, [0.03, 0.185, 0.09]), [0.07, 0.045, 0.042]);
  m.grupo(0.03);
  fita(m, SOPRO, em(peito, [0.05, 0.23, -0.09]), 0.95, 8, [0.042, 0.034], pose, { luz: 0.06 });
  m.grupo(0.03);
  fita(m, SOPRO, em(peito, [-0.02, 0.23, -0.09]), 0.72, 6, [0.038, 0.028], pose, { fase: 0.28 });
}

/** Mechas: de onde saem e até onde vão, em raios da cabeça; a grossura na raiz; quanto o vento as leva. */
const MECHAS: readonly (readonly [raiz: V3, ponta: V3, grossura: number, solta: number])[] = [
  // Franja, alta o bastante para os olhos aparecerem
  [[-0.52, 0.86, 0.28], [-0.98, 0.2, 0.56], 0.22, 0.6],
  [[-0.24, 0.98, 0.36], [-0.68, 0.42, 0.84], 0.23, 0.6],
  [[0.08, 1, 0.38], [-0.08, 0.26, 1.08], 0.22, 0.6],
  [[0.36, 0.96, 0.34], [0.4, 0.5, 0.94], 0.23, 0.6],
  [[0.62, 0.82, 0.22], [0.96, 0.24, 0.56], 0.21, 0.6],
  // Costeletas
  [[-0.84, 0.35, -0.08], [-1.02, -0.7, 0.08], 0.24, 0.8],
  [[0.84, 0.35, -0.08], [1.02, -0.7, 0.08], 0.24, 0.8],
  // Topo espetado
  [[0.1, 0.92, 0.1], [0.62, 1.42, 0.02], 0.4, 1.3],
  [[-0.28, 0.9, 0.05], [-0.46, 1.44, -0.3], 0.42, 1.3],
  [[0.42, 0.8, -0.2], [1.04, 1.02, -0.6], 0.4, 1.3],
  [[0, 0.84, -0.38], [0.16, 1.36, -0.98], 0.44, 1.4],
  [[-0.45, 0.74, -0.25], [-1.06, 1.08, -0.66], 0.38, 1.3],
  // Atrás
  [[-0.6, 0.5, -0.55], [-1.12, 0.66, -1.16], 0.32, 1.4],
  [[0.62, 0.42, -0.6], [1.14, 0.44, -1.22], 0.32, 1.4],
  [[-0.42, 0.05, -0.8], [-0.72, -0.42, -1.36], 0.32, 1.5],
  [[0.42, 0.05, -0.8], [0.72, -0.46, -1.36], 0.32, 1.5],
  [[0, 0.2, -0.86], [0, -0.18, -1.6], 0.34, 1.5],
  [[-0.2, -0.25, -0.76], [-0.28, -0.98, -1.1], 0.3, 1.5],
  [[0.25, -0.25, -0.76], [0.34, -0.98, -1.1], 0.3, 1.5],
];

const CORES_DO_OLHO = {
  E: hex('#23122b'),
  B: hex('#ffffff'),
  C: hex('#1897a8'),
  L: hex('#6ff0dc'),
  R: hex('#a8574f'),
};

function cabeca(m: Modelo, { peito, pescoco, cabeca: c }: Esqueleto, pose: Pose): void {
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number) => em(c, [x * r, y * r, z * r]);
  m.grupo(0).cone(PELE, em(peito, [0, 0.2, 0]), pescoco, 0.05, 0.05);
  m.grupo(0.05)
    .ovo(PELE, mover(c, [0, r * 0.08, 0]), [r * 0.86, r * 0.92, r * 0.9])
    .cone(PELE, h(0, -0.28, 0.22), h(0, -0.72, 0.46), r * 0.6, r * 0.2);
  for (const s of [-1, 1]) m.grupo(0.02).ovo(PELE, mover(c, [s * r * 0.86, -r * 0.18, -r * 0.02]), [0.022, 0.042, 0.034]);

  const sopro = pose.vento * 0.28 * Math.max(0, Math.cos(pose.movimento));
  const deLado = pose.vento * 0.2 * Math.sin(pose.movimento);
  const tremor = 0.06 * Math.sin(Math.PI * 2 * pose.onda);
  m.grupo(0.022).ovo(CABELO, mover(c, [0, r * 0.3, -r * 0.14]), [r, r * 0.86, r * 0.98]);
  for (const [raiz, [x, y, z], grossura, solta] of MECHAS) {
    const ponta = h(
      x + (tremor - deLado) * solta,
      y + (sopro * 0.5 + tremor) * solta,
      z - sopro * solta,
    );
    m.cone(CABELO, h(...raiz), ponta, grossura * r, 0.025 * r);
  }

  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.4, -0.2, 0.84),
      normal: uni(rumo(c, [s * 0.55, -0.05, 1])),
      folga: 0.12,
      minimo: 0.12,
      cores: CORES_DO_OLHO,
      desenho: (frente, lado) => {
        if (frente <= 0.6) return ['EE', 'EC', '.L'];
        return lado * s > 0 || Math.abs(lado) < 0.1 ? ['EEE', 'BEC', '.CL'] : ['EEE', 'CEB', 'LC.'];
      },
    });
  }
  m.carimbo({
    p: h(0.02, -0.62, 0.8),
    normal: rumo(c, [0, 0, 1]),
    folga: 0.12,
    minimo: 0.5,
    cores: CORES_DO_OLHO,
    desenho: ['RR'],
  });
}

/** Aro de aço por cima da franja, com abas nas têmporas: mostra a peça sem esconder o rosto. */
function testeiraDoGuardiao(m: Modelo, { cabeca: c }: Esqueleto): void {
  const r = CORPO.cabeca;
  const noAro = (angulo: number): V3 =>
    em(c, [Math.sin(angulo) * r * 1.04, r * (0.56 + 0.22 * Math.cos(angulo)), Math.cos(angulo) * r * 0.98]);
  m.grupo(0);
  const partes = 8;
  for (let i = 0; i < partes; i++) {
    const [a, b] = [i, i + 1].map((j) => noAro(-1.75 + (3.5 * j) / partes)) as [V3, V3];
    m.cone(ACO, a, b, 0.017, 0.017);
  }
  m.grupo(0).ovo(LATAO, { ...c, o: noAro(0) }, [0.028, 0.03, 0.02]);
  for (const s of [-1, 1]) {
    const aba = tombar(mover(c, [s * r * 1.05, r * 0.6, -r * 0.1]), -s * 0.2);
    m.grupo(0).caixa(ACO, inclinar(aba, -0.5), [0.012, 0.07, 0.034], 0.01);
  }
}

function espadaLonga(m: Modelo, arma: Base): void {
  const [comprimento, largura, guarda] = [0.92, 0.058, 0.13];
  m.grupo(0)
    .cone(COURO, em(arma, [0, -0.1, 0]), em(arma, [0, 0.07, 0]), 0.024, 0.022)
    .ovo(LATAO, mover(arma, [0, -0.12, 0]), [0.035, 0.035, 0.035]);
  m.grupo(0).cone(LATAO, em(arma, [-guarda, 0.085, 0]), em(arma, [guarda, 0.085, 0]), 0.026, 0.026);
  m.grupo(0)
    .caixa(ACO, mover(arma, [0, 0.08 + comprimento * 0.46, 0]), [largura, comprimento * 0.46, 0.022], 0.012)
    .cone(ACO, naLamina(arma, 0.08 + comprimento * 0.88), naLamina(arma, 0.08 + comprimento), largura * 0.8, 0.01);
}
