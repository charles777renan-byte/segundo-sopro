import type { Conjuntos, Jogador } from '@segundo-sopro/sim';
import { nomeDaArma } from './bolsa/textos.ts';
import { escrever } from './interface/pecas.ts';

export interface MarcaDosConjuntos {
  /** Os nomes seguem a arma de cada um. */
  nomear(conjuntos: Conjuntos): void;
  marcar(conjunto: Jogador['conjunto']): void;
}

/** Mostra os três conjuntos guardados e qual está vestido. */
export function criarConjuntos(lista: HTMLElement): MarcaDosConjuntos {
  const itens = [...lista.children];
  let vestido = 0;
  return {
    nomear(conjuntos) {
      conjuntos.forEach(({ equipamento }, i) => escrever(itens[i]!.querySelector('span')!, nomeDaArma(equipamento)));
    },
    marcar(conjunto) {
      if (conjunto === vestido) return;
      vestido = conjunto;
      itens.forEach((item, i) => item.toggleAttribute('data-vestido', i + 1 === conjunto));
    },
  };
}
