import type { Evento, EventoDePoder } from '@segundo-sopro/sim';
import { expect, test, vi } from 'vitest';
import { carregarAmostra } from '../src/impacto/imagens.ts';
import { separar } from '../src/impacto/palco.ts';

vi.mock('../src/tela.ts', () => ({}));

const poder = (que: EventoDePoder): Evento => ({ tipo: 'poder', jogador: 1, que });

test('cada acerto sabe de que poder veio, para a direção mostrar do jeito dela', () => {
  const { dos, fonteDe } = separar([
    poder({ tipo: 'salto', x: 0, z: 0, paraX: 3, paraZ: 1 }),
    poder({ tipo: 'bicada', x: -4, z: 2, raio: 0, dirX: 1, dirZ: 0 }),
  ]);
  expect(dos.map(({ tipo }) => tipo)).toEqual(['salto', 'bicada']);
  expect([fonteDe(3, 1), fonteDe(-4, 2), fonteDe(9, 9)]).toEqual(['fio', 'corvos', undefined]);
});

test('a lança acerta tudo o que está no caminho dela', () => {
  const { fonteDe } = separar([poder({ tipo: 'feixe', x: 0, z: 0, dirX: 1, dirZ: 0, comprimento: 18, largura: 1, nivel: 2 })]);
  expect(fonteDe(12, 0.5)).toBe('aurora');
});

test('as imagens da amostra são as do guia, com uma paleta para cada corrente na tinta', async () => {
  const arte = await carregarAmostra();
  for (const folha of [arte.estouro, arte.risco, arte.luaDeTinta, arte.palavras, arte.flor]) expect(folha.paletas).toHaveLength(3);
  expect(arte.vigia.direcoes).toBe(8);
  expect(arte.serpente.direcoes).toBe(16);
});
