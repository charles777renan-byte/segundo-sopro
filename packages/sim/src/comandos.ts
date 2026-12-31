/** O que o jogador quer fazer neste passo. Na fase 2 é isto que o cliente envia ao servidor. */
export interface Comandos {
  /** Direção do movimento, de -1 a 1 em cada eixo. */
  moverX: number;
  moverZ: number;
  /** Ponto do chão para onde o mouse aponta. */
  miraX: number;
  miraZ: number;
  /** Ataque básico da arma. Segurar repete. */
  atacar: boolean;
  /** Habilidades: as duas da arma e uma de cada peça. */
  principal: boolean;
  suprema: boolean;
  peito: boolean;
  elmo: boolean;
  botas: boolean;
  /** Beber uma poção agora. */
  beber: boolean;
  /** Trocar para o conjunto 1, 2 ou 3. Zero não troca. */
  conjunto: 0 | 1 | 2 | 3;
}
