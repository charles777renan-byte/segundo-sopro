import { describe, expect, test } from 'vitest';
import { FOLHAS_DE_INIMIGOS } from '../src/folhasNovas/inimigos.ts';
import { CARRASCO, PEGADAS } from '../src/inimigos/carrasco.poses.ts';

/** As regras do jogo contam com estes nomes e quantidades. */
const COMBINADO = {
  rezadeira: { parado: 4, andar: 12, cantar: 4, ferido: 1, caido: 3 },
  lobo: { parado: 4, correr: 12, preparar: 2, bote: 2, caido: 3 },
  capitao: { parado: 4, andar: 12, preparar: 4, golpe: 3, trompa: 3, ferido: 1, caido: 3 },
  sussurro: { flutuar: 6, preparar: 2, bote: 2, caido: 3 },
  choro: { flutuar: 6, preparar: 3, soltar: 2, caido: 3 },
  carrasco: {
    parado: 4, andar: 12, prepararCorte: 2, corte: 3, prepararSentenca: 4, sentenca: 3, cordas: 3, plateia: 3, ajoelhado: 2, caido: 3,
  },
  lagrima: { voando: 4 },
} as const;

/** Do jogador e dos avisos no chão: nenhum inimigo pode usar. */
const RESERVADAS = [[0x2b, 0xbc, 0xb4], [0xff, 0x5a, 0x36]] as const;

describe.each(Object.entries(COMBINADO))('%s', (nome, animacoes) => {
  const folha = FOLHAS_DE_INIMIGOS[nome]!;

  test('tem os movimentos combinados', () => {
    expect(folha.animacoes).toEqual(animacoes);
    expect(folha.direcoes).toBe(nome === 'lagrima' ? 1 : 8);
  });

  test('não usa as cores do Sopro nem do perigo, em nenhuma variação', () => {
    const usadas = new Set(folha.desenhar(Object.keys(animacoes)[0]!, 0, Math.PI / 4));
    usadas.delete(-1);
    for (const troca of [new Map<number, number>(), ...(folha.variacoes ?? [])]) {
      for (const original of usadas) {
        const cor = troca.get(original) ?? original;
        for (const [r, g, b] of RESERVADAS) {
          expect(Math.hypot((cor >> 16) - r, ((cor >> 8) & 255) - g, (cor & 255) - b), `#${cor.toString(16)}`).toBeGreaterThan(50);
        }
      }
    }
  });
});

test('o bando tem três cores: rezadeira, lobo e sussurro', () => {
  for (const nome of ['rezadeira', 'lobo', 'sussurro']) expect(FOLHAS_DE_INIMIGOS[nome]!.variacoes, nome).toHaveLength(2);
});

test('o Carrasco larga o machado só no fim da luta', () => {
  const semMachado = Object.keys(CARRASCO).filter((nome) => !(nome in PEGADAS));
  expect(semMachado).toEqual(['ajoelhado', 'caido']);
});
