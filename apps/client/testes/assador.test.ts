import { describe, expect, test } from 'vitest';
import { assar, criarFolha, type Folha } from '../src/arte/assador.ts';
import { cor, tons } from '../src/arte/cores.ts';

const TONS = tons('#101010', '#808080', '#f0f0f0');
const CUBO = { forma: 'caixa', centro: [0, 0.5, 0], meia: [0.5, 0.5, 0.5], tons: TONS } as const;

function medir(folha: Folha): { largura: number; altura: number; cores: Set<string> } {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  const cores = new Set<string>();
  for (let y = 0; y < folha.altura; y++) {
    for (let x = 0; x < folha.largura; x++) {
      const [r, g, b, a] = folha.pixels.subarray((y * folha.largura + x) * 4);
      if (!a) continue;
      cores.add([r, g, b].join());
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  return { largura: x1 - x0 + 1, altura: y1 - y0 + 1, cores };
}

describe('gerador de sprites', () => {
  test('um cubo de 1 metro ocupa o losango do ladrilho mais a altura', () => {
    const folha = criarFolha(48, 48, 1, 1, 24, 36);
    assar(folha, 0, 0, [CUBO], {});
    const { largura, altura } = medir(folha);
    expect(largura).toBe(32);
    expect(altura).toBe(16 + 20);
  });

  test('cada face do cubo recebe um tom diferente', () => {
    const folha = criarFolha(48, 48, 1, 1, 24, 36);
    assar(folha, 0, 0, [CUBO], {});
    expect(medir(folha).cores.size).toBe(3);
  });

  test('o contorno acrescenta um pixel em volta', () => {
    const folha = criarFolha(48, 48, 1, 1, 24, 36);
    assar(folha, 0, 0, [CUBO], { contorno: cor('#000000') });
    expect(medir(folha).largura).toBe(34);
  });

  test('cada quadro é desenhado só no próprio espaço da folha', () => {
    const folha = criarFolha(48, 48, 2, 1, 24, 36);
    assar(folha, 1, 0, [CUBO], {});
    const primeiroQuadroVazio = folha.pixels.every((v, i) => (i / 4) % folha.largura >= 48 || v === 0);
    expect(primeiroQuadroVazio).toBe(true);
    expect(medir(folha).largura).toBe(32);
  });
});
