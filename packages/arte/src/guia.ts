/** Até as placas de vídeo simples de computador aceitam texturas deste tamanho. O jogo confere ao abrir. */
export const MAIOR_LADO = 8192;

/** O que o jogo precisa saber de cada imagem. É gravado em `guia.json`, ao lado delas. */
export interface GuiaDaFolha {
  larguraDoQuadro: number;
  alturaDoQuadro: number;
  /** Quadros por linha da imagem. */
  colunas: number;
  linhas: number;
  ancoraX: number;
  ancoraY: number;
  /** Oito nos personagens, mais no que voa ou gira. */
  direcoes: number;
  /** Quantos quadros há em cada direção, somando os movimentos. */
  porDirecao: number;
  /** Primeiro quadro de cada movimento dentro da direção, e quantos são. */
  animacoes: Record<string, [inicio: number, quantos: number]>;
  /** Paletas a mais, além da que está na imagem. */
  outrasPaletas: number[][];
}
