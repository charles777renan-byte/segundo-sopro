import type { Mesh } from 'three';
import { expect, test } from 'vitest';
import { avancar, CONJUNTOS, criarMundo, DT, type Comandos } from '@segundo-sopro/sim';
import type { FolhaAnimada } from '../src/arte/carregar.ts';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };
import { criarHeroi } from '../src/heroi.ts';

/** O guia é o de verdade; os pixels não importam aqui. */
const folha = (nome: 'guardiao' | 'cacador' | 'arcanista'): FolhaAnimada => ({
  ...guia[nome],
  largura: 1,
  altura: 1,
  escala: 1,
  indices: new Uint8Array(1),
  paletas: [[0]],
});
const arte = { guardiao: folha('guardiao'), cacador: folha('cacador'), arcanista: folha('arcanista') };
const comandos: Comandos = {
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

test('trocar de roupa e teleportar no mesmo instante deixa vultos da roupa nova, em uma pose dela', () => {
  const mundo = criarMundo(undefined, 1);
  const { jogador } = mundo;
  const heroi = criarHeroi(arte);
  jogador.equipamento = CONJUNTOS[0];
  avancar(mundo, { ...comandos, moverX: 1 });
  heroi.atualizar(jogador, 1, DT);

  jogador.equipamento = CONJUNTOS[2];
  Object.assign(jogador, { velX: 0, velZ: 0 });
  heroi.ouvir({ tipo: 'habilidade', id: 'teleporte', x: 0, z: 0, dirX: 0, dirZ: 1, alvoX: 0, alvoZ: 5 }, jogador);
  for (let i = 0; i < 6; i++) heroi.atualizar(jogador, 1, 0.01);

  const vultos = heroi.grupo.getObjectByName('vultos de arcanista') as Mesh & { geometry: { instanceCount: number } };
  const { instanceCount } = vultos.geometry;
  expect(instanceCount).toBeGreaterThan(0);
  const [inicio, quantos] = guia.arcanista.animacoes.parado as [number, number];
  for (let i = 0; i < instanceCount; i++) {
    const coluna = vultos.geometry.getAttribute('aQuadro').getX(i) % guia.arcanista.porDirecao;
    expect(coluna).toBeGreaterThanOrEqual(inicio);
    expect(coluna).toBeLessThan(inicio + quantos);
  }
});
