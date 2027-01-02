// As armas. Um tipo novo é um registro em `ARMAS`, e mais nada nas regras: a rede, os itens, a teia e as telas
// tiram daqui a lista, o nome e o jeito de bater. Ninguém pergunta "é espada?": pergunta o jeito e os traços.

/** O ataque básico de cada arma: sem custo, repete enquanto o botão está apertado. */
interface Golpe {
  dano: number;
  /** Tempo entre o começo de um ataque e o do próximo. */
  duracao: number;
  /** Quando, dentro do ataque, o dano acontece ou o projétil sai. */
  instante: number;
  /** Parte da velocidade que sobra enquanto ataca. */
  passo: number;
  /** Velocidade que o alvo recebe para trás. */
  empurrao: number;
}
/** O que os poderes perguntam para saber se combinam. */
export type TracoDeArma = 'deLonge' | 'umaMao';
/** Como ela bate: é isto que diz o que acontece na luta e como o corpo se mexe. */
export type JeitoDeBater = 'corte' | 'flecha' | 'brasa';

interface Registro extends Golpe {
  nome: string;
  /** Para o meio de uma frase: "combina com arco". */
  curto: string;
  /** O nome do ataque básico. */
  golpe: string;
  /** A família dela no catálogo de itens, que é também a da Maestria. */
  familia: string;
  tracos: readonly TracoDeArma[];
}
export interface ArmaDeCorte extends Registro {
  jeito: 'corte';
  /** Do centro do jogador até a ponta do golpe. */
  alcance: number;
  /** Tamanho do arco à frente do jogador, em radianos. */
  abertura: number;
}
export interface ArmaDeTiro extends Registro {
  jeito: 'flecha' | 'brasa';
  velocidade: number;
  /** Quantos inimigos o tiro atravessa antes de parar. */
  perfura?: number;
}
export type Arma = ArmaDeCorte | ArmaDeTiro;

export const ESPADA_LONGA = {
  nome: 'Espada longa', curto: 'espada', golpe: 'Espadada', familia: 'espadaLonga', tracos: ['umaMao'], jeito: 'corte',
  dano: 15, duracao: 0.35, instante: 0.1, passo: 0.5, alcance: 2.1, abertura: (130 * Math.PI) / 180, empurrao: 9,
} as const satisfies ArmaDeCorte;

export const ARCO = {
  nome: 'Arco', curto: 'arco', golpe: 'Flechada', familia: 'arco', tracos: ['deLonge'], jeito: 'flecha',
  dano: 10, duracao: 0.42, instante: 0.2, passo: 0.6, velocidade: 22, empurrao: 4, perfura: 1,
} as const satisfies ArmaDeTiro;

export const CAJADO_DE_BRASA = {
  nome: 'Cajado de Brasa', curto: 'cajado', golpe: 'Brasa', familia: 'cajadoDeBrasa', tracos: ['deLonge', 'umaMao'], jeito: 'brasa',
  dano: 11, duracao: 0.4, instante: 0.14, passo: 0.6, velocidade: 16, empurrao: 2,
} as const satisfies ArmaDeTiro;

export const ARMAS = { espada: ESPADA_LONGA, arco: ARCO, cajado: CAJADO_DE_BRASA } as const satisfies Record<string, Arma>;
export type TipoDeArma = keyof typeof ARMAS;

/** A ordem é a dos bytes na rede: arma nova entra no fim. */
export const TIPOS_DE_ARMA = Object.keys(ARMAS) as readonly TipoDeArma[];
export const armaDe = (tipo: TipoDeArma): Arma => ARMAS[tipo];
export const ehTipoDeArma = (id: string): id is TipoDeArma => Object.hasOwn(ARMAS, id);
/** O que um tiro comum desta arma leva. */
export const tiroDe = ({ dano, velocidade, empurrao, perfura }: ArmaDeTiro) => ({ dano, velocidade, empurrao, ...(perfura !== undefined && { perfura }) });
/** Que arma é a desta família do catálogo. */
export const armaDaFamilia = (familia: string): TipoDeArma | undefined => TIPOS_DE_ARMA.find((tipo) => ARMAS[tipo].familia === familia);
