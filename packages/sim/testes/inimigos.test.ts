import { describe, expect, test } from 'vitest';
import { avancar, criarMundo, FICHAS, surgir, VIDA_DO_JOGADOR, type Arena, type Mundo } from '../src/index.ts';
import { CAMPO_ABERTO, contar, PARADO, passar } from './apoio.ts';

const distancia = ({ inimigos, jogador }: Mundo) =>
  Math.hypot(inimigos[0]!.x - jogador.x, inimigos[0]!.z - jogador.z);

function ateOEstado(mundo: Mundo, estado: string): void {
  for (let i = 0; i < 600 && mundo.inimigos[0]!.estado !== estado; i++) avancar(mundo, PARADO);
  expect(mundo.inimigos[0]!.estado).toBe(estado);
}

describe('rato de celeiro', () => {
  test('persegue o jogador', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    surgir(mundo, 'rato', 12, 5);
    passar(mundo, 1);
    expect(distancia(mundo)).toBeLessThan(10);
  });

  test('é mais lento que o jogador, então dá para fugir', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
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
    const mundo = criarMundo(muro);
    surgir(mundo, 'rato', 0, 8);
    const eventos = passar(mundo, 7);
    expect(contar(eventos, 'ferido')).toBeGreaterThan(0);
  });

  test('nunca entra em um obstáculo', () => {
    const mundo = criarMundo();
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
    const mundo = criarMundo(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 5);
    ateOEstado(mundo, 'preparando');
    const eventos = passar(mundo, FICHAS.rato.preparo - 0.05);
    expect(contar(eventos, 'ferido')).toBe(0);
    expect(contar(passar(mundo, 0.4), 'ferido')).toBe(1);
  });

  test('andar para o lado durante o aviso evita a mordida', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 5);
    ateOEstado(mundo, 'preparando');
    expect(contar(passar(mundo, 0.7, { moverX: 1 }), 'ferido')).toBe(0);
  });

  test('uma mordida tira vida uma vez só', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 5);
    ateOEstado(mundo, 'recuperando');
    expect(mundo.jogador.vida).toBe(VIDA_DO_JOGADOR - FICHAS.rato.dano);
  });

  test('levar um golpe interrompe a mordida', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 5);
    ateOEstado(mundo, 'preparando');
    const eventos = passar(mundo, 0.4, { atacar: true });
    expect(contar(eventos, 'acerto')).toBeGreaterThan(0);
    expect(contar(eventos, 'ferido')).toBe(0);
  });
});

describe('queda do jogador', () => {
  function cair(): Mundo {
    const mundo = criarMundo(CAMPO_ABERTO);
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

describe('chegada dos inimigos', () => {
  test('sem pedir, nenhum aparece', () => {
    const mundo = criarMundo();
    passar(mundo, 5);
    expect(mundo.inimigos).toHaveLength(0);
  });

  test('mantém a quantidade pedida e repõe quem caiu', () => {
    const mundo = criarMundo();
    mundo.inimigosDesejados = 1;
    passar(mundo, 3);
    expect(mundo.inimigos).toHaveLength(1);
    const primeiro = mundo.inimigos.pop()!;
    passar(mundo, 3);
    expect(mundo.inimigos).toHaveLength(1);
    expect(mundo.inimigos[0]!.id).not.toBe(primeiro.id);
  });

  test('aparece na beirada, longe do jogador', () => {
    for (let semente = 1; semente <= 30; semente++) {
      const mundo = criarMundo(undefined, semente);
      mundo.inimigosDesejados = 1;
      mundo.jogador.x = 18;
      mundo.jogador.z = -20;
      while (mundo.inimigos.length === 0) avancar(mundo, PARADO);
      const { x, z } = mundo.inimigos[0]!;
      const { meiaLargura, meiaProfundidade } = mundo.arena;
      expect(Math.min(meiaLargura - Math.abs(x), meiaProfundidade - Math.abs(z))).toBeLessThan(1);
      expect(distancia(mundo)).toBeGreaterThan(10);
    }
  });

  test('a mesma semente dá a mesma partida', () => {
    const [a, b, outra] = [criarMundo(undefined, 7), criarMundo(undefined, 7), criarMundo(undefined, 8)];
    for (const mundo of [a, b, outra]) {
      mundo.inimigosDesejados = 1;
      passar(mundo, 6, { atacar: true, moverX: 0.2 });
    }
    expect(a).toEqual(b);
    expect(outra.inimigos).not.toEqual(a.inimigos);
  });
});
