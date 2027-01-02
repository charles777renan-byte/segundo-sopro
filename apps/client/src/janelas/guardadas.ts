// As opções ficam guardadas neste navegador: são do monitor e do gosto de quem joga, e não do personagem.

import type { Intensidade } from '../poderes/ritmo.ts';

export interface Opcoes {
  /** Tamanho das peças: um passo de zoom para menos ou para mais. */
  interface: -1 | 0 | 1;
  letra: number;
  vida: 'canto' | 'barra';
  bolsa: 'centro' | 'lados';
  tremor: boolean;
  quadros: boolean;
  pausar: boolean;
  missoes: boolean;
  /** Quanto os golpes enchem a tela de tinta. */
  tinta: Intensidade;
  /** Volume, de 0 a 1. */
  som: number;
}
export const DE_FABRICA: Opcoes = { interface: 0, letra: 1, vida: 'barra', bolsa: 'centro', tremor: true, quadros: false, pausar: true, missoes: true, tinta: 'cheia', som: 0.6 };
export const ONDE_FICAM_AS_OPCOES = 'segundo-sopro.opcoes';

/** Quem pediu menos movimento ao computador começa com a tinta no mínimo. */
const calmo = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const VOLUMES: readonly number[] = [0, 0.3, 0.6, 1];

/** Não confia no que estava guardado: uma opção estranha volta ao normal, e as outras ficam. */
export function arrumarOpcoes(guardadas: unknown): Opcoes {
  const g = (typeof guardadas === 'object' && guardadas !== null ? guardadas : {}) as Record<string, unknown>;
  const umaDe = <V>(valor: unknown, validas: readonly V[], padrao: V): V => (validas.includes(valor as V) ? (valor as V) : padrao);
  const sim = (nome: 'tremor' | 'quadros' | 'pausar' | 'missoes') => umaDe(g[nome], [true, false], DE_FABRICA[nome]);
  return {
    interface: umaDe(g['interface'], [-1, 0, 1], 0), letra: umaDe(g['letra'], [0.9, 1, 1.15, 1.3], 1),
    vida: umaDe(g['vida'], ['canto', 'barra'], DE_FABRICA.vida), bolsa: umaDe(g['bolsa'], ['centro', 'lados'], DE_FABRICA.bolsa),
    tremor: sim('tremor'), quadros: sim('quadros'), pausar: sim('pausar'), missoes: sim('missoes'),
    tinta: umaDe(g['tinta'], ['cheia', 'leve', 'minima'], calmo() ? 'minima' : DE_FABRICA.tinta), som: umaDe(g['som'], VOLUMES, DE_FABRICA.som),
  };
}

export function lerOpcoes(): Opcoes {
  try {
    return arrumarOpcoes(JSON.parse(localStorage.getItem(ONDE_FICAM_AS_OPCOES) ?? '{}'));
  } catch {
    return { ...DE_FABRICA };
  }
}
