import { describe, expect, test } from 'vitest';
import { RAIO_DA_EXPLOSAO } from '@segundo-sopro/sim';
import { ESCALA } from '../src/desenhar.ts';
import { FOLHAS, type Folha } from '../src/folhas.ts';

const SOPRO = 0x2bbcb4;
const giroDe = (folha: Folha, direcao: number) => (direcao * Math.PI * 2) / folha.direcoes;

function pixels(folha: Folha, animacao: string, quadro = 0, direcao = 0) {
  const { largura, ancoraX, ancoraY } = folha.area;
  const lista: { x: number; y: number; cor: number }[] = [];
  folha.desenhar(animacao, quadro, giroDe(folha, direcao)).forEach((cor, i) => {
    if (cor >= 0) lista.push({ x: (i % largura) + 0.5 - ancoraX, y: Math.floor(i / largura) + 0.5 - ancoraY, cor });
  });
  return lista;
}
const quadros = (folha: Folha, animacao: string) =>
  Array.from({ length: folha.animacoes[animacao]! }, (_, q) => pixels(folha, animacao, q));

/** Matiz de 0 a 360 e o quanto a cor é viva, de 0 a 1. */
function matiz(cor: number): { graus: number; viva: number } {
  const [r, g, b] = [cor >> 16, (cor >> 8) & 255, cor & 255];
  const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = maior - menor || 1;
  const sexto = maior === r ? ((g - b) / d + 6) % 6 : maior === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { graus: sexto * 60, viva: (maior / 255) * ((maior - menor) / (maior || 1)) };
}
/** O perigo é #ff5a36, com matiz 13. */
const pareceDePerigo = (cor: number) => {
  const { graus, viva } = matiz(cor);
  return viva > 0.55 && (graus < 24 || graus > 345);
};

test.each(['labaredas', 'bolasDeFogo', 'explosao', 'escudos', 'barreira', 'chuva'])(
  '%s: o que é do jogador não usa a cor de perigo',
  (nome) => {
    const folha = FOLHAS[nome]!;
    for (const animacao of Object.keys(folha.animacoes)) {
      const cores = new Set(quadros(folha, animacao).flat().map((p) => p.cor));
      expect([...cores].filter(pareceDePerigo).map((c) => c.toString(16))).toEqual([]);
    }
  },
);

describe('flechas', () => {
  const folha = FOLHAS.flechas!;

  test('a do inimigo é a única com a cor de perigo, e a do jogador tem a do Sopro', () => {
    const cores = (nome: string) => pixels(folha, nome).map((p) => p.cor);
    expect(cores('inimiga').some(pareceDePerigo)).toBe(true);
    for (const nome of ['jogador', 'dividida']) {
      expect(cores(nome).some(pareceDePerigo)).toBe(false);
      expect(cores(nome)).toContain(SOPRO);
    }
  });

  test('apontam para onde voam, nas 32 direções', () => {
    for (let direcao = 0; direcao < folha.direcoes; direcao++) {
      const giro = giroDe(folha, direcao);
      const [x, y] = [Math.sin(giro) - Math.cos(giro), (Math.sin(giro) + Math.cos(giro)) / 2];
      const tamanho = Math.hypot(x, y);
      const onde = pixels(folha, 'jogador', 0, direcao).map((p) => (p.x * x + p.y * y) / tamanho);
      // Reta: quase nada longe do eixo. E o rastro fica atrás, então sobra mais desenho para trás do que para a frente
      const fora = pixels(folha, 'jogador', 0, direcao).map((p) => Math.abs(p.x * y - p.y * x) / tamanho);
      expect(Math.max(...fora), `direção ${direcao}`).toBeLessThan(5);
      expect(-Math.min(...onde)).toBeGreaterThan(Math.max(...onde) * 1.3);
    }
  });
});

test.each(['alta', 'baixa'])('labareda %s: volta ao começo sem pulo', (animacao) => {
  const folha = FOLHAS.labaredas!;
  const lista = quadros(folha, animacao).map((q) => new Set(q.map((p) => `${p.x} ${p.y}`)));
  const mudou = lista.map((atual, i) => {
    const seguinte = lista[(i + 1) % lista.length]!;
    return [...atual].filter((p) => !seguinte.has(p)).length + [...seguinte].filter((p) => !atual.has(p)).length;
  });
  expect(Math.min(...mudou)).toBeGreaterThan(0);
  expect(mudou.at(-1)!).toBeLessThanOrEqual(Math.max(...mudou.slice(0, -1)) * 1.3);
});

test('a explosão enche o raio de verdade, e não promete mais do que acerta', () => {
  const largura = RAIO_DA_EXPLOSAO * ESCALA;
  const maior = Math.max(...quadros(FOLHAS.explosao!, 'explosao').flat().map((p) => Math.abs(p.x)));
  expect(maior).toBeGreaterThan(largura * 0.88);
  expect(maior).toBeLessThanOrEqual(largura * 1.05);
});

test('dentro da Barreira de Sopro dá para ver o herói', () => {
  for (const quadro of quadros(FOLHAS.barreira!, 'barreira')) {
    const [largura, altura] = (['x', 'y'] as const).map((e) => {
      const valores = quadro.map((p) => p[e]);
      return Math.max(...valores) - Math.min(...valores);
    }) as [number, number];
    // O herói tem uns 62 pixels de altura e fica inteiro lá dentro
    expect(altura).toBeGreaterThan(66);
    expect(quadro.length).toBeLessThan(((largura * altura * Math.PI) / 4) * 0.3);
    expect(quadro.map((p) => p.cor)).toContain(SOPRO);
  }
});
