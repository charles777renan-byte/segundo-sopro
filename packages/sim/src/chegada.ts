import { DISTANCIA_MINIMA_DA_CHEGADA, DT, LIMITE_DE_ATIVOS, MAXIMO_DE_POCOES } from './constantes.ts';
import { surgir, type TipoDeInimigo } from './inimigos.ts';
import type { Mundo } from './mundo.ts';
import { sortear } from './sorteio.ts';

/** Descanso antes de cada onda, contado desde que o último inimigo da anterior caiu. */
export const DESCANSO_ENTRE_ONDAS = 4;
const DURACAO_DA_CHEGADA = 9;
const INTERVALO_CONSTANTE = 1 / 40;
/** Eles saem do trigal em grupos, cada grupo de um lugar. */
const TAMANHO_DO_GRUPO = 7;
const LARGURA_DO_GRUPO = 5;

export interface Chegada {
  modo: 'nenhuma' | 'ondas' | 'constante';
  /** No modo constante, quantos inimigos manter vivos. */
  quantos: number;
  /** Número da onda atual. Zero antes da primeira. */
  onda: number;
  /** Quem ainda vai chegar nesta onda. */
  fila: TipoDeInimigo[];
  /** Segundos até a próxima chegada ou, com a arena vazia, até a próxima onda. */
  espera: number;
  intervalo: number;
  grupo: { x: number; z: number; restam: number };
}

export function criarChegada(): Chegada {
  return {
    modo: 'nenhuma',
    quantos: 0,
    onda: 0,
    fila: [],
    espera: 0,
    intervalo: 0,
    grupo: { x: 0, z: 0, restam: 0 },
  };
}

export function comecarOndas(mundo: Mundo): void {
  mundo.chegada = { ...criarChegada(), modo: 'ondas', espera: DESCANSO_ENTRE_ONDAS / 2 };
}

export function manterInimigos(mundo: Mundo, quantos: number): void {
  mundo.chegada = { ...criarChegada(), modo: 'constante', quantos };
}

/** Ratos crescem depressa; espantalhos entram na segunda onda e arqueiros na terceira. */
export function comporOnda(onda: number): TipoDeInimigo[] {
  const repetir = (tipo: TipoDeInimigo, quantos: number) => new Array<TipoDeInimigo>(quantos).fill(tipo);
  return [
    ...repetir('rato', 8 + 6 * onda + onda * onda),
    ...repetir('espantalho', Math.floor(onda / 2)),
    ...repetir('arqueiro', Math.max(0, onda - 1 - (onda === 2 ? 1 : 0))),
  ];
}

export function avancarChegada(mundo: Mundo): void {
  if (mundo.jogadores.every(({ vida }) => vida <= 0)) return;
  if (mundo.chegada.modo === 'ondas') avancarOndas(mundo);
  if (mundo.chegada.modo === 'constante') repor(mundo);
}

function avancarOndas(mundo: Mundo): void {
  const { chegada, inimigos, jogadores } = mundo;
  if (chegada.fila.length === 0) {
    // A espera só corre com a arena vazia: a próxima onda nunca atropela a atual
    if (inimigos.length > 0) return;
    chegada.espera -= DT;
    if (chegada.espera > 0) return;
    if (chegada.onda > 0) {
      for (const jogador of jogadores) {
        if (jogador.vida > 0) jogador.pocoes = Math.min(MAXIMO_DE_POCOES, jogador.pocoes + 1);
      }
    }
    chegada.onda++;
    chegada.fila = embaralhar(mundo, comporOnda(chegada.onda));
    chegada.intervalo = DURACAO_DA_CHEGADA / chegada.fila.length;
    chegada.espera = 0;
    mundo.eventos.push({ tipo: 'onda', numero: chegada.onda, quantos: chegada.fila.length });
  }

  chegada.espera -= DT;
  while (chegada.espera <= 0 && chegada.fila.length > 0) {
    if (inimigos.length >= LIMITE_DE_ATIVOS) {
      chegada.espera = 0;
      return;
    }
    chegar(mundo, chegada.fila.pop()!);
    chegada.espera += chegada.intervalo;
  }
  if (chegada.fila.length === 0) chegada.espera = DESCANSO_ENTRE_ONDAS;
}

function repor(mundo: Mundo): void {
  const { chegada } = mundo;
  chegada.espera -= DT;
  while (chegada.espera <= 0) {
    if (mundo.inimigos.length >= chegada.quantos) {
      chegada.espera = 0;
      return;
    }
    const sorte = sortear(mundo);
    chegar(mundo, sorte < 0.8 ? 'rato' : sorte < 0.88 ? 'espantalho' : 'arqueiro');
    chegada.espera += INTERVALO_CONSTANTE;
  }
}

function chegar(mundo: Mundo, tipo: TipoDeInimigo): void {
  if (mundo.chegada.grupo.restam <= 0) escolherLugar(mundo);
  const { grupo } = mundo.chegada;
  grupo.restam--;

  const { meiaLargura, meiaProfundidade } = mundo.arena;
  const naLateral = Math.abs(grupo.x) / meiaLargura > Math.abs(grupo.z) / meiaProfundidade;
  const desvio = (sortear(mundo) - 0.5) * LARGURA_DO_GRUPO;
  const x = Math.max(-meiaLargura, Math.min(meiaLargura, grupo.x + (naLateral ? 0 : desvio)));
  const z = Math.max(-meiaProfundidade, Math.min(meiaProfundidade, grupo.z + (naLateral ? desvio : 0)));
  surgir(mundo, tipo, x, z);
}

/** Um ponto da beirada longe de todos, para o próximo grupo sair do trigal. */
function escolherLugar(mundo: Mundo): void {
  const { arena, chegada, jogadores } = mundo;
  let x = 0;
  let z = 0;
  // O limite só importa em arenas pequenas demais para respeitar a distância
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const naLateral = sortear(mundo) < 0.5;
    const ponta = sortear(mundo) < 0.5 ? -1 : 1;
    const aoLongo = sortear(mundo) * 1.8 - 0.9;
    x = arena.meiaLargura * (naLateral ? ponta : aoLongo);
    z = arena.meiaProfundidade * (naLateral ? aoLongo : ponta);
    if (jogadores.every((j) => Math.hypot(x - j.x, z - j.z) >= DISTANCIA_MINIMA_DA_CHEGADA)) break;
  }
  chegada.grupo = { x, z, restam: TAMANHO_DO_GRUPO };
}

function embaralhar<T>(mundo: Mundo, lista: T[]): T[] {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(sortear(mundo) * (i + 1));
    [lista[i], lista[j]] = [lista[j]!, lista[i]!];
  }
  return lista;
}
