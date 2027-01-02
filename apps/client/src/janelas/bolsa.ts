import {
  armaduraDe, BASES, custoDeConsertar, defesaDoItem, escreverAtributo, FAMOSAS, GRAUS, LOJA_DE_CONSUMIVEIS, LUGARES_FIXOS, LUGARES_NA_BOLSA, maestriaPedida, materialDoDesmanche, MATERIAIS, naBolsa, nivelDe, nomeDoItem,
  lugarDaMao, maosDaConta, pecasDaMao, podeVestir, pontosAte, RARIDADES, vestidosNoCorpo,
  type Conta, type Item, type Lugar, type LugarNoCorpo, type Pedido,
} from '@segundo-sopro/itens';
import { CONSUMIVEIS, outraMao, type IdDeConsumivel, type Mao } from '@segundo-sopro/sim';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { bonecosDoJogo, desenharBoneco, type Visual } from '../boneco/index.ts';
import type { ContaRemota } from '../bolsa/conta.ts';
import { no } from '../bolsa/pecas.ts';
import { comparar, desenhoDaPeca, escreverNumero, fichaDaMao, nomeDaRoupa, NOMES_DAS_FAMILIAS, NOMES_DOS_LUGARES, porCento } from '../bolsa/textos.ts';
import { arrastavel, comCartao, criarFolha, escolha, esconderCartao, figura, gesto, largarFoco, tecla, teclaSolta } from './comum.ts';
import { sorteDoAtributo, valeMais } from './contas.ts';
import { GASTA, type DesenhosDaInterface } from './hud.ts';

// Personagem e bolsa. Tudo o que se decide ali se resolve ali: ver se melhora, vestir, trancar e desmanchar.
// Ela mostra a conta e pede; quem decide é o servidor.

type Filtro = 'tudo' | 'arma' | 'armadura' | 'acessorio' | 'quebrada';
type Ordem = 'novas' | 'melhora' | 'raridade' | 'lugar';
const FILTROS: readonly (readonly [Filtro, string])[] = [['tudo', 'Tudo'], ['arma', 'Armas'], ['armadura', 'Armaduras'], ['acessorio', 'Acessórios'], ['quebrada', 'Quebradas']];
const ORDENS: readonly (readonly [Ordem, string])[] = [['novas', 'Mais novas'], ['melhora', 'O que melhora'], ['raridade', 'Raridade'], ['lugar', 'Lugar no corpo']];
const PESO_DA_RARIDADE = { comum: 0, incomum: 1, rara: 2 } as const;
const ESQUERDA: readonly Lugar[] = ['elmo', 'peito', 'botas'];
const DIREITA: readonly Lugar[] = ['capa', 'amuleto', 'anel'];
const COM_A_GORETE = 'Desmanchar é com a Gorete, na oficina de Halmere. Chegue perto dela.';
/** Quadros por segundo de quem só respira. */
const RESPIRO = 5;
/** De frente, um pouco virado para a direita. */
const DE_FRENTE = 1;

export interface JanelaDaBolsa {
  readonly aberta: boolean;
  /** A arma que está na mão, a cada quadro: é com ela que a bolsa compara. */
  usar(mao: Mao): void;
  abrir(): void;
  fechar(): void;
  /** Chamar em cada quadro: o personagem respira, mesmo com o jogo parado. */
  atualizar(segundos: number): void;
}

export function criarBolsa(onde: HTMLElement, remota: ContaRemota, desenhos: DesenhosDaInterface, { visual, aviso, aoAbrir, bloqueada, naOficina, trocar }: {
  /** Como a pessoa fica com uma das armas. Vazio até o servidor dizer. */
  visual(mao: Mao): Visual | undefined;
  aviso(texto: string): void;
  aoAbrir(): void;
  bloqueada(): boolean;
  /** A Gorete está por perto: só com ela se desmancha. */
  naOficina(): boolean;
  /** Troca a arma da mão pela reserva, como a tecla da luta. */
  trocar(): void;
}): JanelaDaBolsa {
  let conta!: Conta;
  let mao: Mao = 1;
  let filtro: Filtro = 'tudo';
  let ordem: Ordem = 'novas';
  let busca = '';
  let soMelhora = false;
  /** Escolhendo várias peças para desmanchar. */
  let marcando: Set<number> | undefined;
  let confirmar: number | 'varias' | undefined;
  let sob: Item | undefined;
  let giro = DE_FRENTE;
  let relogio = 0;
  let ocupado = false;
  const fechar = (): void => {
    if (raiz.hidden) return;
    raiz.hidden = true;
    marcando = confirmar = sob = undefined;
    if (conta.itens.some(({ nova }) => nova)) void remota.pedir({ tipo: 'vistas' });
    esconderCartao();
    largarFoco();
  };
  const boneco = criarFolha('personagem', 'Personagem', 'B', fechar);
  const bolsa = criarFolha('mochila', 'Bolsa', 'B', fechar);
  const raiz = no('div', { classe: 'bolsa-nova' }, boneco.raiz, bolsa.raiz);
  raiz.hidden = true;
  onde.append(raiz);

  // A grade nasce de novo a cada mudança, e a página demora a saber que o mouse já está em cima dela
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', ({ clientX, clientY }) => void Object.assign(mouse, { x: clientX, y: clientY }));

  const tela = no('canvas', { classe: 'corpo-inteiro', rotulo: 'O seu personagem. Arraste para virar.' });
  [tela.width, tela.height] = [92, 88];
  tela.addEventListener('pointerdown', (e) => {
    const [x0, g0] = [e.clientX, giro];
    const mover = (m: PointerEvent): void => void (giro = (((g0 + Math.round((m.clientX - x0) / 28)) % 8) + 8) % 8);
    addEventListener('pointermove', mover);
    addEventListener('pointerup', () => removeEventListener('pointermove', mover), { once: true });
  });

  let desenhado = '';
  let folha: FolhaAnimada | undefined;
  let daFolha: Visual | undefined;
  function desenharCorpo(): void {
    const agora = visual(mao);
    if (!agora) return;
    // Enquanto a roupa nova não fica pronta, continua a antiga
    if (agora !== daFolha) {
      const nova = bonecosDoJogo().pedir(agora);
      if (nova) [folha, daFolha, desenhado] = [nova, agora, ''];
    }
    if (!folha) return;
    const quadro = Math.floor(relogio * RESPIRO) % folha.animacoes['parado']![1]!;
    const chave = `${giro} ${quadro}`;
    if (chave === desenhado) return;
    desenhado = chave;
    desenharBoneco(tela, folha, { direcao: giro, quadro, zoom: 1 });
  }

  const pedir = async (pedido: Pedido, feito?: string): Promise<void> => {
    if (ocupado) return;
    ocupado = true;
    const resposta = await remota.pedir(pedido);
    ocupado = false;
    if (!resposta.ok) aviso(resposta.porque);
    else if (feito) aviso(feito);
  };
  const ehArma = (item: Item): boolean => BASES[item.base]!.lugar === 'arma';
  /** Com a reserva vazia, uma arma nova vai para ela: é melhor do que tirar a da mão. */
  const maoPara = (item: Item): Mao => (ehArma(item) && conta.vestidos.segunda === undefined ? 2 : mao);
  const vestir = (item: Item, qual = maoPara(item)): void => void pedir({ tipo: 'vestir', mao: qual, item: item.id });
  const podeTirar = (item: Item): boolean => (ehArma(item) ? conta.vestidos.segunda !== undefined : !(LUGARES_FIXOS as readonly Lugar[]).includes(BASES[item.base]!.lugar));
  const trancar = (item: Item): void => {
    void pedir({ tipo: 'trancar', item: item.id, trancada: !item.trancada });
  };
  const render = (itens: readonly Item[]): Record<string, number> => {
    const soma: Record<string, number> = {};
    for (const i of itens) for (const [id, q] of Object.entries(materialDoDesmanche(i))) soma[id] = (soma[id] ?? 0) + q;
    return soma;
  };
  const desmanchar = (item: Item): void => {
    if (!naOficina()) return aviso(COM_A_GORETE);
    if (item.trancada) return aviso('Ela está trancada. Aperte L para destrancar.');
    // Comum vai direto; o resto pede a mesma tecla outra vez
    if (item.raridade !== 'comum' && confirmar !== item.id) {
      confirmar = item.id;
      return desenhar();
    }
    confirmar = undefined;
    void pedir({ tipo: 'desmanchar', item: item.id }, `Rendeu ${escreverRendimento(render([item]))}`);
  };
  const escreverRendimento = (r: Record<string, number>) => Object.entries(r).map(([id, q]) => `${q} ${MATERIAIS[id]!.nome}`).join(', ');

  // --- O cartão da peça ------------------------------------------------------------------------------

  function cartaoDe(item: Item): (Node | string | false)[] {
    const { lugar, grau } = BASES[item.base]!;
    const noCorpo = vestidosNoCorpo(conta).has(item.id);
    const naReserva = conta.vestidos[lugarDaMao(outraMao(mao))] === item.id;
    const atual = pecasDaMao(conta, mao)[lugar];
    const paraReserva = maoPara(item) !== mao;
    const feitio = armaduraDe(BASES[item.base]!);
    const pedida = maestriaPedida(item);
    const nivel = pedida ? nivelDe(conta.maestrias[pedida.familia]) : 0;
    const mudancas = noCorpo && !naReserva ? [] : comparar(conta, mao, { ...item, quebrada: false });
    const lembranca = FAMOSAS.find(({ nome }) => nome === item.famosa)?.lembranca;
    const gasta = item.durabilidade / item.durabilidadeMaxima;
    return [
      no('header', { dados: { raridade: item.raridade } },
        casaDe(item, false), no('div', {}, no('strong', {}, nomeDoItem(item)), no('small', {}, `${NOMES_DOS_LUGARES[lugar]}, Grau ${GRAUS[grau].romano}, ${RARIDADES[item.raridade].nome.toLowerCase()}`))),
      feitio !== undefined && no('p', {}, `Resistência ${porCento(defesaDoItem(item) / 100)}`),
      item.quebrada && no('p', { classe: 'quebrou' }, figura(desenhos.sinais['martelo'], 'sinal'), 'Quebrada. Gorete restaura em Halmere.'),
      item.atributos.length > 0 && no('ul', { classe: 'atributos' }, ...item.atributos.map((a) => {
        const { parte, de, ate } = sorteDoAtributo(item, a);
        const barra = no('i');
        barra.style.setProperty('--parte', String(parte));
        return no('li', {}, no('span', {}, escreverAtributo(a)), no('small', {}, `de ${escreverNumero(de)} a ${escreverNumero(ate)}`), barra);
      })),
      item.qualidade > 0 && no('p', { classe: 'dito' }, `Qualidade do artesão +${porCento(item.qualidade)}`),
      feitio !== undefined && no('p', { classe: 'efeito' }, no('b', {}, feitio.nome), ` ${feitio.efeito}`),
      mudancas.length > 0 && no('div', { classe: 'troca' },
        no('small', {}, atual ? `${item.quebrada ? 'Depois de restaurada, no' : 'No'} lugar de ${nomeDoItem(atual)}` : 'Nesse lugar não há nada'),
        ...mudancas.map(({ nome, de, para, melhor }) => no('p', { classe: melhor ? 'melhor' : 'pior' }, no('span', {}, nome), no('b', {}, `${de} › ${para}`)))),
      noCorpo && no('p', { classe: 'dito' }, naReserva ? 'Na reserva.' : lugar === 'arma' ? 'Na sua mão.' : 'Você está usando.'),
      !item.quebrada && gasta < 1 && no('p', { classe: gasta < GASTA ? 'pior solto' : 'dito' }, item.durabilidade === 0 ? 'Gasta: vale metade até consertar.' : `Durabilidade ${item.durabilidade} de ${item.durabilidadeMaxima}`),
      pedida !== undefined && nivel < pedida.nivel && no('p', { classe: 'pior solto' }, `Pede Maestria ${pedida.nivel} de ${NOMES_DAS_FAMILIAS[pedida.familia]}. A sua é ${nivel}.`),
      lembranca !== undefined && no('p', { classe: 'lembranca' }, lembranca),
      confirmar === item.id
        ? no('footer', { classe: 'certeza' }, no('span', {}, `Desmanchar rende ${escreverRendimento(render([item]))}. Não tem volta.`), gesto('X', 'de novo para desmanchar'))
        : no('footer', {},
          !noCorpo && !item.quebrada && podeVestir(item, conta.maestrias) && gesto('Botão direito', lugar !== 'arma' ? 'veste' : paraReserva ? 'põe na reserva' : 'põe na mão'),
          !noCorpo && !item.quebrada && lugar === 'arma' && !paraReserva && gesto('Arraste', 'para escolher mão ou reserva'),
          noCorpo && podeTirar(item) && gesto('Botão direito', lugar === 'arma' ? 'guarda na bolsa' : 'tira'),
          gesto('L', item.trancada ? 'destranca' : 'tranca'),
          !noCorpo && gesto('X', naOficina() ? 'desmancha' : 'desmancha, com a Gorete')),
    ];
  }

  // --- Casas -----------------------------------------------------------------------------------------

  function casaDe(item: Item, viva = true): HTMLElement {
    const gasta = item.durabilidade / item.durabilidadeMaxima;
    const casa = no(viva ? 'button' : 'span', {
      classe: 'casa-nova', ...(viva && { chave: `peca-${item.id}`, rotulo: nomeDoItem(item) }),
      dados: { raridade: item.raridade, quebrada: item.quebrada ? '' : undefined, marcada: marcando?.has(item.id) ? '' : undefined, certeza: confirmar === item.id ? '' : undefined },
    }, figura(desenhos.icones[desenhoDaPeca(item.base)]));
    if (!viva) return casa;
    if (BASES[item.base]!.grau === 2) casa.append(no('b', { classe: 'grau' }, 'II'));
    if (item.quebrada) casa.append(figura(desenhos.sinais['martelo'], 'sinal baixo'));
    else if (valeMais(conta, mao, item)) casa.append(figura(desenhos.sinais['melhora'], 'sinal baixo'));
    if (item.trancada) casa.append(figura(desenhos.sinais['trancado'], 'sinal alto'));
    else if (item.nova) casa.append(figura(desenhos.sinais['novo'], 'sinal alto'));
    if (!item.quebrada && gasta < GASTA) casa.append(figura(desenhos.sinais['gasta'], 'sinal esquerdo'));
    return casa;
  }
  function pecaViva(item: Item, doCorpo: boolean): HTMLElement {
    const casa = casaDe(item);
    comCartao(casa, () => {
      sob = item;
      if (!doCorpo) compararNaFicha(item);
      return cartaoDe(item);
    });
    casa.addEventListener('pointerleave', () => {
      // Saiu porque a grade foi redesenhada: o mouse continua em cima da mesma peça
      if (!casa.isConnected) return;
      sob = undefined;
      compararNaFicha(undefined);
      if (confirmar === item.id) {
        confirmar = undefined;
        casa.removeAttribute('data-certeza');
      }
    });
    const { lugar } = BASES[item.base]!;
    const usar = (alvo?: string): void => {
      if (alvo === 'arma' || alvo === 'segunda') return vestir(item, alvo === 'arma' ? 1 : 2);
      if (!doCorpo) return vestir(item);
      const onde = (Object.keys(conta.vestidos) as LugarNoCorpo[]).find((l) => conta.vestidos[l] === item.id);
      if (onde && podeTirar(item)) void pedir({ tipo: 'tirar', lugar: onde });
    };
    const aceita = (solta: string | undefined): boolean => {
      if (doCorpo && solta === 'bolsa') return podeTirar(item);
      if (ehArma(item)) return (solta === 'arma' || solta === 'segunda') && conta.vestidos[solta] !== item.id && (!doCorpo || conta.vestidos.segunda !== undefined);
      return !doCorpo && solta === lugar;
    };
    casa.addEventListener('contextmenu', (e) => (e.preventDefault(), usar()));
    casa.addEventListener('dblclick', () => usar());
    casa.addEventListener('click', () => {
      if (!marcando || doCorpo) return;
      if (item.trancada) return aviso('Ela está trancada. Aperte L para destrancar.');
      if (!marcando.delete(item.id)) marcando.add(item.id);
      confirmar = undefined;
      desenhar();
    });
    arrastavel(casa, () => desenhos.icones[desenhoDaPeca(item.base)]!, (alvo) => aceita(alvo.dataset['solta']), (alvo) => usar(alvo.dataset['solta']));
    return casa;
  }

  // --- Personagem ------------------------------------------------------------------------------------

  const ficha = no('dl', { classe: 'numeros-novos' });
  /** Os números mudam ali mesmo enquanto o mouse está em uma peça. */
  function compararNaFicha(item: Item | undefined): void {
    const mudancas = item && !item.quebrada ? comparar(conta, mao, item) : [];
    const linhas = new Map(fichaDaMao(conta, mao).map(({ nome, valor }) => [nome, valor]));
    for (const { nome, de } of mudancas) if (!linhas.has(nome)) linhas.set(nome, de);
    ficha.replaceChildren(...[...linhas].flatMap(([nome, valor]) => {
      const m = mudancas.find((x) => x.nome === nome);
      return [no('dt', {}, nome), no('dd', { classe: m ? (m.melhor ? 'melhor' : 'pior') : '' }, m ? m.para : valor)];
    }));
  }
  /** Uma das duas armas, com o nome do que ela é agora: na mão ou na reserva. */
  function lugarDaArma(qual: Mao): HTMLElement {
    const naMao = qual === mao;
    const caixa = lugarCom('arma', pecasDaMao(conta, qual).arma, lugarDaMao(qual), naMao ? 'Na mão' : 'Reserva');
    caixa.toggleAttribute('data-reserva', !naMao);
    caixa.append(no('small', {}, naMao ? 'Na mão' : 'Reserva'));
    return caixa;
  }
  const lugarDe = (lugar: Lugar): HTMLElement => lugarCom(lugar, pecasDaMao(conta, mao)[lugar], lugar, NOMES_DOS_LUGARES[lugar]);
  function lugarCom(lugar: Lugar, item: Item | undefined, solta: LugarNoCorpo, nome: string): HTMLElement {
    const caixa = no('div', { classe: 'lugar', dados: { solta } });
    if (!item) {
      caixa.append(comCartao(no('span', { classe: 'casa-nova', dados: { raridade: 'vazia' } }, figura(desenhos.silhuetas[lugar])), () => [no('strong', {}, nome), no('p', { classe: 'dito' }, lugar !== 'arma' ? 'Vazio. Arraste uma peça para cá.' : 'Vazia. Arraste para cá outra arma, de qualquer tipo.')]));
      return caixa;
    }
    const barra = no('i', { classe: 'uso' });
    barra.style.setProperty('--parte', String(item.durabilidade / item.durabilidadeMaxima));
    barra.toggleAttribute('data-baixa', item.durabilidade / item.durabilidadeMaxima < GASTA);
    caixa.append(pecaViva(item, true), barra);
    return caixa;
  }
  function desenharPersonagem(): void {
    const equipamento = (maosDaConta(conta)[mao - 1] ?? maosDaConta(conta)[0]).equipamento;
    const noCorpo = vestidosNoCorpo(conta);
    const gastas = conta.itens.filter((p) => noCorpo.has(p.id) && p.durabilidade < p.durabilidadeMaxima);
    const custo = gastas.reduce((s, p) => s + custoDeConsertar(p), 0);
    compararNaFicha(undefined);
    boneco.corpo.replaceChildren(
      no('div', { classe: 'vestiario' },
        no('div', {}, ...ESQUERDA.map((l) => lugarDe(l))),
        no('figure', {}, tela, no('figcaption', {}, nomeDaRoupa(equipamento))),
        no('div', {}, ...DIREITA.map((l) => lugarDe(l)))),
      no('div', { classe: 'duas-armas' },
        lugarDaArma(mao),
        no('button', { classe: 'botao-novo', desligado: !conta.vestidos.segunda, aoClicar: trocar, rotulo: 'Trocar a arma da mão pela reserva (1)' }, 'Trocar ', tecla('1')),
        lugarDaArma(outraMao(mao))),
      ficha,
      no('ul', { classe: 'maestrias-novas' }, ...[...new Set(['arma', 'peito'].map((l) => BASES[pecasDaMao(conta, mao)[l as Lugar]!.base]!.familia))].map((familia) => {
        const pontos = conta.maestrias[familia] ?? 0;
        const nivel = nivelDe(pontos);
        const [de, ate] = [pontosAte(nivel), pontosAte(nivel + 1)];
        const barra = no('i');
        barra.style.setProperty('--parte', String(nivel === 100 ? 1 : (pontos - de) / (ate - de)));
        return comCartao(no('li', {}, no('span', {}, `Maestria de ${NOMES_DAS_FAMILIAS[familia]}`), no('b', {}, String(nivel)), barra), () => [no('strong', {}, `Maestria ${nivel}`), no('p', { classe: 'dito' }, nivel === 100 ? 'Você aprendeu tudo o que havia.' : `${escreverNumero(pontos - de)} de ${escreverNumero(ate - de)} para a próxima. Sobe usando em combate.`)]);
      })),
      ...(custo > 0 ? [no('p', { classe: 'dito conserto' }, figura(desenhos.sinais['gasta'], 'sinal'), `Consertar o que você veste: ${escreverNumero(custo)} de prata, com a Gorete.`)] : []),
    );
  }

  // --- Mochila ---------------------------------------------------------------------------------------

  const serve = (item: Item): boolean => {
    const { lugar } = BASES[item.base]!;
    if (filtro === 'quebrada' ? !item.quebrada : filtro === 'arma' ? lugar !== 'arma' : filtro === 'armadura' ? !['peito', 'elmo', 'botas'].includes(lugar) : filtro === 'acessorio' ? !['capa', 'amuleto', 'anel'].includes(lugar) : false) return false;
    if (soMelhora && !valeMais(conta, mao, item)) return false;
    const texto = limpo([nomeDoItem(item), NOMES_DOS_LUGARES[lugar], ...item.atributos.map(escreverAtributo)].join(' '));
    return limpo(busca).split(' ').every((p) => texto.includes(p));
  };
  const limpo = (t: string): string => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const ORDEM_DOS_LUGARES: readonly Lugar[] = ['arma', 'elmo', 'peito', 'botas', 'capa', 'amuleto', 'anel'];
  const comparadores: Record<Ordem, (a: Item, b: Item) => number> = {
    novas: (a, b) => b.id - a.id,
    melhora: (a, b) => Number(valeMais(conta, mao, b)) - Number(valeMais(conta, mao, a)) || PESO_DA_RARIDADE[b.raridade] - PESO_DA_RARIDADE[a.raridade],
    raridade: (a, b) => PESO_DA_RARIDADE[b.raridade] - PESO_DA_RARIDADE[a.raridade] || BASES[b.base]!.grau - BASES[a.base]!.grau,
    lugar: (a, b) => ORDEM_DOS_LUGARES.indexOf(BASES[a.base]!.lugar) - ORDEM_DOS_LUGARES.indexOf(BASES[b.base]!.lugar) || PESO_DA_RARIDADE[b.raridade] - PESO_DA_RARIDADE[a.raridade],
  };

  const campo = no('input', { rotulo: 'Buscar na bolsa', chave: 'busca' });
  Object.assign(campo, { type: 'search', placeholder: 'Buscar: resistência, anel…' });
  campo.addEventListener('input', () => {
    busca = campo.value;
    desenharMochila();
  });
  const grade = no('div', { classe: 'grade', dados: { solta: 'bolsa' } });
  const resto = no('div', { classe: 'resto' });
  const alto = no('div', { classe: 'ferramentas' });
  bolsa.corpo.append(alto, grade, resto);

  function desenharMochila(): void {
    const todos = naBolsa(conta);
    const visiveis = todos.filter(serve).sort(comparadores[ordem]);
    const ordenar = no('select', { rotulo: 'Ordenar', chave: 'ordem' }, ...ORDENS.map(([v, nome]) => Object.assign(no('option', {}, nome), { value: v, selected: v === ordem })));
    ordenar.addEventListener('change', () => {
      ordem = ordenar.value as Ordem;
      desenharMochila();
    });
    const melhoras = todos.filter((i) => valeMais(conta, mao, i)).length;
    const chave = no('button', { classe: 'ficha-nova', chave: 'melhora', aoClicar: () => ((soMelhora = !soMelhora), desenharMochila()) }, figura(desenhos.sinais['melhora'], 'sinal'), `Melhora (${melhoras})`);
    chave.setAttribute('aria-pressed', String(soMelhora));
    const comFoco = document.activeElement instanceof HTMLElement && bolsa.raiz.contains(document.activeElement) ? document.activeElement.dataset['chave'] : undefined;
    alto.replaceChildren(
      no('div', { classe: 'linha-nova' }, escolha('Mostrar', FILTROS, filtro, (v) => ((filtro = v), desenharMochila())), chave),
      no('div', { classe: 'linha-nova' }, no('label', { classe: 'busca-nova' }, figura(desenhos.sinais['lupa'], 'sinal'), campo), no('label', { classe: 'ordem' }, 'Ordenar', ordenar)),
    );
    const semFiltro = filtro === 'tudo' && !busca && !soMelhora;
    grade.replaceChildren(
      ...visiveis.map((i) => pecaViva(i, false)),
      ...(semFiltro ? Array.from({ length: Math.max(0, LUGARES_NA_BOLSA - todos.length) }, () => no('span', { classe: 'casa-nova', dados: { raridade: 'vazia' } })) : []),
      ...(visiveis.length === 0 && !semFiltro ? [no('p', { classe: 'dito nada' }, 'Nada com esse filtro.')] : []),
    );
    desenharResto(todos);
    bolsa.cabeca.querySelector('.quantos-novo')!.textContent = `${todos.length} de ${LUGARES_NA_BOLSA}`;
    bolsa.cabeca.querySelector('.quantos-novo')!.toggleAttribute('data-cheia', todos.length >= LUGARES_NA_BOLSA - 3);
    bolsa.cabeca.querySelector('.prata-nova b')!.textContent = escreverNumero(conta.prata);
    if (comFoco) bolsa.raiz.querySelector<HTMLElement>(`[data-chave="${comFoco}"]`)?.focus({ preventScroll: true });
  }

  function desenharResto(todos: readonly Item[]): void {
    if (marcando) {
      const escolhidas = todos.filter((i) => marcando!.has(i.id));
      const rende = render(escolhidas);
      const sugerir = () => {
        marcando = new Set(todos.filter((i) => !i.trancada && i.raridade !== 'rara' && !valeMais(conta, mao, i)).map((i) => i.id));
        desenhar();
      };
      return resto.replaceChildren(no('div', { classe: 'varias' },
        no('p', {}, escolhidas.length === 0 ? 'Clique nas peças que vão embora. As trancadas ficam.' : `${escolhidas.length} ${escolhidas.length === 1 ? 'peça rende' : 'peças rendem'}:`),
        no('div', { classe: 'linha-nova' },
          no('button', { classe: 'botao-novo', aoClicar: sugerir }, 'Marcar o que não melhora'),
          no('button', { classe: 'botao-novo forte', desligado: escolhidas.length === 0, aoClicar() {
            if (confirmar !== 'varias') return ((confirmar = 'varias'), desenhar());
            marcando = confirmar = undefined;
            void pedir({ tipo: 'desmancharVarias', itens: escolhidas.map(({ id }) => id) }, `Rendeu ${escreverRendimento(rende)}`);
            desenhar();
          } }, confirmar === 'varias' ? 'Não tem volta. Desmanchar' : `Desmanchar ${escolhidas.length || ''}`),
          no('button', { classe: 'botao-novo', aoClicar: () => ((marcando = confirmar = undefined), desenhar()) }, 'Cancelar')),
        // Embaixo dos botões, para eles não saírem de onde o mouse está
        no('div', { classe: 'pilhas' }, ...Object.entries(rende).map(([id, q]) => pilha(id, q))),
      ));
    }
    const guardados = (Object.keys(CONSUMIVEIS) as IdDeConsumivel[]).filter((id) => (conta.pilhas[id] ?? 0) > 0 || conta.consumivel === id);
    const opcao = (id: IdDeConsumivel | undefined) => {
      const b = no('button', { classe: 'casa-nova', chave: `f-${id}`, dados: { raridade: 'vazia' }, rotulo: id ? CONSUMIVEIS[id].nome : 'Poção do Farol', aoClicar: () => void pedir({ tipo: 'escolher', consumivel: id }) },
        figura(desenhos.icones[id ?? 'pocao']), no('b', { classe: 'quantas' }, id ? String(conta.pilhas[id] ?? 0) : ''));
      b.setAttribute('aria-pressed', String(conta.consumivel === id));
      return comCartao(b, () => [no('strong', {}, id ? CONSUMIVEIS[id].nome : 'Poção do Farol'), no('p', {}, id ? LOJA_DE_CONSUMIVEIS[id].efeito : 'Recupera Vida. Três por saída, de graça.'), no('footer', {}, gesto('Clique', 'põe na tecla F'))]);
    };
    resto.replaceChildren(
      no('section', {}, no('h2', {}, 'Na tecla ', tecla('F')), no('div', { classe: 'pilhas' }, opcao(undefined), ...guardados.map(opcao))),
      no('section', { classe: 'dos-materiais' }, no('h2', {}, 'Materiais'), no('div', { classe: 'pilhas' }, ...Object.keys(MATERIAIS).filter((id) => (conta.pilhas[id] ?? 0) > 0).map((id) => pilha(id, conta.pilhas[id]!)))),
      no('button', { classe: 'botao-novo varias-abrir', aoClicar: () => (naOficina() ? ((marcando = new Set()), desenhar()) : aviso(COM_A_GORETE)) }, 'Desmanchar várias…'),
    );
  }
  const pilha = (id: string, quantos: number): HTMLElement =>
    comCartao(no('span', { classe: 'pilha', rotulo: `${MATERIAIS[id]!.nome}: ${quantos}` }, figura(desenhos.materiais[id]), no('b', { classe: 'quantas' }, escreverNumero(quantos))), () => [
      no('strong', {}, MATERIAIS[id]!.nome), no('p', { classe: 'dito' }, `Você tem ${escreverNumero(conta.pilhas[id] ?? 0)}.`), no('p', {}, `Vem de: ${MATERIAIS[id]!.vem.toLowerCase()}.`),
    ]);

  function desenhar(): void {
    if (raiz.hidden || !remota.conta) return;
    ({ conta } = remota);
    desenharPersonagem();
    desenharMochila();
    raiz.toggleAttribute('data-marcando', marcando !== undefined);
    // O cartão aberto fala da peça como ela está agora
    const dela = sob && raiz.querySelector<HTMLElement>(`[data-chave="peca-${sob.id}"]`);
    esconderCartao();
    if (dela?.contains(document.elementFromPoint(mouse.x, mouse.y))) dela.dispatchEvent(new PointerEvent('pointerenter'));
    else sob = undefined;
  }

  bolsa.cabeca.querySelector('h1')!.after(
    no('span', { classe: 'quantos-novo' }),
    no('span', { classe: 'prata-nova' }, figura(desenhos.sinais['moeda'], 'sinal'), no('b'), ' de prata'),
  );
  remota.aoMudar(desenhar);

  function abrir(): void {
    if (!raiz.hidden || !remota.conta) return;
    aoAbrir();
    raiz.hidden = false;
    desenhar();
  }
  addEventListener('keydown', (e) => {
    if (!raiz.hidden && e.code === 'Escape' && e.target === campo) return campo.blur();
    if (e.repeat || !teclaSolta(e)) return;
    if (e.code === 'KeyB') return raiz.hidden ? void (bloqueada() || abrir()) : fechar();
    if (raiz.hidden) return;
    if (e.code === 'Escape') return fechar();
    if (!sob) return;
    if (e.code === 'KeyL') trancar(sob);
    else if (e.code === 'KeyX' && !vestidosNoCorpo(conta).has(sob.id)) desmanchar(sob);
  });

  return {
    get aberta() {
      return !raiz.hidden;
    },
    usar(qual) {
      if (qual === mao) return;
      mao = qual;
      desenhar();
    },
    abrir,
    fechar,
    atualizar(segundos) {
      if (raiz.hidden) return;
      relogio += segundos;
      desenharCorpo();
    },
  };
}
