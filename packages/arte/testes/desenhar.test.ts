import { describe, expect, test } from 'vitest';
import { desenhar, type Area, type Desenho } from '../src/desenhar.ts';
import { material } from '../src/material.ts';
import { Modelo } from '../src/modelo.ts';
import { base, dobrar, sub, tam, type V3 } from '../src/vetores.ts';

const CINZA = material('#101010', '#404040 #808080 #c0c0c0');
const AREA: Area = { largura: 80, altura: 80, ancoraX: 40, ancoraY: 50 };

function medir({ cores }: Desenho, { largura }: Area) {
  let [x0, x1, soma, quantos] = [Infinity, -Infinity, 0, 0];
  cores.forEach((cor, i) => {
    if (cor < 0) return;
    const x = i % largura;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    soma += x;
    quantos++;
  });
  return { largura: x1 - x0 + 1, meio: soma / quantos + 0.5 };
}

describe('desenho', () => {
  test('uma esfera de 1 metro tem 34 pixels mais o contorno', () => {
    const modelo = new Modelo().ovo(CINZA, base([0, 0.5, 0]), [0.5, 0.5, 0.5]);
    const { largura } = medir(desenhar(modelo, 0, AREA), AREA);
    expect(Math.abs(largura - 36)).toBeLessThanOrEqual(1);
  });

  test('virado 45 graus, o que está na frente fica no meio da tela, voltado para quem joga', () => {
    const modelo = new Modelo().ovo(CINZA, base([0, 0.5, 0.8]), [0.1, 0.1, 0.1]);
    expect(medir(desenhar(modelo, 0, AREA), AREA).meio).toBeLessThan(AREA.ancoraX - 10);
    expect(medir(desenhar(modelo, Math.PI / 4, AREA), AREA).meio).toBeCloseTo(AREA.ancoraX, 0);
  });

  test('só usa as cores do material', () => {
    const modelo = new Modelo().ovo(CINZA, base([0, 0.5, 0]), [0.5, 0.5, 0.5]);
    const usadas = new Set(desenhar(modelo, 0, AREA).cores);
    const permitidas = [-1, CINZA.linha, ...CINZA.tons];
    expect([...usadas].every((cor) => permitidas.includes(cor))).toBe(true);
    expect(usadas.size).toBeGreaterThan(3);
  });
});

describe('juntas', () => {
  const ombro: V3 = [0, 1, 0];
  test.each([
    ['perto', [0.2, 0.7, 0.1]],
    ['longe demais', [3, 1, 0]],
  ] as const)('mão %s: os ossos mantêm o tamanho e o cotovelo dobra para o lado pedido', (_nome, mao) => {
    const { meio, fim } = dobrar(ombro, mao, 0.3, 0.25, [0, 0, -1]);
    expect(tam(sub(meio, ombro))).toBeCloseTo(0.3);
    expect(tam(sub(fim, meio))).toBeCloseTo(0.25);
    expect(meio[2]).toBeLessThan((mao[2] ?? 0) + 1e-6);
  });
});
