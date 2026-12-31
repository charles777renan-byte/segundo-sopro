import type { Material, Mesh } from 'three';
import { expect, test } from 'vitest';
import { criarFolha } from '../src/arte/assador.ts';
import { criarEfeitos } from '../src/efeitos.ts';
import { LoteDeSprites } from '../src/sprites.ts';

test('a silhueta do herói nunca tampa rastro, faíscas nem números', () => {
  const silhueta = new LoteDeSprites(criarFolha(1, 1, 1, 1, 0, 0), 1).criarSilhueta('#ffffff');
  const malhas = criarEfeitos().grupo.children as Mesh[];
  expect(malhas.length).toBeGreaterThan(0);
  for (const malha of malhas) {
    // O Three.js desenha primeiro tudo o que não é transparente e só depois olha a ordem
    expect((malha.material as Material).transparent).toBe(true);
    expect(malha.renderOrder).toBeGreaterThan(silhueta.renderOrder);
  }
});
