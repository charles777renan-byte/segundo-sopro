import type { Modelo } from '../modelo.ts';
import { em, inclinar, misV, mover, rumo, som, sub, tombar, vez, virar, type Base, type V3 } from '../vetores.ts';
import { LADOS } from './corpo.ts';
import { CORPO, type Esqueleto } from './esqueleto.ts';
import { ACO, CASACO, COURO, FORRO, LATAO, LINHO } from './materiais.ts';
import { aba } from './panos.ts';
import type { Pose } from './poses.ts';

export function botasDoGuardiao(m: Modelo, c: Esqueleto): void {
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

export function casacoDoGuardiao(m: Modelo, c: Esqueleto, pose: Pose): void {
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

/** Aro de aço por cima da franja, com abas nas têmporas: mostra a peça sem esconder o rosto. */
export function testeiraDoGuardiao(m: Modelo, { cabeca: c }: Esqueleto): void {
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
