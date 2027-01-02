import type { Escolha } from './cinto.ts';

// O jeito de cada poder, para a teia agir pelo tipo e não pelo nome: um ponto de Projétil serve à Lua, à
// Lança e à Flecha dividida. Poder novo diz aqui o que é, e já nasce servido.

export const GRUPOS = ['golpe', 'projetil', 'area', 'companhia', 'constante'] as const;
/**
 * golpe: acerta de perto, com o corpo. projetil: sai de você e vai. area: pega um pedaço do chão.
 * companhia: age sozinho depois de chamado. constante: fica ligado, preso no botão ou valendo por um tempo.
 */
export type Grupo = (typeof GRUPOS)[number];

const DE_CADA_UM: Readonly<Partial<Record<Escolha, readonly Grupo[]>>> = {
  corteQueAvanca: ['golpe'],
  danca: ['golpe'],
  flechaDividida: ['projetil'],
  temporal: ['area'],
  esfera: ['projetil', 'area'],
  chamas: ['area'],
  provocar: ['area'],
  muralha: ['constante'],
  instinto: ['constante'],
  barreira: ['constante'],

  corvos: ['companhia'],
  semente: ['companhia', 'area'],
  sino: ['companhia', 'area'],
  forno: ['constante', 'area'],
  aurora: ['projetil'],
  pele: ['golpe', 'constante'],
  poco: ['area'],
  lua: ['projetil'],
  fio: ['projetil'],
  inverno: ['constante', 'area'],
  sombra: ['companhia'],
  troca: ['golpe', 'area'],
};
/** Repetir só faz sentido no que sai de uma vez: virar lobo ou se proteger duas vezes não muda nada. */
const SAEM_DE_UMA_VEZ: ReadonlySet<Escolha> = new Set<Escolha>([
  'corteQueAvanca', 'danca', 'flechaDividida', 'temporal', 'esfera', 'chamas', 'corvos', 'semente', 'sino', 'forno', 'aurora', 'poco', 'lua', 'fio', 'troca',
]);
export const podeRepetir = (id: Escolha): boolean => SAEM_DE_UMA_VEZ.has(id);
const NENHUM: readonly Grupo[] = [];
/** Marcar e Recuperar não são de nenhum: não ferem e não duram. As botas também não. */
export const gruposDe = (id: Escolha): readonly Grupo[] => DE_CADA_UM[id] ?? NENHUM;
