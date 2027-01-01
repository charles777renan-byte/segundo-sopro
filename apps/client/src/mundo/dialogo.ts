import { MORADORES, separarFala, type Conversa, type Opcao } from '@segundo-sopro/historia';
import { no, type Desenhos } from '../bolsa/pecas.ts';

const OUTROS: Record<string, string> = { voce: 'Você', antigo: 'O Antigo', carrasco: 'Carrasco de Halmere', sussurro: 'Sussurro' };

export interface Dialogo {
  readonly aberto: boolean;
  /** Mostra uma conversa até o fim. Responde a opção escolhida, se havia uma pergunta. */
  conversar(conversa: Pick<Conversa, 'com' | 'falas' | 'opcoes'>): Promise<string | undefined>;
  /** Passa para a próxima fala. */
  avancar(): void;
  fechar(): void;
}

/** A conversa embaixo da tela: uma fala por vez, com o retrato de quem fala. */
export function criarDialogo(caixa: HTMLElement, retratos: Desenhos, rostoDeQuemJoga: () => string | undefined): Dialogo {
  let falas: { quem: string; texto: string }[] = [];
  let opcoes: readonly Opcao[] = [];
  let qual = 0;
  let acabar: ((escolha: string | undefined) => void) | undefined;
  /** O apertar que abriu a conversa não pode pular a primeira fala. */
  let desde = 0;

  function desenhar(): void {
    const fala = falas[qual];
    const ultima = qual >= falas.length - 1;
    const quem = fala?.quem ?? '';
    const morador = MORADORES.find(({ id }) => id === quem);
    const retrato = no('span', { classe: 'retrato' });
    const imagem = quem === 'voce' ? rostoDeQuemJoga() : retratos[quem];
    retrato.style.backgroundImage = imagem ?? '';
    retrato.hidden = !imagem;
    const escolhas = ultima && opcoes.length > 0;
    caixa.replaceChildren(
      retrato,
      no(
        'div', {},
        no('h2', {}, morador?.nome ?? OUTROS[quem] ?? '', morador && no('small', {}, ` ${morador.papel}`)),
        no('p', { dados: { quem } }, fala?.texto ?? ''),
        escolhas
          ? no('div', { classe: 'opcoes' }, ...opcoes.map(({ id, texto }, i) => no('button', { aoClicar: () => terminar(id) }, no('kbd', {}, String(i + 1)), ` ${texto}`)))
          : no('button', { classe: 'continuar', aoClicar: avancar }, no('kbd', {}, 'G'), ultima ? ' terminar' : ' continuar'),
      ),
    );
  }

  function terminar(escolha?: string): void {
    const pronto = acabar;
    acabar = undefined;
    caixa.hidden = true;
    caixa.replaceChildren();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    pronto?.(escolha);
  }

  function avancar(): void {
    if (!acabar || performance.now() - desde < 120) return;
    if (qual < falas.length - 1) {
      qual++;
      desenhar();
    } else if (opcoes.length === 0) terminar();
  }

  addEventListener('keydown', (e) => {
    if (!acabar || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const numero = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    if (numero && qual >= falas.length - 1 && opcoes[Number(numero) - 1]) terminar(opcoes[Number(numero) - 1]!.id);
    else if ((e.code === 'Space' || e.code === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      avancar();
    }
  });

  return {
    get aberto() {
      return acabar !== undefined;
    },
    conversar({ com, falas: cruas, opcoes: perguntas }) {
      terminar();
      falas = cruas.map((fala) => separarFala(fala, com));
      if (falas.length === 0 && perguntas.length === 0) return Promise.resolve(undefined);
      opcoes = perguntas;
      qual = 0;
      desde = performance.now();
      caixa.hidden = false;
      return new Promise((pronto) => {
        acabar = pronto;
        desenhar();
      });
    },
    avancar,
    fechar: () => terminar(),
  };
}
