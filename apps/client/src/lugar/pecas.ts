import type { LoteDeSprites } from '../sprites.ts';
import { paraChao, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from '../projecao.ts';

/** Um sprite parado do cenário, em pixels de arte. */
export interface Peca {
  lote: LoteDeSprites;
  x: number;
  y: number;
  quadro: number;
  camada: number;
  /** Das paredes: quanto o pé desce na tela a cada pixel para a direita. */
  inclina?: number;
}

/** O pedaço da cena que a câmera mostra, em pixels de arte. */
export interface Quadro {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

export const LADO_DO_PEDACO = 16;
export const pedacoDe = (x: number, z: number): string => `${Math.floor(x / LADO_DO_PEDACO)} ${Math.floor(z / LADO_DO_PEDACO)}`;

/** Os pedaços de 16 metros que aparecem. As sobras contam quanto um sprite passa do seu ponto no chão. */
export function pedacosNaTela({ x, y, largura, altura }: Quadro, sobraDosLados: number, sobraEmbaixo: number): { coluna: number; linha: number }[] {
  const [x0, x1, y0, y1] = [x - sobraDosLados, x + largura + sobraDosLados, y - 40, y + altura + sobraEmbaixo];
  const cantos = [paraChao(x0, y0), paraChao(x1, y0), paraChao(x0, y1), paraChao(x1, y1)];
  const casa = (v: number) => Math.floor(v / LADO_DO_PEDACO);
  const [c0, c1] = [casa(Math.min(...cantos.map((c) => c.x))), casa(Math.max(...cantos.map((c) => c.x)))];
  const [l0, l1] = [casa(Math.min(...cantos.map((c) => c.z))), casa(Math.max(...cantos.map((c) => c.z)))];
  const visiveis = [];
  for (let linha = l0; linha <= l1; linha++) {
    for (let coluna = c0; coluna <= c1; coluna++) {
      // O losango do pedaço cabe neste retângulo da tela
      const meioX = (coluna - linha) * LADO_DO_PEDACO * PIXELS_POR_METRO_X;
      const topoY = (coluna + linha) * LADO_DO_PEDACO * PIXELS_POR_METRO_Y;
      const meia = LADO_DO_PEDACO * PIXELS_POR_METRO_X;
      if (meioX + meia < x0 || meioX - meia > x1 || topoY + meia < y0 || topoY > y1) continue;
      visiveis.push({ coluna, linha });
    }
  }
  return visiveis;
}
