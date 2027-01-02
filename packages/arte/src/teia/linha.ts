import type { XY } from './medidas.ts';

export interface PixelDaLinha {
  x: number;
  y: number;
  /** De 0, no começo, a 1, no fim. */
  t: number;
  /** Distância ao meio da linha, com sinal: negativo em cima. */
  d: number;
}

/** Os pixels de uma linha reta entre dois lugares, com meia largura em pixels. */
export function linhaEntre([x0, y0]: XY, [x1, y1]: XY, meia: number): PixelDaLinha[] {
  const n = Math.hypot(x1 - x0, y1 - y0);
  if (n < 1) return [];
  const achados = new Map<number, PixelDaLinha>();
  const passos = Math.ceil(n * 1.5);
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    const [px, py] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    for (let b = -Math.ceil(meia); b <= Math.ceil(meia); b++) {
      for (let a = -Math.ceil(meia); a <= Math.ceil(meia); a++) {
        const [x, y] = [Math.floor(px + a), Math.floor(py + b)];
        const longe = Math.hypot(x + 0.5 - px, y + 0.5 - py);
        if (longe > meia) continue;
        const chave = y * 4096 + x;
        const sinal = y + 0.5 - py + (x + 0.5 - px) * 0.5 < 0 ? -1 : 1;
        const antes = achados.get(chave);
        if (!antes || Math.abs(antes.d) > longe) achados.set(chave, { x, y, t, d: longe * sinal });
      }
    }
  }
  return [...achados.values()];
}
