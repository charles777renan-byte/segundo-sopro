import { BASES, ehLinha } from './catalogo.ts';
import type { Item } from './item.ts';

/** Pontos de cada família de arma, de cada linha de armadura e da oficina. */
export type Maestrias = Readonly<Record<string, number>>;
export const OFICINA = 'oficina';
export const MAESTRIA_MAXIMA = 100;
const MAESTRIA_DO_GRAU = { 1: 1, 2: 10 } as const;

/** Quantos pontos levam até um nível. Cada nível pede um pouco mais que o anterior. */
export function pontosAte(nivel: number): number {
  return (nivel - 1) * (4 * nivel + 20);
}

export function nivelDe(pontos = 0): number {
  let nivel = 1;
  while (nivel < MAESTRIA_MAXIMA && pontos >= pontosAte(nivel + 1)) nivel++;
  return nivel;
}

/** A Maestria que a peça pede. Acessórios não pedem. */
export function maestriaPedida({ base }: Pick<Item, 'base'>): { familia: string; nivel: number } | undefined {
  const { familia, grau, lugar } = BASES[base]!;
  return lugar === 'arma' || ehLinha(familia) ? { familia, nivel: MAESTRIA_DO_GRAU[grau] } : undefined;
}

export function podeVestir(item: Item, maestrias: Maestrias): boolean {
  const pedida = maestriaPedida(item);
  return !item.quebrada && (!pedida || nivelDe(maestrias[pedida.familia]) >= pedida.nivel);
}
