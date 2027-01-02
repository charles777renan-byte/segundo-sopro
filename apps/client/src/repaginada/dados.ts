import { porNoBotao, problemaDoCinto, type PedidoDosPoderes, type PoderesDaConta } from '@segundo-sopro/historia';
import {
  ATRIBUTOS, BASES, conjuntosDaConta, custoDeConsertar, GRAUS, itemComum, LUGARES_NA_BOLSA, materialDoDesmanche, naBolsa, podeVestir, pontosAte, sortearReliquia, vestidosEmAlgum,
  type Conta, type Item, type NumeroDoConjunto, type Pedido, type Resposta,
} from '@segundo-sopro/itens';
import type { Cintos } from '@segundo-sopro/sim';
import { comparar } from '../bolsa/textos.ts';

// A conta de exemplo e um servidor de mentira: as duas interfaces pedem a ele, e as contas são as do jogo.

/** Um sorteio que se repete: a bolsa é sempre a mesma. */
function criarSorte(semente: number): () => number {
  let n = semente;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

export interface Exemplo {
  readonly conta: Conta;
  readonly poderes: PoderesDaConta;
  /** Peças que a pessoa trancou: ainda não existe no servidor. */
  readonly trancados: Set<number>;
  readonly novos: Set<number>;
  pedir(pedido: Pedido): Resposta;
  escolherPoderes(pedido: PedidoDosPoderes): Resposta;
  /** O que a luta rendeu. */
  ganhar(pilhas: Readonly<Record<string, number>>, prata: number, item?: boolean): Item | undefined;
  aoMudar(ouvir: () => void): void;
}

const COMUNS: readonly [NumeroDoConjunto, string, readonly string[]][] = [
  [1, 'espadaLonga1', ['guardiaoPeito1', 'guardiaoElmo1', 'guardiaoBotas1']],
  [2, 'arco1', ['cacadorPeito1', 'cacadorElmo1', 'cacadorBotas1']],
  [3, 'cajadoDeBrasa1', ['arcanistaPeito1', 'arcanistaElmo1', 'arcanistaBotas1']],
];

export function criarExemplo(): Exemplo {
  const sorte = criarSorte(1207);
  let proximo = 1;
  const itens: Item[] = [];
  const vestidos: Conta['vestidos'] = { 1: {}, 2: {}, 3: {} };
  for (const [n, arma, roupa] of COMUNS) {
    for (const base of [arma, ...roupa]) {
      const item = itemComum(proximo++, base);
      itens.push({ ...item, durabilidade: n === 1 ? 82 - itens.length * 17 : 100 });
      vestidos[n][BASES[base]!.lugar] = item.id;
    }
  }
  const novo = (): Item => ({ id: proximo++, ...sortearReliquia(sorte, sorte() < 0.4 ? 2 : 1, sorte() < 0.3 ? 'rara' : 'incomum') });
  for (let i = 0; i < 25; i++) {
    const item = novo();
    itens.push({ ...item, quebrada: i % 3 === 1, durabilidade: i % 8 === 0 ? 28 : i === 13 ? 0 : 100 });
  }
  const conta: Conta = {
    nome: 'exemplo', prata: 1240, itens, vestidos, consumivel: undefined, raca: 'humano',
    pilhas: {
      cobre: 48, ferro: 14, linho: 31, pinho: 12, peleCrua: 22, couroCurtido: 9, presaPequena: 64, palhaNegra: 17, contaDeOracao: 5, ecoFraco: 11, lagrimaSolida: 2,
      pocaoVermelha: 6, pocaoDeSopro: 3, oleoDeBrasa: 2, paoDeSal: 1,
    },
    maestrias: { espadaLonga: pontosAte(23) + 50, guardiao: pontosAte(18) + 20, arco: pontosAte(21), cacador: pontosAte(21), cajadoDeBrasa: pontosAte(20) + 9, arcanista: pontosAte(7) + 30 },
  };
  // Um anel já vestido mostra o caminho de tirar
  const anel = itens.find((i) => i.id > 12 && BASES[i.base]!.lugar === 'anel' && !i.quebrada);
  if (anel) vestidos[1].anel = anel.id;
  const poderes: { achados: PoderesDaConta['achados']; cintos: Cintos } = {
    achados: ['corteQueAvanca', 'flechaDividida', 'esfera', 'muralha', 'barreira', 'provocar', 'danca', 'temporal', 'corvos', 'fio', 'lua', 'poco', 'inverno', 'sombra', 'troca'],
    cintos: [
      { principal: 'corteQueAvanca', peito: 'muralha', elmo: 'inverno', suprema: 'danca' },
      { principal: 'flechaDividida', peito: 'fio', elmo: 'lua', quarto: 'troca', suprema: 'corvos' },
      { principal: 'esfera', peito: 'poco', elmo: 'lua', quarto: 'inverno', suprema: 'sombra' },
    ],
  };
  const ouvintes: (() => void)[] = [];
  const mudou = (): void => ouvintes.forEach((o) => o());
  const trancados = new Set<number>();
  const novos = new Set<number>([itens.at(-1)!.id, itens.at(-2)!.id, itens.at(-4)!.id]);
  const nao = (porque: string): Resposta => ({ ok: false, porque });

  function atender(pedido: Pedido): Resposta {
    const acha = (id: number) => conta.itens.find((i) => i.id === id);
    switch (pedido.tipo) {
      case 'vestir': {
        const item = acha(pedido.item);
        if (!item) return nao('Essa peça não está mais aqui.');
        if (!podeVestir(item, conta.maestrias)) return nao(item.quebrada ? 'Ela está quebrada. Leve à Gorete para restaurar.' : 'Falta Maestria para usar esta peça.');
        conta.vestidos[pedido.conjunto][BASES[item.base]!.lugar] = item.id;
        return { ok: true };
      }
      case 'tirar':
        if (naBolsa(conta).length >= LUGARES_NA_BOLSA) return nao('A bolsa está cheia.');
        delete conta.vestidos[pedido.conjunto][pedido.lugar];
        return { ok: true };
      case 'desmanchar': {
        const item = acha(pedido.item);
        if (!item || vestidosEmAlgum(conta).has(item.id)) return nao('Essa peça está em uso.');
        conta.itens = conta.itens.filter((i) => i !== item);
        for (const [id, quantos] of Object.entries(materialDoDesmanche(item))) conta.pilhas[id] = (conta.pilhas[id] ?? 0) + quantos;
        return { ok: true };
      }
      case 'consertar': {
        const item = acha(pedido.item);
        if (!item) return nao('Essa peça não está mais aqui.');
        const custo = custoDeConsertar(item);
        if (conta.prata < custo) return nao('Falta prata.');
        conta.prata -= custo;
        item.durabilidade = item.durabilidadeMaxima;
        return { ok: true };
      }
      case 'escolher':
        conta.consumivel = pedido.consumivel;
        return { ok: true };
      default:
        return nao('Na amostra, a oficina e a loja ficam fechadas.');
    }
  }

  return {
    conta, poderes, trancados, novos,
    pedir(pedido) {
      const resposta = atender(pedido);
      if (resposta.ok) mudou();
      return resposta;
    },
    escolherPoderes({ conjunto, cinto }) {
      const { arma } = conjuntosDaConta(conta)[conjunto - 1]!.equipamento;
      const problema = problemaDoCinto(cinto, arma, poderes.achados);
      if (problema) return nao(problema);
      poderes.cintos = poderes.cintos.map((c, i) => (i === conjunto - 1 ? cinto : c)) as unknown as Cintos;
      mudou();
      return { ok: true };
    },
    ganhar(pilhas, prata, comItem) {
      conta.prata += prata;
      for (const [id, quantos] of Object.entries(pilhas)) conta.pilhas[id] = (conta.pilhas[id] ?? 0) + quantos;
      let item: Item | undefined;
      if (comItem && naBolsa(conta).length < LUGARES_NA_BOLSA) {
        conta.itens.push((item = novo()));
        novos.add(item.id);
      }
      mudou();
      return item;
    },
    aoMudar: (ouvir) => void ouvintes.push(ouvir),
  };
}

export { porNoBotao };

// --- Contas que a interface nova mostra --------------------------------------------------------------

/** Vale mais do que a peça atual? Só compara o que troca um pelo outro sem mudar o jeito de lutar. */
export function valeMais(conta: Conta, conjunto: NumeroDoConjunto, item: Item): boolean {
  if (item.quebrada || !podeVestir(item, conta.maestrias)) return false;
  const { lugar, familia } = BASES[item.base]!;
  const atual = conta.itens.find(({ id }) => id === conta.vestidos[conjunto][lugar]);
  if (atual?.id === item.id) return false;
  if (!atual) return true;
  if (lugar !== 'capa' && lugar !== 'anel' && lugar !== 'amuleto' && BASES[atual.base]!.familia !== familia) return false;
  const mudancas = comparar(conta, conjunto, item);
  const boas = mudancas.filter(({ melhor }) => melhor).length;
  return boas > mudancas.length - boas;
}

/** O quanto um atributo saiu bom, de 0 a 1, e entre que valores ele podia cair. */
export function sorteDoAtributo(item: Item, { id, valor }: Item['atributos'][number]): { parte: number; de: number; ate: number } {
  const { minimo, maximo } = ATRIBUTOS.find((a) => a.id === id)!;
  const { faixa } = GRAUS[BASES[item.base]!.grau];
  const [de, ate] = [Math.max(0.1, Math.round(minimo * faixa * 10) / 10), Math.round(maximo * faixa * 10) / 10];
  return { parte: Math.min(1, Math.max(0, (valor - de) / (ate - de || 1))), de, ate };
}

/** O lugar em poucas palavras, para caber embaixo do desenho. O cartão tem a frase inteira. */
export const pistaCurta = (onde: string): string => {
  const curta = onde.replace(/^O Antigo lembra del[ae] /, '').replace(/^No fundo de uma /, '').split(/[:,.]/)[0]!;
  return curta[0]!.toUpperCase() + curta.slice(1);
};
