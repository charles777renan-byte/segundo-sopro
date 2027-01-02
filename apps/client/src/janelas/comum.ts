import { no } from '../bolsa/pecas.ts';

// O que a bolsa, os poderes e as opções têm em comum: a janela de pedra, o cartão que segue o mouse e o arrastar.

export interface Folha {
  raiz: HTMLElement;
  cabeca: HTMLElement;
  corpo: HTMLElement;
}

/** Uma janela com a moldura de pedra e bronze. */
export function criarFolha(classe: string, titulo: string, tecla: string, fechar: () => void, ...noAlto: (Node | string)[]): Folha {
  const cabeca = no('header', {}, no('h1', {}, titulo), ...noAlto, no('button', { classe: 'x', rotulo: `Fechar (${tecla})`, aoClicar: fechar }, '×'));
  const corpo = no('div', { classe: 'dentro' });
  return { raiz: no('section', { classe: `folha-nova ${classe}`, rotulo: titulo }, cabeca, corpo), cabeca, corpo };
}

export const figura = (imagem: string | undefined, classe = ''): HTMLElement => {
  const e = no('span', { classe: `fig ${classe}` });
  e.style.backgroundImage = imagem ?? '';
  return e;
};

// --- Cartão ------------------------------------------------------------------------------------------

const cartao = no('div', { classe: 'cartao-novo' });
cartao.hidden = true;
cartao.setAttribute('role', 'tooltip');
let dono: HTMLElement | undefined;
document.body.append(cartao);

/** Mostra um cartão ao lado do elemento, do lado em que couber. */
export function mostrarCartao(perto: HTMLElement, ...conteudo: (Node | string | false)[]): void {
  dono = perto;
  cartao.replaceChildren(...conteudo.filter((c): c is Node | string => c !== false));
  cartao.hidden = false;
  const [q, c] = [perto.getBoundingClientRect(), cartao.getBoundingClientRect()];
  const folga = 10;
  const cabeNaDireita = q.right + folga + c.width < innerWidth - 8;
  const x = cabeNaDireita ? q.right + folga : Math.max(8, q.left - folga - c.width);
  const y = Math.max(8, Math.min(innerHeight - c.height - 8, q.top - 8));
  cartao.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
}
export function esconderCartao(): void {
  dono = undefined;
  cartao.hidden = true;
}
/** Liga o cartão a um elemento, para o mouse e para o teclado. */
export function comCartao<E extends HTMLElement>(elemento: E, conteudo: () => (Node | string | false)[]): E {
  const mostrar = (): void => void (arrastando || mostrarCartao(elemento, ...conteudo()));
  const sair = (): void => void (dono === elemento && esconderCartao());
  elemento.addEventListener('pointerenter', mostrar);
  elemento.addEventListener('pointerleave', sair);
  elemento.addEventListener('focus', () => elemento.matches(':focus-visible') && mostrar());
  elemento.addEventListener('blur', sair);
  return elemento;
}

// --- Arrastar ----------------------------------------------------------------------------------------

let arrastando = false;
/** Segurar e levar até um lugar. Os lugares que aceitam acendem enquanto isso. */
export function arrastavel(elemento: HTMLElement, imagem: () => string, aceita: (alvo: HTMLElement) => boolean, soltar: (alvo: HTMLElement) => void): void {
  elemento.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const [x0, y0] = [e.clientX, e.clientY];
    let fantasma: HTMLElement | undefined;
    const alvoEm = (x: number, y: number): HTMLElement | undefined =>
      document.elementsFromPoint(x, y).find((a): a is HTMLElement => a instanceof HTMLElement && a.dataset['solta'] !== undefined && aceita(a));
    const mover = (m: PointerEvent): void => {
      if (!fantasma) {
        if (Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return;
        arrastando = true;
        esconderCartao();
        fantasma = figura(imagem(), 'fantasma');
        document.body.append(fantasma);
        for (const a of document.querySelectorAll<HTMLElement>('[data-solta]')) a.toggleAttribute('data-aceita', aceita(a));
      }
      fantasma.style.translate = `${m.clientX}px ${m.clientY}px`;
      const agora = alvoEm(m.clientX, m.clientY);
      for (const a of document.querySelectorAll('[data-em-cima]')) if (a !== agora) a.removeAttribute('data-em-cima');
      agora?.setAttribute('data-em-cima', '');
    };
    const acabar = (m: PointerEvent): void => {
      removeEventListener('pointermove', mover);
      removeEventListener('pointerup', acabar);
      removeEventListener('pointercancel', acabar);
      for (const a of document.querySelectorAll('[data-aceita], [data-em-cima]')) (a.removeAttribute('data-aceita'), a.removeAttribute('data-em-cima'));
      if (!fantasma) return;
      fantasma.remove();
      arrastando = false;
      const alvo = m.type === 'pointerup' ? alvoEm(m.clientX, m.clientY) : undefined;
      if (alvo) soltar(alvo);
    };
    addEventListener('pointermove', mover);
    addEventListener('pointerup', acabar);
    addEventListener('pointercancel', acabar);
  });
  elemento.addEventListener('dragstart', (e) => e.preventDefault());
}

/** Ao fechar uma janela: sem isto, o Espaço da luta apertaria um botão escondido. */
export function largarFoco(): void {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

/** As teclas não valem com o aviso de queda na tela, escrevendo ou junto de Ctrl. */
export const teclaSolta = (e: KeyboardEvent): boolean =>
  !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement) && !document.querySelector('dialog[open]');

export const tecla = (nome: string): HTMLElement => no('kbd', {}, nome);
/** "[Botão direito] vestir". */
export const gesto = (como: string, faz: string): HTMLElement => no('span', { classe: 'gesto' }, tecla(como), faz);

/** Um grupo de botões em que só um vale. */
export function escolha<V extends string>(rotulo: string, opcoes: readonly (readonly [V, string, Node?])[], atual: V, aoEscolher: (v: V) => void): HTMLElement {
  return no('div', { classe: 'escolha', rotulo }, ...opcoes.map(([valor, nome, desenho]) => {
    const b = no('button', { aoClicar: () => aoEscolher(valor), chave: `${rotulo}-${valor}` }, ...(desenho ? [desenho] : []), nome);
    b.setAttribute('aria-pressed', String(valor === atual));
    return b;
  }));
}
