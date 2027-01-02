import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import { DA_CORRENTE, DO_JEITO, PODERES_DE_ACHAR, TEXTOS_DOS_PODERES } from '@segundo-sopro/historia';
import { conjuntosDaConta, type NumeroDoConjunto } from '@segundo-sopro/itens';
import { BOTAO_GRANDE, combina, ehGrande, ehPoder, fichaDoPoder, nomeDaEscolha, type BotaoDePoder, type Corrente, type Escolha, type Jogador } from '@segundo-sopro/sim';
import { no } from '../bolsa/pecas.ts';
import { nomeDaArma } from '../bolsa/textos.ts';
import { precoEEspera } from '../interface/situacao.ts';
import type { JanelaNova } from './bolsa.ts';
import { arrastavel, comCartao, criarFolha, escolha, esconderCartao, figura, gesto, tecla } from './comum.ts';
import { pistaCurta, porNoBotao, type Exemplo } from './dados.ts';

// Os poderes: em cima, a barra como ela é na luta; embaixo, os seus primeiro e, depois, os que faltam, com a pista.

/** Na mesma ordem da barra da luta. */
const LUGARES: readonly (readonly [BotaoDePoder, string, string])[] = [['principal', 'Direito', 'direito'], ['suprema', 'Q', 'Q'], ['peito', 'E', 'E'], ['elmo', 'R', 'R'], ['quarto', 'C', 'C']];
const DA_TECLA: Readonly<Record<string, BotaoDePoder>> = { KeyQ: 'suprema', KeyE: 'peito', KeyR: 'elmo', KeyC: 'quarto' };
type Mostrar = 'todos' | 'servem' | Corrente;

export function criarPoderes(onde: HTMLElement, exemplo: Exemplo, icones: Readonly<Record<string, string>>, { emUso, jogador, aviso, aoFechar }: {
  emUso(): NumeroDoConjunto;
  jogador(): Jogador;
  aviso(texto: string): void;
  aoFechar(): void;
}): JanelaNova & { abrirEm(botao: BotaoDePoder): void } {
  let conjunto: NumeroDoConjunto = 1;
  let lugar: BotaoDePoder = 'principal';
  let mostrar: Mostrar = 'todos';
  let vendo: Escolha | undefined;
  const fechar = (): void => {
    if (raiz.hidden) return;
    raiz.hidden = true;
    esconderCartao();
    aoFechar();
  };
  const { raiz, cabeca, corpo } = criarFolha('poderes-novos', 'Poderes', 'P', fechar);
  raiz.hidden = true;
  onde.append(raiz);
  const quantos = no('span', { classe: 'quantos-novo' });
  cabeca.querySelector('h1')!.after(quantos);

  const corDe = (id: Escolha): string => (ehPoder(id) ? CORES_DA_CORRENTE[fichaDoPoder(id).corrente][3] : '#cdbb97');
  const equipamento = () => conjuntosDaConta(exemplo.conta)[conjunto - 1]!.equipamento;
  const cinto = () => exemplo.poderes.cintos[conjunto - 1]!;
  const tem = (id: Escolha): boolean => exemplo.poderes.achados.includes(id);
  const ondeEsta = (id: Escolha) => LUGARES.find(([b]) => cinto()[b] === id);

  function por(id: Escolha, botao: BotaoDePoder): void {
    // Um grande só cabe no Q, e quem clica quer isso mesmo: não é erro
    const certo = ehGrande(id) ? BOTAO_GRANDE : botao === BOTAO_GRANDE ? (LUGARES.find(([b]) => b !== BOTAO_GRANDE && !cinto()[b])?.[0] ?? 'principal') : botao;
    const resposta = exemplo.escolherPoderes({ tipo: 'escolher', conjunto, cinto: porNoBotao(cinto(), certo, id) });
    if (!resposta.ok) return aviso(resposta.porque);
    lugar = LUGARES.find(([b]) => b !== BOTAO_GRANDE && !cinto()[b])?.[0] ?? certo;
    desenhar();
  }
  const tirar = (botao: BotaoDePoder): void => {
    exemplo.escolherPoderes({ tipo: 'escolher', conjunto, cinto: porNoBotao(cinto(), botao, undefined) });
    lugar = botao;
    desenhar();
  };

  function cartaoDe(id: Escolha): (Node | string | false)[] {
    const texto = TEXTOS_DOS_PODERES[id]!;
    if (!tem(id)) return [no('strong', {}, 'Ainda não achado'), no('p', { classe: 'dito' }, texto.tipo), no('p', {}, no('b', {}, 'Onde procurar: '), texto.onde)];
    const ficha = ehPoder(id) ? fichaDoPoder(id) : undefined;
    const titulo = no('strong', {}, nomeDaEscolha(id));
    titulo.style.color = corDe(id);
    const postoEm = ondeEsta(id);
    return [
      no('header', {}, figura(icones[id], 'grande'), no('div', {}, titulo, no('small', {}, `${texto.tipo}${ficha ? `, ${DA_CORRENTE[ficha.corrente]}` : ''}`), no('small', {}, ficha ? DO_JEITO[ficha.jeito] : DO_JEITO.toque))),
      no('p', {}, texto.faz),
      no('p', { classe: 'truque' }, texto.truque),
      no('ul', { classe: 'preco' }, ...precoEEspera(jogador(), id).map((l) => no('li', {}, l))),
      !combina(id, equipamento().arma) && no('p', { classe: 'pior solto' }, `Não combina com ${nomeDaArma(equipamento())}.`),
      no('footer', {}, postoEm ? gesto('Botão direito', `tira do ${postoEm[1]}`) : gesto('Clique', ehGrande(id) ? 'põe no Q, o lugar dos grandes' : 'põe na tecla marcada'), !ehGrande(id) && gesto('E R C', 'põe direto')),
    ];
  }

  function peca(id: Escolha): HTMLElement {
    const meu = tem(id);
    const serve = combina(id, equipamento().arma);
    const em = ondeEsta(id);
    const nome = no('span', {}, meu ? nomeDaEscolha(id) : pistaCurta(TEXTOS_DOS_PODERES[id]!.onde));
    const b = no('button', { classe: 'poder', chave: `poder-${id}`, rotulo: meu ? nomeDaEscolha(id) : `Ainda não achado. ${TEXTOS_DOS_PODERES[id]!.onde}`, dados: { falta: meu ? undefined : '', serve: serve ? '' : undefined, posto: em ? '' : undefined, grande: ehGrande(id) ? '' : undefined } },
      no('span', { classe: 'casa-nova', dados: { raridade: 'vazia' } }, figura(icones[id])), nome);
    b.style.setProperty('--cor', corDe(id));
    if (em) b.append(no('kbd', { classe: 'onde' }, em[1]));
    comCartao(b, () => ((vendo = id), cartaoDe(id)));
    b.addEventListener('pointerleave', () => (vendo = undefined));
    b.addEventListener('click', () => (meu ? por(id, lugar) : aviso(TEXTOS_DOS_PODERES[id]!.onde)));
    b.addEventListener('contextmenu', (e) => (e.preventDefault(), em && tirar(em[0])));
    if (meu) arrastavel(b, () => icones[id]!, (alvo) => alvo.dataset['solta']?.startsWith('tecla-') === true && (alvo.dataset['solta'] === `tecla-${BOTAO_GRANDE}`) === ehGrande(id), (alvo) => por(id, alvo.dataset['solta']!.slice(6) as BotaoDePoder));
    return b;
  }

  function desenhar(): void {
    if (raiz.hidden) return;
    const { achados } = exemplo.poderes;
    quantos.textContent = `${achados.length} de ${PODERES_DE_ACHAR.length} achados`;
    const armas = conjuntosDaConta(exemplo.conta).map((c, i) => {
      const n = (i + 1) as NumeroDoConjunto;
      const b = no('button', { classe: 'aba-nova', aoClicar: () => verConjunto(n), rotulo: `Conjunto ${n}: ${nomeDaArma(c.equipamento)}` }, figura(icones[c.equipamento.arma]), tecla(String(n)));
      b.setAttribute('aria-pressed', String(n === conjunto));
      if (n === emUso()) b.append(no('small', {}, 'em uso'));
      return b;
    });
    const barra = LUGARES.map(([botao, letra]) => {
      const id = cinto()[botao];
      const b = no('button', { classe: 'vaga', chave: `vaga-${botao}`, dados: { solta: `tecla-${botao}`, grande: botao === BOTAO_GRANDE ? '' : undefined }, aoClicar: () => ((lugar = botao), desenhar()), rotulo: `${letra}: ${id ? nomeDaEscolha(id) : 'livre'}` },
        no('span', { classe: 'casa-nova', dados: { raridade: 'vazia' } }, figura(id ? icones[id] : undefined)), tecla(letra), no('strong', {}, id ? nomeDaEscolha(id) : 'Livre'), no('small', {}, botao === BOTAO_GRANDE ? 'poder grande' : ''));
      b.setAttribute('aria-pressed', String(botao === lugar));
      if (id) {
        b.style.setProperty('--cor', corDe(id));
        comCartao(b, () => cartaoDe(id));
        b.addEventListener('contextmenu', (e) => (e.preventDefault(), tirar(botao)));
        arrastavel(b, () => icones[id]!, (alvo) => alvo !== b && alvo.dataset['solta']?.startsWith('tecla-') === true && (alvo.dataset['solta'] === `tecla-${BOTAO_GRANDE}`) === ehGrande(id), (alvo) => por(id, alvo.dataset['solta']!.slice(6) as BotaoDePoder));
      }
      return b;
    });
    const { arma } = equipamento();
    const passa = (id: Escolha): boolean => mostrar === 'todos' || (mostrar === 'servem' ? combina(id, arma) : ehPoder(id) && fichaDoPoder(id).corrente === mostrar);
    const ordem = (a: Escolha, b: Escolha): number => Number(combina(b, arma)) - Number(combina(a, arma)) || Number(ehPoder(b)) - Number(ehPoder(a));
    const visiveis = PODERES_DE_ACHAR.filter(passa);
    const seus = visiveis.filter(tem).sort(ordem);
    const faltam = visiveis.filter((id) => !tem(id));
    const rolagem = corpo.querySelector('.rola')?.scrollTop ?? 0;
    corpo.replaceChildren(
      no('div', { classe: 'alto-dos-poderes' }, no('div', { classe: 'abas-novas' }, ...armas), no('div', { classe: 'vagas' }, ...barra)),
      no('div', { classe: 'linha-nova' }, escolha<Mostrar>('Mostrar', [['todos', 'Todos'], ['servem', `Servem com ${nomeDaArma(equipamento())}`], ...(Object.entries(DA_CORRENTE) as [Corrente, string][])], mostrar, (v) => ((mostrar = v), desenhar()))),
      no('div', { classe: 'rola' },
        no('h2', {}, `Seus poderes (${seus.length})`), no('div', { classe: 'dos-poderes' }, ...seus.map(peca)),
        ...(faltam.length > 0 ? [no('h2', {}, `Para achar (${faltam.length})`), no('div', { classe: 'dos-poderes' }, ...faltam.map(peca))] : [])),
    );
    corpo.querySelector('.rola')!.scrollTop = rolagem;
    esconderCartao();
  }
  const verConjunto = (n: NumeroDoConjunto): void => {
    conjunto = n;
    desenhar();
  };
  addEventListener('keydown', (e) => {
    if (raiz.hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const numero = Number(/^Digit([123])$/.exec(e.code)?.[1]);
    if (numero) return verConjunto(numero as NumeroDoConjunto);
    const botao = DA_TECLA[e.code];
    if (!botao) return;
    if (vendo && tem(vendo)) por(vendo, botao);
    else ((lugar = botao), desenhar());
  });
  exemplo.aoMudar(desenhar);

  const abrir = (): void => {
    conjunto = emUso();
    raiz.hidden = false;
    lugar = LUGARES.find(([b]) => !cinto()[b])?.[0] ?? 'principal';
    desenhar();
  };
  return {
    get aberta() { return !raiz.hidden; },
    abrir,
    abrirEm(botao) {
      abrir();
      lugar = botao;
      desenhar();
    },
    fechar,
    atualizar: () => {},
  };
}
