import { LADOS } from '../heroi/corpo.ts';
import { pose } from '../heroi/poses.ts';
import { COURO, MADEIRA } from '../heroi/materiais.ts';
import { mover, type V3 } from '../vetores.ts';
import { barba, bigode, cabelo, espelhadas } from './cabelo.ts';
import { medidas, naCabeca, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { botas, calca, mangas, saia, tronco } from './roupas.ts';
import { BRANCO, CARVAO, MOSTARDA, OLIVA, TERRA, VINHO } from './tecidos.ts';

/** Seu Ontem: dobrado em dois, barba pela cintura e um casaco que já é só remendo. */
export const ontem: Morador = {
  medidas: medidas(0.95, { corcunda: 0.09, queixo: 0.42 }),
  pose: (s, co) =>
    pose({
      quadril: [0, -0.07 + 0.004 * s, -0.08],
      inclinacao: 0.92 + 0.03 * s,
      // Cumprimenta com a cabeça todo mundo que passa
      queixo: 0.34 + 0.1 * co,
      giroDaCabeca: 0.12 * s,
      peE: [0.11, 0, 0.1, 0],
      peD: [-0.11, 0, -0.04, 0],
      maoE: [0.22, -0.3 + 0.01 * s, 0.32],
      maoD: [-0.24, -0.25, 0.42 + 0.012 * co],
      lado: 0.7 * s,
    }),
  vestir(g) {
    calca(g, CARVAO);
    botas(g, COURO, 0.6);
    saia(g, TERRA, { barra: 0.34, roda: 0.22, pregas: 9 });
    tronco(g, TERRA, { largo: 1.02 });
    // A corcunda é o ponto mais alto dele
    g.m.grupo(0.08).ovo(TERRA, mover(g.c.peito, [0, 0.1, -0.07]), [0.17, 0.15, 0.12]);
    mangas(g, TERRA, { ate: 0.78, grossa: 1.1, punho: CARVAO });
    remendos(g);
    rosto(g, { iris: 'cinza', olhar: 'cansado', nariz: 1.3, sorriso: true });
    cabelo(g, BRANCO, espelhadas([
      [[0.8, 0.3, 0], [1.3, 0.1, 0.05], 0.34, 0.3],
      [[0.75, 0.2, -0.3], [1.25, -0.35, -0.35], 0.36, 0.3],
      [[0.4, 0.1, -0.75], [0.6, -0.5, -1.2], 0.36, 0.3],
    ]), { touca: 0 });
    barba(g, BRANCO, 2.5);
    bigode(g, BRANCO, 0.6, -0.3);
    sobrancelhas(g);
    bengala(g);
  },
};

function remendos({ m, c }: Gente): void {
  const pedacos = [[c.peito, [0.1, 0.02, -0.15], MOSTARDA], [c.lombar, [-0.08, 0.06, -0.1], OLIVA], [c.quadril, [0.15, -0.12, 0.1], VINHO], [c.quadril, [-0.14, -0.2, 0.13], MOSTARDA]] as const;
  for (const [b, onde, pano] of pedacos) m.grupo(0).ovo(pano, mover(b, onde), [0.06, 0.06, 0.05]);
  for (const [L, s] of LADOS) m.grupo(0).ovo(s > 0 ? OLIVA : VINHO, { ...c.peito, o: c[`cot${L}`] }, [0.072, 0.072, 0.072]);
}

function sobrancelhas(g: Gente): void {
  const h = naCabeca(g);
  for (const s of [-1, 1]) g.m.grupo(0).cone(BRANCO, h(s * 0.18, 0.08, 0.9), h(s * 0.66, 0.1, 0.72), 0.026, 0.016);
}

function bengala({ m, c }: Gente): void {
  const mao = c.maoD;
  const no = (x: number, y: number, z: number): V3 => [mao[0] + x, y, mao[2] + z];
  m.grupo(0.01)
    .cone(MADEIRA, no(-0.02, 0.02, 0.04), no(0.01, mao[1] * 0.55, 0.0), 0.022, 0.024)
    .cone(MADEIRA, no(0.01, mao[1] * 0.55, 0), no(0, mao[1] + 0.04, 0), 0.024, 0.028)
    // Cabo torto de galho
    .cone(MADEIRA, no(0, mao[1] + 0.04, 0), no(0.01, mao[1] + 0.09, 0.06), 0.028, 0.03)
    .cone(MADEIRA, no(0.01, mao[1] + 0.09, 0.06), no(0.02, mao[1] + 0.05, 0.13), 0.03, 0.02);
}
