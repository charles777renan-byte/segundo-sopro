import {
  avancar as avancarTodos,
  criarMundo as criarMundoVazio,
  entrar,
  PASSOS_POR_SEGUNDO,
  type Arena,
  type Comandos,
  type Evento,
  type Jogador,
  type Mundo,
} from '../src/index.ts';

export const CAMPO_ABERTO: Arena = { meiaLargura: 20, meiaProfundidade: 20, obstaculos: [] };

/** Parado e olhando para +z. */
export const PARADO: Comandos = {
  moverX: 0,
  moverZ: 0,
  miraX: 0,
  miraZ: 1000,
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

/** Um mundo com um jogador só, sempre à mão. */
export interface Partida extends Mundo {
  jogador: Jogador;
}

export function criarPartida(arena?: Arena, semente?: number): Partida {
  const mundo = criarMundoVazio(arena, semente);
  return Object.assign(mundo, { jogador: entrar(mundo) });
}

export function avancar(partida: Partida, comandos: Comandos): void {
  avancarTodos(partida, { [partida.jogador.id]: comandos });
}

/** Repete os mesmos comandos por um tempo e devolve tudo o que aconteceu. */
export function passar(partida: Partida, segundos: number, comandos: Partial<Comandos> = {}): Evento[] {
  const eventos: Evento[] = [];
  const passos = Math.round(segundos * PASSOS_POR_SEGUNDO);
  for (let i = 0; i < passos; i++) {
    avancar(partida, { ...PARADO, ...comandos });
    eventos.push(...partida.eventos);
  }
  return eventos;
}

/** Um aperto na tecla de trocar de arma, e o tempo de a troca acontecer. */
export function trocarDeArma(partida: Partida, segundos = 0.1): Evento[] {
  avancar(partida, { ...PARADO, trocar: true });
  return [...partida.eventos, ...passar(partida, segundos)];
}

export function contar(eventos: Evento[], tipo: Evento['tipo']): number {
  return eventos.filter((e) => e.tipo === tipo).length;
}
