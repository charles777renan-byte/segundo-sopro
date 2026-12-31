import { BASES, type IdDeRaridade } from './catalogo.ts';
import type { Item } from './item.ts';

export interface Custo {
  prata: number;
  materiais: Readonly<Record<string, number>>;
}

const RESTAURAR = {
  1: { incomum: { material: 6, deMonstro: 2, prata: 40 }, rara: { material: 10, deMonstro: 5, prata: 120 } },
  2: { incomum: { material: 8, deMonstro: 3, prata: 90 }, rara: { material: 14, deMonstro: 7, prata: 260 } },
} as const;
const CONSERTO_POR_PONTO = { comum: 0.2, incomum: 0.3, rara: 0.45 } as const;
/** Cada conserto tira para sempre esta parte do que faltava. */
const PERDA_DO_CONSERTO = 0.1;
const MENOR_DURABILIDADE = 30;

/** Lucro de aprender: quanto a Maestria da oficina sobe a cada trabalho. */
export const PONTOS_DA_OFICINA = { restaurar: { comum: 0, incomum: 25, rara: 60 }, criar: { comum: 12, incomum: 20, rara: 0 } } as const;

function materialDeMonstro({ lugar, grau }: { lugar: string; grau: 1 | 2 }, raridade: IdDeRaridade): string {
  const forte = grau === 2 && raridade === 'rara';
  if (lugar === 'arma') return forte ? 'insigniaPartida' : 'presaPequena';
  if (lugar === 'peito') return 'palhaNegra';
  if (lugar === 'elmo') return grau === 2 ? 'contaDeOracao' : 'ecoFraco';
  if (lugar === 'botas') return forte ? 'lagrimaSolida' : 'ecoFraco';
  return 'ecoFraco';
}

export function custoDeRestaurar({ base, raridade }: Pick<Item, 'base' | 'raridade'>): Custo {
  const ficha = BASES[base]!;
  const custo = RESTAURAR[ficha.grau][raridade === 'rara' ? 'rara' : 'incomum'];
  return { prata: custo.prata, materiais: { [ficha.material]: custo.material, [materialDeMonstro(ficha, raridade)]: custo.deMonstro } };
}

/** Sem relíquia, vai o dobro do material. */
export function custoDeCriar(base: string, raridade: 'comum' | 'incomum'): Custo {
  const ficha = BASES[base]!;
  const { material, deMonstro, prata } = RESTAURAR[ficha.grau].incomum;
  const dobro = { [ficha.material]: material * 2 };
  if (raridade === 'comum') return { prata: prata / 2, materiais: dobro };
  return { prata, materiais: { ...dobro, [materialDeMonstro(ficha, raridade)]: deMonstro } };
}

/** Um acessório comum não faria nada: sem atributo, ele é só enfeite. */
export function podeCriar(base: string, raridade: 'comum' | 'incomum'): boolean {
  const { lugar } = BASES[base]!;
  return raridade === 'incomum' || !['capa', 'amuleto', 'anel'].includes(lugar);
}

export function custoDeConsertar({ base, raridade, durabilidade, durabilidadeMaxima }: Item): number {
  return Math.ceil((durabilidadeMaxima - durabilidade) * CONSERTO_POR_PONTO[raridade] * BASES[base]!.grau);
}

/** A durabilidade máxima depois do conserto. */
export function maximaDepoisDoConserto({ durabilidade, durabilidadeMaxima }: Item): number {
  const perda = Math.ceil((durabilidadeMaxima - durabilidade) * PERDA_DO_CONSERTO);
  return Math.max(Math.min(MENOR_DURABILIDADE, durabilidadeMaxima), durabilidadeMaxima - perda);
}

export function materialDoDesmanche({ base, raridade }: Pick<Item, 'base' | 'raridade'>): Readonly<Record<string, number>> {
  const ficha = BASES[base]!;
  return { [ficha.material]: Math.floor(RESTAURAR[ficha.grau][raridade === 'rara' ? 'rara' : 'incomum'].material / 2) };
}

/** De 0,1% na Maestria 1 a 10% na 100. */
export function qualidadeDaOficina(nivel: number): number {
  return nivel / 1000;
}
