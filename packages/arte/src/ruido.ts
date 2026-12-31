import { acaso } from './material.ts';

const suave = (t: number) => t * t * (3 - 2 * t);

/** Manchas suaves, de 0 a 1, com cerca de uma unidade de tamanho. */
export function ruido(x: number, y: number, semente: number): number {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [suave(x - x0), suave(y - y0)];
  const cima = acaso(x0, y0, semente) * (1 - u) + acaso(x0 + 1, y0, semente) * u;
  const baixo = acaso(x0, y0 + 1, semente) * (1 - u) + acaso(x0 + 1, y0 + 1, semente) * u;
  return cima * (1 - v) + baixo * v;
}

/** Manchas grandes com detalhes menores por cima. */
export function nuvem(x: number, y: number, semente: number): number {
  return (
    ruido(x, y, semente) * 0.55 + ruido(x * 2.1, y * 2.1, semente + 1) * 0.3 + ruido(x * 4.3, y * 4.3, semente + 2) * 0.15
  );
}
