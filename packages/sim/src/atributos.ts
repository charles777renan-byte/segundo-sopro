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

/** Um conjunto pronto para vestir. */
export interface Vestido {
  equipamento: Equipamento;
  atributos: Atributos;
}
/** Os das teclas 1, 2 e 3. */
export type Conjuntos = readonly [Vestido, Vestido, Vestido];

export function conjuntosIniciais(): Conjuntos {
  const [a, b, c] = CONJUNTOS;
  const vestido = (equipamento: Equipamento): Vestido => ({ equipamento: { ...equipamento }, atributos: atributosBase() });
  return [vestido(a), vestido(b), vestido(c)];
}
