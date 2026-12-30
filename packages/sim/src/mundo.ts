import { ARENA_DE_HALMERE, type Arena } from './arena.ts';
import { avancarChegada } from './chegada.ts';
import { avancarGolpe } from './combate.ts';
import type { Comandos } from './comandos.ts';
import { ESPERA_ENTRE_CHEGADAS } from './constantes.ts';
import type { Evento } from './eventos.ts';
import { avancarInimigo, type Inimigo } from './inimigos.ts';
import { avancarJogador, criarJogador, type Jogador } from './jogador.ts';
import { atualizarMapa, criarMapa, type MapaDeDirecoes } from './mapa.ts';

export interface Mundo {
  passo: number;
  arena: Arena;
  jogador: Jogador;
  inimigos: Inimigo[];
  /** Quantos inimigos a arena tenta manter vivos ao mesmo tempo. */
  inimigosDesejados: number;
  esperaDaChegada: number;
  abatidos: number;
  proximoId: number;
  mapa: MapaDeDirecoes;
  /** Estado do sorteio. Muda a cada número sorteado. */
  semente: number;
  /** O que aconteceu no último passo. É apagado no começo do passo seguinte. */
  eventos: Evento[];
}

export function criarMundo(arena: Arena = ARENA_DE_HALMERE, semente = 1): Mundo {
  return {
    passo: 0,
    arena,
    jogador: criarJogador(),
    inimigos: [],
    inimigosDesejados: 0,
    esperaDaChegada: ESPERA_ENTRE_CHEGADAS,
    abatidos: 0,
    proximoId: 1,
    mapa: criarMapa(arena),
    semente,
    eventos: [],
  };
}

/** Avança o mundo em um passo de tamanho fixo (DT). */
export function avancar(mundo: Mundo, comandos: Comandos): void {
  const { jogador } = mundo;
  mundo.passo++;
  mundo.eventos = [];

  avancarJogador(jogador, comandos, mundo.arena);
  if (jogador.vida > 0) avancarGolpe(mundo, comandos);

  if (mundo.inimigos.length > 0) atualizarMapa(mundo.mapa, jogador.x, jogador.z);
  for (const inimigo of mundo.inimigos) avancarInimigo(inimigo, mundo);
  avancarChegada(mundo);
}
