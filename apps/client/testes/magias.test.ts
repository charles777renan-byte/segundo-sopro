import type { InstancedBufferGeometry, Mesh } from 'three';
import { describe, expect, test } from 'vitest';
import { CONJUNTOS, HABILIDADES } from '@segundo-sopro/sim';
import { criarPartida } from '../../../packages/sim/testes/apoio.ts';
import { CORES_DO_FOGO } from '../src/arte/efeitos.ts';
import { pixelsDoQuadro, quadroDe } from '../src/arte/folha.ts';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };
import { criarEfeitos } from '../src/efeitos.ts';
import { alturaDoVoo } from '../src/projeteis.ts';
import { folhaVazia, SEM_MARCAS } from './falsos.ts';

describe('quadro de uma folha', () => {
  test('soma a direção, o movimento e o instante, e dá a volta no fim', () => {
    const { bolasDeFogo: bolas } = guia;
    expect(quadroDe(bolas, 'esfera', 7, { x: 0, z: 1 })).toBe(6 + 1);
    expect(quadroDe(bolas, 'brasa', 0, { x: 1, z: 0 })).toBe(4 * bolas.porDirecao);
    expect(quadroDe(guia.flechas, 'jogador', 0, { x: 0, z: -1 })).toBe(16 * guia.flechas.porDirecao + 1);
  });
});

test('o tiro sai da altura da arma e desce até o peito do bando', () => {
  expect(alturaDoVoo(0)).toBeCloseTo(1.2);
  expect(alturaDoVoo(0.15)).toBeLessThan(alturaDoVoo(0.05));
  expect(alturaDoVoo(1)).toBeCloseTo(0.75);
});

test('o fogo do jogador fica longe do laranja-avermelhado do perigo', () => {
  for (const cor of CORES_DO_FOGO) {
    const verde = Number.parseInt(cor.slice(3, 5), 16);
    const vermelho = Number.parseInt(cor.slice(1, 3), 16);
    expect(verde / vermelho, cor).toBeGreaterThan(0.5);
  }
});

test('recorta um quadro da folha com as cores prontas, e deixa o vazio transparente', () => {
  // Dois quadros de 2x1: o segundo tem um pixel vazio e um vermelho
  const folha = { largura: 4, larguraDoQuadro: 2, alturaDoQuadro: 1, colunas: 2, indices: new Uint8Array([1, 1, 0, 2]), paletas: [[0, 0x102030, 0xff0000]] };
  expect([...pixelsDoQuadro(folha, 1)]).toEqual([0, 0, 0, 0, 255, 0, 0, 255]);
});

test('toda ação da barra tem um ícone na imagem', () => {
  for (const nome of [...Object.keys(HABILIDADES), ...CONJUNTOS.map((c) => c.arma), 'pocao']) {
    expect(guia.icones.animacoes, nome).toHaveProperty(nome);
  }
});

test('a explosão aparece no instante do golpe e some em menos de meio segundo', () => {
  const { jogador } = criarPartida(undefined, 1);
  const efeitos = criarEfeitos({ explosao: folhaVazia('explosao') });
  const malha = efeitos.grupo.getObjectByName('explosoes') as Mesh<InstancedBufferGeometry>;
  const passar = (segundos: number) => {
    efeitos.atualizar(jogador, segundos, SEM_MARCAS);
    return malha.geometry.instanceCount;
  };
  expect(passar(0.01)).toBe(0);
  efeitos.ouvir({ tipo: 'explosao', x: 2, z: 1, raio: 2.3 }, jogador);
  expect(passar(0.016)).toBe(1);
  passar(0.45);
  expect(passar(0.016)).toBe(0);
});
