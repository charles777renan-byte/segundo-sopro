import { no } from '../bolsa/pecas.ts';
import { criarFolha, escolha, largarFoco, tecla } from './comum.ts';
import { DE_FABRICA, ONDE_FICAM_AS_OPCOES, type Opcoes } from './guardadas.ts';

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
      localStorage.setItem(ONDE_FICAM_AS_OPCOES, JSON.stringify(opcoes));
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
        linha('Tinta nos golpes', escolha('Tinta nos golpes', [['cheia', 'Cheia'], ['leve', 'Leve'], ['minima', 'Mínima']], opcoes.tinta, (v) => mudar({ tinta: v })), 'Leve: a tela inteira nunca vira tinta. Mínima: também sem letras nem trancos, para olhos sensíveis à luz.'),
        simOuNao('A tela treme nos golpes', 'tremor'), simOuNao('Missão ao lado do jogo', 'missoes'), simOuNao('Medidor de quadros', 'quadros')),
      no('section', {}, no('h2', {}, 'Som'), linha('Volume', escolha('Volume', [['0', 'Sem som'], ['0.3', 'Baixo'], ['0.6', 'Médio'], ['1', 'Alto']], String(opcoes.som), (v) => mudar({ som: Number(v) })))),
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
