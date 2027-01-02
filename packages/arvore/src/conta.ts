import { ENTALHES, HABILIDADES, type Build, type IdDeEntalhe, type IdDeHabilidade, type TipoDeArma } from '@segundo-sopro/sim';
import { buildDe, devolvidos, PARTES, type Escolhas, type Parte, type Saldo } from './escolhas.ts';
import type { Gravados } from './entalhes.ts';
import { PONTO, PONTOS } from './pontos.ts';

// O que alguém guarda da árvore, o que pode pedir e quanto custa. Quem decide e grava é o servidor.

export const PLANTAS = [0, 1, 2] as const;
export type NumeroDaPlanta = (typeof PLANTAS)[number];

/** Uma build salva. Os galhos ficam fora: há um por arma, e ele é sempre o mesmo. */
export interface Planta {
  tronco: readonly string[];
  entalhes: Gravados;
}
export const plantaVazia = (): Planta => ({ tronco: [], entalhes: {} });

/** O que o servidor conta da árvore de alguém. */
export interface ArvoreDaConta {
  planta: NumeroDaPlanta;
  plantas: readonly [Planta, Planta, Planta];
  galhos: Readonly<Record<TipoDeArma, readonly string[]>>;
  /** Os entalhes já gravados: são da pessoa para sempre. */
  meus: readonly IdDeEntalhe[];
  saldo: Saldo;
  /** Os feitos que já renderam um ponto do tronco. */
  feitos: readonly string[];
  /** Devolver pontos ainda não custa nada. */
  gratis: boolean;
}

export const escolhasDa = ({ planta, plantas, galhos }: Pick<ArvoreDaConta, 'planta' | 'plantas' | 'galhos'>): Escolhas => ({
  tronco: plantas[planta].tronco, ...galhos,
});
export const buildDaConta = (arvore: Pick<ArvoreDaConta, 'planta' | 'plantas' | 'galhos'>): Build =>
  buildDe(escolhasDa(arvore), arvore.plantas[arvore.planta].entalhes);

export type PedidoDaArvore =
  /** O rascunho da tela, inteiro: o servidor compara com o que havia e cobra o que foi devolvido. */
  | { tipo: 'plantar'; escolhas: Escolhas }
  | { tipo: 'trocarPlanta'; planta: NumeroDaPlanta }
  | { tipo: 'entalhar'; habilidade: IdDeHabilidade; entalhes: readonly IdDeEntalhe[] }
  | { tipo: 'restaurarEntalhe' | 'gravarEntalhe' | 'moerEntalhe'; entalhe: IdDeEntalhe };

const ehEntalhe = (valor: unknown): valor is IdDeEntalhe => ENTALHES.includes(valor as IdDeEntalhe);

/** Lê um pedido sem confiar em nada. O que não faz sentido vira `undefined`. */
export function lerPedidoDaArvore(valor: unknown): PedidoDaArvore | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;
  const { tipo, escolhas, planta, habilidade, entalhes, entalhe } = valor as Record<string, unknown>;
  switch (tipo) {
    case 'plantar': {
      if (typeof escolhas !== 'object' || escolhas === null) return undefined;
      const lidas = {} as Record<Parte, string[]>;
      for (const parte of PARTES) {
        const lista = (escolhas as Record<string, unknown>)[parte];
        if (!Array.isArray(lista) || lista.length > PONTOS.length || !lista.every((id) => typeof id === 'string' && PONTO.has(id))) return undefined;
        lidas[parte] = [...lista] as string[];
      }
      return { tipo, escolhas: lidas };
    }
    case 'trocarPlanta':
      return PLANTAS.includes(planta as NumeroDaPlanta) ? { tipo, planta: planta as NumeroDaPlanta } : undefined;
    case 'entalhar':
      if (typeof habilidade !== 'string' || !Object.hasOwn(HABILIDADES, habilidade)) return undefined;
      if (!Array.isArray(entalhes) || entalhes.length > 3 || !entalhes.every(ehEntalhe)) return undefined;
      return { tipo, habilidade: habilidade as IdDeHabilidade, entalhes: [...entalhes] };
    case 'restaurarEntalhe':
    case 'gravarEntalhe':
    case 'moerEntalhe':
      return ehEntalhe(entalhe) ? { tipo, entalhe } : undefined;
    default:
      return undefined;
  }
}

// --- Refazer ------------------------------------------------------------------------------------------

/** Segundos de jogo em que devolver pontos é grátis, e dias grátis depois que a árvore muda. */
export const TEMPO_GRATIS = 10 * 3600;
export const DIAS_GRATIS_DEPOIS_DE_MUDAR = 14;
/** Uma árvore inteira custa uns vinte minutos de caça. */
export const PRATA_POR_PONTO = 40;

export const custoDeRefazer = (antes: Escolhas, depois: Escolhas, gratis: boolean): number => (gratis ? 0 : devolvidos(antes, depois) * PRATA_POR_PONTO);

// --- Do monstro à habilidade ----------------------------------------------------------------------------

/** Como cada um fica guardado, junto dos materiais. */
export const partidoDe = (id: IdDeEntalhe): string => `partido-${id}`;
export const inteiroDe = (id: IdDeEntalhe): string => `entalhe-${id}`;
export const PO_DE_ENTALHE = 'poDeEntalhe';
/** O que um entalhe repetido rende: dá para restaurar outro. */
export const PO_DO_MOIDO = 2;

const RESTAURAR = { prata: 60, ecos: 4, po: 2 };
/** Cada pó poupa dois Ecos fracos. Sem nenhum, ainda dá: o primeiro entalhe não pode depender de outro. */
export function custoDoEntalhe(po: number): { prata: number; materiais: Record<string, number> } {
  const usado = Math.min(RESTAURAR.po, po);
  const ecos = RESTAURAR.ecos - usado * (RESTAURAR.ecos / RESTAURAR.po);
  return { prata: RESTAURAR.prata, materiais: { ...(ecos > 0 && { ecoFraco: ecos }), ...(usado > 0 && { [PO_DE_ENTALHE]: usado }) } };
}

const CHANCE = { porPonto: 0.0015, doUltimo: 0.15 };
/** Só cai de quem já pegou um Fruto: o novato aprende uma coisa por vez. Os que a pessoa não tem saem mais. */
export function rolarEntalhe(
  sorte: () => number, { pontos, ultimo, meus }: { pontos: number; ultimo: boolean; meus: readonly IdDeEntalhe[] },
): IdDeEntalhe | undefined {
  if (sorte() >= (ultimo ? CHANCE.doUltimo : pontos * CHANCE.porPonto)) return undefined;
  const um = () => ENTALHES[Math.floor(sorte() * ENTALHES.length)]!;
  const primeiro = um();
  return meus.includes(primeiro) ? um() : primeiro;
}
export const temFruto = (escolhas: Escolhas): boolean => PARTES.some((parte) => escolhas[parte].some((id) => PONTO.get(id)!.tipo !== 'broto'));
