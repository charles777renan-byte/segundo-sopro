import { expect, test } from 'vitest';
import { ARENA_DE_HALMERE, type Obstaculo } from '@segundo-sopro/sim';
import daImagem from '../../../apps/client/src/arte/imagens/arena.json' with { type: 'json' };
import { AREA_DA_FATIA as area, desenharFatia, fatiasDe } from '../src/cenario/fatias.ts';

test('o chão desenhado é o da arena que as regras usam', () => {
  expect(daImagem, 'A arena mudou: rode "npm run arte -- chao muros cercas"').toEqual(ARENA_DE_HALMERE);
});

const MURO: Obstaculo = { tipo: 'parede', x: 0, z: 0, meiaLargura: 1.5, meiaProfundidade: 0.5 };

test('um muro de 3 metros vira 3 fatias de 1 metro, centradas', () => {
  const fatias = fatiasDe({ meiaLargura: 5, meiaProfundidade: 5, obstaculos: [MURO] }, 'parede');
  expect(fatias.map(({ x, z }) => [x, z])).toEqual([[-1, 0], [0, 0], [1, 0]]);
});

// Desenhar o muro leva segundos, e mais ainda com o computador ocupado
test('juntas, as fatias mostram o muro inteiro, sem buraco entre elas', () => {
  const fatias = fatiasDe({ meiaLargura: 5, meiaProfundidade: 5, obstaculos: [MURO] }, 'parede');
  const partes = fatias.map((f) => desenharFatia(f, false));
  const inteira = desenharFatia(fatias[1]!, true);
  // Um metro para +x anda 24 pixels para a direita e 12 para baixo
  const cheio = (i: number, x: number, y: number) => {
    const [a, b] = [x - (i - 1) * 24, y - (i - 1) * 12];
    if (a < 0 || b < 0 || a >= area.largura || b >= area.altura) return false;
    return partes[i]!.cores[b * area.largura + a]! >= 0;
  };
  let faltando = 0;
  inteira.cores.forEach((cor, o) => {
    const [x, y] = [o % area.largura, Math.floor(o / area.largura)];
    if (cor >= 0 && ![0, 1, 2].some((i) => cheio(i, x, y))) faltando++;
  });
  expect(faltando).toBe(0);
}, 20_000);
