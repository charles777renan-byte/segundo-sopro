import type { Cor } from './cores.ts';
import type { Folha } from './folha.ts';

export function criarFolha(
  larguraDoQuadro: number,
  alturaDoQuadro: number,
  colunas: number,
  linhas: number,
  ancoraX: number,
  ancoraY: number,
): Folha {
  const largura = larguraDoQuadro * colunas;
  const altura = alturaDoQuadro * linhas;
  const pixels = new Uint8Array(largura * altura * 4);
  return { pixels, largura, altura, larguraDoQuadro, alturaDoQuadro, colunas, linhas, ancoraX, ancoraY };
}

export function pintar(folha: Folha, x: number, y: number, [r, g, b]: Cor, opacidade = 255): void {
  const i = (y * folha.largura + x) * 4;
  folha.pixels[i] = r;
  folha.pixels[i + 1] = g;
  folha.pixels[i + 2] = b;
  folha.pixels[i + 3] = opacidade;
}
