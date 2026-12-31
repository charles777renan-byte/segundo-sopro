/** Tábua e lampiões, em pixels de arte. */
const LARGURA_AO_LADO = 424;
const LARGURA_EM_PE = 296;
const ALTURA_EM_PE = 300;

export interface Arrumacao {
  zoom: number;
  /** Os lampiões ficam em cima das pontas da tábua, e não ao lado dela. */
  emPe: boolean;
}

/** O maior zoom inteiro em que tudo cabe. Abaixo de 2 as letras ficam pequenas demais, então 1 é o último recurso. */
export function arrumar(largura: number, altura: number): Arrumacao {
  for (let zoom = Math.max(2, Math.round(altura / 540)); zoom > 1; zoom--) {
    if (largura >= LARGURA_AO_LADO * zoom) return { zoom, emPe: false };
    if (largura >= LARGURA_EM_PE * zoom && altura >= ALTURA_EM_PE * zoom) return { zoom, emPe: true };
  }
  return { zoom: 1, emPe: largura < LARGURA_AO_LADO };
}
