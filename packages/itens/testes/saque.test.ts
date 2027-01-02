import { describe, expect, test } from 'vitest';
import { BASES, MATERIAIS, rolarSaque, type PedidoDeSaque } from '../src/index.ts';

function sorteio(semente = 7): () => number {
  let s = semente;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}
const muitos = (pedido: Partial<PedidoDeSaque>, vezes = 20000) => {
  const sorte = sorteio();
  return Array.from({ length: vezes }, () => rolarSaque(sorte, { inimigo: 'rato', onda: 1, ultimo: false, semRara: 0, primeira: false, ...pedido }));
};

describe('saque', () => {
  test('todo inimigo dá prata inteira, e só material que existe', () => {
    for (const inimigo of ['rato', 'espantalho', 'arqueiro'] as const) {
      for (const { prata, materiais } of muitos({ inimigo, onda: 4 }, 2000)) {
        expect(prata).toBeGreaterThan(0);
        expect(Number.isInteger(prata)).toBe(true);
        for (const [id, quantos] of Object.entries(materiais)) expect([MATERIAIS[id]?.id, quantos > 0]).toEqual([id, true]);
      }
    }
  });
  test('ratos quase nunca trazem relíquia, e nunca Rara', () => {
    const achadas = muitos({}).flatMap(({ reliquia }) => reliquia ?? []);
    expect(achadas.length / 20000).toBeCloseTo(0.006, 2);
    expect(achadas.every(({ raridade }) => raridade === 'incomum')).toBe(true);
  });
  test('o último da onda traz relíquia uma vez em três, e parte é Rara', () => {
    const achadas = muitos({ ultimo: true }).flatMap(({ reliquia }) => reliquia ?? []);
    expect(achadas.length / 20000).toBeCloseTo(0.35, 1);
    expect(achadas.filter(({ raridade }) => raridade === 'rara').length / achadas.length).toBeCloseTo(0.4, 1);
  });
  test('a primeira da conta é garantida, simples de restaurar', () => {
    expect(muitos({ ultimo: true, primeira: true }, 500).every(({ reliquia }) => reliquia?.raridade === 'incomum')).toBe(true);
  });
  test('sem Rara em 25 vezes, a próxima vem', () => {
    expect(muitos({ ultimo: true, semRara: 25 }, 500).every(({ reliquia }) => reliquia?.raridade === 'rara')).toBe(true);
  });
  test('o Grau sobe com as ondas', () => {
    const graus = (onda: number) => new Set(muitos({ ultimo: true, onda }, 3000).flatMap(({ reliquia }) => (reliquia ? BASES[reliquia.base]!.grau : [])));
    expect([graus(1), graus(3), graus(6)]).toEqual([new Set([1]), new Set([1, 2]), new Set([2])]);
  });
});
