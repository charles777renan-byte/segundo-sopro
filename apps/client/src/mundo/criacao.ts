import { ABERTURA, BENCAOS, ehNomeDePersonagem, OPCOES, ORIGENS, type Aparencia, type IdDeBencao, type PersonagemNovo } from '@segundo-sopro/historia';
import { PECAS_DO_COMECO } from '@segundo-sopro/itens';
import { armaDe, type TipoDeArma } from '@segundo-sopro/sim';
import type { RespostaDaInteracao } from '@segundo-sopro/rede';
import dados from '../../../../docs/conteudo/aparencia.json' with { type: 'json' };
import { no } from '../bolsa/pecas.ts';
import { APARENCIA_PADRAO, bonecosDoJogo, desenharBoneco, type PecasDoVisual, type Visual } from '../boneco/index.ts';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { CORES_DO_CABELO, PELES } from '../boneco/opcoes.ts';

type Opcao = keyof typeof OPCOES;

/** Quadros por segundo do boneco parado. */
const RITMO = 4;
/** O pedaço em que qualquer boneco cabe, em pixels de arte. */
const FIGURA = { largura: 110, altura: 116 };

const kharu = dados.racas.find(({ id }) => id === 'kharu')!;
const nomesDe = (id: string): readonly string[] =>
  ([...dados.comum, ...kharu.proprio] as { id: string; opcoes: string[] }[]).find((opcao) => opcao.id === id)!.opcoes;
const CORES: Partial<Record<Opcao, readonly string[]>> = {
  pele: PELES.map(escrita), corDoCabelo: CORES_DO_CABELO.map(escrita), corDosOlhos: nomesDe('corDosOlhos'),
};
const TITULOS: Record<Opcao, string> = {
  corpo: 'Corpo', pele: 'Pele', cabelo: 'Cabelo', corDoCabelo: 'Cor do cabelo', barba: 'Barba', orelhas: 'Orelhas', cauda: 'Cauda', pelagem: 'Pelagem',
  rosto: 'Rosto', olhos: 'Olhos', corDosOlhos: 'Cor dos olhos', marca: 'Marca',
};
const DO_CORPO: readonly Opcao[] = ['corpo', 'pele', 'cabelo', 'corDoCabelo', 'barba'];
const DOS_KHARU: readonly Opcao[] = ['orelhas', 'cauda', 'pelagem'];
const DO_ROSTO: readonly Opcao[] = ['rosto', 'olhos', 'corDosOlhos', 'marca'];
const POVOS = [
  { id: 'humano', nome: 'Humanos', texto: 'Aprendem depressa: +5% de Maestria.' },
  { id: 'kharu', nome: 'Kharu', texto: 'Orelhas e cauda de bicho, pés leves: +5% de velocidade fora de luta.' },
] as const;

function escrita(cor: number): string {
  return `#${cor.toString(16).padStart(6, '0')}`;
}

/** Cada roupa da arca, para ver o corpo com ela. Arma nova na arca aparece aqui sozinha. */
const ROUPAS: readonly { nome: string; pecas: PecasDoVisual }[] = Object.entries(PECAS_DO_COMECO).map(([arma, [daMao = '', peito = '', elmo = '', botas = '']]) => {
  const nome = armaDe(arma as TipoDeArma).curto;
  return { nome: nome[0]!.toUpperCase() + nome.slice(1), pecas: { arma: daMao, peito, elmo, botas } };
});

export type DesenharRetrato = (aparencia: Aparencia, pecas: PecasDoVisual) => HTMLCanvasElement | undefined;

export interface Criacao {
  readonly aberta: boolean;
  abrir(): void;
  fechar(): void;
}

/** A chegada a Halmere: três frases, o corpo, o que se trouxe e um nome. */
export function criarCriacao(elemento: HTMLElement, aoCriar: (personagem: PersonagemNovo) => Promise<RespostaDaInteracao>, retrato: DesenharRetrato): Criacao {
  let aparencia: Aparencia = { ...APARENCIA_PADRAO };
  let bencao: IdDeBencao = BENCAOS[0]!.id;
  let nome = '';
  let roupa = 0;
  let direcao = 1;
  let etapa: 'abertura' | 'corpo' | 'vida' = 'abertura';
  let erro = '';
  let criando = false;
  let folha: FolhaAnimada | undefined;
  let pedido: Visual | undefined;
  let buscando = false;
  const boneco = no('canvas', { classe: 'figurino' });
  let zoom = 1;
  const rosto = no('div', { classe: 'retrato' });

  /** O boneco respira mesmo parado. */
  function animar(agora: number): void {
    if (elemento.hidden) return;
    requestAnimationFrame(animar);
    if (folha) desenharBoneco(boneco, folha, { direcao, quadro: (agora / 1000) * RITMO, zoom });
  }

  /** Monta um corpo por vez. Quem clica depressa só espera pelo último, não por todos. */
  async function buscar(): Promise<void> {
    if (buscando) return;
    buscando = true;
    try {
      for (let feito: Visual | undefined; pedido && pedido !== feito; ) {
        feito = pedido;
        folha = await bonecosDoJogo().esperar(feito);
      }
    } catch {
      erro = 'O personagem não carregou. Recarregue a página.';
      desenhar();
    } finally {
      buscando = false;
    }
  }

  function montar(): void {
    const { pecas } = ROUPAS[roupa]!;
    pedido = { aparencia: aparencia as Visual['aparencia'], pecas, mostrarElmo: false };
    void buscar();
    rosto.replaceChildren(...[retrato(aparencia, pecas)].filter((canvas) => canvas !== undefined));
  }

  function mudar(nova: Partial<Aparencia>): void {
    aparencia = { ...aparencia, ...nova };
    montar();
    desenhar();
  }

  function escolha(opcao: Opcao): HTMLElement {
    const agora = aparencia[opcao];
    const cores = CORES[opcao];
    if (cores) {
      return no('div', { classe: 'opcao' }, no('span', {}, TITULOS[opcao]), no('div', { classe: 'cores' }, ...cores.map((cor, i) => {
        const botao = no('button', { rotulo: `${TITULOS[opcao]} ${i + 1}`, chave: `${opcao}-${i}`, aoClicar: () => mudar({ [opcao]: i }) });
        botao.style.background = cor;
        botao.setAttribute('aria-pressed', String(i === agora));
        return botao;
      })));
    }
    const passar = (quanto: number) => () => mudar({ [opcao]: (agora + quanto + OPCOES[opcao]) % OPCOES[opcao] });
    return no(
      'div', { classe: 'opcao' }, no('span', {}, TITULOS[opcao]),
      no(
        'div', { classe: 'volta' },
        no('button', { rotulo: `${TITULOS[opcao]}: anterior`, chave: `${opcao}-menos`, aoClicar: passar(-1) }, '‹'),
        no('span', {}, nomesDe(opcao)[agora] ?? ''),
        no('button', { rotulo: `${TITULOS[opcao]}: próximo`, chave: `${opcao}-mais`, aoClicar: passar(1) }, '›'),
      ),
    );
  }

  const cartao = (chave: string, escolhido: boolean, titulo: string, texto: string, aoClicar?: () => void) => {
    const botao = no('button', { classe: 'cartao', chave, ...(aoClicar && { aoClicar }) }, no('strong', {}, titulo), no('span', {}, texto));
    botao.setAttribute('aria-pressed', String(escolhido));
    return botao;
  };
  /** O maior número inteiro de pixels que cabe ao lado das escolhas. */
  function medir(): void {
    zoom = Math.max(2, Math.floor(Math.min((innerHeight * 0.66) / FIGURA.altura, (innerWidth * 0.38) / FIGURA.largura) * devicePixelRatio));
    boneco.width = FIGURA.largura * zoom;
    boneco.height = FIGURA.altura * zoom;
    boneco.style.width = `${boneco.width / devicePixelRatio}px`;
  }
  addEventListener('resize', medir);

  const ir = (para: typeof etapa) => () => {
    etapa = para;
    erro = '';
    desenhar();
  };

  function sortear(): void {
    const nova = Object.fromEntries((Object.keys(OPCOES) as Opcao[]).map((opcao) => [opcao, Math.floor(Math.random() * OPCOES[opcao])])) as Record<Opcao, number>;
    mudar(nova);
  }

  async function terminar(): Promise<void> {
    nome = nome.trim().replace(/\s+/g, ' ').normalize('NFC');
    if (!ehNomeDePersonagem(nome)) {
      erro = 'O nome tem de 3 a 16 letras. Vale acento, e espaço ou hífen no meio.';
      return desenhar();
    }
    if (criando) return;
    criando = true;
    erro = '';
    desenhar();
    const resposta = await aoCriar({ nome, aparencia, origem: ORIGENS[0]!.id, bencao });
    criando = false;
    if (!resposta.ok) erro = resposta.porque;
    desenhar();
  }

  function desenhar(): void {
    if (elemento.hidden) return;
    const comFoco = document.activeElement instanceof HTMLElement ? document.activeElement.dataset['chave'] : undefined;
    const rolagem = elemento.querySelector('.escolhas')?.scrollTop ?? 0;
    elemento.dataset['etapa'] = etapa;
    if (etapa === 'abertura') {
      elemento.replaceChildren(
        no('div', { classe: 'abertura' }, ...ABERTURA.map((frase) => no('p', {}, frase)), no('button', { classe: 'acao', chave: 'abrir-os-olhos', aoClicar: ir('corpo') }, 'Abrir os olhos')),
      );
      elemento.querySelector<HTMLElement>('.acao')!.focus({ preventScroll: true });
      return;
    }
    const aviso = no('p', { classe: 'falta' }, erro);
    aviso.setAttribute('role', 'alert');
    const palco = no(
      'div', { classe: 'palco' }, boneco, rosto,
      no(
        'div', { classe: 'giro' },
        no('button', { rotulo: 'Girar para a esquerda', chave: 'girar-menos', aoClicar: () => void (direcao = (direcao + 1) % 8) }, '↺'),
        ...ROUPAS.map(({ nome }, i) => {
          const botao = no('button', { chave: `roupa-${i}`, aoClicar: () => ((roupa = i), montar(), desenhar()) }, nome);
          botao.setAttribute('aria-pressed', String(i === roupa));
          return botao;
        }),
        no('button', { rotulo: 'Girar para a direita', chave: 'girar-mais', aoClicar: () => void (direcao = (direcao + 7) % 8) }, '↻'),
      ),
      no('p', { classe: 'dito' }, 'É só para ver. Você escolhe a roupa quando acordar.'),
    );
    const escolhas = etapa === 'corpo'
      ? no(
          'div', { classe: 'escolhas' },
          no('h1', {}, 'De quem é este corpo?'),
          no('div', { classe: 'povos' }, ...POVOS.map(({ id, nome: povo, texto }) => cartao(`povo-${id}`, aparencia.raca === id, povo, texto, () => mudar({ raca: id })))),
          ...DO_CORPO.map(escolha),
          ...(aparencia.raca === 'kharu' ? DOS_KHARU.map(escolha) : []),
          ...DO_ROSTO.map(escolha),
          aviso,
          no('div', { classe: 'passos' }, no('button', { classe: 'acao', chave: 'sortear', aoClicar: sortear }, 'Sortear'), no('button', { classe: 'acao', chave: 'seguir', aoClicar: ir('vida') }, 'Continuar')),
        )
      : no(
          'div', { classe: 'escolhas' },
          no('h1', {}, 'Quem está chegando?'),
          no('h2', {}, 'Quem ele era'),
          no('div', { classe: 'pano' }, no('strong', {}, ORIGENS[0]!.nome), no('p', {}, ORIGENS[0]!.texto)),
          no('h2', {}, 'O que você trouxe'),
          no('div', { classe: 'bencaos' }, ...BENCAOS.map(({ id, nome: dela, texto }) => cartao(`bencao-${id}`, id === bencao, dela, texto, () => ((bencao = id), desenhar())))),
          no('h2', {}, 'O seu nome'),
          campoDoNome(),
          aviso,
          no('div', { classe: 'passos' }, no('button', { classe: 'acao', chave: 'voltar', aoClicar: ir('corpo') }, 'Voltar'), no('button', { classe: 'acao', chave: 'acordar', desligado: criando, aoClicar: () => void terminar() }, 'Acordar no Farol')),
        );
    elemento.replaceChildren(palco, escolhas);
    escolhas.scrollTop = rolagem;
    if (comFoco) elemento.querySelector<HTMLElement>(`[data-chave="${comFoco}"]`)?.focus({ preventScroll: true });
  }

  function campoDoNome(): HTMLInputElement {
    const campo = no('input', { rotulo: 'O seu nome', chave: 'nome' });
    campo.maxLength = 16;
    campo.value = nome;
    campo.autocomplete = 'off';
    campo.spellcheck = false;
    campo.addEventListener('input', () => void (nome = campo.value));
    campo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void terminar();
    });
    return campo;
  }

  return {
    get aberta() {
      return !elemento.hidden;
    },
    abrir() {
      const estava = elemento.hidden;
      elemento.hidden = false;
      montar();
      if (!estava) return;
      medir();
      desenhar();
      requestAnimationFrame(animar);
    },
    fechar() {
      elemento.hidden = true;
      elemento.replaceChildren();
    },
  };
}
