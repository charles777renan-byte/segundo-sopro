import { pose } from '../heroi/poses.ts';
import { COURO, CREME, LATAO } from '../heroi/materiais.ts';
import { apontar, em, misV, mover, sub, type V3 } from '../vetores.ts';
import { cabelo, COSTELETAS, FRANJA_DE_LADO } from './cabelo.ts';
import { medidas, naCabeca, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { botas, calca, cinto, mangas, tronco } from './roupas.ts';
import { CASTANHO, GRISALHO, OLIVA, PRETO } from './tecidos.ts';

/** Mariel, filha do caçador: colete de couro, trança comprida e a faixa preta que ela não para de ajeitar. */
export const mariel: Morador = {
  medidas: medidas(0.98),
  pose: (s, co) =>
    pose({
      quadril: [-0.02, -0.01 + 0.004 * s, 0],
      inclinacao: 0.05,
      tombo: -0.04,
      giroDoQuadril: 0.15,
      giroDaCabeca: 0.05 + 0.08 * co,
      queixo: -0.13 + 0.03 * s,
      peE: [0.13, 0, -0.06, 0],
      peD: [-0.1, 0, 0.12, 0],
      maoE: [0.28, -0.43, 0.08],
      // Vai até a faixa no outro braço
      maoD: [0.17, -0.17 + 0.03 * s, 0.17],
      lado: 0.5 * s,
    }),
  vestir(g) {
    const { m, c } = g;
    calca(g, OLIVA);
    botas(g, COURO, 0.15);
    tronco(g, CREME, { largo: 0.95 });
    mangas(g, CREME, { ate: 0.55, grossa: 1.15, punho: COURO });
    // Colete justo, aberto na frente, e a barra em pontas
    m.grupo(0.05).ovo(COURO, mover(c.peito, [0, 0.01, -0.02]), [0.176, 0.19, 0.118]).ovo(COURO, mover(c.lombar, [0, 0.06, -0.012]), [0.15, 0.13, 0.118]);
    for (const s of [-1, 1]) {
      m.grupo(0.03).cone(COURO, em(c.peito, [s * 0.09, 0.13, 0.085]), em(c.quadril, [s * 0.075, 0.03, 0.105]), 0.045, 0.05);
      m.grupo(0.03).cone(COURO, em(c.quadril, [s * 0.1, 0.04, 0.06]), em(c.quadril, [s * 0.13, -0.15, 0.09]), 0.06, 0.03);
    }
    cinto(g, GRISALHO, LATAO, 1.04);
    faixaDeLuto(g);
    rosto(g, { iris: 'mel', olhar: 'vivo' });
    cabelo(g, CASTANHO, [...FRANJA_DE_LADO, ...COSTELETAS], { touca: 0.97 });
    tranca(g);
  },
};

function faixaDeLuto({ m, c }: Gente): void {
  const b = apontar(misV(c.ombE, c.cotE, 0.55), sub(c.cotE, c.ombE), [1, 0, 0]);
  m.grupo(0).ovo(PRETO, b, [0.106, 0.062, 0.106]);
  // As pontas do nó
  for (const s of [-1, 1]) m.grupo(0).cone(PRETO, b.o, [b.o[0] + 0.07, b.o[1] - 0.12, b.o[2] + s * 0.03], 0.026, 0.014);
}

/** Presa no alto com uma tira preta, desce pelas costas até a cintura. */
function tranca(g: Gente): void {
  const { m, c, p } = g;
  const h = naCabeca(g);
  const caminho: V3[] = [h(0, 0.85, -0.95), h(0.1, 0.55, -1.6), em(c.peito, [0.03 + 0.02 * p.lado, 0.12, -0.27]), em(c.peito, [0.04 + 0.03 * p.lado, -0.1, -0.22]), em(c.lombar, [0.05 + 0.04 * p.lado, 0.02, -0.2])];
  for (let t = 0; t < 9; t++) {
    const u = (t / 9) * (caminho.length - 1);
    const i = Math.floor(u);
    const o = misV(caminho[i]!, caminho[i + 1]!, u - i);
    m.grupo(0.008).ovo(CASTANHO, { ...c.peito, o }, [0.064 - 0.003 * t, 0.06, 0.062 - 0.003 * t], t % 2 ? 0.07 : -0.03);
  }
  m.grupo(0).ovo(PRETO, { ...c.peito, o: caminho[4]! }, [0.034, 0.022, 0.034]);
  m.grupo(0.01).cone(CASTANHO, caminho[4]!, em(c.lombar, [0.05 + 0.05 * p.lado, -0.12, -0.2]), 0.044, 0.008);
  m.grupo(0).ovo(PRETO, { ...c.cabeca, o: h(0, 0.8, -1.02) }, [0.05, 0.05, 0.04]);
  }
