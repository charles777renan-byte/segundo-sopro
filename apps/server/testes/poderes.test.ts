import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, test } from 'vitest';
import { CONTA_DE_TESTES } from '@segundo-sopro/arvore';
import type { PedidoDosPoderes } from '@segundo-sopro/historia';
import { PODERES_EM_ORDEM, type Cinto } from '@segundo-sopro/sim';
import { abrirContas, type Contas } from '../src/conta/contas.ts';

let contas: Contas;
let n = 0;
const abrir = (caminho = ':memory:') => (contas = abrirContas(caminho, () => 0.5));
const escolher = (conta: number, conjunto: 1 | 2 | 3, cinto: Cinto, chave = `teste-${n++}`) => contas.pedirNosPoderes(conta, chave, { tipo: 'escolher', conjunto, cinto } satisfies PedidoDosPoderes);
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
    expect(contas.poderes(ana).cintos).toEqual([{ principal: 'lua' }, {}, {}]);
    expect(contas.poderes(contas.entrar('bia')).achados).not.toContain('lua');
  });

  test('a arma de cada conjunto é que diz o que combina', () => {
    abrir();
    const testes = contas.entrar(CONTA_DE_TESTES);
    for (const id of PODERES_EM_ORDEM) expect(contas.poderes(testes).achados).toContain(id);
    expect(escolher(testes, 1, { elmo: 'poco' })).toMatchObject({ ok: false });
    expect(escolher(testes, 2, { elmo: 'poco', suprema: 'corvos' })).toEqual({ ok: true });
    expect(escolher(testes, 3, { elmo: 'forno' })).toEqual({ ok: true });
    expect(contas.poderes(testes).cintos).toEqual([{}, { elmo: 'poco', suprema: 'corvos' }, { elmo: 'forno' }]);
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
      velho.exec('DROP TABLE poderes; DROP TABLE cintos; PRAGMA user_version = 4;');
      velho.close();
      abrir(caminho);
      expect(contas.ver(ana)).toEqual(antes);
      expect(existsSync(`${caminho}.versao4`)).toBe(true);
      contas.acharPoder(ana, 'troca');
      expect(escolher(ana, 1, { quarto: 'troca' })).toEqual({ ok: true });
      contas.fechar();
      abrir(caminho);
      expect(contas.poderes(ana)).toMatchObject({ cintos: [{ quarto: 'troca' }, {}, {}] });
    } finally {
      contas.fechar();
      rmSync(pasta, { recursive: true, force: true });
      abrir();
    }
  });
});
