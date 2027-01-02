import type { TipoDeArma } from './armas.ts';

// "Você é o que veste": cada botão vem de uma peça, e as peças se misturam à vontade.

export type Linha = 'guardiao' | 'cacador' | 'arcanista';

export interface Equipamento {
  arma: TipoDeArma;
  peito: Linha;
  elmo: Linha;
  botas: Linha;
}

/** Roupas prontas de teste: para a arte, as provas e quem entra sem conta. O jogo não depende delas. */
export const CONJUNTOS: readonly [Equipamento, Equipamento, Equipamento] = [
  { arma: 'espada', peito: 'guardiao', elmo: 'guardiao', botas: 'guardiao' },
  { arma: 'arco', peito: 'cacador', elmo: 'cacador', botas: 'cacador' },
  { arma: 'cajado', peito: 'arcanista', elmo: 'arcanista', botas: 'arcanista' },
];

/** As botas são sempre a esquiva. A suprema é o botão grande, e os outros quatro são livres. */
export type Botao = 'principal' | 'suprema' | 'peito' | 'elmo' | 'quarto' | 'botas';

/** O que cada arma ensinava quando as habilidades vinham dela. Arma nova não precisa estar aqui. */
const DA_ARMA = {
  espada: { principal: 'corteQueAvanca', suprema: 'danca' },
  arco: { principal: 'flechaDividida', suprema: 'temporal' },
  cajado: { principal: 'esfera', suprema: 'chamas' },
} as const satisfies Partial<Record<TipoDeArma, { principal: string; suprema: string }>>;
type ArmaQueEnsina = keyof typeof DA_ARMA;
const DO_PEITO = { guardiao: 'muralha', cacador: 'instinto', arcanista: 'barreira' } as const;
const DO_ELMO = { guardiao: 'provocar', cacador: 'marcar', arcanista: 'recuperar' } as const;
const DAS_BOTAS = { guardiao: 'carga', cacador: 'rolamento', arcanista: 'teleporte' } as const;

export type IdDeHabilidade =
  | (typeof DA_ARMA)[ArmaQueEnsina]['principal' | 'suprema']
  | (typeof DO_PEITO)[Linha]
  | (typeof DO_ELMO)[Linha]
  | (typeof DAS_BOTAS)[Linha];

/** A arma de cada habilidade que nasceu em uma. As do peito e do elmo servem a qualquer uma. */
export const ARMA_DA_HABILIDADE: Readonly<Partial<Record<IdDeHabilidade, TipoDeArma>>> = Object.fromEntries(
  (Object.keys(DA_ARMA) as ArmaQueEnsina[]).flatMap((arma) => Object.values(DA_ARMA[arma]).map((id) => [id, arma])),
);
/** São a esquiva: vêm sempre das botas, e ninguém as escolhe. */
export const DAS_BOTAS_TODAS: readonly IdDeHabilidade[] = Object.values(DAS_BOTAS);
export const DAS_ARMAS_GRANDES: readonly IdDeHabilidade[] = Object.values(DA_ARMA).map(({ suprema }) => suprema);

export const DAS_ARMAS_PRINCIPAIS: readonly IdDeHabilidade[] = Object.values(DA_ARMA).map(({ principal }) => principal);

/** O peito, o elmo e as botas sempre dão uma. A arma, só se ela ensina alguma. */
export function habilidadeDoBotao(equipamento: Equipamento, botao: 'peito' | 'elmo' | 'botas'): IdDeHabilidade;
export function habilidadeDoBotao(equipamento: Equipamento, botao: Exclude<Botao, 'quarto'>): IdDeHabilidade | undefined;
export function habilidadeDoBotao(equipamento: Equipamento, botao: Exclude<Botao, 'quarto'>): IdDeHabilidade | undefined {
  switch (botao) {
    case 'principal':
    case 'suprema':
      return (DA_ARMA as Readonly<Partial<Record<string, Record<'principal' | 'suprema', IdDeHabilidade>>>>)[equipamento.arma]?.[botao];
    case 'peito':
      return DO_PEITO[equipamento.peito];
    case 'elmo':
      return DO_ELMO[equipamento.elmo];
    case 'botas':
      return DAS_BOTAS[equipamento.botas];
  }
}

export interface FichaDeHabilidade {
  nome: string;
  /** Sopro gasto. */
  custo: number;
  /** Segundos para recuperar uma carga. */
  recarga: number;
  /** Quantos usos ficam guardados. */
  cargas: number;
}

export const HABILIDADES: Record<IdDeHabilidade, FichaDeHabilidade> = {
  corteQueAvanca: { nome: 'Corte que avança', custo: 20, recarga: 3, cargas: 1 },
  danca: { nome: 'Dança de sete golpes', custo: 50, recarga: 16, cargas: 1 },
  muralha: { nome: 'Muralha', custo: 20, recarga: 11, cargas: 1 },
  provocar: { nome: 'Provocar', custo: 10, recarga: 9, cargas: 1 },
  carga: { nome: 'Carga', custo: 10, recarga: 5, cargas: 1 },

  flechaDividida: { nome: 'Flecha dividida', custo: 18, recarga: 2.5, cargas: 1 },
  temporal: { nome: 'Temporal de flechas', custo: 50, recarga: 16, cargas: 1 },
  instinto: { nome: 'Instinto', custo: 15, recarga: 14, cargas: 1 },
  marcar: { nome: 'Marcar a presa', custo: 8, recarga: 7, cargas: 1 },
  rolamento: { nome: 'Rolamento', custo: 0, recarga: 2.6, cargas: 2 },

  esfera: { nome: 'Esfera de fogo', custo: 22, recarga: 2, cargas: 1 },
  chamas: { nome: 'Muralha de chamas', custo: 55, recarga: 18, cargas: 1 },
  barreira: { nome: 'Barreira de Sopro', custo: 25, recarga: 13, cargas: 1 },
  recuperar: { nome: 'Recuperar Sopro', custo: 0, recarga: 15, cargas: 1 },
  teleporte: { nome: 'Teleporte', custo: 10, recarga: 4, cargas: 1 },
};

export type TipoDeHabilidade = 'dano' | 'area' | 'projetil' | 'duracao' | 'movimento' | 'alvo';
/** Diz que pontos da árvore e que entalhes servem em cada uma. */
export const TIPOS_DA_HABILIDADE: Readonly<Record<IdDeHabilidade, readonly TipoDeHabilidade[]>> = {
  corteQueAvanca: ['dano', 'area'],
  danca: ['dano', 'area'],
  flechaDividida: ['dano', 'projetil'],
  esfera: ['dano', 'projetil', 'area'],
  temporal: ['dano', 'area', 'duracao'],
  chamas: ['dano', 'area', 'duracao'],
  carga: ['dano', 'movimento'],
  provocar: ['area'],
  muralha: ['duracao'],
  barreira: ['duracao'],
  instinto: ['duracao'],
  marcar: ['alvo'],
  rolamento: ['movimento'],
  teleporte: ['movimento'],
  recuperar: [],
};
