import type { Acao } from '../acoes.ts';
import type { Jogador } from '../jogador.ts';
import type { IdDePoder } from './fichas.ts';

/** Uma coisa que um poder deixou no mundo: um corvo, uma semente, uma onda do sino. */
export interface Ente {
  id: number;
  tipo: 'corvo' | 'semente' | 'sino' | 'onda' | 'racha' | 'poco' | 'lua' | 'fio' | 'vacuo';
  dono: number;
  x: number;
  z: number;
  xAnterior: number;
  zAnterior: number;
  velX: number;
  velZ: number;
  tempo: number;
  duracao: number;
  /** Quanto vale o dano dele: o da sombra é menor. */
  fator: number;
  /** O que cada um está fazendo. No corvo: 0 em volta, 1 descendo, 2 voltando. */
  fase: number;
  /** Segundos até a próxima vez do que ele faz. */
  espera: number;
  /** Quantas vezes já fez: batidas da lua, toques do sino. */
  vezes: number;
  raio: number;
  /** Id do inimigo que ele procura, ou zero. */
  alvo: number;
  /** De onde saiu, ou o lugar dele na roda. */
  deX: number;
  deZ: number;
  /** Inimigos que ele já tocou, ou que estão amarrados nele, com a vida que tinham. */
  quem: Map<number, number>;
}

/** De onde um poder sai: de quem joga, ou da sombra dele. */
export interface Origem {
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  miraX: number;
  miraZ: number;
  fator: number;
}

export interface Lembranca {
  passo: number;
  origem: Origem;
  velX: number;
  velZ: number;
  acao: Acao | undefined;
  /** O que foi feito naquele instante, para a sombra repetir. */
  feitos: { poder?: IdDePoder; nivel: number; basico: boolean }[];
}

/** O que cada jogador tem em andamento. */
export interface DoJogador {
  /** Os que ele escolheu, um por botão. */
  escolhidos: (IdDePoder | undefined)[];
  usos: Partial<Record<IdDePoder, { cargas: number; recarga: number }>>;
  presos: boolean[];
  /** O que está sendo segurado ou carregado, e há quanto tempo. */
  segurando: { poder: IdDePoder; botao: number; tempo: number; proximo: number } | undefined;
  inverno: boolean;
  /** Segundos que faltam como lobo. */
  lobo: number;
  bote: { tempo: number; dirX: number; dirZ: number; mordeu: boolean } | undefined;
  sombra: number;
  lembrancas: Lembranca[];
  /** A pose de um poder: as mãos se mexem, mas a ação não golpeia sozinha. */
  pose: Acao | undefined;
}

export type EventoDePoder =
  | { tipo: 'usou'; poder: IdDePoder; x: number; z: number; dirX: number; dirZ: number; nivel: number; daSombra: boolean }
  | { tipo: 'bicada' | 'plantou' | 'brotou' | 'tocou' | 'sumiu' | 'jorro' | 'batida' | 'pegou' | 'vacuo' | 'quebrou' | 'congelou' | 'rachou' | 'virouLobo' | 'virouGente' | 'mordida' | 'bote'; x: number; z: number; raio: number; dirX: number; dirZ: number }
  | { tipo: 'salto'; x: number; z: number; paraX: number; paraZ: number }
  | { tipo: 'feixe'; x: number; z: number; dirX: number; dirZ: number; comprimento: number; largura: number; nivel: number }
  | { tipo: 'naoDeu'; x: number; z: number; motivo: 'semAlvo' | 'semSopro' };

export interface Poderes {
  entes: Ente[];
  proximoId: number;
  de: Record<number, DoJogador>;
  /** Quanto frio cada inimigo juntou, e quanto falta do gelo de quem congelou. */
  frio: Map<number, { quanto: number; gelo: number; vida: number; folga: number; x: number; z: number }>;
  /** O que aconteceu no último passo, como em `mundo.eventos`. */
  eventos: EventoDePoder[];
}

export const criarPoderes = (): Poderes => ({ entes: [], proximoId: 1, de: {}, frio: new Map(), eventos: [] });

export function doJogador(poderes: Poderes, id: number): DoJogador {
  return (poderes.de[id] ??= {
    escolhidos: [], usos: {}, presos: [], segurando: undefined, inverno: false, lobo: 0, bote: undefined, sombra: 0, lembrancas: [], pose: undefined,
  });
}

/** Troca o poder de um botão. O mesmo poder não fica em dois: eles trocam de lugar. */
export function escolherPoder(poderes: Poderes, jogador: number, botao: number, poder: IdDePoder | undefined): void {
  const { escolhidos } = doJogador(poderes, jogador);
  const antes = poder ? escolhidos.indexOf(poder) : -1;
  if (antes >= 0) escolhidos[antes] = escolhidos[botao];
  escolhidos[botao] = poder;
}

export const origemDe = ({ x, z, olharX: dirX, olharZ: dirZ, miraX, miraZ }: Jogador, fator = 1): Origem => ({ x, z, dirX, dirZ, miraX, miraZ, fator });

export function criarEnte(poderes: Poderes, tipo: Ente['tipo'], dono: number, x: number, z: number, resto: Partial<Ente> = {}): Ente {
  const ente: Ente = {
    id: poderes.proximoId++, tipo, dono, x, z, xAnterior: x, zAnterior: z, velX: 0, velZ: 0, tempo: 0, duracao: 1, fator: 1, fase: 0, espera: 0,
    vezes: 0, raio: 0, alvo: 0, deX: x, deZ: z, quem: new Map(), ...resto,
  };
  poderes.entes.push(ente);
  return ente;
}
