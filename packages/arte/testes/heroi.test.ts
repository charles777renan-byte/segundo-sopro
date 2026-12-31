import { describe, expect, test } from 'vitest';
import { CORPO, montar } from '../src/heroi/esqueleto.ts';
import { ANIMACOES, poseDo, type Animacao } from '../src/heroi/poses.ts';

const TODAS = Object.entries(ANIMACOES).flatMap(([nome, quantos]) =>
  Array.from({ length: quantos }, (_, i) => [nome as Animacao, i] as const),
);
/** Ângulo no chão, em graus: 0 é a frente, positivo é a esquerda do personagem. */
const graus = (x: number, z: number) => (Math.atan2(x, z) * 180) / Math.PI;

describe('poses do herói', () => {
  test('nenhum pé entra no chão, e fora da corrida um deles sempre apoia', () => {
    for (const [nome, i] of TODAS) {
      const { torE, torD } = montar(poseDo(nome, i));
      const menor = Math.min(torE[1], torD[1]);
      expect(menor, `${nome} ${i}`).toBeGreaterThan(CORPO.tornozelo - 0.03);
      if (nome !== 'correr') expect(menor, `${nome} ${i}`).toBeLessThan(CORPO.tornozelo + 0.1);
    }
  });

  test.each([0, 1, 2, 3, 4, 5, 6, 7])('correndo no rumo %i, o pé apoiado fica para trás', (rumo) => {
    const [x, z] = [Math.sin((rumo * Math.PI) / 4), Math.cos((rumo * Math.PI) / 4)];
    let apoios = 0;
    for (let q = 0; q < 8; q++) {
      const agora = montar(poseDo('correr', rumo * 8 + q));
      const depois = montar(poseDo('correr', rumo * 8 + ((q + 1) % 8)));
      for (const pe of ['torE', 'torD'] as const) {
        const [a, d] = [agora[pe], depois[pe]];
        if (a[1] > CORPO.tornozelo + 0.03 || d[1] > CORPO.tornozelo + 0.03) continue;
        apoios++;
        expect((d[0] - a[0]) * x + (d[2] - a[2]) * z).toBeLessThan(0);
      }
    }
    expect(apoios).toBeGreaterThanOrEqual(2);
  });

  test.each(['golpe0', 'golpe1', 'corte'] as const)('%s: no quadro do acerto, a espada está na frente', (nome) => {
    const { arma } = montar(poseDo(nome, 2));
    expect(Math.abs(graus(arma.y[0], arma.y[2]))).toBeLessThan(65);
  });

  test('um golpe varre da direita para a esquerda e o outro volta', () => {
    const angulo = (nome: Animacao, i: number) => {
      const { arma } = montar(poseDo(nome, i));
      return graus(arma.o[0] + arma.y[0], arma.o[2] + arma.y[2]);
    };
    expect(angulo('golpe0', 2)).toBeLessThan(angulo('golpe0', 3));
    expect(angulo('golpe1', 2)).toBeGreaterThan(angulo('golpe1', 3));
  });
});
