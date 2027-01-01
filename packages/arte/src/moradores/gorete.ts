import { pose } from '../heroi/poses.ts';
import { ACO, COURO, MADEIRA } from '../heroi/materiais.ts';
import { apontar, em, misV, mover, type V3 } from '../vetores.ts';
import { cabelo } from './cabelo.ts';
import { medidas, naCabeca, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { avental, botas, cabo, calca, mangas, tronco } from './roupas.ts';
import { CARVAO, NEGRA, PRETO, VINHO } from './tecidos.ts';

/** Gorete Fuligem, mestra da oficina: ombros largos, braços pretos de fuligem e a marreta no ombro. */
export const gorete: Morador = {
  medidas: medidas(1.03, { ombro: 0.235, anca: 0.11 }),
  pose: (s, co) =>
    pose({
      quadril: [0.02, -0.02 + 0.005 * s, 0],
      inclinacao: 0.06,
      tombo: 0.03,
      giroDoQuadril: -0.15,
      giroDaCabeca: 0.15,
      queixo: 0.0 + 0.03 * s,
      peE: [0.17, 0, 0.1, 0],
      peD: [-0.17, 0, -0.06, 0],
      // Limpa a mão no avental, para cima e para baixo
      maoE: [0.06 + 0.03 * co, -0.43 + 0.05 * co, 0.25],
      maoD: [-0.3, -0.07, 0.22],
      arma: [-0.12, 0.72, -0.68],
      lado: 0.5 * s,
    }),
  vestir(g) {
    const { m, c } = g;
    calca(g, CARVAO, 1.15);
    botas(g, COURO, 0.3);
    tronco(g, VINHO, { largo: 1.2, barriga: 0.03 });
    mangas(g, VINHO, { ate: -0.35, grossa: 1.45, pele: NEGRA });
    for (const [ombro, cotovelo, mao] of [[c.ombE, c.cotE, c.maoE], [c.ombD, c.cotD, c.maoD]] as const) {
      // Braço de quem bate ferro, e a fuligem do cotovelo para baixo
      m.grupo(0.03).cone(NEGRA, misV(ombro, cotovelo, 0.4), cotovelo, 0.078, 0.06);
      m.cone(NEGRA, cotovelo, misV(cotovelo, mao, 0.5), 0.064, 0.058);
      m.grupo(0.02).cone(PRETO, misV(cotovelo, mao, 0.45), mao, 0.06, 0.05).ovo(PRETO, { ...c.peito, o: mao }, [0.062, 0.066, 0.062]);
    }
    avental(g, COURO, { largura: 0.34, comprimento: 0.6, folga: 0.16 });
    rosto(g, { pele: NEGRA, iris: 'mel', sorriso: true });
    fuligemNoRosto(g);
    cabelo(g, PRETO, [[[-0.2, 0.7, 0.75], [-0.7, 0.3, 0.72], 0.2], [[0.3, 0.7, 0.72], [0.75, 0.35, 0.68], 0.18]], { touca: 0.97 });
    lenco(g);
    marreta(g);
  },
};

function fuligemNoRosto(g: Gente): void {
  g.m.carimbo({ p: naCabeca(g)(0.5, -0.5, 0.75), normal: g.c.cabeca.z, folga: 0.1, minimo: 0.35, cores: { F: PRETO.tons[1]! }, desenho: ['FF', '.F'] });
}

/** Amarrado atrás, com as duas pontas soltas. */
function lenco(g: Gente): void {
  const { m, c, k, p } = g;
  const r = k.cabeca;
  const h = naCabeca(g);
  m.grupo(0.03).ovo(VINHO, mover(c.cabeca, [0, r * 0.42, -r * 0.16]), [r * 1.07, r * 0.84, r * 1.03]);
  m.grupo(0).ovo(VINHO, { ...c.cabeca, o: h(0, 0.15, -1.15) }, [0.045, 0.04, 0.035], 0.1);
  for (const s of [-1, 1]) m.grupo(0.01).cone(VINHO, h(0, 0.15, -1.15), h(s * 0.45 + 0.15 * p.lado, -0.55, -1.45), 0.03, 0.04);
}

function marreta(g: Gente): void {
  const { m, c } = g;
  const d: V3 = [c.arma.y[0], c.arma.y[1], c.arma.y[2]];
  const no = cabo(g, MADEIRA, c.maoD, d, [0.18, 0.46], 0.026);
  const b = apontar(no(0.5), c.peito.x, d);
  m.grupo(0).caixa(ACO, b, [0.075, 0.13, 0.075], 0.02);
  for (const s of [-1, 1]) m.grupo(0).caixa(ACO, mover(b, [0, s * 0.125, 0]), [0.084, 0.02, 0.084], 0.012, 0.08);
  m.grupo(0).cone(MADEIRA, no(0.5), em(b, [0.1, 0, 0]), 0.02, 0.02);
}
