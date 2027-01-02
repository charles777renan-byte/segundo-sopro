import type { Escolha, IdDeHabilidade } from '@segundo-sopro/sim';

// Onde cada poder se acha. Aprender é para sempre. O que vem de missão e de fenda é visto no que a pessoa
// já fez: quem jogou antes dos poderes recebe na hora os que já mereceu.

export type Origem =
  /** O corpo já sabe ao acordar. */
  | { tipo: 'comeco' }
  | { tipo: 'missao'; id: string }
  /** O Carrasco a deixa no fim de uma fenda deste nível, ou mais funda. */
  | { tipo: 'fenda'; nivel: 1 | 2 | 3 }
  /** Um inimigo de nome próprio a deixa, com alguma sorte. */
  | { tipo: 'elite' }
  /** Uma luz no chão: chegar perto, sem ninguém atrás, e aprender com a tecla G. */
  | { tipo: 'lugar'; mapa: 'trigais' | 'moinhos' | 'bosque'; x: number; z: number };

const comeco: Origem = { tipo: 'comeco' };
const missao = (id: string): Origem => ({ tipo: 'missao', id });
const fenda = (nivel: 1 | 2 | 3): Origem => ({ tipo: 'fenda', nivel });
const lugar = (mapa: 'trigais' | 'moinhos' | 'bosque', x: number, z: number): Origem => ({ tipo: 'lugar', mapa, x, z });

/** As habilidades que vieram das armas e das armaduras são lembranças do caçador que usava este corpo. */
type DeAchar = Exclude<Escolha, IdDeHabilidade> | Exclude<IdDeHabilidade, 'carga' | 'rolamento' | 'teleporte'>;
export const ONDE_SE_ACHA: Readonly<Record<DeAchar, Origem>> = {
  corteQueAvanca: comeco,
  flechaDividida: comeco,
  esfera: comeco,
  muralha: missao('acordar'),
  instinto: missao('acordar'),
  barreira: missao('acordar'),
  provocar: missao('coelho'),
  marcar: missao('coelho'),
  recuperar: missao('coelho'),
  danca: missao('trigo'),
  temporal: missao('trigo'),
  chamas: missao('trigo'),

  forno: missao('dentro'),
  fio: missao('receita'),
  lua: missao('velas'),
  aurora: missao('carrasco'),
  sino: fenda(1),
  poco: fenda(2),
  sombra: fenda(3),
  corvos: lugar('trigais', 128, -4.8),
  inverno: lugar('moinhos', 114, 93.6),
  pele: lugar('bosque', 78, -61.6),
  semente: lugar('bosque', 12, 84),
  troca: { tipo: 'elite' },
};
/** Todos os que se acham, na ordem da janela: primeiro as lembranças do caçador, depois os do mundo. */
export const PODERES_DE_ACHAR = Object.keys(ONDE_SE_ACHA) as DeAchar[];

export interface Luz {
  poder: Escolha;
  mapa: string;
  x: number;
  z: number;
}
/** Os que ficam em um lugar do mapa. */
export const LUZES: readonly Luz[] = PODERES_DE_ACHAR.flatMap((poder) => {
  const onde = ONDE_SE_ACHA[poder];
  return onde.tipo === 'lugar' ? [{ poder, mapa: onde.mapa, x: onde.x, z: onde.z }] : [];
});
/** O servidor aceita esta distância. O navegador oferece um pouco antes. */
export const ALCANCE_DA_LUZ = 3.2;

export const PODERES_DO_COMECO: readonly Escolha[] = PODERES_DE_ACHAR.filter((id) => ONDE_SE_ACHA[id].tipo === 'comeco');
export const PODERES_DOS_ELITES: readonly Escolha[] = PODERES_DE_ACHAR.filter((id) => ONDE_SE_ACHA[id].tipo === 'elite');
/** A chance a cada elite, e em qual ele vem com certeza. */
export const SORTE_DO_ELITE = { chance: 0.25, certeza: 4 } as const;

/** O que alguém já mereceu pelo que fez, tenha recebido ou não. */
export function poderesMerecidos({ missoes, fenda: vencida }: { missoes: readonly string[]; fenda: number }): Escolha[] {
  return PODERES_DE_ACHAR.filter((id) => {
    const onde = ONDE_SE_ACHA[id];
    return onde.tipo === 'comeco' || (onde.tipo === 'missao' && missoes.includes(onde.id)) || (onde.tipo === 'fenda' && vencida >= onde.nivel);
  });
}
