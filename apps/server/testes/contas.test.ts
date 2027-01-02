import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { BASES, maosDaConta, itemNovo, LUGARES_NA_BOLSA, naBolsa, OFICINA, pontosAte, type ItemNovo, type Pedido } from '@segundo-sopro/itens';
import { atributosBase } from '@segundo-sopro/sim';
import { abrirContas, type Contas } from '../src/conta/contas.ts';
import { comConjuntos } from './antigo.ts';

const APARENCIA = { raca: 'humano', corpo: 0, pele: 2, cabelo: 3, corDoCabelo: 1, barba: 0, orelhas: 0, cauda: 0, pelagem: 0, rosto: 0, olhos: 0, corDosOlhos: 0, marca: 0 };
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
  test('começa com uma arma e a armadura dela, sem reserva e sem prata', () => {
    const conta = ver();
    expect(conta).toMatchObject({ nome: 'ana', prata: 0, pilhas: {}, maestrias: {} });
    expect(conta.itens.map((i) => i.base)).toEqual(['espadaLonga1', 'guardiaoPeito1', 'guardiaoElmo1', 'guardiaoBotas1']);
    expect(naBolsa(conta)).toEqual([]);
    expect(maosDaConta(conta).map((c) => c!.atributos)).toEqual([{ ...atributosBase(), resistencia: 0.15 }]);
  });
  test('entrar de novo não dá as peças outra vez', () => {
    expect(contas.entrar('ana')).toBe(ana);
    expect(ver().itens).toHaveLength(4);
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
    const antiga = ver().vestidos.arma!;
    const item = achar(quebrada('espadaLonga1'));
    expect(pedir({ tipo: 'vestir', mao: 1, item })).toMatchObject({ ok: false });
    dar({ prata: 40, pilhas: { cobre: 6, presaPequena: 2 } });
    expect(pedir({ tipo: 'restaurar', item })).toMatchObject({ ok: true });
    expect(pedir({ tipo: 'vestir', mao: 1, item })).toMatchObject({ ok: true });
    expect(ver().vestidos.arma).toBe(item);
    expect(naBolsa(ver()).map((i) => i.id)).toEqual([antiga]);
    expect(maosDaConta(ver())[0].atributos.dano).toBeCloseTo(1.04 * 1.001);
  });
  test('o segundo Grau espera a Maestria', () => {
    dar({ prata: 500, pilhas: { ferro: 16 } });
    const criada = pedir({ tipo: 'criar', base: 'espadaLonga2', raridade: 'comum' });
    if (!criada.ok) throw new Error(criada.porque);
    const vestir = () => pedir({ tipo: 'vestir', mao: 1, item: criada.item! });
    expect(vestir()).toMatchObject({ ok: false, porque: expect.stringMatching(/Maestria 10/) });
    dar({ pontos: { espadaLonga: pontosAte(10) } });
    expect(vestir().ok).toBe(true);
  });
  test('arma não sai sem outra no lugar; anel sai', () => {
    expect(pedir({ tipo: 'tirar', lugar: 'arma' }).ok).toBe(false);
    expect(pedir({ tipo: 'tirar', lugar: 'anel' }).ok).toBe(false);
  });
  test('ninguém mexe no item de outra conta', () => {
    const bia = contas.entrar('bia');
    const dela = contas.ver(bia).itens[0]!.id;
    for (const tipo of ['restaurar', 'consertar', 'desmanchar'] as const) expect(pedir({ tipo, item: dela }).ok).toBe(false);
    expect(pedir({ tipo: 'vestir', mao: 1, item: dela }).ok).toBe(false);
  });
});

/** Põe uma arma inteira na reserva e diz qual é. */
function empunhar(base: string): number {
  const item = achar(itemNovo(base, 'comum'));
  expect(pedir({ tipo: 'vestir', mao: 2, item })).toMatchObject({ ok: true });
  return item;
}

describe('a mão e a reserva', () => {
  const armas = () => [ver().vestidos.arma, ver().vestidos.segunda];
  test('a reserva aceita uma arma de qualquer tipo, até igual à da mão, e a armadura é a mesma', () => {
    const arco = empunhar('arco1');
    expect(maosDaConta(ver()).map((m) => m!.equipamento)).toEqual([
      { arma: 'espada', peito: 'guardiao', elmo: 'guardiao', botas: 'guardiao' }, { arma: 'arco', peito: 'guardiao', elmo: 'guardiao', botas: 'guardiao' },
    ]);
    const espada = empunhar('espadaLonga1');
    expect(maosDaConta(ver()).map((m) => m!.equipamento.arma)).toEqual(['espada', 'espada']);
    expect(naBolsa(ver()).map((i) => i.id)).toEqual([arco]);
    expect(armas()).toContain(espada);
  });
  test('pôr na mão a que está na reserva troca as duas de lugar, com os poderes de cada uma', () => {
    const espada = ver().vestidos.arma!;
    const arco = empunhar('arco1');
    const [daEspada, doArco] = contas.poderes(ana).cintos;
    expect(pedir({ tipo: 'vestir', mao: 1, item: arco })).toMatchObject({ ok: true });
    expect(armas()).toEqual([arco, espada]);
    expect(contas.poderes(ana).cintos).toEqual([doArco, daEspada]);
    expect(naBolsa(ver())).toEqual([]);
  });
  test('uma arma na reserva chega com as teclas que já dá para encher', () => {
    contas.acharPoder(ana, 'lua');
    empunhar('arco1');
    expect(contas.poderes(ana).cintos[1]).toEqual({ principal: 'flechaDividida', quarto: 'lua' });
  });
  test('guardar uma deixa a outra, e a última não sai', () => {
    const espada = ver().vestidos.arma!;
    const arco = empunhar('arco1');
    const doArco = contas.poderes(ana).cintos[1];
    expect(pedir({ tipo: 'tirar', lugar: 'arma' })).toMatchObject({ ok: true });
    expect(armas()).toEqual([arco, undefined]);
    expect(contas.poderes(ana).cintos[0]).toEqual(doArco);
    expect(naBolsa(ver()).map((i) => i.id)).toEqual([espada]);
    expect(pedir({ tipo: 'tirar', lugar: 'arma' })).toMatchObject({ ok: false });
    expect(pedir({ tipo: 'vestir', mao: 2, item: arco })).toMatchObject({ ok: false });
    expect(pedir({ tipo: 'tirar', lugar: 'segunda' })).toMatchObject({ ok: false });
  });
  test('a da reserva não se desmancha, e os poderes dela só se escolhem se ela existe', () => {
    expect(contas.pedirNosPoderes(ana, chave(), { tipo: 'escolher', mao: 2, cinto: {} })).toMatchObject({ ok: false });
    const arco = empunhar('arco1');
    expect(pedir({ tipo: 'desmanchar', item: arco }).ok).toBe(false);
    expect(contas.pedirNosPoderes(ana, chave(), { tipo: 'escolher', mao: 2, cinto: {} })).toEqual({ ok: true });
  });
  test('a roupa da arca troca a do começo, uma vez só', () => {
    const uma = chave();
    for (let i = 0; i < 2; i++) expect(contas.comecarCom(ana, uma, 'arco')).toEqual({ ok: true });
    expect(ver().itens.map((i) => i.base)).toEqual(['arco1', 'cacadorPeito1', 'cacadorElmo1', 'cacadorBotas1']);
    expect(naBolsa(ver())).toEqual([]);
    expect(contas.poderes(ana).cintos).toEqual([{ principal: 'flechaDividida' }, {}]);
  });
  test('escolher na arca a roupa que já se veste não muda nada', () => {
    const antes = ver();
    contas.comecarCom(ana, chave(), 'espada');
    expect(ver()).toEqual(antes);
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
  test('cair gasta 10% do que se veste e da arma da mão, mas não da reserva, e consertar devolve quase tudo', () => {
    dar({ prata: 1000 });
    empunhar('arco1');
    for (let i = 0; i < 3; i++) contas.cair(ana, chave(), 1);
    const arma = () => ver().itens.find((i) => i.id === ver().vestidos.arma)!;
    expect(arma().durabilidade).toBe(70);
    expect(ver().itens.find((i) => i.id === ver().vestidos.segunda)!.durabilidade).toBe(100);
    expect(pedir({ tipo: 'consertarTudo' }).ok).toBe(true);
    expect(arma()).toMatchObject({ durabilidade: 97, durabilidadeMaxima: 97 });
    expect(ver().prata).toBeLessThan(1000);
    expect(pedir({ tipo: 'consertarTudo' }).ok).toBe(false);
  });
  test('desmanchar devolve material, mas não o que se veste', () => {
    const item = achar(quebrada('arco1'));
    expect(pedir({ tipo: 'desmanchar', item }).ok).toBe(true);
    expect(ver().pilhas).toEqual({ pinho: 3 });
    expect(ver().itens).toHaveLength(4);
    expect(pedir({ tipo: 'desmanchar', item: ver().vestidos.arma! }).ok).toBe(false);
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
    pedir({ tipo: 'vestir', mao: 2, item: inteira });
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
      comConjuntos(velho);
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

test('quem tinha três conjuntos fica com o último que usou, a arma de outro na reserva, e nada se perde', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'sopro-'));
  const arquivo = join(pasta, 'jogo.sqlite');
  try {
    let salvas = abrirContas(arquivo);
    const id = salvas.entrar('ana');
    const bases = [['arco1', 'cacadorPeito1', 'cacadorElmo1', 'cacadorBotas1'], ['cajadoDeBrasa1', 'arcanistaPeito1', 'arcanistaElmo1', 'arcanistaBotas1']];
    const novas = bases.map((uma, i) => uma.map((base, k) => (salvas.pegar(id, `${i}-${k}`, itemNovo(base, 'comum')) as { item: number }).item));
    salvas.criarPersonagem(id, 'criar', { nome: 'Ana', aparencia: APARENCIA, origem: 'estudante', bencao: 'mao' } as Parameters<typeof salvas.criarPersonagem>[2]);
    const antes = salvas.ver(id);
    salvas.fechar();
    const velho = new DatabaseSync(arquivo);
    comConjuntos(velho);
    novas.forEach((uma, i) => uma.forEach((item, k) => velho.prepare('INSERT INTO vestidos VALUES (?, ?, ?, ?)').run(id, i + 2, ['arma', 'peito', 'elmo', 'botas'][k]!, item)));
    velho.prepare('UPDATE cintos SET cintos = ?').run(JSON.stringify([{ principal: 'corteQueAvanca' }, { principal: 'flechaDividida' }, { principal: 'esfera', peito: 'barreira' }]));
    velho.exec(`UPDATE personagens SET estado = json_set(estado, '$.lugar', json('{"mapa":"halmere","x":1,"z":2,"conjunto":3}'))`);
    velho.close();

    salvas = abrirContas(arquivo);
    const agora = salvas.ver(id);
    const nome = (item: number | undefined) => agora.itens.find((i) => i.id === item)?.base;
    expect(Object.fromEntries(Object.entries(agora.vestidos).map(([lugar, item]) => [lugar, nome(item)]))).toEqual({
      arma: 'cajadoDeBrasa1', segunda: 'espadaLonga1', peito: 'arcanistaPeito1', elmo: 'arcanistaElmo1', botas: 'arcanistaBotas1',
    });
    expect(agora.itens.map((i) => i.id)).toEqual(antes.itens.map((i) => i.id));
    // O que saiu do corpo foi para a bolsa com cadeado: um desmanche distraído não leva
    expect(naBolsa(agora).map((i) => [i.base, i.trancada])).toEqual([...['guardiaoPeito1', 'guardiaoElmo1', 'guardiaoBotas1'], ...bases[0]!].map((base) => [base, true]));
    expect(agora.itens.filter((i) => Object.values(agora.vestidos).includes(i.id)).some((i) => i.trancada)).toBe(false);
    expect(salvas.poderes(id).cintos).toEqual([{ principal: 'esfera', peito: 'barreira' }, { principal: 'corteQueAvanca' }]);
    expect(salvas.personagem(id)!.estado.lugar).toEqual({ mapa: 'halmere', x: 1, z: 2, mao: 1 });
    expect(salvas.conferir()).toEqual([]);
    expect(existsSync(`${arquivo}.versao7`)).toBe(true);
    salvas.fechar();
  } finally {
    rmSync(pasta, { recursive: true });
  }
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
