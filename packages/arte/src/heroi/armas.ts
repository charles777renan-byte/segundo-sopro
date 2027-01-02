import type { Material } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { em, mis, misV, mover, som, sub, uni, vez, type Base, type V3 } from '../vetores.ts';
import type { Esqueleto } from './esqueleto.ts';
import { ACO, BRASA, COURO, LATAO, LINHO, MADEIRA, SOPRO } from './materiais.ts';
import type { Pose } from './poses.ts';

/** Lâmina larga que afina até a ponta, e guarda caída para os lados. */
export function espadaLonga(m: Modelo, arma: Base): void {
  m.grupo(0)
    .cone(COURO, em(arma, [0, -0.09, 0]), em(arma, [0, 0.06, 0]), 0.025, 0.024)
    .ovo(LATAO, mover(arma, [0, -0.115, 0]), [0.038, 0.038, 0.038]);
  m.grupo(0)
    .cone(LATAO, em(arma, [-0.12, 0.055, 0]), em(arma, [0, 0.08, 0]), 0.022, 0.034)
    .cone(LATAO, em(arma, [0, 0.08, 0]), em(arma, [0.12, 0.055, 0]), 0.034, 0.022);
  m.grupo(0)
    .caixa(ACO, mover(arma, [0, 0.38, 0]), [0.064, 0.29, 0.022], 0.014)
    .cone(ACO, em(arma, [0, 0.64, 0]), em(arma, [0, 0.86, 0]), 0.06, 0.008);
}

/** Metade de cima do arco, da empunhadura à ponta: altura e recuo, em metros. A de baixo é igual. */
const CURVA: readonly (readonly [y: number, z: number])[] = [
  [0.07, 0],
  [0.22, 0.045],
  [0.4, 0],
  [0.55, -0.12],
  [0.63, -0.1],
];

/** Na mão esquerda. Com a corda puxada, as pontas vergam e a flecha aparece. */
export function arcoLongo(m: Modelo, { arco, maoD }: Esqueleto, { puxada }: Pose, pena = SOPRO): void {
  const repouso = em(arco, [0, 0, -0.13]);
  const encaixe = misV(repouso, maoD, puxada);
  const verga = Math.min(0.2, 0.36 * Math.hypot(...sub(encaixe, repouso)));
  m.grupo(0).cone(COURO, em(arco, [0, -0.09, 0]), em(arco, [0, 0.09, 0]), 0.03, 0.03);
  for (const s of [-1, 1]) {
    const pontos = CURVA.map(([y, z]) => em(arco, [0, s * (y - verga * 0.3 * y), z - verga * (y / 0.63) ** 2]));
    m.grupo(0.01);
    pontos.slice(1).forEach((p, i) => m.cone(MADEIRA, pontos[i]!, p, mis(0.03, 0.017, i / 3), mis(0.027, 0.014, i / 3)));
    const ponta = pontos.at(-1)!;
    m.grupo(0).ovo(LATAO, { ...arco, o: ponta }, [0.02, 0.026, 0.02]);
    m.grupo(0).cone(LINHO, ponta, encaixe, 0.008, 0.008);
  }
  if (puxada > 0.5) flecha(m, encaixe, uni(sub(arco.o, encaixe)), pena);
}

function flecha(m: Modelo, encaixe: V3, direcao: V3, pena: Material): void {
  const ao = (t: number) => som(encaixe, vez(direcao, t));
  m.grupo(0).cone(MADEIRA, encaixe, ao(0.72), 0.012, 0.012);
  m.grupo(0).cone(ACO, ao(0.7), ao(0.82), 0.032, 0.004);
  m.grupo(0).cone(pena, ao(0.03), ao(0.15), 0.034, 0.02);
}

/** Na mão direita. Escorrega para cima quando a ponta de baixo encosta no chão. */
export function cajadoDeBrasa(m: Modelo, arma: Base): void {
  const COMPRIMENTO = 1.5;
  const ateOChao = arma.y[1] > 0.05 ? (arma.o[1] - 0.02) / arma.y[1] : Infinity;
  const pe = -Math.min(0.82, ateOChao);
  const topo = pe + COMPRIMENTO;
  m.grupo(0).cone(MADEIRA, em(arma, [0, pe, 0]), em(arma, [0, topo - 0.2, 0]), 0.022, 0.028);
  m.grupo(0).cone(LATAO, em(arma, [0, pe, 0]), em(arma, [0, pe + 0.07, 0]), 0.026, 0.03);
  m.grupo(0).cone(LATAO, em(arma, [0, topo - 0.26, 0]), em(arma, [0, topo - 0.18, 0]), 0.034, 0.046);
  // Dois chifres de madeira abraçam a brasa
  for (const s of [-1, 1]) {
    const [a, b, c]: [V3, V3, V3] = [
      em(arma, [0, topo - 0.2, 0]),
      em(arma, [s * 0.115, topo - 0.08, 0]),
      em(arma, [s * 0.075, topo + 0.09, 0]),
    ];
    m.grupo(0.01).cone(MADEIRA, a, b, 0.03, 0.026).cone(MADEIRA, b, c, 0.026, 0.01);
  }
  m.grupo(0).ovo(BRASA, mover(arma, [0, topo - 0.03, 0]), [0.062, 0.085, 0.062]);
}
