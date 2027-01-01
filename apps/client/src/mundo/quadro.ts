import { no } from '../bolsa/pecas.ts';

type Filhos = Parameters<typeof no>[2][];

export interface Quadro {
  readonly aberto: boolean;
  abrir(titulo: string, ...filhos: Filhos): void;
  fechar(): void;
}

/** Uma janela simples, para o diário, os contratos e a escolha da fenda. Só uma fica aberta por vez. */
export function criarQuadro(elemento: HTMLElement): Quadro {
  const fechar = () => {
    if (elemento.hidden) return;
    elemento.hidden = true;
    elemento.replaceChildren();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') fechar();
  });
  return {
    get aberto() {
      return !elemento.hidden;
    },
    abrir(titulo, ...filhos) {
      const rolagem = elemento.querySelector('.corpo')?.scrollTop ?? 0;
      elemento.hidden = false;
      const corpo = no('div', { classe: 'corpo' }, ...filhos);
      elemento.replaceChildren(
        no('header', {}, no('h1', {}, titulo), no('button', { classe: 'fechar', aoClicar: fechar }, 'Fechar ', no('kbd', {}, 'Esc'))),
        corpo,
      );
      corpo.scrollTop = rolagem;
    },
    fechar,
  };
}
