import { em, inclinar, misV, mover, rumo, som, sub, tombar, vez, virar, type Base, type V3 } from '../vetores.ts';
import { LADOS } from './corpo.ts';
import { CORPO } from './esqueleto.ts';
import { ACO, CASACO, COURO, FORRO, LATAO, LINHO } from './materiais.ts';
import { aba, fita } from './panos.ts';
import type { Vestir } from './peca.ts';

// Peitoral de Milícia e Couraça da Muralha, cada um em duas metades: a de cima acompanha o peito, e a de
// baixo, o quadril e o vento. Separadas, a de cima se repete em muitos quadros, e a imagem fica leve.

/** Gibão curto e acolchoado, mangas claras e uma ombreira só, de couro. */
export const peitoralDeMilicia: Record<'cima' | 'baixo', Vestir> = {
  cima(m, c) {
    const { peito } = c;
    m.grupo(0.08)
      .ovo(CASACO, mover(peito, [0, -0.15, 0]), [0.13, 0.1, 0.104])
      .ovo(CASACO, mover(peito, [0, 0.055, 0.005]), [0.162, 0.185, 0.115]);
    m.grupo(0).cone(LINHO, em(peito, [0, 0.18, 0.112]), em(peito, [0, -0.07, 0.122]), 0.018, 0.016);
    for (const [L] of LADOS) {
      const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
      const no = (t: number) => misV(cotovelo, mao, t);
      m.grupo(0.05).cone(LINHO, ombro, cotovelo, 0.07, 0.056).cone(LINHO, cotovelo, no(0.4), 0.056, 0.054);
      m.grupo(0.02).cone(COURO, no(0.36), no(0.86), 0.058, 0.046).ovo(COURO, { ...peito, o: mao }, [0.048, 0.052, 0.048]);
    }
    m.grupo(0).ovo(COURO, { ...tombar(peito, -0.6), o: som(c.ombE, rumo(peito, [0.03, 0.015, 0])) }, [0.095, 0.055, 0.095]);
    m.grupo(0).cone(COURO, em(peito, [0.13, 0.16, 0.07]), em(peito, [-0.12, -0.13, 0.09]), 0.02, 0.02);
  },
  baixo(m, { quadril, lombar }, pose) {
    m.grupo(0.03).ovo(CASACO, mover(quadril, [0, 0.03, 0]), [0.135, 0.115, 0.108]);
    for (const s of [-1, 1]) {
      for (const z of [0.055, -0.07]) {
        m.grupo(0.03);
        aba(m, CASACO, virar(mover(quadril, [s * 0.075, 0.02, z]), s * 0.25), [0.15, 0.16], 0.17, 2, pose, { fase: s * 0.08, abre: s * 0.2, solta: 0.4 });
      }
    }
    m.grupo(0)
      .ovo(COURO, mover(lombar, [0, 0.07, 0]), [0.15, 0.036, 0.12])
      .caixa(ACO, mover(lombar, [0, 0.07, 0.12]), [0.03, 0.028, 0.012], 0.01);
  },
};

/** Couraça com gola erguida, ombreiras em ponta, placas no quadril e abas compridas. */
export const couracaDaMuralha: Record<'cima' | 'baixo', Vestir> = {
  cima(m, c) {
    const { peito } = c;
    m.grupo(0.05)
      .ovo(ACO, mover(peito, [0, 0.085, 0.012]), [0.182, 0.14, 0.135])
      .ovo(ACO, mover(peito, [0, -0.03, 0.01]), [0.142, 0.12, 0.118]);
    m.grupo(0).cone(LATAO, em(peito, [0, 0.17, 0.125]), em(peito, [0, -0.1, 0.13]), 0.022, 0.014);
    // Gola de aço atrás do pescoço, por fora do cachecol
    for (const a of [-1.15, -0.4, 0.4, 1.15]) {
      m.grupo(0.03).ovo(ACO, virar(mover(peito, [Math.sin(a) * 0.15, 0.25, -Math.cos(a) * 0.13]), -a), [0.075, 0.075, 0.02]);
    }
    for (const [L, s] of LADOS) {
      const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
      const no = (t: number) => misV(cotovelo, mao, t);
      m.grupo(0.05).cone(CASACO, ombro, cotovelo, 0.074, 0.058).cone(CASACO, cotovelo, no(0.25), 0.058, 0.055);
      // Manopla que abre no antebraço
      m.grupo(0.01).cone(ACO, no(0.12), no(0.85), 0.09, 0.05);
      m.grupo(0).cone(LATAO, no(0.1), no(0.17), 0.094, 0.09);
      m.grupo(0).ovo(ACO, { ...peito, o: mao }, [0.055, 0.06, 0.055]);
      const placa = (angulo: number, x: number, y: number): Base => ({
        ...tombar(peito, -s * angulo),
        o: som(ombro, rumo(peito, [s * x, y, 0])),
      });
      m.grupo(0).ovo(ACO, placa(1.0, 0.095, -0.07), [0.1, 0.05, 0.11]);
      m.grupo(0).ovo(LATAO, placa(0.6, 0.075, 0.015), [0.142, 0.045, 0.14]);
      m.grupo(0.02)
        .ovo(ACO, placa(0.5, 0.065, 0.055), [0.135, 0.075, 0.132])
        // A crista sobe para fora do ombro
        .cone(ACO, som(ombro, rumo(peito, [s * 0.08, 0.08, 0])), som(ombro, rumo(peito, [s * 0.23, 0.2, -0.02])), 0.065, 0.014);
    }
  },
  baixo(m, { quadril, lombar }, pose) {
    m.grupo(0.08).ovo(CASACO, mover(quadril, [0, 0.03, 0]), [0.135, 0.12, 0.108]).ovo(CASACO, lombar, [0.13, 0.12, 0.105]);
    for (const s of [-1, 1]) {
      const deTras = virar(mover(quadril, [s * 0.08, 0.02, -0.085]), s * 0.3);
      m.grupo(0.03);
      aba(m, CASACO, deTras, [0.16, 0.2], 0.55, 6, pose, { fase: s * 0.08, abre: s * 0.1, solta: 0.7 });
      m.grupo(0.03);
      aba(m, FORRO, mover(deTras, [0, -0.005, 0.024]), [0.13, 0.17], 0.51, 6, pose, { fase: s * 0.08, abre: s * 0.09, grosso: 0.012, solta: 0.7 });
      // Placas que protegem as coxas
      const naCoxa = tombar(mover(quadril, [s * 0.13, -0.07, 0.075]), s * 0.28);
      m.grupo(0).ovo(ACO, naCoxa, [0.075, 0.14, 0.085]);
      m.grupo(0).ovo(LATAO, mover(naCoxa, [0, -0.115, 0.004]), [0.06, 0.034, 0.075]);
    }
    m.grupo(0)
      .ovo(COURO, mover(lombar, [0, 0.07, 0]), [0.15, 0.036, 0.124])
      .ovo(LATAO, mover(lombar, [0, 0.07, 0.122]), [0.048, 0.044, 0.018]);
  },
};

/** Elmo da Muralha: casco de aço com faixa de latão, protetores de bochecha e penacho. O rosto fica à mostra. */
export const elmoDaMuralha: Vestir = (m, { cabeca: c }, pose) => {
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
  m.grupo(0.02).ovo(ACO, mover(c, [0, r * 0.44, -r * 0.22]), [r * 1.16, r * 0.98, r * 1.12]);
  // Cobre-nuca que abre para trás
  m.grupo(0.03)
    .cone(ACO, h(0, -0.1, -0.95), h(0, -0.55, -1.34), r * 0.5, r * 0.16)
    .cone(ACO, h(0.55, -0.1, -0.8), h(0.62, -0.52, -1.06), r * 0.42, r * 0.14)
    .cone(ACO, h(-0.55, -0.1, -0.8), h(-0.62, -0.52, -1.06), r * 0.42, r * 0.14);
  const naFaixa = (a: number): V3 => h(Math.sin(a) * 1.12, 0.44 + 0.1 * Math.cos(a), Math.cos(a) * 1.08 - 0.14);
  m.grupo(0.006);
  for (let i = 0; i < 10; i++) m.cone(LATAO, naFaixa(-1.9 + 0.38 * i), naFaixa(-1.9 + 0.38 * (i + 1)), r * 0.12, r * 0.12);
  // Proteção do nariz, curta: os olhos são o que dá vida ao rosto
  m.grupo(0).cone(LATAO, h(0, 0.56, 0.98), h(0, 0.06, 1.06), r * 0.12, r * 0.06);
  for (const s of [-1, 1]) {
    m.grupo(0.02)
      .caixa(ACO, inclinar(tombar(mover(c, [s * r * 0.98, -r * 0.12, r * 0.1]), s * 0.1), -0.1), [r * 0.1, r * 0.5, r * 0.34], r * 0.09)
      .cone(ACO, h(s * 0.96, -0.5, 0.24), h(s * 0.74, -0.84, 0.5), r * 0.22, r * 0.08);
    m.grupo(0).ovo(LATAO, { ...c, o: h(s * 1.1, 0.34, 0.0) }, [0.028, 0.034, 0.034]);
  }
  // Penacho vinho no alto, que cai para trás
  m.grupo(0).cone(LATAO, h(0, 1.3, 0.1), h(0, 1.5, -0.1), r * 0.2, r * 0.2);
  const sopro = pose.vento * 0.5 * Math.max(0, Math.cos(pose.movimento));
  m.grupo(0.03)
    .cone(FORRO, h(0, 1.42, 0.42), h(0, 1.86, -0.2), r * 0.16, r * 0.34)
    .cone(FORRO, h(0, 1.86, -0.2), h(0, 1.5 + sopro * 0.4, -1.06), r * 0.34, r * 0.34);
  fita(m, FORRO, h(0, 1.5 + sopro * 0.4, -1.06), 0.24, 3, [0.066, 0.018], pose);
};

/** Grevas da Muralha: perna inteira de aço, joelho em ponta e sapato de placas. */
export const grevasDaMuralha: Vestir = (m, c) => {
  for (const [L, s] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    const no = (t: number) => misV(joelho, tornozelo, t);
    m.grupo(0.02).cone(ACO, no(0.14), no(0.5), 0.088, 0.082).cone(ACO, no(0.5), tornozelo, 0.082, 0.06);
    m.grupo(0).cone(LATAO, no(0.1), no(0.17), 0.096, 0.095);
    m.grupo(0).cone(LATAO, no(0.84), no(0.92), 0.07, 0.072);
    // Placas do pé, uma por cima da outra
    m.grupo(0).cone(ACO, em(pe, [0, -0.02, -0.03]), em(pe, [0, -0.03, 0.04]), 0.062, 0.058);
    m.grupo(0).cone(ACO, em(pe, [0, -0.034, 0.05]), em(pe, [0, -0.045, 0.09]), 0.054, 0.05, -0.06);
    m.grupo(0).cone(ACO, em(pe, [0, -0.046, 0.1]), em(pe, [0, -0.055, 0.19]), 0.046, 0.012);
    // Joelheira com asa para fora e ponta para a frente
    const frente = som(joelho, rumo(pe, [0, 0.01, 0.05]));
    m.grupo(0.01).ovo(ACO, { ...pe, o: frente }, [0.078, 0.088, 0.06]).cone(ACO, frente, som(frente, rumo(pe, [0, 0.07, 0.075])), 0.045, 0.01);
    m.grupo(0).cone(LATAO, som(joelho, rumo(pe, [s * 0.06, 0, 0.02])), som(joelho, rumo(pe, [s * 0.13, 0.07, -0.05])), 0.04, 0.01);
    m.grupo(0).cone(COURO, no(0.5), som(no(0.5), vez(sub(tornozelo, joelho), 0.06)), 0.085, 0.084);
  }
};
