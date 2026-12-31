import { CONJUNTOS, type Equipamento } from '@segundo-sopro/sim';

/** Ferramenta da arena: mostra qual dos conjuntos prontos está vestido. */
export function criarConjuntos(lista: HTMLElement): (equipamento: Equipamento) => void {
  const itens = [...lista.children];
  let vestido: Equipamento | undefined;
  return (equipamento) => {
    if (equipamento === vestido) return;
    vestido = equipamento;
    itens.forEach((item, i) => item.toggleAttribute('data-vestido', CONJUNTOS[i]!.arma === equipamento.arma));
  };
}
