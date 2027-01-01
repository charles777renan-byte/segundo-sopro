export type TipoDeArma = 'espada' | 'arco' | 'cajado';

/** O ataque básico de cada arma: sem custo, repete enquanto o botão está apertado. */
export interface Arma {
  dano: number;
  /** Tempo entre o começo de um ataque e o do próximo. */
  duracao: number;
  /** Quando, dentro do ataque, o dano acontece ou o projétil sai. */
  instante: number;
  /** Parte da velocidade que sobra enquanto ataca. */
  passo: number;
}

export const ESPADA_LONGA = {
  dano: 15,
  duracao: 0.35,
  instante: 0.1,
  passo: 0.5,
  /** Do centro do jogador até a ponta do golpe. */
  alcance: 2.1,
  /** Tamanho do arco à frente do jogador, em radianos. */
  abertura: (130 * Math.PI) / 180,
  /** Velocidade que o alvo recebe para trás. */
  empurrao: 9,
} satisfies Arma & Record<string, number>;

export const ARCO = {
  dano: 10,
  duracao: 0.42,
  instante: 0.2,
  passo: 0.6,
  velocidade: 22,
  empurrao: 4,
  /** Quantos inimigos a flecha atravessa antes de parar. */
  perfura: 1,
} satisfies Arma & Record<string, number>;

export const CAJADO_DE_BRASA = {
  dano: 11,
  duracao: 0.4,
  instante: 0.14,
  passo: 0.6,
  velocidade: 16,
  empurrao: 2,
} satisfies Arma & Record<string, number>;

export const ARMAS: Record<TipoDeArma, Arma> = { espada: ESPADA_LONGA, arco: ARCO, cajado: CAJADO_DE_BRASA };
