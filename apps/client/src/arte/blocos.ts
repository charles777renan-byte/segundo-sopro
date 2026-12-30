import { assar, criarFolha, type Folha, type Peca } from './assador.ts';
import { acaso, cor, tons, type Tons } from './cores.ts';

export const VARIACOES_DE_PAREDE = 6;
export const ALTURAS_DA_PAREDE = [1.25, 1.0, 1.4, 1.1, 0.8, 1.25] as const;
export const ALTURA_DO_FENO = 1.15;

const PEDRA = tons('#4c4752', '#7d7672', '#aaa08f');
const PEDRA_CLARA = tons('#5a545a', '#8f877e', '#bdb29c');
const PEDRA_FRIA = tons('#433f4d', '#6e6a6c', '#978f84');
const REJUNTE = tons('#332f3a', '#524c50', '#7c7469');
const MUSGO = tons('#3d4a34', '#5d6b3b', '#828b4a');
const PALHA = tons('#8c5e2c', '#c8923f', '#ecc765');
const PALHA_ESCURA = tons('#744a26', '#ab7734', '#d3a74f');
const CORDA = tons('#4c3024', '#70482f', '#96683f');
const MADEIRA = tons('#3f2b2a', '#694a3a', '#93704f');

/** Um metro de muro de pedra por quadro, cada um com altura e pedras diferentes. */
export function desenharParedes(): Folha {
  const folha = criarFolha(40, 56, VARIACOES_DE_PAREDE, 1, 20, 44);
  ALTURAS_DA_PAREDE.forEach((altura, i) => {
    assar(folha, i, 0, [bloco(altura, i)], {});
  });
  return folha;
}

function bloco(altura: number, semente: number): Peca {
  const fiada = 0.26;
  const pintar = (x: number, y: number, z: number, eixo: number): Tons => {
    if (eixo === 1) {
      const mancha = acaso(Math.floor((x + 1) * 5), Math.floor((z + 1) * 5), semente);
      return mancha > 0.72 ? MUSGO : mancha > 0.35 ? PEDRA_CLARA : PEDRA;
    }
    const alturaNoMuro = y + altura / 2;
    const linha = Math.floor(alturaNoMuro / fiada);
    const comprimento = (eixo === 0 ? z : x) + 0.5 + (linha % 2) * 0.25;
    const pedra = Math.floor(comprimento / 0.5);
    if (alturaNoMuro % fiada < 0.055 || comprimento % 0.5 < 0.06) return REJUNTE;
    const sorte = acaso(pedra, linha, semente * 7 + eixo);
    return sorte > 0.66 ? PEDRA_CLARA : sorte > 0.33 ? PEDRA : PEDRA_FRIA;
  };
  return { forma: 'caixa', centro: [0, altura / 2, 0], meia: [0.5, altura / 2, 0.5], tons: PEDRA, pintar };
}

/** Fardo de 2 por 2 metros amarrado com corda. */
export function desenharFeno(): Folha {
  const folha = criarFolha(72, 64, 1, 1, 36, 44);
  const pintar = (x: number, y: number, z: number, eixo: number): Tons => {
    const comprimento = eixo === 0 ? z : x;
    if (Math.abs(Math.abs(eixo === 1 ? x : comprimento) - 0.5) < 0.05) return CORDA;
    const fio = eixo === 1 ? acaso(Math.floor(x * 5), Math.floor(z * 16), 3) : acaso(Math.floor(comprimento * 6), Math.floor(y * 20), 5);
    return fio > 0.62 ? PALHA_ESCURA : PALHA;
  };
  const meiaAltura = ALTURA_DO_FENO / 2;
  assar(folha, 0, 0, [{ forma: 'caixa', centro: [0, meiaAltura, 0], meia: [1, meiaAltura, 1], tons: PALHA, pintar }], {});
  return folha;
}

/** Um metro de cerca por quadro: 0 corre no eixo x, 1 corre no eixo z. */
export function desenharCercas(): Folha {
  const folha = criarFolha(40, 48, 2, 1, 20, 36);
  const pecas: Peca[] = [
    { forma: 'caixa', centro: [0, 0.45, 0], meia: [0.09, 0.45, 0.09], tons: MADEIRA },
    { forma: 'caixa', centro: [0, 0.68, 0.06], meia: [0.5, 0.07, 0.04], tons: MADEIRA },
    { forma: 'caixa', centro: [0, 0.34, 0.06], meia: [0.5, 0.07, 0.04], tons: MADEIRA },
  ];
  const contorno = cor('#2a1d20');
  assar(folha, 0, 0, pecas, { contorno });
  assar(folha, 1, 0, pecas, { giro: Math.PI / 2, contorno });
  return folha;
}
