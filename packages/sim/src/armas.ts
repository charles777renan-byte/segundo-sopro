export interface Arma {
  dano: number;
  /** Do centro do jogador até a ponta do golpe. */
  alcance: number;
  /** Tamanho do arco à frente do jogador, em radianos. */
  abertura: number;
  /** Tempo entre o começo de um golpe e o do próximo. */
  duracao: number;
  /** Quando, dentro do golpe, o dano acontece. */
  instante: number;
  /** Velocidade que o alvo recebe para trás. */
  empurrao: number;
}

export const ESPADA_LONGA: Arma = {
  dano: 12,
  alcance: 2.1,
  abertura: (130 * Math.PI) / 180,
  duracao: 0.35,
  instante: 0.1,
  empurrao: 9,
};
