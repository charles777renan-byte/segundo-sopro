import { em, misV, mover, virar, type V3 } from '../vetores.ts';
import { LADOS } from './corpo.ts';
import { CORPO } from './esqueleto.ts';
import { COURO, LATAO, LILAS, LINHO, PELE } from './materiais.ts';
import { LINHO_CRU, MALVA } from './materiaisDoBoneco.ts';
import { aba, fita } from './panos.ts';
import type { Vestir } from './peca.ts';

/** Túnica de Aprendiz: linho malva até o joelho, avental cru, corda na cintura e mangas retas. */
export const tunicaDeAprendiz: Record<'cima' | 'baixo', Vestir> = {
  cima(m, c) {
    const { peito } = c;
    m.grupo(0.08)
      .ovo(MALVA, mover(peito, [0, -0.14, 0]), [0.13, 0.11, 0.106])
      .ovo(MALVA, mover(peito, [0, 0.05, 0.005]), [0.16, 0.183, 0.116]);
    // Peitilho do avental, com duas alças
    m.grupo(0).caixa(LINHO_CRU, mover(peito, [0, -0.06, 0.105]), [0.078, 0.11, 0.02], 0.018);
    for (const s of [-1, 1]) m.grupo(0).cone(LINHO_CRU, em(peito, [s * 0.065, 0.03, 0.115]), em(peito, [s * 0.1, 0.2, 0.04]), 0.018, 0.018);
    for (const [L] of LADOS) {
      const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
      const no = (t: number) => misV(cotovelo, mao, t);
      m.grupo(0.05).cone(MALVA, ombro, cotovelo, 0.072, 0.06).cone(MALVA, cotovelo, no(0.55), 0.058, 0.062);
      m.grupo(0).cone(LINHO_CRU, no(0.52), no(0.64), 0.068, 0.066);
      m.grupo(0.02).cone(PELE, no(0.62), no(0.95), 0.036, 0.038).ovo(PELE, { ...peito, o: mao }, [0.048, 0.052, 0.048]);
    }
  },
  baixo(m, c, pose) {
    const { quadril, lombar } = c;
    const joelhos = misV(c.joeE, c.joeD, 0.5);
    m.grupo(0.1).ovo(MALVA, mover(quadril, [0, 0.03, 0]), [0.138, 0.125, 0.112]).cone(MALVA, quadril.o, misV(quadril.o, joelhos, 0.9), 0.125, 0.14);
    for (const [L] of LADOS) m.cone(MALVA, c[`qua${L}`], misV(c[`qua${L}`], c[`joe${L}`], 0.94), 0.104, 0.1);
    for (const s of [-1, 1]) {
      m.grupo(0.03);
      aba(m, MALVA, virar(mover(quadril, [s * 0.075, 0.03, -0.085]), s * 0.3), [0.16, 0.2], 0.36, 4, pose, { fase: s * 0.08, abre: s * 0.14, solta: 0.7 });
    }
    // O avental segue a coxa que está na frente
    const coxa = (t: number) => misV(misV(c.quaE, c.joeE, t), misV(c.quaD, c.joeD, t), 0.5);
    const frente = (t: number): V3 => em({ ...quadril, o: coxa(t) }, [0, 0, 0.11]);
    m.grupo(0.03).cone(LINHO_CRU, em(quadril, [0, 0.04, 0.085]), frente(0.45), 0.06, 0.062).cone(LINHO_CRU, frente(0.45), frente(0.86), 0.062, 0.066);
    m.grupo(0).ovo(COURO, mover(lombar, [0, 0.07, 0]), [0.148, 0.026, 0.12]);
    m.grupo(0.01).cone(COURO, em(lombar, [-0.06, 0.06, 0.12]), em(quadril, [-0.075, -0.1, 0.13]), 0.016, 0.014);
  },
};

/** Capuz de Aprendiz: pano mole, com a beirada crua e um rabicho comprido que cai nas costas. */
export const capuzDeAprendiz: Vestir = (m, { cabeca: c, peito }, pose) => {
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
  m.grupo(0.05)
    .ovo(MALVA, mover(c, [0, r * 0.28, -r * 0.3]), [r * 1.13, r * 1.0, r * 0.98])
    .ovo(MALVA, mover(c, [0, -r * 0.45, -r * 0.4]), [r * 0.96, r * 0.7, r * 0.72])
    .cone(MALVA, h(0, 0.9, -0.5), h(0, 1.12, -1.2), r * 0.62, r * 0.34);
  fita(m, MALVA, h(0, 1.12, -1.2), 0.46, 5, [0.068, 0.022], pose, { fase: 0.1 });
  // Gola do capuz por cima dos ombros
  m.grupo(0.04).ovo(MALVA, mover(peito, [0, 0.17, -0.02]), [0.2, 0.075, 0.14]);
  const naBeirada = (a: number): V3 => h(Math.sin(a) * 1.06, 0.16 + Math.cos(a) * 1.0, 0.3 + 0.14 * Math.cos(a));
  m.grupo(0.01);
  for (let i = 0; i < 10; i++) m.cone(LINHO_CRU, naBeirada(-2.3 + 0.46 * i), naBeirada(-2.3 + 0.46 * (i + 1)), r * 0.14, r * 0.14);
};

/** Sapatos de Aprendiz: baixos, de bico, com meias listradas até o joelho. */
export const sapatosDeAprendiz: Vestir = (m, c) => {
  for (const [L] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    const no = (t: number) => misV(joelho, tornozelo, t);
    for (let i = 0; i < 4; i++) m.grupo(0).cone(i % 2 ? LILAS : LINHO, no(0.22 + i * 0.19), no(0.42 + i * 0.19), 0.068 - i * 0.005, 0.064 - i * 0.005);
    m.grupo(0.03)
      .cone(COURO, em(pe, [0, -0.02, -0.035]), em(pe, [0, -0.045, 0.1]), 0.054, 0.046)
      .cone(COURO, em(pe, [0, -0.045, 0.1]), em(pe, [0, -0.05, 0.2]), 0.046, 0.014);
    m.grupo(0).ovo(LATAO, mover(pe, [0, 0.005, 0.07]), [0.026, 0.02, 0.026]);
  }
};
