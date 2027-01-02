import {
  armaduraDe, BASES, custoDeConsertar, defesaDoItem, escreverAtributo, FAMOSAS, GRAUS, LOJA_DE_CONSUMIVEIS, LUGARES_FIXOS, LUGARES_NA_BOLSA, maestriaPedida, materialDoDesmanche,
  MATERIAIS, naBolsa, nivelDe, nomeDoItem, pecasDoConjunto, podeVestir, pontosAte, RARIDADES, vestidosEmAlgum, conjuntosDaConta,
  type Conta, type Item, type Lugar, type NumeroDoConjunto, type Pedido,
} from '@segundo-sopro/itens';
import { CONSUMIVEIS, type IdDeConsumivel } from '@segundo-sopro/sim';
import { casa, icone, no, type Desenhos } from './pecas.ts';
import { comparar, escreverNumero, fichaDoConjunto, nomeDaArma, nomeDaRoupa, NOMES_DAS_FAMILIAS, NOMES_DOS_LUGARES, porCento } from './textos.ts';

export interface Contexto {
  conta: Conta;
  icones: Desenhos;
  /** O retrato de quem joga com este conjunto. */
  rosto: string;
  /** O conjunto que a janela mostra. */
  conjunto: NumeroDoConjunto;
  selecionado: number | undefined;
  /** Há um pedido sem resposta: os botões esperam. */
  ocupado: boolean;
  pedir(pedido: Pedido): void;
  irPara(aba: 'personagem' | 'restaurar'): void;
  verConjunto(conjunto: NumeroDoConjunto): void;
  selecionar(item: number | undefined): void;
  /** A peça que a pessoa já pediu uma vez para desmanchar. */
  desmanchando: number | undefined;
  confirmarDesmanche(item: number): void;
}

const LUGARES_NA_ORDEM: readonly Lugar[] = ['elmo', 'capa', 'peito', 'amuleto', 'anel', 'botas', 'arma'];

/** O boneco com as peças, os números que elas dão e a bolsa. */
export function desenharPersonagem(c: Contexto): HTMLElement[] {
  const { conta, conjunto, icones } = c;
  const pecas = pecasDoConjunto(conta, conjunto);
  const cartao = no('section', { classe: 'cartao', rotulo: 'Peça escolhida' });
  const escolhido = conta.itens.find(({ id }) => id === c.selecionado);
  const mostrar = (item: Item | undefined) => cartao.replaceChildren(...(item ? desenharCartao(c, item) : [vazio()]));
  mostrar(escolhido);

  /** Passar o mouse mostra; clicar escolhe. */
  const comCartao = (botao: HTMLButtonElement, item: Item) => {
    botao.addEventListener('pointerenter', () => mostrar(item));
    botao.addEventListener('pointerleave', () => mostrar(escolhido));
    botao.addEventListener('click', () => c.selecionar(item.id));
    if (item.id === c.selecionado) botao.setAttribute('aria-pressed', 'true');
    return botao;
  };
  const lugar = (qual: Lugar) => {
    const item = pecas[qual];
    const nome = NOMES_DOS_LUGARES[qual];
    if (!item) return no('span', { classe: 'casa', rotulo: `${nome}: vazio`, dados: { lugar: qual } }, no('small', {}, nome));
    return comCartao(casa(icones, item, `lugar-${qual}`, { lugar: qual }), item);
  };
  const daBolsa = naBolsa(conta).map((item) => {
    const botao = comCartao(casa(icones, item, `item-${item.id}`), item);
    const vestir = () => podeVestir(item, conta.maestrias) && c.pedir({ tipo: 'vestir', conjunto, item: item.id });
    botao.addEventListener('dblclick', vestir);
    botao.addEventListener('contextmenu', vestir);
    return botao;
  });
  const livres = Array.from({ length: Math.max(0, LUGARES_NA_BOLSA - daBolsa.length) }, () => no('span', { classe: 'casa' }));
  const { equipamento } = conjuntosDaConta(conta)[conjunto - 1]!;

  const retrato = no('div', { classe: 'rosto' });
  retrato.style.backgroundImage = c.rosto;
  return [
    no(
      'div', { classe: 'coluna boneco' },
      escolhaDeConjunto(c),
      no('div', { classe: 'roupa' }, retrato, no('strong', {}, nomeDaRoupa(equipamento)), ...LUGARES_NA_ORDEM.map(lugar)),
      no('dl', { classe: 'ficha' }, ...fichaDoConjunto(conta, conjunto).flatMap(({ nome, valor }) => [no('dt', {}, nome), no('dd', {}, valor)])),
      desenharMaestrias(conta, [...new Set([pecas.arma, pecas.peito, pecas.elmo, pecas.botas].map((p) => BASES[p!.base]!.familia))]),
    ),
    no(
      'div', { classe: 'coluna' },
      no('h2', {}, 'Bolsa ', no('small', {}, `${daBolsa.length} de ${LUGARES_NA_BOLSA}`)),
      no('div', { classe: 'casas' }, ...daBolsa, ...livres),
      cartao,
      teclaF(c),
      materiaisGuardados(conta),
    ),
  ];
}

const vazio = () => no('p', { classe: 'dito' }, 'Passe o mouse em uma peça para ver o que ela faz. O botão direito veste.');

function escolhaDeConjunto(c: Contexto): HTMLElement {
  const nomes = conjuntosDaConta(c.conta).map(({ equipamento }) => nomeDaArma(equipamento));
  return no(
    'div', { classe: 'conjuntos', rotulo: 'Conjuntos' },
    ...nomes.map((nome, i) => {
      const n = (i + 1) as NumeroDoConjunto;
      const botao = no('button', { chave: `conjunto-${n}`, aoClicar: () => c.verConjunto(n) }, no('kbd', {}, String(n)), nome);
      botao.setAttribute('aria-pressed', String(n === c.conjunto));
      return botao;
    }),
  );
}

export function desenharMaestrias({ maestrias }: Conta, familias: readonly string[]): HTMLElement {
  return no(
    'ul', { classe: 'maestrias', rotulo: 'Maestria' },
    ...familias.map((familia) => {
      const pontos = maestrias[familia] ?? 0;
      const nivel = nivelDe(pontos);
      const [de, ate] = [pontosAte(nivel), pontosAte(nivel + 1)];
      const barra = no('i');
      barra.style.setProperty('--parte', String(nivel === 100 ? 1 : (pontos - de) / (ate - de)));
      return no('li', {}, `Maestria de ${NOMES_DAS_FAMILIAS[familia]} `, no('b', {}, String(nivel)), barra);
    }),
  );
}

function desenharCartao(c: Contexto, item: Item): HTMLElement[] {
  const { conta, conjunto, ocupado } = c;
  const { lugar, grau } = BASES[item.base]!;
  const feitio = armaduraDe(BASES[item.base]!);
  const vestidoAqui = conta.vestidos[conjunto][lugar] === item.id;
  const emUso = vestidosEmAlgum(conta).has(item.id);
  const pedida = maestriaPedida(item);
  const nivel = pedida ? nivelDe(conta.maestrias[pedida.familia]) : 0;
  const mudancas = vestidoAqui || item.quebrada ? [] : comparar(conta, conjunto, item);
  const conserto = item.quebrada ? 0 : custoDeConsertar(item);
  const lembranca = FAMOSAS.find(({ nome }) => nome === item.famosa)?.lembranca;
  const botao = (texto: string, pedido: Pedido, desligado = false) =>
    no('button', { classe: 'acao', chave: `acao-${pedido.tipo}`, desligado: desligado || ocupado, aoClicar: () => c.pedir(pedido) }, texto);
  const devolve = Object.entries(materialDoDesmanche(item)).map(([id, quantos]) => `${quantos} ${MATERIAIS[id]!.nome}`).join(', ');

  return [
    no(
      'div', { classe: 'sobre' },
      no('h3', { dados: { raridade: item.raridade } }, nomeDoItem(item)),
      no('p', {}, `${NOMES_DOS_LUGARES[lugar]} de Grau ${GRAUS[grau].romano}. Raridade: ${RARIDADES[item.raridade].nome.toLowerCase()}`),
      ...item.atributos.map((atributo) => no('p', { classe: 'atributo' }, escreverAtributo(atributo))),
      item.qualidade > 0 && no('p', { classe: 'atributo' }, `Qualidade do artesão +${porCento(item.qualidade)}`),
      !item.quebrada && no('p', { classe: item.durabilidade === 0 ? 'falta' : '' }, `Durabilidade ${item.durabilidade} de ${item.durabilidadeMaxima}`),
      feitio !== undefined && no('p', { classe: 'atributo' }, `Resistência ${porCento(defesaDoItem(item) / 100)}`),
      feitio !== undefined && no('p', {}, no('b', {}, feitio.nome), `: ${feitio.efeito}`),
      pedida !== undefined && nivel < pedida.nivel &&
        no('p', { classe: 'falta' }, `Pede Maestria ${pedida.nivel} de ${NOMES_DAS_FAMILIAS[pedida.familia]}. A sua é ${nivel}.`),
      lembranca !== undefined && no('p', { classe: 'lembranca' }, lembranca),
    ),
    no(
      'div', { classe: 'fazer' },
      mudancas.length > 0 && no('p', { classe: 'dito' }, `No conjunto ${conjunto}, no lugar da atual:`),
      ...mudancas.map(({ nome, de, para, melhor }) => no('p', { classe: melhor ? 'melhor' : 'pior' }, `${nome}: ${de} para ${para}`)),
      item.quebrada
        ? no('button', { classe: 'acao', chave: 'acao-oficina', aoClicar: () => c.irPara('restaurar') }, 'Levar à Gorete')
        : !vestidoAqui && botao(`Vestir no conjunto ${conjunto}`, { tipo: 'vestir', conjunto, item: item.id }, !podeVestir(item, conta.maestrias)),
      vestidoAqui && !(LUGARES_FIXOS as readonly Lugar[]).includes(lugar) && botao('Tirar', { tipo: 'tirar', conjunto, lugar }),
      conserto > 0 && botao(`Consertar por ${conserto} de prata`, { tipo: 'consertar', item: item.id }, conta.prata < conserto),
      !emUso && (item.raridade === 'comum' || c.desmanchando === item.id
        ? botao(item.raridade === 'comum' ? `Desmanchar: rende ${devolve}` : 'Desmanchar mesmo? Não tem volta', { tipo: 'desmanchar', item: item.id })
        : no('button', { classe: 'acao', chave: 'acao-desmanchar', desligado: ocupado, aoClicar: () => c.confirmarDesmanche(item.id) }, `Desmanchar: rende ${devolve}`)),
    ),
  ];
}

function teclaF({ conta, icones, ocupado, pedir }: Contexto): HTMLElement {
  const opcao = (id: IdDeConsumivel | undefined, nome: string, efeito: string, quantos?: number) => {
    const botao = no(
      'button',
      {
        classe: 'casa', chave: `tecla-${id}`, desligado: ocupado, rotulo: `${nome}. ${efeito}${quantos === undefined ? '' : `. Você tem ${quantos}`}`,
        aoClicar: () => pedir({ tipo: 'escolher', consumivel: id }),
      },
      icone(icones, id ?? 'pocao'),
      quantos !== undefined && no('small', {}, String(quantos)),
    );
    botao.title = `${nome}: ${efeito}`;
    botao.setAttribute('aria-pressed', String(conta.consumivel === id));
    return botao;
  };
  const guardados = (Object.keys(CONSUMIVEIS) as IdDeConsumivel[]).filter((id) => (conta.pilhas[id] ?? 0) > 0 || conta.consumivel === id);
  return no(
    'div', { classe: 'tecla-f' },
    no('h2', {}, 'Na tecla ', no('kbd', {}, 'F')),
    opcao(undefined, 'Poção do Farol', 'Três por partida, de graça'),
    ...guardados.map((id) => opcao(id, CONSUMIVEIS[id].nome, LOJA_DE_CONSUMIVEIS[id].efeito, conta.pilhas[id] ?? 0)),
  );
}

function materiaisGuardados({ pilhas }: Conta): HTMLElement {
  const tem = Object.values(MATERIAIS).filter(({ id }) => (pilhas[id] ?? 0) > 0);
  return no(
    'p', { classe: 'materiais' },
    no('strong', {}, 'Materiais: '),
    tem.length === 0 ? 'nenhum ainda. Eles caem dos inimigos.' : tem.map(({ id, nome }) => `${nome} ${escreverNumero(pilhas[id]!)}`).join(', '),
  );
}
