import { describe, expect, test } from 'vitest';
import { atributosBase, CONJUNTOS } from '@segundo-sopro/sim';
import {
  ATRIBUTOS, BASES, conferirCatalogo, custoDeConsertar, custoDeCriar, custoDeRestaurar, DADOS, forcaDoConjunto, itemComum, lerPedido,
  materialDoDesmanche, nivelDe, nomeDoItem, PECAS_INICIAIS, podeVestir, pontosAte, qualidadeDaOficina, sortearReliquia,
  type Dados, type Item, type Pecas,
} from '../src/index.ts';

function sorteio(semente = 7): () => number {
  let s = semente;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}
const vestir = (...ids: string[]): Pecas => Object.fromEntries(ids.map((id, i) => [BASES[id]!.lugar, itemComum(i + 1, id)]));
const GUARDIAO = ['espadaLonga1', 'guardiaoPeito1', 'guardiaoElmo1', 'guardiaoBotas1'];
const com = (item: Item, mudanca: Partial<Item>): Item => ({ ...item, ...mudanca });

describe('catálogo', () => {
  const copia = () => structuredClone(DADOS) as Dados;
  test('o do jogo está certo', () => expect(() => conferirCatalogo(copia())).not.toThrow());
  test('recusa id repetido e diz qual', () => {
    const dados = copia();
    dados.bases.push({ ...dados.bases[0]! });
    expect(() => conferirCatalogo(dados)).toThrow(/bases.*espadaLonga1.*repetido/);
  });
  test('recusa campo com o tipo errado', () => {
    const dados = copia();
    (dados.bases[2] as unknown as Record<string, unknown>)['grau'] = 'dois';
    expect(() => conferirCatalogo(dados)).toThrow(/bases\[2\].*grau/);
  });
  test('recusa material que não existe', () => {
    const dados = copia();
    dados.bases[0]!.material = 'vento';
    expect(() => conferirCatalogo(dados)).toThrow(/vento/);
  });
  test('recusa habilidade que falta ou que o jogo não tem', () => {
    const dados = copia();
    dados.habilidades.pop();
    expect(() => conferirCatalogo(dados)).toThrow(/carga/);
  });
  test('as peças iniciais são os três conjuntos de sempre', () => {
    PECAS_INICIAIS.forEach((ids, i) => expect(forcaDoConjunto(vestir(...ids)).equipamento).toEqual(CONJUNTOS[i]));
  });
});

describe('força', () => {
  test('o conjunto comum do primeiro Grau vale os números de sempre', () => {
    expect(forcaDoConjunto(vestir(...GUARDIAO)).atributos).toEqual({ ...atributosBase(), resistencia: 0.15 });
  });
  test('a armadura segura parte do dano: a do Guardião mais, a do Arcanista menos, e gasta vale metade', () => {
    const defesa = (pecas: ReturnType<typeof vestir>) => forcaDoConjunto(pecas).atributos.resistencia;
    expect(PECAS_INICIAIS.map((ids) => Math.round(defesa(vestir(...ids)) * 100))).toEqual([15, 8, 4]);
    const pecas = vestir(...GUARDIAO);
    pecas.peito = com(pecas.peito!, { durabilidade: 0 });
    expect(defesa(pecas)).toBeCloseTo(0.11);
  });
  test('o segundo Grau dá 12% a mais de dano e de vida', () => {
    const { atributos } = forcaDoConjunto(vestir('espadaLonga2', 'guardiaoPeito2', 'guardiaoElmo2', 'guardiaoBotas2'));
    expect(atributos.dano).toBeCloseTo(1.12);
    expect(atributos.vidaMaxima).toBe(112);
  });
  test('qualidade e atributos aumentam o que devem', () => {
    const pecas = vestir(...GUARDIAO);
    pecas.arma = com(pecas.arma!, { qualidade: 0.1, atributos: [{ id: 'danoDaArma', valor: 5 }] });
    pecas.elmo = com(pecas.elmo!, { atributos: [{ id: 'chanceDeCritico', valor: 2 }] });
    pecas.anel = com(itemComum(9, 'anelLiso1'), { atributos: [{ id: 'chanceDeCritico', valor: 1 }] });
    const { atributos } = forcaDoConjunto(pecas);
    expect(atributos.dano).toBeCloseTo(1.1 * 1.05);
    expect(atributos.chanceDeCritico).toBeCloseTo(0.08);
  });
  test('peça gasta vale metade e perde os atributos', () => {
    const pecas = vestir(...GUARDIAO);
    pecas.arma = com(pecas.arma!, { durabilidade: 0, atributos: [{ id: 'danoDaArma', valor: 5 }] });
    expect(forcaDoConjunto(pecas).atributos.dano).toBeCloseTo(0.5);
  });
  test('recarga para em 40% e resistência em 50%', () => {
    const pecas = vestir(...GUARDIAO);
    pecas.elmo = com(pecas.elmo!, { atributos: [{ id: 'reducaoDeRecarga', valor: 90 }, { id: 'resistencia', valor: 90 }] });
    expect(forcaDoConjunto(pecas).atributos).toMatchObject({ recarga: 0.6, resistencia: 0.5 });
  });
  test('todo atributo do catálogo muda alguma coisa', () => {
    for (const { id } of ATRIBUTOS) {
      const pecas = vestir(...GUARDIAO);
      pecas.arma = com(pecas.arma!, { atributos: [{ id, valor: 10 }] });
      expect(forcaDoConjunto(pecas).atributos, id).not.toEqual(forcaDoConjunto(vestir(...GUARDIAO)).atributos);
    }
  });
});

describe('relíquias', () => {
  test('nascem quebradas, com os atributos da raridade, sem repetir e dentro da faixa', () => {
    const sorte = sorteio();
    for (let i = 0; i < 2000; i++) {
      const grau = i % 2 ? 1 : 2;
      const raridade = i % 3 ? 'incomum' : 'rara';
      const item = sortearReliquia(sorte, grau, raridade);
      const base = BASES[item.base]!;
      expect(base.grau).toBe(grau);
      expect(item.quebrada).toBe(true);
      expect(new Set(item.atributos.map((a) => a.id)).size).toBe(raridade === 'rara' ? 2 : 1);
      for (const { id, valor } of item.atributos) {
        const { minimo, maximo, onde } = ATRIBUTOS.find((a) => a.id === id)!;
        const faixa = grau === 1 ? 0.4 : 0.52;
        expect(onde).toContain(base.lugar);
        expect(valor).toBeGreaterThanOrEqual(minimo * faixa - 0.051);
        expect(valor).toBeLessThanOrEqual(maximo * faixa + 0.051);
      }
    }
  });
  test('algumas Raras têm nome próprio e lembrança', () => {
    const sorte = sorteio(3);
    const famosas = Array.from({ length: 4000 }, () => sortearReliquia(sorte, 1, 'rara')).filter((i) => i.famosa);
    expect(famosas.length).toBeGreaterThan(10);
    expect(nomeDoItem(famosas[0]!)).toBe(famosas[0]!.famosa);
  });
  test('o nome vem do primeiro atributo', () => {
    expect(nomeDoItem(com(itemComum(1, 'arco1'), { raridade: 'incomum', atributos: [{ id: 'danoDaArma', valor: 3 }] }))).toBe('Arco de Pastor do Carniceiro');
  });
});

describe('oficina', () => {
  test('restaurar custa o que a proposta diz', () => {
    const quebrada = (base: string, raridade: Item['raridade']) => com(itemComum(1, base), { raridade, quebrada: true });
    expect(custoDeRestaurar(quebrada('espadaLonga1', 'incomum'))).toEqual({ prata: 40, materiais: { cobre: 6, presaPequena: 2 } });
    expect(custoDeRestaurar(quebrada('espadaLonga2', 'rara'))).toEqual({ prata: 260, materiais: { ferro: 14, insigniaPartida: 7 } });
    expect(custoDeRestaurar(quebrada('cacadorBotas2', 'rara'))).toEqual({ prata: 260, materiais: { couroCurtido: 14, lagrimaSolida: 7 } });
  });
  test('criar gasta o dobro do material', () => {
    expect(custoDeCriar('arco1', 'comum')).toEqual({ prata: 20, materiais: { pinho: 12 } });
    expect(custoDeCriar('arco1', 'incomum')).toEqual({ prata: 40, materiais: { pinho: 12, presaPequena: 2 } });
  });
  test('desmanchar devolve menos do que criar gasta', () => {
    for (const { id } of Object.values(BASES)) {
      const devolve = Object.values(materialDoDesmanche(itemComum(1, id)))[0]!;
      expect(devolve).toBeLessThan(Object.values(custoDeCriar(id, 'incomum').materiais)[0]!);
    }
  });
  test('consertar custa pelo gasto, e o que está inteiro não custa', () => {
    const item = itemComum(1, 'arco1');
    expect(custoDeConsertar(item)).toBe(0);
    expect(custoDeConsertar(com(item, { durabilidade: 50 }))).toBeGreaterThan(custoDeConsertar(com(item, { durabilidade: 90 })));
  });
  test('a qualidade cresce com a Maestria até 10%', () => {
    expect([1, 50, 100].map(qualidadeDaOficina)).toEqual([0.001, 0.05, 0.1]);
  });
});

describe('Maestria', () => {
  test('vai de 1 a 100 e nunca passa', () => {
    expect([0, 27, 28, 1e9].map(nivelDe)).toEqual([1, 1, 2, 100]);
    for (let n = 1; n <= 100; n++) expect(nivelDe(pontosAte(n))).toBe(n);
  });
  test('o segundo Grau pede Maestria 10, e acessórios não pedem', () => {
    const item = itemComum(1, 'espadaLonga2');
    expect(podeVestir(item, {})).toBe(false);
    expect(podeVestir(item, { espadaLonga: pontosAte(10) })).toBe(true);
    expect(podeVestir(itemComum(1, 'anelLiso2'), {})).toBe(true);
    expect(podeVestir(com(itemComum(1, 'arco1'), { quebrada: true }), {})).toBe(false);
  });
});

test('os pedidos de arrumar a bolsa não confiam no que leem', () => {
  expect(lerPedido({ tipo: 'desmancharVarias', itens: [3, 4], prata: 9 })).toEqual({ tipo: 'desmancharVarias', itens: [3, 4] });
  for (const itens of [undefined, [], [3, 3], [0], ['3'], [1.5], Array.from({ length: 201 }, (_, i) => i + 1)]) expect(lerPedido({ tipo: 'desmancharVarias', itens })).toBeUndefined();
  expect(lerPedido({ tipo: 'trancar', item: 2, trancada: true })).toEqual({ tipo: 'trancar', item: 2, trancada: true });
  expect(lerPedido({ tipo: 'trancar', item: 2, trancada: 1 })).toBeUndefined();
  expect(lerPedido({ tipo: 'vistas' })).toEqual({ tipo: 'vistas' });
});
