import { describe, expect, test } from 'vitest';
import { FICHAS, surgir, VIDA_DO_JOGADOR, type Arena } from '../src/index.ts';
import { avancar, CAMPO_ABERTO, contar, criarPartida, PARADO, type Partida, passar } from './apoio.ts';

const distancia = ({ inimigos, jogador }: Partida) =>
  Math.hypot(inimigos[0]!.x - jogador.x, inimigos[0]!.z - jogador.z);

function ateOEstado(mundo: Partida, estado: string): void {
  for (let i = 0; i < 600 && mundo.inimigos[0]!.estado !== estado; i++) avancar(mundo, PARADO);
  expect(mundo.inimigos[0]!.estado).toBe(estado);
}

describe('rato de celeiro', () => {
  test('persegue o jogador', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    surgir(mundo, 'rato', 12, 5);
    passar(mundo, 1);
    expect(distancia(mundo)).toBeLessThan(10);
  });

  test('é mais lento que o jogador, então dá para fugir', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, -4);
    passar(mundo, 2, { moverZ: 1 });
    expect(distancia(mundo)).toBeGreaterThan(5);
  });

  test('dá a volta em um muro para chegar ao jogador', () => {
    const muro: Arena = {
      meiaLargura: 12,
      meiaProfundidade: 12,
      obstaculos: [{ tipo: 'parede', x: 0, z: 3.5, meiaLargura: 6, meiaProfundidade: 0.5 }],
    };
    const mundo = criarPartida(muro);
    surgir(mundo, 'rato', 0, 8);
    const eventos = passar(mundo, 7);
    expect(contar(eventos, 'ferido')).toBeGreaterThan(0);
  });

  test('nunca entra em um obstáculo', () => {
    const mundo = criarPartida();
    surgir(mundo, 'rato', 15, -20);
    for (let i = 0; i < 900; i++) {
      avancar(mundo, { ...PARADO, moverX: Math.sin(i / 60), moverZ: Math.cos(i / 80) });
      const rato = mundo.inimigos[0]!;
      for (const o of mundo.arena.obstaculos) {
        const dentro = Math.abs(rato.x - o.x) < o.meiaLargura && Math.abs(rato.z - o.z) < o.meiaProfundidade;
        expect(dentro).toBe(false);
      }
    }
  });

  test('se encolhe antes de morder: o dano nunca vem sem aviso', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 5);
    ateOEstado(mundo, 'preparando');
    const eventos = passar(mundo, FICHAS.rato.preparo - 0.05);
    expect(contar(eventos, 'ferido')).toBe(0);
    expect(contar(passar(mundo, 0.4), 'ferido')).toBe(1);
  });

  test('andar para o lado durante o aviso evita a mordida', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 5);
    ateOEstado(mundo, 'preparando');
    expect(contar(passar(mundo, 0.7, { moverX: 1 }), 'ferido')).toBe(0);
  });

  test('uma mordida tira vida uma vez só', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 5);
    ateOEstado(mundo, 'recuperando');
    expect(mundo.jogador.vida).toBe(VIDA_DO_JOGADOR - FICHAS.rato.dano);
  });

  test('levar um golpe interrompe a mordida', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 5);
    ateOEstado(mundo, 'preparando');
    const eventos = passar(mundo, 0.4, { atacar: true });
    expect(contar(eventos, 'acerto')).toBeGreaterThan(0);
    expect(contar(eventos, 'ferido')).toBe(0);
  });
});

describe('queda do jogador', () => {
  function cair(): Partida {
    const mundo = criarPartida(CAMPO_ABERTO);
    mundo.jogador.vida = 1;
    surgir(mundo, 'rato', 0, 3);
    const eventos = passar(mundo, 4);
    expect(contar(eventos, 'queda')).toBe(1);
    return mundo;
  }

  test('acontece quando a vida acaba, e a vida não fica negativa', () => {
    expect(cair().jogador.vida).toBe(0);
  });

  test('quem caiu não anda nem ataca', () => {
    const mundo = cair();
    const { x, z } = mundo.jogador;
    const eventos = passar(mundo, 1, { moverX: 1, atacar: true });
    expect(mundo.jogador).toMatchObject({ x, z });
    expect(contar(eventos, 'golpe')).toBe(0);
  });

  test('os inimigos param de atacar', () => {
    expect(contar(passar(cair(), 4), 'ferido')).toBe(0);
  });
});
