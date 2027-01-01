import { pose } from '../heroi/poses.ts';
import { ACO, COURO, LATAO, LINHO } from '../heroi/materiais.ts';
import { em, mover, rumo, som, uni, vez } from '../vetores.ts';
import { bigode, cabelo, COSTELETAS } from './cabelo.ts';
import { medidas, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { botas, calca, mangas, tronco } from './roupas.ts';
import { CARVAO, CERA, MALVA, PRETO, VINHO } from './tecidos.ts';

/** Anselmo Linha, alfaiate: fino como agulha, a fita métrica no pescoço e uma tesoura do tamanho do braço. */
export const anselmo: Morador = {
  medidas: medidas(1.05, { ombro: 0.165, anca: 0.082, coxa: 0.46, canela: 0.45, quadril: 0.95 }),
  pose: (s, co) =>
    pose({
      quadril: [-0.02, -0.01 + 0.004 * s, 0],
      inclinacao: 0.1,
      tombo: -0.06,
      giroDoQuadril: 0.15,
      // Mede com os olhos o ombro de quem passa
      giroDaCabeca: -0.1,
      queixo: -0.02 + 0.03 * s,
      peE: [0.07, 0, -0.04, 0],
      peD: [-0.08, 0, 0.14, 0],
      maoE: [0.27, -0.3, 0.16],
      maoD: [-0.38, -0.05, 0.24],
      // Abre e fecha a tesoura
      puxada: 0.5 + 0.5 * co,
      lado: 0.7 * s,
    }),
  vestir(g) {
    const { m, c } = g;
    calca(g, CARVAO, 0.84);
    botas(g, PRETO, 0.8);
    tronco(g, LINHO, { largo: 0.78 });
    mangas(g, LINHO, { ate: 0.82, grossa: 0.92, punho: MALVA });
    m.grupo(0.05).ovo(MALVA, mover(c.peito, [0, 0.0, 0]), [0.158, 0.205, 0.138]).ovo(MALVA, mover(c.lombar, [0, 0.08, 0]), [0.128, 0.15, 0.128]).ovo(MALVA, mover(c.quadril, [0, 0.05, 0]), [0.125, 0.09, 0.122]);
    for (const s of [-1, 1]) m.grupo(0.03).cone(MALVA, em(c.quadril, [s * 0.06, 0.06, 0.07]), em(c.quadril, [s * 0.07, -0.1, 0.095]), 0.05, 0.012);
    for (const y of [0.09, 0.0, -0.09]) m.grupo(0).ovo(LATAO, mover(c.peito, [0, y, 0.14]), [0.014, 0.014, 0.01]);
    fitaMetrica(g);
    // Almofada de alfinetes no pulso
    m.grupo(0).ovo(VINHO, { ...c.peito, o: som(c.maoE, rumo(c.peito, [0.01, 0.07, -0.05])) }, [0.05, 0.042, 0.05]);
    for (const x of [-0.02, 0.025]) m.grupo(0).cone(ACO, som(c.maoE, rumo(c.peito, [x, 0.1, -0.05])), som(c.maoE, rumo(c.peito, [x * 2, 0.15, -0.05])), 0.009, 0.012);
    rosto(g, { iris: 'violeta', olhar: 'cansado', nariz: 1.0 });
    cabelo(g, PRETO, [[[-0.3, 0.95, 0.5], [-0.7, 0.7, -0.7], 0.24, 0], [[0.3, 0.95, 0.5], [0.75, 0.66, -0.7], 0.24, 0], [[0.1, 1.0, 0.5], [0.1, 0.8, -0.95], 0.26, 0], ...COSTELETAS], { touca: 0.95 });
    bigode(g, PRETO, 0.5, 0.12);
    tesoura(g);
  },
};

/** Amarela, com riscos, pendurada dos dois lados do pescoço. */
function fitaMetrica({ m, c, p }: Gente): void {
  for (const s of [-1, 1]) {
    const [gola, peito] = [em(c.peito, [s * 0.08, 0.235, -0.02]), em(c.peito, [s * 0.075, 0.1, 0.148])];
    const fim = em(c.quadril, [s * 0.075 + 0.02 * p.lado, s > 0 ? -0.04 : -0.18, 0.16]);
    m.grupo(0.01).cone(CERA, gola, peito, 0.02, 0.02, -0.25).cone(CERA, peito, fim, 0.02, 0.022, -0.25);
    for (const t of [0.25, 0.5, 0.75, 1]) m.grupo(0).ovo(COURO, { ...c.peito, o: [peito[0] + (fim[0] - peito[0]) * t, peito[1] + (fim[1] - peito[1]) * t, peito[2] + (fim[2] - peito[2]) * t] }, [0.026, 0.009, 0.026]);
  }
  m.grupo(0.01).cone(CERA, em(c.peito, [-0.08, 0.235, -0.03]), em(c.peito, [0.08, 0.235, -0.03]), 0.02, 0.02, -0.25);
}

function tesoura({ m, c, p }: Gente): void {
  const abre = 0.1 + 0.28 * p.puxada;
  const [cima, lado] = [rumo(c.peito, [0, 1, 0.25]), rumo(c.peito, [1, 0, 0])];
  const eixo = som(c.maoD, vez(cima, 0.1));
  for (const s of [-1, 1]) {
    const lamina = uni(som(cima, vez(lado, s * abre)));
    m.grupo(0).cone(ACO, eixo, som(eixo, vez(lamina, 0.34)), 0.03, 0.007);
    const anel = som(eixo, vez(uni(som(cima, vez(lado, s * (abre + 0.45)))), -0.15));
    m.grupo(0).cone(LATAO, eixo, anel, 0.018, 0.018).ovo(LATAO, { ...c.peito, o: anel }, [0.04, 0.05, 0.022]);
  }
  m.grupo(0).ovo(LATAO, { ...c.peito, o: som(eixo, rumo(c.peito, [0, 0, 0.028])) }, [0.018, 0.018, 0.012]);
}
