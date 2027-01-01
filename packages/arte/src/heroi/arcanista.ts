import type { Modelo } from '../modelo.ts';
import { em, inclinar, misV, mover, tombar, virar, type V3 } from '../vetores.ts';
import { LADOS } from './corpo.ts';
import { CORPO, type Esqueleto } from './esqueleto.ts';
import { BRASA, COURO, LATAO, LILAS, LINHO, PELE, ROXO } from './materiais.ts';
import { aba } from './panos.ts';
import type { Pose } from './poses.ts';

export function botasDoArcanista(m: Modelo, c: Esqueleto): void {
  for (const [L] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    m.grupo(0.04)
      .cone(COURO, misV(joelho, tornozelo, 0.3), tornozelo, 0.064, 0.05)
      .cone(COURO, em(pe, [0, -0.03, -0.02]), em(pe, [0, -0.05, 0.12]), 0.05, 0.036)
      // Bico virado para cima
      .cone(COURO, em(pe, [0, -0.05, 0.12]), em(pe, [0, 0.0, 0.2]), 0.036, 0.012);
    m.grupo(0).cone(LATAO, misV(joelho, tornozelo, 0.8), misV(joelho, tornozelo, 0.88), 0.06, 0.06);
  }
}

/** Túnica comprida: na frente ela acompanha as pernas, atrás ela voa. */
export function tunicaDoArcanista(m: Modelo, c: Esqueleto, pose: Pose): void {
  tunicaDeBaixo(m, c, pose);
  tunicaDeCima(m, c);
}

export function tunicaDeBaixo(m: Modelo, c: Esqueleto, pose: Pose): void {
  const { quadril, lombar } = c;
  m.grupo(0.1).ovo(ROXO, mover(quadril, [0, 0.03, 0]), [0.14, 0.13, 0.115]).ovo(ROXO, mover(lombar, [0, 0.1, 0]), [0.135, 0.1, 0.11]);
  // A saia cobre as duas pernas e o vão entre elas
  const naCanela = (L: 'E' | 'D', t: number) => misV(c[`joe${L}`], c[`tor${L}`], t);
  const joelhos = misV(c.joeE, c.joeD, 0.5);
  const canelas = (t: number) => misV(naCanela('E', t), naCanela('D', t), 0.5);
  m.grupo(0.12).cone(ROXO, quadril.o, joelhos, 0.13, 0.15).cone(ROXO, joelhos, canelas(0.5), 0.15, 0.165);
  for (const [L] of LADOS) {
    m.cone(ROXO, c[`qua${L}`], c[`joe${L}`], 0.105, 0.1).cone(ROXO, c[`joe${L}`], naCanela(L, 0.5), 0.1, 0.11);
  }
  m.grupo(0.1).cone(LATAO, canelas(0.54), canelas(0.6), 0.168, 0.17);
  for (const [L] of LADOS) m.cone(LATAO, naCanela(L, 0.54), naCanela(L, 0.6), 0.112, 0.113);
  for (const s of [-1, 1]) {
    const deTras = virar(mover(quadril, [s * 0.075, 0.04, -0.09]), s * 0.3);
    m.grupo(0.03);
    aba(m, ROXO, deTras, [0.17, 0.25], 0.62, 6, pose, { fase: s * 0.08, abre: s * 0.12 });
    m.grupo(0.03);
    const doForro = mover(deTras, [0, -0.005, 0.024]);
    aba(m, LILAS, doForro, [0.14, 0.22], 0.58, 6, pose, { fase: s * 0.08, abre: s * 0.11, grosso: 0.012 });
  }
  // Cinto e um livro preso nele
  m.grupo(0)
    .ovo(LILAS, mover(lombar, [0, 0.07, 0]), [0.152, 0.042, 0.124])
    .ovo(LATAO, mover(lombar, [0, 0.07, 0.122]), [0.034, 0.036, 0.016]);
  m.grupo(0).caixa(COURO, tombar(mover(quadril, [0.165, -0.02, 0.02]), 0.15), [0.024, 0.07, 0.055], 0.01);
  m.grupo(0).caixa(LINHO, tombar(mover(quadril, [0.166, -0.02, 0.028]), 0.15), [0.016, 0.06, 0.055], 0.004);
}

export function tunicaDeCima(m: Modelo, c: Esqueleto): void {
  const { peito } = c;
  m.grupo(0.1)
    .ovo(ROXO, mover(peito, [0, -0.13, 0]), [0.135, 0.11, 0.11])
    .ovo(ROXO, mover(peito, [0, 0.05, 0.005]), [0.165, 0.185, 0.12]);
  // Faixa dourada na frente
  m.grupo(0).cone(LATAO, em(peito, [0, 0.17, 0.112]), em(peito, [0, -0.08, 0.122]), 0.014, 0.014);

  for (const [L] of LADOS) {
    const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
    const no = (t: number) => misV(cotovelo, mao, t);
    // Manga larga, que abre até o punho
    m.grupo(0.05).cone(ROXO, ombro, cotovelo, 0.074, 0.068).cone(ROXO, cotovelo, no(0.62), 0.066, 0.088);
    m.grupo(0).cone(LILAS, no(0.62), no(0.68), 0.092, 0.084);
    m.grupo(0.02).cone(PELE, no(0.7), no(0.95), 0.036, 0.038).ovo(PELE, { ...peito, o: mao }, [0.048, 0.052, 0.048]);
  }

  // Gola larga sobre os ombros
  m.grupo(0.05).ovo(LILAS, mover(peito, [0, 0.145, -0.005]), [0.215, 0.07, 0.145]);
  m.grupo(0.05).ovo(ROXO, mover(peito, [0, 0.165, -0.005]), [0.2, 0.072, 0.135]);
}

/** Chapéu de aba larga, com a ponta caída. A câmera olha de cima, mas a aba deixa os olhos de fora. */
export function chapeuDoArcanista(m: Modelo, { cabeca: c }: Esqueleto, pose: Pose): void {
  const r = CORPO.cabeca;
  const tremor = 0.08 * Math.sin(Math.PI * 2 * pose.onda);
  const sopro = pose.vento * 0.45 * Math.max(0, Math.cos(pose.movimento));
  const deLado = pose.vento * 0.3 * Math.sin(pose.movimento);
  const chapeu = inclinar(mover(c, [0, r * 0.62, -r * 0.08]), -0.16);
  const h = (x: number, y: number, z: number): V3 => em(chapeu, [x * r, y * r, z * r]);
  m.grupo(0.02).ovo(ROXO, chapeu, [r * 1.85, r * 0.13, r * 1.75]);
  m.grupo(0.08)
    .cone(ROXO, h(0, 0.1, 0), h(0, 0.8, -0.05), r * 0.98, r * 0.66)
    .cone(ROXO, h(0, 0.8, -0.05), h(0.12 - deLado * 0.5, 1.42, -0.42), r * 0.66, r * 0.36)
    .cone(
      ROXO,
      h(0.12 - deLado * 0.5, 1.42, -0.42),
      h(0.4 - deLado, 1.35 + sopro * 0.5 + tremor, -1.15 - sopro),
      r * 0.36,
      r * 0.08,
    );
  m.grupo(0).cone(LATAO, h(0, 0.16, 0), h(0, 0.36, -0.01), r * 1.0, r * 0.93);
  m.grupo(0).ovo(BRASA, { ...chapeu, o: h(0, 0.3, 0.98) }, [0.034, 0.042, 0.024]);
  m.grupo(0).ovo(LATAO, { ...chapeu, o: h(0.42 - deLado, 1.3 + sopro * 0.5 + tremor, -1.22 - sopro) }, [0.03, 0.03, 0.03]);
}
