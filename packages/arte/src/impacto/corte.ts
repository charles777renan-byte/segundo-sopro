import type { Area } from '../desenhar.ts';
import { acaso } from '../material.ts';
import { Quadro } from '../efeitos/quadro.ts';
import { COR, COR_FUNDA, PAPEL } from './tinta.ts';

// A direção "Um só corte": linhas finas e limpas, e um estouro de lâminas de luz quando elas se abrem.

const VOLTA = Math.PI * 2;

export const AREA_DA_FLOR: Area = { largura: 260, altura: 240, ancoraX: 130, ancoraY: 120 };
export const QUADROS_DA_FLOR = 7;
/** Até onde cada lâmina chega, onde ela começa e quão grossa é. */
const FASES = [[0.35, 0, 0.5], [0.95, 0.05, 1], [1.05, 0.2, 0.85], [1.1, 0.42, 0.62], [1.13, 0.62, 0.42], [1.15, 0.78, 0.26], [1.16, 0.9, 0.14]] as const;

/** Lâminas retas que se abrem em leque dos dois lados de um corte: uma flor de aço. */
export function flor(jeito: number, i: number): Int32Array {
  const [ate, de, grosso] = FASES[i]!;
  const laminas = Array.from({ length: 10 }, (_, k) => {
    const s = (n: number) => acaso(k, n, 900 + jeito);
    // Mais compridas ao longo do corte; as de lado são curtas
    const a = (k / 10) * VOLTA + (s(1) - 0.5) * 0.34;
    return { a, longe: (38 + 46 * Math.abs(Math.cos(a)) ** 2) * (0.75 + 0.4 * s(2)), meia: 3.2 + 2.6 * s(3) };
  });
  return new Quadro(AREA_DA_FLOR).pintar((x, y) => {
    let tom: number | undefined;
    for (const { a, longe, meia } of laminas) {
      const ao = (x * Math.cos(a) + y * Math.sin(a)) / (longe * ate);
      if (ao < de || ao > 1) continue;
      const u = (ao - de) / (1 - de);
      // Um losango comprido: cresce depressa e afina até o fim
      const largo = meia * grosso * (u < 0.22 ? u / 0.22 : (1 - u) / 0.78) * 1.5 + 0.3;
      const lado = Math.abs(y * Math.cos(a) - x * Math.sin(a)) / largo;
      if (lado > 1) continue;
      if (lado < 0.5) return PAPEL;
      tom = lado < 0.8 ? COR : (tom ?? COR_FUNDA);
    }
    if (i < 2 && Math.hypot(x, y) < 12 - i * 5) return PAPEL;
    return tom;
  }).cores;
}

export const AREA_DO_SELO: Area = { largura: 44, altura: 44, ancoraX: 22, ancoraY: 22 };
export const QUADROS_DO_SELO = 4;

/** O sinal que fica sobre quem já foi cortado e ainda não sabe: um fio de lua e um risco. */
export function selo(i: number): Int32Array {
  const abre = [0.45, 1, 1, 1][i]!;
  return new Quadro(AREA_DO_SELO).pintar((x, y) => {
    const longe = Math.hypot(x, y);
    const risca = Math.abs(x * 0.5 + y * 0.87) < 0.8 && Math.abs(x) < 19 * abre;
    if (risca) return PAPEL;
    const falha = (Math.atan2(y, x) / VOLTA + 1 + i * 0.08) % 0.5;
    return Math.abs(longe - 12 * abre) < 0.85 && falha > 0.09 ? COR : undefined;
  }).cores;
}
