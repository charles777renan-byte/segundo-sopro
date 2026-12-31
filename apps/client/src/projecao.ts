// O chão é o plano (x, z), em metros. A tela é medida em pixels de arte, com y para baixo.
// Cada metro quadrado do chão vira um losango de 48 por 24 pixels.

export const PIXELS_POR_METRO_X = 24;
export const PIXELS_POR_METRO_Y = 12;
/** Quanto um metro de altura sobe na tela. */
export const PIXELS_POR_METRO_DE_ALTURA = 29;

export function paraTela(x: number, z: number): { x: number; y: number } {
  return { x: (x - z) * PIXELS_POR_METRO_X, y: (x + z) * PIXELS_POR_METRO_Y };
}

export function paraChao(telaX: number, telaY: number): { x: number; z: number } {
  const diferenca = telaX / PIXELS_POR_METRO_X;
  const soma = telaY / PIXELS_POR_METRO_Y;
  return { x: (soma + diferenca) / 2, z: (soma - diferenca) / 2 };
}

/** Transforma uma direção da tela (direita e baixo positivos) em direção no chão, com o mesmo tamanho. */
export function direcaoNoChao(direita: number, baixo: number): { x: number; z: number } {
  return { x: (direita + baixo) * Math.SQRT1_2, z: (baixo - direita) * Math.SQRT1_2 };
}
