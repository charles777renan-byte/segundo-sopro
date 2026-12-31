import { describe, expect, test } from 'vitest';
import { VELOCIDADE_DO_JOGADOR, type Arena } from '../src/index.ts';
import { avancar, CAMPO_ABERTO, criarPartida, PARADO, passar } from './apoio.ts';

describe('andar', () => {
  test('sem comando, o jogador fica onde está', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 1, {});
    expect(mundo.jogador).toMatchObject({ x: 0, z: 0 });
  });

  test('chega à velocidade máxima e não passa dela', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 1, { moverX: 1 });
    expect(mundo.jogador.velX).toBeCloseTo(VELOCIDADE_DO_JOGADOR);
  });

  test('na diagonal não anda mais rápido que em linha reta', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 1, { moverX: 1, moverZ: 1 });
    expect(Math.hypot(mundo.jogador.velX, mundo.jogador.velZ)).toBeCloseTo(VELOCIDADE_DO_JOGADOR);
  });

  test('comando exagerado não dá velocidade extra', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 1, { moverX: 50 });
    expect(mundo.jogador.velX).toBeCloseTo(VELOCIDADE_DO_JOGADOR);
  });

  test('para em até 0,15 segundo depois de soltar a tecla', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 1, { moverX: 1 });
    passar(mundo, 0.15, {});
    expect(mundo.jogador.velX).toBe(0);
  });

  test('guarda a posição do passo anterior, para o desenho suavizar', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 0.5, { moverX: 1 });
    const antes = mundo.jogador.x;
    avancar(mundo, { ...PARADO, moverX: 1 });
    expect(mundo.jogador.xAnterior).toBe(antes);
    expect(mundo.jogador.x).toBeGreaterThan(antes);
  });

  test('os mesmos comandos levam sempre ao mesmo lugar', () => {
    const [a, b] = [criarPartida(), criarPartida()];
    for (const mundo of [a, b]) {
      passar(mundo, 1.5, { moverX: 1, moverZ: -0.3 });
      passar(mundo, 0.7, { moverX: -1, moverZ: 1 });
    }
    expect(a).toEqual(b);
  });
});

describe('mirar', () => {
  test('olha para o ponto da mira, a partir de onde o jogador está', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    mundo.jogador.x = 10;
    passar(mundo, 0.1, { miraX: 10, miraZ: -5 });
    expect(mundo.jogador.olharX).toBeCloseTo(0);
    expect(mundo.jogador.olharZ).toBeCloseTo(-1);
  });

  test('anda para um lado e mira para o outro', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 0.5, { moverX: 1, miraX: -50, miraZ: 0 });
    expect(mundo.jogador.x).toBeGreaterThan(0);
    expect(mundo.jogador.olharX).toBeCloseTo(-1);
  });

  test('com a mira em cima do jogador, mantém a última direção', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 0.1, { miraX: 8, miraZ: 0 });
    passar(mundo, 0.1, { miraX: 0, miraZ: 0 });
    expect(mundo.jogador.olharX).toBeCloseTo(1);
    expect(mundo.jogador.olharZ).toBeCloseTo(0);
  });
});

describe('paredes', () => {
  const COM_BLOCO: Arena = {
    meiaLargura: 20,
    meiaProfundidade: 20,
    obstaculos: [{ tipo: 'feno', x: 5, z: 0, meiaLargura: 1, meiaProfundidade: 1 }],
  };

  test('não sai da arena', () => {
    const mundo = criarPartida(COM_BLOCO);
    passar(mundo, 10, { moverX: -1, moverZ: -1 });
    expect(mundo.jogador.x).toBeCloseTo(-20 + mundo.jogador.raio);
    expect(mundo.jogador.z).toBeCloseTo(-20 + mundo.jogador.raio);
  });

  test('não atravessa um obstáculo', () => {
    const mundo = criarPartida(COM_BLOCO);
    passar(mundo, 3, { moverX: 1 });
    expect(mundo.jogador.x).toBeCloseTo(4 - mundo.jogador.raio);
  });

  test('desliza pela lateral do obstáculo em vez de travar', () => {
    const mundo = criarPartida(COM_BLOCO);
    passar(mundo, 2, { moverX: 1, moverZ: 0.2 });
    expect(mundo.jogador.x).toBeGreaterThan(6);
  });

  test('quem aparece dentro de um obstáculo é empurrado para fora', () => {
    const mundo = criarPartida(COM_BLOCO);
    mundo.jogador.x = 5.4;
    passar(mundo, 0.1, {});
    expect(mundo.jogador.x).toBeCloseTo(6 + mundo.jogador.raio);
  });
});

describe('arena de Halmere', () => {
  test('o jogador nasce em lugar livre', () => {
    const mundo = criarPartida();
    const { x, z } = mundo.jogador;
    passar(mundo, 0.1, {});
    expect(mundo.jogador).toMatchObject({ x, z });
  });

  test('todos os obstáculos cabem na arena', () => {
    const { arena } = criarPartida();
    for (const o of arena.obstaculos) {
      expect(Math.abs(o.x) + o.meiaLargura).toBeLessThanOrEqual(arena.meiaLargura);
      expect(Math.abs(o.z) + o.meiaProfundidade).toBeLessThanOrEqual(arena.meiaProfundidade);
    }
  });

  test('paredes e fardos ocupam ladrilhos inteiros, para o desenho bater com a colisão', () => {
    const { arena } = criarPartida();
    for (const o of arena.obstaculos.filter((o) => o.tipo !== 'cerca')) {
      const cantos = [o.x - o.meiaLargura, o.x + o.meiaLargura, o.z - o.meiaProfundidade, o.z + o.meiaProfundidade];
      expect(cantos.every(Number.isInteger), JSON.stringify(o)).toBe(true);
    }
  });
});
