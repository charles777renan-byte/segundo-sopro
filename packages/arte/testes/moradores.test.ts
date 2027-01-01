import { describe, expect, test } from 'vitest';
import { FOLHAS_DE_MORADORES } from '../src/folhasNovas/moradores.ts';
import { MIOLO_DO_RETRATO, RETRATO } from '../src/interface/medidas.ts';

/** O jogo procura cada pessoa por este nome. */
const MORADORES = [
  'odalia', 'lia', 'corva', 'bento', 'isaure', 'mariel', 'ontem', 'tobias', 'dalia', 'gorete', 'pilar', 'anselmo', 'zita', 'pipa',
];
/** Do Sopro de quem joga e dos avisos no chão. */
const RESERVADAS = [[0x2b, 0xbc, 0xb4], [0xff, 0x5a, 0x36]] as const;

const { moradores, retratosDeMoradores } = FOLHAS_DE_MORADORES;
const DE_FRENTE = Math.PI / 4;

function semCorReservada(cores: Int32Array, quem: string): void {
  for (const cor of new Set(cores)) {
    if (cor < 0) continue;
    for (const [r, g, b] of RESERVADAS) {
      expect(Math.hypot((cor >> 16) - r, ((cor >> 8) & 255) - g, (cor & 255) - b), `${quem} #${cor.toString(16)}`).toBeGreaterThan(50);
    }
  }
}

describe('moradores', { timeout: 60_000 }, () => {
  test('cada pessoa tem quatro quadros, nos oito ângulos', () => {
    expect(moradores!.animacoes).toEqual(Object.fromEntries(MORADORES.map((id) => [id, 4])));
    expect(moradores!.direcoes).toBe(8);
  });

  test.each(MORADORES)('%s se mexe e não usa cor reservada', (id) => {
    const quadros = [0, 1, 2, 3].map((quadro) => moradores!.desenhar(id, quadro, DE_FRENTE));
    for (const cores of quadros) semCorReservada(cores, id);
    expect(new Set(quadros.map((cores) => cores.join())).size).toBeGreaterThan(2);
  });
});

describe('retratos dos moradores', { timeout: 60_000 }, () => {
  test('um para cada morador, e mais o Antigo', () => {
    expect(retratosDeMoradores!.animacoes).toEqual(Object.fromEntries([...MORADORES, 'antigo'].map((id) => [id, 1])));
  });

  test('sem buraco, sem repetir e sem cor reservada', () => {
    const feitos = Object.keys(retratosDeMoradores!.animacoes).map((id) => [id, retratosDeMoradores!.desenhar(id, 0, 0)] as const);
    for (const [id, cores] of feitos) {
      semCorReservada(cores, id);
      const buracos = cores.filter((cor, i) => {
        const [x, y] = [(i % RETRATO) + 0.5 - RETRATO / 2, Math.floor(i / RETRATO) + 0.5 - RETRATO / 2];
        return cor < 0 && Math.hypot(x, y) <= MIOLO_DO_RETRATO;
      });
      expect(buracos, id).toHaveLength(0);
    }
    expect(new Set(feitos.map(([, cores]) => cores.join())).size).toBe(MORADORES.length + 1);
  });
});
