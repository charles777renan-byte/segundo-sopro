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

/** Um quadro com as cores prontas, para usar fora da placa de vídeo, como na interface. */
export function pixelsDoQuadro(
  folha: Pick<FolhaComPaleta, 'largura' | 'larguraDoQuadro' | 'alturaDoQuadro' | 'colunas' | 'indices' | 'paletas'>,
  quadro: number,
  paleta = 0,
): Uint8ClampedArray<ArrayBuffer> {
  const { largura, larguraDoQuadro: l, alturaDoQuadro: a, colunas, indices, paletas } = folha;
  const [x0, y0] = [(quadro % colunas) * l, Math.floor(quadro / colunas) * a];
  const pixels = new Uint8ClampedArray(l * a * 4);
  for (let i = 0; i < l * a; i++) {
    const numero = indices[(y0 + Math.floor(i / l)) * largura + x0 + (i % l)]!;
    if (numero === 0) continue;
    const cor = paletas[paleta]![numero]!;
    pixels.set([cor >> 16, (cor >> 8) & 255, cor & 255, 255], i * 4);
  }
  return pixels;
}
