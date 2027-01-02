import type { Area } from '../desenhar.ts';
import { acaso } from '../material.ts';
import { nuvem } from '../ruido.ts';
import { prender } from '../vetores.ts';
import { Quadro } from '../efeitos/quadro.ts';

// A direção "Nanquim": pincel carregado de tinta, branco de papel e uma cor só. Nada tem meio tom.

export const TINTA = 0x140c1c;
export const PAPEL = 0xfffaec;
/** As duas cores de destaque. Cada corrente troca por elas as suas. */
export const COR = 0x8290ff;
export const COR_FUNDA = 0x4d4fd0;

const VOLTA = Math.PI * 2;
const sorte = (k: number, n: number, semente: number) => acaso(k, n, semente);

// --- O estouro de um golpe ---------------------------------------------------------------------------

export const AREA_DO_ESTOURO: Area = { largura: 250, altura: 220, ancoraX: 125, ancoraY: 110 };
export const QUADROS_DO_ESTOURO = 7;
/** Quanto as pontas alcançam, onde o meio já se abriu e quão grossas elas são, em cada quadro. */
const FASES = [[0.5, 0, 1.5], [1, 0, 1.25], [1.06, 0.14, 1], [1.1, 0.42, 0.8], [1.14, 0.64, 0.6], [1.18, 0.82, 0.42], [1.2, 0.95, 0.25]] as const;

/** Pontas desiguais que saem de um ponto, com miolo de papel, um fio de cor e a borda de tinta. */
export function estouro(jeito: number, i: number, tamanho = 1): Int32Array {
  const [cresce, oco, grosso] = FASES[i]!;
  const quantas = 15;
  const pontas = Array.from({ length: quantas }, (_, k) => {
    const s = (n: number) => sorte(k, n, 300 + jeito);
    const grande = k % 4 === jeito % 4;
    return { a: ((k + s(1) * 0.8) / quantas) * VOLTA, longe: (grande ? 88 : 34 + 34 * s(2)) * cresce, meia: (grande ? 0.17 : 0.11 + 0.06 * s(3)) * grosso };
  });
  /** De 0 na borda a 1 no meio; negativo fora. */
  const dentro = (x: number, y: number, folga: number): number => {
    const [a, longe] = [Math.atan2(y, x), Math.hypot(x, y)];
    let melhor = i < 3 ? 1 - longe / (17 * cresce + folga) : -1;
    for (const p of pontas) {
      const ao = Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a))) * longe;
      const ate = p.longe + folga * 1.8;
      if (longe > ate || longe < p.longe * oco - folga) continue;
      // Fina no fim; e, depois de aberta, fina também no começo
      const corpo = (1 - longe / ate) ** 0.75 * (oco ? Math.min(1, (longe - p.longe * oco + folga) / (p.longe * 0.2)) : 1);
      const largo = p.meia * 46 * corpo + folga * 0.9;
      melhor = Math.max(melhor, 1 - ao / largo);
    }
    return melhor;
  };
  return new Quadro(AREA_DO_ESTOURO).pintar((x0, y0) => {
    // Um pouco achatado: o golpe acontece em um mundo visto de cima
    const [x, y] = [x0 / tamanho, (y0 * 1.18) / tamanho];
    const miolo = dentro(x, y, 0);
    if (miolo > 0) {
      if (i >= 5) return TINTA;
      return miolo > 0.34 || i < 2 ? PAPEL : COR;
    }
    return dentro(x, y, (i < 4 ? 3.4 : 1.4) / tamanho) > 0 ? TINTA : undefined;
  }).cores;
}

// --- Uma pincelada reta ------------------------------------------------------------------------------

export const AREA_DO_RISCO: Area = { largura: 210, altura: 210, ancoraX: 105, ancoraY: 105 };
export const QUADROS_DO_RISCO = 5;
export const DIRECOES_DO_RISCO = 16;

/** Entra grossa e sai seca: no fim só restam os fios do pincel. */
export function risco(i: number, angulo: number): Int32Array {
  const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
  const t = i / (QUADROS_DO_RISCO - 1);
  const [de, ate] = [-88 + 120 * Math.max(0, t - 0.3), [10, 90, 92, 92, 92][i]!];
  return new Quadro(AREA_DO_RISCO).pintar((x, y) => {
    const ao = x * c + y * s;
    const lado = y * c - x * s + Math.sin(ao * 0.03) * 3;
    const onde = (ao + 88) / 180;
    if (ao < de || ao > ate) return undefined;
    const meia = (13 * Math.sin(Math.min(1, onde * 2.6) * Math.PI * 0.5) * (1 - onde ** 3) + 1) * (1 - t * 0.55);
    const fundo = 1 - Math.abs(lado) / meia;
    if (fundo < 0) return undefined;
    // Os fios secos correm no sentido da pincelada
    const fio = nuvem(lado * 0.9 + 40, ao * 0.05 + 40, 77);
    if (fio < (onde - 0.35) * 0.75 + t * 0.5) return undefined;
    return fundo > 0.52 && i < 3 ? PAPEL : fundo > 0.34 && i < 4 ? COR : TINTA;
  }).cores;
}

// --- O que fica no chão ------------------------------------------------------------------------------

export const AREA_DO_RESPINGO: Area = { largura: 150, altura: 84, ancoraX: 75, ancoraY: 42 };
export const JEITOS_DO_RESPINGO = 6;

/** Uma mancha de tinta deitada, com os pingos que correram. */
export function respingo(jeito: number): Int32Array {
  const pingos = Array.from({ length: 11 }, (_, k) => {
    const s = (n: number) => sorte(k, n, 500 + jeito);
    const [a, longe] = [s(1) * VOLTA, 24 + 32 * s(2)];
    return { x: Math.cos(a) * longe, y: Math.sin(a) * longe, r: 2 + 4.5 * s(3) * (1 - (longe - 24) / 40), a };
  });
  return new Quadro(AREA_DO_RESPINGO).pintar((x, y0) => {
    const y = y0 * 2;
    const a = Math.atan2(y, x);
    const raio = 15 + 11 * nuvem(Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2 + 9, 510 + jeito) + 7 * Math.abs(Math.sin(a * 3.5 + jeito));
    if (Math.hypot(x, y) < raio) return TINTA;
    for (const p of pingos) {
      const [dx, dy] = [x - p.x, y - p.y];
      const ao = dx * Math.cos(p.a) + dy * Math.sin(p.a);
      const lado = dy * Math.cos(p.a) - dx * Math.sin(p.a);
      if ((ao / (p.r * 1.9)) ** 2 + (lado / p.r) ** 2 < 1) return TINTA;
    }
    return undefined;
  }).cores;
}

// --- A lua -------------------------------------------------------------------------------------------

export const AREA_DA_LUA_DE_TINTA: Area = { largura: 150, altura: 110, ancoraX: 75, ancoraY: 55 };
export const QUADROS_DA_LUA_DE_TINTA = 12;

/** Um crescente enorme, feito de duas pinceladas que se encontram nas pontas. */
export function luaDeTinta(i: number): Int32Array {
  const a = (i / QUADROS_DA_LUA_DE_TINTA) * VOLTA;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return new Quadro(AREA_DA_LUA_DE_TINTA).pintar((x, y0) => {
    const y = y0 * 1.45;
    const [u, v] = [x * c + y * s, y * c - x * s];
    const seco = nuvem(Math.hypot(u, v) * 0.5 + 30, Math.atan2(v, u) * 2 + 30, 611);
    const [fora, oco] = [58 - Math.hypot(u, v), Math.hypot(u - 24, v) - 45];
    const fundo = Math.min(fora, oco);
    if (fundo < 0) return undefined;
    // A cauda da pincelada, atrás de quem gira, é falhada
    if (v < -18 && seco < (-v - 18) / 48) return undefined;
    if (fundo < 4) return TINTA;
    return fundo < 8.5 ? COR : PAPEL;
  }).cores;
}

// --- As letras de quadrinho --------------------------------------------------------------------------

type Traco = readonly (readonly [number, number])[];
/** Cada letra é feita de traços retos, em uma caixa de 10 por 14. */
const LETRAS: Readonly<Record<string, readonly Traco[]>> = {
  Z: [[[0, 0], [10, 0], [0, 14], [10, 14]]],
  R: [[[0, 14], [0, 0], [8, 1], [9, 6], [0, 7.5]], [[4, 7.5], [10, 14.5]]],
  A: [[[0, 14], [5, -1], [10, 14]], [[2, 9.5], [8.5, 9.5]]],
  K: [[[0, 0], [0, 14]], [[9.5, -0.5], [0.5, 8], [10, 15]]],
  V: [[[0, 0], [5, 14], [10.5, -1]]],
  U: [[[0, 0], [0, 12], [4, 14.5], [9, 12.5], [9, -0.5]]],
  M: [[[0, 14], [1, 0], [5.5, 9], [10, -0.5], [11.5, 14]]],
  C: [[[10, 1], [3, 0], [0, 6], [2, 13], [10, 13.5]]],
  '!': [[[3, -2], [2, 9]], [[1.5, 13.6], [1.6, 14]]],
};
export const PALAVRAS = { zrak: 'ZRAK!', vum: 'VUUM!', cra: 'CRA!', zum: 'ZUM!' } as const;
export const AREA_DAS_PALAVRAS: Area = { largura: 360, altura: 190, ancoraX: 180, ancoraY: 95 };
export const QUADROS_DAS_PALAVRAS = 4;
const TAMANHO_DA_PALAVRA = [1.5, 1.05, 1, 1];

/** A onomatopeia, torta e crescendo para a direita, com borda de tinta e outra de papel. */
export function palavra(nome: keyof typeof PALAVRAS, i: number): Int32Array {
  const letras = [...PALAVRAS[nome]];
  const escala = TAMANHO_DA_PALAVRA[i]!;
  let onde = 0;
  const tracos: { a: readonly [number, number]; b: readonly [number, number]; grosso: number }[] = [];
  letras.forEach((letra, k) => {
    const grande = 1.75 + k * 0.24;
    const treme = (n: number) => (sorte(k * 7 + n, i, 88) - 0.5) * (i > 1 ? 1.6 : 0);
    for (const traco of LETRAS[letra]!) {
      const pontos = traco.map(([x, y], n) => [onde + x * grande + (14 - y) * 0.42 * grande + treme(n), (y - 7) * grande - k * 2.6 + treme(n + 20)] as const);
      for (let n = 1; n < pontos.length; n++) tracos.push({ a: pontos[n - 1]!, b: pontos[n]!, grosso: 1.95 * grande });
    }
    onde += (letra === '!' ? 8 : 15.2) * grande;
  });
  const [meio, c, s] = [onde / 2, Math.cos(-0.16), Math.sin(-0.16)];
  const longeDe = (x: number, y: number): number => {
    let perto = Infinity;
    for (const { a, b, grosso } of tracos) {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const u = prender(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      // Ponta quadrada: a distância do maior lado deixa as letras duras
      const [px, py] = [Math.abs(x - a[0] - dx * u), Math.abs(y - a[1] - dy * u)];
      perto = Math.min(perto, Math.max(Math.hypot(px, py), Math.max(px, py) * 1.12) - grosso);
    }
    return perto;
  };
  return new Quadro(AREA_DAS_PALAVRAS).pintar((x0, y0) => {
    const [x, y] = [(x0 * c + y0 * s) / escala + meio, (y0 * c - x0 * s) / escala];
    const d = longeDe(x, y);
    if (d < 0) return y > 3 ? COR : PAPEL;
    if (d < 3.2) return TINTA;
    return d < 5 ? PAPEL : undefined;
  }).cores;
}
