import type { FichaDeSala, TipoDeInimigo } from '@segundo-sopro/sim';

/** Na mesma ordem em que o número fica guardado no mapa pronto. Os nomes são os da folha `terrenos`. */
export const TERRENOS = [
  'grama', 'terra', 'palha', 'trigal', 'calcada', 'praca', 'mata', 'lama', 'agua', 'pedra', 'tabua', 'salao', 'salaoFundo', 'vazio',
] as const;
export type Terreno = (typeof TERRENOS)[number];

/** Metros desenhados para fora do mapa: é o que a câmera alcança de quem está na beirada. */
export const BEIRADA = 18;

export const IDS_DE_MAPA = ['halmere', 'trigais', 'moinhos', 'bosque'] as const;
export type IdDeMapa = (typeof IDS_DE_MAPA)[number];
/** Os que ainda não existem têm só o nome, para a barricada dizer aonde o caminho vai. */
export type Destino = IdDeMapa | 'ribeira' | 'pedreira' | 'vila' | 'forcas';
export type TipoDeColeta = 'cobre' | 'ferro' | 'linho' | 'ervas' | 'la';

type Ponto = readonly [x: number, z: number];

/** O desenho de um mapa, feito à mão. Metros a partir do canto de cima: x para a direita, z para baixo. */
export interface Planta {
  id: IdDeMapa;
  nome: string;
  ideia: string;
  largura: number;
  fundo: number;
  semente: number;
  nivel: number;
  /** Cidade: ninguém luta aqui. */
  seguro?: boolean;
  chao: Terreno;
  /** Manchas de outro terreno, espalhadas por sorteio. A parte vai de 0 a 1. */
  manchas?: { terreno: Terreno; tamanho: number; parte: number }[];
  /** O que fecha a passagem fora dos caminhos. A parte diz quanto do mapa ele toma. */
  mato?: { tipo: 'trigal' | 'mata'; tamanho: number; parte: number; arvores?: string[] };
  /** Objetos soltos pelo campo aberto: metros quadrados para cada um. */
  solto?: { objetos: string[]; cada: number }[];
  caminhos: { largura: number; terreno: Terreno; pontos: Ponto[]; cerca?: boolean }[];
  clareiras?: { x: number; z: number; raio: number; terreno: Terreno }[];
  rios?: { largura: number; pontos: Ponto[]; pontes: { x: number; z: number; largura: number; fundo: number }[] }[];
  objetos: { tipo: string; x: number; z: number; quadro?: number }[];
  /** Uma fileira de pedaços de 1 metro: muralha, cerca ou muro baixo. Só na horizontal ou na vertical. */
  muros?: { tipo: 'muralha' | 'cerca' | 'muro'; de: Ponto; ate: Ponto }[];
  /** Casas ao longo dos caminhos de calçada, e o que se vê na porta delas. */
  casario?: { casas: string[]; enfeites: string[] };
  cenas?: { nomes: string[]; distancia: number };
  portais: { para: Destino; x: number; z: number; eixo: 'x' | 'z'; fechado?: boolean }[];
  pontos: PontoDaPlanta[];
  acampamentos: {
    id: string;
    nome: string;
    x: number;
    z: number;
    raio: number;
    cena?: string;
    inimigos: Partial<Record<TipoDeInimigo, number>>;
    elites?: number;
    tipoDoElite?: TipoDeInimigo;
  }[];
  coletas: Partial<Record<TipoDeColeta, number>>;
  moradores: { id: string; x: number; z: number }[];
}
/** Um lugar com nome. O Farol acende e guarda quem volta; o que tem `uso` responde à tecla G. */
export interface PontoDaPlanta {
  id: string;
  nome: string;
  x: number;
  z: number;
  tipo: 'farol' | 'fenda' | 'lugar' | 'uso';
  /** Metros livres em volta. */
  raio?: number;
}

export type Objeto = readonly [tipo: number, quadro: number, x: number, z: number];

/** O mapa que o servidor e o navegador leem. Metros a partir do centro. */
export interface MapaPronto {
  id: IdDeMapa | 'fenda';
  nome: string;
  nivel: number;
  seguro: boolean;
  largura: number;
  fundo: number;
  /** O terreno de cada metro, em corridas: uma letra e quantas vezes. */
  chao: string;
  /** Terreno que continua para fora do mapa. */
  fora: Terreno;
  tipos: string[];
  objetos: Objeto[];
  /** Tipo, centro e metades do tamanho. */
  obstaculos: [tipo: string, x: number, z: number, meiaLargura: number, meiaProfundidade: number][];
  portais: { para: Destino; x: number; z: number; eixo: 'x' | 'z'; fechado: boolean; chegadaX: number; chegadaZ: number }[];
  pontos: { id: string; nome: string; x: number; z: number; tipo: PontoDaPlanta['tipo'] }[];
  acampamentos: { id: string; nome: string; x: number; z: number; raio: number; inimigos: Partial<Record<TipoDeInimigo, number>>; elites: number; tipoDoElite?: TipoDeInimigo }[];
  coletas: { tipo: TipoDeColeta; x: number; z: number }[];
  moradores: { id: string; x: number; z: number }[];
  /** Só nas fendas. */
  salas?: FichaDeSala[];
  forca?: { vida: number; dano: number };
}
