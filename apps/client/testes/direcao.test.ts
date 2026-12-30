import { expect, test } from 'vitest';
import { linhaDaDirecao } from '../src/direcao.ts';

test.each([
  ['+z', 0, 1, 0],
  ['+x', 1, 0, 2],
  ['-z', 0, -1, 4],
  ['-x', -1, 0, 6],
  ['quase +z, vindo de -x', -0.1, 1, 0],
])('com oito direções, %s cai na linha certa', (_nome, x, z, linha) => {
  expect(linhaDaDirecao(x, z, 8)).toBe(linha);
});
