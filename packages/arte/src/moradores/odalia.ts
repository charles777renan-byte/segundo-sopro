import { pose } from '../heroi/poses.ts';
import { COURO, CREME, LATAO } from '../heroi/materiais.ts';
import { apontar, em, mover, som, type V3 } from '../vetores.ts';
import { cabelo } from './cabelo.ts';
import { medidas, naCabeca, type Gente, type Morador } from './gente.ts';
import { rosto } from './rosto.ts';
import { cinto, mangas, saia, tronco } from './roupas.ts';
import { CERA, GRISALHO, OURO_VELHO } from './tecidos.ts';

/** Irmã Odália, do Farol: hábito claro, véu com aro dourado e a lanterna que nunca apaga. */
export const odalia: Morador = {
  medidas: medidas(0.98),
  pose: (s, co) =>
    pose({
      quadril: [0, 0.004 * s, 0],
      inclinacao: 0.04 + 0.01 * s,
      giroDoQuadril: -0.1,
      giroDaCabeca: 0.1,
      queixo: -0.04 + 0.03 * co,
      peE: [0.09, 0, 0.05, 0],
      peD: [-0.09, 0, 0, 0],
      maoE: [0.1, -0.24 + 0.008 * s, 0.24],
      maoD: [-0.44, 0.06 + 0.015 * s, 0.26],
      lado: 0.8 * co,
    }),
  vestir(g) {
    saia(g, CREME, { roda: 0.31, debrum: OURO_VELHO, pregas: 12 });
    tronco(g, CREME);
    mangas(g, CREME, { ate: 0.72, boca: 1.5, punho: OURO_VELHO });
    cinto(g, OURO_VELHO);
    estola(g);
    rosto(g, { iris: 'mel', olhar: 'cansado', sorriso: true });
    cabelo(g, GRISALHO, [[[-0.2, 0.9, 0.4], [-0.8, 0.35, 0.62], 0.24], [[0.2, 0.9, 0.4], [0.8, 0.35, 0.62], 0.24]], { touca: 0.98 });
    veu(g);
    lanterna(g, g.c.maoD);
  },
};

function estola({ m, c }: Gente): void {
  for (const s of [-1, 1]) {
    const fim = em(c.quadril, [s * 0.08, -0.4, 0.24]);
    m.grupo(0.02).cone(OURO_VELHO, em(c.peito, [s * 0.075, 0.2, 0.1]), em(c.lombar, [s * 0.05, 0.04, 0.13]), 0.026, 0.026).cone(OURO_VELHO, em(c.lombar, [s * 0.05, 0.04, 0.13]), fim, 0.026, 0.034);
  }
}

function veu(g: Gente): void {
  const { m, c, p } = g;
  const r = g.k.cabeca;
  const h = naCabeca(g);
  m.grupo(0.06).ovo(CREME, mover(c.cabeca, [0, r * 0.34, -r * 0.24]), [r * 1.08, r * 0.92, r * 1.0]);
  for (const s of [-1, 1]) {
    m.cone(CREME, h(s * 0.86, 0.3, -0.25), em(c.peito, [s * 0.15, 0.08, -0.06]), r * 0.3, 0.07);
    m.cone(CREME, h(s * 0.4, 0.1, -0.85), em(c.peito, [s * 0.1 + 0.015 * p.lado, -0.24, -0.2]), r * 0.45, 0.075);
  }
  // Aro do Farol, com um sol pequeno na testa
  m.grupo(0);
  const noAro = (a: number): V3 => h(Math.sin(a) * 1.06, 0.66 + 0.12 * Math.cos(a), Math.cos(a) * 1.0 - 0.14);
  for (let i = -5; i < 5; i++) m.cone(LATAO, noAro(i * 0.34), noAro((i + 1) * 0.34), 0.02, 0.02);
  m.grupo(0).ovo(LATAO, { ...c.cabeca, o: h(0, 0.86, 0.9) }, [0.042, 0.048, 0.022]);
}

/** Pende da mão e balança devagar: a luz é a mesma dos postes, quente. */
function lanterna({ m, p }: Gente, mao: V3): void {
  const balanco = 0.035 * p.lado;
  const topo = som(mao, [balanco * 0.4, -0.09, 0.03]);
  const meio = som(mao, [balanco, -0.27, 0.03]);
  const b = apontar(meio, [topo[0] - meio[0], topo[1] - meio[1], 0], [1, 0, 0]);
  m.grupo(0).cone(OURO_VELHO, mao, topo, 0.014, 0.014);
  m.grupo(0.01).cone(OURO_VELHO, em(b, [0, 0.19, 0]), em(b, [0, 0.14, 0]), 0.03, 0.085).caixa(COURO, mover(b, [0, -0.135, 0]), [0.105, 0.02, 0.105], 0.01);
  m.grupo(0).ovo(CERA, b, [0.095, 0.13, 0.095]);
  for (const [x, z] of [[0, 1.25], [1.25, 0], [-1.25, 0], [0, -1.25]] as const) m.grupo(0).cone(COURO, em(b, [x * 0.075, 0.13, z * 0.075]), em(b, [x * 0.075, -0.13, z * 0.075]), 0.012, 0.012);
}
