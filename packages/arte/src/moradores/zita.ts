import { pose } from '../heroi/poses.ts';
import { COURO, CREME, MADEIRA } from '../heroi/materiais.ts';
import { material } from '../material.ts';
import { em, mover, som, type V3 } from '../vetores.ts';
import { cabelo, coque } from './cabelo.ts';
import { medidas, naCabeca, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { avental, mangas, saia, sapatos, tronco } from './roupas.ts';
import { CASTANHO, MORENA, MOSTARDA, OLIVA, PALHA, VINHO } from './tecidos.ts';

const PAO = material('#4a2a14', '#8f5a2a #c98b48 #ecc07c');

/** Zita Miúda, dona da venda: redonda, de coque no alto, com um cesto maior do que ela. */
export const zita: Morador = {
  medidas: medidas(0.73, { cabeca: 0.19, ombro: 0.165, anca: 0.09 }),
  pose: (s, co) =>
    pose({
      quadril: [0, 0.008 * s, 0],
      inclinacao: -0.06,
      tombo: 0.05 * co,
      giroDaCabeca: 0.08 * co,
      queixo: 0.08,
      peE: [0.1, 0, 0.05, 0],
      peD: [-0.1, 0, 0.02, 0],
      maoE: [0.2, -0.3, 0.3],
      // Oferece um pão, mais perto e mais longe
      maoD: [-0.3, -0.08 + 0.03 * co, 0.36 + 0.06 * co],
      lado: 0.6 * co,
    }),
  vestir(g) {
    const { m, c } = g;
    sapatos(g, COURO);
    saia(g, OLIVA, { roda: 0.31, barra: 0.1, pregas: 11 });
    tronco(g, MOSTARDA, { largo: 1.12, barriga: 0.07 });
    mangas(g, MOSTARDA, { ate: 0.35, grossa: 1.35, punho: CREME, pele: MORENA });
    avental(g, CREME, { largura: 0.3, comprimento: 0.4, folga: 0.175 });
    m.grupo(0).ovo(VINHO, mover(c.peito, [0, 0.15, 0.01]), [0.1, 0.035, 0.09]);
    rosto(g, { pele: MORENA, iris: 'castanha', sorriso: true });
    cabelo(g, CASTANHO, [[[0.05, 1, 0.3], [-0.75, 0.4, 0.66], 0.32], [[-0.05, 1, 0.3], [0.75, 0.4, 0.66], 0.32]], { touca: 1.02 });
    // Coque preso com uma fita, e cachos que escapam nas orelhas
    coque(g, CASTANHO, [0, 1.5, -0.35], 0.5);
    for (const s of [-1, 1]) {
      coque(g, CASTANHO, [s * 0.95, -0.15, 0.0], 0.24);
      coque(g, CASTANHO, [s * 0.92, -0.5, 0.05], 0.19);
      m.grupo(0.01).cone(VINHO, naCabeca(g)(0, 1.1, 0.05), naCabeca(g)(s * 0.55, 1.3, 0.1), 0.02, 0.05);
    }
    cesto(g);
    pao(g, som(c.maoD, [0, 0.07, 0.02]));
  },
};

function pao({ m }: Gente, o: V3): void {
  m.grupo(0).cone(PAO, som(o, [-0.07, 0, 0]), som(o, [0.07, 0.01, 0]), 0.05, 0.05);
}

/** No braço esquerdo, com a alça por cima e a mercadoria transbordando. */
function cesto(g: Gente): void {
  const { m, c } = g;
  const centro = som(c.maoE, [0.08, -0.14, 0.0]);
  const b = { ...c.quadril, o: centro };
  m.grupo(0.01).cone(PALHA, em(b, [0, -0.06, 0]), em(b, [0, 0.04, 0]), 0.11, 0.145, -0.08);
  m.grupo(0).ovo(PALHA, mover(b, [0, 0.085, 0]), [0.172, 0.026, 0.172], 0.06).ovo(MADEIRA, mover(b, [0, -0.03, 0]), [0.137, 0.014, 0.137]);
  for (let i = -4; i < 4; i++) {
    const no = (a: number) => em(b, [Math.sin(a) * 0.15, 0.09 + Math.cos(a) * 0.16, 0]);
    m.grupo(0.01).cone(MADEIRA, no(i * 0.39), no((i + 1) * 0.39), 0.017, 0.017);
  }
  for (const [x, z, raio, cor] of [[-0.07, 0.07, 0.056, VINHO], [0.05, 0.085, 0.05, OLIVA], [0.09, -0.02, 0.056, VINHO], [-0.03, -0.07, 0.06, MOSTARDA]] as const) {
    m.grupo(0).ovo(cor, mover(b, [x, 0.12, z]), [raio, raio, raio], 0.08);
  }
  m.grupo(0).cone(PAO, em(b, [0.02, 0.1, 0]), em(b, [0.1, 0.27, 0.03]), 0.036, 0.03);
}
