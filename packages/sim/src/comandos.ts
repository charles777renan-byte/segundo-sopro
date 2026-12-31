/** O que o jogador quer fazer neste passo. Na fase 2 é isto que o cliente envia ao servidor. */
export interface Comandos {
  /** Direção do movimento, de -1 a 1 em cada eixo. */
  moverX: number;
  moverZ: number;
  /** Ponto do chão para onde o mouse aponta. */
  miraX: number;
  miraZ: number;
  /** Botão do ataque básico apertado. Segurar repete o golpe. */
  atacar: boolean;
  /** Beber uma poção agora. */
  beber: boolean;
}
