import type { Acao } from '../acoes.ts';
import type { Forca } from '../ficha.ts';
import type { Jogador } from '../jogador.ts';
import type { Mundo } from '../mundo.ts';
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
  /** Quanto a área dele vale, comparada à comum. */
  area: number;
  /** Com que força ele saiu: trocar de arma não muda o que já está no mundo. */
  forca: Forca;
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

/** Um instante que a sombra ainda vai viver. */
export interface Lembranca {
  passo: number;
  origem: Origem;
  velX: number;
  velZ: number;
  acao: Acao | undefined;
  /** O que foi feito naquele instante, para a sombra repetir. */
  feitos: { poder?: IdDePoder; nivel: number; basico: boolean }[];
}

/** Onde está a sombra de alguém agora, e o que ela faz. Só para o desenho. */
export interface Atrasada extends Pick<Origem, 'x' | 'z' | 'dirX' | 'dirZ'> {
  velX: number;
  velZ: number;
  acao: Acao | undefined;
  /** Há quanto tempo ela sopra a Boca de Forno, ou -1. */
  forno: number;
}

/** O que os poderes de um jogador têm em andamento. */
export interface PoderesDoJogador {
  /** Só os que já foram usados. Sem nada aqui, está pronto. */
  usos: Partial<Record<IdDePoder, { cargas: number; recarga: number }>>;
  /** Os botões que estavam apertados no passo anterior, um bit para cada um. */
  presos: number;
  /** O que está sendo segurado ou carregado, e há quanto tempo. */
  segurando: { poder: IdDePoder; botao: number; tempo: number; proximo: number } | undefined;
  inverno: boolean;
  /** Segundos que faltam como lobo. */
  lobo: number;
  bote: { tempo: number; dirX: number; dirZ: number; mordeu: boolean } | undefined;
  sombra: number;
  atrasada: Atrasada | undefined;
  /** Só o servidor guarda: por onde se passou e o que se fez. */
  lembrancas: Lembranca[];
  /** O que foi feito neste passo. */
  feitos: Lembranca['feitos'];
}

export const semPoderes = (): PoderesDoJogador => ({
  usos: {}, presos: 0, segurando: undefined, inverno: false, lobo: 0, bote: undefined, sombra: 0, atrasada: undefined, lembrancas: [], feitos: [],
});

/** Quem caiu larga tudo. As recargas continuam. */
export function largarPoderes({ poderes }: Pick<Jogador, 'poderes'>): void {
  Object.assign(poderes, { ...semPoderes(), usos: poderes.usos, presos: poderes.presos });
}

export type EventoDePoder =
  | { tipo: 'usou'; poder: IdDePoder; x: number; z: number; dirX: number; dirZ: number; nivel: number; daSombra: boolean }
  | { tipo: 'bicada' | 'plantou' | 'brotou' | 'tocou' | 'sumiu' | 'jorro' | 'batida' | 'pegou' | 'vacuo' | 'quebrou' | 'congelou' | 'rachou' | 'virouLobo' | 'virouGente' | 'mordida' | 'bote'; x: number; z: number; raio: number; dirX: number; dirZ: number }
  | { tipo: 'salto'; x: number; z: number; paraX: number; paraZ: number }
  | { tipo: 'feixe'; x: number; z: number; dirX: number; dirZ: number; comprimento: number; largura: number; nivel: number }
  /** Faltou alguém perto da mira. */
  | { tipo: 'naoDeu'; x: number; z: number };

/** O que os poderes de todos deixaram em um mundo. */
export interface Poderes {
  entes: Ente[];
  proximoId: number;
  /** Os que a teia mandou sair outra vez. Só o servidor guarda. */
  repetidos: { resta: number; dono: number; poder: IdDePoder; nivel: number; origem: Origem }[];
  /** Quanto frio cada inimigo juntou, e quanto falta do gelo de quem congelou. */
  frio: Map<number, { quanto: number; gelo: number; vida: number; folga: number; x: number; z: number; dono: number }>;
}

export const criarPoderes = (): Poderes => ({ entes: [], proximoId: 1, repetidos: [], frio: new Map() });

export const origemDe = ({ x, z, olharX: dirX, olharZ: dirZ, miraX, miraZ }: Jogador, fator = 1): Origem => ({ x, z, dirX, dirZ, miraX, miraZ, fator });

export function criarEnte({ poderes }: Mundo, tipo: Ente['tipo'], dono: number, x: number, z: number, resto: Partial<Ente> & Pick<Ente, 'forca'>): Ente {
  const ente: Ente = {
    id: poderes.proximoId++, tipo, dono, x, z, xAnterior: x, zAnterior: z, velX: 0, velZ: 0, tempo: 0, duracao: 1, fator: 1, area: 1, fase: 0, espera: 0,
    vezes: 0, raio: 0, alvo: 0, deX: x, deZ: z, quem: new Map(), ...resto,
  };
  poderes.entes.push(ente);
  return ente;
}
