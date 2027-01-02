import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
  caminhoNaTeia, CONTA_DE_TESTES, inteiroDe, lerPedidoDaArvore, MAXIMO_DE_PONTOS, partidoDe, PO_DE_ENTALHE, PRATA_POR_PONTO, TEMPO_GRATIS,
  type PedidoDaArvore,
} from '@segundo-sopro/arvore';
import { pontosAte } from '@segundo-sopro/itens';
import { abrirContas, estadoNovo, type Contas, type Estado } from '../src/conta/contas.ts';
import { comConjuntos } from './antigo.ts';

const APARENCIA = { raca: 'humano', corpo: 0, pele: 2, cabelo: 3, corDoCabelo: 1, barba: 0, orelhas: 0, cauda: 0, pelagem: 0, rosto: 0, olhos: 0, corDosOlhos: 0, marca: 0 } as const;
let contas: Contas;
let ana: number;
let n = 0;
const chave = () => `teste-${n++}`;
const pedir = (pedido: PedidoDaArvore, qual = chave()) => contas.pedirNaArvore(ana, qual, pedido);
const ver = () => contas.arvore(ana);
/** Um diário com sete feitos: quatro Faróis, três fendas e o Carrasco são oito. */
const viajada: Partial<Estado> = { farois: ['halmere', 'trigais', 'moinhos', 'bosque'], fenda: 3 };
const guardar = (resto: Partial<Estado>) => contas.guardar(ana, '', { ...estadoNovo(), ...resto });
/** O primeiro Fruto da Brasa e o caminho até ele. */
const FAISCA = caminhoNaTeia(new Set(), 'brasa.r0.f');
const QUANTOS = FAISCA.length;

function comecar(caminho = ':memory:'): void {
  contas = abrirContas(caminho, () => 0.5);
  ana = contas.entrar('ana');
  contas.criarPersonagem(ana, 'criar', { nome: 'Ana', aparencia: APARENCIA, origem: 'cacador', bencao: 'olho' });
}
beforeEach(() => comecar());
afterEach(() => {
  expect(contas.conferir()).toEqual([]);
  contas.fechar();
});

describe('pontos', () => {
  test('o personagem novo já tem os pontos do primeiro Farol, e nenhum gasto', () => {
    expect(ver()).toMatchObject({ planta: 0, feitos: ['farol-halmere'], saldo: 3, gratis: true, meus: [], plantas: [{ pontos: [] }, { pontos: [] }, { pontos: [] }] });
  });
  test('quem já jogou recebe na hora os pontos do que já fez', () => {
    guardar(viajada);
    expect(ver().saldo).toBe(24);
    guardar({ ...viajada, descobertas: ['porta', 'fazenda', 'moinhoDeBento'] });
    expect([ver().feitos.length, ver().saldo]).toEqual([11, 33]);
  });
  test('a Maestria de qualquer arma também dá pontos', () => {
    contas.receber(ana, chave(), { pontos: { arco: pontosAte(13), espadaLonga: pontosAte(20) } });
    expect(ver().saldo).toBe(3 + 3 + 5);
  });
  test('pegar fica guardado e vale na luta', () => {
    guardar(viajada);
    expect(pedir({ tipo: 'plantar', pontos: FAISCA })).toEqual({ ok: true });
    expect(ver().plantas[0].pontos).toEqual(FAISCA);
    expect(contas.build(ana).tronco.regras).toEqual(['faisca']);
  });
  test('sem ponto, solto ou inventado: nada muda', () => {
    expect(pedir({ tipo: 'plantar', pontos: FAISCA })).toEqual({ ok: false, porque: `Faltam ${QUANTOS - 3} pontos.` });
    guardar(viajada);
    for (const pontos of [['brasa.r0.f'], ['espada.r0.f'], ['espada.nada']]) expect(pedir({ tipo: 'plantar', pontos }).ok).toBe(false);
    expect(ver().plantas[0].pontos).toEqual([]);
  });
  test('a conta de testes tem todos os pontos, e refazer é sempre grátis', () => {
    const testes = contas.entrar(CONTA_DE_TESTES);
    contas.criarPersonagem(testes, 'criar', { nome: 'Testes', aparencia: APARENCIA, origem: 'cacador', bencao: 'olho' });
    contas.guardar(testes, '', { ...estadoNovo(), jogado: TEMPO_GRATIS * 2 });
    expect(contas.arvore(testes)).toMatchObject({ saldo: MAXIMO_DE_PONTOS, gratis: true });
  });
});

describe('refazer', () => {
  const comPrata = (prata: number, jogado: number) => {
    guardar({ ...viajada, jogado });
    contas.receber(ana, chave(), { prata });
    expect(pedir({ tipo: 'plantar', pontos: FAISCA })).toEqual({ ok: true });
  };
  test('grátis nas primeiras dez horas', () => {
    comPrata(0, TEMPO_GRATIS - 1);
    expect(pedir({ tipo: 'plantar', pontos: [] })).toEqual({ ok: true });
  });
  test('depois, custa por ponto devolvido; pegar continua grátis', () => {
    comPrata(100, TEMPO_GRATIS);
    expect(contas.ver(ana).prata).toBe(100);
    expect(pedir({ tipo: 'plantar', pontos: [] })).toEqual({ ok: false, porque: `Faltam ${QUANTOS * PRATA_POR_PONTO - 100} de prata.` });
    expect(ver().plantas[0].pontos).toHaveLength(QUANTOS);
    expect(pedir({ tipo: 'plantar', pontos: FAISCA.slice(0, -1) })).toEqual({ ok: true });
    expect(contas.ver(ana).prata).toBe(100 - PRATA_POR_PONTO);
  });
  test('o mesmo pedido duas vezes cobra uma', () => {
    comPrata(1000, TEMPO_GRATIS);
    for (let i = 0; i < 3; i++) expect(pedir({ tipo: 'plantar', pontos: [] }, 'refazer-1')).toEqual({ ok: true });
    expect(contas.ver(ana).prata).toBe(1000 - QUANTOS * PRATA_POR_PONTO);
  });
  test('três builds guardadas: trocar entre elas é grátis', () => {
    comPrata(0, TEMPO_GRATIS);
    expect(pedir({ tipo: 'trocarPlanta', planta: 2 })).toEqual({ ok: true });
    expect(ver().plantas[2].pontos).toEqual([]);
    expect(contas.build(ana).tronco.regras).toEqual([]);
    pedir({ tipo: 'plantar', pontos: caminhoNaTeia(new Set(), 'raiz.r0.f') });
    pedir({ tipo: 'trocarPlanta', planta: 0 });
    expect(contas.build(ana).tronco.regras).toEqual(['faisca']);
    expect(contas.ver(ana).prata).toBe(0);
  });
});

describe('entalhes', () => {
  const comPartido = (quantos = 1) => contas.receber(ana, chave(), { prata: 500, pilhas: { ecoFraco: 20, [partidoDe('repetir')]: quantos } });
  test('do partido à habilidade', () => {
    comPartido();
    expect(pedir({ tipo: 'gravarEntalhe', entalhe: 'repetir' }).ok).toBe(false);
    expect(pedir({ tipo: 'restaurarEntalhe', entalhe: 'repetir' })).toEqual({ ok: true });
    expect(contas.ver(ana)).toMatchObject({ prata: 440, pilhas: { ecoFraco: 16, [inteiroDe('repetir')]: 1 } });
    expect(pedir({ tipo: 'entalhar', habilidade: 'esfera', entalhes: ['repetir'] }).ok).toBe(false);
    expect(pedir({ tipo: 'gravarEntalhe', entalhe: 'repetir' })).toEqual({ ok: true });
    expect(contas.ver(ana).pilhas[inteiroDe('repetir')]).toBeUndefined();
    expect(ver().meus).toEqual(['repetir']);
    expect(pedir({ tipo: 'entalhar', habilidade: 'esfera', entalhes: ['repetir'] })).toEqual({ ok: true });
    expect(contas.build(ana).entalhes).toEqual({ esfera: ['repetir'] });
  });
  test('o repetido vira pó, e o pó restaura outro', () => {
    comPartido(2);
    pedir({ tipo: 'restaurarEntalhe', entalhe: 'repetir' });
    pedir({ tipo: 'gravarEntalhe', entalhe: 'repetir' });
    expect(pedir({ tipo: 'moerEntalhe', entalhe: 'repetir' })).toEqual({ ok: true });
    expect(contas.ver(ana).pilhas[PO_DE_ENTALHE]).toBe(2);
    contas.receber(ana, chave(), { pilhas: { [partidoDe('partir')]: 1 } });
    pedir({ tipo: 'restaurarEntalhe', entalhe: 'partir' });
    expect(contas.ver(ana).pilhas).toEqual({ ecoFraco: 16, [inteiroDe('partir')]: 1 });
  });
  test('o único não dá para moer, e sem prata nada se gasta', () => {
    contas.receber(ana, chave(), { pilhas: { ecoFraco: 20, [partidoDe('repetir')]: 1 } });
    expect(pedir({ tipo: 'moerEntalhe', entalhe: 'repetir' }).ok).toBe(false);
    expect(pedir({ tipo: 'restaurarEntalhe', entalhe: 'repetir' }).ok).toBe(false);
    expect(contas.ver(ana).pilhas).toEqual({ ecoFraco: 20, [partidoDe('repetir')]: 1 });
  });
  test('o segundo encaixe abre com a Maestria', () => {
    contas.receber(ana, chave(), { prata: 500, pilhas: { ecoFraco: 20, [partidoDe('repetir')]: 1, [partidoDe('abalar')]: 1 } });
    for (const entalhe of ['repetir', 'abalar'] as const) {
      pedir({ tipo: 'restaurarEntalhe', entalhe });
      pedir({ tipo: 'gravarEntalhe', entalhe });
    }
    const dois: PedidoDaArvore = { tipo: 'entalhar', habilidade: 'corteQueAvanca', entalhes: ['repetir', 'abalar'] };
    expect(pedir(dois).ok).toBe(false);
    contas.receber(ana, chave(), { pontos: { espadaLonga: pontosAte(25) } });
    expect(pedir(dois)).toEqual({ ok: true });
  });
});

describe('o que chega de fora', () => {
  test.each([
    undefined, null, 3, {}, { tipo: 'plantar' }, { tipo: 'plantar', pontos: ['x'] }, { tipo: 'plantar', pontos: 'brasa.r0.f' },
    { tipo: 'trocarPlanta', planta: 3 }, { tipo: 'entalhar', habilidade: 'toString', entalhes: [] }, { tipo: 'entalhar', habilidade: 'esfera', entalhes: ['voar'] },
    { tipo: 'gravarEntalhe', entalhe: 'constructor' }, { tipo: 'ganharPontos' },
  ])('o pedido estranho %j não passa', (valor) => expect(lerPedidoDaArvore(valor)).toBeUndefined());
  test('o pedido certo passa sem o que veio a mais', () => {
    expect(lerPedidoDaArvore({ tipo: 'plantar', pontos: FAISCA, saldo: 99 })).toEqual({ tipo: 'plantar', pontos: FAISCA });
  });
});

describe('no disco', () => {
  let pasta: string;
  beforeEach(() => void (pasta = mkdtempSync(join(tmpdir(), 'arvore-'))));
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));
  const reabrir = (mexer: (banco: DatabaseSync) => void) => {
    contas.fechar();
    const banco = new DatabaseSync(join(pasta, 'jogo.sqlite'));
    mexer(banco);
    banco.close();
    contas = abrirContas(join(pasta, 'jogo.sqlite'));
  };
  test('a árvore continua lá depois de desligar', () => {
    contas.fechar();
    comecar(join(pasta, 'jogo.sqlite'));
    guardar(viajada);
    pedir({ tipo: 'plantar', pontos: FAISCA });
    reabrir(() => {});
    expect(ver().plantas[0].pontos).toEqual(FAISCA);
  });
  test('um ponto que sumiu volta para gastar, com o que ficou solto, e refazer fica grátis', () => {
    contas.fechar();
    comecar(join(pasta, 'jogo.sqlite'));
    guardar({ ...viajada, jogado: TEMPO_GRATIS });
    pedir({ tipo: 'plantar', pontos: FAISCA });
    expect(ver().gratis).toBe(false);
    const antigo = JSON.stringify([{ pontos: [FAISCA[0], 'brasa.sumiu', ...FAISCA.slice(2)], entalhes: {} }, { pontos: [], entalhes: {} }, { pontos: [], entalhes: {} }]);
    reabrir((banco) => void banco.prepare('UPDATE arvores SET versao = 1, plantas = ?').run(antigo));
    expect(ver()).toMatchObject({ gratis: true, plantas: [{ pontos: [FAISCA[0]] }, {}, {}] });
    // Gravar já na versão nova não acaba com o prazo
    pedir({ tipo: 'trocarPlanta', planta: 1 });
    expect(ver().gratis).toBe(true);
  });
  test('quem tinha a árvore de 150 pontos recebe todos de volta, e guarda os entalhes', () => {
    contas.fechar();
    comecar(join(pasta, 'jogo.sqlite'));
    guardar({ ...viajada, jogado: TEMPO_GRATIS });
    pedir({ tipo: 'plantar', pontos: FAISCA });
    const velha = JSON.stringify([{ tronco: ['tronco.brasa.b1'], entalhes: { esfera: ['repetir'] } }, { tronco: [], entalhes: {} }, { tronco: [], entalhes: {} }]);
    reabrir((banco) => {
      comConjuntos(banco);
      banco.exec("ALTER TABLE arvores ADD COLUMN galhos TEXT NOT NULL DEFAULT '{}'; DROP TABLE poderes; DROP TABLE cintos; ALTER TABLE contas DROP COLUMN botoes_das_pecas; ALTER TABLE itens DROP COLUMN trancada; ALTER TABLE itens DROP COLUMN nova; PRAGMA user_version = 3;");
      banco.prepare('UPDATE arvores SET versao = 1, plantas = ?').run(velha);
    });
    expect(ver()).toMatchObject({ gratis: true, saldo: 24, plantas: [{ pontos: [], entalhes: { esfera: ['repetir'] } }, { pontos: [] }, { pontos: [] }] });
  });
});
