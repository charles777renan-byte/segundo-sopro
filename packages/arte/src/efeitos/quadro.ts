import type { Area } from '../desenhar.ts';

/** Um quadro pintado pixel por pixel, com o zero no ponto do chão onde o efeito está. */
export class Quadro {
  readonly cores: Int32Array;
  readonly area: Area;

  constructor(area: Area) {
    this.area = area;
    this.cores = new Int32Array(area.largura * area.altura).fill(-1);
  }

  /** Passa por todos os pixels. Quando a função não devolve cor, fica o que já estava. */
  pintar(corDe: (x: number, y: number) => number | undefined): this {
    const { largura, altura, ancoraX, ancoraY } = this.area;
    for (let y = 0; y < altura; y++) {
      for (let x = 0; x < largura; x++) {
        const cor = corDe(x + 0.5 - ancoraX, y + 0.5 - ancoraY);
        if (cor !== undefined) this.cores[y * largura + x] = cor;
      }
    }
    return this;
  }

  /** Linha de um pixel em volta do que já foi pintado. */
  contornar(linha: number): this {
    const { largura } = this.area;
    const antes = this.cores.slice();
    antes.forEach((cor, i) => {
      if (cor >= 0) return;
      const x = i % largura;
      const perto = [x > 0 ? i - 1 : -1, x < largura - 1 ? i + 1 : -1, i - largura, i + largura];
      if (perto.some((j) => (antes[j] ?? -1) >= 0)) this.cores[i] = linha;
    });
    return this;
  }
}

/** Para que lado da tela aponta quem olha para uma direção do chão. O tamanho é 1 quando ela não encurta. */
export function direcaoNaTela(giro: number): { x: number; y: number; tamanho: number } {
  const [s, c] = [Math.sin(giro), Math.cos(giro)];
  const [x, y] = [s - c, (s + c) / 2];
  const n = Math.hypot(x, y);
  return { x: x / n, y: y / n, tamanho: n / Math.SQRT2 };
}
