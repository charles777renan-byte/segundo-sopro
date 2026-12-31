import type { Peca, Ponto } from './assador.ts';
import { tons, type Tons } from './cores.ts';

// Armas montadas com formas simples. Ainda servem para os ícones.

export const ACO = tons('#6f7f92', '#b4c2cf', '#f2f7f8');
export const LATAO = tons('#7a5226', '#b98438', '#e7bd5e');
export const MADEIRA = tons('#5b3520', '#96602f', '#c98f48');
export const BRASA = tons('#d9482b', '#ff8f35', '#ffe08a');
export const SOPRO = tons('#3f9c98', '#74d6c8', '#c9f7ec');
const CORDA = tons('#cfc4ab', '#efe6cf', '#fffbe8');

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
