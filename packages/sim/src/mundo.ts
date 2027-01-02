import { avancarAcampamentos, criarAcampamentos, povoar, type Acampamento, type FichaDeAcampamento } from './acampamentos.ts';
import { avancarAcoes } from './acoes.ts';
import { maosCom, type Maos } from './atributos.ts';
import { ARENA_DE_HALMERE, type Arena } from './arena.ts';
import { SEM_BUILD, type Build } from './build.ts';
import { separarBando } from './bando.ts';
import { avancarChegada, criarChegada, type Chegada } from './chegada.ts';
import type { Comandos, ComandosDeTodos } from './comandos.ts';
import { avancarFogo } from './dano.ts';
import { avancarReacoes, type Reacao } from './estados.ts';
import type { Evento } from './eventos.ts';
import type { IdDeHabilidade } from './equipamento.ts';
import { recargaDe } from './ficha.ts';
import { avancarInimigos, type Inimigo, type TipoDeInimigo } from './inimigos.ts';
import { avancarJogador, colocar, criarJogador, trocarRoupa, type Jogador } from './jogador.ts';
import { atualizarMapa, criarMapa, type MapaDeDirecoes } from './mapa.ts';
import { SEM_CINTOS, type Cintos } from './poderes/cinto.ts';
import { criarPoderes, type Poderes } from './poderes/estado.ts';
import { avancarEntes, avancarFrio } from './poderes/mecanicas.ts';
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
  /** O que cada jogador veste, com a arma da mão e com a reserva. */
  roupas: Record<number, Maos>;
  /** O que a árvore e os entalhes de cada jogador mudam. Sem nada aqui, não mudam. */
  builds: Record<number, Build>;
  /** O que cada um pôs nos botões, com cada arma. */
  cintos: Record<number, Cintos>;
  /** O que os poderes deixaram no mundo. */
  poderes: Poderes;
  /** O que dois estados juntos vão causar no fim deste passo. */
  reacoes: Reacao[];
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
    builds: {},
    cintos: {},
    poderes: criarPoderes(),
    reacoes: [],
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
  maos?: Maos;
  build?: Build;
  cintos?: Cintos;
  mao?: Jogador['mao'];
  x?: number;
  z?: number;
}

/** Põe um jogador no mundo. Sem id, ele recebe o próximo livre. */
export function entrar(mundo: Mundo, { id = mundo.proximoJogador, maos = maosCom('espada', 'arco'), build = SEM_BUILD, cintos = SEM_CINTOS, mao: pedida = 1, x = 0, z = 0 }: Entrada = {}): Jogador {
  // Quem parou com a reserva na mão e ficou sem ela acorda com a que sobrou
  const mao = maos[pedida - 1] ? pedida : 1;
  const jogador = criarJogador(id, maos[mao - 1], build, cintos[mao - 1]);
  jogador.mao = mao;
  colocar(jogador, x, z);
  mundo.roupas[id] = maos;
  mundo.builds[id] = build;
  mundo.cintos[id] = cintos;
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
  delete mundo.builds[id];
  delete mundo.cintos[id];
}

/** Leva alguém de um mundo para outro, com a vida, o Sopro e as recargas que tinha. */
export function mudarDeMundo(de: Mundo, para: Mundo, id: number, x: number, z: number): void {
  const jogador = de.jogadores.find((j) => j.id === id);
  if (!jogador) return;
  const maos = de.roupas[id]!;
  const build = de.builds[id] ?? SEM_BUILD;
  const cintos = de.cintos[id] ?? SEM_CINTOS;
  sair(de, id);
  colocar(jogador, x, z);
  para.jogadores.push(jogador);
  para.proximoJogador = Math.max(para.proximoJogador, id + 1);
  para.roupas[id] = maos;
  para.builds[id] = build;
  para.cintos[id] = cintos;
  para.mapas[id] = criarMapa(para.arena);
}

/** Troca as peças de alguém, e a build e os botões se vierem junto. O que mudou com a arma da mão já vale no próximo passo. */
export function vestir(mundo: Mundo, id: number, maos: Maos, build: Build = mundo.builds[id] ?? SEM_BUILD, cintos: Cintos = mundo.cintos[id] ?? SEM_CINTOS): void {
  mundo.roupas[id] = maos;
  mundo.builds[id] = build;
  mundo.cintos[id] = cintos;
  const jogador = mundo.jogadores.find((j) => j.id === id);
  if (!jogador) return;
  // A reserva saiu do corpo com ela na mão: fica a outra
  if (!maos[jogador.mao - 1]) jogador.mao = 1;
  trocarRoupa(jogador, maos[jogador.mao - 1]!, build, cintos[jogador.mao - 1]);
  for (const id of Object.keys(jogador.usos) as IdDeHabilidade[]) {
    const uso = jogador.usos[id];
    const { cargas } = jogador.ficha.habilidades[id];
    // Um entalhe que dava um uso a mais pode ter saído; um que acabou de entrar ainda tem de carregar
    uso.cargas = Math.min(uso.cargas, cargas);
    if (uso.cargas < cargas && uso.recarga <= 0) uso.recarga = recargaDe(jogador, id);
  }
}

const PARADO: Omit<Comandos, 'miraX' | 'miraZ'> = {
  moverX: 0,
  moverZ: 0,
  atacar: false,
  principal: false,
  suprema: false,
  peito: false,
  elmo: false,
  quarto: false,
  presos: 0,
  botas: false,
  beber: false,
  trocar: false,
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
  avancarEntes(mundo);
  avancarFrio(mundo);
  avancarReacoes(mundo);
  avancarFogo(mundo);
  avancarChegada(mundo);
  avancarAcampamentos(mundo);
  avancarSalas(mundo);
}
