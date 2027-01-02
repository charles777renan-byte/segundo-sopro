import { no } from '../bolsa/pecas.ts';
import { criarFolha, escolha, largarFoco, tecla } from './comum.ts';

// As opções ficam guardadas neste navegador: são do monitor e do gosto de quem joga, e não do personagem.

export interface Opcoes {
  /** Tamanho das peças: um passo de zoom para menos ou para mais. */
  interface: -1 | 0 | 1;
  letra: number;
  vida: 'canto' | 'barra';
  bolsa: 'centro' | 'lados';
  tremor: boolean;
  quadros: boolean;
  pausar: boolean;
  missoes: boolean;
}
export const DE_FABRICA: Opcoes = { interface: 0, letra: 1, vida: 'barra', bolsa: 'centro', tremor: true, quadros: false, pausar: true, missoes: true };
const ONDE = 'segundo-sopro.opcoes';

/** Não confia no que estava guardado: uma opção estranha volta ao normal, e as outras ficam. */
export function arrumarOpcoes(guardadas: unknown): Opcoes {
  const g = (typeof guardadas === 'object' && guardadas !== null ? guardadas : {}) as Record<string, unknown>;
  const umaDe = <V>(valor: unknown, validas: readonly V[], padrao: V): V => (validas.includes(valor as V) ? (valor as V) : padrao);
  const sim = (nome: 'tremor' | 'quadros' | 'pausar' | 'missoes') => umaDe(g[nome], [true, false], DE_FABRICA[nome]);
  return {
    interface: umaDe(g['interface'], [-1, 0, 1], 0), letra: umaDe(g['letra'], [0.9, 1, 1.15, 1.3], 1),
    vida: umaDe(g['vida'], ['canto', 'barra'], DE_FABRICA.vida), bolsa: umaDe(g['bolsa'], ['centro', 'lados'], DE_FABRICA.bolsa),
    tremor: sim('tremor'), quadros: sim('quadros'), pausar: sim('pausar'), missoes: sim('missoes'),
  };
}

export function lerOpcoes(): Opcoes {
  try {
    return arrumarOpcoes(JSON.parse(localStorage.getItem(ONDE) ?? '{}'));
  } catch {
    return { ...DE_FABRICA };
  }
}

const TECLAS: readonly (readonly [string, string])[] = [
  ['W A S D', 'andar'], ['Mouse', 'mirar'], ['Botão esquerdo', 'atacar'], ['Botão direito, Q, E, R, C', 'seus poderes'], ['Espaço', 'esquivar'], ['F', 'poção ou comida'], ['1 2 3', 'trocar de arma'],
  ['G', 'falar e pegar'], ['B', 'bolsa'], ['P', 'poderes'], ['T', 'teia'], ['J', 'diário'], ['M', 'mapa'], ['O', 'oficina, perto da Gorete'], ['Esc', 'fechar, ou abrir as opções'],
];

export interface JanelaDeOpcoes {
  readonly aberta: boolean;
  abrir(): void;
  fechar(): void;
  mudar(novas: Partial<Opcoes>): void;
}

export function criarOpcoes(onde: HTMLElement, opcoes: Opcoes, { aoMudar, aoAbrir }: { aoMudar(): void; aoAbrir(): void }): JanelaDeOpcoes {
  const fechar = (): void => {
    if (raiz.hidden) return;
    raiz.hidden = true;
    largarFoco();
  };
  const { raiz, corpo } = criarFolha('opcoes-novas', 'Opções', 'Esc', fechar);
  raiz.hidden = true;
  onde.append(raiz);

  function mudar(novas: Partial<Opcoes>): void {
    Object.assign(opcoes, novas);
    try {
      localStorage.setItem(ONDE, JSON.stringify(opcoes));
    } catch {
      // Sem onde guardar, vale até fechar a página
    }
    aoMudar();
    desenhar();
  }
  const linha = (nome: string, controle: HTMLElement, dica?: string) => no('div', { classe: 'opcao' }, no('div', {}, no('span', {}, nome), dica !== undefined && no('small', {}, dica)), controle);
  const simOuNao = (nome: string, chave: 'tremor' | 'quadros' | 'pausar' | 'missoes', dica?: string) => linha(nome, escolha(nome, [['sim', 'Sim'], ['nao', 'Não']], opcoes[chave] ? 'sim' : 'nao', (v) => mudar({ [chave]: v === 'sim' })), dica);

  function desenhar(): void {
    if (raiz.hidden) return;
    const comFoco = document.activeElement instanceof HTMLElement ? document.activeElement.dataset['chave'] : undefined;
    corpo.replaceChildren(
      no('section', {}, no('h2', {}, 'Tamanho'),
        linha('Interface', escolha('Interface', [['-1', 'Menor'], ['0', 'Normal'], ['1', 'Maior']], String(opcoes.interface) as '-1', (v) => mudar({ interface: Number(v) as 0 })), 'A barra, os quadros e as casas da bolsa.'),
        linha('Letra', escolha('Letra', [['0.9', 'Pequena'], ['1', 'Normal'], ['1.15', 'Grande'], ['1.3', 'Enorme']], String(opcoes.letra), (v) => mudar({ letra: Number(v) })), 'Já cresce sozinha em telas maiores.')),
      no('section', {}, no('h2', {}, 'Na luta'),
        linha('Vida e Sopro', escolha('Vida e Sopro', [['barra', 'Em cima da barra'], ['canto', 'No canto']], opcoes.vida, (v) => mudar({ vida: v }))),
        simOuNao('A tela treme nos golpes', 'tremor'), simOuNao('Missão ao lado do jogo', 'missoes'), simOuNao('Medidor de quadros', 'quadros')),
      no('section', {}, no('h2', {}, 'Nas janelas'),
        linha('Bolsa', escolha('Bolsa', [['centro', 'No centro'], ['lados', 'Dos lados']], opcoes.bolsa, (v) => mudar({ bolsa: v }))),
        simOuNao('Parar a luta com uma janela aberta', 'pausar', 'Só quando você joga sozinho.')),
      no('section', { classe: 'das-teclas' }, no('h2', {}, 'Teclas'), no('dl', {}, ...TECLAS.flatMap(([t, faz]) => [no('dt', {}, ...t.split(' ').length > 3 && t.length < 9 ? t.split(' ').map(tecla) : [tecla(t)]), no('dd', {}, faz)]))),
      no('button', { classe: 'botao-novo', aoClicar: () => mudar({ ...DE_FABRICA }) }, 'Voltar tudo ao normal'),
    );
    if (comFoco) corpo.querySelector<HTMLElement>(`[data-chave="${comFoco}"]`)?.focus({ preventScroll: true });
  }
  return {
    get aberta() { return !raiz.hidden; },
    abrir() {
      if (!raiz.hidden) return;
      aoAbrir();
      raiz.hidden = false;
      desenhar();
    },
    fechar,
    mudar,
  };
}
