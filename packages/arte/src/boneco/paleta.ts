import { CORES_DO_OLHO } from '../heroi/corpo.ts';
import * as MATERIAIS from '../heroi/materiais.ts';
import * as DO_BONECO from '../heroi/materiaisDoBoneco.ts';
import type { Material } from '../material.ts';
import type { Carimbo, Modelo } from '../modelo.ts';

// Todas as camadas usam a mesma tabela de cores. O pixel guarda um número, e não a cor: assim o jogo
// junta camadas sem converter nada, e troca a cor da pele sem tocar em uma luva da mesma cor.

/** Onde cada material está na tabela: a linha primeiro, depois os tons do mais escuro ao mais claro. */
export interface Paleta {
  cores: number[];
  /** Para cada cor, o número da cor de linha do material dela. */
  linhas: number[];
  materiais: Record<string, [inicio: number, quantos: number]>;
  /** Do primeiro ao último número dos olhos e da boca: eles não riscam linhas em volta. */
  rosto: [de: number, ate: number];
}

const TODOS: Readonly<Record<string, Material>> = { ...MATERIAIS, ...DO_BONECO };

export const PALETA: Paleta = (() => {
  // O zero é o vazio
  const paleta: Paleta = { cores: [0], linhas: [0], materiais: {}, rosto: [0, 0] };
  for (const [nome, { linha, tons }] of Object.entries(TODOS)) {
    const inicio = paleta.cores.length;
    paleta.materiais[nome] = [inicio, tons.length + 1];
    paleta.cores.push(linha, ...tons);
    paleta.linhas.push(...new Array<number>(tons.length + 1).fill(inicio));
  }
  const inicio = paleta.cores.length;
  const cores = Object.values(CORES_DO_OLHO);
  paleta.cores.push(...cores);
  paleta.linhas.push(...cores.map(() => paleta.materiais['PELE']![0]));
  paleta.rosto = [inicio, inicio + cores.length - 1];
  if (paleta.cores.length > 256) throw new Error(`O boneco tem ${paleta.cores.length} cores; cabem 256`);
  return paleta;
})();

const numerados = new Map<Material, Material>(
  Object.entries(TODOS).map(([nome, m]) => {
    const [inicio, quantos] = PALETA.materiais[nome]!;
    return [m, { ...m, linha: inicio, tons: Array.from({ length: quantos - 1 }, (_, i) => inicio + 1 + i) }];
  }),
);
const coresDoRosto = Object.fromEntries(Object.keys(CORES_DO_OLHO).map((letra, i) => [letra, PALETA.rosto[0] + i]));

/** O mesmo modelo, com o número da cor no lugar da cor. */
export function numerar({ pecas, carimbos }: Modelo): { pecas: Modelo['pecas']; carimbos: Carimbo[] } {
  return {
    pecas: pecas.map((p) => {
      const material = numerados.get(p.material);
      if (!material) throw new Error('Uma peça do boneco usa um material que não está na tabela de cores');
      return { ...p, material };
    }),
    carimbos: carimbos.map((c) => ({ ...c, cores: coresDoRosto })),
  };
}
