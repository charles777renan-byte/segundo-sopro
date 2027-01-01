import type { TipoDeInimigo } from '@segundo-sopro/sim';
import { BASES, FAMOSAS, GRAUS, RARIDADES } from './catalogo.ts';
import { itemNovo, sortearAtributos, sortearReliquia, type ItemNovo } from './item.ts';
import { nivelDe, type Maestrias } from './maestria.ts';

export interface PedidoDeSaque {
  inimigo: TipoDeInimigo;
  /** A onda da arena, ou o quanto vale o lugar: veja `VALOR_DOS_LUGARES`. */
  onda: number;
  /** Um elite, ou o último de uma onda da arena. */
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
  rato: { prata: [1, 1], reliquia: 0.006, pontos: 1, materiais: [['presaPequena', 'presaPequena', 0.2, [1, 1]]] },
  espantalho: {
    prata: [5, 9],
    reliquia: 0.035,
    pontos: 6,
    materiais: [['palhaNegra', 'palhaNegra', 0.8, [1, 2]], ['pinho', 'carvalho', 0.5, [1, 2]]],
  },
  arqueiro: { prata: [3, 6], reliquia: 0.02, pontos: 3, materiais: [['peleCrua', 'couroCurtido', 0.6, [1, 2]]] },
  rezadeira: { prata: [6, 11], reliquia: 0.05, pontos: 7, materiais: [['contaDeOracao', 'contaDeOracao', 0.6, [1, 2]], ['linho', 'la', 0.4, [1, 2]]] },
  lobo: { prata: [2, 4], reliquia: 0.015, pontos: 3, materiais: [['peleCrua', 'couroCurtido', 0.7, [1, 2]], ['presaPequena', 'presaPequena', 0.35, [1, 1]]] },
  capitao: { prata: [18, 30], reliquia: 0.25, pontos: 16, materiais: [['insigniaPartida', 'insigniaPartida', 1, [1, 2]], ['peleCrua', 'couroCurtido', 1, [2, 4]]] },
  sussurro: { prata: [1, 1], reliquia: 0.006, pontos: 1, materiais: [['ecoFraco', 'ecoFraco', 0.12, [1, 1]]] },
  choro: { prata: [4, 7], reliquia: 0.03, pontos: 4, materiais: [['lagrimaSolida', 'lagrimaSolida', 0.45, [1, 1]], ['ecoFraco', 'ecoFraco', 0.4, [1, 1]]] },
  carrasco: { prata: [90, 130], reliquia: 1, pontos: 80, materiais: [['ecoFraco', 'ecoFraco', 1, [4, 6]], ['insigniaPartida', 'insigniaPartida', 0.7, [1, 3]]] },
};
const DO_ULTIMO = { prata: 10, prataPorOnda: 3, reliquia: 0.35, rara: 0.4, pontos: 10, consolo: 25 };
/** Só o último traz, enquanto quem os carrega não existe. */
const RAROS = ['contaDeOracao', 'insigniaPartida', 'lagrimaSolida'];
const ONDA_COM_GRAU_2 = 3;
/** Quanto vale cada nível de mapa e de fenda, na mesma régua das ondas: a partir de 3 aparece Grau II. */
export const VALOR_DOS_LUGARES = { mapa: [1, 1, 3, 4], fenda: [0, 2, 4, 5] } as const;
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

/** Uma relíquia dada por uma missão, sempre do que a pessoa está usando. */
export function reliquiaDaMissao(
  sorte: () => number,
  qual: 'daArma' | 'famosaDaArma' | 'raraEscolhida',
  { arma, peito, botas }: Readonly<Record<'arma' | 'peito' | 'botas', string>>,
  maestrias: Maestrias,
  escolha = 'arma',
): ItemNovo {
  if (qual === 'daArma') {
    const base = `${BASES[arma]!.familia}1`;
    return { ...itemNovo(base, 'incomum', sortearAtributos(sorte, base, RARIDADES.incomum.atributos, GRAUS[1].faixa)), quebrada: true };
  }
  if (qual === 'famosaDaArma') {
    const { familia } = BASES[arma]!;
    const famosa = FAMOSAS.find(({ base }) => BASES[base]!.familia === familia)!;
    // Sempre de Grau I: quem chega aqui ainda não teria Maestria para a outra
    const sorteados = sortearAtributos(sorte, `${familia}1`, 99, GRAUS[1].faixa);
    const dela = famosa.atributos.map((id) => sorteados.find((a) => a.id === id)!).filter(Boolean);
    return { ...itemNovo(`${familia}1`, 'rara', dela), famosa: famosa.nome };
  }
  const { familia, lugar } = BASES[escolha === 'peito' ? peito : escolha === 'botas' ? botas : arma]!;
  const grau = nivelDe(maestrias[familia]) >= 10 ? 2 : 1;
  const base = Object.values(BASES).find((b) => b.familia === familia && b.lugar === lugar && b.grau === grau)!.id;
  return itemNovo(base, 'rara', sortearAtributos(sorte, base, RARIDADES.rara.atributos, GRAUS[grau].faixa));
}

const RARA_DO_CHEFE = [0, 0.15, 0.3, 0.5];
/** O Carrasco sempre deixa uma relíquia; quanto mais fundo, mais rara. */
export function saqueDoChefe(sorte: () => number, nivel: 1 | 2 | 3): Saque {
  const onda = VALOR_DOS_LUGARES.fenda[nivel];
  const { prata, materiais, reliquia } = rolarSaque(sorte, { inimigo: 'carrasco', onda, ultimo: false, semRara: 0, primeira: false });
  const grau = BASES[reliquia!.base]!.grau;
  return { prata: prata * nivel, materiais, reliquia: sorte() < RARA_DO_CHEFE[nivel]! ? sortearReliquia(sorte, grau, 'rara') : reliquia };
}

/** O baú trancado da fenda, que só abre depois de uma briga a mais. */
export function saqueDoBau(sorte: () => number, nivel: 1 | 2 | 3): Saque {
  const grau = nivel > 1 && sorte() < 0.5 ? 2 : 1;
  return { prata: 30 * nivel, materiais: { ecoFraco: 2 }, reliquia: sortearReliquia(sorte, grau, sorte() < 0.25 ? 'rara' : 'incomum') };
}

/** O que cada planta ou pedra rende, e que ofício ensina. As ervas viram poção na hora. */
const COLETAS = { cobre: 'mineracao', ferro: 'mineracao', linho: 'colheita', la: 'colheita', ervas: 'colheita' } as const;
export type Coleta = keyof typeof COLETAS;
export const OFICIOS: Readonly<Record<'mineracao' | 'colheita', string>> = { mineracao: 'Mineração', colheita: 'Colheita' };
const PONTOS_DA_COLETA = { cobre: 8, ferro: 14, linho: 8, la: 14, ervas: 10 };

export function colher(sorte: () => number, qual: Coleta, maestrias: Maestrias): { pilhas: Record<string, number>; oficio: keyof typeof OFICIOS; pontos: number } {
  const oficio = COLETAS[qual];
  const maisUm = sorte() < 0.2 + nivelDe(maestrias[oficio]) / 100 ? 1 : 0;
  const pilhas: Record<string, number> = qual === 'ervas' ? { [sorte() < 0.7 ? 'pocaoVermelha' : 'pocaoDeSopro']: 1 } : { [qual]: 2 + maisUm };
  return { pilhas, oficio, pontos: PONTOS_DA_COLETA[qual] };
}
