import type { TipoDeInimigo } from '@segundo-sopro/sim';
import { sortearReliquia, type ItemNovo } from './item.ts';

export interface PedidoDeSaque {
  inimigo: TipoDeInimigo;
  onda: number;
  /** O último de cada onda faz o papel dos inimigos de elite, que ainda não existem. */
  ultimo: boolean;
  /** Quantos últimos seguidos já caíram sem trazer uma Rara. */
  semRara: number;
  /** A conta ainda não achou nenhuma relíquia. */
  primeira: boolean;
}
export interface Saque {
  prata: number;
  materiais: Record<string, number>;
  reliquia: ItemNovo | undefined;
}

type Faixa = readonly [de: number, ate: number];
interface Bolso {
  prata: Faixa;
  reliquia: number;
  /** Pontos de Maestria para cada peça vestida. */
  pontos: number;
  /** Material no Grau I e no Grau II, a chance e quantos vêm. */
  materiais: readonly (readonly [grau1: string, grau2: string, chance: number, quantos: Faixa])[];
}
const BOLSOS: Record<TipoDeInimigo, Bolso> = {
  rato: { prata: [1, 2], reliquia: 0.006, pontos: 1, materiais: [['presaPequena', 'presaPequena', 0.2, [1, 1]]] },
  espantalho: {
    prata: [8, 14],
    reliquia: 0.035,
    pontos: 6,
    materiais: [['palhaNegra', 'palhaNegra', 0.8, [1, 2]], ['pinho', 'carvalho', 0.5, [1, 2]]],
  },
  arqueiro: { prata: [5, 9], reliquia: 0.02, pontos: 3, materiais: [['peleCrua', 'couroCurtido', 0.6, [1, 2]]] },
};
const DO_ULTIMO = { prata: 15, prataPorOnda: 5, reliquia: 0.5, rara: 0.4, pontos: 10, consolo: 25 };
/** Só o último traz, enquanto quem os carrega não existe. */
const RAROS = ['contaDeOracao', 'insigniaPartida', 'lagrimaSolida'];
const ONDA_COM_GRAU_2 = 3;
const ONDA_SO_GRAU_2 = 5;

/** A sorte responde de 0 a 1, sem chegar a 1. */
export function rolarSaque(sorte: () => number, { inimigo, onda, ultimo, semRara, primeira }: PedidoDeSaque): Saque {
  const entre = ([de, ate]: Faixa) => de + Math.floor(sorte() * (ate - de + 1));
  const grau = onda < ONDA_COM_GRAU_2 || (onda < ONDA_SO_GRAU_2 && sorte() < 0.5) ? 1 : 2;
  const bolso = BOLSOS[inimigo];
  const materiais: Record<string, number> = {};
  const juntar = (id: string, quantos: number) => (materiais[id] = (materiais[id] ?? 0) + quantos);

  for (const [grau1, grau2, chance, quantos] of bolso.materiais) {
    if (sorte() < chance) juntar(grau === 1 ? grau1 : grau2, entre(quantos));
  }
  let prata = entre(bolso.prata);
  if (ultimo) {
    prata += DO_ULTIMO.prata + DO_ULTIMO.prataPorOnda * onda;
    juntar('ecoFraco', 2);
    if (onda >= ONDA_COM_GRAU_2) juntar(RAROS[Math.floor(sorte() * RAROS.length)]!, entre([2, 3]));
  }

  const consolo = ultimo && semRara >= DO_ULTIMO.consolo;
  const achou = sorte() < (ultimo ? DO_ULTIMO.reliquia : bolso.reliquia) || consolo || (ultimo && primeira);
  if (!achou) return { prata, materiais, reliquia: undefined };
  const rara = ultimo && !primeira && (consolo || sorte() < DO_ULTIMO.rara);
  return { prata, materiais, reliquia: sortearReliquia(sorte, grau, rara ? 'rara' : 'incomum') };
}

export function pontosDoAbate(inimigo: TipoDeInimigo, ultimo: boolean): number {
  return BOLSOS[inimigo].pontos + (ultimo ? DO_ULTIMO.pontos : 0);
}
