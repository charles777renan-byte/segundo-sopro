import {
  BASES, custoDeConsertar, custoDeCriar, custoDeRestaurar, escreverAtributo, GRAUS, itemComum, LOJA_DE_CONSUMIVEIS, MATERIAIS, naBolsa, nomeDoItem, OFICINA,
  podeCriar, pontosAte, qualidadeDaOficina, nivelDe, RARIDADES, vestidosEmAlgum, type Conta, type Custo, type NumeroDoGrau, type Pedido,
} from '@segundo-sopro/itens';
import { CONSUMIVEIS, type IdDeConsumivel } from '@segundo-sopro/sim';
import { casa, icone, no, type Desenhos } from './pecas.ts';
import { desenhoDaPeca, NOMES_DAS_FAMILIAS, NOMES_DOS_LUGARES, oQueFalta, porCento } from './textos.ts';

export interface Contexto {
  conta: Conta;
  icones: Desenhos;
  /** Há um pedido sem resposta: os botões esperam. */
  ocupado: boolean;
  pedir(pedido: Pedido): void;
}

function desenharMaestrias({ maestrias }: Conta, familias: readonly string[]): HTMLElement {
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

/** A mestra, o que ela diz e a Maestria de quem aprende com ela. */
function gorete({ conta }: Contexto, fala: string): HTMLElement {
  const nivel = nivelDe(conta.maestrias[OFICINA]);
  return no(
    'header', { classe: 'gorete' },
    no('div', {}, no('h2', {}, 'Gorete Fuligem, mestra da oficina'), no('p', { classe: 'fala' }, fala)),
    no('div', {}, desenharMaestrias(conta, [OFICINA]), no('p', { classe: 'dito' }, `Qualidade das suas peças: +${porCento(qualidadeDaOficina(nivel))}`)),
  );
}

/** O preço, com o que falta em destaque. */
function escreverCusto({ conta }: Contexto, { prata, materiais }: Custo): HTMLElement {
  const parte = (nome: string, tem: number, precisa: number) =>
    no('span', { classe: tem < precisa ? 'falta' : '' }, `${nome} ${Math.min(tem, precisa)}/${precisa}`);
  return no(
    'p', { classe: 'custo' },
    ...Object.entries(materiais).map(([id, quantos]) => parte(MATERIAIS[id]!.nome, conta.pilhas[id] ?? 0, quantos)),
    parte('Prata', conta.prata, prata),
  );
}

/** O botão do trabalho ou, se dá para resolver na loja, o de comprar o que falta. Senão, onde achar. */
function resolver(c: Contexto, custo: Custo, chave: string, texto: string, fazer: () => void): HTMLElement {
  const { daLoja, precoDaLoja, deMonstro, prata } = oQueFalta(c.conta, custo);
  const [monstro] = Object.keys(deMonstro);
  if (monstro) return no('p', { classe: 'dito' }, `${MATERIAIS[monstro]!.nome} vem de: ${MATERIAIS[monstro]!.vem}`);
  if (prata > 0) return no('p', { classe: 'dito' }, `Faltam ${prata} de prata ao todo`);
  const [compra] = Object.entries(daLoja);
  if (!compra) return no('button', { classe: 'acao', chave, desligado: c.ocupado, aoClicar: fazer }, texto);
  const [id, quantos] = compra;
  return no(
    'button', { classe: 'acao', chave, desligado: c.ocupado, aoClicar: () => c.pedir({ tipo: 'comprar', id, quantos }) },
    `Comprar ${quantos} ${MATERIAIS[id]!.nome} por ${precoDaLoja}`,
  );
}

export function desenharRestauro(c: Contexto): HTMLElement[] {
  const { conta, icones } = c;
  const quebradas = naBolsa(conta).filter(({ quebrada }) => quebrada);
  const vestidos = vestidosEmAlgum(conta);
  const conserto = conta.itens.filter(({ id }) => vestidos.has(id)).reduce((soma, item) => soma + custoDeConsertar(item), 0);
  return [
    gorete(c, quebradas.length > 0 ? 'Ela está quebrada, não morta. Passe para cá.' : 'Traga o que cair dos monstros. Eu cuido do resto.'),
    no(
      'div', { classe: 'linha' },
      no('p', {}, no('strong', {}, 'O que você veste'), no('br'), conserto > 0 ? 'Cair gasta as peças. Uma peça gasta por inteiro vale metade.' : 'Está tudo inteiro.'),
      no(
        'button',
        { classe: 'acao', chave: 'consertar', desligado: c.ocupado || conserto === 0 || conta.prata < conserto, aoClicar: () => c.pedir({ tipo: 'consertarTudo' }) },
        conserto > 0 ? `Consertar tudo por ${conserto}` : 'Consertar tudo',
      ),
    ),
    ...(quebradas.length === 0
      ? [no('p', { classe: 'dito' }, 'Nenhuma relíquia para restaurar. Inimigos de elite e chefes são os que mais trazem.')]
      : quebradas.map((item) => {
          const custo = custoDeRestaurar(item);
          return no(
            'div', { classe: 'linha' },
            casa(icones, item, `reliquia-${item.id}`),
            no(
              'div', {},
              no('h3', { dados: { raridade: item.raridade } }, nomeDoItem(item)),
              no('p', {}, item.atributos.map(escreverAtributo).join('. ')),
              escreverCusto(c, custo),
            ),
            resolver(c, custo, `restaurar-${item.id}`, 'Restaurar', () => c.pedir({ tipo: 'restaurar', item: item.id })),
          );
        })),
  ];
}

export interface Encomenda {
  grau: NumeroDoGrau;
  base: string;
}

export function desenharCriacao(c: Contexto, { grau, base }: Encomenda, escolher: (encomenda: Encomenda) => void): HTMLElement[] {
  const bases = Object.values(BASES).filter((b) => b.grau === grau);
  const escolhida = BASES[base]!;
  const graus = ([1, 2] as const).map((n) => {
    // A mesma peça no outro Grau, se houver
    const irma = Object.values(BASES).find((b) => b.grau === n && b.lugar === escolhida.lugar && b.familia === escolhida.familia)!;
    const botao = no('button', { chave: `grau-${n}`, aoClicar: () => escolher({ grau: n, base: irma.id }) }, `Grau ${GRAUS[n].romano}`);
    botao.setAttribute('aria-pressed', String(n === grau));
    return botao;
  });
  return [
    gorete(c, 'Sem relíquia vai o dobro de material. Mas sai.'),
    no('div', { classe: 'conjuntos', rotulo: 'Grau' }, ...graus),
    no(
      'div', { classe: 'casas' },
      ...bases.map((b) => {
        const botao = casa(c.icones, itemComum(0, b.id), `base-${b.id}`);
        botao.title = b.nome;
        botao.setAttribute('aria-pressed', String(b.id === base));
        botao.addEventListener('click', () => escolher({ grau, base: b.id }));
        return botao;
      }),
    ),
    ...(['comum', 'incomum'] as const).filter((raridade) => podeCriar(base, raridade)).map((raridade) => {
      const custo = custoDeCriar(base, raridade);
      return no(
        'div', { classe: 'linha' },
        icone(c.icones, desenhoDaPeca(base)),
        no(
          'div', {},
          no('h3', { dados: { raridade } }, `${escolhida.nome} ${RARIDADES[raridade].nome.toLowerCase()}`),
          no('p', {}, `${NOMES_DOS_LUGARES[escolhida.lugar]}, ${raridade === 'comum' ? 'sem atributo' : 'com um atributo sorteado'}`),
          escreverCusto(c, custo),
        ),
        resolver(c, custo, `criar-${raridade}`, 'Criar', () => c.pedir({ tipo: 'criar', base, raridade })),
      );
    }),
  ];
}

export function desenharLoja(c: Contexto): HTMLElement[] {
  const { conta, icones, ocupado, pedir } = c;
  const comprar = (id: string, preco: number, quantos: number) =>
    no(
      'button',
      { classe: 'acao', chave: `comprar-${id}-${quantos}`, desligado: ocupado || conta.prata < preco * quantos, aoClicar: () => pedir({ tipo: 'comprar', id, quantos }) },
      quantos === 1 ? `1 por ${preco}` : `${quantos} por ${preco * quantos}`,
    );
  return [
    no(
      'header', { classe: 'gorete' },
      no('div', {}, no('h2', {}, 'Zita Miúda, dona da venda'), no('p', { classe: 'fala' }, 'Leva dois. Um para agora e um para quando der errado.')),
    ),
    no(
      'div', { classe: 'vitrines' },
      no(
        'section', {},
        no('h2', {}, 'Para a tecla ', no('kbd', {}, 'F')),
        ...Object.values(LOJA_DE_CONSUMIVEIS).map(({ id, efeito, preco }) =>
          no(
            'div', { classe: 'linha' },
            icone(icones, id),
            no('div', {}, no('h3', {}, CONSUMIVEIS[id as IdDeConsumivel].nome), no('p', {}, `${efeito}. Você tem ${conta.pilhas[id] ?? 0}`)),
            comprar(id, preco, 1),
          ),
        ),
      ),
      no(
        'section', {},
        no('h2', {}, 'Material'),
        ...Object.values(MATERIAIS).flatMap(({ id, nome, grau, preco }) =>
          preco === undefined
            ? []
            : [
                no(
                  'div', { classe: 'linha' },
                  no('div', {}, no('h3', {}, nome), no('p', {}, `Grau ${GRAUS[grau].romano}. Você tem ${conta.pilhas[id] ?? 0}`)),
                  comprar(id, preco, 1),
                  comprar(id, preco, 5),
                ),
              ],
        ),
      ),
    ),
  ];
}
