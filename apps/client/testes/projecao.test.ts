import { describe, expect, test } from 'vitest';
import { direcaoNoChao, paraChao, paraTela } from '../src/projecao.ts';

describe('projeção isométrica', () => {
  test('um ladrilho de 1 metro vira um losango de 32 por 16 pixels', () => {
    const [topo, direita, base, esquerda] = [paraTela(0, 0), paraTela(1, 0), paraTela(1, 1), paraTela(0, 1)];
    expect(direita.x - esquerda.x).toBe(32);
    expect(base.y - topo.y).toBe(16);
  });

  test('ir do chão para a tela e voltar dá no mesmo ponto', () => {
    const tela = paraTela(3.7, -12.2);
    const chao = paraChao(tela.x, tela.y);
    expect(chao.x).toBeCloseTo(3.7);
    expect(chao.z).toBeCloseTo(-12.2);
  });

  test.each([
    ['cima', 0, -1],
    ['baixo', 0, 1],
    ['esquerda', -1, 0],
    ['direita', 1, 0],
  ])('a tecla para %s move o personagem nessa direção da tela', (_nome, teclaX, teclaY) => {
    const { x, z } = direcaoNoChao(teclaX, teclaY);
    const tela = paraTela(x, z);
    expect(Math.sign(Math.round(tela.x))).toBe(teclaX);
    expect(Math.sign(Math.round(tela.y))).toBe(teclaY);
    expect(Math.hypot(x, z)).toBeCloseTo(1);
  });
});
