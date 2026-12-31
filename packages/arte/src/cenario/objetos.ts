import { desenhar, type Area, type Desenho } from '../desenhar.ts';
import { acaso } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { base, em, inclinar, mover, som, tombar, virar, type V3 } from '../vetores.ts';
import { CHAMA, CORDA, FERRO, FOLHAGEM, MADEIRA, PALHA } from './materiais.ts';

export const AREA_DO_FENO: Area = { largura: 128, altura: 112, ancoraX: 64, ancoraY: 74 };
export const AREA_DOS_ENFEITES: Area = { largura: 180, altura: 200, ancoraX: 90, ancoraY: 170 };

/** Fardo de 2 por 2 metros, com 1,15 de altura. As regras contam com esse tamanho. */
export function desenharFeno(variacao: number): Desenho {
  const m = new Modelo();
  const b = virar(base(), (variacao % 2) * (Math.PI / 2));
  const semente = variacao * 31;
  // Dois fardos lado a lado, um pouco tortos, com fiapos escapando
  for (const s of [-1, 1]) {
    const altura = 0.55 + 0.02 * s;
    const fardo = virar(mover(b, [0, altura, s * 0.5]), (acaso(s + 2, 1, semente) - 0.5) * 0.06);
    m.grupo(0).caixa(PALHA, fardo, [0.97, altura, 0.48], 0.07, s * 0.03);
    for (const x of [-0.45, 0.45]) m.grupo(0).caixa(CORDA, mover(fardo, [x, 0, 0]), [0.035, altura + 0.012, 0.492], 0.03);
  }
  for (let i = 0; i < 26; i++) {
    const lado = i % 2;
    const u = (acaso(i, 5, semente) - 0.5) * 2;
    const raiz: V3 = lado ? em(b, [u, 0.02, 1]) : em(b, [1, 0.02, u]);
    const fora = 0.06 + 0.16 * acaso(i, 6, semente);
    const ponta = som(raiz, [lado ? (acaso(i, 7) - 0.5) * 0.2 : fora, 0.03, lado ? fora : (acaso(i, 8) - 0.5) * 0.2]);
    m.grupo(0).cone(PALHA, raiz, ponta, 0.03, 0.012);
  }
  return desenhar(m, 0, AREA_DO_FENO);
}

export function desenharArvore(variacao: number): Desenho {
  const m = new Modelo();
  const semente = variacao * 17 + 3;
  const torto = (acaso(1, 1, semente) - 0.5) * 0.3;
  const topo: V3 = [torto, 1.75, torto * 0.5];
  m.grupo(0.12).cone(MADEIRA, [0, 0, 0], topo, 0.23, 0.14);
  for (const s of [-1, 1]) {
    m.cone(MADEIRA, [torto * 0.7, 1.25, 0], [torto + s * 0.6, 2.1, s * 0.3], 0.1, 0.06);
    m.cone(MADEIRA, [0, 0.14, 0], [s * 0.4, 0, 0.28], 0.13, 0.05);
  }
  // Três massas de copa, cobertas de tufos de folhas que apontam para fora e quebram o contorno
  const massas: readonly (readonly [V3, number])[] = [
    [[topo[0], 2.75, topo[2]], 0.85],
    [[topo[0] - 0.6, 2.25, topo[2] + 0.35], 0.62],
    [[topo[0] + 0.62, 2.35, topo[2] - 0.2], 0.66],
  ];
  massas.forEach(([meio, raio], qual) => {
    m.grupo(0.1).ovo(FOLHAGEM, base(meio), [raio * 0.9, raio * 0.72, raio * 0.9]);
    const tufos = Math.round(raio * 75);
    for (let i = 0; i < tufos; i++) {
      // Espiral que espalha os tufos por igual em volta da massa
      const alto = 1 - ((i + 0.5) / tufos) * 1.75;
      const giro = i * 2.39996 + qual;
      const largo = Math.sqrt(1 - alto * alto);
      const fora: V3 = [Math.sin(giro) * largo, alto * 0.8, Math.cos(giro) * largo];
      const solto = raio * (0.86 + 0.16 * acaso(i, qual, semente));
      const raiz = som(meio, [fora[0] * solto, fora[1] * solto, fora[2] * solto]);
      const ponta = som(raiz, [fora[0] * 0.13, fora[1] * 0.06 - 0.09, fora[2] * 0.13]);
      m.cone(FOLHAGEM, raiz, ponta, 0.12, 0.045, (acaso(i, qual + 5, semente) - 0.5) * 0.3);
    }
  });
  return desenhar(m, 0, AREA_DOS_ENFEITES);
}

/** Poste de madeira com um lampião aceso. */
export function desenharPoste(): Desenho {
  const m = new Modelo();
  m.grupo(0)
    .cone(MADEIRA, [0, 0, 0], [0.03, 2.35, 0], 0.09, 0.07)
    .cone(MADEIRA, [0, 2.2, 0], [0.42, 2.34, -0.42], 0.055, 0.045)
    .cone(MADEIRA, [0.02, 1.85, 0], [0.24, 2.26, -0.24], 0.035, 0.035);
  const gancho: V3 = [0.4, 2.3, -0.4];
  const lampiao = tombar(inclinar(base(som(gancho, [0, -0.42, 0])), 0.05), 0.05);
  m.grupo(0).cone(FERRO, gancho, em(lampiao, [0, 0.2, 0]), 0.018, 0.018);
  m.grupo(0).ovo(CHAMA, lampiao, [0.115, 0.15, 0.115]);
  m.grupo(0)
    .caixa(FERRO, mover(lampiao, [0, 0.18, 0]), [0.15, 0.035, 0.15], 0.015)
    .caixa(FERRO, mover(lampiao, [0, -0.18, 0]), [0.14, 0.03, 0.14], 0.012);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    m.grupo(0).cone(FERRO, em(lampiao, [a * 0.12, 0.16, b * 0.12]), em(lampiao, [a * 0.12, -0.16, b * 0.12]), 0.016, 0.016);
  }
  return desenhar(m, 0, AREA_DOS_ENFEITES);
}
