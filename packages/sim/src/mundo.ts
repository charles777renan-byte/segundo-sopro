import { avancarAcoes } from './acoes.ts';
import { ARENA_DE_HALMERE, type Arena } from './arena.ts';
import { separarBando } from './bando.ts';
import { avancarChegada, criarChegada, type Chegada } from './chegada.ts';
import type { Comandos } from './comandos.ts';
import { avancarFogo } from './dano.ts';
import type { Evento } from './eventos.ts';
import { avancarInimigos, type Inimigo, type TipoDeInimigo } from './inimigos.ts';
import { avancarJogador, criarJogador, type Jogador } from './jogador.ts';
import { atualizarMapa, criarMapa, type MapaDeDirecoes } from './mapa.ts';
import { avancarProjeteis, type Projetil } from './projeteis.ts';
import { avancarZonas, type Zona } from './zonas.ts';

export interface Mundo {
  passo: number;
  arena: Arena;
  jogador: Jogador;
  /** Para testar desempenho: os golpes contam, mas a vida não cai. */
  imortal: boolean;
  inimigos: Inimigo[];
  /** Quantos de cada tipo estão atacando agora. */
  atacando: Record<TipoDeInimigo, number>;
  projeteis: Projetil[];
  zonas: Zona[];
  chegada: Chegada;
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
    imortal: false,
    inimigos: [],
    atacando: { rato: 0, espantalho: 0, arqueiro: 0 },
    projeteis: [],
    zonas: [],
    chegada: criarChegada(),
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
  if (jogador.vida > 0) avancarAcoes(mundo, comandos);

  if (mundo.inimigos.length > 0) {
    atualizarMapa(mundo.mapa, jogador.x, jogador.z);
    avancarInimigos(mundo);
    separarBando(mundo);
  }
  avancarProjeteis(mundo);
  avancarZonas(mundo);
  avancarFogo(mundo);
  avancarChegada(mundo);
}
