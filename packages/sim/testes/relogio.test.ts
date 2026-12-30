import { describe, expect, test } from 'vitest';
import { criarRelogio, DT, MAXIMO_DE_PASSOS_POR_QUADRO } from '../src/index.ts';

describe('relógio de passo fixo', () => {
  test('um segundo de quadros a 144 Hz dá 60 passos', () => {
    const relogio = criarRelogio();
    let passos = 0;
    for (let quadro = 0; quadro < 144; quadro++) passos += relogio.avancar(1 / 144);
    expect(passos).toBeGreaterThanOrEqual(59);
    expect(passos).toBeLessThanOrEqual(60);
  });

  test('guarda a sobra do quadro como fração do próximo passo', () => {
    const relogio = criarRelogio();
    expect(relogio.avancar(DT * 1.25)).toBe(1);
    expect(relogio.fracao()).toBeCloseTo(0.25);
  });

  test('uma travada longa não vira uma rajada de passos', () => {
    const relogio = criarRelogio();
    expect(relogio.avancar(10)).toBe(MAXIMO_DE_PASSOS_POR_QUADRO);
    expect(relogio.avancar(0)).toBe(0);
    expect(relogio.fracao()).toBeLessThan(1);
  });
});
