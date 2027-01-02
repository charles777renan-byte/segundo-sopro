import type { Pedido } from '@segundo-sopro/itens';
import type { Arte } from '../arte/carregar.ts';
import { recortar } from '../interface/pecas.ts';
import type { ContaRemota } from './conta.ts';
import { desenharCriacao, desenharLoja, desenharRestauro, type Contexto, type Encomenda } from './oficina.ts';
import { no } from './pecas.ts';
import { escreverNumero } from './textos.ts';

type Aba = 'restaurar' | 'criar' | 'loja';
const LONGE = {
  oficina: 'Gorete trabalha na oficina, em Halmere. Chegue perto dela e aperte G.',
  loja: 'Zita Miúda vende no mercado de Halmere. Chegue perto dela e aperte G.',
};

export interface Janela {
  readonly aberta: boolean;
  abrir(aba: Aba): void;
  fechar(): void;
}

/** Quem está por perto para atender. Na arena de testes, todos. */
export interface Atendimento {
  oficina: boolean;
  loja: boolean;
}

/** A oficina da Gorete e a loja da Zita. Mostra a conta e pede ao servidor; quem decide é ele. */
export function criarJanela(elemento: HTMLElement, remota: ContaRemota, arte: Pick<Arte, 'icones'>, quemAtende: () => Atendimento, bloqueada: () => boolean, aoAbrir: () => void): Janela {
  const icones = recortar(arte.icones);
  const achar = <T extends HTMLElement>(seletor: string) => elemento.querySelector<T>(seletor)!;
  const [corpo, recado, prata] = [achar('.corpo'), achar('.recado'), achar('.prata')];
  const abas = [...elemento.querySelectorAll<HTMLButtonElement>('[data-aba]')];
  let aba: Aba = 'restaurar';
  let encomenda: Encomenda = { grau: 1, base: 'espadaLonga1' };
  let ocupado = false;

  async function pedir(pedido: Pedido): Promise<void> {
    if (ocupado) return;
    ocupado = true;
    recado.textContent = '';
    desenhar();
    const resposta = await remota.pedir(pedido);
    ocupado = false;
    if (!resposta.ok) recado.textContent = resposta.porque;
    desenhar();
  }

  function desenhar(): void {
    const { conta } = remota;
    if (elemento.hidden || !conta) return;
    const comFoco = document.activeElement instanceof HTMLElement ? document.activeElement.dataset['chave'] : undefined;
    const rolagem = corpo.scrollTop;
    const contexto: Contexto = { conta, icones, ocupado, pedir: (pedido) => void pedir(pedido) };
    const { oficina, loja } = quemAtende();
    const longe = (texto: string) => [no('p', { classe: 'dito' }, texto)];
    const telas: Record<Aba, () => HTMLElement[]> = {
      restaurar: () => (oficina ? desenharRestauro(contexto) : longe(LONGE.oficina)),
      criar: () =>
        !oficina ? longe(LONGE.oficina) :
        desenharCriacao(contexto, encomenda, (nova) => {
          encomenda = nova;
          desenhar();
        }),
      loja: () => (loja ? desenharLoja(contexto) : longe(LONGE.loja)),
    };
    prata.textContent = `${escreverNumero(conta.prata)} de prata`;
    for (const botao of abas) botao.setAttribute('aria-selected', String(botao.dataset['aba'] === aba));
    corpo.dataset['aba'] = aba;
    corpo.replaceChildren(...telas[aba]());
    corpo.scrollTop = rolagem;
    if (comFoco) corpo.querySelector<HTMLElement>(`[data-chave="${comFoco}"]`)?.focus({ preventScroll: true });
  }

  function abrir(qual: Aba): void {
    if (elemento.hidden) aoAbrir();
    else if (aba !== qual) corpo.scrollTop = 0;
    aba = qual;
    recado.textContent = '';
    elemento.hidden = false;
    desenhar();
  }

  function fechar(): void {
    if (elemento.hidden) return;
    elemento.hidden = true;
    corpo.replaceChildren();
    // Sem isto, o Espaço da luta apertaria um botão escondido
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  for (const botao of abas) botao.addEventListener('click', () => abrir(botao.dataset['aba'] as Aba));
  for (const botao of document.querySelectorAll<HTMLButtonElement>('[data-abrir]')) {
    botao.addEventListener('click', () => abrir(botao.dataset['abrir'] as Aba));
  }
  achar('.fechar').addEventListener('click', fechar);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target instanceof HTMLInputElement || bloqueada()) return;
    // Com o aviso de queda aberto, ele é a única coisa na tela
    if (document.querySelector('dialog[open]')) return;
    if (e.code === 'Escape') return fechar();
    if (e.code === 'KeyO') return elemento.hidden ? abrir('restaurar') : fechar();
  });
  remota.aoMudar(desenhar);

  return {
    get aberta() {
      return !elemento.hidden;
    },
    abrir,
    fechar,
  };
}

/** Avisos curtos no canto: relíquia achada, Maestria que subiu, bolsa cheia. */
export function criarRecados(lista: HTMLElement): (texto: string, raridade?: string) => void {
  const MAXIMO = 5;
  const DURACAO = 6000;
  return (texto, raridade) => {
    const linha = no('li', { dados: { raridade } }, texto);
    lista.append(linha);
    while (lista.children.length > MAXIMO) lista.firstElementChild!.remove();
    setTimeout(() => linha.remove(), DURACAO);
  };
}
