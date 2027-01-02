import { pose } from '../heroi/poses.ts';
import { ACO, LATAO, LINHO } from '../heroi/materiais.ts';
import { apontar, em, mover, rumo, som, uni, type V3 } from '../vetores.ts';
import { cabelo, coque } from './cabelo.ts';
import { medidas, naCabeca, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { cinto, mangas, saia, tronco } from './roupas.ts';
import { CARVAO, GRISALHO, MALVA } from './tecidos.ts';

/** Dália Tranca, banqueira: vestido fechado até o queixo, coque alto, óculos e as chaves de todos os cofres. */
export const dalia: Morador = {
  medidas: medidas(1.04, { ombro: 0.168 }),
  pose: (s, co) =>
    pose({
      quadril: [0, 0.004 * s, 0],
      inclinacao: -0.05,
      queixo: 0.07,
      giroDaCabeca: -0.08 + 0.05 * s,
      peE: [0.08, 0, 0.04, 0],
      peD: [-0.08, 0, 0, 0],
      // Ajeita os óculos com uma mão; a outra pesa as chaves
      maoE: [0.17 - 0.03 * co, 0.1 + 0.05 * co, 0.27],
      maoD: [-0.27, -0.24 + 0.02 * s, 0.24],
      lado: 0.9 * s,
    }),
  vestir(g) {
    const { m, c } = g;
    saia(g, MALVA, { roda: 0.27, pregas: 12, debrum: CARVAO, marca: 0.8 });
    tronco(g, MALVA, { largo: 0.9 });
    mangas(g, MALVA, { ate: 0.82, grossa: 0.94, punho: LINHO });
    // Mangas bufantes no ombro, gola alta de renda e um broche
    for (const ombro of [c.ombE, c.ombD]) m.grupo(0.02).ovo(MALVA, { ...c.peito, o: som(ombro, rumo(c.peito, [0, 0.02, 0])) }, [0.1, 0.095, 0.095], 0.05);
    m.grupo(0.01).cone(LINHO, em(c.peito, [0, 0.19, 0.005]), em(c.peito, [0, 0.275, 0.015]), 0.078, 0.07);
    m.grupo(0).ovo(LATAO, mover(c.peito, [0, 0.185, 0.105]), [0.026, 0.03, 0.016]);
    for (const y of [0.1, 0.02, -0.06]) m.grupo(0).ovo(LATAO, mover(c.peito, [0, y, 0.124]), [0.014, 0.014, 0.01]);
    cinto(g, CARVAO, LATAO, 0.94);
    rosto(g, { iris: 'cinza', olhar: 'severo' });
    cabelo(g, GRISALHO, [[[0, 0.95, 0.5], [0, 1.2, -0.3], 0.5], [[-0.5, 0.8, 0.4], [-0.3, 1.2, -0.3], 0.36], [[0.5, 0.8, 0.4], [0.3, 1.2, -0.3], 0.36]], { fino: 0.3 });
    coque(g, GRISALHO, [0, 1.5, -0.3], 0.52);
    coque(g, GRISALHO, [0, 1.95, -0.34], 0.34);
    m.grupo(0).cone(LATAO, naCabeca(g)(-0.75, 1.3, -0.2), naCabeca(g)(0.75, 1.62, -0.4), 0.012, 0.012);
    oculos(g);
    chaves(g);
  },
};

function oculos(g: Gente): void {
  const { m, c } = g;
  const h = naCabeca(g);
  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.4, -0.12, 0.9),
      normal: uni(rumo(c.cabeca, [s * 0.55, -0.05, 1])),
      folga: 0.16,
      minimo: 0.12,
      cores: { O: LATAO.tons[0]! },
      desenho: (frente) => (frente <= 0.6 ? ['OOO', 'O..', '...', 'O..', 'OOO'] : ['OOOOO', 'O...O', 'O...O', 'O...O', 'OOOOO']),
    });
  }
}

/** Uma argola grande, com chaves de tamanhos diferentes. */
function chaves({ m, c, p }: Gente): void {
  const centro: V3 = som(c.maoD, [0.01 * p.lado, -0.1, 0.03]);
  const b = apontar(centro, [0, 1, 0], [1, 0, 0]);
  m.grupo(0.005);
  for (let i = 0; i < 8; i++) {
    const no = (j: number) => em(b, [Math.sin((Math.PI * j) / 4) * 0.07, Math.cos((Math.PI * j) / 4) * 0.08, 0]);
    m.cone(LATAO, no(i), no(i + 1), 0.014, 0.014);
  }
  for (const [a, comprimento, metal] of [[-0.55, 0.15, ACO], [0, 0.21, LATAO], [0.55, 0.16, ACO]] as const) {
    const comeco = em(b, [Math.sin(a) * 0.07, -0.075, 0]);
    const fim = som(comeco, [Math.sin(a + 0.25 * p.lado) * comprimento * 0.6, -comprimento, 0]);
    m.grupo(0).cone(metal, comeco, fim, 0.016, 0.016).cone(metal, fim, som(fim, [0.05, 0.01, 0]), 0.018, 0.018);
  }
}
