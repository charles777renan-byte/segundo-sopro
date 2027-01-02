import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import { NOMES_DOS_GRUPOS } from '@segundo-sopro/arvore';
import {
  DA_CORRENTE, DO_JEITO, LUZES, PODERES_DE_ACHAR, porNoBotao, problemaDoCinto, problemaNoBotao, TEXTOS_DOS_PODERES,
  type Luz, type PedidoDosPoderes, type PoderesDaConta,
} from '@segundo-sopro/historia';
import type { NumeroDoConjunto, Resposta } from '@segundo-sopro/itens';
import {
  ARMA_DA_HABILIDADE, BOTAO_GRANDE, combina, ehGrande, ehPoder, fichaDoPoder, gruposDe, habilidadeDoBotao, HABILIDADES_VEM_DA_PECA, nomeDaEscolha, SEM_CINTO,
  type BotaoDePoder, type Cinto, type Conjuntos, type Corrente, type Escolha, type Jogador, type TipoDeArma,
} from '@segundo-sopro/sim';
import { no } from '../bolsa/pecas.ts';
import { nomeDaArma } from '../bolsa/textos.ts';
import { precoEEspera } from '../interface/situacao.ts';
import { arrastavel, comCartao, criarFolha, escolha, esconderCartao, figura, gesto, largarFoco, tecla, teclaSolta } from './comum.ts';
import { pistaCurta } from './contas.ts';

// A janela dos poderes, na tecla P. Em cima, a barra como ela é na luta; embaixo, os seus primeiro e, depois,
// os que faltam, com o lugar onde procurar. Ela mostra e pede; quem guarda e decide é o servidor.

/** Na mesma ordem da barra da luta. */
const LUGARES: readonly (readonly [BotaoDePoder, string])[] = [['principal', 'Direito'], [BOTAO_GRANDE, 'Q'], ['peito', 'E'], ['elmo', 'R'], ['quarto', 'C']];
const DA_TECLA: Readonly<Record<string, BotaoDePoder>> = { KeyQ: 'suprema', KeyE: 'peito', KeyR: 'elmo', KeyC: 'quarto' };
/** Com a janela aberta, estas continuam sendo das outras janelas. O resto é dela ou de ninguém. */
const DE_OUTRA_JANELA: readonly string[] = ['KeyB', 'KeyT', 'KeyJ', 'KeyM', 'KeyO'];
const NOMES_DAS_ARMAS: Readonly<Record<TipoDeArma, string>> = { espada: 'espada', arco: 'arco', cajado: 'cajado' };
const MOSTRA_O_ACHADO = 7000;
type Mostrar = 'todos' | 'servem' | Corrente;

export interface JanelaDosPoderes {
  readonly aberta: boolean;
  /** Nas teclas do conjunto em uso há lugar vazio, e um poder que serve nele. */
  readonly temLugar: boolean;
  /** As luzes que guardam um poder que falta aprender, em todos os mapas. */
  luzes(): readonly Luz[];
  receber(poderes: PoderesDaConta): void;
  /** Já com uma tecla escolhida, se alguém clicou na casa vazia da barra. */
  abrir(botao?: BotaoDePoder): void;
  fechar(): void;
}

export function criarPoderes(onde: HTMLElement, cartao: HTMLElement, icones: Readonly<Record<string, string>>, { pedir, porQueNao, bloqueada, jogador, conjuntos, aoAbrir }: {
  pedir(pedido: PedidoDosPoderes): Promise<Resposta>;
  /** Por que não dá para trocar agora. Olhar dá sempre. */
  porQueNao(): string | undefined;
  bloqueada(): boolean;
  jogador(): Jogador | undefined;
  conjuntos(): Conjuntos | undefined;
  aoAbrir(): void;
}): JanelaDosPoderes {
  let poderes: PoderesDaConta | undefined;
  let conjunto: NumeroDoConjunto = 1;
  let lugar: BotaoDePoder = 'principal';
  let mostrar: Mostrar = 'todos';
  let vendo: Escolha | undefined;
  let faltam: readonly Luz[] = [];
  /** O que foi pedido e ainda não voltou: o clique seguinte já conta com ele. */
  let pedindo: { conjunto: NumeroDoConjunto; cinto: Cinto } | undefined;
  const fechar = (): void => {
    if (raiz.hidden) return;
    raiz.hidden = true;
    vendo = undefined;
    esconderCartao();
    largarFoco();
  };
  const { raiz, cabeca, corpo } = criarFolha('poderes-novos', 'Poderes', 'P', fechar);
  raiz.hidden = true;
  onde.append(raiz);
  const quantos = no('span', { classe: 'quantos-novo' });
  const recado = no('p', { classe: 'recado-novo' });
  recado.setAttribute('role', 'alert');
  cabeca.querySelector('h1')!.after(quantos, recado);

  const corDe = (id: Escolha): string => (ehPoder(id) ? CORES_DA_CORRENTE[fichaDoPoder(id).corrente][3] : '#cdbb97');
  const equipamento = () => conjuntos()?.[conjunto - 1]?.equipamento;
  const cinto = (): Cinto => (pedindo?.conjunto === conjunto ? pedindo.cinto : (poderes?.cintos[conjunto - 1] ?? SEM_CINTO));
  const tem = (id: Escolha): boolean => poderes?.achados.includes(id) === true;
  const ondeEsta = (id: Escolha) => LUGARES.find(([b]) => cinto()[b] === id);
  const primeiroLivre = () => LUGARES.find(([b]) => b !== BOTAO_GRANDE && !cinto()[b])?.[0];
  const serve = (id: Escolha): boolean => {
    const roupa = equipamento();
    return roupa === undefined || combina(id, roupa.arma);
  };
  const daPeca = (botao: BotaoDePoder): Escolha | undefined => {
    const roupa = equipamento();
    return HABILIDADES_VEM_DA_PECA && roupa && botao !== 'quarto' ? habilidadeDoBotao(roupa, botao) : undefined;
  };
  const avisar = (texto: string): void => void (recado.textContent = texto);

  // --- Mexer -----------------------------------------------------------------------------------------

  /** Um grande só cabe no Q, e quem clica quer isso mesmo: não é erro. */
  const lugarCerto = (id: Escolha, botao: BotaoDePoder): BotaoDePoder => (ehGrande(id) ? BOTAO_GRANDE : botao === BOTAO_GRANDE ? (primeiroLivre() ?? 'principal') : botao);

  function por(id: Escolha, botao: BotaoDePoder): void {
    const arma = equipamento()?.arma;
    if (!poderes || !arma) return;
    const certo = lugarCerto(id, botao);
    const problema = problemaNoBotao(id, certo, arma, poderes.achados);
    if (problema) return avisar(problema);
    void mandar(porNoBotao(cinto(), certo, id), () => (lugar = primeiroLivre() ?? certo));
  }
  function tirar(botao: BotaoDePoder): void {
    if (cinto()[botao]) void mandar(porNoBotao(cinto(), botao, undefined), () => (lugar = botao));
  }
  async function mandar(novo: Cinto, depois: () => void): Promise<void> {
    const arma = equipamento()?.arma;
    if (!poderes || !arma) return;
    const problema = porQueNao() ?? problemaDoCinto(novo, arma, poderes.achados);
    if (problema) return avisar(problema);
    avisar('');
    const pedido = { conjunto, cinto: novo };
    pedindo = pedido;
    depois();
    desenhar();
    const resposta = await pedir({ tipo: 'escolher', ...pedido });
    // A resposta pode chegar antes dos poderes novos: enquanto isso vale o que foi pedido
    if (resposta.ok) return;
    if (pedindo === pedido) pedindo = undefined;
    avisar(resposta.porque);
    desenhar();
  }

  // --- Mostrar ---------------------------------------------------------------------------------------

  function cartaoDe(id: Escolha): (Node | string | false)[] {
    const texto = TEXTOS_DOS_PODERES[id]!;
    if (!tem(id)) return [no('strong', {}, 'Ainda não achado'), no('p', { classe: 'dito' }, texto.tipo), no('p', {}, no('b', {}, 'Onde procurar: '), texto.onde)];
    const ficha = ehPoder(id) ? fichaDoPoder(id) : undefined;
    const daArma = ehPoder(id) ? undefined : ARMA_DA_HABILIDADE[id];
    const armas = daArma ? [daArma] : ficha?.armas;
    const eu = jogador();
    const titulo = no('strong', {}, nomeDaEscolha(id));
    titulo.style.color = corDe(id);
    const postoEm = ondeEsta(id);
    return [
      no('header', {}, figura(icones[id], 'grande'), no('div', {}, titulo, no('small', {}, `${texto.tipo}, ${ficha ? DA_CORRENTE[ficha.corrente] : 'Lembrança do caçador'}`), no('small', {}, ficha ? DO_JEITO[ficha.jeito] : DO_JEITO.toque))),
      no('p', {}, texto.faz),
      no('p', { classe: 'truque' }, texto.truque),
      no('ul', { classe: 'preco' },
        ...(eu ? precoEEspera(eu, id) : []).map((l) => no('li', {}, l)),
        serve(id) && no('li', {}, armas ? `Combina com ${armas.map((a) => NOMES_DAS_ARMAS[a]).join(' e ')}` : 'Combina com qualquer arma'),
        gruposDe(id).length > 0 && no('li', {}, `Na teia, conta como ${gruposDe(id).map((g) => NOMES_DOS_GRUPOS[g]).join(' e ')}`)),
      !serve(id) && no('p', { classe: 'pior solto' }, `Só combina com ${armas?.map((a) => NOMES_DAS_ARMAS[a]).join(' e ') ?? 'outra arma'}.`),
      no('footer', {}, postoEm ? gesto('Botão direito', `tira do ${postoEm[1]}`) : gesto('Clique', ehGrande(id) ? 'põe no Q, o lugar dos grandes' : 'põe na tecla marcada'), !ehGrande(id) && gesto('E R C', 'põe direto')),
    ];
  }

  const podeSoltar = (id: Escolha) => (alvo: HTMLElement): boolean => {
    const solta = alvo.dataset['solta'];
    return solta?.startsWith('tecla-') === true && (solta === `tecla-${BOTAO_GRANDE}`) === ehGrande(id) && cinto()[solta.slice(6) as BotaoDePoder] !== id;
  };
  const soltar = (id: Escolha) => (alvo: HTMLElement): void => por(id, alvo.dataset['solta']!.slice(6) as BotaoDePoder);

  function peca(id: Escolha): HTMLElement {
    const meu = tem(id);
    const em = ondeEsta(id);
    const marca = (sim: boolean) => (sim ? '' : undefined);
    const b = no('button', { classe: 'poder', chave: `poder-${id}`, rotulo: meu ? nomeDaEscolha(id) : `Ainda não achado. ${TEXTOS_DOS_PODERES[id]!.onde}`, dados: { falta: marca(!meu), serve: marca(serve(id)), posto: marca(em !== undefined), grande: marca(ehGrande(id)) } },
      no('span', { classe: 'casa-nova', dados: { raridade: 'vazia' } }, figura(meu ? icones[id] : undefined)), no('span', {}, meu ? nomeDaEscolha(id) : pistaCurta(TEXTOS_DOS_PODERES[id]!.onde)));
    b.style.setProperty('--cor', corDe(id));
    if (em) b.append(no('kbd', { classe: 'onde' }, em[1]));
    comCartao(b, () => ((vendo = id), cartaoDe(id)));
    b.addEventListener('pointerleave', () => b.isConnected && (vendo = undefined));
    b.addEventListener('click', () => (meu ? por(id, lugar) : avisar('')));
    b.addEventListener('contextmenu', () => em && tirar(em[0]));
    if (meu) arrastavel(b, () => icones[id]!, podeSoltar(id), soltar(id));
    return b;
  }

  function vaga([botao, letra]: (typeof LUGARES)[number]): HTMLElement {
    const escolhido = cinto()[botao] ?? undefined;
    const id = escolhido ?? daPeca(botao);
    const b = no('button', { classe: 'vaga', chave: `vaga-${botao}`, dados: { solta: `tecla-${botao}`, grande: botao === BOTAO_GRANDE ? '' : undefined }, aoClicar: () => ((lugar = botao), desenhar()), rotulo: `${letra}: ${id ? nomeDaEscolha(id) : 'livre'}` },
      no('span', { classe: 'casa-nova', dados: { raridade: 'vazia' } }, figura(id ? icones[id] : undefined)), tecla(letra), no('strong', {}, id ? nomeDaEscolha(id) : 'Livre'), no('small', {}, botao === BOTAO_GRANDE ? 'poder grande' : ''));
    b.setAttribute('aria-pressed', String(botao === lugar));
    if (id) comCartao(b, () => cartaoDe(id));
    if (escolhido) {
      b.addEventListener('contextmenu', () => tirar(botao));
      arrastavel(b, () => icones[escolhido]!, podeSoltar(escolhido), soltar(escolhido));
    }
    return b;
  }

  function desenhar(): void {
    const roupas = conjuntos();
    if (raiz.hidden || !poderes || !roupas) return;
    const comFoco = document.activeElement instanceof HTMLElement && raiz.contains(document.activeElement) ? document.activeElement.dataset['chave'] : undefined;
    quantos.textContent = `${PODERES_DE_ACHAR.filter(tem).length} de ${PODERES_DE_ACHAR.length} achados`;
    const armas = roupas.map(({ equipamento: roupa }, i) => {
      const n = (i + 1) as NumeroDoConjunto;
      const b = no('button', { classe: 'aba-nova', chave: `conjunto-${n}`, aoClicar: () => verConjunto(n), rotulo: `Conjunto ${n}: ${nomeDaArma(roupa)}` }, figura(icones[roupa.arma]), tecla(String(n)));
      b.setAttribute('aria-pressed', String(n === conjunto));
      if (n === jogador()?.conjunto) b.append(no('small', {}, 'em uso'));
      return b;
    });
    const passa = (id: Escolha): boolean => mostrar === 'todos' || (mostrar === 'servem' ? serve(id) : ehPoder(id) && fichaDoPoder(id).corrente === mostrar);
    const ordem = (a: Escolha, b: Escolha): number => Number(serve(b)) - Number(serve(a)) || Number(ehPoder(b)) - Number(ehPoder(a));
    const visiveis = PODERES_DE_ACHAR.filter(passa);
    const [seus, resto] = [visiveis.filter(tem).sort(ordem), visiveis.filter((id) => !tem(id))];
    const filtros: (readonly [Mostrar, string])[] = [['todos', 'Todos'], ['servem', `Servem com ${nomeDaArma(equipamento()!)}`], ...(Object.entries(DA_CORRENTE) as [Corrente, string][])];
    const rolagem = corpo.querySelector('.rola')?.scrollTop ?? 0;
    corpo.replaceChildren(
      no('div', { classe: 'alto-dos-poderes' }, no('div', { classe: 'abas-novas' }, ...armas), no('div', { classe: 'vagas' }, ...LUGARES.map(vaga))),
      no('div', { classe: 'linha-nova' }, escolha<Mostrar>('Mostrar', filtros, mostrar, (v) => ((mostrar = v), desenhar()))),
      no('div', { classe: 'rola' },
        seus.length > 0 && no('h2', {}, `Seus poderes (${seus.length})`), no('div', { classe: 'dos-poderes' }, ...seus.map(peca)),
        resto.length > 0 && no('h2', {}, `Para achar (${resto.length})`), no('div', { classe: 'dos-poderes' }, ...resto.map(peca))),
    );
    corpo.querySelector('.rola')!.scrollTop = rolagem;
    esconderCartao();
    if (comFoco) corpo.querySelector<HTMLElement>(`[data-chave="${comFoco}"]`)?.focus({ preventScroll: true });
  }
  function verConjunto(n: NumeroDoConjunto): void {
    conjunto = n;
    avisar('');
    desenhar();
  }

  // --- Abrir e fechar --------------------------------------------------------------------------------

  function abrir(botao?: BotaoDePoder): void {
    if (!raiz.hidden || bloqueada()) return;
    aoAbrir();
    esconderAchado();
    conjunto = jogador()?.conjunto ?? 1;
    lugar = botao ?? primeiroLivre() ?? 'principal';
    raiz.hidden = false;
    avisar(porQueNao() ?? '');
    desenhar();
  }
  // Na captura, antes do resto do jogo: com a janela aberta, E escolhe e não luta
  addEventListener('keydown', (e) => {
    if (!teclaSolta(e)) return;
    if (raiz.hidden) {
      if (e.code === 'KeyP' && !e.repeat) abrir();
      return;
    }
    if (DE_OUTRA_JANELA.includes(e.code)) return;
    if (e.code === 'Tab' || ((e.code === 'Space' || e.code === 'Enter') && e.target instanceof HTMLButtonElement)) return;
    e.stopPropagation();
    if (e.code === 'Escape' || e.code === 'KeyP') return fechar();
    if (e.repeat) return;
    const numero = Number(/^Digit([123])$/.exec(e.code)?.[1]);
    if (numero) return verConjunto(numero as NumeroDoConjunto);
    const botao = DA_TECLA[e.code];
    if (!botao) return;
    if (vendo && tem(vendo)) por(vendo, botao);
    else ((lugar = botao), desenhar());
  }, true);

  // --- Achou um poder --------------------------------------------------------------------------------

  let fila: Escolha[] = [];
  let espera = 0;
  function esconderAchado(): void {
    fila = [];
    clearTimeout(espera);
    cartao.hidden = true;
  }
  function mostrarAchado(): void {
    const id = fila.shift();
    cartao.hidden = !id;
    if (!id) return;
    cartao.style.setProperty('--cor', corDe(id));
    cartao.replaceChildren(
      figura(icones[id]),
      no('div', {}, no('small', {}, 'Você achou um poder'), no('strong', {}, nomeDaEscolha(id)), no('p', {}, TEXTOS_DOS_PODERES[id]?.faz ?? ''), no('p', { classe: 'como' }, tecla('P'), ' para pôr em uma tecla')),
    );
    // Três lembranças juntas não podem tapar a tela por vinte segundos
    espera = window.setTimeout(mostrarAchado, fila.length > 0 ? MOSTRA_O_ACHADO / 2 : MOSTRA_O_ACHADO);
  }

  return {
    get aberta() {
      return !raiz.hidden;
    },
    get temLugar() {
      const eu = jogador();
      const meu = eu && poderes?.cintos[eu.conjunto - 1];
      const arma = eu?.equipamento.arma;
      if (!meu || !arma) return false;
      const postos = Object.values(meu);
      return LUGARES.some(([b]) => !meu[b] && poderes!.achados.some((id) => !postos.includes(id) && problemaNoBotao(id, b, arma, poderes!.achados) === undefined));
    },
    luzes: () => faltam,
    receber(novos) {
      const antes = poderes;
      poderes = novos;
      faltam = LUZES.filter(({ poder }) => !novos.achados.includes(poder));
      pedindo = undefined;
      if (antes) {
        fila.push(...novos.achados.filter((id) => !antes.achados.includes(id)));
        if (fila.length > 0 && cartao.hidden && raiz.hidden) mostrarAchado();
      }
      desenhar();
    },
    abrir,
    fechar,
  };
}
