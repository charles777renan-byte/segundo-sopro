import { avancarAcampamentos, criarAcampamentos, povoar, type Acampamento, type FichaDeAcampamento } from './acampamentos.ts';
import { avancarAcoes } from './acoes.ts';
import { conjuntosIniciais, type Conjuntos } from './atributos.ts';
import { ARENA_DE_HALMERE, type Arena } from './arena.ts';
import { separarBando } from './bando.ts';
import { avancarChegada, criarChegada, type Chegada } from './chegada.ts';
import type { Comandos, ComandosDeTodos } from './comandos.ts';
import { avancarFogo } from './dano.ts';
import type { Evento } from './eventos.ts';
import { avancarInimigos, type Inimigo, type TipoDeInimigo } from './inimigos.ts';
import { avancarJogador, colocar, criarJogador, trocarRoupa, type Jogador } from './jogador.ts';
import { atualizarMapa, criarMapa, type MapaDeDirecoes } from './mapa.ts';
import { avancarProjeteis, type Projetil } from './projeteis.ts';
import type { Morto } from './rezadeira.ts';
import { avancarSalas, criarSalas, type FichaDeSala, type Sala } from './salas.ts';
import { abrir } from './vizinhanca.ts';
import { avancarZonas, type Zona } from './zonas.ts';

export interface Mundo {
  passo: number;
  arena: Arena;
  jogadores: Jogador[];
  proximoJogador: number;
  /** Para testar desempenho: os golpes contam, mas a vida não cai. */
  imortal: boolean;
  inimigos: Inimigo[];
  /** Quantos de cada tipo estão atacando cada jogador agora. */
  atacando: Record<number, Record<TipoDeInimigo, number>>;
  projeteis: Projetil[];
  zonas: Zona[];
  chegada: Chegada;
  /** Em regiões abertas. */
  acampamentos: Acampamento[];
  /** Em fendas. */
  salas: Sala[];
  /** Quem caiu há pouco e a Rezadeira ainda pode levantar. */
  mortos: Morto[];
  /** Quanto a vida e o dano dos inimigos valem aqui: os níveis da fenda. */
  forca: { vida: number; dano: number };
  abatidos: number;
  proximoId: number;
  /** O caminho até cada jogador. */
  mapas: Record<number, MapaDeDirecoes>;
  /** Os três conjuntos de cada jogador. */
  roupas: Record<number, Conjuntos>;
  /** Estado do sorteio. Muda a cada número sorteado. */
  semente: number;
  /** O que aconteceu no último passo. É apagado no começo do passo seguinte. */
  eventos: Evento[];
}

/** O que um lugar tem além do chão e das paredes. */
export interface Conteudo {
  acampamentos?: readonly FichaDeAcampamento[];
  salas?: readonly FichaDeSala[];
  forca?: { vida: number; dano: number };
}

export function criarMundo(
  arena: Arena = ARENA_DE_HALMERE,
  semente = 1,
  { acampamentos = [], salas = [], forca = { vida: 1, dano: 1 } }: Conteudo = {},
): Mundo {
  const mundo: Mundo = {
    passo: 0,
    arena,
    jogadores: [],
    proximoJogador: 1,
    imortal: false,
    inimigos: [],
    atacando: {},
    projeteis: [],
    zonas: [],
    chegada: criarChegada(),
    acampamentos: criarAcampamentos(acampamentos),
    salas: criarSalas(salas),
    mortos: [],
    forca,
    abatidos: 0,
    proximoId: 1,
    mapas: {},
    roupas: {},
    semente,
    eventos: [],
  };
  mundo.acampamentos.forEach((_, i) => povoar(mundo, i));
  // A porta de quem já começa limpa, como a entrada, começa aberta
  for (const { estado, portas } of mundo.salas) if (estado === 'limpa') abrir(arena, portas);
  return mundo;
}

export interface Entrada {
  id?: number;
  conjuntos?: Conjuntos;
  conjunto?: Jogador['conjunto'];
  x?: number;
  z?: number;
}

/** Põe um jogador no mundo. Sem id, ele recebe o próximo livre. */
export function entrar(mundo: Mundo, { id = mundo.proximoJogador, conjuntos = conjuntosIniciais(), conjunto = 1, x = 0, z = 0 }: Entrada = {}): Jogador {
  const jogador = criarJogador(id, conjuntos[conjunto - 1]);
  jogador.conjunto = conjunto;
  colocar(jogador, x, z);
  mundo.roupas[id] = conjuntos;
  mundo.proximoJogador = Math.max(mundo.proximoJogador, id + 1);
  mundo.jogadores.push(jogador);
  mundo.mapas[id] = criarMapa(mundo.arena);
  return jogador;
}

/** Tira um jogador do mundo. O que ele já lançou continua até o fim. */
export function sair(mundo: Mundo, id: number): void {
  mundo.jogadores = mundo.jogadores.filter((jogador) => jogador.id !== id);
  delete mundo.mapas[id];
  delete mundo.roupas[id];
}

/** Leva alguém de um mundo para outro, com a vida, o Sopro e as recargas que tinha. */
export function mudarDeMundo(de: Mundo, para: Mundo, id: number, x: number, z: number): void {
  const jogador = de.jogadores.find((j) => j.id === id);
  if (!jogador) return;
  const conjuntos = de.roupas[id]!;
  sair(de, id);
  colocar(jogador, x, z);
  para.jogadores.push(jogador);
  para.proximoJogador = Math.max(para.proximoJogador, id + 1);
  para.roupas[id] = conjuntos;
  para.mapas[id] = criarMapa(para.arena);
}

/** Troca as peças de alguém. O que mudou no conjunto em uso já vale no próximo passo. */
export function vestir(mundo: Mundo, id: number, conjuntos: Conjuntos): void {
  mundo.roupas[id] = conjuntos;
  const jogador = mundo.jogadores.find((j) => j.id === id);
  if (jogador) trocarRoupa(jogador, conjuntos[jogador.conjunto - 1]!);
}

const PARADO: Omit<Comandos, 'miraX' | 'miraZ'> = {
  moverX: 0,
  moverZ: 0,
  atacar: false,
  principal: false,
  suprema: false,
  peito: false,
  elmo: false,
  botas: false,
  beber: false,
  conjunto: 0,
};

/** Avança o mundo em um passo de tamanho fixo (DT). */
export function avancar(mundo: Mundo, comandos: ComandosDeTodos): void {
  mundo.passo++;
  mundo.eventos = [];

  for (const jogador of mundo.jogadores) {
    const dele = comandos[jogador.id] ?? { ...PARADO, miraX: jogador.miraX, miraZ: jogador.miraZ };
    avancarJogador(jogador, dele, mundo.arena);
    if (jogador.vida > 0) avancarAcoes(mundo, jogador, dele);
  }

  if (mundo.inimigos.length > 0) {
    for (const { id, x, z } of mundo.jogadores) {
      // Uma porta que abre muda os caminhos
      if (mundo.mapas[id]!.abertos !== mundo.arena.abertos) mundo.mapas[id] = criarMapa(mundo.arena);
      atualizarMapa(mundo.mapas[id]!, x, z);
    }
    avancarInimigos(mundo);
    separarBando(mundo);
  }
  avancarProjeteis(mundo);
  avancarZonas(mundo);
  avancarFogo(mundo);
  avancarChegada(mundo);
  avancarAcampamentos(mundo);
  avancarSalas(mundo);
}
