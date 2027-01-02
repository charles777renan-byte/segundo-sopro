import { contratosDoTurno, jornadaNova, type Jornada } from '@segundo-sopro/historia';
import {
  BASES, custoDeConsertar, custoDeCriar, custoDeRestaurar, itemComum, itemNovo, LOJA_DE_CONSUMIVEIS, MATERIAIS, nivelDe, OFICINA, PECAS_DO_COMECO, PONTOS_DA_OFICINA, pontosAte, qualidadeDaOficina,
  sortearAtributos, sortearReliquia, vestidosNoCorpo, type Conta, type Custo, type Item, type LugarNoCorpo, type Pedido, type Resposta,
} from '@segundo-sopro/itens';
import type { Situacao } from '@segundo-sopro/rede';
import { criarContaRemota, type ContaRemota } from '../bolsa/conta.ts';
import { MAPAS } from '../mapas.ts';

// Uma conta e um diário de exemplo, com um servidor de mentira. Os custos e as contas são os do jogo.

function criarSorte(semente: number): () => number {
  let n = semente;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

export function criarConta(): ContaRemota {
  const sorte = criarSorte(77);
  let id = 0;
  const vestidos: Partial<Record<LugarNoCorpo, number>> = {};
  const itens: Item[] = [];
  // Uma armadura, a arma da mão e outra na reserva
  const vestir = (base: string, lugar: LugarNoCorpo): void => {
    itens.push({ ...itemComum(++id, base), durabilidade: [92, 28, 71, 100][id % 4]! });
    vestidos[lugar] = id;
  };
  for (const base of PECAS_DO_COMECO.espada!) vestir(base, BASES[base]!.lugar);
  vestir('arco1', 'segunda');
  for (let i = 0; i < 9; i++) itens.push({ id: ++id, ...sortearReliquia(sorte, i % 3 ? 1 : 2, i % 4 === 0 ? 'rara' : 'incomum') });
  const conta: Conta & { maestrias: Record<string, number> } = {
    nome: 'exemplo', prata: 486, itens, vestidos, consumivel: undefined, raca: 'humano',
    pilhas: { cobre: 21, ferro: 9, linho: 4, pinho: 12, peleCrua: 14, couroCurtido: 6, presaPequena: 11, palhaNegra: 1, contaDeOracao: 3, ecoFraco: 9, pocaoVermelha: 6, oleoDeBrasa: 2 },
    maestrias: { espadaLonga: pontosAte(14), guardiao: pontosAte(12), arco: pontosAte(11), cacador: pontosAte(10), [OFICINA]: pontosAte(4) + 30 },
  };
  const falta = ({ prata, materiais }: Custo): string | undefined =>
    conta.prata < prata ? `Faltam ${prata - conta.prata} de prata.` : Object.entries(materiais).map(([m, q]) => q > (conta.pilhas[m] ?? 0) && `Faltam ${q - (conta.pilhas[m] ?? 0)} de ${MATERIAIS[m]!.nome}.`).find((f): f is string => !!f);
  const pagar = ({ prata, materiais }: Custo): void => {
    conta.prata -= prata;
    for (const [m, q] of Object.entries(materiais)) conta.pilhas[m] = (conta.pilhas[m] ?? 0) - q;
  };
  const ensinar = (q: number): void => void (conta.maestrias[OFICINA] = (conta.maestrias[OFICINA] ?? 0) + q);
  const nao = (porque: string): Resposta => ({ ok: false, porque });

  function atender(p: Pedido): Resposta {
    const item = 'item' in p ? conta.itens.find((i) => i.id === p.item) : undefined;
    const qualidade = qualidadeDaOficina(nivelDe(conta.maestrias[OFICINA]));
    if (p.tipo === 'restaurar' && item) {
      const custo = custoDeRestaurar(item);
      const problema = falta(custo);
      if (problema) return nao(problema);
      pagar(custo);
      Object.assign(item, { quebrada: false, qualidade });
      ensinar(PONTOS_DA_OFICINA.restaurar[item.raridade]);
      return { ok: true };
    }
    if (p.tipo === 'consertarTudo' || p.tipo === 'consertar') {
      const quais = item ? [item] : conta.itens.filter((i) => vestidosNoCorpo(conta).has(i.id));
      const prata = quais.reduce((s, i) => s + custoDeConsertar(i), 0);
      if (prata > conta.prata) return nao('Falta prata.');
      conta.prata -= prata;
      for (const i of quais) i.durabilidade = i.durabilidadeMaxima;
      return { ok: true };
    }
    if (p.tipo === 'criar') {
      const custo = custoDeCriar(p.base, p.raridade);
      const problema = falta(custo);
      if (problema) return nao(problema);
      pagar(custo);
      conta.itens.push({ id: ++id, ...itemNovo(p.base, p.raridade, sortearAtributos(sorte, p.base, p.raridade === 'comum' ? 0 : 1, 1)), qualidade, nova: true });
      ensinar(PONTOS_DA_OFICINA.criar[p.raridade]);
      return { ok: true, item: id };
    }
    if (p.tipo === 'comprar') {
      const preco = (LOJA_DE_CONSUMIVEIS as Record<string, { preco: number }>)[p.id]?.preco ?? MATERIAIS[p.id]?.preco;
      if (preco === undefined) return nao('Ela não vende isso.');
      if (preco * p.quantos > conta.prata) return nao('Falta prata.');
      conta.prata -= preco * p.quantos;
      conta.pilhas[p.id] = (conta.pilhas[p.id] ?? 0) + p.quantos;
      return { ok: true };
    }
    return nao('Isso não está na amostra.');
  }
  const remota: ContaRemota = criarContaRemota((chave, pedido) => queueMicrotask(() => {
    const resposta = atender(pedido);
    if (resposta.ok) remota.receber({ ...conta, itens: [...conta.itens], pilhas: { ...conta.pilhas } });
    remota.responder(chave, resposta);
  }));
  remota.receber(conta);
  return remota;
}

export function criarSituacao(): Situacao {
  const jornada: Jornada = {
    ...jornadaNova(), feitas: ['acordar', 'coelho', 'trigo'],
    andamento: { dentro: { passo: 1, feito: 0 }, ferramenta: { passo: 1, feito: 2, alvos: ['enxada1', 'enxada3'] } },
  };
  const lugares = (['trigais', 'moinhos', 'bosque'] as const).map((m) => ({
    mapa: m, nomeDoMapa: MAPAS[m].nome, farol: MAPAS[m].pontos.find((p) => p.tipo === 'farol')!.nome, nivel: MAPAS[m].nivel,
    acampamentos: MAPAS[m].acampamentos.map(({ id, nome, elites }) => ({ id, nome, elite: elites > 0 })),
  }));
  const [aceito, ...ofertas] = contratosDoTurno(5, lugares);
  jornada.contratos = [aceito!];
  return { personagem: { nome: 'Iara', aparencia: {} as never, origem: 'cacador', bencao: 'olho' }, jornada, farois: ['halmere', 'trigais', 'bosque'], farol: 'halmere', fenda: 1, ofertas };
}
