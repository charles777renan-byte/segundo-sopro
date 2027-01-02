import { describe, expect, test } from 'vitest';
import { ENTRE_TELAS, Ritmo } from '../src/poderes/ritmo.ts';

const depois = (r: Ritmo, segundos: number) => {
  for (let t = 0; t < segundos; t += 1 / 60) r.andar(1 / 60);
};

describe('a tela inteira em tinta', () => {
  test('por mais poderes que se usem, nunca passa de uma a cada dois segundos e meio', () => {
    const r = new Ritmo();
    const quando: number[] = [];
    for (let passo = 0; passo < 60 * 60; passo++) {
      r.andar(1 / 60);
      if (r.telaInteira()) quando.push(passo / 60);
    }
    for (let i = 1; i < quando.length; i++) expect(quando[i]! - quando[i - 1]!).toBeGreaterThanOrEqual(ENTRE_TELAS - 0.001);
    // Bem longe de três por segundo, que é onde a luz piscando começa a fazer mal
    expect(quando.length).toBeLessThanOrEqual(25);
  });
  test('em leve e em mínima ela não acontece nunca', () => {
    for (const intensidade of ['leve', 'minima'] as const) {
      const r = new Ritmo();
      r.intensidade = intensidade;
      depois(r, 30);
      expect(r.telaInteira()).toBe(false);
    }
  });
});

test('uma palavra por vez, e a mesma demora a voltar', () => {
  const r = new Ritmo();
  expect(r.falar('lua')).toBe(true);
  expect(r.falar('fio')).toBe(false);
  depois(r, 1.2);
  expect(r.falar('lua')).toBe(false);
  expect(r.falar('fio')).toBe(true);
  depois(r, 5);
  expect(r.falar('lua')).toBe(true);
  r.intensidade = 'minima';
  depois(r, 9);
  expect(r.falar('sino')).toBe(false);
});

test('com a horda toda apanhando, só alguns golpes se desenham; depois volta a caber', () => {
  const r = new Ritmo();
  const desenhados = Array.from({ length: 150 }, () => r.cabe()).filter(Boolean).length;
  expect(desenhados).toBeGreaterThan(4);
  expect(desenhados).toBeLessThan(15);
  depois(r, 1);
  expect(r.cabe()).toBe(true);
});

test('golpes fortes em seguida empurram a câmera cada vez menos, e descansar devolve', () => {
  const r = new Ritmo();
  const primeiro = r.tranco();
  for (let i = 0; i < 20; i++) r.tranco();
  expect(r.tranco()).toBeLessThan(primeiro * 0.5);
  depois(r, 6);
  expect(r.tranco()).toBeCloseTo(1);
});
