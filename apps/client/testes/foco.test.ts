import { describe, expect, test } from 'vitest';
import { criarFoco } from '../src/foco.ts';

const ESCALA = 2;
const encaixar = (v: number) => Math.round(v * ESCALA) / ESCALA;
/** Corre em linha reta a 144 quadros por segundo e devolve onde o personagem aparece na tela, em cada quadro. */
function correr(velX: number, velY: number, quadros = 400) {
  const foco = criarFoco();
  foco.irPara(0, 0);
  return Array.from({ length: quadros }, (_, i) => {
    const [x, y] = [velX * (i / 144), velY * (i / 144)];
    foco.seguir(x, y, 1 / 144);
    const canto = foco.canto(400, 300, ESCALA);
    return { x: encaixar(x) - canto.x, y: encaixar(y) - canto.y };
  });
}

describe('câmera', () => {
  test.each([
    ['para a direita', 249, 0],
    ['para baixo', 0, 125],
    ['na diagonal', -176, 88],
  ])('correndo %s, o personagem não treme na tela', (_nome, velX, velY) => {
    const vistos = correr(velX, velY).slice(200);
    for (const eixo of ['x', 'y'] as const) {
      const lugares = vistos.map((v) => v[eixo]);
      expect(new Set(lugares).size).toBe(1);
    }
  });

  test('ao sair do lugar, ele só avança para um lado, sem ir e voltar', () => {
    const x = correr(249, 0).map((v) => v.x);
    for (let i = 1; i < x.length; i++) expect(x[i]! - x[i - 1]!).toBeGreaterThanOrEqual(0);
  });

  test('a câmera para sempre em um pixel da tela, e chega ao personagem parado', () => {
    const foco = criarFoco();
    foco.irPara(0, 0);
    for (let i = 0; i < 400; i++) foco.seguir(33.3, -12.7, 1 / 144);
    const { x, y } = foco.canto(401, 299, ESCALA);
    expect([x * ESCALA, y * ESCALA].every(Number.isInteger)).toBe(true);
    expect(Math.abs(33.3 - x - 200.5)).toBeLessThan(1);
    expect(Math.abs(-12.7 - y - 149.5)).toBeLessThan(1);
  });
});
