import type { Material, Mesh } from 'three';
import { expect, test } from 'vitest';
import { criarFolha } from '../src/arte/pintura.ts';
import { criarEfeitos } from '../src/efeitos.ts';
import { folhaVazia } from './falsos.ts';
import { LoteDeSprites } from '../src/sprites.ts';

const daTela = () => criarEfeitos({ explosao: folhaVazia('explosao') }).grupo.children as Mesh[];

test('a silhueta do herói nunca tampa rastro, faíscas nem números', () => {
  const silhueta = new LoteDeSprites(criarFolha(1, 1, 1, 1, 0, 0), 1).criarSilhueta('#ffffff');
  const malhas = daTela().filter((malha) => malha.name !== 'explosoes');
  expect(malhas.length).toBeGreaterThan(0);
  for (const malha of malhas) {
    // O Three.js desenha primeiro tudo o que não é transparente e só depois olha a ordem
    expect((malha.material as Material).transparent).toBe(true);
    expect(malha.renderOrder).toBeGreaterThan(silhueta.renderOrder);
  }
});

test('a explosão é grande: o herói e os avisos do chão aparecem através dela', () => {
  const explosoes = daTela().find((malha) => malha.name === 'explosoes')!;
  // Os dois são desenhados de novo onde algo que marca profundidade os cobre
  expect((explosoes.material as Material).depthWrite).toBe(true);
  expect(explosoes.renderOrder).toBe(0);
});
