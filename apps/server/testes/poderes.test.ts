import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, test } from 'vitest';
import { CONTA_DE_TESTES } from '@segundo-sopro/arvore';
import { PODERES_DE_ACHAR, type PedidoDosPoderes } from '@segundo-sopro/historia';
import { PODERES_EM_ORDEM, type Cinto } from '@segundo-sopro/sim';
import { BASES, itemNovo } from '@segundo-sopro/itens';
import { abrirContas, type Contas } from '../src/conta/contas.ts';
import { comConjuntos } from './antigo.ts';

let contas: Contas;
let n = 0;
/** Com o que uma conta nova começa: a reserva está vazia. */
const COMECO: Cinto[] = [{ principal: 'corteQueAvanca' }, {}];
const abrir = (caminho = ':memory:') => (contas = abrirContas(caminho, () => 0.5));
const escolher = (conta: number, mao: 1 | 2, cinto: Cinto, chave = `teste-${n++}`) => contas.pedirNosPoderes(conta, chave, { tipo: 'escolher', mao, cinto } satisfies PedidoDosPoderes);
afterEach(() => {
  expect(contas.conferir()).toEqual([]);
  contas.fechar();
});

describe('os poderes de uma conta', () => {
  test('só dá para usar o que foi achado, e achar duas vezes não muda nada', () => {
    abrir();
    const ana = contas.entrar('ana');
    expect(escolher(ana, 1, { principal: 'lua' }).ok).toBe(false);
    expect(contas.acharPoder(ana, 'lua')).toBe(true);
    expect(contas.acharPoder(ana, 'lua')).toBe(false);
    expect(contas.poderes(ana).achados).toContain('lua');
    expect(escolher(ana, 1, { principal: 'lua' })).toEqual({ ok: true });
    expect(contas.poderes(ana).cintos).toEqual([{ principal: 'lua' }, {}]);
    expect(contas.poderes(contas.entrar('bia')).achados).not.toContain('lua');
  });

  test('quem começa sabe uma habilidade por arma, e cada uma já está na tecla', () => {
    abrir();
    const ana = contas.entrar('ana');
    const armar = (base: string) => contas.pedir(ana, `arma-${base}`, { tipo: 'vestir', mao: 2, item: (contas.pegar(ana, base, itemNovo(base, 'comum')) as { item: number }).item });
    expect(contas.poderes(ana)).toEqual({ achados: ['corteQueAvanca', 'flechaDividida', 'esfera'], cintos: COMECO });
    armar('arco1');
    for (const id of ['muralha', 'instinto', 'danca', 'sino', 'forno'] as const) contas.acharPoder(ana, id);
    // A do peito entra com a armadura dela; o grande vai para o Q se ele está livre; o forno não combina com o arco
    expect(contas.poderes(ana).cintos).toEqual([
      { principal: 'corteQueAvanca', peito: 'muralha', suprema: 'danca', quarto: 'forno' },
      { principal: 'flechaDividida', peito: 'muralha', suprema: 'sino' },
    ]);
  });

  test('quem troca de arma fica com a habilidade da nova', () => {
    abrir();
    const ana = contas.entrar('ana');
    const arco = (contas.pegar(ana, 'arco', itemNovo('arco1', 'comum')) as { item: number }).item;
    expect(contas.pedir(ana, 'troca', { tipo: 'vestir', mao: 1, item: arco })).toMatchObject({ ok: true });
    expect(contas.poderes(ana).cintos[0]).toEqual({ principal: 'flechaDividida' });
  });

  test('a conta de testes começa com as teclas cheias', () => {
    abrir();
    const { achados, cintos } = contas.poderes(contas.entrar(CONTA_DE_TESTES));
    expect(achados).toEqual(PODERES_DE_ACHAR);
    expect(cintos).toEqual([{ principal: 'corteQueAvanca', suprema: 'danca', peito: 'muralha', elmo: 'provocar' }, { principal: 'flechaDividida', suprema: 'temporal', peito: 'muralha', elmo: 'provocar' }]);
    // Uma arma de cada tipo, para experimentar
    expect(contas.ver(contas.entrar(CONTA_DE_TESTES)).itens.filter((i) => BASES[i.base]!.lugar === 'arma').map((i) => i.base)).toEqual(['espadaLonga1', 'arco1', 'cajadoDeBrasa1']);
  });

  test('a arma de cada mão é que diz o que combina', () => {
    abrir();
    const testes = contas.entrar(CONTA_DE_TESTES);
    for (const id of PODERES_EM_ORDEM) expect(contas.poderes(testes).achados).toContain(id);
    expect(escolher(testes, 1, { elmo: 'poco' })).toMatchObject({ ok: false });
    expect(escolher(testes, 2, { elmo: 'poco', suprema: 'corvos' })).toEqual({ ok: true });
    expect(escolher(testes, 2, { elmo: 'forno' })).toMatchObject({ ok: false });
    expect(contas.poderes(testes).cintos[1]).toEqual({ elmo: 'poco', suprema: 'corvos' });
  });

  test('o progresso da versão 4 fica inteiro, ganha os poderes e deixa uma cópia ao lado', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'poderes-'));
    const caminho = join(pasta, 'jogo.sqlite');
    try {
      abrir(caminho);
      const ana = contas.entrar('ana');
      contas.receber(ana, 'luta', { prata: 321 });
      const antes = contas.ver(ana);
      contas.fechar();
      const velho = new DatabaseSync(caminho);
      comConjuntos(velho);
      velho.exec('DROP TABLE poderes; DROP TABLE cintos; ALTER TABLE contas DROP COLUMN botoes_das_pecas; ALTER TABLE itens DROP COLUMN trancada; ALTER TABLE itens DROP COLUMN nova; PRAGMA user_version = 4;');
      velho.close();
      abrir(caminho);
      expect(contas.ver(ana)).toEqual(antes);
      expect(existsSync(`${caminho}.versao4`)).toBe(true);
      contas.acharPoder(ana, 'troca');
      const antesDaEscolha = contas.poderes(ana).cintos[0];
      expect(escolher(ana, 1, { quarto: 'troca' })).toEqual({ ok: true });
      contas.fechar();
      abrir(caminho);
      expect(contas.poderes(ana).cintos[0]).toEqual({ quarto: 'troca' });
      // A habilidade de cada peça já estava no botão dela, e o achado novo entrou na tecla livre
      expect(escolher(ana, 1, { ...antesDaEscolha })).toEqual({ ok: true });
      expect(antesDaEscolha).toEqual({ principal: 'corteQueAvanca', suprema: 'danca', peito: 'muralha', elmo: 'provocar', quarto: 'troca' });
      expect(contas.poderes(ana).achados).toHaveLength(13);
    } finally {
      contas.fechar();
      rmSync(pasta, { recursive: true, force: true });
      abrir();
    }
  });
});
