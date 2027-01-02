import type { Modelo } from '../modelo.ts';
import { em, mis, misV, mover, rumo, som, sub, tombar, uni, vez, type V3 } from '../vetores.ts';
import type { Esqueleto } from './esqueleto.ts';
import { ACO, BRASA, COURO, FORRO, LATAO, LINHO, MADEIRA, SOPRO } from './materiais.ts';
import { CARVALHO, COBRE, PINHO } from './materiaisDoBoneco.ts';
import { fita } from './panos.ts';
import type { Vestir } from './peca.ts';
import type { Pose } from './poses.ts';

// As armas do catálogo. Cada uma tem silhueta própria: o Grau se reconhece de longe, e não só pela cor.

/** Espada de Guarda: lâmina curta e estreita, guarda reta. */
export const espadaDeGuarda: Vestir = (m, { arma }) => {
  m.grupo(0)
    .cone(COURO, em(arma, [0, -0.08, 0]), em(arma, [0, 0.06, 0]), 0.022, 0.022)
    .ovo(ACO, mover(arma, [0, -0.1, 0]), [0.028, 0.028, 0.028]);
  m.grupo(0).cone(COURO, em(arma, [-0.085, 0.075, 0]), em(arma, [0.085, 0.075, 0]), 0.024, 0.024);
  m.grupo(0)
    .caixa(ACO, mover(arma, [0, 0.36, 0]), [0.042, 0.28, 0.02], 0.012)
    .cone(ACO, em(arma, [0, 0.6, 0]), em(arma, [0, 0.76, 0]), 0.036, 0.008);
};

/** Lâmina da Ronda: larga, abre perto da ponta, com dentes na base e guarda em asa. */
export const laminaDaRonda: Vestir = (m, { arma }) => {
  m.grupo(0)
    .cone(COURO, em(arma, [0, -0.16, 0]), em(arma, [0, 0.06, 0]), 0.026, 0.026)
    .ovo(LATAO, mover(arma, [0, -0.19, 0]), [0.05, 0.05, 0.04]);
  for (const s of [-1, 1]) {
    m.grupo(0.01)
      .cone(LATAO, em(arma, [0, 0.08, 0]), em(arma, [s * 0.15, 0.1, 0]), 0.038, 0.032)
      .cone(LATAO, em(arma, [s * 0.15, 0.1, 0]), em(arma, [s * 0.21, 0.25, 0]), 0.032, 0.012);
    m.grupo(0).cone(ACO, em(arma, [s * 0.05, 0.3, 0]), em(arma, [s * 0.17, 0.4, 0]), 0.036, 0.01);
  }
  m.grupo(0.02)
    .caixa(ACO, mover(arma, [0, 0.34, 0]), [0.068, 0.24, 0.024], 0.012)
    .caixa(ACO, mover(arma, [0, 0.72, 0]), [0.1, 0.2, 0.024], 0.014)
    .caixa(ACO, tombar(mover(arma, [0, 0.92, 0]), Math.PI / 4), [0.07, 0.07, 0.022], 0.01)
    .cone(ACO, em(arma, [0, 0.93, 0]), em(arma, [0, 1.12, 0]), 0.07, 0.008);
};

interface FichaDoArco {
  /** Metade de cima, da empunhadura à ponta: altura e recuo, em metros. */
  curva: readonly (readonly [y: number, z: number])[];
  grosso: number;
  fino: number;
  madeira: typeof MADEIRA;
}

/** O corpo do arco, a corda e a flecha. Devolve os pontos de cada metade, para enfeitar. */
function arcoBase(m: Modelo, { arco, maoD }: Esqueleto, { puxada }: Pose, { curva, grosso, fino, madeira }: FichaDoArco): V3[][] {
  const altura = curva.at(-1)![0];
  const repouso = em(arco, [0, 0, curva.at(-1)![1] - 0.02]);
  const encaixe = misV(repouso, maoD, puxada);
  const verga = Math.min(0.2, 0.36 * Math.hypot(...sub(encaixe, repouso)));
  m.grupo(0).cone(COURO, em(arco, [0, -0.09, 0]), em(arco, [0, 0.09, 0]), grosso * 1.05, grosso * 1.05);
  const metades = [-1, 1].map((s) => {
    const pontos = curva.map(([y, z]) => em(arco, [0, s * (y - verga * 0.3 * y), z - verga * (y / altura) ** 2]));
    const n = pontos.length - 2;
    m.grupo(0.01);
    pontos.slice(1).forEach((p, i) => m.cone(madeira, pontos[i]!, p, mis(grosso, fino, i / n), mis(grosso * 0.92, fino * 0.82, i / n)));
    m.grupo(0).cone(LINHO, pontos.at(-1)!, encaixe, 0.008, 0.008);
    return pontos;
  });
  if (puxada > 0.5) {
    const direcao = uni(sub(arco.o, encaixe));
    const ao = (t: number) => som(encaixe, vez(direcao, t));
    m.grupo(0).cone(MADEIRA, encaixe, ao(0.72), 0.012, 0.012);
    m.grupo(0).cone(ACO, ao(0.7), ao(0.82), 0.032, 0.004);
    m.grupo(0).cone(SOPRO, ao(0.03), ao(0.15), 0.034, 0.02);
  }
  return metades;
}

/** Arco de Pastor: um galho só, curto e curvo, amarrado com pano nas pontas. */
export const arcoDePastor: Vestir = (m, c, pose) => {
  const metades = arcoBase(m, c, pose, {
    curva: [[0.06, 0], [0.2, -0.012], [0.35, -0.06], [0.48, -0.14]],
    grosso: 0.027,
    fino: 0.018,
    madeira: PINHO,
  });
  for (const pontos of metades) m.grupo(0).cone(LINHO, misV(pontos[2]!, pontos[3]!, 0.55), misV(pontos[2]!, pontos[3]!, 0.82), 0.024, 0.022);
};

/** Arco da Torre Velha: alto, de pontas recurvadas, com chapas de latão e espigões que protegem a mão. */
export const arcoDaTorre: Vestir = (m, c, pose) => {
  const metades = arcoBase(m, c, pose, {
    curva: [[0.07, 0], [0.2, 0.07], [0.4, 0.03], [0.58, -0.12], [0.7, -0.15], [0.78, -0.06]],
    grosso: 0.036,
    fino: 0.02,
    madeira: CARVALHO,
  });
  metades.forEach((pontos, i) => {
    const s = i ? 1 : -1;
    m.grupo(0).cone(LATAO, misV(pontos[0]!, pontos[1]!, 0.35), misV(pontos[0]!, pontos[1]!, 0.95), 0.044, 0.042);
    m.grupo(0).cone(LATAO, misV(pontos[2]!, pontos[3]!, 0.75), pontos[3]!, 0.032, 0.03);
    // O espigão sai para a frente, na volta da madeira
    m.grupo(0).cone(ACO, pontos[1]!, som(pontos[1]!, rumo(c.arco, [0, s * 0.07, 0.13])), 0.03, 0.005);
    m.grupo(0).ovo(LATAO, { ...c.arco, o: pontos.at(-1)! }, [0.028, 0.03, 0.028]);
  });
};

/** Onde o cajado começa e acaba na mão: escorrega para cima quando a ponta de baixo encosta no chão. */
function varaNaMao({ arma }: Esqueleto, comprimento: number): { pe: number; topo: number } {
  const ateOChao = arma.y[1] > 0.05 ? (arma.o[1] - 0.02) / arma.y[1] : Infinity;
  const pe = -Math.min(0.82, ateOChao);
  return { pe, topo: pe + comprimento };
}

/** Cajado de Lareira: vara de pinho com uma cestinha de cobre, e a brasa dentro. */
export const cajadoDeLareira: Vestir = (m, c) => {
  const { arma } = c;
  const { pe, topo } = varaNaMao(c, 1.36);
  m.grupo(0).cone(PINHO, em(arma, [0, pe, 0]), em(arma, [0, topo - 0.14, 0]), 0.02, 0.025);
  m.grupo(0).cone(COURO, em(arma, [0, -0.07, 0]), em(arma, [0, 0.08, 0]), 0.03, 0.03);
  m.grupo(0).ovo(BRASA, mover(arma, [0, topo - 0.02, 0]), [0.054, 0.062, 0.054]);
  m.grupo(0).cone(COBRE, em(arma, [0, topo - 0.16, 0]), em(arma, [0, topo - 0.09, 0]), 0.032, 0.072);
  for (const a of [0, 1, 2, 3]) {
    const [x, z] = [Math.cos(a * 1.571 + 0.4), Math.sin(a * 1.571 + 0.4)];
    m.grupo(0)
      .cone(COBRE, em(arma, [x * 0.068, topo - 0.09, z * 0.068]), em(arma, [x * 0.07, topo + 0.04, z * 0.07]), 0.012, 0.012);
  }
  m.grupo(0).cone(COBRE, em(arma, [0, topo + 0.05, 0]), em(arma, [0, topo + 0.12, 0]), 0.064, 0.01);
};

/** Cajado do Incendiário: chifres de carvalho queimado, coroa de latão e uma chama que não apaga. */
export const cajadoDoIncendiario: Vestir = (m, c, pose) => {
  const { arma } = c;
  const { pe, topo } = varaNaMao(c, 1.52);
  const treme = 0.02 * Math.sin(Math.PI * 2 * pose.onda);
  m.grupo(0).cone(CARVALHO, em(arma, [0, pe, 0]), em(arma, [0, topo - 0.22, 0]), 0.024, 0.032);
  m.grupo(0).cone(LATAO, em(arma, [0, pe, 0]), em(arma, [0, pe + 0.09, 0]), 0.022, 0.036);
  m.grupo(0).cone(LATAO, em(arma, [0, topo - 0.3, 0]), em(arma, [0, topo - 0.19, 0]), 0.036, 0.056);
  for (const s of [-1, 1]) {
    m.grupo(0.01)
      .cone(CARVALHO, em(arma, [0, topo - 0.22, 0]), em(arma, [s * 0.15, topo - 0.12, 0]), 0.036, 0.034)
      .cone(CARVALHO, em(arma, [s * 0.15, topo - 0.12, 0]), em(arma, [s * 0.17, topo + 0.06, 0]), 0.034, 0.026)
      .cone(CARVALHO, em(arma, [s * 0.17, topo + 0.06, 0]), em(arma, [s * 0.08, topo + 0.2, 0]), 0.026, 0.008);
    m.grupo(0).cone(CARVALHO, em(arma, [s * 0.16, topo - 0.06, 0]), em(arma, [s * 0.25, topo + 0.02, 0]), 0.022, 0.006);
  }
  // A chama: corpo cheio e uma língua que treme
  m.grupo(0.02)
    .ovo(BRASA, mover(arma, [0, topo - 0.04, 0]), [0.082, 0.1, 0.082])
    .cone(BRASA, em(arma, [0, topo + 0.01, 0]), em(arma, [treme, topo + 0.19, treme]), 0.062, 0.008, 0.08);
  m.grupo(0.01);
  fita(m, FORRO, em(arma, [0, topo - 0.24, 0]), 0.3, 4, [0.026, 0.016], pose, { fase: 0.1 });
};
