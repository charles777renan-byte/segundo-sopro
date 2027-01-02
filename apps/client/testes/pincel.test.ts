import { expect, test } from 'vitest';
import { Pincel } from '../src/poderes/pincel.ts';

const QUADRO = { x: -20, y: 10, largura: 60, altura: 40 };
const pixelsDe = (p: Pincel) => (p as unknown as { pixels: Uint8Array }).pixels;

test('o disco cheio, que é o rápido, pinta a mesma cor e quase os mesmos pixels que o ponto a ponto', () => {
  for (const [x, y, raio, achata] of [[5, 30, 9, 1], [-3.4, 22.7, 6.3, 0.5], [0, 30, 1.2, 1]] as const) {
    const [a, b] = [new Pincel(0), new Pincel(0)];
    for (const p of [a, b]) p.comecar(QUADRO);
    a.disco(x, y, raio, 0x8290ff, 1, achata);
    b.pintar(x - raio, y - raio, raio * 2 + 1, raio * 2 + 1, (u, v) => (((u - x) / raio) ** 2 + ((v - y) / (raio * achata)) ** 2 <= 1 ? 0x8290ff : undefined));
    expect([...pixelsDe(a)]).toEqual([...pixelsDe(b)]);
    expect(a.pintou).toBe(true);
  }
});

test('o que cai fora da tela não escreve em lugar nenhum', () => {
  const p = new Pincel(0);
  p.comecar(QUADRO);
  for (const [x, y] of [[-200, 30], [200, 30], [5, -90], [5, 300]] as const) p.disco(x, y, 12, 0xffffff);
  expect(pixelsDe(p).some((v) => v > 0)).toBe(false);
  // Na beirada, só o pedaço de dentro
  p.disco(-20, 10, 8, 0xffffff);
  expect(pixelsDe(p).filter((v) => v === 255).length % 4).toBe(0);
});
