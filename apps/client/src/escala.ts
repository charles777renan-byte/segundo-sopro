/** Altura da vista em pixels de arte. Como a escala é sempre inteira, o valor real fica perto disto. */
const ALTURA_DESEJADA = 540;

/** Quantos pixels da tela vale um pixel de arte. Só números inteiros, para a arte nunca sair torta. */
export function escolherEscala(alturaDaTela: number, desejada = ALTURA_DESEJADA): number {
  return Math.max(1, Math.round(alturaDaTela / desejada));
}
