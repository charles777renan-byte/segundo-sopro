import { BASES, nomeDoItem, type Item } from '@segundo-sopro/itens';
import { desenhoDaPeca } from './textos.ts';

type Filho = Node | string | false | undefined;
interface Propriedades {
  classe?: string;
  aoClicar?: () => void;
  desligado?: boolean;
  rotulo?: string;
  /** Marca o elemento para ele recuperar o foco depois de a janela ser refeita. */
  chave?: string;
  dados?: Readonly<Record<string, string | undefined>>;
}

/** Cria um elemento da página. O texto entra sempre como texto, nunca como HTML. */
export function no<Marca extends keyof HTMLElementTagNameMap>(
  marca: Marca,
  { classe, aoClicar, desligado, rotulo, chave, dados = {} }: Propriedades = {},
  ...filhos: Filho[]
): HTMLElementTagNameMap[Marca] {
  const elemento = document.createElement(marca);
  if (classe) elemento.className = classe;
  if (rotulo) elemento.setAttribute('aria-label', rotulo);
  if (chave) elemento.dataset['chave'] = chave;
  for (const [nome, valor] of Object.entries(dados)) if (valor !== undefined) elemento.dataset[nome] = valor;
  if (aoClicar) elemento.addEventListener('click', aoClicar);
  if (elemento instanceof HTMLButtonElement) {
    elemento.type = 'button';
    elemento.disabled = desligado ?? false;
  }
  elemento.append(...filhos.filter((filho): filho is Node | string => filho !== undefined && filho !== false));
  return elemento;
}

export type Desenhos = Readonly<Record<string, string>>;

export function icone(desenhos: Desenhos, nome: string, classe = ''): HTMLElement {
  const elemento = no('span', { classe: `figura ${classe}` });
  elemento.style.backgroundImage = desenhos[nome] ?? '';
  return elemento;
}

/** Um item em um quadrado, com a borda na cor da raridade. */
export function casa(desenhos: Desenhos, item: Item, chave: string, dados: Propriedades['dados'] = {}): HTMLButtonElement {
  const gasta = item.durabilidade === 0;
  const estado = item.quebrada ? 'quebrada' : gasta ? 'gasta' : undefined;
  return no(
    'button',
    {
      classe: 'casa',
      chave,
      rotulo: `${nomeDoItem(item)}${estado ? `, ${estado}` : ''}`,
      dados: { raridade: item.raridade, estado, ...dados },
    },
    icone(desenhos, desenhoDaPeca(item.base)),
    BASES[item.base]!.grau === 2 && no('small', {}, 'II'),
  );
}
