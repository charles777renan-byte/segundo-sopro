import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { BASES, conjuntosDaConta, itemNovo, LUGARES_NA_BOLSA, naBolsa, OFICINA, pontosAte, type ItemNovo, type Pedido } from '@segundo-sopro/itens';
import { atributosBase } from '@segundo-sopro/sim';
import { abrirContas, type Contas } from '../src/conta/contas.ts';

let contas: Contas;
let ana: number;
let n = 0;
const chave = () => `teste-${n++}`;
const pedir = (pedido: Pedido, qual = chave()) => contas.pedir(ana, qual, pedido);
const ver = () => contas.ver(ana);
const dar = (lucro: Parameters<Contas['receber']>[2]) => contas.receber(ana, chave(), lucro);
const quebrada = (base: string, raridade: 'incomum' | 'rara' = 'incomum'): ItemNovo => ({
  ...itemNovo(base, raridade, [{ id: BASES[base]!.lugar === 'arma' ? 'danoDaArma' : 'vidaMaxima', valor: 4 }]),
  quebrada: true,
});
const achar = (item: ItemNovo) => {
  const resposta = contas.pegar(ana, chave(), item);
  if (!resposta.ok) throw new Error(resposta.porque);
  return resposta.item!;
};

beforeEach(() => {
  contas = abrirContas(':memory:');
  ana = contas.entrar('ana');
});
afterEach(() => {
  expect(contas.conferir()).toEqual([]);
  contas.fechar();
});

describe('conta nova', () => {
  test('começa com os três conjuntos comuns, sem prata', () => {
    const conta = ver();
    expect(conta).toMatchObject({ nome: 'ana', prata: 0, pilhas: {}, maestrias: {} });
    expect(conta.itens).toHaveLength(12);
    expect(naBolsa(conta)).toEqual([]);
    expect(conjuntosDaConta(conta).map((c) => c.atributos)).toEqual([0.15, 0.08, 0.04].map((resistencia) => ({ ...atributosBase(), resistencia })));
  });
  test('entrar de novo não dá as peças outra vez', () => {
    expect(contas.entrar('ana')).toBe(ana);
    expect(ver().itens).toHaveLength(12);
    expect(contas.entrar('bia')).not.toBe(ana);
  });
});

describe('o mesmo pedido duas vezes', () => {
  test('o saque só entra uma vez', () => {
    const uma = chave();
    contas.receber(ana, uma, { prata: 10, pilhas: { cobre: 2 }, pontos: { arco: 3 } });
    contas.receber(ana, uma, { prata: 10, pilhas: { cobre: 2 }, pontos: { arco: 3 } });
    expect(ver()).toMatchObject({ prata: 10, pilhas: { cobre: 2 }, maestrias: { arco: 3 } });
  });
  test('a relíquia pega duas vezes é uma só, e a resposta é a mesma', () => {
    const uma = chave();
    const primeira = contas.pegar(ana, uma, quebrada('arco1'));
    expect(contas.pegar(ana, uma, quebrada('arco1'))).toEqual(primeira);
    expect(naBolsa(ver())).toHaveLength(1);
  });
  test('comprar duas vezes com a mesma chave cobra uma', () => {
    dar({ prata: 100 });
    const uma = chave();
    pedir({ tipo: 'comprar', id: 'cobre', quantos: 5 }, uma);
    pedir({ tipo: 'comprar', id: 'cobre', quantos: 5 }, uma);
    expect(ver()).toMatchObject({ prata: 70, pilhas: { cobre: 5 } });
  });
  test('a chave de uma conta não serve para outra', () => {
    const uma = chave();
    const bia = contas.entrar('bia');
    contas.receber(ana, uma, { prata: 5 });
    contas.receber(bia, uma, { prata: 7 });
    expect([ver().prata, contas.ver(bia).prata]).toEqual([5, 7]);
  });
  test('um pedido recusado pode ser feito depois', () => {
    const uma = chave();
    expect(pedir({ tipo: 'comprar', id: 'cobre', quantos: 1 }, uma).ok).toBe(false);
    dar({ prata: 6 });
    expect(pedir({ tipo: 'comprar', id: 'cobre', quantos: 1 }, uma).ok).toBe(true);
  });
});

describe('vestir', () => {
  test('só o que está inteiro, e a peça antiga vai para a bolsa', () => {
    const antiga = ver().vestidos[1].arma!;
    const item = achar(quebrada('espadaLonga1'));
    expect(pedir({ tipo: 'vestir', conjunto: 1, item })).toMatchObject({ ok: false });
    dar({ prata: 40, pilhas: { cobre: 6, presaPequena: 2 } });
    expect(pedir({ tipo: 'restaurar', item })).toMatchObject({ ok: true });
    expect(pedir({ tipo: 'vestir', conjunto: 1, item })).toMatchObject({ ok: true });
    expect(ver().vestidos[1].arma).toBe(item);
    expect(naBolsa(ver()).map((i) => i.id)).toEqual([antiga]);
    expect(conjuntosDaConta(ver())[0].atributos.dano).toBeCloseTo(1.04 * 1.001);
  });
  test('o segundo Grau espera a Maestria', () => {
    dar({ prata: 500, pilhas: { ferro: 16 } });
    const criada = pedir({ tipo: 'criar', base: 'espadaLonga2', raridade: 'comum' });
    if (!criada.ok) throw new Error(criada.porque);
    const vestir = () => pedir({ tipo: 'vestir', conjunto: 1, item: criada.item! });
    expect(vestir()).toMatchObject({ ok: false, porque: expect.stringMatching(/Maestria 10/) });
    dar({ pontos: { espadaLonga: pontosAte(10) } });
    expect(vestir().ok).toBe(true);
  });
  test('arma não sai sem outra no lugar; anel sai', () => {
    expect(pedir({ tipo: 'tirar', conjunto: 1, lugar: 'arma' }).ok).toBe(false);
    expect(pedir({ tipo: 'tirar', conjunto: 1, lugar: 'anel' }).ok).toBe(false);
  });
  test('ninguém mexe no item de outra conta', () => {
    const bia = contas.entrar('bia');
    const dela = contas.ver(bia).itens[0]!.id;
    for (const tipo of ['restaurar', 'consertar', 'desmanchar'] as const) expect(pedir({ tipo, item: dela }).ok).toBe(false);
    expect(pedir({ tipo: 'vestir', conjunto: 1, item: dela }).ok).toBe(false);
  });
});

describe('oficina', () => {
  test('sem material, nada muda', () => {
    const item = achar(quebrada('arco1'));
    dar({ prata: 1000 });
    expect(pedir({ tipo: 'restaurar', item })).toMatchObject({ ok: false });
    expect(ver().prata).toBe(1000);
  });
  test('restaurar gasta, conserta a relíquia uma vez e ensina', () => {
    const item = achar(quebrada('arco1'));
    dar({ prata: 100, pilhas: { pinho: 9, presaPequena: 2 }, pontos: { [OFICINA]: pontosAte(50) } });
    expect(pedir({ tipo: 'restaurar', item }).ok).toBe(true);
    expect(ver()).toMatchObject({ prata: 60, pilhas: { pinho: 3 } });
    expect(ver().itens.find((i) => i.id === item)).toMatchObject({ quebrada: false, qualidade: 0.05 });
    expect(ver().maestrias[OFICINA]).toBeGreaterThan(pontosAte(50));
    expect(pedir({ tipo: 'restaurar', item }).ok).toBe(false);
  });
  test('cair gasta 10% do que se veste, e consertar devolve quase tudo', () => {
    dar({ prata: 1000 });
    for (let i = 0; i < 3; i++) contas.cair(ana, chave(), 1);
    const arma = () => ver().itens.find((i) => i.id === ver().vestidos[1].arma)!;
    expect(arma().durabilidade).toBe(70);
    expect(ver().itens.find((i) => i.id === ver().vestidos[2].arma)!.durabilidade).toBe(100);
    expect(pedir({ tipo: 'consertarTudo' }).ok).toBe(true);
    expect(arma()).toMatchObject({ durabilidade: 97, durabilidadeMaxima: 97 });
    expect(ver().prata).toBeLessThan(1000);
    expect(pedir({ tipo: 'consertarTudo' }).ok).toBe(false);
  });
  test('desmanchar devolve material, mas não o que se veste', () => {
    const item = achar(quebrada('arco1'));
    expect(pedir({ tipo: 'desmanchar', item }).ok).toBe(true);
    expect(ver().pilhas).toEqual({ pinho: 3 });
    expect(ver().itens).toHaveLength(12);
    expect(pedir({ tipo: 'desmanchar', item: ver().vestidos[1].arma! }).ok).toBe(false);
  });
  test('a bolsa tem fim', () => {
    for (let i = 0; i < LUGARES_NA_BOLSA; i++) achar(quebrada('arco1'));
    expect(contas.pegar(ana, chave(), quebrada('arco1'))).toMatchObject({ ok: false, porque: expect.stringMatching(/bolsa/i) });
    dar({ prata: 100, pilhas: { pinho: 12 } });
    expect(pedir({ tipo: 'criar', base: 'arco1', raridade: 'comum' }).ok).toBe(false);
    expect(ver().pilhas).toEqual({ pinho: 12 });
  });
  test('a loja não vende material de monstro nem acessório comum', () => {
    dar({ prata: 1000, pilhas: { cobre: 90 } });
    expect(pedir({ tipo: 'comprar', id: 'ecoFraco', quantos: 1 }).ok).toBe(false);
    expect(pedir({ tipo: 'criar', base: 'anelLiso1', raridade: 'comum' }).ok).toBe(false);
  });
});

describe('arrumar a bolsa', () => {
  const daBolsa = (id: number) => ver().itens.find((i) => i.id === id);
  test('a peça trancada não se desmancha até destrancar', () => {
    const item = achar(quebrada('arco1'));
    expect(pedir({ tipo: 'trancar', item, trancada: true }).ok).toBe(true);
    expect(daBolsa(item)?.trancada).toBe(true);
    expect(pedir({ tipo: 'desmanchar', item })).toMatchObject({ ok: false, porque: expect.stringMatching(/trancada/) });
    pedir({ tipo: 'trancar', item, trancada: false });
    expect(pedir({ tipo: 'desmanchar', item }).ok).toBe(true);
  });
  test('ninguém tranca a peça de outra conta', () => {
    const bia = contas.entrar('bia');
    expect(contas.pedir(bia, chave(), { tipo: 'trancar', item: achar(quebrada('arco1')), trancada: true }).ok).toBe(false);
  });
  test('várias de uma vez: ou todas, ou nenhuma', () => {
    const [um, dois, tres] = [achar(quebrada('arco1')), achar(quebrada('arco1')), achar(quebrada('arco1'))];
    pedir({ tipo: 'trancar', item: tres!, trancada: true });
    expect(pedir({ tipo: 'desmancharVarias', itens: [um!, dois!, tres!] }).ok).toBe(false);
    expect(ver().pilhas).toEqual({});
    expect(naBolsa(ver())).toHaveLength(3);
    const uma = chave();
    expect(pedir({ tipo: 'desmancharVarias', itens: [um!, dois!] }, uma).ok).toBe(true);
    pedir({ tipo: 'desmancharVarias', itens: [um!, dois!] }, uma);
    expect(ver().pilhas).toEqual({ pinho: 6 });
  });
  test('o que chega é novo até a pessoa olhar ou vestir; o do começo não é', () => {
    expect(ver().itens.some((i) => i.nova)).toBe(false);
    const item = achar(quebrada('arco1'));
    expect(daBolsa(item)?.nova).toBe(true);
    pedir({ tipo: 'vistas' });
    expect(daBolsa(item)?.nova).toBeUndefined();
    const inteira = achar(itemNovo('arco1', 'comum'));
    pedir({ tipo: 'vestir', conjunto: 2, item: inteira });
    expect(daBolsa(inteira)?.nova).toBeUndefined();
  });
  test('o progresso da versão 6 fica inteiro, sem nada trancado nem novo, e deixa uma cópia', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'sopro-'));
    const arquivo = join(pasta, 'jogo.sqlite');
    try {
      let salvas = abrirContas(arquivo);
      const id = salvas.entrar('ana');
      salvas.receber(id, 'a', { prata: 33, pilhas: { cobre: 4 }, pontos: { arco: 9 } });
      salvas.pegar(id, 'b', quebrada('capaDeViagem1'));
      salvas.pedir(id, 'c', { tipo: 'vistas' });
      const antes = salvas.ver(id);
      salvas.fechar();
      const velho = new DatabaseSync(arquivo);
      velho.exec('ALTER TABLE itens DROP COLUMN trancada; ALTER TABLE itens DROP COLUMN nova; PRAGMA user_version = 6;');
      velho.close();
      salvas = abrirContas(arquivo);
      expect(salvas.ver(salvas.entrar('ana'))).toEqual(antes);
      expect(salvas.conferir()).toEqual([]);
      salvas.fechar();
      expect(existsSync(`${arquivo}.versao6`)).toBe(true);
    } finally {
      rmSync(pasta, { recursive: true });
    }
  });
});

describe('consumíveis', () => {
  test('usar tira um, e nunca fica devendo', () => {
    dar({ prata: 36 });
    pedir({ tipo: 'comprar', id: 'pocaoVermelha', quantos: 2 });
    pedir({ tipo: 'escolher', consumivel: 'pocaoVermelha' });
    expect(ver().consumivel).toBe('pocaoVermelha');
    for (let i = 0; i < 3; i++) contas.consumir(ana, chave(), 'pocaoVermelha');
    expect(ver().pilhas).toEqual({});
  });
});

test('tudo continua lá depois de fechar e abrir', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'sopro-'));
  const arquivo = join(pasta, 'jogo.sqlite');
  try {
    let salvas = abrirContas(arquivo);
    const id = salvas.entrar('ana');
    salvas.receber(id, 'a', { prata: 33, pontos: { arco: 9 } });
    salvas.pegar(id, 'b', quebrada('capaDeViagem1'));
    const antes = salvas.ver(id);
    salvas.fechar();
    salvas = abrirContas(arquivo);
    expect(salvas.ver(salvas.entrar('ana'))).toEqual(antes);
    // A chave também continua valendo
    salvas.receber(id, 'a', { prata: 33 });
    expect(salvas.ver(id).prata).toBe(33);
    salvas.fechar();
  } finally {
    rmSync(pasta, { recursive: true });
  }
});
