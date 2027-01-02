import type { TipoDeArma } from '@segundo-sopro/sim';

// De onde vêm os pontos da teia: dos feitos no mundo, uma vez por personagem, e da Maestria das três armas.
// Tudo sai do que já está guardado: quem jogou antes da teia recebe na hora os pontos do que já fez.

/** O que o servidor sabe de alguém e que conta como feito. */
export interface Historia {
  farois: readonly string[];
  /** O maior nível de fenda já vencido. */
  fenda: number;
  /** As missões terminadas. */
  missoes: readonly string[];
  descobertas: readonly string[];
}

export interface Feito {
  id: string;
  nome: string;
  feito(historia: Historia): boolean;
}

/** Lugares sem marca no mapa: conta chegar perto. */
export const DESCOBERTAS: readonly { id: string; nome: string; mapa: string; x: number; z: number }[] = [
  { id: 'porta', nome: 'A porta trancada do Bosque', mapa: 'bosque', x: -126, z: -102 },
  { id: 'moinhoDeBento', nome: 'O primeiro moinho de Bento', mapa: 'moinhos', x: 36, z: 21 },
  { id: 'fazenda', nome: 'A fazenda que Bento deixou', mapa: 'trigais', x: -96, z: 57 },
];
export const ALCANCE_DA_DESCOBERTA = 7;

const farol = (id: string, nome: string): Feito => ({ id: `farol-${id}`, nome: `Acender o ${nome}`, feito: ({ farois }) => farois.includes(id) });
const missao = (id: string, nome: string): Feito => ({ id: `missao-${id}`, nome, feito: ({ missoes }) => missoes.includes(id) });
const fenda = (nivel: number): Feito => ({ id: `fenda-${nivel}`, nome: `Vencer a Fenda de Caça ${'I'.repeat(nivel)}`, feito: (h) => h.fenda >= nivel });

export const FEITOS: readonly Feito[] = [
  farol('halmere', 'Farol de Halmere'),
  farol('trigais', 'Farol da Estrada'),
  farol('moinhos', 'Farol do Vento'),
  farol('bosque', 'Farol da Divisa'),
  fenda(1),
  fenda(2),
  fenda(3),
  // O Carrasco espera no fim de toda Fenda de Caça
  { id: 'chefe-carrasco', nome: 'Fazer o Carrasco se render', feito: (h) => h.fenda >= 1 },
  missao('trigo', 'Ato 1: O trigo está bonito'),
  missao('assinar', 'Ato 1: Entrou, contou as saídas'),
  missao('carrasco', 'Ato 1: Quem foi o último'),
  missao('ferramenta', 'Ferramenta enterrada'),
  missao('receita', 'O moinho que gira'),
  missao('velas', 'Três velas'),
  ...DESCOBERTAS.map(({ id, nome }): Feito => ({ id: `descoberta-${id}`, nome: `Descobrir: ${nome}`, feito: (h) => h.descobertas.includes(id) })),
];

/** O bastante para dois ou três cantos da teia, e nunca para ela toda. */
export const MAXIMO_DE_PONTOS = 100;
export const PONTOS_POR_FEITO = 3;
/** Esta conta tem sempre todos os pontos, e refazer é grátis: serve para experimentar a teia. O servidor só atende este computador. */
export const CONTA_DE_TESTES = 'testes';
/** A cada tantos níveis de Maestria, em cada arma, mais um ponto. */
export const MAESTRIA_POR_PONTO = 4;

export function saldoDe(historia: Historia, maestrias: Readonly<Record<TipoDeArma, number>>): number {
  const feitos = FEITOS.filter(({ feito }) => feito(historia)).length * PONTOS_POR_FEITO;
  const daMaestria = Object.values(maestrias).reduce((soma, nivel) => soma + Math.floor(nivel / MAESTRIA_POR_PONTO), 0);
  return Math.min(MAXIMO_DE_PONTOS, feitos + daMaestria);
}
