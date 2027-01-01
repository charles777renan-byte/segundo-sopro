import type { Modelo } from '../modelo.ts';
import { em, misV, mover, rumo, som, sub, tombar, vez, virar, type V3 } from '../vetores.ts';
import { LADOS } from './corpo.ts';
import { CORPO, type Esqueleto } from './esqueleto.ts';
import { COURO, CREME, GIBAO, LATAO, LINHO, MADEIRA, MUSGO } from './materiais.ts';
import { aba } from './panos.ts';
import type { Pose } from './poses.ts';

/** Botas macias, com a dobra clara abaixo do joelho. */
export function botasDoCacador(m: Modelo, c: Esqueleto): void {
  for (const [L] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    const cano = misV(joelho, tornozelo, 0.2);
    m.grupo(0.05)
      .cone(GIBAO, cano, tornozelo, 0.074, 0.052)
      .cone(GIBAO, em(pe, [0, -0.025, -0.02]), em(pe, [0, -0.05, 0.13]), 0.052, 0.038);
    m.grupo(0.02).cone(CREME, misV(joelho, tornozelo, 0.16), misV(joelho, tornozelo, 0.36), 0.088, 0.076);
    m.grupo(0).cone(COURO, misV(joelho, tornozelo, 0.68), misV(joelho, tornozelo, 0.74), 0.068, 0.066);
  }
}

/** Túnica verde, colete de couro, capa curta e a aljava nas costas. */
export function gibaoDoCacador(m: Modelo, c: Esqueleto, pose: Pose): void {
  gibaoDeBaixo(m, c, pose);
  gibaoDeCima(m, c);
  pontasDoGibao(m, c, pose);
  aljava(m, c);
}

export function gibaoDeBaixo(m: Modelo, { quadril, lombar }: Esqueleto, pose: Pose): void {
  m.grupo(0.08).ovo(MUSGO, mover(quadril, [0, 0.02, 0]), [0.14, 0.12, 0.11]);
  for (const s of [-1, 1]) {
    const deTras = virar(mover(quadril, [s * 0.07, 0.02, -0.08]), s * 0.3);
    m.grupo(0.03);
    aba(m, MUSGO, deTras, [0.15, 0.17], 0.3, 3, pose, { fase: s * 0.08, abre: s * 0.14 });
    m.grupo(0.03);
    const daFrente = mover(quadril, [s * 0.085, 0.02, 0.06]);
    aba(m, MUSGO, daFrente, [0.13, 0.12], 0.21, 3, pose, { fase: s * 0.1, abre: s * 0.2, solta: 0.4 });
  }
  // Cinto com bolsa e a correia da aljava
  m.grupo(0)
    .ovo(COURO, mover(lombar, [0, 0.05, 0]), [0.152, 0.032, 0.122])
    .caixa(LATAO, mover(lombar, [0, 0.05, 0.122]), [0.028, 0.028, 0.012], 0.01);
  m.grupo(0).caixa(COURO, mover(quadril, [-0.15, 0.03, 0.03]), [0.035, 0.05, 0.05], 0.02);
}

export function gibaoDeCima(m: Modelo, c: Esqueleto): void {
  const { peito } = c;
  m.grupo(0.06)
    .ovo(GIBAO, mover(peito, [0, 0.05, 0.005]), [0.17, 0.18, 0.12])
    .ovo(GIBAO, mover(peito, [0, -0.09, 0]), [0.135, 0.1, 0.105]);
  m.grupo(0).cone(COURO, em(peito, [-0.13, 0.16, 0.08]), em(peito, [0.12, -0.15, 0.09]), 0.022, 0.022);

  for (const [L] of LADOS) {
    const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
    const no = (t: number) => misV(cotovelo, mao, t);
    m.grupo(0.05).cone(MUSGO, ombro, cotovelo, 0.072, 0.056).cone(MUSGO, cotovelo, no(0.25), 0.056, 0.054);
    m.grupo(0.02).cone(GIBAO, no(0.2), no(0.85), 0.066, 0.05);
    m.grupo(0).cone(LATAO, no(0.2), no(0.26), 0.068, 0.067);
    m.grupo(0).ovo(COURO, { ...peito, o: mao }, [0.05, 0.055, 0.05]);
  }

  // Capa curta por cima dos ombros
  m.grupo(0.06)
    .ovo(CREME, mover(peito, [0, 0.15, -0.01]), [0.225, 0.085, 0.15])
    .ovo(CREME, { ...tombar(peito, -0.7), o: som(c.ombE, rumo(peito, [0.015, 0.0, 0])) }, [0.09, 0.06, 0.095])
    .ovo(CREME, { ...tombar(peito, 0.7), o: som(c.ombD, rumo(peito, [-0.015, 0.0, 0])) }, [0.09, 0.06, 0.095]);
}

/** As duas pontas da capa curta, que voam com o vento. */
export function pontasDoGibao(m: Modelo, { peito }: Esqueleto, pose: Pose): void {
  for (const s of [-1, 1]) {
    const ponta = virar(mover(peito, [s * 0.09, 0.13, -0.13]), s * 0.3);
    m.grupo(0.03);
    aba(m, CREME, ponta, [0.18, 0.19], 0.28, 3, pose, { fase: s * 0.07, abre: s * 0.08, solta: 0.8 });
  }
}

/** Com capa, a aljava fica por fora dela. */
export function aljava(m: Modelo, { peito }: Esqueleto, porFora = 0): void {
  const [boca, fundo] = [em(peito, [-0.13, 0.2, -0.21 - porFora]), em(peito, [0.09, -0.19, -0.21 - porFora])];
  const paraCima = sub(boca, fundo);
  m.grupo(0.02).cone(COURO, fundo, boca, 0.05, 0.066);
  m.grupo(0).cone(LATAO, boca, som(boca, vez(paraCima, 0.07)), 0.074, 0.074);
  const flechas: readonly V3[] = [
    [-0.03, 0.0, 0.02],
    [0.025, 0.02, 0.0],
    [0, -0.01, -0.035],
  ];
  for (const desvio of flechas) {
    const pe = som(boca, rumo(peito, desvio));
    m.grupo(0).cone(MADEIRA, pe, som(pe, vez(paraCima, 0.45)), 0.012, 0.012);
    m.grupo(0).cone(LINHO, som(pe, vez(paraCima, 0.28)), som(pe, vez(paraCima, 0.55)), 0.022, 0.03);
  }
}

/** Capuz erguido: o cabelo escapa só na testa e dos lados do rosto. */
export function capuzDoCacador(m: Modelo, { cabeca: c }: Esqueleto, pose: Pose): void {
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number) => em(c, [x * r, y * r, z * r]);
  const sopro = pose.vento * 0.3 * Math.max(0, Math.cos(pose.movimento));
  m.grupo(0.05)
    .ovo(CREME, mover(c, [0, r * 0.26, -r * 0.3]), [r * 1.14, r * 1.02, r * 0.98])
    .ovo(CREME, mover(c, [0, -r * 0.45, -r * 0.42]), [r * 0.95, r * 0.7, r * 0.72])
    // A ponta cai para trás e levanta com o vento
    .cone(CREME, h(0, 0.75, -0.75), h(0, 0.4 + sopro, -1.55 - sopro), r * 0.6, r * 0.22)
    .cone(CREME, h(0, 0.4 + sopro, -1.55 - sopro), h(0, -0.1 + sopro * 2, -1.95 - sopro), r * 0.22, r * 0.05);
  // Beirada em volta do rosto
  const naBeirada = (a: number): V3 => h(Math.sin(a) * 1.06, 0.16 + Math.cos(a) * 1.0, 0.3 + 0.16 * Math.cos(a));
  const partes = 10;
  m.grupo(0.01);
  for (let i = 0; i < partes; i++) {
    const [a, b] = [i, i + 1].map((j) => naBeirada(-2.3 + (4.6 * j) / partes)) as [V3, V3];
    m.cone(CREME, a, b, r * 0.15, r * 0.15, 0.08);
  }
  // Pena de um lado só: quebra a simetria e diz para que lado ele olha
  const pena = h(0.98, 0.62, 0.12);
  const meio = h(1.12, 1.2 + sopro * 0.3, -0.35 - sopro);
  m.grupo(0.01)
    .cone(LINHO, pena, meio, 0.016, 0.036)
    .cone(LINHO, meio, h(1.1, 1.55 + sopro * 0.3, -0.95 - sopro), 0.036, 0.004);
  m.grupo(0).ovo(LATAO, { ...c, o: pena }, [0.03, 0.03, 0.03]);
}
