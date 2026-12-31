import type { Jogador } from '@segundo-sopro/sim';

/** Mostra qual dos três conjuntos guardados está vestido. */
export function criarConjuntos(lista: HTMLElement): (conjunto: Jogador['conjunto']) => void {
  const itens = [...lista.children];
  let vestido = 0;
  return (conjunto) => {
    if (conjunto === vestido) return;
    vestido = conjunto;
    itens.forEach((item, i) => item.toggleAttribute('data-vestido', i + 1 === conjunto));
  };
}
