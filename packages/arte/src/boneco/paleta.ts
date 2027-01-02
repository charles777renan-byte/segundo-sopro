import { CORES_DO_OLHO } from '../heroi/corpo.ts';
import * as MATERIAIS from '../heroi/materiais.ts';
import * as DO_BONECO from '../heroi/materiaisDoBoneco.ts';
import type { Material } from '../material.ts';
import { Modelo } from '../modelo.ts';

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

export const MATERIAIS_DO_BONECO: Readonly<Record<string, Material>> = { ...MATERIAIS, ...DO_BONECO };

/** Uma tabela com os materiais e, no fim, as cores do que é desenhado à mão no rosto. */
export function criarPaleta(materiais: Readonly<Record<string, Material>>, doRosto: readonly number[]): Paleta {
  // O zero é o vazio
  const paleta: Paleta = { cores: [0], linhas: [0], materiais: {}, rosto: [0, 0] };
  for (const [nome, { linha, tons }] of Object.entries(materiais)) {
    const inicio = paleta.cores.length;
    paleta.materiais[nome] = [inicio, tons.length + 1];
    paleta.cores.push(linha, ...tons);
    paleta.linhas.push(...new Array<number>(tons.length + 1).fill(inicio));
  }
  const inicio = paleta.cores.length;
  paleta.cores.push(...doRosto);
  paleta.linhas.push(...doRosto.map(() => paleta.materiais['PELE']![0]));
  paleta.rosto = [inicio, inicio + doRosto.length - 1];
  if (paleta.cores.length > 256) throw new Error(`A tabela tem ${paleta.cores.length} cores; cabem 256`);
  return paleta;
}

export const PALETA = criarPaleta(MATERIAIS_DO_BONECO, Object.values(CORES_DO_OLHO));

/** Troca cada cor de um modelo pelo número dela na tabela. Os desenhos à mão ficam como estão. */
export function numeradorDe({ materiais }: Paleta): (modelo: Modelo) => Modelo {
  const numerados = new Map<Material, Material>(
    Object.entries(MATERIAIS_DO_BONECO).map(([nome, m]) => {
      const [inicio, quantos] = materiais[nome]!;
      return [m, { ...m, linha: inicio, tons: Array.from({ length: quantos - 1 }, (_, i) => inicio + 1 + i) }];
    }),
  );
  return ({ pecas, carimbos, grupos }) => {
    const novo = new Modelo();
    novo.grupos.splice(0, 1, ...grupos);
    novo.carimbos.push(...carimbos);
    for (const p of pecas) {
      const material = numerados.get(p.material);
      if (!material) throw new Error('Uma peça do boneco usa um material que não está na tabela de cores');
      novo.pecas.push({ ...p, material });
    }
    return novo;
  };
}

const coresDoRosto = Object.fromEntries(Object.keys(CORES_DO_OLHO).map((letra, i) => [letra, PALETA.rosto[0] + i]));

const numerarPecas = numeradorDe(PALETA);

/** O modelo do boneco, com o número da cor no lugar da cor, também nos olhos e na boca. */
export function numerar(modelo: Modelo): Modelo {
  const novo = numerarPecas(modelo);
  novo.carimbos.forEach((c, i) => (novo.carimbos[i] = { ...c, cores: coresDoRosto }));
  return novo;
}
