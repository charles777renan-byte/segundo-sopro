import type { TipoDeArma } from '../armas.ts';

// Os poderes que se acham pelo mundo e se escolhem. Cada um é uma ficha: o que ela diz em números fica
// aqui, e o que ele faz fica em uma mecânica. Um poder novo que junta mecânicas prontas é só uma ficha nova.

export type Corrente = 'brasa' | 'mare' | 'vendaval' | 'raiz' | 'veu' | 'alvor';
/** O que o poder é. É por aqui que a teia e os entalhes vão agir, e não pelo nome dele. */
export type TipoDePoder =
  | 'invocacao' | 'armadilha' | 'totem' | 'canalizado' | 'carregado' | 'forma' | 'puxao' | 'ricochete'
  | 'corrente' | 'aura' | 'eco' | 'troca' | 'area' | 'projetil' | 'movimento' | 'controle';
/**
 * toque: sai na hora. segurar: dura enquanto o botão estiver preso. carregar: sai ao soltar, mais forte quanto
 * mais se espera. ligar: um aperto liga, outro desliga.
 */
export type Jeito = 'toque' | 'segurar' | 'carregar' | 'ligar';

export interface FichaDePoder {
  nome: string;
  corrente: Corrente;
  tipos: readonly TipoDePoder[];
  jeito: Jeito;
  /** As armas que combinam com ele. Sem lista, todas. */
  armas?: readonly TipoDeArma[];
  /** Os de recarga longa: só cabem no botão grande. */
  grande?: boolean;
  custo: number;
  /** Sopro por segundo, enquanto está ligado ou segurado. */
  porSegundo: number;
  recarga: number;
  cargas: number;
}

const ficha = (nome: string, corrente: Corrente, tipos: readonly TipoDePoder[], jeito: Jeito, custo: number, recarga: number, resto: Partial<FichaDePoder> = {}): FichaDePoder =>
  ({ nome, corrente, tipos, jeito, custo, recarga, porSegundo: 0, cargas: 1, ...resto });

const DE_LONGE: readonly TipoDeArma[] = ['arco', 'cajado'];
const DE_UMA_MAO: readonly TipoDeArma[] = ['espada', 'cajado'];

export const PODERES = {
  corvos: ficha('Bando de Corvos', 'veu', ['invocacao'], 'toque', 30, 9, { grande: true }),
  semente: ficha('Semente Faminta', 'raiz', ['armadilha', 'area', 'controle'], 'toque', 12, 3, { cargas: 4, armas: DE_LONGE }),
  sino: ficha('Sino de Vigília', 'alvor', ['totem', 'area', 'controle'], 'toque', 28, 12, { grande: true }),
  forno: ficha('Boca de Forno', 'brasa', ['canalizado', 'area'], 'segurar', 4, 0.5, { porSegundo: 14, armas: DE_UMA_MAO }),
  aurora: ficha('Lança da Aurora', 'alvor', ['carregado', 'projetil'], 'carregar', 20, 2.5, { armas: DE_LONGE }),
  pele: ficha('Pele de Lobo', 'raiz', ['forma', 'movimento'], 'toque', 35, 14, { grande: true }),
  poco: ficha('Poço da Maré', 'mare', ['puxao', 'area', 'controle'], 'toque', 30, 8, { armas: DE_LONGE }),
  lua: ficha('Lua Errante', 'veu', ['ricochete', 'projetil'], 'toque', 22, 7),
  fio: ficha('Fio da Tormenta', 'vendaval', ['corrente'], 'toque', 24, 5, { armas: DE_LONGE }),
  inverno: ficha('Inverno em Volta', 'mare', ['aura', 'controle'], 'ligar', 6, 1, { porSegundo: 5 }),
  sombra: ficha('Sombra Atrasada', 'veu', ['eco'], 'toque', 30, 14, { grande: true }),
  troca: ficha('Troca de Lugar', 'vendaval', ['troca', 'area', 'movimento'], 'toque', 18, 4),
} as const satisfies Record<string, FichaDePoder>;

export type IdDePoder = keyof typeof PODERES;
export const PODERES_EM_ORDEM = Object.keys(PODERES) as IdDePoder[];
export const fichaDoPoder = (id: IdDePoder): FichaDePoder => PODERES[id];

/** Os números de cada mecânica, em metros e segundos. */
export const DOS_PODERES = {
  corvos: { quantos: 6, duracao: 15, roda: 1.9, visao: 8, velocidade: 15, dano: 14, espera: 0.5 },
  semente: { alcance: 11, voo: 0.45, arma: 0.35, gatilho: 1.1, raio: 2.5, dano: 26, preso: 1.8, vizinha: 3.6, duracao: 30 },
  sino: { alcance: 6, duracao: 13, intervalo: 1.9, raio: 6.5, onda: 13, dano: 12, empurrao: 9, tonto: 0.55, cura: 4, entreToques: 0.35 },
  forno: { alcance: 3.2, cresce: 3.6, tempoDeCrescer: 1.1, abertura: 0.95, intervalo: 0.12, dano: 5, passo: 0.45 },
  aurora: { niveis: [0, 0.55, 1.25], dano: [26, 55, 110], largura: [0.45, 0.7, 1.15], alcance: [11, 14, 18], racha: 0.55, danoDaRacha: 45, passo: 0.4 },
  pele: { duracao: 11, velocidade: 0.45, bote: 0.26, velocidadeDoBote: 17, recuperar: 0.14, dano: 24, raio: 1.7, porMorte: 0.6, maximo: 16, uivo: 5.5, danoDoUivo: 18 },
  poco: { alcance: 11, raio: 4.6, duracao: 2.5, forca: 5.2, giro: 3.4, dano: 3, intervalo: 0.25, jorro: 22, porPreso: 5, raioDoJorro: 3.4, empurrao: 15 },
  lua: { velocidade: 10, batidas: 14, porBatida: 0.05, dano: 15, danoPorBatida: 0.08, raio: 0.75, busca: 7, salto: 1.8, folego: 0.13, duracao: 7, devolve: 4 },
  fio: { mira: 3.5, alcance: 13, salto: 5.5, alvos: 9, entre: 0.06, dano: 16, porSalto: 0.1, preso: 3.5, partilha: 0.4 },
  inverno: { raio: 4.4, congela: 1.5, gelo: 2.4, folga: 1.5, dano: 30, estilhaco: 2.3 },
  sombra: { duracao: 11, atraso: 1.1, fator: 0.6 },
  troca: { mira: 2.6, alcance: 12, espera: 0.5, raio: 3, dano: 34, tonto: 0.9 },
} as const;
