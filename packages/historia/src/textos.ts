import missoes from '../textos/missoes.json' with { type: 'json' };
import moradores from '../textos/moradores.json' with { type: 'json' };
import mundo from '../textos/mundo.json' with { type: 'json' };

export type Servico = 'farol' | 'oficina' | 'loja' | 'contratos';
export interface Morador {
  id: string;
  nome: string;
  papel: string;
  servico?: Servico;
  falas: string[];
  depois?: { missao: string; escolha?: string; falas: string[] }[];
}

export interface Opcao {
  id: string;
  texto: string;
}
interface DoPasso {
  texto: string;
  /** O que se lê quando ele acaba; nas conversas, a própria conversa. */
  falas?: string[];
}
export type Passo = DoPasso &
  (
    | { tipo: 'andar'; quantos: number }
    | { tipo: 'falar'; com: string; opcoes?: Opcao[]; respostas?: Record<string, string[]> }
    | { tipo: 'chegar'; alvo: string }
    | { tipo: 'limpar'; alvo: string }
    | { tipo: 'usar'; alvo?: string; alvos?: string[]; prazo?: number; emboscada?: { alvo: string; inimigos: Record<string, number> } }
    | { tipo: 'restaurar' | 'vestir' | 'elite'; quantos: number }
    | { tipo: 'fenda'; nivel: 1 | 2 | 3 }
  );

export interface Premio {
  prata?: number;
  pilhas?: Record<string, number>;
  /** Da arma em uso, com nome próprio, ou escolhida no último diálogo. */
  reliquia?: 'daArma' | 'famosaDaArma' | 'raraEscolhida';
  titulo?: string;
}
export interface Missao {
  id: string;
  nome: string;
  tipo: 'ato1' | 'regional' | 'contrato';
  depoisDe: string[];
  mapa: string;
  texto: string;
  passos: Passo[];
  premio: Premio;
}

export const MORADORES = moradores as readonly Morador[];
export const MISSOES = missoes as readonly Missao[];
export const ABERTURA: readonly string[] = mundo.abertura;
export const FRASES_DOS_SUSSURROS: readonly string[] = mundo.sussurros;
export const NOMES_DE_ELITE: readonly string[] = mundo.elites;
export const TEXTOS_DOS_CONTRATOS: Readonly<Record<'cacar' | 'recuperar' | 'investigar' | 'defender', readonly string[]>> = mundo.contratos;

/** "antigo: frase" é dita por outro. Responde quem fala e o que diz. */
export function separarFala(fala: string, quem: string): { quem: string; texto: string } {
  const achou = /^(voce|antigo|carrasco|sussurro): /.exec(fala);
  return achou ? { quem: achou[1]!, texto: fala.slice(achou[0].length) } : { quem, texto: fala };
}
