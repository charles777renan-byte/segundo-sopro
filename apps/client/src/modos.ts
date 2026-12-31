import type { Modo } from '@segundo-sopro/rede';

/** Botões para escolher entre jogar as ondas e testar o desempenho. */
export function criarModos(elemento: HTMLElement, aoEscolher: (modo: Modo) => void): void {
  const botoes = [...elemento.querySelectorAll<HTMLButtonElement>('button')];
  for (const botao of botoes) {
    botao.addEventListener('click', () => {
      for (const outro of botoes) outro.setAttribute('aria-pressed', String(outro === botao));
      // Sem isto, a barra de espaço apertaria o botão de novo no meio da luta
      botao.blur();
      aoEscolher(Number(botao.value) as Modo);
    });
  }
}
