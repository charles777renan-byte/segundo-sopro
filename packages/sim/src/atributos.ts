import type { TipoDeArma } from './armas.ts';
import { CHANCE_DE_CRITICO, MULTIPLICADOR_DO_CRITICO, SOPRO_MAXIMO, VIDA_DO_JOGADOR } from './constantes.ts';
import { CONJUNTOS, type Equipamento } from './equipamento.ts';

/** O que a roupa muda em quem a veste. As regras só leem isto: quem faz a conta é o pacote de itens. */
export interface Atributos {
  /** Multiplicadores: 1 não muda nada. */
  dano: number;
  danoDeBrasa: number;
  area: number;
  recarga: number;
  duracao: number;
  curaRecebida: number;
  /** Só vale longe da luta. */
  velocidade: number;
  /** De 0 a 1. */
  chanceDeCritico: number;
  /** Por quanto o crítico multiplica. */
  danoCritico: number;
  /** Parte do dano que não chega, de 0 a 1. */
  resistencia: number;
  vidaMaxima: number;
  soproMaximo: number;
  soproPorMorte: number;
}

/** Os números de quem veste só peças comuns do primeiro Grau. */
export function atributosBase(): Atributos {
  return {
    dano: 1,
    danoDeBrasa: 1,
    area: 1,
    recarga: 1,
    duracao: 1,
    curaRecebida: 1,
    velocidade: 1,
    chanceDeCritico: CHANCE_DE_CRITICO,
    danoCritico: MULTIPLICADOR_DO_CRITICO,
    resistencia: 0,
    vidaMaxima: VIDA_DO_JOGADOR,
    soproMaximo: SOPRO_MAXIMO,
    soproPorMorte: 0,
  };
}

/** O corpo vestido, com uma arma na mão. */
export interface Vestido {
  equipamento: Equipamento;
  atributos: Atributos;
}
/** Qual das duas armas está em uso. */
export type Mao = 1 | 2;
export const outraMao = (mao: Mao): Mao => (mao === 1 ? 2 : 1);
/** A mesma armadura com a arma de cada mão. A segunda é a reserva, e pode não haver. */
export type Maos = readonly [Vestido, Vestido?];

/** A roupa de teste que usa esta arma. */
export function vestidoCom(arma: TipoDeArma): Vestido {
  return { equipamento: { ...(CONJUNTOS.find((roupa) => roupa.arma === arma) ?? CONJUNTOS[0]), arma }, atributos: atributosBase() };
}
export const maosCom = (naMao: TipoDeArma = 'espada', reserva?: TipoDeArma): Maos => (reserva ? [vestidoCom(naMao), vestidoCom(reserva)] : [vestidoCom(naMao)]);
