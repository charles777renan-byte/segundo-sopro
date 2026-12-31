import { linhaDaDirecao } from '../direcao.ts';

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
  direcoes: number;
  porDirecao: number;
  /** Primeiro quadro de cada movimento, e quantos são. */
  animacoes: Readonly<Record<string, readonly number[]>>;
}

/** Número do quadro na folha. O instante dá a volta, então serve para o que se repete. */
export function quadroDe(
  { direcoes, porDirecao, animacoes }: Movimentos,
  nome: string,
  instante = 0,
  olhar?: { x: number; z: number },
): number {
  const [inicio, quantos] = animacoes[nome]!;
  const linha = olhar ? linhaDaDirecao(olhar.x, olhar.z, direcoes) : 0;
  return linha * porDirecao + inicio! + (Math.floor(instante) % quantos!);
}
