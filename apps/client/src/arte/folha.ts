/** Uma imagem com muitos quadros do mesmo tamanho, lado a lado. */
interface Grade {
  largura: number;
  altura: number;
  larguraDoQuadro: number;
  alturaDoQuadro: number;
  colunas: number;
  linhas: number;
  /** Pixel do quadro que fica sobre o ponto do chão onde o sprite está. */
  ancoraX: number;
  ancoraY: number;
  /** Quantos pixels de arte vale cada pixel da imagem. */
  escala: number;
}

/** Desenhada na hora, com a cor pronta em cada pixel. */
export interface Folha extends Grade {
  pixels: Uint8Array<ArrayBuffer>;
}

/** Gerada por `packages/arte`: cada pixel tem só o número da cor. */
export interface FolhaComPaleta extends Grade {
  indices: Uint8Array<ArrayBuffer>;
  /** Uma lista de cores em 0xRRGGBB por variação. */
  paletas: readonly (readonly number[])[];
}

/** Onde estão os movimentos dentro de uma direção. */
export interface Movimentos {
  porDirecao: number;
  /** Primeiro quadro de cada movimento, e quantos são. */
  animacoes: Readonly<Record<string, readonly number[]>>;
}
