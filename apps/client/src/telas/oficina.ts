import {
  BASES, custoDeConsertar, custoDeCriar, custoDeRestaurar, GRAUS, itemComum, LOJA_DE_CONSUMIVEIS, MATERIAIS, naBolsa, nivelDe, nomeDoItem, OFICINA, podeCriar, pontosAte, qualidadeDaOficina, RARIDADES, vestidosNoCorpo, escreverAtributo,
  type Custo, type Item, type NumeroDoGrau, type Pedido,
} from '@segundo-sopro/itens';
import { CONSUMIVEIS, type IdDeConsumivel } from '@segundo-sopro/sim';
import type { ContaRemota } from '../bolsa/conta.ts';
import { no } from '../bolsa/pecas.ts';
import { comparar, desenhoDaPeca, escreverNumero, NOMES_DOS_LUGARES, oQueFalta, porCento } from '../bolsa/textos.ts';
import { comCartao, criarFolha, escolha, esconderCartao, figura } from '../janelas/comum.ts';
import { sorteDoAtributo, valeMais } from '../janelas/contas.ts';
import type { DesenhosDaInterface } from '../janelas/hud.ts';

// A oficina e a loja como uma bancada: à esquerda o que há, à direita a peça na mesa, o que ela vira e o que falta.

type Aba = 'restaurar' | 'consertar' | 'criar' | 'loja';
/** A arma que está na mão. */
const MAO = 1;

export function criarOficina(onde: HTMLElement, remota: ContaRemota, desenhos: DesenhosDaInterface, moradores: Readonly<Record<string, string>>, { aviso, fechar, verNoMapa }: { aviso(texto: string): void; fechar(): void; verNoMapa(quem: string): void }) {
  let aba: Aba = 'restaurar';
  let perto = true;
  let escolhida: number | undefined;
  let grau: NumeroDoGrau = 1;
  let base = 'espadaLonga1';
  let raridade: 'comum' | 'incomum' = 'incomum';
  let vezes = '1';
  const { raiz, cabeca, corpo } = criarFolha('oficina-nova', 'Oficina', 'Esc', fechar);
  onde.append(raiz);
  const prata = no('b');
  cabeca.querySelector('h1')!.after(no('span', { classe: 'prata-nova' }, figura(desenhos.sinais['moeda'], 'sinal'), prata, ' de prata'));
  const conta = () => remota.conta!;
  const pedir = async (pedido: Pedido, feito: string): Promise<boolean> => {
    const resposta = await remota.pedir(pedido);
    aviso(resposta.ok ? feito : resposta.porque);
    return resposta.ok;
  };

  function casa(item: Item, aceso: boolean, aoClicar: () => void, sinal?: string): HTMLElement {
    const b = no('button', { classe: 'casa-nova', rotulo: nomeDoItem(item), chave: `peca-${item.id || item.base}`, dados: { raridade: item.raridade, quebrada: item.quebrada ? '' : undefined }, aoClicar }, figura(desenhos.icones[desenhoDaPeca(item.base)]));
    b.setAttribute('aria-pressed', String(aceso));
    if (BASES[item.base]!.grau === 2) b.append(no('b', { classe: 'grau' }, 'II'));
    if (sinal) b.append(figura(desenhos.sinais[sinal], 'sinal baixo'));
    return b;
  }

  /** O que precisa, com o que se tem. O que falta fica em rosa, e o cartão diz de onde vem. */
  function precisa({ prata: p, materiais }: Custo): HTMLElement {
    const parte = (desenho: HTMLElement, nome: string, tem: number, quer: number, vem?: string) =>
      comCartao(no('li', { dados: { falta: tem < quer ? '' : undefined } }, desenho, no('b', {}, `${escreverNumero(Math.min(tem, quer))} de ${quer}`), no('small', {}, nome)), () => [no('strong', {}, nome), no('p', { classe: 'dito' }, `Você tem ${escreverNumero(tem)}.`), vem !== undefined && no('p', {}, `Vem de: ${vem.toLowerCase()}.`)]);
    return no('ul', { classe: 'precisa' },
      ...Object.entries(materiais).map(([id, q]) => parte(figura(desenhos.materiais[id]), MATERIAIS[id]!.nome, conta().pilhas[id] ?? 0, q, MATERIAIS[id]!.vem)),
      parte(figura(desenhos.sinais['moeda'], 'moeda'), 'Prata', conta().prata, p));
  }

  /** Um botão só: compra o que falta na loja, se der, e faz. */
  function fazer(custo: Custo, texto: string, aoFazer: () => Promise<unknown>): HTMLElement {
    const { daLoja, precoDaLoja, deMonstro, prata: faltaPrata } = oQueFalta(conta(), custo);
    const [monstro] = Object.entries(deMonstro);
    if (monstro) return no('p', { classe: 'pior solto' }, `Faltam ${monstro[1]} de ${MATERIAIS[monstro[0]]!.nome}. Vem de: ${MATERIAIS[monstro[0]]!.vem.toLowerCase()}.`);
    if (faltaPrata > 0) return no('p', { classe: 'pior solto' }, `Faltam ${escreverNumero(faltaPrata)} de prata ao todo.`);
    const compras = Object.entries(daLoja);
    const b = no('button', { classe: 'botao-novo forte grande', chave: 'fazer', aoClicar: async () => {
      for (const [id, quantos] of compras) await remota.pedir({ tipo: 'comprar', id, quantos });
      await aoFazer();
    } }, compras.length > 0 ? `Comprar o que falta e ${texto.toLowerCase()} (${custo.prata + precoDaLoja} de prata)` : texto);
    return b;
  }

  function bancada(item: Item, depois: Item, custo: Custo, botao: HTMLElement, nota?: string): HTMLElement {
    const mudancas = comparar(conta(), MAO, depois);
    return no('section', { classe: 'bancada', dados: { raridade: item.raridade } },
      no('div', { classe: 'na-mesa' }, no('span', { classe: 'casa-nova gigante', dados: { raridade: item.raridade } }, figura(desenhos.icones[desenhoDaPeca(item.base)]))),
      no('h2', {}, item.id ? nomeDoItem(item) : BASES[item.base]!.nome),
      no('p', { classe: 'dito' }, `${NOMES_DOS_LUGARES[BASES[item.base]!.lugar]}, Grau ${GRAUS[BASES[item.base]!.grau].romano}, ${RARIDADES[item.raridade].nome.toLowerCase()}`),
      item.atributos.length > 0 && no('ul', { classe: 'atributos' }, ...item.atributos.map((a) => {
        const { parte, de, ate } = sorteDoAtributo(item, a);
        const barra = no('i');
        barra.style.setProperty('--parte', String(parte));
        return no('li', {}, no('span', {}, escreverAtributo(a)), no('small', {}, `de ${escreverNumero(de)} a ${escreverNumero(ate)}`), barra);
      })),
      nota !== undefined && no('p', {}, nota),
      mudancas.length > 0 && no('div', { classe: 'troca' }, no('small', {}, 'No lugar do que você usa agora'), ...mudancas.map(({ nome, de, para, melhor }) => no('p', { classe: melhor ? 'melhor' : 'pior' }, no('span', {}, nome), no('b', {}, `${de} › ${para}`)))),
      no('h3', {}, 'Precisa de'), precisa(custo), botao);
  }

  function restaurar(): HTMLElement[] {
    const quebradas = naBolsa(conta()).filter((i) => i.quebrada);
    const inteira = (i: Item): Item => ({ ...i, quebrada: false });
    const da = (i: Item) => { const f = oQueFalta(conta(), custoDeRestaurar(i)); return f.prata === 0 && Object.keys(f.deMonstro).length === 0 && Object.keys(f.daLoja).length === 0; };
    quebradas.sort((a, b) => Number(da(b)) - Number(da(a)));
    const item = quebradas.find((i) => i.id === escolhida) ?? quebradas[0];
    if (!item) return [no('p', { classe: 'nada dito' }, 'Nenhuma relíquia para restaurar. Inimigos de elite e chefes são os que mais trazem.')];
    return [
      no('section', { classe: 'prateleira' }, no('h2', {}, `Relíquias quebradas (${quebradas.length})`), no('p', { classe: 'dito' }, 'As que já dá para restaurar vêm primeiro e acesas. A seta diz o que melhora o que você veste.'),
        no('div', { classe: 'grade-livre' }, ...quebradas.map((i) => {
          const c = casa(i, i.id === item.id, () => ((escolhida = i.id), desenhar()), valeMais(conta(), MAO, inteira(i)) ? 'melhora' : undefined);
          c.toggleAttribute('data-pronta', da(i));
          return c;
        }))),
      bancada(item, inteira(item), custoDeRestaurar(item), fazer(custoDeRestaurar(item), 'Restaurar', () => pedir({ tipo: 'restaurar', item: item.id }, `${nomeDoItem(item)} voltou inteira. Está na bolsa.`))),
    ];
  }

  function consertar(): HTMLElement[] {
    const vestidos = vestidosNoCorpo(conta());
    const pecas = conta().itens.filter((i) => vestidos.has(i.id)).sort((a, b) => a.durabilidade / a.durabilidadeMaxima - b.durabilidade / b.durabilidadeMaxima);
    const total = pecas.reduce((s, i) => s + custoDeConsertar(i), 0);
    return [no('section', { classe: 'prateleira inteira' }, no('h2', {}, 'O que você veste, e as suas duas armas'), no('p', { classe: 'dito' }, 'Cair gasta 10 da armadura e da arma da mão. A reserva não gasta. Gasta por inteiro, a peça vale metade.'),
      no('button', { classe: 'botao-novo forte grande', desligado: total === 0 || total > conta().prata, aoClicar: () => void pedir({ tipo: 'consertarTudo' }, 'Tudo inteiro de novo.') }, total === 0 ? 'Está tudo inteiro' : `Consertar tudo por ${total} de prata`),
      no('ul', { classe: 'gastas' }, ...pecas.map((i) => {
        const barra = no('i');
        const parte = i.durabilidade / i.durabilidadeMaxima;
        barra.style.setProperty('--parte', String(parte));
        barra.toggleAttribute('data-baixa', parte < 0.35);
        const custo = custoDeConsertar(i);
        return no('li', {}, casa(i, false, () => undefined), no('div', {}, no('span', {}, nomeDoItem(i)), barra, no('small', {}, `${i.durabilidade} de ${i.durabilidadeMaxima}`)),
          no('button', { classe: 'botao-novo', desligado: custo === 0 || custo > conta().prata, aoClicar: () => void pedir({ tipo: 'consertar', item: i.id }, 'Consertada.') }, custo === 0 ? 'Inteira' : `${custo} de prata`));
      })))];
  }

  function criar(): HTMLElement[] {
    const bases = Object.values(BASES).filter((b) => b.grau === grau);
    if (!podeCriar(base, raridade)) raridade = 'incomum';
    const item: Item = { ...itemComum(0, base), raridade };
    const custo = custoDeCriar(base, raridade);
    return [
      no('section', { classe: 'prateleira' },
        no('div', { classe: 'linha-nova' }, no('h2', {}, 'O que fazer'), escolha('Grau', [['1', 'Grau I'], ['2', 'Grau II']], String(grau) as '1', (v) => {
          grau = Number(v) as NumeroDoGrau;
          const agora = BASES[base]!;
          base = Object.values(BASES).find((b) => b.grau === grau && b.lugar === agora.lugar && b.familia === agora.familia)!.id;
          desenhar();
        })),
        ...(['arma', 'elmo', 'peito', 'botas', 'capa', 'amuleto', 'anel'] as const).map((lugar) => no('div', { classe: 'fileira' }, no('span', {}, NOMES_DOS_LUGARES[lugar]), ...bases.filter((b) => b.lugar === lugar).map((b) => casa(itemComum(0, b.id), b.id === base, () => ((base = b.id), desenhar())))))),
      bancada(item, item, custo, no('div', { classe: 'criar' }, escolha('Raridade', podeCriar(base, 'comum') ? [['comum', 'Comum'], ['incomum', 'Incomum']] : [['incomum', 'Incomum']], raridade, (v) => ((raridade = v), desenhar())), fazer(custo, 'Criar', () => pedir({ tipo: 'criar', base, raridade }, `${BASES[base]!.nome} está na bolsa.`))),
        raridade === 'comum' ? 'Sai sem atributo.' : 'Sai com um atributo sorteado na hora.'),
    ];
  }

  function loja(): HTMLElement[] {
    const produto = (id: string, desenho: HTMLElement, nome: string, texto: string, preco: number) => {
      const q = Number(vezes);
      return no('li', {}, no('span', { classe: 'casa-nova', dados: { raridade: 'vazia' } }, desenho, no('b', { classe: 'quantas' }, escreverNumero(conta().pilhas[id] ?? 0))), no('div', {}, no('strong', {}, nome), no('small', {}, texto)),
        no('button', { classe: 'botao-novo', chave: `comprar-${id}`, desligado: preco * q > conta().prata, aoClicar: () => void pedir({ tipo: 'comprar', id, quantos: q }, `Comprou ${q} ${nome}`) }, `${q > 1 ? `${q} por ` : ''}${preco * q}`, figura(desenhos.sinais['moeda'], 'sinal')));
    };
    return [no('section', { classe: 'prateleira inteira' },
      no('div', { classe: 'linha-nova' }, no('h2', {}, 'Para a tecla F'), no('span', { classe: 'empurra dito' }, 'Comprar de'), escolha('Quantidade', [['1', '1'], ['5', '5'], ['10', '10']], vezes, (v) => ((vezes = v), desenhar()))),
      no('ul', { classe: 'produtos' }, ...Object.values(LOJA_DE_CONSUMIVEIS).map(({ id, efeito, preco }) => produto(id, figura(desenhos.icones[id]), CONSUMIVEIS[id as IdDeConsumivel].nome, efeito, preco))),
      no('h2', {}, 'Material'),
      no('ul', { classe: 'produtos' }, ...Object.values(MATERIAIS).flatMap((m) => (m.preco === undefined ? [] : [produto(m.id, figura(desenhos.materiais[m.id]), m.nome, `Grau ${GRAUS[m.grau].romano}. Também vem de: ${m.vem.toLowerCase()}`, m.preco)]))))];
  }

  function desenhar(): void {
    const quem = aba === 'loja' ? 'zita' : 'gorete';
    const comFoco = document.activeElement instanceof HTMLElement ? document.activeElement.dataset['chave'] : undefined;
    prata.textContent = escreverNumero(conta().prata);
    const pontos = conta().maestrias[OFICINA] ?? 0;
    const nivel = nivelDe(pontos);
    const barra = no('i');
    barra.style.setProperty('--parte', String((pontos - pontosAte(nivel)) / (pontosAte(nivel + 1) - pontosAte(nivel))));
    const abas = ([['restaurar', 'Restaurar', 'martelo'], ['consertar', 'Consertar', 'gasta'], ['criar', 'Criar', 'novo'], ['loja', 'Loja', 'moeda']] as const).map(([id, nome, sinal]) => {
      const b = no('button', { classe: 'aba-nova', chave: `aba-${id}`, aoClicar: () => ((aba = id), desenhar()) }, figura(desenhos.sinais[sinal], 'sinal'), nome);
      b.setAttribute('aria-pressed', String(id === aba));
      return b;
    });
    const rolagem = corpo.querySelector('.prateleira')?.scrollTop ?? 0;
    corpo.replaceChildren(
      no('div', { classe: 'abas-novas' }, ...abas, no('label', { classe: 'empurra amostrinha' }, escolha('Onde você está', [['perto', 'Perto dela'], ['longe', 'Longe']], perto ? 'perto' : 'longe', (v) => ((perto = v === 'perto'), desenhar())))),
      no('div', { classe: 'quem-atende' }, figura(moradores[quem], 'rosto-dela'),
        no('div', {}, no('h2', {}, quem === 'zita' ? 'Zita Miúda, dona da venda' : 'Gorete Fuligem, mestra da oficina'), no('p', {}, quem === 'zita' ? 'Leva dois. Um para agora e um para quando der errado.' : aba === 'criar' ? 'Sem relíquia vai o dobro de material. Mas sai.' : 'Ela está quebrada, não morta. Passe para cá.')),
        quem === 'gorete' && comCartao(no('div', { classe: 'oficio' }, no('span', {}, 'Maestria da oficina ', no('b', {}, String(nivel))), barra, no('small', {}, `Suas peças saem com +${porCento(qualidadeDaOficina(nivel))}`)), () => [no('strong', {}, 'Maestria da oficina'), no('p', {}, 'Cada peça restaurada ou criada ensina. Quanto maior, melhor a qualidade do que sai.')])),
      ...(perto ? [no('div', { classe: 'trabalho', dados: { aba } }, ...({ restaurar, consertar, criar, loja })[aba]())] : [no('div', { classe: 'longe' }, no('p', {}, quem === 'zita' ? 'A Zita vende no mercado de Halmere.' : 'A Gorete trabalha na oficina, em Halmere.'), no('button', { classe: 'botao-novo forte grande', aoClicar: () => verNoMapa(quem) }, 'Ver no mapa'))]),
    );
    const prateleira = corpo.querySelector('.prateleira');
    if (prateleira) prateleira.scrollTop = rolagem;
    esconderCartao();
    if (comFoco) corpo.querySelector<HTMLElement>(`[data-chave="${comFoco}"]`)?.focus({ preventScroll: true });
  }
  remota.aoMudar(() => !raiz.hidden && desenhar());
  return { raiz, desenhar, irPara: (qual: Aba) => ((aba = qual), desenhar()) };
}
