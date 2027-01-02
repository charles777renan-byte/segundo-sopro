import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Server } from '@colyseus/core';
import { Client, type Room } from '@colyseus/sdk';
import type { Conta, Pedido, Resposta } from '@segundo-sopro/itens';
import { ENDERECO, FECHOU_POR_OUTRA_ABA, MENSAGEM, SALA } from '@segundo-sopro/rede';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { abrirContas } from '../src/conta/contas.ts';
import { ligar } from '../src/servidor.ts';

const PORTA_DE_TESTE = 25672;
const PEDIDOS = 1000;
/** Abaixo do limite de mensagens do servidor. */
const POR_SEGUNDO = 160;
const pasta = mkdtempSync(join(tmpdir(), 'sopro-'));
const arquivo = join(pasta, 'jogo.sqlite');
let servidor: Server;

beforeAll(async () => {
  const contas = abrirContas(arquivo);
  contas.receber(contas.entrar('mil'), 'começo', { prata: 6 * PEDIDOS });
  contas.fechar();
  servidor = await ligar(PORTA_DE_TESTE, arquivo);
});
afterAll(async () => {
  await servidor.gracefullyShutdown(false);
  rmSync(pasta, { recursive: true });
});

const esperar = (ms: number) => new Promise((pronto) => setTimeout(pronto, ms));

async function entrar(conta: string) {
  const sala: Room = await new Client(`http://${ENDERECO}:${PORTA_DE_TESTE}`).joinOrCreate(SALA, { conta, arena: true });
  sala.reconnection.enabled = false;
  const respostas = new Map<string, Resposta>();
  const visto: { conta?: Conta } = {};
  sala.onMessage(MENSAGEM.foto, () => {});
  sala.onMessage(MENSAGEM.achados, () => {});
  sala.onMessage(MENSAGEM.conta, (texto: string) => (visto.conta = JSON.parse(texto) as Conta));
  sala.onMessage(MENSAGEM.resposta, ([chave, resposta]: [string, Resposta]) => respostas.set(chave, resposta));
  const pedir = (chave: string, pedido: Pedido) => sala.send(MENSAGEM.pedido, [chave, pedido]);
  return { sala, visto, respostas, pedir };
}

test('quem entra recebe a própria conta, e um pedido estranho só é recusado', async () => {
  const { sala, visto, respostas, pedir } = await entrar('nova');
  await expect.poll(() => visto.conta?.itens.length).toBe(12);
  const chave = randomUUID();
  pedir(chave, { tipo: 'comprar', id: '__proto__', quantos: -5 });
  await expect.poll(() => respostas.get(chave)).toMatchObject({ ok: false });
  await sala.leave();
});

test('abrir a mesma conta em outra aba fecha a primeira', async () => {
  const primeira = await entrar('duas');
  const fechou = new Promise<number>((pronto) => primeira.sala.onLeave(pronto));
  const segunda = await entrar('duas');
  expect(await fechou).toBe(FECHOU_POR_OUTRA_ABA);
  await expect.poll(() => segunda.visto.conta?.itens.length).toBe(12);
  await segunda.sala.leave();
});

test(`${PEDIDOS} pedidos com a ligação caindo no meio: nenhum se perde nem se repete`, { timeout: 40_000 }, async () => {
  const faltam = new Map(Array.from({ length: PEDIDOS }, () => [randomUUID() as string, { tipo: 'comprar', id: 'cobre', quantos: 1 } as const]));
  let ligacao = await entrar('mil');
  let quedas = 0;
  let mandados = 0;
  while (faltam.size > 0) {
    const leva = [...faltam].slice(0, 20);
    for (const [chave, pedido] of leva) ligacao.pedir(chave, pedido);
    mandados += leva.length;
    await esperar((leva.length / POR_SEGUNDO) * 1000);
    if (mandados % 3 === 0 || mandados % 100 === 0) {
      // Manda mais uma leva e corta sem esperar: ninguém sabe quais chegaram
      for (const [chave, pedido] of [...faltam].slice(20, 40)) ligacao.pedir(chave, pedido);
      await esperar(quedas % 4);
      ligacao.sala.connection.close();
      quedas++;
      for (const chave of ligacao.respostas.keys()) faltam.delete(chave);
      ligacao = await entrar('mil');
    }
    for (const [chave, resposta] of ligacao.respostas) {
      expect(resposta).toEqual({ ok: true });
      faltam.delete(chave);
    }
  }
  await expect.poll(() => ligacao.visto.conta).toMatchObject({ prata: 0, pilhas: { cobre: PEDIDOS } });
  expect(quedas).toBeGreaterThan(5);
  await ligacao.sala.leave();
});

test('se o arquivo do progresso não deixar gravar, o pedido volta recusado, e depois funciona', async () => {
  const { sala, visto, respostas, pedir } = await entrar('mil');
  await expect.poll(() => visto.conta?.nome).toBe('mil');
  const outro = new DatabaseSync(arquivo);
  outro.exec('BEGIN IMMEDIATE');
  const chave = randomUUID();
  pedir(chave, { tipo: 'escolher', consumivel: 'paoDeSal' });
  await expect.poll(() => respostas.get(chave), { timeout: 6000 }).toMatchObject({ ok: false });
  outro.exec('ROLLBACK');
  outro.close();
  pedir(chave, { tipo: 'escolher', consumivel: 'paoDeSal' });
  await expect.poll(() => respostas.get(chave)).toEqual({ ok: true });
  await sala.leave();
}, 10_000);
