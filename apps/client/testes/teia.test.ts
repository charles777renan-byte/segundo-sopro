import { describe, expect, test } from 'vitest';
import { caminhoNaTeia, plantaVazia, PRATA_POR_PONTO, type ArvoreDaConta, type PedidoDaArvore } from '@segundo-sopro/arvore';
import type { Resposta } from '@segundo-sopro/itens';
import { criarRascunho } from '../src/teia/rascunho.ts';

const FAISCA = caminhoNaTeia(new Set(), 'brasa.r0.f');
const contaCom = (resto: Partial<ArvoreDaConta> = {}, pontos: readonly string[] = []): ArvoreDaConta => ({
  planta: 0, plantas: [{ pontos, entalhes: {} }, plantaVazia(), plantaVazia()], meus: [], saldo: 30, feitos: [], gratis: true, ...resto,
});
function abrir(conta = contaCom()) {
  const pedidos: PedidoDaArvore[] = [];
  const recusas: string[] = [];
  const acesos: string[] = [];
  const respostas: ((r: Resposta) => void)[] = [];
  const rascunho = criarRascunho(
    (pedido) => (pedidos.push(pedido), new Promise((pronto) => respostas.push(pronto))),
    { mudou: (novos) => void acesos.push(...novos), recusou: (porque) => void recusas.push(porque) },
  );
  rascunho.receber(conta);
  const responder = async (resposta: Resposta) => {
    respostas.shift()!(resposta);
    await new Promise((pronto) => setTimeout(pronto));
  };
  return { rascunho, pedidos, recusas, acesos, responder };
}

describe('acende na hora', () => {
  test('o clique acende o caminho inteiro e manda ao servidor', () => {
    const { rascunho, pedidos, acesos } = abrir();
    expect(rascunho.jeito).toBe('acender');
    rascunho.clicar('brasa.r0.f');
    expect([...rascunho.meus]).toEqual(FAISCA);
    expect(acesos).toEqual(FAISCA);
    expect(rascunho.restam).toBe(30 - FAISCA.length);
    expect(pedidos).toEqual([{ tipo: 'plantar', pontos: FAISCA }]);
  });
  test('uma recusa volta ao que o servidor disse, com o motivo', async () => {
    const { rascunho, recusas, responder } = abrir(contaCom({}, FAISCA.slice(0, 1)));
    rascunho.clicar(FAISCA[1]!);
    await responder({ ok: false, porque: 'Espere a luta acabar.' });
    expect([...rascunho.meus]).toEqual(FAISCA.slice(0, 1));
    expect(recusas).toEqual(['Espere a luta acabar.']);
    expect(rascunho.podeDesfazer).toBe(false);
  });
  test('dois cliques rápidos: a notícia do primeiro não apaga o segundo', async () => {
    const { rascunho, responder } = abrir();
    rascunho.clicar(FAISCA[0]!);
    rascunho.clicar(FAISCA[1]!);
    rascunho.receber(contaCom({}, FAISCA.slice(0, 1)));
    await responder({ ok: true });
    expect([...rascunho.meus]).toEqual(FAISCA.slice(0, 2));
    await responder({ ok: true });
    rascunho.receber(contaCom({}, FAISCA.slice(0, 2)));
    expect([...rascunho.meus]).toEqual(FAISCA.slice(0, 2));
  });
  test('sem pontos, ou em uma região fechada, nada é pedido', () => {
    const { rascunho, pedidos, recusas } = abrir(contaCom({ saldo: 2 }));
    rascunho.clicar('brasa.r0.f');
    rascunho.clicar('espada.r0.f');
    expect(pedidos).toEqual([]);
    expect(recusas).toEqual([`Este caminho pede ${FAISCA.length} pontos, e você tem 2.`, expect.stringContaining('fechadas')]);
  });
  test('desfazer volta um passo', () => {
    const { rascunho } = abrir();
    rascunho.clicar(FAISCA[0]!);
    rascunho.clicar('brasa.r0.f');
    rascunho.desfazer();
    expect([...rascunho.meus]).toEqual(FAISCA.slice(0, 1));
  });
});

describe('devolver', () => {
  test('grátis, sai na hora e leva o que ficou solto', () => {
    const { rascunho } = abrir(contaCom({}, FAISCA));
    rascunho.devolver(FAISCA[2]!);
    expect([...rascunho.meus]).toEqual(FAISCA.slice(0, 2));
  });
  test('quando custa, mostra o preço e espera', () => {
    const { rascunho, pedidos } = abrir(contaCom({ gratis: false }, FAISCA));
    rascunho.devolver(FAISCA.at(-1)!);
    expect(rascunho.devolvendo).toMatchObject({ quantos: 1, custo: PRATA_POR_PONTO });
    expect([rascunho.meus.size, pedidos.length]).toEqual([FAISCA.length, 0]);
    rascunho.cancelar();
    expect(rascunho.devolvendo).toBeUndefined();
    rascunho.devolver(FAISCA.at(-1)!);
    rascunho.confirmar();
    expect([rascunho.meus.size, pedidos.length]).toEqual([FAISCA.length - 1, 1]);
  });
});

describe('marca, e eu confirmo', () => {
  test('o clique só marca; confirmar manda tudo de uma vez', () => {
    const { rascunho, pedidos } = abrir();
    rascunho.jeito = 'marcar';
    rascunho.clicar('brasa.r0.f');
    expect([rascunho.meus.size, rascunho.marcados.size, pedidos.length]).toEqual([0, FAISCA.length, 0]);
    rascunho.clicar(FAISCA.at(-1)!);
    expect(rascunho.marcados.size).toBe(FAISCA.length - 1);
    rascunho.confirmar();
    expect(pedidos).toEqual([{ tipo: 'plantar', pontos: FAISCA.slice(0, -1) }]);
    expect(rascunho.marcados.size).toBe(0);
  });
});

test('trocar de build esquece o que estava no meio', () => {
  const { rascunho } = abrir(contaCom({}, FAISCA));
  rascunho.jeito = 'marcar';
  rascunho.clicar('raiz.r0.f');
  rascunho.receber({ ...contaCom({}, FAISCA), planta: 1 });
  expect([rascunho.meus.size, rascunho.marcados.size, rascunho.podeDesfazer]).toEqual([0, 0, false]);
});
