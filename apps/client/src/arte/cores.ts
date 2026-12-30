export type Cor = readonly [r: number, g: number, b: number];
/** Do mais escuro ao mais claro. Trocar de cor, e não só de brilho, é o que dá cara de pixel art. */
export type Tons = readonly [escuro: Cor, medio: Cor, claro: Cor];

export function cor(hexadecimal: string): Cor {
  const n = Number.parseInt(hexadecimal.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

export function tons(escuro: string, medio: string, claro: string): Tons {
  return [cor(escuro), cor(medio), cor(claro)];
}

/** Sorteio que dá sempre o mesmo resultado para o mesmo ponto: a arte sai igual toda vez. */
export function acaso(x: number, y: number, semente = 0): number {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(semente, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
