import { em, type V3 } from '../vetores.ts';
import { CORPO } from './esqueleto.ts';
import { CABELO } from './materiais.ts';
import { BARBA_RALA } from './materiaisDoBoneco.ts';
import type { Vestir } from './peca.ts';

const r = CORPO.cabeca;

/** O queixo da cabeça, um pouco maior: a barba é uma casca em volta dele. */
function queixo(material: typeof CABELO, folga: number, sobe: number): Vestir {
  return (m, { cabeca: c }) => {
    const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
    m.grupo(0.03).cone(material, h(0, -0.5 + sobe, 0.2), h(0, -0.8, 0.48), r * (0.54 + folga), r * (0.2 + folga));
    // Sobe pelas bochechas até o cabelo, deixando o meio do rosto livre
    for (const s of [-1, 1]) {
      m.cone(material, h(s * 0.46, -0.72, 0.44), h(s * 0.84, -0.1, 0.02), r * (0.12 + folga), r * (0.06 + folga * 0.5));
    }
  };
}

const bigode: Vestir = (m, { cabeca: c }) => {
  const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
  for (const s of [-1, 1]) {
    m.grupo(0.01)
      .cone(CABELO, h(0, -0.47, 0.9), h(s * 0.3, -0.52, 0.8), r * 0.1, r * 0.11)
      .cone(CABELO, h(s * 0.3, -0.52, 0.8), h(s * 0.52, -0.7, 0.66), r * 0.11, r * 0.04);
  }
};

/** Na ordem da lista de barbas de `docs/conteudo/aparencia.json`, sem a primeira, que é nenhuma. */
export const BARBAS: Readonly<Record<string, Vestir>> = {
  porFazer: queixo(BARBA_RALA, 0.06, -0.12),
  bigode,
  cavanhaque(m, c, pose) {
    bigode(m, c, pose);
    const h = (x: number, y: number, z: number): V3 => em(c.cabeca, [x * r, y * r, z * r]);
    m.grupo(0.01).cone(CABELO, h(0, -0.78, 0.6), h(0, -1.08, 0.72), r * 0.2, r * 0.07);
  },
  cheia(m, c, pose) {
    queixo(CABELO, 0.1, -0.14)(m, c, pose);
    bigode(m, c, pose);
  },
  longa(m, c, pose) {
    queixo(CABELO, 0.1, -0.14)(m, c, pose);
    bigode(m, c, pose);
    const h = (x: number, y: number, z: number): V3 => em(c.cabeca, [x * r, y * r, z * r]);
    const balanco = 0.03 * Math.sin(Math.PI * 2 * pose.onda) + pose.lado * 0.02;
    // Desce por cima do cachecol e da roupa
    const ponta = em(c.peito, [balanco, 0.02, 0.23 - pose.vento * 0.02]);
    m.grupo(0.03)
      .cone(CABELO, h(0, -0.8, 0.5), em(c.peito, [balanco * 0.4, 0.2, 0.19]), r * 0.36, r * 0.34)
      .cone(CABELO, em(c.peito, [balanco * 0.4, 0.2, 0.19]), ponta, r * 0.34, r * 0.08);
  },
};
