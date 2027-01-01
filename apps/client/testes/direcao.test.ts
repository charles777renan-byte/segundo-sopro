import { expect, test } from 'vitest';
import { linhaDaDirecao, virarAosPoucos, virarNaHora, type Virada } from '../src/direcao.ts';

test.each([
  ['+z', 0, 1, 0],
  ['+x', 1, 0, 2],
  ['-z', 0, -1, 4],
  ['-x', -1, 0, 6],
  ['quase +z, vindo de -x', -0.1, 1, 0],
])('com oito direções, %s cai na linha certa', (_nome, x, z, linha) => {
  expect(linhaDaDirecao(x, z, 8)).toBe(linha);
});

/** A linha em cada quadro de 10 ms, olhando para um ângulo em graus. */
function virar(virada: Virada, graus: number, vezes: number): number[] {
  const a = (graus * Math.PI) / 180;
  return Array.from({ length: vezes }, () => virarAosPoucos(virada, Math.sin(a), Math.cos(a), 8, 0.01));
}

test('o primeiro desenho já aparece na direção certa', () => {
  expect(virar({ linha: undefined, espera: 0 }, 180, 1)).toEqual([4]);
});

test('vira pelo lado mais curto, uma direção por vez, e a primeira sai na hora', () => {
  const virada: Virada = { linha: 1, espera: 0 };
  const linhas = virar(virada, -90, 20);
  expect(linhas[0]).toBe(0);
  expect(linhas.filter((l, i) => l !== linhas[i - 1])).toEqual([0, 7, 6]);
  expect(virarNaHora(virada, 0, 1, 8)).toBe(0);
});

test('perto da divisa, fica onde está', () => {
  expect(virar({ linha: 0, espera: 0 }, 25, 3)).toEqual([0, 0, 0]);
  expect(virar({ linha: 1, espera: 0 }, 20, 3)).toEqual([1, 1, 1]);
  expect(virar({ linha: 0, espera: 0 }, 30, 1)).toEqual([1]);
});
