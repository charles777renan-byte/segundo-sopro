import { pose } from '../heroi/poses.ts';
import { ACO, COURO, MADEIRA } from '../heroi/materiais.ts';
import { em, inclinar, misV, mover, rumo, som, type V3 } from '../vetores.ts';
import { bigode, cabelo, NUCA } from './cabelo.ts';
import { medidas, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { botas, cabo, calca, mangas, tronco } from './roupas.ts';
import { BRANCO, OLIVA, PALHA, TERRA, VINHO } from './tecidos.ts';

/** Bento Moinho: chapéu de palha, suspensórios e as duas mãos descansando na enxada. */
export const bento: Morador = {
  medidas: medidas(0.98, { ombro: 0.2 }),
  pose: (s, co) =>
    pose({
      quadril: [0.02, -0.03 + 0.005 * s, -0.03],
      inclinacao: 0.16 + 0.015 * s,
      // Balança a cabeça, olhando o trigo
      giroDaCabeca: 0.14 * co,
      queixo: 0.02,
      peE: [0.15, 0, 0.08, 0],
      peD: [-0.15, 0, -0.02, 0],
      maoE: [0.05, -0.2, 0.34],
      maoD: [-0.03, -0.26, 0.34],
      lado: 0.3 * s,
    }),
  vestir(g) {
    const { m, c } = g;
    calca(g, TERRA, 1.1);
    botas(g, COURO, 0.5);
    tronco(g, OLIVA, { largo: 1.06, barriga: 0.05 });
    m.grupo(0.05).ovo(TERRA, mover(c.quadril, [0, 0.06, 0.01]), [0.165, 0.12, 0.14]);
    for (const s of [-1, 1]) {
      m.grupo(0).cone(TERRA, em(c.lombar, [s * 0.085, 0.1, 0.145]), em(c.peito, [s * 0.1, 0.18, 0.1]), 0.022, 0.022).cone(TERRA, em(c.peito, [s * 0.1, 0.2, 0.05]), em(c.lombar, [s * -0.06, 0.08, -0.12]), 0.022, 0.022);
    }
    mangas(g, OLIVA, { ate: 0.25, grossa: 1.1, punho: OLIVA });
    m.grupo(0.03).ovo(VINHO, mover(c.peito, [0, 0.2, 0.03]), [0.11, 0.045, 0.1]);
    rosto(g, { iris: 'castanha', olhar: 'cansado', nariz: 0.8 });
    cabelo(g, BRANCO, NUCA, { touca: 0.96 });
    bigode(g, BRANCO, 0.62, -0.28);
    chapeu(g);
    enxada(g, misV(c.maoE, c.maoD, 0.5));
  },
};

function chapeu(g: Gente): void {
  const r = g.k.cabeca;
  const aro = inclinar(mover(g.c.cabeca, [0, r * 0.62, -r * 0.05]), -0.14);
  const { m } = g;
  m.grupo(0.02).ovo(PALHA, aro, [r * 1.95, r * 0.12, r * 1.85]);
  m.grupo(0.05).cone(PALHA, em(aro, [0, r * 0.1, 0]), em(aro, [0, r * 0.62, 0]), r * 0.98, r * 0.78);
  m.grupo(0).ovo(VINHO, mover(aro, [0, r * 0.26, 0]), [r * 1.06, r * 0.13, r * 1.06]);
  // Palha solta na aba
  for (const a of [0.5, 2.2, 3.9, 5.2]) m.grupo(0).cone(PALHA, em(aro, [Math.sin(a) * r * 1.8, 0, Math.cos(a) * r * 1.7]), em(aro, [Math.sin(a + 0.12) * r * 2.25, r * 0.06, Math.cos(a + 0.12) * r * 2.1]), 0.014, 0.006);
}

/** A lâmina fica no chão, virada para o lado: assim se vê que é enxada e não pá. */
function enxada(g: Gente, mao: V3): void {
  const alto = mao[1];
  const no = cabo(g, MADEIRA, mao, [0.02, -1, 0.1], [0.1, alto - 0.02], 0.024);
  const pe = no(alto - 0.05);
  g.m.grupo(0.02).caixa(ACO, inclinar(mover({ ...g.c.quadril, o: pe }, [0.1, 0.05, 0.02]), 0.5), [0.115, 0.016, 0.085], 0.01);
  g.m.grupo(0).cone(ACO, no(alto - 0.16), som(pe, rumo(g.c.quadril, [0, 0, 0.03])), 0.032, 0.034);
}

