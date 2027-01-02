import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
  caminhoAte, inteiroDe, lerPedidoDaArvore, partidoDe, pegar, PO_DE_ENTALHE, PRATA_POR_PONTO, semEscolhas, TEMPO_GRATIS,
  type Escolhas, type PedidoDaArvore,
} from '@segundo-sopro/arvore';
import { pontosAte } from '@segundo-sopro/itens';
import { abrirContas, estadoNovo, type Contas, type Estado } from '../src/conta/contas.ts';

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
const ate = (id: string, de: Escolhas = semEscolhas()) => pegar(de, caminhoAte(de, id));
const FAISCA = ate('tronco.brasa.f1');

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
  test('o personagem novo já tem o ponto do primeiro Farol, e nenhum gasto', () => {
    expect(ver()).toMatchObject({ planta: 0, feitos: ['farol-halmere'], saldo: { tronco: 1, espada: 0, arco: 0, cajado: 0 }, gratis: true, meus: [] });
  });
  test('quem já jogou recebe na hora os pontos do que já fez', () => {
    guardar(viajada);
    expect(ver().saldo.tronco).toBe(8);
    guardar({ ...viajada, descobertas: ['porta', 'fazenda', 'moinhoDeBento'], jornada: { ...estadoNovo().jornada, feitas: ['trigo', 'velas', 'receita'] } });
    // Há dezessete feitos, mas só doze pontos para gastar
    expect([ver().feitos.length, ver().saldo.tronco]).toEqual([14, 12]);
  });
  test('a Maestria da arma abre os pontos do galho dela', () => {
    contas.receber(ana, chave(), { pontos: { arco: pontosAte(13), espadaLonga: pontosAte(99) } });
    expect(ver().saldo).toMatchObject({ arco: 3, espada: 10, cajado: 0 });
  });
  test('pegar fica guardado e vale na luta', () => {
    guardar(viajada);
    expect(pedir({ tipo: 'plantar', escolhas: FAISCA })).toEqual({ ok: true });
    expect(ver().plantas[0].tronco).toEqual(FAISCA.tronco);
    expect(contas.build(ana).tronco.regras).toEqual(['faisca']);
  });
  test('sem ponto, solto ou de outro lugar: nada muda', () => {
    expect(pedir({ tipo: 'plantar', escolhas: FAISCA })).toEqual({ ok: false, porque: 'Faltam 2 pontos.' });
    guardar(viajada);
    expect(pedir({ tipo: 'plantar', escolhas: { ...semEscolhas(), tronco: ['tronco.brasa.f1'] } }).ok).toBe(false);
    expect(pedir({ tipo: 'plantar', escolhas: ate('espada.basico.b1') }).ok).toBe(false);
    expect(ver().plantas[0].tronco).toEqual([]);
  });
});

describe('refazer', () => {
  const comPrata = (prata: number, jogado: number) => {
    guardar({ ...viajada, jogado });
    contas.receber(ana, chave(), { prata });
    expect(pedir({ tipo: 'plantar', escolhas: FAISCA })).toEqual({ ok: true });
  };
  test('grátis nas primeiras dez horas', () => {
    comPrata(0, TEMPO_GRATIS - 1);
    expect(pedir({ tipo: 'plantar', escolhas: semEscolhas() })).toEqual({ ok: true });
  });
  test('depois, custa por ponto devolvido; pegar continua grátis', () => {
    comPrata(100, TEMPO_GRATIS);
    expect(contas.ver(ana).prata).toBe(100);
    expect(pedir({ tipo: 'plantar', escolhas: semEscolhas() })).toEqual({ ok: false, porque: `Faltam ${3 * PRATA_POR_PONTO - 100} de prata.` });
    expect(ver().plantas[0].tronco).toHaveLength(3);
    const menosUm = { ...FAISCA, tronco: FAISCA.tronco.slice(0, 2) };
    expect(pedir({ tipo: 'plantar', escolhas: menosUm })).toEqual({ ok: true });
    expect(contas.ver(ana).prata).toBe(100 - PRATA_POR_PONTO);
  });
  test('o mesmo pedido duas vezes cobra uma', () => {
    comPrata(200, TEMPO_GRATIS);
    for (let i = 0; i < 3; i++) expect(pedir({ tipo: 'plantar', escolhas: semEscolhas() }, 'refazer-1')).toEqual({ ok: true });
    expect(contas.ver(ana).prata).toBe(200 - 3 * PRATA_POR_PONTO);
  });
  test('três plantas: cada uma tem o próprio tronco, e os galhos são os mesmos', () => {
    contas.receber(ana, chave(), { pontos: { espadaLonga: pontosAte(20) } });
    comPrata(0, TEMPO_GRATIS);
    const comGalho = ate('espada.basico.f1', FAISCA);
    pedir({ tipo: 'plantar', escolhas: comGalho });
    expect(pedir({ tipo: 'trocarPlanta', planta: 2 })).toEqual({ ok: true });
    expect([ver().plantas[2].tronco, ver().galhos.espada.length]).toEqual([[], 3]);
    pedir({ tipo: 'plantar', escolhas: { ...ate('tronco.raiz.f1'), espada: comGalho.espada } });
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
    undefined, null, 3, {}, { tipo: 'plantar' }, { tipo: 'plantar', escolhas: { tronco: ['x'] } }, { tipo: 'plantar', escolhas: { tronco: 'x', espada: [], arco: [], cajado: [] } },
    { tipo: 'trocarPlanta', planta: 3 }, { tipo: 'entalhar', habilidade: 'toString', entalhes: [] }, { tipo: 'entalhar', habilidade: 'esfera', entalhes: ['voar'] },
    { tipo: 'gravarEntalhe', entalhe: 'constructor' }, { tipo: 'ganharPontos' },
  ])('o pedido estranho %j não passa', (valor) => expect(lerPedidoDaArvore(valor)).toBeUndefined());
  test('o pedido certo passa sem o que veio a mais', () => {
    expect(lerPedidoDaArvore({ tipo: 'plantar', escolhas: { ...FAISCA, outro: [1] }, saldo: 99 })).toEqual({ tipo: 'plantar', escolhas: FAISCA });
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
    pedir({ tipo: 'plantar', escolhas: FAISCA });
    reabrir(() => {});
    expect(ver().plantas[0].tronco).toEqual(FAISCA.tronco);
  });
  test('um ponto que sumiu volta para gastar, com o que ficou solto, e refazer fica grátis', () => {
    contas.fechar();
    comecar(join(pasta, 'jogo.sqlite'));
    guardar({ ...viajada, jogado: TEMPO_GRATIS });
    pedir({ tipo: 'plantar', escolhas: FAISCA });
    expect(ver().gratis).toBe(false);
    const antigo = JSON.stringify([{ tronco: ['tronco.brasa.b1', 'tronco.brasa.sumiu', 'tronco.brasa.f1'], entalhes: {} }, { tronco: [], entalhes: {} }, { tronco: [], entalhes: {} }]);
    reabrir((banco) => void banco.prepare('UPDATE arvores SET versao = 0, plantas = ?').run(antigo));
    expect(ver()).toMatchObject({ gratis: true, plantas: [{ tronco: ['tronco.brasa.b1'] }, {}, {}] });
    // Gravar já na versão nova não acaba com o prazo
    pedir({ tipo: 'trocarPlanta', planta: 1 });
    expect(ver().gratis).toBe(true);
  });
});
