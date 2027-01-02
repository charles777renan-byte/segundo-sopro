import { ATRIBUTOS, BASES, GRAUS, pecasDaMao, podeVestir, type Conta, type Item } from '@segundo-sopro/itens';
import type { Mao } from '@segundo-sopro/sim';
import { comparar } from '../bolsa/textos.ts';

// O que as janelas mostram. Só contas: nada daqui mexe na página.

const ACESSORIOS: readonly string[] = ['capa', 'amuleto', 'anel'];

/** A seta verde: mais números sobem do que descem. Só compara peças que não mudam o jeito de lutar. */
export function valeMais(conta: Conta, mao: Mao, item: Item): boolean {
  // Uma arma pode servir no lugar de qualquer uma das duas
  return (BASES[item.base]!.lugar === 'arma' ? ([1, 2] as const) : [mao]).some((uma) => valeMaisNaMao(conta, uma, item));
}
function valeMaisNaMao(conta: Conta, mao: Mao, item: Item): boolean {
  if (item.quebrada || !podeVestir(item, conta.maestrias)) return false;
  const { lugar, familia } = BASES[item.base]!;
  const atual = pecasDaMao(conta, mao)[lugar];
  if (!atual && lugar === 'arma') return false;
  if (atual?.id === item.id) return false;
  if (atual && !ACESSORIOS.includes(lugar) && BASES[atual.base]!.familia !== familia) return false;
  const mudancas = comparar(conta, mao, item);
  const boas = mudancas.filter(({ melhor }) => melhor).length;
  return boas > mudancas.length - boas;
}

/** O quanto um atributo saiu bom, de 0 a 1, e entre que valores ele podia cair. */
export function sorteDoAtributo(item: Item, { id, valor }: Item['atributos'][number]): { parte: number; de: number; ate: number } {
  const { minimo, maximo } = ATRIBUTOS.find((a) => a.id === id)!;
  const { faixa } = GRAUS[BASES[item.base]!.grau];
  const [de, ate] = [Math.max(0.1, Math.round(minimo * faixa * 10) / 10), Math.round(maximo * faixa * 10) / 10];
  return { parte: Math.min(1, Math.max(0, (valor - de) / (ate - de || 1))), de, ate };
}

/** O lugar em poucas palavras, para caber embaixo do desenho. O cartão tem a frase inteira. */
export function pistaCurta(onde: string): string {
  const curta = onde.replace(/^O Antigo lembra del[ea] /, '').replace(/^No fundo de uma /, '').split(/[:,.]/)[0]!;
  return curta[0]!.toUpperCase() + curta.slice(1);
}

export interface Ganho {
  prata: number;
  pilhas: Record<string, number>;
  itens: Item[];
}
/** O que entrou entre uma conta e a seguinte. Vazio quando só se gastou. */
export function ganhosEntre(antes: Conta, agora: Conta): Ganho | undefined {
  const pilhas = Object.fromEntries(Object.entries(agora.pilhas).map(([id, q]) => [id, q - (antes.pilhas[id] ?? 0)] as const).filter(([, q]) => q > 0));
  const conhecidos = new Set(antes.itens.map(({ id }) => id));
  const itens = agora.itens.filter(({ id }) => !conhecidos.has(id));
  const prata = Math.max(0, agora.prata - antes.prata);
  return prata > 0 || itens.length > 0 || Object.keys(pilhas).length > 0 ? { prata, pilhas, itens } : undefined;
}

/** "70 s" ou "21 min": o bastante para saber se acaba já. */
export const tempoEscrito = (segundos: number): string => (segundos >= 90 ? `${Math.round(segundos / 60)} min` : `${Math.ceil(segundos)} s`);
