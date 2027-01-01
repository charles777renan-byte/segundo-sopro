import { pose } from '../heroi/poses.ts';
import { material } from '../material.ts';
import { ALMA, LAGRIMA, MORTALHA } from '../inimigos/almas.ts';
import { em, mover } from '../vetores.ts';
import { barba, bigode, cabelo, COSTELETAS, NUCA } from './cabelo.ts';
import { medidas, type Morador } from './gente.ts';
import { cicatriz, rosto } from './rosto.ts';
import { mangas, tronco } from './roupas.ts';

/** O contorno claro é a luz que escapa dele. O rosto é o que mais brilha; cabelo e barba são escuros para ele se ler. */
const LUZ = { ...ALMA, linha: 0xc4ccff, leve: 0.9, luz: 0.2 };
const PANO = { ...MORTALHA, linha: 0xc4ccff };
const PELO = material('#c4ccff', '#35356a #50509a #7476c0 #a5a8e6');

/** O Antigo, caçador que morreu e fala pelas relíquias. Só existe em retrato: barba, gola de pele e luz fria. */
export const antigo: Morador = {
  medidas: medidas(1.04, { ombro: 0.215 }),
  pose: (s) => pose({ inclinacao: 0.02 * s, queixo: 0.02, maoE: [0.3, -0.45, 0.05], maoD: [-0.3, -0.45, 0.05] }),
  vestir(g) {
    const { m, c } = g;
    tronco(g, PANO, { largo: 1.1 });
    mangas(g, PANO, { pele: ALMA });
    // Gola de pele em tufos
    for (let i = 0; i < 11; i++) {
      const a = (Math.PI * 2 * i) / 11;
      const [x, z] = [Math.sin(a), Math.cos(a)];
      m.grupo(0.01).cone(LUZ, em(c.peito, [x * 0.1, 0.2, z * 0.07]), em(c.peito, [x * 0.25, 0.1 + 0.02 * (i % 2), z * 0.17]), 0.05, 0.012, i % 2 ? -0.3 : -0.18);
    }
    // A relíquia que ainda o prende
    m.grupo(0).ovo(LAGRIMA, mover(c.peito, [0, 0.05, 0.16]), [0.04, 0.05, 0.03]);
    rosto(g, { pele: LUZ, iris: 'azul', olhar: 'cansado', nariz: 0.5, cilio: 0x1d1b38 });
    cicatriz(g, PELO, [-0.55, 0.25, 0.78], [-0.3, 0.55, 0.78]);
    cabelo(g, PELO, [
      [[0.3, 0.98, 0.3], [-0.6, 0.8, 0.6], 0.3],
      [[-0.3, 0.95, 0.3], [-1.05, 0.15, 0.2], 0.32],
      [[0.5, 0.9, 0.2], [1.05, 0.2, 0.2], 0.32],
      [[0.8, 0.2, -0.3], [1.1, -0.8, -0.3], 0.34],
      [[-0.8, 0.2, -0.3], [-1.1, -0.8, -0.3], 0.34],
      ...COSTELETAS,
      ...NUCA,
    ]);
    barba(g, PELO, 0.75);
    bigode(g, PELO, 0.5, -0.2);
  },
};
