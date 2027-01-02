import { describe, expect, test } from 'vitest';
import { itemComum, PECAS_DO_COMECO, pontosAte, BASES, type Conta, type Item, type LugarNoCorpo, type Pedido } from '@segundo-sopro/itens';
import { criarContaRemota } from '../src/bolsa/conta.ts';
import { comparar, desenhoDaPeca, fichaDaMao, maestriasQueSubiram, oQueFalta } from '../src/bolsa/textos.ts';

function contaNova(): Conta {
  let id = 0;
  const itens: Item[] = [];
  const vestidos: Partial<Record<LugarNoCorpo, number>> = {};
  for (const base of PECAS_DO_COMECO.espada!) {
    itens.push(itemComum(++id, base));
    vestidos[BASES[base]!.lugar] = id;
  }
  itens.push(itemComum(++id, 'arco1'));
  vestidos.segunda = id;
  return { nome: 'ana', prata: 0, itens, vestidos, pilhas: {}, maestrias: {}, consumivel: undefined };
}
const com = (conta: Conta, item: Partial<Item> & { base: string }): [Conta, Item] => {
  const novo = { ...itemComum(99, item.base), ...item };
  return [{ ...conta, itens: [...conta.itens, novo] }, novo];
};

describe('a conta no navegador', () => {
  const arrumar = () => {
    const mandados: [string, Pedido][] = [];
    const remota = criarContaRemota((chave, pedido) => mandados.push([chave, pedido]));
    return { mandados, remota };
  };
  test('a resposta certa chega a quem pediu', async () => {
    const { mandados, remota } = arrumar();
    const [a, b] = [remota.pedir({ tipo: 'consertarTudo' }), remota.pedir({ tipo: 'desmanchar', item: 3 })];
    remota.responder(mandados[1]![0], { ok: true });
    remota.responder(mandados[0]![0], { ok: false, porque: 'não' });
    expect([await a, await b]).toEqual([{ ok: false, porque: 'não' }, { ok: true }]);
  });
  test('quando a ligação volta, repete com a mesma chave só o que ficou sem resposta', () => {
    const { mandados, remota } = arrumar();
    void remota.pedir({ tipo: 'consertarTudo' });
    void remota.pedir({ tipo: 'desmanchar', item: 3 });
    remota.responder(mandados[0]![0], { ok: true });
    remota.voltou();
    expect(mandados).toHaveLength(3);
    expect(mandados[2]).toEqual(mandados[1]);
  });
});

describe('o que a tela diz', () => {
  test('comparar mostra só o que muda, e se é melhor', () => {
    const [conta, item] = com(contaNova(), { base: 'espadaLonga1', qualidade: 0.05, atributos: [{ id: 'reducaoDeRecarga', valor: 3 }] });
    expect(comparar(conta, 1, item)).toEqual([
      { nome: 'Golpe básico', de: '15', para: '15,8', melhor: true },
      { nome: 'Recarga', de: '100%', para: '97%', melhor: true },
    ]);
  });
  test('o nível de um ofício aparece com o nome dele', () => {
    const antes = contaNova();
    const depois = { ...antes, maestrias: { mineracao: 5000, colheita: 5000 } };
    expect(maestriasQueSubiram(antes, depois).map((texto) => texto.replace(/: \d+$/, ''))).toEqual(['Maestria de Mineração', 'Maestria de Colheita']);
  });
  test('comparar com arma de outra família avisa que o golpe é outro', () => {
    const [conta, item] = com(contaNova(), { base: 'arco1' });
    expect(comparar(conta, 1, item)).toEqual([{ nome: 'Golpe básico', de: '15', para: '10', melhor: false }]);
  });
  test('a ficha sempre mostra golpe, vida, Sopro e crítico, e o resto só quando existe', () => {
    expect(fichaDaMao(contaNova(), 1).map(({ nome }) => nome)).toEqual(['Golpe básico', 'Vida', 'Sopro', 'Chance de crítico', 'Dano crítico', 'Resistência']);
  });
  test('o que falta separa o que a loja vende do que só cai de monstro', () => {
    const conta = { ...contaNova(), prata: 50, pilhas: { cobre: 4 } };
    expect(oQueFalta(conta, { prata: 40, materiais: { cobre: 6, presaPequena: 2 } })).toEqual({
      daLoja: { cobre: 2 }, precoDaLoja: 12, deMonstro: { presaPequena: 2 }, prata: 2,
    });
  });
  test('só a Maestria que subiu vira aviso', () => {
    const antes = contaNova();
    const depois = { ...antes, maestrias: { arco: pontosAte(3) } };
    expect(maestriasQueSubiram(antes, depois)).toEqual(['Maestria de Arco: 3']);
    expect(maestriasQueSubiram(depois, depois)).toEqual([]);
  });
  test('toda peça tem desenho', () => {
    for (const base of Object.keys(BASES)) expect(desenhoDaPeca(base)).toBeTruthy();
  });
});
