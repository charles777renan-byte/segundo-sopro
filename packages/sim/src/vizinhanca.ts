import type { Arena, Obstaculo } from './arena.ts';

// Um mapa grande tem milhares de obstáculos, e cada corpo só encosta nos que estão perto. Esta grade
// guarda, para cada casa de 4 metros, quais alcançam quem está nela.

const LADO = 4;
/** Maior que o maior corpo do jogo. */
const ALCANCE = 1.6;
const NENHUM: readonly Obstaculo[] = [];

interface Grade {
  abertos: readonly number[] | undefined;
  colunas: number;
  linhas: number;
  casas: (Obstaculo[] | undefined)[];
}
const grades = new WeakMap<Arena, Grade>();

export function obstaculosPerto(arena: Arena, x: number, z: number): readonly Obstaculo[] {
  let grade = grades.get(arena);
  if (!grade || grade.abertos !== arena.abertos) grades.set(arena, (grade = montar(arena)));
  const { colunas, linhas, casas } = grade;
  const coluna = limitar(Math.floor((x + arena.meiaLargura) / LADO), colunas);
  const linha = limitar(Math.floor((z + arena.meiaProfundidade) / LADO), linhas);
  return casas[linha * colunas + coluna] ?? NENHUM;
}

/** Tira obstáculos do caminho: uma porta que abre, um pilar que cai. */
export function abrir(arena: Arena, quais: readonly number[]): void {
  arena.abertos = [...new Set([...(arena.abertos ?? []), ...quais])];
}

export function estaAberto({ abertos }: Arena, qual: number): boolean {
  return abertos?.includes(qual) ?? false;
}

function montar(arena: Arena): Grade {
  const colunas = Math.max(1, Math.ceil((arena.meiaLargura * 2) / LADO));
  const linhas = Math.max(1, Math.ceil((arena.meiaProfundidade * 2) / LADO));
  const casas: Grade['casas'] = new Array(colunas * linhas);
  arena.obstaculos.forEach((o, i) => {
    if (estaAberto(arena, i)) return;
    const c0 = limitar(Math.floor((o.x - o.meiaLargura - ALCANCE + arena.meiaLargura) / LADO), colunas);
    const c1 = limitar(Math.floor((o.x + o.meiaLargura + ALCANCE + arena.meiaLargura) / LADO), colunas);
    const l0 = limitar(Math.floor((o.z - o.meiaProfundidade - ALCANCE + arena.meiaProfundidade) / LADO), linhas);
    const l1 = limitar(Math.floor((o.z + o.meiaProfundidade + ALCANCE + arena.meiaProfundidade) / LADO), linhas);
    for (let l = l0; l <= l1; l++) for (let c = c0; c <= c1; c++) (casas[l * colunas + c] ??= []).push(o);
  });
  return { abertos: arena.abertos, colunas, linhas, casas };
}

function limitar(valor: number, quantos: number): number {
  return Math.max(0, Math.min(quantos - 1, valor));
}
