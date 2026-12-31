export const hex = (cor: string): number => Number.parseInt(cor.slice(1), 16);

export interface Material {
  /** Cor do contorno e das linhas de dentro. */
  linha: number;
  /** Do mais escuro ao mais claro. */
  tons: readonly number[];
  /** Força do brilho de metal, de 0 a 1. */
  metal?: number;
  /** Clareia ou escurece o material inteiro. */
  luz?: number;
  /** De 0 a 1: quanto a sombra é aliviada. Serve para o rosto não sumir embaixo do cabelo. */
  leve?: number;
  /** Textura: força e tamanho do grão em cada eixo. */
  grao?: readonly [forca: number, x: number, y: number, z: number];
}

/** Os tons vêm separados por espaço. */
export function material(linha: string, tons: string, extra: Omit<Material, 'linha' | 'tons'> = {}): Material {
  return { linha: hex(linha), tons: tons.split(' ').map(hex), ...extra };
}

/** De cada cor de um material para a mesma cor em outros: um bando inteiro com um desenho só. */
export function trocasDe(original: Material, outros: readonly Material[]): ReadonlyMap<number, number>[] {
  const cores = ({ linha, tons }: Material) => [linha, ...tons];
  return outros.map((outro) => new Map(cores(original).map((cor, i) => [cor, cores(outro)[i]!])));
}

/** Sorteio que dá sempre o mesmo resultado para o mesmo ponto: a arte sai igual toda vez. */
export function acaso(x: number, y: number, semente = 0): number {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(semente, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
