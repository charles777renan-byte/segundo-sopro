import './janela.css';
import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import {
  DA_CORRENTE, DO_JEITO, LUZES, PODERES_DE_ACHAR, porNoBotao, problemaDoCinto, problemaNoBotao, TEXTOS_DOS_PODERES,
  type Luz, type PedidoDosPoderes, type PoderesDaConta,
} from '@segundo-sopro/historia';
import type { Resposta } from '@segundo-sopro/itens';
import {
  ARMA_DA_HABILIDADE, BOTAO_GRANDE, ehGrande, ehPoder, fichaDoPoder, gruposDe, habilidadeDoBotao, HABILIDADES_VEM_DA_PECA, nomeDaEscolha, SEM_CINTO,
  type BotaoDePoder, type Cinto, type Conjuntos, type Escolha, type Jogador, type TipoDeArma,
} from '@segundo-sopro/sim';
import { NOMES_DOS_GRUPOS } from '@segundo-sopro/arvore';
import type { Arte } from '../arte/carregar.ts';
import { no } from '../bolsa/pecas.ts';
import { recortar } from '../interface/pecas.ts';
import { precoEEspera } from '../interface/situacao.ts';

// A janela dos poderes, na tecla P: os que já foram achados e os que estão nos botões. Ela mostra e pede;
// quem guarda e decide é o servidor.

/** Na ordem da barra, com o grande no fim. */
const LUGARES: readonly BotaoDePoder[] = ['principal', 'peito', 'elmo', 'quarto', BOTAO_GRANDE];
const DA_TECLA: Readonly<Record<string, BotaoDePoder>> = { KeyQ: 'suprema', KeyE: 'peito', KeyR: 'elmo', KeyC: 'quarto' };
const LETRA: Readonly<Record<BotaoDePoder, string>> = { principal: 'Direito', suprema: 'Q', peito: 'E', elmo: 'R', quarto: 'C' };
const NOMES_DAS_ARMAS: Readonly<Record<TipoDeArma, string>> = { espada: 'Espada', arco: 'Arco', cajado: 'Cajado' };
const MOSTRA_O_ACHADO = 7000;

export interface JanelaDosPoderes {
  readonly aberta: boolean;
  /** As luzes que guardam um poder que falta aprender, em todos os mapas. */
  luzes(): readonly Luz[];
  receber(poderes: PoderesDaConta): void;
  abrir(): void;
  fechar(): void;
}

export function criarJanelaDosPoderes(elemento: HTMLElement, botao: HTMLElement, cartao: HTMLElement, arte: Pick<Arte, 'icones' | 'iconesDePoderes'>, { pedir, porQueNao, bloqueada, jogador, conjuntos, aoAbrir }: {
  pedir(pedido: PedidoDosPoderes): Promise<Resposta>;
  /** Por que não dá para trocar agora. Olhar dá sempre. */
  porQueNao(): string | undefined;
  bloqueada(): boolean;
  jogador(): Jogador | undefined;
  conjuntos(): Conjuntos | undefined;
  aoAbrir(): void;
}): JanelaDosPoderes {
  const achar = <T extends HTMLElement = HTMLElement>(seletor: string) => elemento.querySelector<T>(seletor)!;
  const icones: Readonly<Record<string, string>> = { ...recortar(arte.icones), ...recortar(arte.iconesDePoderes) };
  let poderes: PoderesDaConta | undefined;
  let conjunto: 1 | 2 | 3 = 1;
  let botaoEscolhido: BotaoDePoder = 'principal';
  let vendo: Escolha | undefined;
  /** O que foi pedido e ainda não voltou: o clique seguinte já conta com ele. */
  let faltam: readonly Luz[] = [];
  let pedindo: { conjunto: 1 | 2 | 3; cinto: Cinto } | undefined;

  const equipamento = () => conjuntos()?.[conjunto - 1]?.equipamento;
  const cinto = (): Cinto => (pedindo?.conjunto === conjunto ? pedindo.cinto : (poderes?.cintos[conjunto - 1] ?? SEM_CINTO));
  const icone = (id: Escolha | undefined) => {
    const desenho = no('span', { classe: 'figura' });
    if (id) desenho.style.backgroundImage = icones[id] ?? '';
    return desenho;
  };
  const corDe = (id: Escolha): string => (ehPoder(id) ? CORES_DA_CORRENTE[fichaDoPoder(id).corrente][3] : '#cdbb97');
  const daPeca = (lugar: BotaoDePoder): Escolha | undefined => {
    const roupa = equipamento();
    return HABILIDADES_VEM_DA_PECA && roupa && lugar !== 'quarto' ? habilidadeDoBotao(roupa, lugar) : undefined;
  };

  function avisar(texto: string): void {
    const recado = achar('.recado');
    recado.textContent = texto;
    recado.hidden = !texto;
  }

  // --- Mostrar -----------------------------------------------------------------------------------------

  function mostrar(): void {
    const { activeElement } = document;
    const foco = activeElement instanceof HTMLElement && elemento.contains(activeElement) ? activeElement.dataset['foco'] : undefined;
    achar('.conjuntos').replaceChildren(...([1, 2, 3] as const).map((n) => {
      const arma = conjuntos()?.[n - 1]?.equipamento.arma;
      const b = no('button', { aoClicar: () => escolherConjunto(n), dados: { foco: `conjunto${n}` } }, no('kbd', {}, String(n)), ` ${arma ? NOMES_DAS_ARMAS[arma] : ''}`);
      b.setAttribute('aria-pressed', String(n === conjunto));
      return b;
    }));
    achar('.lugares').replaceChildren(...LUGARES.map(mostrarLugar));
    achar('.lista').replaceChildren(...PODERES_DE_ACHAR.map(mostrarPoder));
    achar('.quantos').textContent = `${PODERES_DE_ACHAR.filter((id) => poderes?.achados.includes(id)).length} de ${PODERES_DE_ACHAR.length} achados`;
    mostrarDetalhe();
    if (foco) elemento.querySelector<HTMLElement>(`[data-foco="${foco}"]`)?.focus();
  }

  function mostrarLugar(lugar: BotaoDePoder): HTMLElement {
    const escolhido = cinto()[lugar] ?? undefined;
    const id = escolhido ?? daPeca(lugar);
    const b = no('button', { aoClicar: () => escolherLugar(lugar), dados: { foco: lugar, lugar } },
      no('kbd', {}, LETRA[lugar]), icone(id), no('strong', {}, id ? nomeDaEscolha(id) : 'Livre'),
      no('small', {}, escolhido ? (lugar === BOTAO_GRANDE ? 'O grande' : 'Escolhido') : id ? 'Vem da peça' : 'Escolha um poder'));
    b.setAttribute('aria-pressed', String(lugar === botaoEscolhido));
    b.addEventListener('pointerenter', () => ver(id));
    b.addEventListener('focus', () => ver(id));
    b.addEventListener('contextmenu', () => tirar(lugar));
    const caixa = no('li', {}, b);
    if (escolhido) caixa.append(no('button', { classe: 'tirar', rotulo: `Tirar ${nomeDaEscolha(escolhido)}`, aoClicar: () => tirar(lugar) }, '×'));
    return caixa;
  }

  function mostrarPoder(id: Escolha): HTMLElement {
    const meu = poderes?.achados.includes(id) === true;
    const arma = equipamento()?.arma;
    const onde = LUGARES.find((lugar) => cinto()[lugar] === id);
    const b = no('button', { aoClicar: () => void clicar(id), dados: { foco: id } },
      icone(meu ? id : undefined), no('strong', {}, meu ? nomeDaEscolha(id) : 'Ainda não achado'),
      ...(onde ? [no('kbd', {}, LETRA[onde])] : ehGrande(id) ? [no('small', {}, 'Grande')] : []));
    b.style.setProperty('--cor', corDe(id));
    b.toggleAttribute('data-falta', !meu);
    b.toggleAttribute('data-nao-combina', meu && arma !== undefined && problemaNoBotao(id, ehGrande(id) ? BOTAO_GRANDE : 'principal', arma, poderes!.achados) !== undefined);
    b.toggleAttribute('data-posto', onde !== undefined);
    b.addEventListener('pointerenter', () => ver(id));
    b.addEventListener('focus', () => ver(id));
    return no('li', {}, b);
  }

  function ver(id: Escolha | undefined): void {
    if (!id || id === vendo) return;
    vendo = id;
    mostrarDetalhe();
  }

  function mostrarDetalhe(): void {
    const detalhe = achar('.detalhe');
    const id = vendo;
    if (!id) return detalhe.replaceChildren(no('p', { classe: 'dicas' }, 'Passe o mouse por um poder para ver o que ele faz. Clique para pôr na tecla escolhida, ou aperte E, R, C ou Q com o mouse em cima dele.'));
    detalhe.style.setProperty('--cor', corDe(id));
    const eu = jogador();
    const meu = poderes?.achados.includes(id) === true;
    if (!meu) {
      return detalhe.replaceChildren(
        icone(undefined), no('h2', {}, 'Ainda não achado'), no('p', { classe: 'tipo' }, TEXTOS_DOS_PODERES[id]!.tipo),
        no('p', {}, 'Onde procurar:'), no('p', { classe: 'truque' }, TEXTOS_DOS_PODERES[id]!.onde),
      );
    }
    const texto = TEXTOS_DOS_PODERES[id]!;
    const ficha = ehPoder(id) ? fichaDoPoder(id) : undefined;
    const daArma = ehPoder(id) ? undefined : ARMA_DA_HABILIDADE[id];
    const armas = daArma ? [daArma] : ficha?.armas;
    detalhe.replaceChildren(
      icone(id),
      no('h2', {}, nomeDaEscolha(id)),
      no('p', { classe: 'tipo' }, ficha ? `${texto.tipo} · ${DA_CORRENTE[ficha.corrente]} · ${DO_JEITO[ficha.jeito]}` : `${texto.tipo} · Lembrança do caçador · ${DO_JEITO.toque}`),
      no('p', {}, texto.faz),
      no('p', { classe: 'truque' }, texto.truque),
      no('ul', {}, ...(eu ? precoEEspera(eu, id) : []).map((linha) => no('li', {}, linha)),
        no('li', {}, armas ? `Combina com ${armas.map((a) => NOMES_DAS_ARMAS[a].toLowerCase()).join(' e ')}` : 'Combina com qualquer arma'),
        ...(gruposDe(id).length > 0 ? [no('li', {}, `Na teia, conta como ${gruposDe(id).map((g) => NOMES_DOS_GRUPOS[g]).join(' e ')}`)] : []),
        ...(ehGrande(id) ? [no('li', {}, 'É grande: só cabe na tecla Q')] : [])),
    );
  }

  // --- Mexer ------------------------------------------------------------------------------------------

  function escolherConjunto(n: 1 | 2 | 3): void {
    conjunto = n;
    avisar('');
    mostrar();
  }
  function escolherLugar(lugar: BotaoDePoder): void {
    botaoEscolhido = lugar;
    avisar('');
    mostrar();
  }
  const tirar = (lugar: BotaoDePoder) => void (cinto()[lugar] && mandar(porNoBotao(cinto(), lugar, undefined)));

  /** O clique põe na tecla escolhida. Um grande vai sempre para a dele, e quem não é grande nunca vai para lá. */
  function clicar(id: Escolha): Promise<void> | void {
    if (ehGrande(id)) return por(id, BOTAO_GRANDE);
    if (botaoEscolhido !== BOTAO_GRANDE) return por(id, botaoEscolhido);
    return por(id, LUGARES.find((lugar) => lugar !== BOTAO_GRANDE && !cinto()[lugar]) ?? 'principal');
  }

  function por(id: Escolha, lugar: BotaoDePoder): Promise<void> | void {
    const arma = equipamento()?.arma;
    if (!poderes || !arma) return;
    ver(id);
    const problema = problemaNoBotao(id, lugar, arma, poderes.achados);
    if (problema) return avisar(problema);
    botaoEscolhido = lugar;
    return mandar(porNoBotao(cinto(), lugar, id));
  }

  async function mandar(novo: Cinto): Promise<void> {
    const arma = equipamento()?.arma;
    if (!poderes || !arma) return;
    const problema = porQueNao() ?? problemaDoCinto(novo, arma, poderes.achados);
    if (problema) return avisar(problema);
    avisar('');
    const pedido = { conjunto, cinto: novo };
    pedindo = pedido;
    mostrar();
    const resposta = await pedir({ tipo: 'escolher', ...pedido });
    // A resposta pode chegar antes dos poderes novos: enquanto isso vale o que foi pedido
    if (!resposta.ok) {
      if (pedindo === pedido) pedindo = undefined;
      avisar(resposta.porque);
      mostrar();
    }
  }

  // --- Abrir e fechar -----------------------------------------------------------------------------------

  function abrir(): void {
    if (!elemento.hidden) return;
    aoAbrir();
    esconderCartao();
    conjunto = jogador()?.conjunto ?? 1;
    vendo = undefined;
    elemento.hidden = false;
    avisar(porQueNao() ?? '');
    mostrar();
  }
  function fechar(): void {
    if (elemento.hidden) return;
    elemento.hidden = true;
    // Sem isto, o Espaço da luta apertaria um botão escondido
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  function aoApertar(e: KeyboardEvent): void {
    if (e.code === 'Escape' || e.code === 'KeyP') return fechar();
    if (e.repeat) return;
    const lugar = DA_TECLA[e.code];
    if (lugar && vendo) return void por(vendo, lugar);
    const numero = Number(/^Digit([123])$/.exec(e.code)?.[1]);
    if (numero) escolherConjunto(numero as 1 | 2 | 3);
  }
  // Na captura, antes do resto do jogo: com a janela aberta, E escolhe e não luta
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (elemento.hidden) {
      if (e.code !== 'KeyP' || e.repeat || e.target instanceof HTMLInputElement || bloqueada()) return;
      e.preventDefault();
      return abrir();
    }
    e.stopPropagation();
    aoApertar(e);
  }, true);
  achar('.fechar').addEventListener('click', fechar);
  botao.addEventListener('click', () => {
    botao.blur();
    if (!bloqueada()) abrir();
  });

  // --- Achou um poder -----------------------------------------------------------------------------------

  let fila: Escolha[] = [];
  let espera = 0;
  function esconderCartao(): void {
    fila = [];
    clearTimeout(espera);
    cartao.hidden = true;
  }
  function mostrarCartao(): void {
    const id = fila.shift();
    cartao.hidden = !id;
    if (!id) return;
    cartao.style.setProperty('--cor', corDe(id));
    cartao.replaceChildren(
      icone(id),
      no('div', {}, no('small', {}, 'Você achou um poder'), no('strong', {}, nomeDaEscolha(id)), no('p', {}, TEXTOS_DOS_PODERES[id]?.faz ?? ''), no('p', { classe: 'como' }, no('kbd', {}, 'P'), ' para pôr em uma tecla')),
    );
    // Três lembranças juntas não podem tapar a tela por vinte segundos
    espera = window.setTimeout(mostrarCartao, fila.length > 0 ? MOSTRA_O_ACHADO / 2 : MOSTRA_O_ACHADO);
  }

  return {
    get aberta() {
      return !elemento.hidden;
    },
    luzes: () => faltam,
    receber(novos) {
      const antes = poderes;
      poderes = novos;
      faltam = LUZES.filter(({ poder }) => !novos.achados.includes(poder));
      pedindo = undefined;
      if (antes) {
        fila.push(...novos.achados.filter((id) => !antes.achados.includes(id)));
        if (fila.length > 0 && cartao.hidden && elemento.hidden) mostrarCartao();
      }
      if (!elemento.hidden) mostrar();
    },
    abrir,
    fechar,
  };
}
