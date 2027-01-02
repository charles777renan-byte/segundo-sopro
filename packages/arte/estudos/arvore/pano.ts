import { hex } from '../../src/material.ts';
import type { Area } from '../../src/desenhar.ts';

export const tons = (texto: string): number[] => texto.split(' ').map(hex);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16 - 0.5);
/** Um tom de uma lista, com um xadrez fino na passagem de um para o outro. */
export function tomDe(lista: readonly number[], v: number, x: number, y: number, mistura = 0.55): number {
  const b = BAYER[(y & 3) * 4 + (x & 3)]!;
  return lista[Math.max(0, Math.min(lista.length - 1, Math.floor(v * lista.length + b * mistura)))]!;
}

/** Uma imagem grande pintada pixel por pixel. Menos um é vazio. */
export class Pano {
  readonly cores: Int32Array;
  readonly largura: number;
  readonly altura: number;
  constructor(largura: number, altura: number) {
    this.largura = largura;
    this.altura = altura;
    this.cores = new Int32Array(largura * altura).fill(-1);
  }
  pintar(corDe: (x: number, y: number, antes: number) => number | undefined, [x0, y0, x1, y1] = [0, 0, this.largura, this.altura]): this {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.altura, y1); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(this.largura, x1); x++) {
        const i = y * this.largura + x;
        const cor = corDe(x, y, this.cores[i]!);
        if (cor !== undefined) this.cores[i] = cor;
      }
    }
    return this;
  }
  ponto(x: number, y: number, cor: number): void {
    if (x >= 0 && y >= 0 && x < this.largura && y < this.altura) this.cores[y * this.largura + x] = cor;
  }
  colar(cores: ArrayLike<number>, { largura, ancoraX, ancoraY }: Area, x: number, y: number, mudar: (cor: number) => number = (c) => c): this {
    for (let i = 0; i < cores.length; i++) {
      if (cores[i]! >= 0) this.ponto(x - ancoraX + (i % largura), y - ancoraY + Math.floor(i / largura), mudar(cores[i]!));
    }
    return this;
  }
}

/** Mistura duas cores. */
export function entre(a: number, b: number, t: number): number {
  const c = (d: number) => Math.round(((a >> d) & 255) + (((b >> d) & 255) - ((a >> d) & 255)) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
}
/** Menos cores, para caber na paleta de 255. */
export function reduzir(pano: Pano, degrau = 6, maximo = 255): Pano {
  const contar = new Map<number, number>();
  for (const cor of pano.cores) if (cor >= 0) contar.set(cor, (contar.get(cor) ?? 0) + 1);
  if (contar.size <= maximo) return pano;
  const usadas = [...contar].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const fixas = usadas.slice(0, maximo);
  const perto = new Map<number, number>();
  for (const cor of usadas) {
    let [melhor, menor] = [fixas[0]!, Infinity];
    for (const f of fixas) {
      const d = ((f >> 16) - (cor >> 16)) ** 2 + (((f >> 8) & 255) - ((cor >> 8) & 255)) ** 2 + ((f & 255) - (cor & 255)) ** 2;
      if (d < menor) [melhor, menor] = [f, d];
      if (d < degrau) break;
    }
    perto.set(cor, melhor);
  }
  for (let i = 0; i < pano.cores.length; i++) if (pano.cores[i]! >= 0) pano.cores[i] = perto.get(pano.cores[i]!)!;
  return pano;
}
