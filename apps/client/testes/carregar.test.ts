import { expect, test } from 'vitest';
import { escreverPng } from '@segundo-sopro/arte/png';
import { carregarImagem, ErroDeArte } from '../src/arte/carregar.ts';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };

const { rato } = guia;
const responder = (corpo: BodyInit, status = 200) => () => Promise.resolve(new Response(corpo, { status }));
const png = (largura: number, altura: number) =>
  escreverPng({ largura, altura, indices: new Uint8Array(largura * altura), paleta: [0, 0xffffff] });

test('junta a imagem com o guia dela', async () => {
  const certa = png(rato.larguraDoQuadro * rato.colunas, rato.alturaDoQuadro * rato.linhas);
  const folha = await carregarImagem('rato', '/rato.png', responder(certa));
  expect(folha.paletas).toHaveLength(3);
  expect(folha.indices).toHaveLength(folha.largura * folha.altura);
});

test.each([
  ['a imagem não existe', responder('', 404)],
  ['a rede caiu', () => Promise.reject(new TypeError('Failed to fetch'))],
  ['veio outra coisa no lugar', responder('<!doctype html>')],
  ['a imagem é de outra versão', responder(png(8, 8))],
])('se %s, o erro diz qual imagem faltou', async (_nome, buscar) => {
  const erro = await carregarImagem('rato', '/rato.png', buscar).catch((e: unknown) => e);
  expect(erro).toBeInstanceOf(ErroDeArte);
  expect((erro as Error).message).toContain('rato');
});

test('se a rede trava no meio, desiste depois de um tempo e avisa', async () => {
  const travada = (_endereco: string, { signal }: RequestInit) =>
    new Promise<Response>((_, recusar) => signal!.addEventListener('abort', () => recusar(signal!.reason)));
  const erro = await carregarImagem('rato', '/rato.png', travada, 20).catch((e: unknown) => e);
  expect(erro).toBeInstanceOf(ErroDeArte);
});
