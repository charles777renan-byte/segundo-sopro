import type { Modo } from '@segundo-sopro/rede';

/**
 * Botões para escolher entre jogar as ondas e testar o desempenho. Responde a função que marca o
 * modo em que a partida está: o clique só pede, e o servidor pode recusar.
 */
export function criarModos(elemento: HTMLElement, aoEscolher: (modo: Modo) => void): (modo: number) => void {
  const botoes = [...elemento.querySelectorAll<HTMLButtonElement>('button')];
  for (const botao of botoes) {
    botao.addEventListener('click', () => {
      // Sem isto, a barra de espaço apertaria o botão de novo no meio da luta
      botao.blur();
      aoEscolher(Number(botao.value) as Modo);
    });
  }
  let marcado = 0;
  return (modo) => {
    if (modo === marcado) return;
    marcado = modo;
    for (const botao of botoes) botao.setAttribute('aria-pressed', String(Number(botao.value) === modo));
  };
}
