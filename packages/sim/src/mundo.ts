import { ARENA_DE_HALMERE, type Arena } from './arena.ts';
import type { Comandos } from './comandos.ts';
import { avancarJogador, criarJogador, type Jogador } from './jogador.ts';

export interface Mundo {
  passo: number;
  arena: Arena;
  jogador: Jogador;
}

export function criarMundo(arena: Arena = ARENA_DE_HALMERE): Mundo {
  return { passo: 0, arena, jogador: criarJogador() };
}

/** Avança o mundo em um passo de tamanho fixo (DT). */
export function avancar(mundo: Mundo, comandos: Comandos): void {
  mundo.passo++;
  avancarJogador(mundo.jogador, comandos, mundo.arena);
}
