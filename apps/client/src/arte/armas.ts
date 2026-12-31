import { assar, criarFolha, type Folha, type Peca, type Ponto } from './assador.ts';
import { cor, tons, type Tons } from './cores.ts';

// Armas montadas com formas simples. Servem para o herói, para os inimigos e para os ícones.

export const ACO = tons('#6f7f92', '#b4c2cf', '#f2f7f8');
export const LATAO = tons('#7a5226', '#b98438', '#e7bd5e');
export const MADEIRA = tons('#5b3520', '#96602f', '#c98f48');
export const BRASA = tons('#d9482b', '#ff8f35', '#ffe08a');
export const SOPRO = tons('#3f9c98', '#74d6c8', '#c9f7ec');
const CORDA = tons('#cfc4ab', '#efe6cf', '#fffbe8');
const PENA_INIMIGA = tons('#a03038', '#d9584e', '#ff8a72');
const CONTORNO = cor('#1d1520');

export const DIRECOES_DA_FLECHA = 32;
export const FLECHAS = { inimiga: 0, jogador: 1, dividida: 2, caindo: 3 } as const;

/** Aponta para +z, com a mão na origem. */
export function pecasDaEspada([x, y, z]: Ponto): Peca[] {
  return [
    { forma: 'caixa', centro: [x, y, z + 0.23], meia: [0.17, 0.05, 0.035], tons: LATAO },
    { forma: 'caixa', centro: [x, y, z + 0.69], meia: [0.055, 0.03, 0.44], tons: ACO },
  ];
}

/** Em pé, com a corda para trás. Puxada: quanto a corda recua, em metros. */
export function pecasDoArco(x: number, y: number, z: number, puxada: number): Peca[] {
  const ponta = 0.5;
  const corda = z - 0.17 - puxada / 2;
  const inclinacao = Math.atan2(puxada, ponta);
  const fio: Ponto = [0.014, Math.hypot(puxada, ponta) / 2, 0.014];
  return [
    { forma: 'caixa', centro: [x, y, z], meia: [0.035, 0.18, 0.035], tons: MADEIRA },
    { forma: 'caixa', centro: [x, y + 0.33, z - 0.07], meia: [0.03, 0.19, 0.03], tons: MADEIRA, balanco: 0.45 },
    { forma: 'caixa', centro: [x, y - 0.33, z - 0.07], meia: [0.03, 0.19, 0.03], tons: MADEIRA, balanco: -0.45 },
    { forma: 'caixa', centro: [x, y + ponta / 2, corda], meia: fio, tons: CORDA, balanco: -inclinacao },
    { forma: 'caixa', centro: [x, y - ponta / 2, corda], meia: fio, tons: CORDA, balanco: inclinacao },
  ];
}

/** Aponta para +z. */
export function pecasDaFlecha([x, y, z]: Ponto, pena: Tons, grossura = 1): Peca[] {
  const g = grossura;
  return [
    { forma: 'caixa', centro: [x, y, z], meia: [0.025 * g, 0.025 * g, 0.36], tons: CORDA },
    { forma: 'caixa', centro: [x, y, z + 0.4], meia: [0.05 * g, 0.05 * g, 0.07 * g], tons: ACO },
    { forma: 'caixa', centro: [x, y, z - 0.31], meia: [0.07 * g, 0.07 * g, 0.09 * g], tons: pena },
  ];
}

/** Em pé, com a mão na origem e uma brasa presa na ponta. */
export function pecasDoCajado([x, y, z]: Ponto): Peca[] {
  return [
    { forma: 'caixa', centro: [x, y - 0.1, z], meia: [0.035, 0.72, 0.035], tons: MADEIRA },
    { forma: 'caixa', centro: [x, y + 0.62, z], meia: [0.13, 0.04, 0.05], tons: LATAO },
    { forma: 'caixa', centro: [x - 0.12, y + 0.76, z], meia: [0.035, 0.13, 0.04], tons: LATAO },
    { forma: 'caixa', centro: [x + 0.12, y + 0.76, z], meia: [0.035, 0.13, 0.04], tons: LATAO },
    { forma: 'esfera', centro: [x, y + 0.8, z], meia: [0.11, 0.13, 0.11], tons: BRASA },
  ];
}

export interface CoresDoArqueiro {
  manga: Tons;
  pele: Tons;
  pena: Tons;
}

export function bracosComArco(passada: number, s: number, { manga, pele }: CoresDoArqueiro): Peca[] {
  const esquerdo = { balanco: 0.5 + passada * 0.2, pivo: [0.31, 1.14 + s, 0] as Ponto };
  const direito = { balanco: -passada * 0.6, pivo: [-0.31, 1.14 + s, 0] as Ponto };
  return [
    { forma: 'caixa', centro: [0.31, 0.92 + s, 0], meia: [0.08, 0.24, 0.09], tons: manga, ...esquerdo },
    { forma: 'esfera', centro: [0.31, 0.64 + s, 0], meia: [0.08, 0.08, 0.08], tons: pele, ...esquerdo },
    { forma: 'caixa', centro: [-0.31, 0.92 + s, 0], meia: [0.08, 0.24, 0.09], tons: manga, ...direito },
    { forma: 'esfera', centro: [-0.31, 0.64 + s, 0], meia: [0.08, 0.08, 0.08], tons: pele, ...direito },
    ...pecasDoArco(0.33, 0.76 + s, 0.3, 0),
  ];
}

export function bracosAtirando(puxada: number, { manga, pele, pena }: CoresDoArqueiro): Peca[] {
  const y = 1.08;
  return [
    { forma: 'caixa', centro: [0.14, y, 0.32], meia: [0.075, 0.075, 0.3], tons: manga },
    { forma: 'esfera', centro: [0.12, y, 0.62], meia: [0.08, 0.08, 0.08], tons: pele },
    { forma: 'caixa', centro: [-0.2, y, 0.18 - puxada * 0.5], meia: [0.19, 0.075, 0.085], tons: manga },
    { forma: 'esfera', centro: [0.02, y, 0.42 - puxada], meia: [0.075, 0.075, 0.075], tons: pele },
    ...pecasDoArco(0.12, y, 0.66, puxada),
    ...(puxada > 0 ? pecasDaFlecha([0.1, y + 0.02, 0.6 - puxada * 0.5], pena) : []),
  ];
}

/** Nas linhas, o tipo da flecha; nas colunas, 32 direções. A que cai do céu tem um quadro só. */
export function desenharFlechas(): Folha {
  const folha = criarFolha(36, 28, DIRECOES_DA_FLECHA, 4, 18, 14);
  for (let direcao = 0; direcao < DIRECOES_DA_FLECHA; direcao++) {
    const opcoes = { giro: (direcao * Math.PI * 2) / DIRECOES_DA_FLECHA, contorno: CONTORNO };
    assar(folha, direcao, FLECHAS.inimiga, pecasDaFlecha([0, 0, 0], PENA_INIMIGA), opcoes);
    assar(folha, direcao, FLECHAS.jogador, pecasDaFlecha([0, 0, 0], SOPRO, 1.2), opcoes);
    assar(folha, direcao, FLECHAS.dividida, pecasDaFlecha([0, 0, 0], SOPRO, 2), opcoes);
  }
  const paraBaixo = pecasDaFlecha([0, 0, 0], SOPRO, 1.2).map((p) => ({ ...p, balanco: -1.4, pivo: [0, 0, 0] as Ponto }));
  assar(folha, 0, FLECHAS.caindo, paraBaixo, { contorno: CONTORNO });
  return folha;
}
