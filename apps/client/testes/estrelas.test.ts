import type { InstancedBufferGeometry, Mesh } from 'three';
import { expect, test } from 'vitest';
import { avancar, criarMundo, DT, manterInimigos, type Comandos } from '@segundo-sopro/sim';
import { criarEfeitos } from '../src/efeitos.ts';
import type { Marcas } from '../src/marcas.ts';

const PARADO: Comandos = {
  moverX: 0,
  moverZ: 0,
  miraX: 0,
  miraZ: 1000,
  atacar: false,
  principal: false,
  suprema: false,
  peito: false,
  elmo: false,
  botas: false,
  beber: false,
  conjunto: 0,
};
const SEM_MARCAS = { anel: () => {} } as unknown as Marcas;

/** Quantas estrelas aparecem ao mesmo tempo, no pior quadro, com o bando em cima do jogador. */
function maximoDeEstrelas(aperto: Partial<Comandos>): { estrelas: number; acertos: number } {
  const mundo = criarMundo(undefined, 1);
  mundo.imortal = true;
  manterInimigos(mundo, 150);
  for (let i = 0; i < 480; i++) avancar(mundo, PARADO);
  const efeitos = criarEfeitos();
  const malha = efeitos.grupo.getObjectByName('estrelas') as Mesh<InstancedBufferGeometry>;
  let estrelas = 0;
  let acertos = 0;
  for (let i = 0; i < 120; i++) {
    avancar(mundo, { ...PARADO, ...(i === 0 ? aperto : {}) });
    for (const evento of mundo.eventos) {
      if (evento.tipo === 'acerto') acertos++;
      efeitos.ouvir(evento, mundo.jogador);
    }
    efeitos.atualizar(mundo.jogador, DT, SEM_MARCAS);
    estrelas = Math.max(estrelas, malha.geometry.instanceCount);
  }
  return { estrelas, acertos };
}

test('a espadada acende poucas estrelas, mesmo no meio do bando', () => {
  const { estrelas, acertos } = maximoDeEstrelas({ atacar: true });
  expect(acertos).toBeGreaterThan(0);
  expect(estrelas).toBeGreaterThan(0);
  expect(estrelas).toBeLessThanOrEqual(12);
});

test('a Dança acerta sem parar, então não acende nenhuma: a tela não pode piscar', () => {
  const { estrelas, acertos } = maximoDeEstrelas({ suprema: true });
  expect(acertos).toBeGreaterThan(20);
  expect(estrelas).toBe(0);
});
