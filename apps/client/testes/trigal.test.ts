import { expect, test } from 'vitest';
import { ARENA_DE_HALMERE } from '@segundo-sopro/sim';
import { escolherEscala } from '../src/escala.ts';
import { paraChao, paraTela } from '../src/projecao.ts';
import { plantarTrigo } from '../src/trigal.ts';

const { meiaLargura, meiaProfundidade } = ARENA_DE_HALMERE;
const moitas = plantarTrigo(ARENA_DE_HALMERE, 5, []);
const porMetro = new Map<string, { x: number; z: number }[]>();
for (const moita of moitas) {
  const chave = `${Math.floor(moita.x)} ${Math.floor(moita.z)}`;
  porMetro.set(chave, [...(porMetro.get(chave) ?? []), moita]);
}
function temTrigoPerto(x: number, z: number): boolean {
  for (const i of [-1, 0, 1]) {
    for (const j of [-1, 0, 1]) {
      const vizinhas = porMetro.get(`${Math.floor(x) + i} ${Math.floor(z) + j}`) ?? [];
      if (vizinhas.some((m) => Math.hypot(m.x - x, m.z - z) < 1.2)) return true;
    }
  }
  return false;
}

test.each([
  [1920, 1080],
  [1366, 768],
  [1366, 650],
  [1600, 780],
  [1920, 800],
  [2560, 1080],
  [2560, 1440],
])('em uma janela de %i por %i, o trigal nunca acaba dentro da tela', (largura, altura) => {
  const zoom = escolherEscala(altura);
  const buracos: string[] = [];
  for (const x of [-1, 0, 1]) {
    for (const z of [-1, 0, 1]) {
      const centro = paraTela(x * meiaLargura, z * meiaProfundidade);
      for (let i = -10; i <= 10; i++) {
        for (let j = -10; j <= 10; j++) {
          const p = paraChao(centro.x + ((i / 20) * largura) / zoom, centro.y + ((j / 20) * altura) / zoom);
          // Colado na arena, a primeira fileira ainda não começou
          if (Math.abs(p.x) < meiaLargura + 1.5 && Math.abs(p.z) < meiaProfundidade + 1.5) continue;
          if (!temTrigoPerto(p.x, p.z)) buracos.push(`${p.x.toFixed(1)} ${p.z.toFixed(1)}`);
        }
      }
    }
  }
  expect(buracos).toEqual([]);
});

test('o trigo não invade a arena', () => {
  expect(moitas.filter((m) => Math.abs(m.x) < meiaLargura && Math.abs(m.z) < meiaProfundidade)).toEqual([]);
});
